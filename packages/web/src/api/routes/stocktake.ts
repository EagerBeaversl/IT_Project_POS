import { z } from "zod";
import { eq, desc, asc, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId, dayKey } from "../util/ids";
import { audit } from "../util/audit";
import { stockLevels } from "./stock";

async function openTake() {
  const [row] = await db.select().from(schema.stocktakes).where(eq(schema.stocktakes.status, "open"));
  return row ?? null;
}

async function linesOf(stocktakeId: string) {
  return db
    .select({
      id: schema.stocktakeLines.id,
      productId: schema.stocktakeLines.productId,
      productName: schema.stocktakeLines.productName,
      sku: schema.products.sku,
      category: schema.products.category,
      costPrice: schema.products.costPrice,
      counted: schema.stocktakeLines.counted,
      systemQty: schema.stocktakeLines.systemQty,
      variance: schema.stocktakeLines.variance,
    })
    .from(schema.stocktakeLines)
    .innerJoin(schema.products, eq(schema.stocktakeLines.productId, schema.products.id))
    .where(eq(schema.stocktakeLines.stocktakeId, stocktakeId))
    .orderBy(asc(schema.products.category), asc(schema.stocktakeLines.productName));
}

export const stocktake = {
  /** The open stocktake with live system stock per line, or null. */
  current: adminOnly.handler(async () => {
    const take = await openTake();
    if (!take) return null;
    const [lines, levels] = await Promise.all([linesOf(take.id), stockLevels()]);
    return {
      ...take,
      lines: lines.map((l) => ({ ...l, onHand: levels[l.productId] ?? 0 })),
    };
  }),

  /** Opens a count sheet for every active product. Only one may be open. */
  start: adminOnly.input(z.object({ note: z.string().trim().max(160).optional() })).handler(async ({ input, context }) => {
    if (await openTake()) throw new ORPCError("CONFLICT", { message: "A stocktake is already open. Post or cancel it first." });
    const products = await db.select().from(schema.products).where(eq(schema.products.active, true));
    if (products.length === 0) throw new ORPCError("BAD_REQUEST", { message: "Add products before starting a stocktake" });
    const [count] = await db.select({ n: sql<number>`count(*)` }).from(schema.stocktakes);
    const ref = `ST-${dayKey(Date.now()).replaceAll("-", "")}-${String(Number(count?.n ?? 0) + 1).padStart(3, "0")}`;
    const id = newId();
    await db.transaction(async (tx) => {
      await tx.insert(schema.stocktakes).values({
        id,
        ref,
        status: "open",
        note: input.note || null,
        userId: context.user.id,
        createdAt: Date.now(),
      });
      await tx.insert(schema.stocktakeLines).values(
        products.map((p) => ({ id: newId(), stocktakeId: id, productId: p.id, productName: p.name, counted: null })),
      );
      await audit(context.user, "stocktake", "start", `Started stocktake ${ref} for ${products.length} products`, tx);
    });
    return { id, ref };
  }),

  /** Records (or clears) the counted quantity for one line of the open stocktake. */
  setCount: adminOnly
    .input(z.object({ lineId: z.string(), counted: z.number().int().min(0, "Count cannot be negative").nullable() }))
    .handler(async ({ input }) => {
      const take = await openTake();
      if (!take) throw new ORPCError("BAD_REQUEST", { message: "No stocktake is open" });
      const [line] = await db.select().from(schema.stocktakeLines).where(eq(schema.stocktakeLines.id, input.lineId));
      if (!line || line.stocktakeId !== take.id) throw new ORPCError("NOT_FOUND", { message: "Line not found" });
      await db.update(schema.stocktakeLines).set({ counted: input.counted }).where(eq(schema.stocktakeLines.id, input.lineId));
      return { ok: true };
    }),

  /** Sets stock to the counted figures by posting adjust movements. Uncounted lines are left alone. */
  post: adminOnly.handler(async ({ context }) => {
    const take = await openTake();
    if (!take) throw new ORPCError("BAD_REQUEST", { message: "No stocktake is open" });
    const lines = await db.select().from(schema.stocktakeLines).where(eq(schema.stocktakeLines.stocktakeId, take.id));
    const counted = lines.filter((l) => l.counted !== null);
    if (counted.length === 0) throw new ORPCError("BAD_REQUEST", { message: "Count at least one product before posting" });
    const levels = await stockLevels();
    const now = Date.now();
    let changed = 0;
    let unitsDiff = 0;
    await db.transaction(async (tx) => {
      for (const l of counted) {
        const systemQty = levels[l.productId] ?? 0;
        const variance = (l.counted as number) - systemQty;
        await tx.update(schema.stocktakeLines).set({ systemQty, variance }).where(eq(schema.stocktakeLines.id, l.id));
        if (variance !== 0) {
          changed += 1;
          unitsDiff += variance;
          await tx.insert(schema.stockMovements).values({
            id: newId(),
            productId: l.productId,
            type: "adjust",
            qty: variance,
            reason: `Stocktake ${take.ref}`,
            userId: context.user.id,
            createdAt: now,
          });
        }
      }
      await tx
        .update(schema.stocktakes)
        .set({ status: "posted", postedAt: now, postedBy: context.user.id })
        .where(eq(schema.stocktakes.id, take.id));
      await audit(
        context.user,
        "stocktake",
        "post",
        `Posted ${take.ref}: ${counted.length} counted, ${changed} adjusted, net ${unitsDiff > 0 ? "+" : ""}${unitsDiff} units`,
        tx,
      );
    });
    return { ok: true, counted: counted.length, changed, unitsDiff };
  }),

  cancel: adminOnly.handler(async ({ context }) => {
    const take = await openTake();
    if (!take) throw new ORPCError("BAD_REQUEST", { message: "No stocktake is open" });
    await db.update(schema.stocktakes).set({ status: "cancelled" }).where(eq(schema.stocktakes.id, take.id));
    await audit(context.user, "stocktake", "cancel", `Cancelled stocktake ${take.ref}`);
    return { ok: true };
  }),

  /** Past stocktakes with their variance totals. */
  history: adminOnly.handler(async () => {
    const rows = await db
      .select({
        id: schema.stocktakes.id,
        ref: schema.stocktakes.ref,
        status: schema.stocktakes.status,
        note: schema.stocktakes.note,
        createdAt: schema.stocktakes.createdAt,
        postedAt: schema.stocktakes.postedAt,
        userName: schema.users.fullName,
        counted: sql<number>`(select count(*) from ${schema.stocktakeLines} where ${schema.stocktakeLines.stocktakeId} = ${schema.stocktakes.id} and ${schema.stocktakeLines.counted} is not null)`,
        adjusted: sql<number>`(select count(*) from ${schema.stocktakeLines} where ${schema.stocktakeLines.stocktakeId} = ${schema.stocktakes.id} and ${schema.stocktakeLines.variance} != 0)`,
        netUnits: sql<number>`(select coalesce(sum(${schema.stocktakeLines.variance}), 0) from ${schema.stocktakeLines} where ${schema.stocktakeLines.stocktakeId} = ${schema.stocktakes.id})`,
        valueDiff: sql<number>`(select coalesce(sum(${schema.stocktakeLines.variance} * ${schema.products.costPrice}), 0) from ${schema.stocktakeLines} inner join ${schema.products} on ${schema.products.id} = ${schema.stocktakeLines.productId} where ${schema.stocktakeLines.stocktakeId} = ${schema.stocktakes.id})`,
      })
      .from(schema.stocktakes)
      .innerJoin(schema.users, eq(schema.stocktakes.userId, schema.users.id))
      .where(sql`${schema.stocktakes.status} != 'open'`)
      .orderBy(desc(schema.stocktakes.createdAt))
      .limit(50);
    return rows.map((r) => ({
      ...r,
      counted: Number(r.counted),
      adjusted: Number(r.adjusted),
      netUnits: Number(r.netUnits),
      valueDiff: Number(r.valueDiff),
    }));
  }),
};
