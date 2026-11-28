# FreetownPOS — offline on Windows

You do not need XAMPP, Node.js, a cloud account or a database password. FreetownPOS runs on Bun and stores everything in `local-data/freetownpos.db` inside the extracted folder.

## Set up before presentation day (internet needed once)

1. Extract the ZIP to a writable folder on the presentation laptop. Don't run it inside the ZIP.
2. Install Bun with `powershell -c "irm bun.sh/install.ps1 | iex"`, then open a new PowerShell window and check `bun --version`.
3. Double-click **SETUP-WINDOWS.cmd**, or run these in PowerShell from the extracted folder:
   ```powershell
   bun install --frozen-lockfile
   bun run offline:setup
   ```
4. Double-click **START-WINDOWS.cmd** or run `bun run offline`. Leave the terminal open and visit **http://127.0.0.1:4200**.
5. Create an owner account. Open **Products → Load demo catalog** and confirm. This adds 48 sample products across nine categories, with bundled illustrations, fictional prices and starting stock. Repeating it skips existing demo SKUs or barcodes without changing their stock.
6. Turn off Wi-Fi, stop the app with Ctrl+C, then start it and sign in again. Check that the products still show. This is the rehearsal for presentation day.

## Demo in four minutes

1. In **Sales**, focus search, type `RICE-1KG` and press Enter. Do the same with `2000000000053` (Garri 1 kg). Or use a USB barcode scanner that types the barcode and sends Enter. Scanning uses the same field as search.
2. Choose **Cash → Exact → Complete sale**. Show the receipt and where to reprint it later.
3. In **Stock**, export the reorder CSV and show the low/out-of-stock examples. Add a delivery for **Tomato paste 70 g** and show how the list updates.
4. Show **Cash-up** or **Profit & loss** to connect the transaction to the shop's results. If you record a cash-up in rehearsal, rehearse with a copy of the project or on a different day: there's only one cash-up per day.

## Keep the working setup

- **On presentation day:** only start the app; don't reinstall dependencies or run a schema update. If port 4200 is busy, close the app using it and try again.
- **Back up:** stop FreetownPOS before copying the full `local-data` folder. It contains the products, uploaded photos, accounts, receipts and other shop records. Keep the backup private.
- **Moving laptops:** run the one-time setup on the new laptop first. To move your records as well, stop FreetownPOS on both laptops, back up both folders, then copy `local-data` across.
- The ZIP does not include dependencies or a database with user records. For the first install, use the internet before arriving at the venue.

## Show the new admin tools

- **Products:** filter by category. Edit a product and choose a JPEG, PNG or WebP; save to upload it. Photos stay in SQLite and work offline. The bundled images are fictional illustrations, not supplier photos.
- **Staff:** create and edit a cashier, then delete the unused demo account. Accounts with activity can be disabled instead; past sales keep their attribution.
- **Customers and Suppliers:** edit a customer from **Edit profile**. Search and archive a supplier with no open orders, then restore it from **Archived**.
- **Restock Center:** select low-stock products and draft an order. Suggested quantities subtract units already in open orders. Stock only changes when the order is received.
- **Expenses and Profit & loss:** filter expenses by date, category, payment source or note; export the filtered list. Export daily or monthly P&L totals separately.

Upgrading an earlier ZIP? Stop the app, back up `local-data`, copy it to the newly extracted folder, then run **SETUP-WINDOWS.cmd** there before starting. Load the demo catalog again to add the new sample items without changing existing stock.

## Running with XAMPP

See [XAMPP-SETUP.md](XAMPP-SETUP.md) to open FreetownPOS at http://freetownpos.local through Apache.
