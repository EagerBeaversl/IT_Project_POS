import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId, dayKey, dayRange } from "../util/ids";
import { audit } from "../util/audit";

/** Cash and mobile-money totals for one shop day. */
async function dayTotals(day: string) {
  const { start, end } = dayRange(day);
  const rows = await db
    .select({
      paymentMethod: schema.sales.paymentMethod,
      total: sql<number>`coalesce(sum(${schema.sales.total}), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(schema.sales)
    .where(sql`${schema.sales.createdAt} >= ${start} and ${schema.sales.createdAt} < ${end}`)
    .groupBy(schema.sales.paymentMethod);
  const cash = Number(rows.find((r) => r.paymentMethod === "cash")?.total ?? 0);
  const mobile = Number(rows.find((r) => r.paymentMethod === "mobile_money")?.total ?? 0);
  const credit = Number(rows.find((r) => r.paymentMethod === "credit")?.total ?? 0);
  const salesCount = rows.reduce((n, r) => n + Number(r.count), 0);

  // Customers paying down their tab in cash put money in the drawer.
  const [paid] = await db
    .select({ total: sql<number>`coalesce(sum(-${schema.customerLedger.amount}), 0)` })
    .from(schema.customerLedger)
    .where(
      sql`${schema.customerLedger.type} = 'payment' and ${schema.customerLedger.method} = 'cash' and ${schema.customerLedger.createdAt} >= ${start} and ${schema.customerLedger.createdAt} < ${end}`,
    );
  // Expenses paid out of the drawer take money out.
  const [spent] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.expenses.amount}), 0)` })
    .from(schema.expenses)
    .where(sql`${schema.expenses.day} = ${day} and ${schema.expenses.paidFrom} = 'till'`);
  const creditCash = Number(paid?.total ?? 0);
  const tillExpenses = Number(spent?.total ?? 0);
  return { cash, mobile, credit, salesCount, creditCash, tillExpenses, expectedCash: cash + creditCash - tillExpenses };
}

export const cashup = {
  /** Today's expected cash and whether it has already been counted. */
  today: authed.handler(async () => {
    const day = dayKey(Date.now());
    const totals = await dayTotals(day);
    const [existing] = await db.select().from(schema.cashUps).where(eq(schema.cashUps.day, day));
    return { day, ...totals, existing: existing ?? null };
  }),

  /** Records the counted cash for today. One cash-up per day. */
  submit: authed
    .input(z.object({ countedCash: z.number().int().min(0), note: z.string().optional() }))
    .handler(async ({ input, context }) => {
      const day = dayKey(Date.now());
      const [existing] = await db.select().from(schema.cashUps).where(eq(schema.cashUps.day, day));
      if (existing) throw new ORPCError("CONFLICT", { message: "Today has already been counted" });
      const { expectedCash: cash } = await dayTotals(day);
      const [row] = await db
        .insert(schema.cashUps)
        .values({
          id: newId(),
          day,
          expectedCash: cash,
          countedCash: input.countedCash,
          discrepancy: input.countedCash - cash,
          note: input.note?.trim() || null,
          userId: context.user.id,
          createdAt: Date.now(),
        })
        .returning();
      await audit(
        context.user,
        "cashup",
        "submit",
        `Cash-up for ${day}: counted ${input.countedCash.toLocaleString("en-GB")}, expected ${cash.toLocaleString("en-GB")}, difference ${(input.countedCash - cash).toLocaleString("en-GB")}`,
      );
      return row;
    }),

  history: authed.handler(async () => {
    return db
      .select({
        id: schema.cashUps.id,
        day: schema.cashUps.day,
        expectedCash: schema.cashUps.expectedCash,
        countedCash: schema.cashUps.countedCash,
        discrepancy: schema.cashUps.discrepancy,
        note: schema.cashUps.note,
        counterName: schema.users.fullName,
      })
      .from(schema.cashUps)
      .innerJoin(schema.users, eq(schema.cashUps.userId, schema.users.id))
      .orderBy(sql`${schema.cashUps.day} desc`)
      .limit(31);
  }),
};
