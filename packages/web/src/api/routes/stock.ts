import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId } from "../util/ids";
import { audit } from "../util/audit";

/** Stock on hand per product id, summed from movements. */
export async function stockLevels(): Promise<Record<string, number>> {
  const rows = await db
    .select({
      productId: schema.stockMovements.productId,
      qty: sql<number>`sum(${schema.stockMovements.qty})`,
    })
    .from(schema.stockMovements)
    .groupBy(schema.stockMovements.productId);
  return Object.fromEntries(rows.map((r) => [r.productId, Number(r.qty)]));
}

export const stock = {
  levels: authed.handler(async () => stockLevels()),

  receive: authed
    .input(z.object({ productId: z.string(), qty: z.number().int().positive(), reason: z.string().optional() }))
    .handler(async ({ input, context }) => {
      const [p] = await db.select().from(schema.products).where(eq(schema.products.id, input.productId));
      if (!p) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
      await db.insert(schema.stockMovements).values({
        id: newId(),
        productId: input.productId,
        type: "receive",
        qty: input.qty,
        reason: input.reason ?? "Delivery received",
        userId: context.user.id,
        createdAt: Date.now(),
      });
      await audit(context.user, "stock", "receive", `Received ${input.qty} of ${p.name}${input.reason ? ` (${input.reason})` : ""}`);
      return { ok: true };
    }),

  /** Manual correction. Admin reason required; resulting stock may not go below zero. */
  adjust: authed
    .input(z.object({ productId: z.string(), qty: z.number().int().refine((n) => n !== 0, "Qty cannot be zero"), reason: z.string().min(3) }))
    .handler(async ({ input, context }) => {
      const levels = await stockLevels();
      const current = levels[input.productId] ?? 0;
      if (current + input.qty < 0) {
        throw new ORPCError("BAD_REQUEST", { message: `Only ${current} in stock` });
      }
      const [p] = await db.select().from(schema.products).where(eq(schema.products.id, input.productId));
      if (!p) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
      await db.insert(schema.stockMovements).values({
        id: newId(),
        productId: input.productId,
        type: "adjust",
        qty: input.qty,
        reason: input.reason,
        userId: context.user.id,
        createdAt: Date.now(),
      });
      await audit(context.user, "stock", "adjust", `${p.name}: ${input.qty > 0 ? "+" : ""}${input.qty} (${current} to ${current + input.qty}). ${input.reason}`);
      return { ok: true };
    }),

  movements: authed.input(z.object({ productId: z.string().optional() })).handler(async ({ input }) => {
    const base = db
      .select({
        id: schema.stockMovements.id,
        productId: schema.stockMovements.productId,
        productName: schema.products.name,
        type: schema.stockMovements.type,
        qty: schema.stockMovements.qty,
        reason: schema.stockMovements.reason,
        userName: schema.users.fullName,
        createdAt: schema.stockMovements.createdAt,
      })
      .from(schema.stockMovements)
      .innerJoin(schema.products, eq(schema.stockMovements.productId, schema.products.id))
      .innerJoin(schema.users, eq(schema.stockMovements.userId, schema.users.id));
    const q = input.productId ? base.where(eq(schema.stockMovements.productId, input.productId)) : base;
    return q.orderBy(desc(schema.stockMovements.createdAt)).limit(200);
  }),
};
