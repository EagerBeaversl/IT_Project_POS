# 2. Use cases

Diagram: `diagrams/use-case.png` (source `diagrams/use-case.dot`).

## 2.1 Actors

- **Cashier** (primary, counter)
- **Owner / Admin** (primary, back office)
- **Customer** (credit account holder)
- **Supplier** (delivers against an order)

## 2.2 Use-case summary

| UC | Name | Actor | Priority |
|---|---|---|---|
| UC1 | Sign in and sign out | Cashier, Owner | Must |
| UC2 | Make a cash or mobile money sale | Cashier | Must |
| UC3 | Make a credit sale to a customer | Cashier | Must |
| UC4 | Print or reprint a receipt | Cashier | Must |
| UC5 | Search sales history by date, payment method and cashier | Cashier, Owner | Must |
| UC6 | Export daily sales to CSV | Owner | Should |
| UC7 | View low-stock alerts | Cashier, Owner | Must |
| UC8 | Record a repayment against a customer tab | Cashier | Must |
| UC9 | Manage products and prices | Owner | Must |
| UC10 | Receive stock from a supplier against a purchase order | Owner | Must |
| UC11 | View supplier price history for a product | Owner | Should |
| UC12 | Stocktake and post variances | Owner | Should |
| UC13 | Record expenses and close the day with a cash-up | Cashier, Owner | Must |
| UC14 | View reports and profit and loss | Owner | Must |
| UC15 | Manage staff accounts | Owner | Must |
| UC16 | Set shop details, TIN and registration number | Owner | Must |
| UC17 | Review the audit log | Owner | Should |

## 2.3 Detailed use cases

### UC2 Make a cash or mobile money sale
- **Actor:** Cashier. **Precondition:** signed in; products active; stock available.
- **Main flow:** 1. Cashier scans a barcode or searches by name or SKU. 2. System adds the line at the current price. 3. Cashier changes quantity or applies a discount up to the cashier limit. 4. Cashier chooses cash or mobile money and enters the amount tendered. 5. System computes change, creates the sale, writes stock-out movements and a receipt number. 6. System shows the receipt.
- **Alternatives:** A. Discount above the cashier limit (set in Settings, default 10%): the sale is refused with the message "Ask an admin for a bigger discount"; an admin signs in to make it. B. Quantity above stock on hand: the sale is refused and the message shows how many are in stock.
- **Postcondition:** sale, sale items and stock movements saved.

### UC3 Make a credit sale to a customer
- **Precondition:** customer active with a credit limit above zero.
- **Main flow:** 1. Cashier builds the basket. 2. Cashier chooses credit and selects the customer. 3. System checks that balance plus this sale does not exceed the limit. 4. System saves the sale and posts a charge to the customer ledger.
- **Alternatives:** customer has no credit limit (0): refused, an admin must set a limit. Balance plus sale above the limit: refused, with the amount owed and the limit shown.

### UC5 Search sales history
- **Main flow:** 1. Open Receipts. 2. Set date range, payment method and cashier. 3. System lists matching sales with totals. Cashier filter is the F3 feature.

### UC6 Export daily sales to CSV
- **Main flow:** 1. Set the date filter on Receipts. 2. Click Export CSV. 3. System downloads one row per sale plus a total row.

### UC7 View low-stock alerts (F2)
- **Main flow:** 1. Sign in. 2. The Sales page shows a Low stock card with products at or below reorder level. 3. Owners see a link to the Restock Center.

### UC8 Record a repayment (F4)
- **Main flow:** 1. Open Customers and select the customer. 2. Balance shows. 3. Click Take a payment. 4. Enter amount and method (cash or mobile money). 5. System records a payment entry and reduces the balance.
- **Note:** the Take a payment action appears only when the customer owes money.

### UC10 Receive stock against a purchase order
- **Main flow:** 1. Create a purchase order with supplier and lines (unit cost). 2. When goods arrive, mark received and enter received quantities. 3. System adds receive movements and sets status to received. 4. Goods can be received short (fewer than ordered). Receiving nothing is refused; cancel the order instead. Cancelling does not change stock.

### UC11 Supplier price history (F5)
- **Main flow:** 1. Open Suppliers. 2. Choose a product in the Price history card. 3. System lists each received or ordered price from each supplier, by date. Cancelled orders are excluded.

### UC13 Cash-up
- **Main flow:** 1. Open Cash-up. 2. System shows expected cash from cash sales and till expenses. 3. Cashier enters the counted cash. 4. System records the discrepancy. Only one cash-up per day.

### UC15 Manage staff
- **Main flow:** create a cashier, edit it, or disable it. You cannot disable or delete your own account. An account with past activity can only be disabled (its sales keep the attribution); an unused account can be deleted.

## 2.4 Diagram

![Use-case diagram](diagrams/use-case.png)
