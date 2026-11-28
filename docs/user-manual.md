# 6. User manual and technical documentation

## 6.1 What FreetownPOS does

FreetownPOS runs a single shop: the counter (sales, receipts, customers, stock, cash-up) and the back office (products, buying, expenses, reports, staff, settings). It runs on one Windows laptop in a browser at `http://127.0.0.1:4200`. It needs no internet connection once installed.

## 6.2 Installation (Windows, offline)

Internet is needed once, for setup.

1. Extract the ZIP to a writable folder such as `C:\FreetownPOS`. Do not run it from inside the ZIP.
2. Install Bun: open PowerShell and run `powershell -c "irm bun.sh/install.ps1 | iex"`. Open a new PowerShell window and check with `bun --version`.
3. Double-click **SETUP-WINDOWS.cmd**. Or, in PowerShell from the folder:
   ```powershell
   bun install --frozen-lockfile
   bun run offline:setup
   ```
   Setup creates the local database at `local-data/freetownpos.db`.
4. Double-click **START-WINDOWS.cmd**, or run `bun run offline`. Keep the window open. Open http://127.0.0.1:4200 in a browser.

Running with XAMPP (Apache at `http://freetownpos.local`) is described in `XAMPP-SETUP.md`.

## 6.3 First run

1. Create the owner account on first visit. This account is an admin.
2. Open **Products** and choose **Load demo catalog**. This adds sample products across nine categories with fictional prices and starting stock. It skips SKUs or barcodes that already exist and does not change their stock.
3. Open **Settings** and enter the shop name, address, phone, **TIN** and **Registration no.**. These print on every receipt under the address (F1).
4. Create cashier accounts in **Staff**.
5. Test the rehearsal: turn off Wi-Fi, stop the app with Ctrl+C, start it again and sign in. Check that products still show.

## 6.4 Signing in and roles

- Sign in with username and password. Sign out from the menu.
- **Cashiers** see: Sales, Receipts, Customers, Stock, Cash-up.
- **Admins** also see: Restock Center, Suppliers, Purchase orders, Stocktake, Products, Expenses, Reports, Profit & loss, Staff, Audit log, Settings.
- A cashier who opens an admin page is sent back to Sales.

## 6.5 Making a sale (Sales)

1. Focus the search box and scan a barcode, or type a name or SKU and press Enter.
2. Change quantities on each line. Apply a discount if needed. Cashiers can give up to the discount limit set in Settings (default 10 per cent). A bigger discount needs an admin.
3. Choose the payment method:
   - **Cash**: enter the amount tendered. Change is shown.
   - **Mobile money**: record the sale as mobile money. The app does not store the operator's transaction reference; keep that on the shop's own records or phone.
   - **Credit (tab)**: choose the customer. The sale is refused if the customer has no credit limit or would go over it.
4. Complete the sale. The receipt is shown and can be printed. It shows the shop name, address, TIN, registration number, items, totals and footer.

A sale can use only one payment method. To take part cash and part mobile money, record two separate sales or take the full amount as one method.

**Low-stock card (F2):** the Sales page lists products at or below their reorder level. Admins have a link to the Restock Center from it.

## 6.6 Receipts and sales history (F3, F6)

1. Open **Receipts**.
2. Set the **date** range, the **payment method** and the **cashier** (F3). The list and totals update.
3. Select a receipt to view or reprint it.
4. Click **Export CSV** to download the filtered sales. There is one row per sale and a Total row at the bottom (F6). Use the date filter to make a single day's export. The export is available for fewer than 300 receipts; narrow the dates if the button is greyed out.

## 6.7 Customers and credit (F4)

1. Open **Customers** and select a customer. A limit of 0 means no credit.
2. The balance owed shows on the profile.
3. Admins set the credit limit on the customer's profile. Cashiers cannot raise it.
4. To record a repayment, click **Take a payment** (shown only when the customer owes money). Enter the amount and choose cash or mobile money. The balance falls.
5. Every charge and payment is listed in the ledger.

