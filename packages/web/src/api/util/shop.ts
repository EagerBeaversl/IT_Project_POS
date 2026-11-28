import { eq, sql } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";

export const SETTINGS_ID = "shop";

export const defaultSettings = {
  id: SETTINGS_ID,
  shopName: "FreetownPOS",
  address: null as string | null,
  phone: null as string | null,
  receiptHeader: null as string | null,
  businessEmail: null as string | null,
  website: null as string | null,
  storeCode: null as string | null,
  taxId: null as string | null,
  registrationNo: null as string | null,
  logoDataUrl: null as string | null,
  receiptFooter: "Thank you for shopping with us." as string | null,
  currencyLabel: "Le",
  cashierMaxDiscountPct: 10,
  updatedAt: 0,
};

export type ShopSettings = typeof defaultSettings;

/** Shop settings, or defaults until the owner saves them. */
export async function getSettings(): Promise<ShopSettings> {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, SETTINGS_ID));
  return row ?? defaultSettings;
}

/** Amount owed per customer id (charges minus payments). */
export async function customerBalances(): Promise<Record<string, number>> {
  const rows = await db
    .select({ customerId: schema.customerLedger.customerId, balance: sql<number>`sum(${schema.customerLedger.amount})` })
    .from(schema.customerLedger)
    .groupBy(schema.customerLedger.customerId);
  return Object.fromEntries(rows.map((r) => [r.customerId, Number(r.balance)]));
}

export async function customerBalance(customerId: string): Promise<number> {
  const [row] = await db
    .select({ balance: sql<number>`coalesce(sum(${schema.customerLedger.amount}), 0)` })
    .from(schema.customerLedger)
    .where(eq(schema.customerLedger.customerId, customerId));
  return Number(row?.balance ?? 0);
}
