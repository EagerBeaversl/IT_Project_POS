# 5. Entity relationship diagram and data dictionary

- ERD: `diagrams/erd.png` (source `diagrams/erd.dot`, generated from the Drizzle schema by `tools/erd_gen.py`).
- Full column list: `data-dictionary.md`.

![ERD](diagrams/erd.png)

## 5.1 Design notes

- **Money** is stored as whole Leones in INTEGER columns. No floating-point money.
- **Time** is Unix milliseconds. Cash-up days are text `YYYY-MM-DD` (Freetown is UTC+0 all year).
- **Stock on hand** is never stored. It is `SUM(stock_movements.qty)`. This keeps a full audit trail of every change.
- **Snapshots**: sale items and PO items store product name and price at the time, so old receipts do not change when prices change. Sale items also store cost price, used for profit.
- **Credit**: `customer_ledger.amount` is positive for a charge and negative for a payment; balance owed is the sum.
- **Settings** are one row (`id = shop`), holding TIN and registration number (F1).

## 5.2 Relationships

| Parent | Child | Cardinality |
|---|---|---|
| users | sessions, sales, stock_movements, customer_ledger, purchase_orders, cash_ups, expenses, stocktakes | 1 to many |
| products | sale_items, stock_movements, purchase_order_items, stocktake_lines | 1 to many |
| products | product_photos | 1 to 0..1 |
| sales | sale_items | 1 to many |
| customers | sales (credit), customer_ledger | 1 to many |
| suppliers | purchase_orders | 1 to many |
| purchase_orders | purchase_order_items | 1 to many |
| stocktakes | stocktake_lines | 1 to many |

Two links are logical, not declared foreign keys: `stock_movements.sale_id` and `customer_ledger.sale_id` point to `sales.id`.

## 5.3 Data dictionary

See `data-dictionary.md` for every table and column with type, key, constraints and description.
