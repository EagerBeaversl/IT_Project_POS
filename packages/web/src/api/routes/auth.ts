import { hashPassword, verifyPassword } from "../util/password";
import { z } from "zod";
import { and, count, eq, getTableName, ne, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { db } from "../database";
import * as schema from "../database/schema";
import { adminOnly, userFromHeaders } from "../middleware/auth";
import { newId } from "../util/ids";
import { audit } from "../util/audit";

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

export const auth = {
  login: base
    .input(z.object({ username: z.string().min(1), password: z.string().min(1) }))
    .handler(async ({ input }) => {
      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.username, input.username.trim().toLowerCase()));
      const ok = user && user.active && (await verifyPassword(input.password, user.passwordHash));
      if (!user || !ok) throw new ORPCError("UNAUTHORIZED", { message: "Wrong username or password" });
      const token = randomBytes(32).toString("hex");
      await db.insert(schema.sessions).values({ token, userId: user.id, createdAt: Date.now() });
      return { token, user: publicUser(user) };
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

  /** True until the first owner account exists. Public, so the app can show the setup screen. */
  setupStatus: base.handler(async () => {
    const [row] = await db.select({ n: count() }).from(schema.users);
    return { needsSetup: row.n === 0 };
  }),

  /** Creates the first owner account and signs it in. Refused once any account exists. */
  setupOwner: base
    .input(
      z.object({
        fullName: z.string().trim().min(2),
        username: z.string().trim().min(3).max(32),
        password: z.string().min(8),
      }),
    )
    .handler(async ({ input }) => {
      const [{ n }] = await db.select({ n: count() }).from(schema.users);
      if (n > 0) throw new ORPCError("CONFLICT", { message: "Setup is already complete. Sign in instead." });
      const username = input.username.toLowerCase();
      const [row] = await db
        .insert(schema.users)
        .values({
          id: newId(),
          username,
          fullName: input.fullName,
          role: "admin",
          passwordHash: await hashPassword(input.password),
          active: true,
          createdAt: Date.now(),
        })
        .returning();
      const token = randomBytes(32).toString("hex");
      await db.insert(schema.sessions).values({ token, userId: row.id, createdAt: Date.now() });
      return { token, user: publicUser(row) };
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
        password: z.string().min(6),
      }),
    )
    .handler(async ({ input, context }) => {
      const username = input.username.trim().toLowerCase();
      const [existing] = await db.select().from(schema.users).where(eq(schema.users.username, username));
      if (existing) throw new ORPCError("CONFLICT", { message: "Username already exists" });
      const [row] = await db
        .insert(schema.users)
        .values({
          id: newId(),
          username,
          fullName: input.fullName.trim(),
          role: input.role,
          passwordHash: await hashPassword(input.password),
          active: true,
          createdAt: Date.now(),
        })
        .returning();
      await audit(context.user, "staff", "create", `Added ${row.role} ${row.fullName} (${row.username})`);
      return publicUser(row);
    }),

  updateUser: adminOnly.input(z.object({
    id: z.string(), username: z.string().trim().min(3).max(32).regex(/^\S+$/, "Username cannot contain spaces"),
    fullName: z.string().trim().min(2).max(100), role: z.enum(["admin", "cashier"]), password: z.string().min(6).max(128).optional(),
  })).handler(async ({ input, context }) => {
    const { id, fullName, role, password } = input;
    const username = input.username.toLowerCase();
    if (id === context.user.id && (role !== "admin" || password)) {
      throw new ORPCError("BAD_REQUEST", { message: "You cannot change your own role or reset your own password here" });
    }
    const passwordHash = password ? await hashPassword(password) : undefined;
    return db.transaction(async (tx) => {
      await ensureAdmin(tx, context.user.id);
      const [duplicate] = await tx.select({ id: schema.users.id }).from(schema.users)
        .where(and(eq(schema.users.username, username), ne(schema.users.id, id)));
      if (duplicate) throw new ORPCError("CONFLICT", { message: "Username already exists" });
      const [row] = await tx.update(schema.users).set({ username, fullName, role, passwordHash }).where(eq(schema.users.id, id)).returning();
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Staff account not found" });
      if (id !== context.user.id) await tx.delete(schema.sessions).where(eq(schema.sessions.userId, id));
      await audit(context.user, "staff", "update", `Updated ${fullName} (${username}) — ${role}${password ? "; password reset" : ""}`, tx);
      return publicUser(row);
    });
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
      return { ok: true };
    });
  }),
};
