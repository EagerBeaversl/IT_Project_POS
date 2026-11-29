// Multi-shop storage. Each shop has its own database file. A small registry database maps
// shop ids to those files and claims every username once, across all shops.
// Requests run inside a shop scope (AsyncLocalStorage); the exported `db` forwards to that
// scope's shop database, so route files keep importing `db` unchanged.
import { AsyncLocalStorage } from "node:async_hooks";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { ORPCError } from "@orpc/server";
import * as schema from "./schema";
import { SHOP_SCHEMA_STATEMENTS } from "./bootstrap";
import type { db as ClientDb } from "./__client";

type ShopDb = typeof ClientDb;

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const REGISTRY_URL = process.env.REGISTRY_URL || (IS_PRODUCTION ? "" : "file:../../local-data/registry.db");
const REGISTRY_AUTH_TOKEN = process.env.REGISTRY_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || undefined;
const SHOP_DIR = REGISTRY_URL.startsWith("file:")
  ? join(dirname(resolve(REGISTRY_URL.slice(5))), "shops")
  : "";
const TURSO_API = "https://api.turso.tech/v1";
const TURSO_API_TOKEN = process.env.TURSO_API_TOKEN;
const TURSO_ORG = process.env.TURSO_ORG;
const TURSO_GROUP = process.env.TURSO_GROUP;

function assertRegistryConfig() {
  if (!REGISTRY_URL) {
    throw new Error("REGISTRY_URL must point to the durable Turso registry database in production.");
  }
  if (IS_PRODUCTION && REGISTRY_URL.startsWith("file:")) {
    throw new Error("File-backed registry databases are disabled in production. Configure REGISTRY_URL for Turso.");
  }
}

async function tursoRequest(path: string, init: RequestInit = {}) {
  if (!TURSO_API_TOKEN) throw new Error("TURSO_API_TOKEN is required to provision shop databases.");
  const response = await fetch(`${TURSO_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TURSO_API_TOKEN}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body === "object" && body && "error" in body
      ? String((body as { error: unknown }).error)
      : response.statusText;
    throw new Error(`Turso Platform API ${response.status}: ${message}`);
  }
  return body as Record<string, any>;
}

async function provisionTursoShop(shopId: string) {
  if (!TURSO_ORG || !TURSO_GROUP || !TURSO_API_TOKEN) {
    throw new Error("Cloud shop signup requires TURSO_API_TOKEN, TURSO_ORG and TURSO_GROUP.");
  }
  const databaseName = `freetownpos-${shopId.replace(/_/g, "-")}`;
  const org = encodeURIComponent(TURSO_ORG);
  const created = await tursoRequest(`/organizations/${org}/databases`, {
    method: "POST",
    body: JSON.stringify({ name: databaseName, group: TURSO_GROUP }),
  });
  const database = (created.database ?? created) as Record<string, any>;
  const hostname = database.hostname ?? database.Hostname ?? created.hostname;
  if (typeof hostname !== "string" || !hostname) {
    throw new Error("Turso created the database but did not return a hostname.");
  }
  try {
    const tokenResponse = await tursoRequest(
      `/organizations/${org}/databases/${encodeURIComponent(databaseName)}/auth/tokens`,
      { method: "POST" },
    );
    const token = tokenResponse.jwt ?? tokenResponse.token;
    if (typeof token !== "string" || !token) {
      throw new Error("Turso did not return a database auth token.");
    }
    return { url: hostname.startsWith("libsql://") ? hostname : `libsql://${hostname}`, token, databaseName };
  } catch (error) {
    await tursoRequest(`/organizations/${org}/databases/${encodeURIComponent(databaseName)}`, { method: "DELETE" }).catch(() => {});
    throw error;
  }
}

const ensureDirFor = (url: string) => {
  if (url.startsWith("file:")) mkdirSync(dirname(resolve(url.slice(5))), { recursive: true });
};

const authToken = () => process.env.DATABASE_AUTH_TOKEN || undefined;

/* ---------- Registry ---------- */

let registryReady: Promise<Client> | null = null;

