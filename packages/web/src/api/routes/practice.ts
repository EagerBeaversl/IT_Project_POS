import { ORPCError } from "@orpc/server";
import { and, count, eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../database";
import * as s from "../database/schema";
import { adminOnly } from "../middleware/auth";
import { audit } from "../util/audit";
import { demoCatalog } from "../util/demo-catalog";
import { dayKey, newId } from "../util/ids";
import { hashPassword } from "../util/password";
import { saveProductPhoto } from "../util/product-photo";
import { demoPhotos } from "../util/demo-photos";

const day = 86_400_000;
const marker = "practice-shop-v2";
const branches = ["East End", "West End", "Central", "Hill Station", "Aberdeen", "Wellington", "Calaba Town", "Lumley", "Goderich", "Kissy", "Congo Cross", "Brookfields", "Murray Town", "Tower Hill", "Regent"];
const lines = [
  ["Staple Foods", "Rice and flour"], ["Cooking Supply", "Cooking oil and salt"], ["Pantry Wholesale", "Tinned goods"],
  ["Beverage Supply", "Water and juice"], ["Counter Snacks", "Biscuits and groundnuts"], ["Home Essentials", "Soap and detergent"],
  ["Personal Care Supply", "Toothpaste and lotion"], ["Breakfast Supply", "Tea, coffee and oats"], ["Family Supplies", "Baby-care stock"], ["Stationery Supply", "Notebooks and pens"],
  ["Fresh Produce Supply", "Onions, tomatoes and pepper"], ["Dairy and Eggs Supply", "Eggs and powdered milk"], ["Household Wholesale", "Cleaning and laundry goods"],
  ["Bakery Ingredients", "Sugar, yeast and baking goods"], ["Printing and Office", "Exercise books and envelopes"],
] as const;
const spending = [
  ["rent", 650, "other", "Shop rent contribution"], ["fuel", 96, "till", "Generator diesel"],
  ["transport", 28, "till", "Delivery from wholesale market"], ["wages", 280, "other", "Weekend counter shift"],
  ["utilities", 115, "other", "Prepaid electricity top-up"], ["repairs", 90, "other", "Replace shelf brackets"],
  ["other", 32, "till", "Receipt paper rolls"], ["fuel", 85, "other", "Generator fuel refill"],
  ["transport", 35, "till", "Carry bulk rice to stockroom"], ["wages", 165, "other", "Stockroom cover"],
  ["utilities", 75, "other", "Shop water bill"], ["repairs", 46, "till", "Replace drawer latch"],
  ["other", 21, "till", "Shelf price labels"], ["fuel", 78, "other", "Backup generator run"],
  ["transport", 42, "till", "Collect cartons from supplier"], ["wages", 120, "other", "Inventory count assistance"],
  ["utilities", 59, "other", "Business phone data"], ["repairs", 130, "other", "Service barcode scanner"],
  ["other", 38, "till", "Cleaning supplies"], ["transport", 33, "till", "Return empty cartons"],
] as const;

function available() {
  return process.env.FREETOWNPOS_OFFLINE === "1" && !!process.env.DATABASE_URL?.startsWith("file:") && !process.env.VERCEL;
}

export const practice = {
  status: adminOnly.handler(async () => ({ available: available() })),
  load: adminOnly.handler(async ({ context: { user } }) => {
    if (!available()) throw new ORPCError("FORBIDDEN", { message: "Practice data can only be loaded into the local offline installation." });
    // Inactive staff get an unshared, randomly generated credential. Owners can reset and activate one for rehearsal.
    const passwordHash = await hashPassword(randomBytes(32).toString("hex"));
    return db.transaction(async (tx) => {
      const [loaded] = await tx.select({ id: s.auditLog.id }).from(s.auditLog)
        .where(and(eq(s.auditLog.area, "settings"), eq(s.auditLog.action, marker)));
      if (loaded) return { alreadyLoaded: true };
      const [{ n: staff }] = await tx.select({ n: count() }).from(s.users);
      const live = await Promise.all([s.customers, s.suppliers, s.expenses, s.stocktakes, s.sales, s.purchaseOrders, s.cashUps]
        .map(async (table) => (await tx.select({ n: count() }).from(table))[0].n)).then((counts) => counts.some(Boolean));
      if (staff !== 1 || live) throw new ORPCError("CONFLICT", { message: "Use a separate practice database with just the owner account and no business transactions or contacts." });
      const [actor] = await tx.select().from(s.users).where(eq(s.users.id, user.id));
      if (!actor?.active || actor.role !== "admin") throw new ORPCError("FORBIDDEN");
      const existing = await tx.select().from(s.products);
      if (existing.some((p) => !demoCatalog.some((d) => d.sku === p.sku && d.barcode === p.barcode && p.active))) {
        throw new ORPCError("CONFLICT", { message: "Use a separate practice database without custom or archived products." });
      }
      const moves = await tx.select().from(s.stockMovements);
      if (moves.some((m) => m.type !== "receive" || m.reason !== "Demo opening stock")) {
        throw new ORPCError("CONFLICT", { message: "Use a practice database without live stock movements." });
      }
      const now = Date.now();
      const base = now - 26 * day;
      const candidates = demoCatalog.filter((d) => !existing.some((p) => p.sku === d.sku || p.barcode === d.barcode))
        .map(({ openingStock, ...p }) => ({ openingStock, row: { ...p, id: newId(), createdAt: base, active: true } }));
      if (candidates.length) await tx.insert(s.products).values(candidates.map(({ row }) => row));
      const opening = candidates.filter((p) => p.openingStock).map(({ row, openingStock }) => ({
        id: newId(), productId: row.id, type: "receive" as const, qty: openingStock, reason: "Demo opening stock", userId: user.id, createdAt: base,
      }));
      if (opening.length) await tx.insert(s.stockMovements).values(opening);
      const products = [...existing, ...candidates.map(({ row }) => row)];
      // Photos only attach to products created by this load; existing custom products are not touched.
      for (const { row } of candidates) {
        const photo = demoPhotos[row.sku];
        if (photo) await saveProductPhoto(tx, row.id, photo);
      }
      const nums = (n: number) => String(n + 1).padStart(2, "0");
      const suppliers = lines.map(([label, goods], i) => ({ id: newId(), name: `Demo ${label}`, contactName: `Training contact ${nums(i)}`,
        address: `${branches[i]}, Freetown (practice address)`, note: `Fictional supplier · ${goods} · delivery by arrangement. No real phone number.`, createdAt: base }));
      await tx.insert(s.suppliers).values(suppliers);
      const segments = ["Household", "School kiosk", "Tea stall", "Market trader", "Neighbourhood shop"];
      await tx.insert(s.customers).values(Array.from({ length: 15 }, (_, i) => ({ id: newId(), name: `Demo customer ${nums(i)}`,
        note: `${segments[i % segments.length]} · ${branches[i % branches.length]} · training account only`, creditLimit: i % 3 ? 0 : 100 + 25 * (i % 5), createdAt: base + i * day })));
      await tx.insert(s.users).values(Array.from({ length: 9 }, (_, i) => ({ id: newId(), username: `demo-cashier-${nums(i)}`,
        fullName: `Demo cashier ${nums(i)}`, role: "cashier" as const, active: false, passwordHash, createdAt: base + i * day })));
      await tx.insert(s.expenses).values(spending.map(([category, amount, paidFrom, note], i) => ({
        id: newId(), day: dayKey(now - (i + 1) * day), category, amount, paidFrom, note: `Demo · ${note}`, userId: user.id, createdAt: now - (i + 1) * day,
      })));
      // Use the current opening balances; the practice snapshots deliberately post zero variance.
      for (let i = 0; i < 7; i += 1) {
        const id = newId();
        const at = Math.max(base, ...products.map((p) => p.createdAt), ...moves.map((m) => m.createdAt)) + i;
        const ref = `ST-DEMO-${nums(i)}`;
        const labels = ["Opening shelf check", "Dry staples review", "Cooking aisle review", "Drinks and snacks review", "Household shelf review", "Personal care review", "Final spot check"];
        await tx.insert(s.stocktakes).values({ id, ref, status: "posted", note: `Demo · ${labels[i]} (sample count)`, userId: user.id, createdAt: at, postedAt: at, postedBy: user.id });
        const selected = [...products].sort((a,b) => a.sku.localeCompare(b.sku)).slice(i * 6, i * 6 + 6);
        await tx.insert(s.stocktakeLines).values(selected.map((p) => {
          const n = [...moves, ...opening].filter((m) => m.productId === p.id).reduce((sum, m) => sum + m.qty, 0);
          return { id: newId(), stocktakeId: id, productId: p.id, productName: p.name, counted: n, systemQty: n, variance: 0 };
        }));
      }
      const matches = products.find((p) => p.sku === "MATCH-1")!;
      const poId = newId();
      await tx.insert(s.purchaseOrders).values({ id: poId, poNo: "PO-DEMO-01", supplierId: suppliers[5].id, status: "ordered", total: 12 * matches.costPrice, note: "Demo · 12 matchboxes on order", userId: user.id, createdAt: now });
      await tx.insert(s.purchaseOrderItems).values({ id: newId(), poId, productId: matches.id, productName: matches.name, qty: 12, unitCost: matches.costPrice, lineTotal: 12 * matches.costPrice });
      await audit(user, "settings", marker, "Loaded fictional practice shop: 9 inactive cashiers, 15 suppliers, 15 customers, 77 products with sourced photos, 20 expenses, seven posted stocktakes and one open purchase order.", tx);
      return { alreadyLoaded: false };
    });
  }),
};
