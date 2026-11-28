import { hashPassword, verifyPassword } from "../util/password";
import { z } from "zod";
import { and, count, eq, getTableName, ne, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { currentShopId, db, claimUsername, createShop, findAccount, inShop, releaseUsername, removeShop } from "../database/tenant";
import * as schema from "../database/schema";
import { adminOnly, userFromHeaders } from "../middleware/auth";
import { newId } from "../util/ids";
import { audit } from "../util/audit";
import { SETTINGS_ID } from "../util/shop";

const publicUser = (u: typeof schema.users.$inferSelect) => ({
  id: u.id,
  username: u.username,
  fullName: u.fullName,
  role: u.role,
  active: u.active,
});

// Counts activity by the actor, not staff records merely mentioned in someone else's audit.
const hasActivity = sql<boolean>`case when ${sql.join([
  schema.stockMovements.userId, schema.sales.userId, schema.cashUps.userId,
  schema.customerLedger.userId, schema.purchaseOrders.userId, schema.purchaseOrders.receivedBy,
  schema.expenses.userId, schema.stocktakes.userId, schema.stocktakes.postedBy, schema.auditLog.userId,
].map((col) => sql`exists (select 1 from ${sql.identifier(getTableName(col.table))} where ${col} = "users"."id")`), sql` or `)} then 1 else 0 end`.mapWith(Boolean);

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
async function ensureAdmin(tx: Tx, actorId: string) {
  const [actor] = await tx.select({ role: schema.users.role, active: schema.users.active }).from(schema.users).where(eq(schema.users.id, actorId));
  if (!actor?.active || actor.role !== "admin") throw new ORPCError("FORBIDDEN", { message: "Admins only" });
}

const PIN_RULE = z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits");

// A 4-digit PIN has only 10,000 values, so wrong attempts are throttled per username.
const MAX_FAILED_LOGINS = 5;
const LOCK_MS = 15 * 60 * 1000;
const failedLogins = new Map<string, { fails: number; lockedUntil: number }>();

type LoginInput = { pin?: string; password?: string };

/** Checks the PIN or password inside the account's shop and opens a session there. */
async function checkCredentials(shopId: string, username: string, input: LoginInput) {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.username, username));
  if (!user?.active) return null;
  const ok = input.pin
    ? Boolean(user.pinHash) && (await verifyPassword(input.pin, user.pinHash as string))
    : await verifyPassword(input.password ?? "", user.passwordHash);
  if (!ok) return null;
  const token = `${shopId}.${randomBytes(32).toString("hex")}`;
  await db.insert(schema.sessions).values({ token, userId: user.id, createdAt: Date.now() });
  return { token, user: publicUser(user) };
}

