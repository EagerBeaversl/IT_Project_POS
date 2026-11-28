import { z } from "zod";
import { eq, desc, inArray, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId, dayKey } from "../util/ids";
import { audit } from "../util/audit";

const n = (v: number) => v.toLocaleString("en-GB");

async function loadOrder(id: string) {
  const [row] = await db
    .select({ po: schema.purchaseOrders, supplierName: schema.suppliers.name, userName: schema.users.fullName })
    .from(schema.purchaseOrders)
    .innerJoin(schema.suppliers, eq(schema.purchaseOrders.supplierId, schema.suppliers.id))
    .innerJoin(schema.users, eq(schema.purchaseOrders.userId, schema.users.id))
    .where(eq(schema.purchaseOrders.id, id));
  if (!row) throw new ORPCError("NOT_FOUND", { message: "Purchase order not found" });
  const items = await db.select().from(schema.purchaseOrderItems).where(eq(schema.purchaseOrderItems.poId, id));
  return { ...row.po, supplierName: row.supplierName, userName: row.userName, items };
}

export const purchases = {
  onOrder: adminOnly.handler(async () => {
    const rows = await db.select({
      productId: schema.purchaseOrderItems.productId,
      units: sql<number>`sum(${schema.purchaseOrderItems.qty} - ${schema.purchaseOrderItems.receivedQty})`,
    }).from(schema.purchaseOrderItems)
      .innerJoin(schema.purchaseOrders, eq(schema.purchaseOrders.id, schema.purchaseOrderItems.poId))
      .where(eq(schema.purchaseOrders.status, "ordered"))
      .groupBy(schema.purchaseOrderItems.productId);
    return Object.fromEntries(rows.map((r) => [r.productId, Number(r.units)]));
  }),

  list: adminOnly
    .input(z.object({ status: z.enum(["ordered", "received", "cancelled"]).optional() }))
    .handler(async ({ input }) => {
      const rows = await db
        .select({
          id: schema.purchaseOrders.id,
          poNo: schema.purchaseOrders.poNo,
          status: schema.purchaseOrders.status,
          total: schema.purchaseOrders.total,
          createdAt: schema.purchaseOrders.createdAt,
          receivedAt: schema.purchaseOrders.receivedAt,
          supplierName: schema.suppliers.name,
          itemCount: sql<number>`(select coalesce(sum(${schema.purchaseOrderItems.qty}), 0) from ${schema.purchaseOrderItems} where ${schema.purchaseOrderItems.poId} = ${schema.purchaseOrders.id})`,
        })
        .from(schema.purchaseOrders)
        .innerJoin(schema.suppliers, eq(schema.purchaseOrders.supplierId, schema.suppliers.id))
        .where(input.status ? eq(schema.purchaseOrders.status, input.status) : undefined)
        .orderBy(desc(schema.purchaseOrders.createdAt))
        .limit(200);
      return rows.map((r) => ({ ...r, itemCount: Number(r.itemCount) }));
    }),

  get: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input }) => loadOrder(input.id)),

  /** Places an order with a supplier. Nothing reaches stock until it is received. */
  create: adminOnly
    .input(
      z.object({
        supplierId: z.string(),
        note: z.string().trim().max(200).optional(),
        items: z
          .array(z.object({ productId: z.string(), qty: z.number().int().positive(), unitCost: z.number().int().min(0) }))
          .min(1, "Add at least one product"),
      }),
    )
    .handler(async ({ input, context }) => {
      const [supplier] = await db.select().from(schema.suppliers).where(eq(schema.suppliers.id, input.supplierId));
      if (!supplier || !supplier.active) throw new ORPCError("NOT_FOUND", { message: "Supplier not found" });
      const ids = [...new Set(input.items.map((i) => i.productId))];
      if (ids.length !== input.items.length) throw new ORPCError("BAD_REQUEST", { message: "Each product can only be on the order once" });
      const products = await db.select().from(schema.products).where(inArray(schema.products.id, ids));
      const byId = new Map(products.map((p) => [p.id, p]));
      const lines = input.items.map((i) => {
        const p = byId.get(i.productId);
        if (!p || !p.active) throw new ORPCError("NOT_FOUND", { message: "A product is no longer on the price list" });
        return { product: p, qty: i.qty, unitCost: i.unitCost, lineTotal: i.qty * i.unitCost };
      });
      const total = lines.reduce((s, l) => s + l.lineTotal, 0);
      const now = Date.now();
      const id = newId();
      const poNo = `PO-${dayKey(now).replace(/-/g, "")}-${now.toString(36).toUpperCase().slice(-4)}`;
      await db.transaction(async (tx) => {
        await tx.insert(schema.purchaseOrders).values({
          id,
          poNo,
          supplierId: supplier.id,
          status: "ordered",
          total,
          note: input.note || null,
          userId: context.user.id,
          createdAt: now,
        });
        await tx.insert(schema.purchaseOrderItems).values(
          lines.map((l) => ({
            id: newId(),
            poId: id,
            productId: l.product.id,
            productName: l.product.name,
            qty: l.qty,
            unitCost: l.unitCost,
            lineTotal: l.lineTotal,
            receivedQty: 0,
          })),
        );
        await audit(context.user, "purchase", "create", `Ordered ${poNo} from ${supplier.name}: ${lines.length} product${lines.length === 1 ? "" : "s"}, ${n(total)}`, tx);
      });
      return { id, poNo };
    }),

  /**
   * Receives an order into stock. Each line can be received short (a smaller qty than ordered).
   * Optionally updates each product's cost price to the order's unit cost.
   */
  receive: adminOnly
    .input(
      z.object({
        id: z.string(),
        lines: z.array(z.object({ itemId: z.string(), receivedQty: z.number().int().min(0) })),
        updateCosts: z.boolean().default(false),
      }),
    )
    .handler(async ({ input, context }) => {
      const po = await loadOrder(input.id);
      if (po.status !== "ordered") throw new ORPCError("CONFLICT", { message: `This order is already ${po.status}` });
      const got = new Map(input.lines.map((l) => [l.itemId, l.receivedQty]));
      const lines = po.items.map((i) => {
        const q = got.get(i.id) ?? i.qty;
        if (q > i.qty) throw new ORPCError("BAD_REQUEST", { message: `More ${i.productName} received than ordered. Order ${i.qty}.` });
        return { ...i, receivedQty: q };
      });
      if (lines.every((l) => l.receivedQty === 0)) throw new ORPCError("BAD_REQUEST", { message: "Nothing received. Cancel the order instead." });
      const receivedTotal = lines.reduce((s, l) => s + l.receivedQty * l.unitCost, 0);
      const now = Date.now();
      const products = await db.select().from(schema.products).where(inArray(schema.products.id, lines.map((l) => l.productId)));
      const costById = new Map(products.map((p) => [p.id, p.costPrice]));

      await db.transaction(async (tx) => {
        for (const l of lines) {
          await tx.update(schema.purchaseOrderItems).set({ receivedQty: l.receivedQty }).where(eq(schema.purchaseOrderItems.id, l.id));
          if (l.receivedQty > 0) {
            await tx.insert(schema.stockMovements).values({
              id: newId(),
              productId: l.productId,
              type: "receive",
              qty: l.receivedQty,
              reason: `${po.poNo} from ${po.supplierName}`,
              userId: context.user.id,
              createdAt: now,
            });
            const oldCost = costById.get(l.productId);
            if (input.updateCosts && oldCost !== undefined && oldCost !== l.unitCost) {
              await tx.update(schema.products).set({ costPrice: l.unitCost }).where(eq(schema.products.id, l.productId));
              await audit(context.user, "product", "price", `${l.productName}: cost ${n(oldCost)} to ${n(l.unitCost)} (from ${po.poNo})`, tx);
            }
          }
        }
        await tx
          .update(schema.purchaseOrders)
          .set({ status: "received", total: receivedTotal, receivedAt: now, receivedBy: context.user.id })
          .where(eq(schema.purchaseOrders.id, po.id));
        const short = lines.filter((l) => l.receivedQty < l.qty).length;
        await audit(
          context.user,
          "purchase",
          "receive",
          `Received ${po.poNo} from ${po.supplierName}: ${n(receivedTotal)}${short ? `, ${short} line${short === 1 ? "" : "s"} short` : ""}`,
          tx,
        );
      });
      return { ok: true, total: receivedTotal };
    }),

  cancel: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const po = await loadOrder(input.id);
    if (po.status !== "ordered") throw new ORPCError("CONFLICT", { message: `This order is already ${po.status}` });
    await db.update(schema.purchaseOrders).set({ status: "cancelled" }).where(eq(schema.purchaseOrders.id, po.id));
    await audit(context.user, "purchase", "cancel", `Cancelled ${po.poNo} from ${po.supplierName}`);
    return { ok: true };
  }),
};
