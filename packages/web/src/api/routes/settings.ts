import { z } from "zod";
import { authed, adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { audit } from "../util/audit";
import { getSettings, SETTINGS_ID } from "../util/shop";

export const settings = {
  /** Shop details for every signed-in user (receipts, header, currency label). */
  get: authed.handler(async () => getSettings()),

  update: adminOnly
    .input(
      z.object({
        shopName: z.string().trim().min(2, "Shop name is too short").max(60),
        address: z.string().trim().max(160).optional(),
        phone: z.string().trim().max(30).optional(),
        receiptHeader: z.string().trim().max(120).nullable().optional(),
        businessEmail: z.email().max(120).nullable().optional(),
        website: z.url({ protocol: /^https?$/ }).max(120).nullable().optional(),
        storeCode: z.string().trim().regex(/^[A-Za-z0-9-]{1,16}$/).nullable().optional(),
        taxId: z.string().trim().max(30).nullable().optional(),
        registrationNo: z.string().trim().max(30).nullable().optional(),
        logoDataUrl: z.string().max(400_000).regex(/^data:image\/(png|jpeg|webp);base64,/, "Logo must be a PNG, JPEG or WebP image").nullable().optional(),
        receiptFooter: z.string().trim().max(160).optional(),
        currencyLabel: z.string().trim().min(1, "Currency label is required").max(6),
        cashierMaxDiscountPct: z.number().int().min(0).max(100),
      }),
    )
    .handler(async ({ input, context }) => {
      const before = await getSettings();
      const values = {
        shopName: input.shopName,
        address: input.address || null,
        phone: input.phone || null,
        receiptFooter: input.receiptFooter || null,
        receiptHeader: input.receiptHeader === undefined ? before.receiptHeader : input.receiptHeader || null,
        businessEmail: input.businessEmail === undefined ? before.businessEmail : input.businessEmail,
        website: input.website === undefined ? before.website : input.website,
        storeCode: input.storeCode === undefined ? before.storeCode : input.storeCode?.toUpperCase() ?? null,
        taxId: input.taxId === undefined ? before.taxId : input.taxId || null,
        registrationNo: input.registrationNo === undefined ? before.registrationNo : input.registrationNo || null,
        logoDataUrl: input.logoDataUrl === undefined ? before.logoDataUrl : input.logoDataUrl || null,
        currencyLabel: input.currencyLabel,
        cashierMaxDiscountPct: input.cashierMaxDiscountPct,
        updatedAt: Date.now(),
      };
      const [row] = await db
        .insert(schema.settings)
        .values({ id: SETTINGS_ID, ...values })
        .onConflictDoUpdate({ target: schema.settings.id, set: values })
        .returning();
      const changed = (Object.keys(values) as (keyof typeof values)[])
        .filter((k) => k !== "updatedAt" && before[k] !== values[k])
        .map((k) => `${k}: ${before[k] ?? "(blank)"} to ${values[k] ?? "(blank)"}`);
      await audit(context.user, "settings", "update", changed.length ? `Changed ${changed.join("; ")}` : "Saved settings (no changes)");
      return row;
    }),
};
