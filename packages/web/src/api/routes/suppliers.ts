import { z } from "zod";
import { eq, asc, desc, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId } from "../util/ids";
import { audit } from "../util/audit";

const supplierInput = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  contactName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  note: z.string().trim().max(200).optional(),
});

const orNull = (v: string | undefined) => (v === undefined ? undefined : v || null);

export const suppliers = {
  /** Active suppliers with order counts and what has been received from them. */
  list: adminOnly.input(z.object({ archived: z.boolean().optional() }).optional()).handler(async ({ input }) => {
    const rows = await db.select().from(schema.suppliers).where(eq(schema.suppliers.active, !input?.archived)).orderBy(asc(schema.suppliers.name));
    const stats = await db
      .select({
        supplierId: schema.purchaseOrders.supplierId,
        orders: sql<number>`count(*)`,
        open: sql<number>`sum(case when ${schema.purchaseOrders.status} = 'ordered' then 1 else 0 end)`,
        received: sql<number>`coalesce(sum(case when ${schema.purchaseOrders.status} = 'received' then ${schema.purchaseOrders.total} else 0 end), 0)`,
        lastDelivery: sql<number | null>`max(${schema.purchaseOrders.receivedAt})`,
      })
      .from(schema.purchaseOrders)
      .groupBy(schema.purchaseOrders.supplierId);
    const byId = new Map(stats.map((s) => [s.supplierId, s]));
    return rows.map((s) => {
      const st = byId.get(s.id);
      return {
        ...s,
        orders: Number(st?.orders ?? 0),
        openOrders: Number(st?.open ?? 0),
        receivedValue: Number(st?.received ?? 0),
        lastDelivery: st?.lastDelivery ? Number(st.lastDelivery) : null,
      };
    });
  }),

  /** Supplier and their delivery history (received purchase orders). */
  get: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input }) => {
    const [s] = await db.select().from(schema.suppliers).where(eq(schema.suppliers.id, input.id));
    if (!s) throw new ORPCError("NOT_FOUND", { message: "Supplier not found" });
    const orders = await db
      .select({
        id: schema.purchaseOrders.id,
        poNo: schema.purchaseOrders.poNo,
        status: schema.purchaseOrders.status,
        total: schema.purchaseOrders.total,
        createdAt: schema.purchaseOrders.createdAt,
        receivedAt: schema.purchaseOrders.receivedAt,
        itemCount: sql<number>`(select coalesce(sum(${schema.purchaseOrderItems.qty}), 0) from ${schema.purchaseOrderItems} where ${schema.purchaseOrderItems.poId} = ${schema.purchaseOrders.id})`,
      })
      .from(schema.purchaseOrders)
      .where(eq(schema.purchaseOrders.supplierId, input.id))
      .orderBy(desc(schema.purchaseOrders.createdAt))
      .limit(100);
    return { ...s, orders: orders.map((o) => ({ ...o, itemCount: Number(o.itemCount) })) };
  }),

  create: adminOnly.input(supplierInput).handler(async ({ input, context }) => {
    const [row] = await db
      .insert(schema.suppliers)
      .values({
        id: newId(),
        name: input.name,
        contactName: input.contactName || null,
        phone: input.phone || null,
        address: input.address || null,
        note: input.note || null,
        active: true,
        createdAt: Date.now(),
      })
      .returning();
    await audit(context.user, "supplier", "create", `Added supplier ${row.name}`);
    return row;
  }),

  update: adminOnly.input(supplierInput.partial().extend({ id: z.string() })).handler(async ({ input, context }) => {
    const { id, ...p } = input;
    const [row] = await db
      .update(schema.suppliers)
      .set({
        ...(p.name !== undefined && { name: p.name }),
        contactName: orNull(p.contactName),
        phone: orNull(p.phone),
        address: orNull(p.address),
        note: orNull(p.note),
      })
      .where(eq(schema.suppliers.id, id))
      .returning();
    if (!row) throw new ORPCError("NOT_FOUND", { message: "Supplier not found" });
    await audit(context.user, "supplier", "update", `Updated supplier ${row.name}`);
    return row;
  }),

  reactivate: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    return db.transaction(async (tx) => {
      const [row] = await tx.update(schema.suppliers).set({ active: true }).where(eq(schema.suppliers.id, input.id)).returning();
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Supplier not found" });
      await audit(context.user, "supplier", "activate", `Restored supplier ${row.name}`, tx);
      return { ok: true };
    });
  }),

  /** Unit cost paid per product, by supplier and order date. Cancelled orders are left out. */
  priceHistory: adminOnly.input(z.object({ productId: z.string().optional() }).optional()).handler(async ({ input }) => {
    const conditions = [sql`${schema.purchaseOrders.status} <> 'cancelled'`];
    if (input?.productId) conditions.push(sql`${schema.purchaseOrderItems.productId} = ${input.productId}`);
    const rows = await db
      .select({
        poId: schema.purchaseOrders.id,
        poNo: schema.purchaseOrders.poNo,
        status: schema.purchaseOrders.status,
        orderedAt: schema.purchaseOrders.createdAt,
        supplierId: schema.suppliers.id,
        supplierName: schema.suppliers.name,
        productId: schema.purchaseOrderItems.productId,
        productName: schema.purchaseOrderItems.productName,
        qty: schema.purchaseOrderItems.qty,
        unitCost: schema.purchaseOrderItems.unitCost,
      })
      .from(schema.purchaseOrderItems)
      .innerJoin(schema.purchaseOrders, eq(schema.purchaseOrderItems.poId, schema.purchaseOrders.id))
      .innerJoin(schema.suppliers, eq(schema.purchaseOrders.supplierId, schema.suppliers.id))
      .where(sql.join(conditions, sql` and `))
      .orderBy(asc(schema.purchaseOrders.createdAt))
      .limit(500);
    return rows.map((r) => ({ ...r, orderedAt: Number(r.orderedAt) }));
  }),

  deactivate: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [open] = await db
      .select({ n: sql<number>`count(*)` })
      .from(schema.purchaseOrders)
      .where(sql`${schema.purchaseOrders.supplierId} = ${input.id} and ${schema.purchaseOrders.status} = 'ordered'`);
    if (Number(open?.n ?? 0) > 0) throw new ORPCError("BAD_REQUEST", { message: "This supplier has open orders. Receive or cancel them first." });
    const [row] = await db.update(schema.suppliers).set({ active: false }).where(eq(schema.suppliers.id, input.id)).returning();
    if (row) await audit(context.user, "supplier", "remove", `Removed supplier ${row.name}`);
    return { ok: true };
  }),
};
