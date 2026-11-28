import { z } from "zod";
import { eq, asc, and, ne, getTableColumns } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed, adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId } from "../util/ids";
import { stockLevels } from "./stock";
import { audit } from "../util/audit";
import { normalizeProductPhoto, saveProductPhoto, photoInput } from "../util/product-photo";
import { demoCatalog } from "../util/demo-catalog";

const productInput = z.object({
  sku: z.string().trim().min(1).max(40),
  barcode: z.string().trim().regex(/^\d{8,14}$/, "Barcode must be 8–14 digits").nullable().optional(),
  name: z.string().min(1),
  category: z.string().min(1),
  costPrice: z.number().int().min(0),
  sellPrice: z.number().int().min(0),
  reorderLevel: z.number().int().min(0),
});

const sampleBySku = new Map(demoCatalog.map((p) => [p.sku as string, p.barcode]));

export const products = {
  /** All active products with current stock on hand. */
  list: authed.handler(async () => {
    const rows = await db
      .select({ ...getTableColumns(schema.products), customPhoto: schema.productPhotos.key, photoOverride: schema.productPhotos.productId })
      .from(schema.products)
      .leftJoin(schema.productPhotos, eq(schema.products.id, schema.productPhotos.productId))
      .where(eq(schema.products.active, true))
      .orderBy(asc(schema.products.name));
    const stock = await stockLevels();
    return rows.map(({ customPhoto, photoOverride, ...p }) => ({
      ...p, stock: stock[p.id] ?? 0,
      photoKind: customPhoto ? "photo" as const : !photoOverride && sampleBySku.get(p.sku) === p.barcode ? "sample" as const : null,
      photoUrl: customPhoto ? `/api/product-photos/${customPhoto}` : !photoOverride && sampleBySku.get(p.sku) === p.barcode ? `/catalog/${p.sku}.webp` : null,
    }));
  }),

  create: adminOnly.input(productInput.extend({ photo: photoInput, openingStock: z.number().int().min(0).max(1_000_000).default(0) })).handler(async ({ input, context }) => {
    const { openingStock, photo, ...product } = input;
    const jpeg = await normalizeProductPhoto(photo);
    const now = Date.now();
    return db.transaction(async (tx) => {
      const [row] = await tx.insert(schema.products)
        .values({ ...product, id: newId(), active: true, createdAt: now })
        .onConflictDoNothing().returning();
      if (!row) throw new ORPCError("CONFLICT", { message: "That SKU or barcode is already assigned to a product" });
      if (jpeg) await saveProductPhoto(tx, row.id, jpeg);
      if (openingStock > 0) {
        await tx.insert(schema.stockMovements).values({
          id: newId(), productId: row.id, type: "receive", qty: openingStock,
          reason: "Opening stock", userId: context.user.id, createdAt: now,
        });
      }
      await audit(context.user, "product", "create", `Added ${row.name} (${row.sku}) with ${openingStock} opening units`, tx);
      return row;
    });
  }),

  loadDemoCatalog: adminOnly.handler(async ({ context }) => {
    const now = Date.now();
    return db.transaction(async (tx) => {
      const candidates = demoCatalog.map(({ openingStock, ...product }) => ({
        row: { ...product, id: newId(), active: true, createdAt: now }, openingStock,
      }));
      const added = await tx.insert(schema.products).values(candidates.map(({ row }) => row))
        .onConflictDoNothing().returning({ id: schema.products.id });
      const addedIds = new Set(added.map(({ id }) => id));
      const movements = candidates.flatMap(({ row, openingStock }) => openingStock && addedIds.has(row.id) ? [{
        id: newId(), productId: row.id, type: "receive" as const, qty: openingStock,
        reason: "Demo opening stock", userId: context.user.id, createdAt: now,
      }] : []);
      if (movements.length) await tx.insert(schema.stockMovements).values(movements);
      if (added.length) await audit(context.user, "product", "demo", `Loaded ${added.length} demo products with opening stock`, tx);
      return { added: added.length, skipped: candidates.length - added.length };
    });
  }),

  update: adminOnly
    .input(productInput.partial().extend({ id: z.string(), photo: photoInput }))
    .handler(async ({ input, context }) => {
      const { id, photo, ...patch } = input;
      const jpeg = await normalizeProductPhoto(photo);
      return db.transaction(async (tx) => {
      const [before] = await tx.select().from(schema.products).where(eq(schema.products.id, id));
      if (!before) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
      for (const [column, value] of [[schema.products.sku, patch.sku], [schema.products.barcode, patch.barcode]] as const) {
        if (!value) continue;
        const [duplicate] = await tx.select({ id: schema.products.id }).from(schema.products)
          .where(and(eq(column, value), ne(schema.products.id, id)));
        if (duplicate) throw new ORPCError("CONFLICT", { message: "That SKU or barcode is already assigned to a product" });
      }
      if (photo !== undefined) await saveProductPhoto(tx, id, jpeg ?? null);
      const [row] = Object.keys(patch).length === 0 ? [before] : await tx
        .update(schema.products)
        .set(patch)
        .where(eq(schema.products.id, id))
        .returning();
      if (!row) throw new ORPCError("NOT_FOUND", { message: "Product not found" });
      const n = (v: number) => v.toLocaleString("en-GB");
      const changes: string[] = [];
      if (before.sellPrice !== row.sellPrice) changes.push(`price ${n(before.sellPrice)} to ${n(row.sellPrice)}`);
      if (before.costPrice !== row.costPrice) changes.push(`cost ${n(before.costPrice)} to ${n(row.costPrice)}`);
      if (before.name !== row.name) changes.push(`name "${before.name}" to "${row.name}"`);
      if (before.sku !== row.sku) changes.push(`SKU ${before.sku} to ${row.sku}`);
      if (before.barcode !== row.barcode) changes.push("barcode changed");
      if (before.category !== row.category) changes.push(`category ${before.category} to ${row.category}`);
      if (before.reorderLevel !== row.reorderLevel) changes.push(`reorder level ${before.reorderLevel} to ${row.reorderLevel}`);
      if (photo !== undefined) changes.push(jpeg ? "photo updated" : "photo removed");
      if (changes.length) {
        const priced = before.sellPrice !== row.sellPrice || before.costPrice !== row.costPrice;
        await audit(context.user, "product", priced ? "price" : "update", `${row.name}: ${changes.join(", ")}`, tx);
      }
      return row;
      });
    }),

  deactivate: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [row] = await db.update(schema.products).set({ active: false }).where(eq(schema.products.id, input.id)).returning();
    if (row) await audit(context.user, "product", "remove", `Removed ${row.name} (${row.sku}) from the price list`);
    return { ok: true };
  }),
};
