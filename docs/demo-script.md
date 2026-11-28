# 7. Live demo script (8 minutes)

Rubric: presentation and live demo, 8 marks. The demo runs on the local install, with Wi-Fi off, so it shows the offline claim directly.

## 7.1 Before the demo (checklist)

- [ ] Laptop charged. Charger plugged in.
- [ ] Wi-Fi off. Run `bun run offline` (or START-WINDOWS.cmd) and open http://127.0.0.1:4200.
- [ ] Start from the demo-ready snapshot (see 7.4). The database must hold 0 sales and only the labelled PRACTICE rows.
- [ ] Practice accounts (training data only, not real staff):
  - Owner: `owner` / `PracticeOwner-2026`
  - Cashier: `demo-cashier-01` / `PracticeCashier-2026`
- [ ] Sign in as the owner in one browser window. Sign in as the cashier in a second window (separate browser profile or private window, so the sessions do not clash).
- [ ] Confirm the catalogue loads (77 products in the practice build).
- [ ] USB barcode scanner connected, or be ready to type the SKU.

## 7.2 Script

| Time | Step | Say | Click or type | Show |
|---|---|---|---|---|
| 0:00 | Introduce | "FreetownPOS runs one Freetown shop on one laptop, with no internet." | Show the Wi-Fi icon is off | The app loads on 127.0.0.1 |
| 0:40 | Sign in | "Cashiers and owners sign in separately." | Sign in as the cashier | Cashier menu: Sales, Receipts, Customers, Stock, Cash-up only |
| 1:00 | Low stock (F2) | "The Sales page warns about products at or below reorder level." | Point to the Low stock card | "Rice 5 kg" (PRACTICE low-stock example, at its reorder level of 4) |
| 1:30 | Sell | "Search or scan. Change quantity. Pay." | Search `Rice 1 kg`, add it. Cash, Exact, Complete sale | Receipt shows shop name, TIN and Reg. No. (F1) |
| 3:00 | Tab sale | "A tab sale goes on the customer's account and checks the credit limit." | Search `Rice 1 kg`, add it. Choose "On tab", pick "Demo customer 01" in the customer list, click "Put on tab" | Sale saved. Customer balance rises by Le 19 |
| 3:30 | Repayment (F4) | "Repayments reduce the balance and are kept in the ledger." | Owner window: Customers, select Demo customer 01, Take a payment, click "All", then "Record payment" | "Payment of Le 19 recorded. Tab is clear." |
| 4:00 | History (F3, F6) | "Owners filter sales by cashier, date and payment method, and export CSV." | Receipts; choose "Demo cashier 01" in the Cashier filter; click Export CSV | Only that cashier's receipts. The CSV has one row per receipt and a Total row |
| 5:00 | Price history (F5) | "Owners see what each supplier charged per product." | Suppliers, Price history, Rice 1 kg | Two received prices, 11,000 and 12,500. The cancelled order is not shown |
| 6:00 | Settings (F1) | "TIN and registration number are set once and print on every receipt." | Settings, change a field, Save changes (the button is only active after an edit) | Reprint a receipt; TIN and Reg. No. are printed |
| 6:45 | Roles | "Admin pages are blocked for cashiers." | Cashier window, type `/suppliers` in the address bar | Redirect to Sales |
| 7:15 | Close | "Team-reported testing is in the report; we will show the code and the gaps honestly." | Show the repo link | Questions |

Keep to time. If something fails, say so, go to the next item, and note it.

## 7.3 Questions to expect and answers

- **Can a sale use cash and mobile money together?** No. One payment method per sale. Record two sales or use one method. This is a known gap (report section 9).
- **Are passwords safe?** Passwords are hashed. Session tokens are stored as issued, not hashed. This is a known gap.
- **What happens if the laptop dies?** Back up the `local-data` folder. Restore it on another laptop after the one-time setup.
- **Is GST calculated?** No. The app prints TIN and registration number. Tax is for the accountant.
- **Does it talk to Orange Money or Afrimoney?** No. Mobile money is recorded as a payment method, not processed. The app does not store an operator name.

## 7.4 Resetting before the demo and after a rehearsal

Test receipts must not appear in the demo. The rule is simple: **do not delete rows by hand. Restore the demo-ready snapshot.**

1. Stop nothing. The server can stay running. Copy the snapshot over the live database with the SQLite backup API (or stop the server, copy the file, and start it again):
   `freetownpos-demo-ready.db` to `local-data/freetownpos.db`
2. Check: 0 sales, 0 customer ledger rows from test sales, and the PRACTICE rows present (`PRACTICE-PH-01`, `PRACTICE-PH-02`, the -12 Rice 5 kg adjustment labelled "PRACTICE: low-stock example for demo").
3. Do one full rehearsal if time allows. Restore the snapshot again afterwards.

The snapshot was taken after the labelled PRACTICE seed and the demo cashier was activated, with no sales.
