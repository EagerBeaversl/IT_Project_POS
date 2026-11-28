import { z } from "zod";
import { eq, asc, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed, adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { newId } from "../util/ids";
import { audit } from "../util/audit";
import { customerBalances, customerBalance } from "../util/shop";

const n = (v: number) => v.toLocaleString("en-GB");

const customerInput = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  phone: z.string().trim().max(30).optional(),
  note: z.string().trim().max(200).optional(),
});

export const customers = {
  /** Active customers with what they owe. */
  list: authed.handler(async () => {
    const rows = await db.select().from(schema.customers).where(eq(schema.customers.active, true)).orderBy(asc(schema.customers.name));
    const balances = await customerBalances();
    return rows.map((c) => ({ ...c, balance: balances[c.id] ?? 0 }));
  }),

  /** One customer and their tab history, newest first. */
  get: authed.input(z.object({ id: z.string() })).handler(async ({ input }) => {
    const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, input.id));
    if (!c) throw new ORPCError("NOT_FOUND", { message: "Customer not found" });
    const ledger = await db
      .select({
        id: schema.customerLedger.id,
        type: schema.customerLedger.type,
        amount: schema.customerLedger.amount,
        method: schema.customerLedger.method,
        saleId: schema.customerLedger.saleId,
        note: schema.customerLedger.note,
        userName: schema.users.fullName,
        createdAt: schema.customerLedger.createdAt,
      })
      .from(schema.customerLedger)
      .innerJoin(schema.users, eq(schema.customerLedger.userId, schema.users.id))
      .where(eq(schema.customerLedger.customerId, input.id))
      .orderBy(desc(schema.customerLedger.createdAt))
      .limit(200);
    return { ...c, balance: await customerBalance(c.id), ledger };
  }),

  /** Anyone at the counter can add a customer. New customers get no credit until an admin sets a limit. */
  create: authed
    .input(customerInput.extend({ creditLimit: z.number().int().min(0).optional() }))
    .handler(async ({ input, context }) => {
      const creditLimit = context.user.role === "admin" ? (input.creditLimit ?? 0) : 0;
      const [row] = await db
        .insert(schema.customers)
        .values({
          id: newId(),
          name: input.name,
          phone: input.phone || null,
          note: input.note || null,
          creditLimit,
          active: true,
          createdAt: Date.now(),
        })
        .returning();
      await audit(context.user, "customer", "create", `Added customer ${row.name}${creditLimit ? ` with credit limit ${n(creditLimit)}` : ""}`);
      return row;
    }),

  update: adminOnly
    .input(customerInput.partial().extend({ id: z.string(), creditLimit: z.number().int().min(0).optional() }))
    .handler(async ({ input, context }) => {
      const { id, ...patch } = input;
      const [before] = await db.select().from(schema.customers).where(eq(schema.customers.id, id));
      if (!before) throw new ORPCError("NOT_FOUND", { message: "Customer not found" });
      const [row] = await db
        .update(schema.customers)
        .set({
          ...(patch.name !== undefined && { name: patch.name }),
          ...(patch.phone !== undefined && { phone: patch.phone || null }),
          ...(patch.note !== undefined && { note: patch.note || null }),
          ...(patch.creditLimit !== undefined && { creditLimit: patch.creditLimit }),
        })
        .where(eq(schema.customers.id, id))
        .returning();
      const changes: string[] = [];
      if (before.creditLimit !== row.creditLimit) changes.push(`credit limit ${n(before.creditLimit)} to ${n(row.creditLimit)}`);
      if (before.name !== row.name) changes.push(`name "${before.name}" to "${row.name}"`);
      if (before.phone !== row.phone) changes.push("phone");
      if (changes.length) await audit(context.user, "customer", before.creditLimit !== row.creditLimit ? "credit-limit" : "update", `${row.name}: ${changes.join(", ")}`);
      return row;
    }),

  /** Records money paid against the tab. Cannot pay more than is owed. */
  pay: authed
    .input(
      z.object({
        customerId: z.string(),
        amount: z.number().int().positive("Enter an amount"),
        method: z.enum(["cash", "mobile_money"]),
        note: z.string().trim().max(200).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, input.customerId));
      if (!c) throw new ORPCError("NOT_FOUND", { message: "Customer not found" });
      const owed = await customerBalance(c.id);
      if (owed <= 0) throw new ORPCError("BAD_REQUEST", { message: `${c.name} does not owe anything` });
      if (input.amount > owed) throw new ORPCError("BAD_REQUEST", { message: `${c.name} only owes ${n(owed)}` });
      await db.insert(schema.customerLedger).values({
        id: newId(),
        customerId: c.id,
        type: "payment",
        amount: -input.amount,
        method: input.method,
        note: input.note || null,
        userId: context.user.id,
        createdAt: Date.now(),
      });
      await audit(context.user, "customer", "payment", `${c.name} paid ${n(input.amount)} by ${input.method === "cash" ? "cash" : "mobile money"}. Now owes ${n(owed - input.amount)}`);
      return { balance: owed - input.amount };
    }),

  /** Hides a customer. Refused while they still owe money. */
  deactivate: adminOnly.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
    const owed = await customerBalance(input.id);
    if (owed > 0) throw new ORPCError("BAD_REQUEST", { message: `Still owes ${n(owed)}. Settle the tab first.` });
    const [row] = await db.update(schema.customers).set({ active: false }).where(eq(schema.customers.id, input.id)).returning();
    if (row) await audit(context.user, "customer", "remove", `Removed customer ${row.name}`);
    return { ok: true };
  }),
};