## 6.8 Stock

- **Stock** shows stock on hand for each product. It is calculated from every movement, so it cannot be typed in.
- Stock goes down on each sale and up on each received delivery.
- Use **Adjust** with a reason for damage, theft or a correction.
- **Stocktake** (admin): start a count, enter counted quantities, then post. Variances are recorded as adjustments.

## 6.9 Buying (admin)

1. **Suppliers**: add a supplier. Archive one with no open orders; restore it from **Archived**.
2. **Restock Center**: select low-stock products and draft an order. Suggested quantities subtract units already on open orders.
3. **Purchase orders**: place the order. When goods arrive, mark it **received**, entering received quantities. Stock only changes on receipt. Cancel an order that will not arrive.
4. **Price history (F5)**: on **Suppliers**, choose a product in the **Price history** card. It lists the unit price from each supplier by date. Cancelled orders are not included.

## 6.10 Cash-up and expenses

- **Cash-up**: once a day, count the cash in the drawer. The system shows the expected cash from cash sales and till expenses and the difference. Only one cash-up is allowed per day.
- **Expenses** (admin): record rent, fuel, transport, wages, utilities, repairs or other costs. Choose whether it was paid from the till or from other money.

## 6.11 Reports and profit (admin)

- **Reports**: sales by day, top products over 30 days, items to reorder now, and cash-up history. Figures are live from the sales and stock records.
- **Profit & loss**: net profit by day or by month, using the cost price recorded at the time of each sale. Export with **Export P&L CSV**.

## 6.12 Staff and audit (admin)

- **Staff**: create, edit or disable a cashier. You cannot disable your own account. An account with past activity can be disabled but not deleted; its sales keep the attribution.
- **Audit log**: every change, by area (product, stock, sale, customer and so on), with the user and time.

## 6.13 Backup

Stop FreetownPOS first (Ctrl+C in the window). Copy the whole `local-data` folder to a private location. To move to another laptop, run the one-time setup there, stop the app on both, and copy `local-data` across. Keep backups private: they contain accounts, sales and customer names.

## 6.14 Troubleshooting

| Problem | What to do |
|---|---|
| Page does not open | Check START-WINDOWS.cmd is still running. Visit http://127.0.0.1:4200. |
| Port 4200 is busy | Close the other app using the port and start again. |
| "Save settings" is greyed out | No change has been made. Edit a field first. |
| No "Take a payment" button | The customer owes nothing. |
| Product missing from sale | It may be inactive, or out of stock. |

## 6.15 Technical documentation

**Stack.** Bun runtime; Hono-based API with typed procedures; React web interface built with Vite; Drizzle ORM over SQLite (`@libsql/client`). Process manager pm2 is used for the server during rehearsal.

**Layout** (packages/web):
- `src/api/database/schema.ts`: tables (see `erd-data-dictionary.md`).
- `src/api/routes/*.ts`: sales, stock, purchases, suppliers, customers, settings, auth and more.
- `src/api/util/`: password hashing, shop settings defaults.
- `src/web/pages/*.tsx`: one file per screen. `src/web/queries/*.ts`: data hooks. `src/web/components/receipt.tsx`: receipt layout.
- `local/offline.ts`: local setup and start script (`offline:setup`, `offline`).

**Rules in code.**
- Money is integer Leones. Stock is the sum of `stock_movements`.
- A sale is written in one transaction: sale, items, stock movements and any credit charge.
- Admin-only procedures check the caller's role on the server, not just on the page.

**Commands.**
- `bun run offline:setup`: install the schema into the local database.
- `bun run offline`: start the app.
- `bun run typecheck`, `bun run lint`, `bun run build`: checks before release.

**Version control.** The code is in a private GitHub repository. Generated folders (`node_modules`, `local-data`, `dist`, `.turbo`) are not committed.

**Known limitations.** One payment method per sale. Session tokens are stored as issued; passwords are hashed. Mobile money is recorded, not processed. No multi-branch sync. See the report, section 9.
