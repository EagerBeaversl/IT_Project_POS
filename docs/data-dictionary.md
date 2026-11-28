# FreetownPOS data dictionary

Source of truth: `packages/web/src/api/database/schema.ts` (SQLite via Drizzle). Money is whole Leones. Timestamps are Unix milliseconds. Stock on hand is never stored; it is the sum of `stock_movements.qty`.

Tables: [users](#users), [sessions](#sessions), [products](#products), [product_photos](#productphotos), [stock_movements](#stockmovements), [sales](#sales), [sale_items](#saleitems), [cash_ups](#cashups), [customers](#customers), [customer_ledger](#customerledger), [suppliers](#suppliers), [purchase_orders](#purchaseorders), [purchase_order_items](#purchaseorderitems), [expenses](#expenses), [stocktakes](#stocktakes), [stocktake_lines](#stocktakelines), [settings](#settings), [audit_log](#auditlog)

## users

Staff accounts. Admins and cashiers.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique user id |
| username | TEXT | UNIQUE, NOT NULL | Login name |
| full_name | TEXT | NOT NULL | Display name, printed on audit entries |
| role | TEXT | NOT NULL | admin or cashier |
| password_hash | TEXT | NOT NULL | Salted password hash (never plain text) |
| active | INTEGER (bool) | NOT NULL, default 1 | 0 disables sign-in without deleting history |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## sessions

Login sessions for signed-in users.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| token | TEXT | PK | Session token issued at sign-in (stored as issued; see report gap note) |
| user_id | TEXT | FK to users.id, NOT NULL | Owner of the session |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## products

Catalogue of sellable and stocked items.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique product id |
| sku | TEXT | UNIQUE, NOT NULL | Shop stock code |
| barcode | TEXT | UNIQUE | Optional EAN or shop barcode |
| name | TEXT | NOT NULL | Product name |
| category | TEXT | NOT NULL | Grouping used in POS and reports |
| cost_price | INTEGER | NOT NULL | Current unit cost in Leones (whole numbers) |
| sell_price | INTEGER | NOT NULL | Current selling price in Leones |
| reorder_level | INTEGER | NOT NULL, default 5 | Low-stock alert threshold |
| active | INTEGER (bool) | NOT NULL, default 1 | 0 hides the product from selling |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## product_photos

Photo per product (Wikimedia or shop photo).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| product_id | TEXT | PK, FK to products.id | One photo per product |
| key | TEXT | UNIQUE | Photo key; null records an explicit removal |
| jpeg | TEXT | - | Encoded image data |

## stock_movements

Ledger of every stock change. Stock on hand = SUM(qty).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique movement id |
| product_id | TEXT | FK to products.id, NOT NULL | Product affected |
| type | TEXT | NOT NULL | receive, sale or adjust |
| qty | INTEGER | NOT NULL | Signed quantity: positive in, negative out |
| reason | TEXT | - | Free-text reason, required for adjustments |
| sale_id | TEXT | - | Sale that caused a sale movement |
| user_id | TEXT | FK to users.id, NOT NULL | Who made the change |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## sales

One completed sale (receipt).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique sale id |
| receipt_no | TEXT | UNIQUE, NOT NULL | Printed receipt number |
| user_id | TEXT | FK to users.id, NOT NULL | Cashier who made the sale (used by cashier filter) |
| payment_method | TEXT | NOT NULL | cash, mobile_money or credit (one method per sale) |
| customer_id | TEXT | FK to customers.id (nullable) | Set for credit sales |
| subtotal | INTEGER | NOT NULL, default 0 | Total before discounts |
| discount | INTEGER | NOT NULL, default 0 | Line plus sale discounts |
| total | INTEGER | NOT NULL | Amount payable in Leones |
| amount_tendered | INTEGER | NOT NULL | Cash handed over (equals total for non-cash) |
| change | INTEGER | NOT NULL | Change given |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## sale_items

Line items of a sale, with price and cost snapshots.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique line id |
| sale_id | TEXT | FK to sales.id, NOT NULL | Parent sale |
| product_id | TEXT | FK to products.id, NOT NULL | Product sold |
| product_name | TEXT | NOT NULL | Name snapshot at time of sale |
| qty | INTEGER | NOT NULL | Quantity sold |
| unit_price | INTEGER | NOT NULL | Price snapshot |
| cost_price | INTEGER | NOT NULL, default 0 | Cost snapshot used for profit |
| discount | INTEGER | NOT NULL, default 0 | Line discount |
| line_total | INTEGER | NOT NULL | qty x unit_price - discount |

## cash_ups

Daily till count. One row per day.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique cash-up id |
| day | TEXT | UNIQUE, NOT NULL | Business day, YYYY-MM-DD |
| expected_cash | INTEGER | NOT NULL | Cash expected from sales and expenses |
| counted_cash | INTEGER | NOT NULL | Cash actually counted |
| discrepancy | INTEGER | NOT NULL | counted minus expected |
| note | TEXT | - | Optional explanation |
| user_id | TEXT | FK to users.id, NOT NULL | Who closed the till |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## customers

Credit customers.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique customer id |
| name | TEXT | NOT NULL | Customer name |
| phone | TEXT | - | Contact number |
| note | TEXT | - | Free text |
| credit_limit | INTEGER | NOT NULL, default 0 | Maximum owed; 0 means no credit |
| active | INTEGER (bool) | NOT NULL, default 1 | 0 blocks new credit |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## customer_ledger

Credit ledger. Balance owed = SUM(amount).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique entry id |
| customer_id | TEXT | FK to customers.id, NOT NULL | Customer |
| type | TEXT | NOT NULL | charge (credit sale) or payment (repayment) |
| amount | INTEGER | NOT NULL | + for charge, - for payment |
| method | TEXT | - | cash or mobile_money for payments |
| sale_id | TEXT | - | Sale that created a charge |
| note | TEXT | - | Free text |
| user_id | TEXT | FK to users.id, NOT NULL | Who recorded the entry |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## suppliers

Suppliers of stock.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique supplier id |
| name | TEXT | NOT NULL | Supplier name |
| contact_name | TEXT | - | Contact person |
| phone | TEXT | - | Contact number |
| address | TEXT | - | Address |
| note | TEXT | - | Free text |
| active | INTEGER (bool) | NOT NULL, default 1 | 0 hides from new orders |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## purchase_orders

Orders placed with suppliers.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique order id |
| po_no | TEXT | UNIQUE, NOT NULL | Printed order number |
| supplier_id | TEXT | FK to suppliers.id, NOT NULL | Supplier |
| status | TEXT | NOT NULL | ordered, received or cancelled |
| total | INTEGER | NOT NULL | Order value in Leones |
| note | TEXT | - | Free text |
| user_id | TEXT | FK to users.id, NOT NULL | Who created the order |
| created_at | INTEGER | NOT NULL | Unix milliseconds |
| received_at | INTEGER | - | When goods were received |
| received_by | TEXT | - | Who received goods |

## purchase_order_items

Lines of a purchase order. Unit cost history is read from here (F5).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique line id |
| po_id | TEXT | FK to purchase_orders.id, NOT NULL | Parent order |
| product_id | TEXT | FK to products.id, NOT NULL | Product ordered |
| product_name | TEXT | NOT NULL | Name snapshot |
| qty | INTEGER | NOT NULL | Quantity ordered |
| unit_cost | INTEGER | NOT NULL | Price paid per unit |
| line_total | INTEGER | NOT NULL | qty x unit_cost |
| received_qty | INTEGER | NOT NULL, default 0 | Quantity actually received |

## expenses

Shop running costs.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique expense id |
| day | TEXT | NOT NULL | Business day, YYYY-MM-DD |
| category | TEXT | NOT NULL | rent, fuel, transport, wages, utilities, repairs or other |
| amount | INTEGER | NOT NULL | Amount in Leones |
| paid_from | TEXT | NOT NULL | till (from drawer) or other |
| note | TEXT | - | Free text |
| user_id | TEXT | FK to users.id, NOT NULL | Who recorded it |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## stocktakes

Physical count sessions.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique stocktake id |
| ref | TEXT | UNIQUE, NOT NULL | Reference number |
| status | TEXT | NOT NULL | open, posted or cancelled |
| note | TEXT | - | Free text |
| user_id | TEXT | FK to users.id, NOT NULL | Who started it |
| created_at | INTEGER | NOT NULL | Unix milliseconds |
| posted_at | INTEGER | - | When variances were posted |
| posted_by | TEXT | - | Who posted |

## stocktake_lines

Counted lines of a stocktake.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique line id |
| stocktake_id | TEXT | FK to stocktakes.id, NOT NULL | Parent stocktake |
| product_id | TEXT | FK to products.id, NOT NULL | Product counted |
| product_name | TEXT | NOT NULL | Name snapshot |
| counted | INTEGER | - | Counted quantity; null until counted |
| system_qty | INTEGER | - | System quantity at posting |
| variance | INTEGER | - | counted minus system_qty, set at posting |

## settings

Single shop settings row (id = shop).

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Always 'shop' |
| shop_name | TEXT | NOT NULL | Shop name on receipts |
| address | TEXT | - | Printed under shop name |
| phone | TEXT | - | Printed on receipts |
| receipt_footer | TEXT | - | Footer text |
| receipt_header | TEXT | - | Header text |
| business_email | TEXT | - | Contact email |
| website | TEXT | - | Website |
| store_code | TEXT | - | Store code |
| tax_id | TEXT | - | TIN, printed on receipts (F1) |
| registration_no | TEXT | - | Company registration number, printed on receipts (F1) |
| currency_label | TEXT | NOT NULL, default 'Le' | Currency label |
| cashier_max_discount_pct | INTEGER | NOT NULL, default 10 | Highest discount a cashier may give |
| updated_at | INTEGER | NOT NULL | Unix milliseconds |

## audit_log

Who changed what and when.

| Column | Type | Key / constraints | Description |
|---|---|---|---|
| id | TEXT | PK | Unique entry id |
| user_id | TEXT | NOT NULL | Acting user |
| user_name | TEXT | NOT NULL | Name snapshot |
| area | TEXT | NOT NULL | product, stock, staff, customer, supplier, purchase, expense, stocktake, settings, sale or cashup |
| action | TEXT | NOT NULL | Action performed |
| summary | TEXT | NOT NULL | Human-readable summary |
| created_at | INTEGER | NOT NULL | Unix milliseconds |

## Relationships

| Child column | Parent column |
|---|---|
| sessions.user_id | users.id |
| stock_movements.product_id | products.id |
| stock_movements.user_id | users.id |
| product_photos.product_id | products.id |
| sales.user_id | users.id |
| sales.customer_id | customers.id |
| sale_items.sale_id | sales.id |
| sale_items.product_id | products.id |
| cash_ups.user_id | users.id |
| customer_ledger.customer_id | customers.id |
| customer_ledger.user_id | users.id |
| purchase_orders.supplier_id | suppliers.id |
| purchase_orders.user_id | users.id |
| purchase_order_items.po_id | purchase_orders.id |
| purchase_order_items.product_id | products.id |
| expenses.user_id | users.id |
| stocktakes.user_id | users.id |
| stocktake_lines.stocktake_id | stocktakes.id |
| stocktake_lines.product_id | products.id |

Logical (not declared) links: `stock_movements.sale_id` and `customer_ledger.sale_id` point at `sales.id`.