function registry(): Promise<Client> {
  if (!registryReady) {
    registryReady = (async () => {
      assertRegistryConfig();
      ensureDirFor(REGISTRY_URL);
      const c = createClient({ url: REGISTRY_URL, authToken: REGISTRY_AUTH_TOKEN });
      await c.batch(
        [
          "create table if not exists shops (id text primary key not null, name text not null, db_url text not null, created_at integer not null)",
          "create table if not exists accounts (username text primary key not null, shop_id text not null, user_id text not null, created_at integer not null)",
          "create table if not exists login_attempts (username text primary key not null, failed_attempts integer not null default 0, locked_until integer not null default 0, updated_at integer not null)",
          "create index if not exists idx_login_attempts_locked_until on login_attempts(locked_until)",
        ],
        "write",
      );
      const columns = await c.execute("pragma table_info(shops)");
      if (!columns.rows.some((row) => String(row.name) === "db_auth_token")) {
        await c.execute("alter table shops add column db_auth_token text");
      }
      await adoptLegacyDatabase(c);
      return c;
    })();
    // A failed start is retried on the next request rather than cached forever.
    registryReady.catch(() => (registryReady = null));
  }
  return registryReady;
}

/** A single-shop install from before multi-shop: its database becomes shop "legacy". */
async function adoptLegacyDatabase(c: Client) {
  const { rows } = await c.execute("select count(*) as n from shops");
  if (Number(rows[0].n) > 0) return;
  const legacyUrl = process.env.DATABASE_URL;
  if (!legacyUrl) return;
  const legacy = createClient({ url: legacyUrl, authToken: authToken() });
  let users: { username: unknown; id: unknown }[] = [];
  try {
    users = (await legacy.execute("select id, username from users")).rows as typeof users;
  } catch {
    return; // not a FreetownPOS database yet
  } finally {
    legacy.close();
  }
  if (users.length === 0) return;
  await c.batch(
    [
      { sql: "insert into shops (id, name, db_url, created_at) values ('legacy', 'Existing shop', ?, ?)", args: [legacyUrl, Date.now()] },
      ...users.map((u) => ({
        sql: "insert or ignore into accounts (username, shop_id, user_id, created_at) values (?, 'legacy', ?, ?)",
        args: [String(u.username), String(u.id), Date.now()],
      })),
    ],
    "write",
  );
}

export async function findAccount(username: string) {
  const c = await registry();
  const { rows } = await c.execute({ sql: "select shop_id, user_id from accounts where username = ?", args: [username] });
  const row = rows[0];
  return row ? { shopId: String(row.shop_id), userId: String(row.user_id) } : null;
}

/** Reserves a username for one account. Throws CONFLICT if any shop already uses it. */
export async function claimUsername(username: string, shopId: string, userId: string) {
  const c = await registry();
  const res = await c.execute({
    sql: "insert or ignore into accounts (username, shop_id, user_id, created_at) values (?, ?, ?, ?)",
    args: [username, shopId, userId, Date.now()],
  });
  if (res.rowsAffected === 0) throw new ORPCError("CONFLICT", { message: "Username already exists" });
}

export async function releaseUsername(username: string) {
  const c = await registry();
  await c.execute({ sql: "delete from accounts where username = ?", args: [username] });
}

export async function loginLockRemaining(username: string) {
  const c = await registry();
  const { rows } = await c.execute({
    sql: "select locked_until from login_attempts where username = ?",
    args: [username],
  });
  return Math.max(0, Number(rows[0]?.locked_until ?? 0) - Date.now());
}

export async function recordFailedLogin(username: string) {
  const c = await registry();
  const now = Date.now();
  await c.execute({
    sql: `insert into login_attempts (username, failed_attempts, locked_until, updated_at)
      values (?, 1, 0, ?)
      on conflict(username) do update set
        failed_attempts = case
          when login_attempts.locked_until > ? then login_attempts.failed_attempts
          when login_attempts.failed_attempts + 1 >= 5 then 0
          else login_attempts.failed_attempts + 1
        end,
        locked_until = case
          when login_attempts.locked_until > ? then login_attempts.locked_until
          when login_attempts.failed_attempts + 1 >= 5 then ? + 900000
          else 0
        end,
        updated_at = excluded.updated_at`,
    args: [username, now, now, now, now],
  });
  return loginLockRemaining(username);
}

