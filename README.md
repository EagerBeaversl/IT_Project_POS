# FreetownPOS

Point of sale and stock control for a small provisions shop in Freetown.
COMP 318 Major Project. Prices are in whole Leones (Le).

## What it does
**Counter (all staff)**
- **Sales**: tap products, take cash, mobile money or put it on a customer's tab. Line and whole-sale discounts (% or fixed). Cashiers are capped at the discount % set in Settings. Prices are read on the server, so the till cannot be edited from the browser. The receipt shows straight after the sale.
- **Receipts**: search past sales by receipt number, customer or cashier, filter by date and payment, view and reprint.
- **Customers**: regulars and their tabs. Balance = charges minus payments. Credit limit is set by an admin; a sale that would go over it is refused.
- **Stock**: stock on hand is the sum of stock movements. Stock never goes negative. Receive or adjust with a reason.
- **Cash-up**: expected cash = cash sales + cash paid on tabs - expenses paid from the till. One cash-up per day.

**Buying (admin)**
- **Suppliers**: editable contacts, search, archive and restore, and order history.
- **Restock Center**: low-stock priorities, quantities already on order, cost estimates, CSV and a purchase order draft.
- **Purchase orders**: order from a supplier, then receive what actually arrived (part deliveries allowed). Receiving adds stock and can update cost prices.
- **Stocktake**: one count open at a time. Count sheet saves as you go; posting adjusts stock to the counted figures and records the variance at cost.

**Owner (admin)**
- **Products**: 48 illustrated demo items across nine categories, product photo uploads, and a searchable price list.
- **Staff**: edit accounts and reset passwords, delete unused staff or disable accounts with recorded activity.
- **Reports**: sales and stock value summaries.
- **Expenses**: track spending from the till or elsewhere. Filter and export the results. Till expenses are blocked once the day is cashed up.
- **Profit and loss**: by day or month, with CSV export. Revenue after discounts, cost of goods at the cost price when sold, gross profit, expenses, net profit.
- **Audit log**: who did what and when, for sales, stock, prices, staff, tabs, orders, stocktakes and settings.
- **Settings**: shop name, address, phone, receipt footer, currency label, cashier discount cap.

## Stack
Bun, Vite, React, Tailwind, Hono, oRPC, Drizzle ORM, libSQL (Turso).

## Run it offline

See [WINDOWS-SETUP.md](WINDOWS-SETUP.md). Run `bun install --frozen-lockfile` and `bun run offline:setup` once, then `bun run offline`. No Turso credentials are needed. The local database is stored in `local-data/`.

## Run it with Turso
```
bun install
# put DATABASE_URL and DATABASE_AUTH_TOKEN in .env at the repo root
bun run db:push      # create tables
bun run dev          # http://localhost:4200 - first run asks you to create the owner account
```

Start by creating an owner account, then add cashiers in Staff.

## Layout
- `packages/web/src/api/` server: `database/schema.ts` (tables), `routes/` (one file per feature), `middleware/auth.ts`
- `packages/web/src/web/` client: `pages/`, `queries/` (TanStack Query hooks), `components/`
- `design.md` visual design notes

## Checks
```
bun run lint
bun run typecheck
```
