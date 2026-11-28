import { sql, eq, gte } from "drizzle-orm";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { dayKey } from "../util/ids";
import { stockLevels } from "./stock";

const DAY = 24 * 60 * 60 * 1000;

export const reports = {
  /** Owner dashboard: last 14 days of sales, top products (30 days), stock value, cash-up history. */
  summary: adminOnly.handler(async () => {
    const now = Date.now();
    const since14 = now - 14 * DAY;
    const since30 = now - 30 * DAY;

    const recentSales = await db
      .select({ total: schema.sales.total, createdAt: schema.sales.createdAt })
      .from(schema.sales)
      .where(gte(schema.sales.createdAt, since14));
    const perDay = new Map<string, { day: string; sales: number; count: number }>();
    for (let i = 13; i >= 0; i--) {
      const day = dayKey(now - i * DAY);
      perDay.set(day, { day, sales: 0, count: 0 });
    }
    for (const s of recentSales) {
      const d = perDay.get(dayKey(s.createdAt));
      if (d) {
        d.sales += s.total;
        d.count += 1;
      }
    }

    const top = await db
      .select({
        productName: schema.saleItems.productName,
        qty: sql<number>`sum(${schema.saleItems.qty})`,
        revenue: sql<number>`sum(${schema.saleItems.lineTotal})`,
      })
      .from(schema.saleItems)
      .innerJoin(schema.sales, eq(schema.saleItems.saleId, schema.sales.id))
      .where(gte(schema.sales.createdAt, since30))
      .groupBy(schema.saleItems.productName)
      .orderBy(sql`sum(${schema.saleItems.lineTotal}) desc`)
      .limit(8);

    const products = await db.select().from(schema.products).where(eq(schema.products.active, true));
    const levels = await stockLevels();
    let costValue = 0;
    let retailValue = 0;
    const lowStock: { id: string; name: string; stock: number; reorderLevel: number }[] = [];
    for (const p of products) {
      const s = Math.max(0, levels[p.id] ?? 0);
      costValue += s * p.costPrice;
      retailValue += s * p.sellPrice;
      if ((levels[p.id] ?? 0) <= p.reorderLevel) {
        lowStock.push({ id: p.id, name: p.name, stock: levels[p.id] ?? 0, reorderLevel: p.reorderLevel });
      }
    }

    const cashHistory = await db
      .select({
        day: schema.cashUps.day,
        expectedCash: schema.cashUps.expectedCash,
        countedCash: schema.cashUps.countedCash,
        discrepancy: schema.cashUps.discrepancy,
      })
      .from(schema.cashUps)
      .orderBy(sql`${schema.cashUps.day} desc`)
      .limit(14);

    return {
      salesByDay: [...perDay.values()],
      topProducts: top.map((t) => ({ ...t, qty: Number(t.qty), revenue: Number(t.revenue) })),
      stockValue: { cost: costValue, retail: retailValue },
      lowStock: lowStock.sort((a, b) => a.stock - b.stock),
      cashHistory,
    };
  }),
};