export async function clearLoginFailures(username: string) {
  const c = await registry();
  await c.execute({ sql: "delete from login_attempts where username = ?", args: [username] });
}

export async function shopExists(shopId: string) {
  const c = await registry();
  const { rows } = await c.execute({ sql: "select 1 from shops where id = ?", args: [shopId] });
  return rows.length > 0;
}

/** Creates a new shop database with the full schema and registers it. */
export async function createShop(shopId: string, name: string) {
  const c = await registry();
  const cloudProvisioning = Boolean(TURSO_API_TOKEN || TURSO_ORG || TURSO_GROUP);
  let dbUrl: string;
  let dbToken: string | undefined;
  let databaseName: string | undefined;
  if (cloudProvisioning) {
    const provisioned = await provisionTursoShop(shopId);
    dbUrl = provisioned.url;
    dbToken = provisioned.token;
    databaseName = provisioned.databaseName;
  } else {
    if (IS_PRODUCTION) throw new Error("Production shop signup cannot create local database files. Configure Turso provisioning variables.");
    mkdirSync(SHOP_DIR, { recursive: true });
    dbUrl = `file:${join(SHOP_DIR, `${shopId}.db`)}`;
  }
  const shopClient = createClient({ url: dbUrl, authToken: dbToken ?? authToken() });
  try {
    await shopClient.batch(
      SHOP_SCHEMA_STATEMENTS.map((sql) => ({ sql, args: [] })),
      "write",
    );
    await c.execute({
      sql: "insert into shops (id, name, db_url, db_auth_token, created_at) values (?, ?, ?, ?, ?)",
      args: [shopId, name, dbUrl, dbToken ?? null, Date.now()],
    });
  } catch (error) {
    if (databaseName && TURSO_ORG) {
      await tursoRequest(`/organizations/${encodeURIComponent(TURSO_ORG)}/databases/${encodeURIComponent(databaseName)}`, { method: "DELETE" }).catch(() => {});
    }
    throw error;
  } finally {
    shopClient.close();
  }
}

export async function removeShop(shopId: string) {
  const c = await registry();
  await c.execute({ sql: "delete from shops where id = ?", args: [shopId] });
  shops.delete(shopId);
}

/* ---------- Shop scope ---------- */

const shops = new Map<string, ShopDb>();

async function shopDb(shopId: string): Promise<ShopDb | null> {
  const cached = shops.get(shopId);
  if (cached) return cached;
  const c = await registry();
  const { rows } = await c.execute({ sql: "select db_url, db_auth_token from shops where id = ?", args: [shopId] });
  if (!rows[0]) return null;
  const token = rows[0].db_auth_token ? String(rows[0].db_auth_token) : authToken();
  const instance = drizzle(createClient({ url: String(rows[0].db_url), authToken: token }), { schema });
  shops.set(shopId, instance);
  return instance;
}

type Scope = { shopId: string; db: ShopDb };
const scope = new AsyncLocalStorage<Scope>();

/** Runs fn with `db` bound to one shop. */
export async function inShop<T>(shopId: string, fn: () => Promise<T>): Promise<T> {
  const instance = await shopDb(shopId);
  if (!instance) throw new ORPCError("NOT_FOUND", { message: "Shop not found" });
  return scope.run({ shopId, db: instance }, fn);
}

/** True when a request is inside a known shop. */
export const inAnyShop = () => scope.getStore() !== undefined;

/** Shop id of the current request. Throws when the request is not signed in to a shop. */
export function currentShopId(): string {
  const s = scope.getStore();
  if (!s) throw new ORPCError("UNAUTHORIZED", { message: "Please sign in" });
  return s.shopId;
}

/** Shop session tokens are "<shopId>.<random>". Returns the shop id part, or null. */
export function shopIdFromToken(token: string): string | null {
  const i = token.indexOf(".");
  return i > 0 ? token.slice(0, i) : null;
}

/** The current shop's database. Forwards every call to the shop bound by inShop. */
export const db = new Proxy({} as ShopDb, {
  get(_target, prop) {
    const s = scope.getStore();
    if (!s) throw new ORPCError("UNAUTHORIZED", { message: "Please sign in" });
    const value = Reflect.get(s.db, prop, s.db);
    return typeof value === "function" ? value.bind(s.db) : value;
  },
});
