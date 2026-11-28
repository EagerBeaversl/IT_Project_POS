# 1. Problem definition and requirements

## 1.1 Problem

Small shops in Freetown run on paper tallies, memory and cash drawers. The owner cannot tell which items are about to run out, what was sold and by whom, what each supplier charged last time, or how much a credit customer still owes. Records are lost when a notebook is lost, and nothing works when the power is off, which is common (see research.md, section 2.3).

## 1.2 Aim

FreetownPOS is a point-of-sale and back-office system for a single Freetown shop. It runs on one laptop, works without internet, and keeps sales, stock, credit, purchasing, cash-up and staff records in one local database.

## 1.3 Objectives

1. Record a sale in under a minute from barcode or search, with a printable receipt.
2. Keep stock on hand correct through sales, deliveries and stocktakes.
3. Warn the owner before a product runs out.
4. Track credit sales per customer, with repayments.
5. Keep a record of supplier prices per product.
6. Let the owner see sales by cashier, date and payment method, and export them.
7. Restrict owner-only screens to admins.

## 1.4 Users

| Actor | Who | Main needs |
|---|---|---|
| Cashier | Shop staff at the counter | Fast sale entry, receipts, customer tabs, cash-up |
| Owner / Admin | Shop owner or manager | Catalogue, prices, staff, purchasing, reports, settings |
| Customer | Credit customer | Statement of balance, repayments (handled by staff) |
| Supplier | External | Delivers stock against a purchase order (no system access) |

## 1.5 Scope

In scope: login and roles, catalogue with photos, sales and receipts, stock movements and stocktake, customers and credit ledger, suppliers, purchase orders and restock, expenses, cash-up, reports, profit and loss, audit log, settings, offline local operation, Windows and XAMPP install routes.

Out of scope for this release: split payments within one sale, live mobile money API integration, online sync between branches, customer-facing app, tax filing, payroll. These are listed as future work in the report.

## 1.6 Functional requirements

| ID | Requirement | Status in build |
|---|---|---|
| FR1 | Sign in with username and password; sessions end on sign-out | Built |
| FR2 | Admin and cashier roles; admin-only screens redirect cashiers | Built |
| FR3 | Product catalogue with SKU, barcode, category, cost, price, reorder level, photo | Built |
| FR4 | Sell by barcode or search; cash, mobile money or credit as payment method | Built (one method per sale) |
| FR5 | Discount limit for cashiers set in settings | Built |
| FR6 | Printable receipt with shop name, address, TIN and registration number | Built (F1) |
| FR7 | Stock on hand from movement ledger; receive, adjust, stocktake | Built |
| FR8 | Low-stock alert when stock is at or below reorder level | Built (F2) |
| FR9 | Restock Center drafts purchase orders for low-stock items | Built |
| FR10 | Purchase orders: order, receive (adds stock), cancel | Built |
| FR11 | Supplier price history per product, excluding cancelled orders | Built (F5) |
| FR12 | Customers with credit limit; credit sales post charges to ledger | Built |
| FR13 | Customer repayments in cash or mobile money; balance shown | Built (F4) |
| FR14 | Sales history filter by date, payment method and cashier | Built (F3) |
| FR15 | Daily sales CSV export from sales history | Built (F6) |
| FR16 | Daily cash-up with expected, counted and discrepancy | Built |
| FR17 | Expenses with category and source (till or other) | Built |
| FR18 | Reports and profit and loss, daily and monthly, with CSV export | Built |
| FR19 | Audit log of changes by area | Built |
| FR20 | Settings: shop name, address, phone, TIN, registration number, receipt header and footer | Built (F1) |
| FR21 | Runs offline on one machine with local SQLite database | Built |

## 1.7 Non-functional requirements

| ID | Requirement | How it is met |
|---|---|---|
| NFR1 | Works with no internet | Local Bun server and SQLite file in `local-data/` |
| NFR2 | Money as whole Leones, no floating-point errors | Integer columns in schema.ts |
| NFR3 | Stock is never typed in directly | Stock = SUM of stock_movements |
| NFR4 | Passwords never stored in plain text | Password hashing in `util/password.ts` |
| NFR5 | Responsive interface for laptop and tablet | Web UI, React |
| NFR6 | Recoverable: back up one folder | Single `local-data` folder |
| NFR7 | Type-safe end to end | TypeScript, typed API procedures |
| NFR8 | Code in version control with a clear install | GitHub repository, README and setup guides |

## 1.8 Constraints

- Time: one academic term. Team of five.
- Hardware: an ordinary Windows laptop. No server.
- Skills: Bun, React, TypeScript; SQL through Drizzle.
- Data: fictional demo catalogue and sample customers. No real customer data is in the repository.

## 1.9 Assumptions

- One till per shop, one shop per install.
- Staff share a laptop and sign in with their own accounts.
- Prices are entered in whole Leones.

## 1.10 Known gaps (stated honestly)

The team deck makes some claims that the code does not yet support. These are listed in section 9 of the report and in the demo script. In short: one payment method per sale (the deck describes mixing methods on one sale); session tokens are stored as issued, not hashed; the demo catalogue has 48 items while the practice build holds 77 products, 15 suppliers and 15 customers; the deck names Orange Money and Afrimoney, while the app records a generic mobile money method.
