import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

/**
 * FreetownPOS data model.
 * Money is stored as whole Leones (integer). Timestamps are unix milliseconds.
 * Stock on hand is never stored directly: it is the sum of stock_movements.qty.
 */

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role", { enum: ["admin", "cashier"] }).notNull(),
  passwordHash: text("password_hash").notNull(),
  pinHash: text("pin_hash"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  barcode: text("barcode").unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  costPrice: integer("cost_price").notNull(),
  sellPrice: integer("sell_price").notNull(),
  reorderLevel: integer("reorder_level").notNull().default(5),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

// A null key represents an explicit removal (including hiding a bundled sample).
export const productPhotos = sqliteTable("product_photos", {
  productId: text("product_id").primaryKey().references(() => products.id),
  key: text("key").unique(),
  jpeg: text("jpeg"),
});

export const stockMovements = sqliteTable(
  "stock_movements",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    type: text("type", { enum: ["receive", "sale", "adjust"] }).notNull(),
    qty: integer("qty").notNull(), // signed: +in, -out
    reason: text("reason"),
    saleId: text("sale_id"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("movements_product_idx").on(t.productId)],
);

export const sales = sqliteTable("sales", {
  id: text("id").primaryKey(),
  receiptNo: text("receipt_no").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  paymentMethod: text("payment_method", { enum: ["cash", "mobile_money", "credit"] }).notNull(),
  customerId: text("customer_id"),
  subtotal: integer("subtotal").notNull().default(0), // before any discount
  discount: integer("discount").notNull().default(0), // line discounts + sale discount
  total: integer("total").notNull(),
  amountTendered: integer("amount_tendered").notNull(),
  change: integer("change").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const saleItems = sqliteTable(
  "sale_items",
  {
    id: text("id").primaryKey(),
    saleId: text("sale_id")
      .notNull()
      .references(() => sales.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(), // snapshot at time of sale
    qty: integer("qty").notNull(),
    unitPrice: integer("unit_price").notNull(),
    costPrice: integer("cost_price").notNull().default(0), // snapshot, for profit
    discount: integer("discount").notNull().default(0),
    lineTotal: integer("line_total").notNull(), // qty * unitPrice - discount
  },
  (t) => [index("sale_items_sale_idx").on(t.saleId)],
);

export const cashUps = sqliteTable("cash_ups", {
  id: text("id").primaryKey(),
  day: text("day").notNull().unique(), // YYYY-MM-DD (Freetown is UTC+0 all year)
  expectedCash: integer("expected_cash").notNull(),
  countedCash: integer("counted_cash").notNull(),
  discrepancy: integer("discrepancy").notNull(), // counted - expected
  note: text("note"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at").notNull(),
});


/* ---------- Customers and credit ---------- */

export const customers = sqliteTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  note: text("note"),
  creditLimit: integer("credit_limit").notNull().default(0), // 0 = no credit allowed
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

/** Balance owed = sum(amount). A credit sale is +total, a payment is -amount. */
export const customerLedger = sqliteTable(
  "customer_ledger",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id),
    type: text("type", { enum: ["charge", "payment"] }).notNull(),
    amount: integer("amount").notNull(),
    method: text("method", { enum: ["cash", "mobile_money"] }),
    saleId: text("sale_id"),
    note: text("note"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("ledger_customer_idx").on(t.customerId)],
);

/* ---------- Suppliers and purchase orders ---------- */

export const suppliers = sqliteTable("suppliers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  contactName: text("contact_name"),
  phone: text("phone"),
  address: text("address"),
  note: text("note"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

export const purchaseOrders = sqliteTable(
  "purchase_orders",
  {
    id: text("id").primaryKey(),
    poNo: text("po_no").notNull().unique(),
    supplierId: text("supplier_id")
      .notNull()
      .references(() => suppliers.id),
    status: text("status", { enum: ["ordered", "received", "cancelled"] }).notNull(),
    total: integer("total").notNull(),
    note: text("note"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
    receivedAt: integer("received_at"),
    receivedBy: text("received_by"),
  },
  (t) => [index("po_supplier_idx").on(t.supplierId)],
);

export const purchaseOrderItems = sqliteTable(
  "purchase_order_items",
  {
    id: text("id").primaryKey(),
    poId: text("po_id")
      .notNull()
      .references(() => purchaseOrders.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(),
    qty: integer("qty").notNull(),
    unitCost: integer("unit_cost").notNull(),
    lineTotal: integer("line_total").notNull(),
    receivedQty: integer("received_qty").notNull().default(0),
  },
  (t) => [index("po_items_po_idx").on(t.poId)],
);

/* ---------- Expenses ---------- */

export const expenses = sqliteTable(
  "expenses",
  {
    id: text("id").primaryKey(),
    day: text("day").notNull(), // YYYY-MM-DD
    category: text("category", { enum: ["rent", "fuel", "transport", "wages", "utilities", "repairs", "other"] }).notNull(),
    amount: integer("amount").notNull(),
    paidFrom: text("paid_from", { enum: ["till", "other"] }).notNull(), // till = taken from today's drawer
    note: text("note"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("expenses_day_idx").on(t.day)],
);

/* ---------- Stocktake ---------- */

export const stocktakes = sqliteTable("stocktakes", {
  id: text("id").primaryKey(),
  ref: text("ref").notNull().unique(),
  status: text("status", { enum: ["open", "posted", "cancelled"] }).notNull(),
  note: text("note"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at").notNull(),
  postedAt: integer("posted_at"),
  postedBy: text("posted_by"),
});

export const stocktakeLines = sqliteTable(
  "stocktake_lines",
  {
    id: text("id").primaryKey(),
    stocktakeId: text("stocktake_id")
      .notNull()
      .references(() => stocktakes.id),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(),
    counted: integer("counted"), // null = not counted yet
    systemQty: integer("system_qty"), // filled when posted
    variance: integer("variance"), // counted - systemQty, filled when posted
  },
  (t) => [index("stocktake_lines_take_idx").on(t.stocktakeId)],
);

/* ---------- Settings (single row, id = "shop") ---------- */

export const settings = sqliteTable("settings", {
  id: text("id").primaryKey(),
  shopName: text("shop_name").notNull(),
  address: text("address"),
  phone: text("phone"),
  receiptFooter: text("receipt_footer"),
  receiptHeader: text("receipt_header"),
  businessEmail: text("business_email"),
  website: text("website"),
  storeCode: text("store_code"),
  taxId: text("tax_id"), // Sierra Leone TIN, printed on receipts
  registrationNo: text("registration_no"), // company registration number, printed on receipts
  logoDataUrl: text("logo_data_url"), // business logo (small PNG/JPEG/WebP data URL), printed on receipts
  currencyLabel: text("currency_label").notNull().default("Le"),
  cashierMaxDiscountPct: integer("cashier_max_discount_pct").notNull().default(10),
  updatedAt: integer("updated_at").notNull(),
});

/* ---------- Audit log ---------- */

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    userName: text("user_name").notNull(), // snapshot
    area: text("area").notNull(), // product, stock, staff, customer, supplier, purchase, expense, stocktake, settings, sale, cashup
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);
