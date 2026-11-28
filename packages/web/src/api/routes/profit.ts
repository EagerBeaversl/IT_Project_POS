import { z } from "zod";
import { eq, gte, sql } from "drizzle-orm";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { dayKey } from "../util/ids";

const DAY = 24 * 60 * 60 * 1000;

type Bucket = {
  key: string;
  revenue: number;
  discounts: number;
  cogs: number;
  gross: number;
  expenses: number;
  net: number;
  salesCount: number;
};

export const profit = {
  /**
   * Profit and loss by day (last 30 days) or by month (last 12 months).
   * Revenue = sales totals (after discounts). COGS = cost price snapshot x qty.
   * Gross = revenue - COGS. Net = gross - expenses.
   */
  pnl: adminOnly.input(z.object({ period: z.enum(["day", "month"]) })).handler(async ({ input }) => {
    const now = Date.now();
    const keys: string[] = [];
    if (input.period === "day") {
      for (let i = 29; i >= 0; i--) keys.push(dayKey(now - i * DAY));
    } else {
      const d = new Date(now);
      for (let i = 11; i >= 0; i--) {
        const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
        keys.push(m.toISOString().slice(0, 7));
      }
    }
    const firstDay = input.period === "day" ? keys[0] : `${keys[0]}-01`;
    const since = Date.parse(`${firstDay}T00:00:00Z`);
    const keyOf = (day: string) => (input.period === "day" ? day : day.slice(0, 7));

    const buckets = new Map<string, Bucket>(
      keys.map((k) => [k, { key: k, revenue: 0, discounts: 0, cogs: 0, gross: 0, expenses: 0, net: 0, salesCount: 0 }]),
    );

    const sales = await db
      .select({ total: schema.sales.total, discount: schema.sales.discount, createdAt: schema.sales.createdAt })
      .from(schema.sales)
      .where(gte(schema.sales.createdAt, since));
    for (const s of sales) {
      const b = buckets.get(keyOf(dayKey(s.createdAt)));
      if (!b) continue;
      b.revenue += s.total;
      b.discounts += s.discount;
      b.salesCount += 1;
    }

    const items = await db
      .select({ createdAt: schema.sales.createdAt, cost: sql<number>`${schema.saleItems.costPrice} * ${schema.saleItems.qty}` })
      .from(schema.saleItems)
      .innerJoin(schema.sales, eq(schema.saleItems.saleId, schema.sales.id))
      .where(gte(schema.sales.createdAt, since));
    for (const it of items) {
      const b = buckets.get(keyOf(dayKey(it.createdAt)));
      if (b) b.cogs += Number(it.cost);
    }

    const exp = await db
      .select({ day: schema.expenses.day, category: schema.expenses.category, amount: schema.expenses.amount })
      .from(schema.expenses)
      .where(sql`${schema.expenses.day} >= ${firstDay}`);
    const byCategory: Record<string, number> = {};
    for (const e of exp) {
      const b = buckets.get(keyOf(e.day));
      if (!b) continue;
      b.expenses += e.amount;
      byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
    }

    const rows = [...buckets.values()].map((b) => {
      const gross = b.revenue - b.cogs;
      return { ...b, gross, net: gross - b.expenses };
    });
    const totals = rows.reduce(
      (t, r) => ({
        revenue: t.revenue + r.revenue,
        discounts: t.discounts + r.discounts,
        cogs: t.cogs + r.cogs,
        gross: t.gross + r.gross,
        expenses: t.expenses + r.expenses,
        net: t.net + r.net,
        salesCount: t.salesCount + r.salesCount,
      }),
      { revenue: 0, discounts: 0, cogs: 0, gross: 0, expenses: 0, net: 0, salesCount: 0 },
    );
    const margin = totals.revenue > 0 ? Math.round((totals.gross / totals.revenue) * 1000) / 10 : 0;
    return {
      period: input.period,
      rows,
      totals: { ...totals, margin },
      expensesByCategory: Object.entries(byCategory)
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount),
    };
  }),
};