export const auth = {
  /** Signs in with username and PIN (the normal sign-in) or, when a password is sent instead, with the password. */
  login: base
    .input(
      z
        .object({
          username: z.string().min(1),
          pin: PIN_RULE.optional(),
          password: z.string().min(1).optional(),
        })
        .refine((v) => Boolean(v.pin || v.password), { message: "Enter your PIN" }),
    )
    .handler(async ({ input }) => {
      const key = input.username.trim().toLowerCase();
      const state = failedLogins.get(key);
      if (state && state.lockedUntil > Date.now()) {
        throw new ORPCError("TOO_MANY_REQUESTS", { message: "Too many wrong attempts. Wait 15 minutes and try again." });
      }
      const account = await findAccount(key);
      const session = account ? await inShop(account.shopId, () => checkCredentials(account.shopId, key, input)) : null;
      if (!session) {
        const fails = (state?.fails ?? 0) + 1;
        failedLogins.set(key, fails >= MAX_FAILED_LOGINS ? { fails: 0, lockedUntil: Date.now() + LOCK_MS } : { fails, lockedUntil: 0 });
        throw new ORPCError("UNAUTHORIZED", { message: "Wrong username or PIN" });
      }
      failedLogins.delete(key);
      return session;
    }),

  logout: base.handler(async ({ context }) => {
    const header = context.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (token) await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    return { ok: true };
  }),

  me: base.handler(async ({ context }) => {
    const user = await userFromHeaders(context.headers);
    return user ? publicUser(user) : null;
  }),

  /** Opens a new shop with its own database and makes the signer its owner. Anyone can sign up. */
  signUp: base
    .input(
      z.object({
        shopName: z.string().trim().min(2).max(80),
        fullName: z.string().trim().min(2).max(100),
        username: z.string().trim().min(3).max(32).regex(/^\S+$/, "Username cannot contain spaces"),
        pin: PIN_RULE,
        password: z.string().min(6).max(128).optional(),
      }),
    )
    .handler(async ({ input }) => {
      const username = input.username.toLowerCase();
      const shopId = `shop_${randomBytes(8).toString("hex")}`;
      const userId = newId();
      await claimUsername(username, shopId, userId);
      try {
        await createShop(shopId, input.shopName.trim());
        return await inShop(shopId, async () => {
          await db.insert(schema.settings).values({ id: SETTINGS_ID, shopName: input.shopName.trim(), updatedAt: Date.now() });
          const [row] = await db
            .insert(schema.users)
            .values({
              id: userId,
              username,
              fullName: input.fullName.trim(),
              role: "admin",
              // Without a password the owner signs in with the PIN only; a random hash is stored so password sign-in cannot succeed.
              passwordHash: await hashPassword(input.password ?? randomBytes(32).toString("hex")),
              pinHash: await hashPassword(input.pin),
              active: true,
              createdAt: Date.now(),
            })
            .returning();
          const token = `${shopId}.${randomBytes(32).toString("hex")}`;
          await db.insert(schema.sessions).values({ token, userId: row.id, createdAt: Date.now() });
          return { token, user: publicUser(row) };
        });
      } catch (err) {
        await releaseUsername(username);
        await removeShop(shopId);
        throw err;
      }
    }),

  listUsers: adminOnly.handler(async () => {
    const rows = await db.select({ user: schema.users, hasActivity }).from(schema.users).orderBy(schema.users.fullName);
    return rows.map(({ user, hasActivity: used }) => ({ ...publicUser(user), hasActivity: used }));
  }),

  createUser: adminOnly
    .input(
      z.object({
        username: z.string().trim().min(3).max(32).regex(/^\S+$/, "Username cannot contain spaces"),
        fullName: z.string().trim().min(2).max(100),
        role: z.enum(["admin", "cashier"]),
        pin: PIN_RULE,
        password: z.string().min(6).max(128).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const username = input.username.trim().toLowerCase();
      const [existing] = await db.select().from(schema.users).where(eq(schema.users.username, username));
      if (existing) throw new ORPCError("CONFLICT", { message: "Username already exists" });
      const id = newId();
      await claimUsername(username, currentShopId(), id);
      let row: typeof schema.users.$inferSelect | undefined;
      try {
        [row] = await db
          .insert(schema.users)
          .values({
            id,
            username,
            fullName: input.fullName.trim(),
            role: input.role,
            passwordHash: await hashPassword(input.password ?? randomBytes(32).toString("hex")),
            pinHash: await hashPassword(input.pin),
            active: true,
            createdAt: Date.now(),
          })
          .returning();
      } catch (err) {
        await releaseUsername(username);
        throw err;
      }
      await audit(context.user, "staff", "create", `Added ${row.role} ${row.fullName} (${row.username})`);
      return publicUser(row);
    }),

  updateUser: adminOnly.input(z.object({
    id: z.string(), username: z.string().trim().min(3).max(32).regex(/^\S+$/, "Username cannot contain spaces"),
    fullName: z.string().trim().min(2).max(100), role: z.enum(["admin", "cashier"]), password: z.string().min(6).max(128).optional(),
    pin: PIN_RULE.optional(),
  })).handler(async ({ input, context }) => {
    const { id, fullName, role, password, pin } = input;
    const username = input.username.toLowerCase();
    // An admin may change their own PIN here, but not their own role or password.
    if (id === context.user.id && (role !== "admin" || password)) {
      throw new ORPCError("BAD_REQUEST", { message: "You cannot change your own role or reset your own password here" });
    }
    const passwordHash = password ? await hashPassword(password) : undefined;
    const pinHash = pin ? await hashPassword(pin) : undefined;
    const [before] = await db.select({ username: schema.users.username }).from(schema.users).where(eq(schema.users.id, id));
    const renaming = Boolean(before) && before.username !== username;
    if (renaming) await claimUsername(username, currentShopId(), id);
    try {
      const result = await db.transaction(async (tx) => {
        await ensureAdmin(tx, context.user.id);
        const [duplicate] = await tx.select({ id: schema.users.id }).from(schema.users)
          .where(and(eq(schema.users.username, username), ne(schema.users.id, id)));
        if (duplicate) throw new ORPCError("CONFLICT", { message: "Username already exists" });
        const [row] = await tx.update(schema.users).set({ username, fullName, role, passwordHash, pinHash }).where(eq(schema.users.id, id)).returning();
        if (!row) throw new ORPCError("NOT_FOUND", { message: "Staff account not found" });
        if (id !== context.user.id) await tx.delete(schema.sessions).where(eq(schema.sessions.userId, id));
        await audit(context.user, "staff", "update", `Updated ${fullName} (${username}) — ${role}${password ? "; password reset" : ""}${pin ? "; PIN changed" : ""}`, tx);
        return publicUser(row);
      });
      if (renaming) await releaseUsername(before.username);
      return result;
    } catch (err) {
      if (renaming) await releaseUsername(username);
      throw err;
    }
  }),

  setUserActive: adminOnly.input(z.object({ id: z.string(), active: z.boolean() })).handler(async ({ input, context }) => {
    if (input.id === context.user.id) throw new ORPCError("BAD_REQUEST", { message: "You cannot disable your own account" });
    return db.transaction(async (tx) => {
      await ensureAdmin(tx, context.user.id);
      const [row] = await tx.update(schema.users).set({ active: input.active }).where(eq(schema.users.id, input.id)).returning();
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Staff account not found" });
      if (!input.active) await tx.delete(schema.sessions).where(eq(schema.sessions.userId, input.id));
      await audit(context.user, "staff", input.active ? "activate" : "deactivate", `${input.active ? "Re-activated" : "Deactivated"} ${row.fullName} (${row.username})`, tx);
      return { ok: true };
    });
  }),

  deleteUser: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    if (input.id === context.user.id) throw new ORPCError("BAD_REQUEST", { message: "You cannot delete your own account" });
    return db.transaction(async (tx) => {
      // Checking the actor inside the write transaction also preserves the last active admin.
      await ensureAdmin(tx, context.user.id);
      const [row] = await tx.select({ fullName: schema.users.fullName, username: schema.users.username, hasActivity })
        .from(schema.users).where(eq(schema.users.id, input.id));
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Staff account not found" });
      if (row.hasActivity) throw new ORPCError("CONFLICT", { message: "This account has recorded activity. Disable it to keep its history." });
      await tx.delete(schema.sessions).where(eq(schema.sessions.userId, input.id));
      await tx.delete(schema.users).where(eq(schema.users.id, input.id));
      await audit(context.user, "staff", "delete", `Deleted unused account ${row.fullName} (${row.username})`, tx);
      return { ok: true, username: row.username };
    }).then(async (res) => {
      await releaseUsername(res.username);
      return { ok: true };
    });
  }),
};
