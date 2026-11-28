import { ORPCError } from "@orpc/server";
import { eq } from "drizzle-orm";
import { base } from "../__core/app";
import { db, inAnyShop } from "../database/tenant";
import * as schema from "../database/schema";

export type SessionUser = typeof schema.users.$inferSelect;

/** Reads "Authorization: Bearer <token>" and loads the matching active user from the request's shop. */
export async function userFromHeaders(headers: Headers): Promise<SessionUser | null> {
  const header = headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  // No shop in scope means the token is missing, malformed, or from before multi-shop sign-in.
  if (!token || !inAnyShop()) return null;
  const rows = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(eq(schema.sessions.token, token));
  const user = rows[0]?.user;
  if (!user || !user.active) return null;
  return user;
}

/** Any signed-in user. Handlers see a non-null context.user. */
export const authed = base.use(async ({ context, next }) => {
  const user = await userFromHeaders(context.headers);
  if (!user) throw new ORPCError("UNAUTHORIZED", { message: "Please sign in" });
  return next({ context: { user } });
});

/** Admin only. */
export const adminOnly = authed.use(async ({ context, next }) => {
  if (context.user.role !== "admin") {
    throw new ORPCError("FORBIDDEN", { message: "Admins only" });
  }
  return next();
});
