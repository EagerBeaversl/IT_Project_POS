import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId, dayKey } from "../util/ids";
import { audit } from "../util/audit";

export const EXPENSE_CATEGORIES = ["rent", "fuel", "transport", "wages", "utilities", "repairs", "other"] as const;

const dayString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const n = (v: number) => v.toLocaleString("en-GB");

export const expenses = {
  /** Expenses in an inclusive day range (defaults to the last 31 days). */
  list: adminOnly.input(z.object({ from: dayString.optional(), to: dayString.optional() })).handler(async ({ input }) => {
    const to = input.to ?? dayKey(Date.now());
    const from = input.from ?? dayKey(Date.parse(`${to}T00:00:00Z`) - 30 * 86400000);
    const rows = await db
      .select({
        id: schema.expenses.id,
        day: schema.expenses.day,
        category: schema.expenses.category,
        amount: schema.expenses.amount,
        paidFrom: schema.expenses.paidFrom,
        note: schema.expenses.note,
        userName: schema.users.fullName,
        createdAt: schema.expenses.createdAt,
      })
      .from(schema.expenses)
      .innerJoin(schema.users, eq(schema.expenses.userId, schema.users.id))
      .where(sql`${schema.expenses.day} >= ${from} and ${schema.expenses.day} <= ${to}`)
      .orderBy(desc(schema.expenses.day), desc(schema.expenses.createdAt));
    const byCategory: Record<string, number> = {};
    let total = 0;
    let fromTill = 0;
    for (const r of rows) {
      byCategory[r.category] = (byCategory[r.category] ?? 0) + r.amount;
      total += r.amount;
      if (r.paidFrom === "till") fromTill += r.amount;
    }
    return { from, to, rows, total, fromTill, byCategory };
  }),

  create: adminOnly
    .input(
      z.object({
        day: dayString.optional(),
        category: z.enum(EXPENSE_CATEGORIES),
        amount: z.number().int().positive("Amount must be above zero"),
        paidFrom: z.enum(["till", "other"]),
        note: z.string().trim().max(200).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const today = dayKey(Date.now());
      const day = input.day ?? today;
      if (day > today) throw new ORPCError("BAD_REQUEST", { message: "Expenses cannot be dated in the future" });
      if (input.paidFrom === "till") {
        const [counted] = await db.select().from(schema.cashUps).where(eq(schema.cashUps.day, day));
        if (counted) throw new ORPCError("BAD_REQUEST", { message: `The till for ${day} has already been counted. Record it as paid from elsewhere.` });
      }
      const [row] = await db
        .insert(schema.expenses)
        .values({
          id: newId(),
          day,
          category: input.category,
          amount: input.amount,
          paidFrom: input.paidFrom,
          note: input.note || null,
          userId: context.user.id,
          createdAt: Date.now(),
        })
        .returning();
      await audit(
        context.user,
        "expense",
        "create",
        `${input.category} ${n(input.amount)} on ${day}${input.paidFrom === "till" ? " (from till)" : ""}${input.note ? `: ${input.note}` : ""}`,
      );
      return row;
    }),

  delete: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const [row] = await db.select().from(schema.expenses).where(eq(schema.expenses.id, input.id));
    if (!row) throw new ORPCError("NOT_FOUND", { message: "Expense not found" });
    if (row.paidFrom === "till") {
      const [counted] = await db.select().from(schema.cashUps).where(eq(schema.cashUps.day, row.day));
      if (counted) throw new ORPCError("BAD_REQUEST", { message: "That day's till has been counted, so this expense is locked." });
    }
    await db.delete(schema.expenses).where(eq(schema.expenses.id, input.id));
    await audit(context.user, "expense", "delete", `Deleted ${row.category} ${n(row.amount)} on ${row.day}`);
    return { ok: true };
  }),
};
