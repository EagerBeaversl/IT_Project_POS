# 4. Data flow diagrams

Level 0 (context) and Level 1 (main processes) are drawn in Graphviz from `diagrams/dfd-l0.dot` and `diagrams/dfd-l1.dot`. Images: `diagrams/dfd-l0.png`, `diagrams/dfd-l1.png`.

## 4.1 Level 0: context

![DFD Level 0](diagrams/dfd-l0.png)

FreetownPOS has four external entities (Cashier, Owner / Admin, Customer, Supplier) and one system. The cashier sends sales and tenders and receives receipts. The owner sends catalogue, staff, purchasing and settings changes and receives reports. Customers make repayments and receive statements. Suppliers deliver stock against purchase orders.

## 4.2 Level 1: processes

![DFD Level 1](diagrams/dfd-l1.png)

| Process | Purpose | Main data stores used |
|---|---|---|
| 1.0 Access control | Sign-in, sessions, role check | D1 users, sessions; writes D8 audit |
| 2.0 Catalogue and prices | Products, prices, reorder levels, photos, shop details | D2 products, product_photos; reads D8 settings |
| 3.0 Point of sale | Basket, discounts, tender, receipt, tab sale | Reads D2; writes D4 sales, D3 stock out, D5 credit charge |
| 4.0 Customer credit | Credit limit check, repayments, statements | D5 customers, customer_ledger |
| 5.0 Stock control | Levels, adjustments, low-stock alert | D3 stock_movements |
| 6.0 Purchasing and suppliers | Purchase orders, receipt into stock, price history | D6 suppliers, purchase_orders, purchase_order_items; writes D3 |
| 7.0 Cash-up and expenses | Daily count, expenses from till | D7 cash_ups, expenses; reads D4 cash sales |
| 8.0 Reports and export | Sales, expenses, purchases, P&L, CSV | Reads D4, D6, D7 |

## 4.3 Data stores

| Store | Tables |
|---|---|
| D1 | users, sessions |
| D2 | products, product_photos |
| D3 | stock_movements |
| D4 | sales, sale_items |
| D5 | customers, customer_ledger |
| D6 | suppliers, purchase_orders, purchase_order_items |
| D7 | cash_ups, expenses |
| D8 | settings, audit_log |

## 4.4 Notes on the diagrams

- The sale flow (3.0) writes the sale, its items with cost snapshots, stock-out movements and any credit charge in one transaction.
- Price history for F5 is derived from D6 purchase order items by product, excluding cancelled orders. No separate price table exists.
- The Level 1 diagram was drawn from the code. Process 4.0 has no direct link to the cashier in the code: repayments are recorded from the customer screen by staff.
