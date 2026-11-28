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

const REGISTRY_URL = process.env.REGISTRY_URL || "file:../../local-data/registry.db";
const SHOP_DIR = join(dirname(resolve(REGISTRY_URL.replace(/^file:/, ""))), "shops");

const ensureDirFor = (url: string) => {
  if (url.startsWith("file:")) mkdirSync(dirname(resolve(url.slice(5))), { recursive: true });
};

const authToken = () => process.env.DATABASE_AUTH_TOKEN || undefined;

/* ---------- Registry ---------- */

let registryReady: Promise<Client> | null = null;

function registry(): Promise<Client> {
  if (!registryReady) {
    registryReady = (async () => {
      ensureDirFor(REGISTRY_URL);
      const c = createClient({ url: REGISTRY_URL });
      await c.batch(
        [
          "create table if not exists shops (id text primary key not null, name text not null, db_url text not null, created_at integer not null)",
          "create table if not exists accounts (username text primary key not null, shop_id text not null, user_id text not null, created_at integer not null)",
        ],
        "write",
      );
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

export async function shopExists(shopId: string) {
  const c = await registry();
  const { rows } = await c.execute({ sql: "select 1 from shops where id = ?", args: [shopId] });
  return rows.length > 0;
}

/** Creates a new shop database with the full schema and registers it. */
export async function createShop(shopId: string, name: string) {
  const c = await registry();
  mkdirSync(SHOP_DIR, { recursive: true });
  const dbUrl = `file:${join(SHOP_DIR, `${shopId}.db`)}`;
  const shopClient = createClient({ url: dbUrl, authToken: authToken() });
  try {
    await shopClient.batch(
      SHOP_SCHEMA_STATEMENTS.map((sql) => ({ sql, args: [] })),
      "write",
    );
  } finally {
    shopClient.close();
  }
  await c.execute({
    sql: "insert into shops (id, name, db_url, created_at) values (?, ?, ?, ?)",
    args: [shopId, name, dbUrl, Date.now()],
  });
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
  const { rows } = await c.execute({ sql: "select db_url from shops where id = ?", args: [shopId] });
  if (!rows[0]) return null;
  const instance = drizzle(createClient({ url: String(rows[0].db_url), authToken: authToken() }), { schema });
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
