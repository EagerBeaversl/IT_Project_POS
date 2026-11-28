import * as React from "react";
import { Link } from "wouter";
import { Minus, Plus, Trash2, Search, CheckCircle2, ShoppingBag, Banknote, Smartphone, NotebookPen, Tag, X } from "lucide-react";
import { useProducts } from "../queries/products";
import { useCreateSale, useSale } from "../queries/sales";
import { useCustomers } from "../queries/customers";
import { useMe } from "../queries/auth";
import { useSettings } from "../queries/settings";
import { ReceiptView, PrintButton, type ReceiptSale } from "../components/receipt";
import {
  PageHeader,
  Card,
  CardTitle,
  Button,
  Field,
  inputClass,
  ErrorText,
  LoadError,
  Badge,
  stockTone,
  Empty,
  Skeleton,
  Spinner,
  Segmented,
  useDelayed,
} from "../components/ui/kit";
import { le, getCurrencyLabel } from "../lib/money";
import { ProductPhoto } from "../components/product-photo";
import { cn } from "@/lib/utils";

type Product = { id: string; name: string; sku: string; barcode: string | null; category: string; sellPrice: number; stock: number; reorderLevel: number; photoUrl: string | null };
type Method = "cash" | "mobile_money" | "credit";
type Discount = { type: "percent" | "fixed"; value: number };

/** Same maths as the server: percent rounds, fixed is capped at the amount. */
function discountAmount(amount: number, d: Discount | undefined) {
  if (!d || d.value <= 0) return 0;
  if (d.type === "percent") return Math.round((amount * Math.min(100, d.value)) / 100);
  return Math.min(d.value, amount);
}

export default function SalesPage() {
  const products = useProducts();
  const createSale = useCreateSale();
  const me = useMe();
  const settings = useSettings();
  const isAdmin = me.data?.role === "admin";
  const maxPct = settings.data?.cashierMaxDiscountPct ?? 10;
  const [query, setQuery] = React.useState("");
  const [scanMessage, setScanMessage] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [cart, setCart] = React.useState<Record<string, number>>({});
  const [lineDisc, setLineDisc] = React.useState<Record<string, Discount>>({});
  const [saleDisc, setSaleDisc] = React.useState<Discount | null>(null);
  const [method, setMethod] = React.useState<Method>("cash");
  const [customerId, setCustomerId] = React.useState("");
  const [tendered, setTendered] = React.useState("");
  const [doneId, setDoneId] = React.useState<string | null>(null);
  const [flash, setFlash] = React.useState<string | null>(null);
  const showSkeleton = useDelayed(products.isLoading);

  const list: Product[] = (products.data as Product[] | undefined) ?? [];
  const categories = ["All", ...Array.from(new Set(list.map((p) => p.category))).sort()];
  const lowStock = list.filter((p) => p.stock <= p.reorderLevel).sort((x, y) => x.stock - y.stock);
  const needle = query.trim().toLowerCase();
  const visible = list.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      [p.name, p.sku, p.barcode ?? ""].some((value) => value.toLowerCase().includes(needle)),
  );

  const lines = Object.entries(cart)
    .map(([id, qty]) => {
      const product = list.find((p) => p.id === id);
      if (!product || qty <= 0) return null;
      const gross = product.sellPrice * qty;
      const off = discountAmount(gross, lineDisc[id]);
      return { product, qty, gross, off, net: gross - off };
    })
    .filter((l): l is { product: Product; qty: number; gross: number; off: number; net: number } => !!l);
  const subtotal = lines.reduce((s, l) => s + l.gross, 0);
  const afterLines = lines.reduce((s, l) => s + l.net, 0);
  const saleOff = discountAmount(afterLines, saleDisc ?? undefined);
  const discount = subtotal - afterLines + saleOff;
  const total = subtotal - discount;
  const discountPct = subtotal > 0 ? (discount / subtotal) * 100 : 0;
  const overCap = !isAdmin && discountPct > maxPct;

  const customers = useCustomers();
  const creditCustomers = (customers.data ?? []).filter((c) => c.creditLimit > 0);
  const customer = creditCustomers.find((c) => c.id === customerId);
  const available = customer ? Math.max(0, customer.creditLimit - customer.balance) : 0;
  const overCredit = method === "credit" && !!customer && total > available;

  const tenderedNum = Number(tendered.replace(/,/g, "")) || 0;
  const change = method === "cash" ? tenderedNum - total : 0;
  const canPay =
    lines.length > 0 &&
    !overCap &&
    (method === "mobile_money" || (method === "cash" && tenderedNum >= total) || (method === "credit" && !!customer && !overCredit));
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);

  const done = useSale(doneId);

  function add(p: Product) {
    const current = cart[p.id] ?? 0;
    if (current + 1 > p.stock) return;
    setCart((previous) => {
      const qty = previous[p.id] ?? 0;
      return qty >= p.stock ? previous : { ...previous, [p.id]: qty + 1 };
    });
    setFlash(p.id);
    setTimeout(() => setFlash((f) => (f === p.id ? null : f)), 300);
  }
  function scan(e: React.FormEvent) {
    e.preventDefault();
    if (!needle || products.isPending || createSale.isPending) return;
    const skuMatches = list.filter((p) => p.sku.toLowerCase() === needle);
    const found = list.find((p) => p.barcode === needle) ?? (skuMatches.length === 1 ? skuMatches[0] : undefined);
    if (!found) {
      setScanMessage("No exact barcode or SKU match. Choose a product from the results or try another code.");
      return;
    }
    if ((cart[found.id] ?? 0) >= found.stock) {
      setScanMessage(`${found.name}: no more stock available.`);
      return;
    }
    add(found);
    setScanMessage(`${found.name} added to the cart.`);
    setQuery("");
    setCategory("All");
  }
  function setQty(id: string, qty: number) {
    const p = list.find((x) => x.id === id);
    const next = { ...cart };
    if (qty <= 0 || !p) {
      delete next[id];
      const d = { ...lineDisc };
      delete d[id];
      setLineDisc(d);
    } else next[id] = Math.min(qty, p.stock);
    setCart(next);
  }
  function clearSale() {
    setCart({});
    setLineDisc({});
    setSaleDisc(null);
    setTendered("");
    setCustomerId("");
  }

  function pay() {
    createSale.mutate(
      {
        items: lines.map((l) => {
          const d = lineDisc[l.product.id];
          return { productId: l.product.id, qty: l.qty, discount: d && d.value > 0 ? d : undefined };
        }),
        paymentMethod: method,
        amountTendered: method === "cash" ? tenderedNum : method === "mobile_money" ? total : 0,
        customerId: method === "credit" ? customerId : customerId || undefined,
        discount: saleDisc && saleDisc.value > 0 ? saleDisc : undefined,
      },
      {
        onSuccess: (res) => {
          setDoneId(res.id);
          clearSale();
          setMethod("cash");
        },
      },
    );
  }

  if (doneId) {
    const s = done.data as ReceiptSale | undefined;
    return (
      <>
        <PageHeader title="Sale complete" subtitle="Hand over the receipt and any change." />
        <div className="grid max-w-[480px] gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-semibold">{s ? `Receipt ${s.receiptNo}` : "Saved"}</p>
              {s?.paymentMethod === "cash" && <p className="text-sm font-bold text-foreground">Change to give: {le(s.change)}</p>}
              {s?.paymentMethod === "credit" && <p className="text-xs text-muted-foreground">Added to {s.customerName}'s tab</p>}
              {s?.paymentMethod === "mobile_money" && <p className="text-xs text-muted-foreground">Paid by mobile money</p>}
            </div>
          </div>
          {done.isError ? (
            <LoadError error={done.error} what="The receipt" onRetry={() => done.refetch()} />
          ) : s ? (
            <ReceiptView sale={s} />
          ) : (
            <Skeleton className="h-80 rounded-xl" />
          )}
          <div className="flex gap-2">
            <PrintButton className="flex-1" />
            <Button size="lg" className="flex-1" onClick={() => setDoneId(null)}>
              New sale
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Sales" subtitle="Tap a product to add it. Prices come from the product list." />
      <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(340px,1fr)] items-start gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <form className="relative" onSubmit={scan}>
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
            <input
              aria-label="Search products"
              className={cn(inputClass, "pl-9")}
              placeholder="Search or scan a barcode"
              aria-describedby="barcode-hint"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setScanMessage(""); }}
            />
            <p id="barcode-hint" className="mt-2 text-xs text-muted-foreground">Focus this box, then scan or type a barcode or SKU and press Enter.</p>
          </form>
          {lowStock.length > 0 && (
            <section aria-labelledby="low-stock-title" className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 id="low-stock-title" className="text-sm font-semibold">
                  Low stock ({lowStock.length})
                </h2>
                {isAdmin && (
                  <Link href="/restock" className="text-xs font-semibold text-foreground underline underline-offset-4">
                    Open Restock Center
                  </Link>
                )}
              </div>
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {lowStock.slice(0, 6).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{p.name}</span>
                    <Badge tone={stockTone(p.stock, p.reorderLevel) === "out" ? "out" : "low"}>
                      {p.stock <= 0 ? "Out of stock" : `${p.stock} left (reorder at ${p.reorderLevel})`}
                    </Badge>
                  </li>
                ))}
              </ul>
              {lowStock.length > 6 && <p className="mt-2 text-xs text-muted-foreground">and {lowStock.length - 6} more</p>}
            </section>
          )}
          {scanMessage && <output className="block text-sm text-muted-foreground">{scanMessage}</output>}
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={cn(
                    "fp-pressable h-7 rounded-full border px-3 text-[12px] font-medium",
                    category === c
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:text-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {products.isError ? (
            <LoadError error={products.error} what="Products" onRetry={() => products.refetch()} />
          ) : showSkeleton || (products.isLoading && !products.data) ? (
            <output className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex h-[120px] flex-col justify-between rounded-xl border border-border bg-surface p-4">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-5 w-1/2" />
                </div>
              ))}
            </output>
          ) : list.length === 0 ? (
            <Card>
              <Empty text="There are no products yet. An admin can add them under Products." />
            </Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
              {visible.map((p) => {
                const inCart = cart[p.id] ?? 0;
                const out = p.stock <= 0;
                const full = !out && inCart >= p.stock;
                return (
                  <button
                    type="button"
                    aria-label={`Add ${p.name}`}
                    key={p.id}
                    disabled={out || full}
                    onClick={() => add(p)}
                    title={out ? "Out of stock" : full ? "All in stock is in the cart" : undefined}
                    className={cn(
                      "fp-pressable group flex min-h-[120px] flex-col justify-between rounded-xl border border-border bg-surface p-4 text-left shadow-[var(--shadow-card)] hover:border-foreground/25 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border",
                      inCart > 0 && "border-accent",
                    )}
                  >
                    <div className={cn(flash === p.id && "fp-flash -m-4 rounded-xl p-4")}>
                      {p.photoUrl && <ProductPhoto src={p.photoUrl} className="mb-2 h-16 w-full" />}
                      <p className="line-clamp-2 text-[14px] font-medium leading-snug">{p.name}</p>
                      <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{p.category}</p>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <p className="text-[15px] font-semibold tabular-nums">{le(p.sellPrice)}</p>
                      <div className="flex flex-col items-end gap-1">
                        <Badge tone={stockTone(p.stock, p.reorderLevel)}>{out ? "Out" : `${p.stock} left`}</Badge>
                        {inCart > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground tabular-nums">{inCart} in cart</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {!products.isError && !products.isLoading && list.length > 0 && visible.length === 0 && (
            <Empty
              text={`No products match "${query || category}".`}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                  }}
                >
                  Clear search
                </Button>
              }
            />
          )}
        </div>

        <Card className="sticky top-8 flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between">
            <CardTitle className="mb-0">Current sale</CardTitle>
            {itemCount > 0 && <span className="text-[12px] text-muted-foreground tabular-nums">{itemCount} item{itemCount === 1 ? "" : "s"}</span>}
          </div>

          {lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">
              <ShoppingBag className="size-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">The cart is empty.</p>
              <p className="text-xs text-muted-foreground/80">Tap a product to start the sale.</p>
            </div>
          ) : (
            <ul className="-my-2 flex max-h-[42vh] flex-col divide-y divide-border overflow-y-auto" aria-live="polite">
              {lines.map((l) => (
                <li key={l.product.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{l.product.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{le(l.product.sellPrice)} each</p>
                    </div>
                    <div className="flex items-center gap-0.5 rounded-lg border border-border p-0.5">
                      <button type="button" className="fp-pressable grid size-7 place-items-center rounded-md hover:bg-sunken" onClick={() => setQty(l.product.id, l.qty - 1)} aria-label="Remove one">
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-medium tabular-nums">{l.qty}</span>
                      <button
                        type="button"
                        className="fp-pressable grid size-7 place-items-center rounded-md hover:bg-sunken disabled:opacity-40"
                        disabled={l.qty >= l.product.stock}
                        onClick={() => setQty(l.product.id, l.qty + 1)}
                        aria-label="Add one"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <div className="w-20 text-right">
                      <p className="text-sm font-medium tabular-nums">{le(l.net)}</p>
                      {l.off > 0 && <p className="text-[11px] text-muted-foreground line-through tabular-nums">{le(l.gross)}</p>}
                    </div>
                    <button
                      type="button"
                      className={cn(
                        "fp-pressable grid size-7 place-items-center rounded-md hover:bg-sunken",
                        lineDisc[l.product.id] ? "text-accent-foreground bg-accent" : "text-muted-foreground",
                      )}
                      onClick={() => {
                        const d = { ...lineDisc };
                        if (d[l.product.id]) delete d[l.product.id];
                        else d[l.product.id] = { type: "percent", value: 0 };
                        setLineDisc(d);
                      }}
                      aria-label={`Discount on ${l.product.name}`}
                      aria-pressed={!!lineDisc[l.product.id]}
                      title="Discount this line"
                    >
                      <Tag className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      className="fp-pressable grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-danger"
                      onClick={() => setQty(l.product.id, 0)}
                      aria-label="Remove line"
                      title="Remove line"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  {lineDisc[l.product.id] && (
                    <DiscountInput
                      label={`${l.product.name} discount`}
                      value={lineDisc[l.product.id]}
                      onChange={(d) => setLineDisc({ ...lineDisc, [l.product.id]: d })}
                      amount={l.off}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}

          {lines.length > 0 &&
            (saleDisc ? (
              <div className="rounded-lg bg-sunken p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold">Discount on whole sale</span>
                  <button
                    type="button"
                    className="fp-pressable grid size-6 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                    aria-label="Remove sale discount"
                    onClick={() => setSaleDisc(null)}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <DiscountInput label="Sale discount" value={saleDisc} onChange={setSaleDisc} amount={saleOff} />
              </div>
            ) : (
              <button
                type="button"
                className="flex items-center gap-1.5 self-start text-[13px] font-semibold text-muted-foreground hover:text-foreground"
                onClick={() => setSaleDisc({ type: "percent", value: 0 })}
              >
                <Tag className="size-3.5" /> Add sale discount
              </button>
            ))}

          <div className="flex flex-col gap-1 border-t border-border pt-5">
            {discount > 0 && (
              <>
                <div className="flex justify-between text-[13px]">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">{le(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-muted-foreground">Discount ({Math.round(discountPct * 10) / 10}%)</span>
                  <span className="tabular-nums text-success">-{le(discount)}</span>
                </div>
              </>
            )}
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-[34px] font-semibold leading-none tracking-[-0.02em] tabular-nums">{le(total)}</span>
            </div>
            {!isAdmin && discount > 0 && (
              <p className={cn("mt-1 text-xs", overCap ? "font-semibold text-danger" : "text-muted-foreground")}>
                {overCap ? `Cashiers can give up to ${maxPct}% off. Ask an admin for more.` : `Cashier limit: ${maxPct}% off.`}
              </p>
            )}
          </div>

          <fieldset aria-label="Payment method" className="grid grid-cols-3 gap-2">
            {(
              [
                { v: "cash", label: "Cash", icon: Banknote },
                { v: "mobile_money", label: "Mobile", icon: Smartphone },
                { v: "credit", label: "On tab", icon: NotebookPen },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = method === m.v;
              return (
                <button
                  key={m.v}
                  type="button"
                  aria-pressed={active}
                  aria-label={m.v === "mobile_money" ? "Mobile money" : m.v === "credit" ? "On tab (credit)" : "Cash"}
                  onClick={() => setMethod(m.v)}
                  className={cn(
                    "fp-pressable flex h-10 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium",
                    active ? "border-accent bg-accent font-bold text-accent-foreground" : "border-border bg-surface text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {m.label}
                </button>
              );
            })}
          </fieldset>

          {method === "cash" && (
            <div className="flex flex-col gap-3">
              <Field label={`Cash received (${getCurrencyLabel()})`}>
                <input
                  className={cn(inputClass, "h-11 text-right text-lg font-medium tabular-nums")}
                  aria-label="Cash received in Le"
                  inputMode="numeric"
                  placeholder="0"
                  value={tendered}
                  onChange={(e) => setTendered(e.target.value.replace(/[^\d,]/g, ""))}
                />
              </Field>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" disabled={total === 0} onClick={() => setTendered(String(total))}>
                  Exact
                </Button>
                {[5000, 10000, 20000].map((n) => (
                  <Button key={n} size="sm" variant="outline" onClick={() => setTendered(String((Number(tendered.replace(/,/g, "")) || 0) + n))}>
                    +{le(n)}
                  </Button>
                ))}
              </div>
              {tenderedNum > 0 && (
                <div className="flex justify-between rounded-lg bg-sunken px-3 py-2 text-sm">
                  <span className="text-muted-foreground">{change >= 0 ? "Change" : "Still owed"}</span>
                  <span className={cn("font-semibold tabular-nums", change < 0 && "text-danger")}>{le(Math.abs(change))}</span>
                </div>
              )}
            </div>
          )}

          {method === "credit" && (
            <div className="flex flex-col gap-2">
              <Field label="Customer">
                <select aria-label="Customer for tab" className={inputClass} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">Choose a customer</option>
                  {creditCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {le(Math.max(0, c.creditLimit - c.balance))} available
                    </option>
                  ))}
                </select>
              </Field>
              {customer && (
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-sunken px-3 py-2 text-[12px]">
                  <span>
                    <span className="block text-muted-foreground">Owes</span>
                    <span className="font-semibold tabular-nums">{le(customer.balance)}</span>
                  </span>
                  <span>
                    <span className="block text-muted-foreground">Limit</span>
                    <span className="font-semibold tabular-nums">{le(customer.creditLimit)}</span>
                  </span>
                  <span>
                    <span className="block text-muted-foreground">Available</span>
                    <span className={cn("font-semibold tabular-nums", overCredit && "text-danger")}>{le(available)}</span>
                  </span>
                </div>
              )}
              {overCredit && <p className="text-xs font-semibold text-danger">This sale is over {customer?.name}'s available credit.</p>}
              {customers.isSuccess && creditCustomers.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No customer has a credit limit yet.{" "}
                  <Link href="/customers" className="font-semibold text-foreground underline underline-offset-4">
                    Open customers
                  </Link>
                </p>
              )}
            </div>
          )}

          <ErrorText error={createSale.error} />
          <Button size="lg" className="w-full" disabled={!canPay || createSale.isPending} onClick={pay}>
            {createSale.isPending ? (
              <>
                <Spinner /> Saving sale
              </>
            ) : method === "credit" ? (
              `Put on tab · ${le(total)}`
            ) : (
              `Complete sale · ${le(total)}`
            )}
          </Button>
          {lines.length > 0 && (
            <button
              type="button"
              className="self-center text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              onClick={clearSale}
            >
              Clear cart
            </button>
          )}
        </Card>
      </div>
    </>
  );
}

function DiscountInput({ label, value, onChange, amount }: { label: string; value: Discount; onChange: (d: Discount) => void; amount: number }) {
  return (
    <div className="mt-2 flex items-center gap-2">
      <Segmented
        label={`${label} type`}
        value={value.type}
        onChange={(type) => onChange({ type, value: type === "percent" ? Math.min(100, value.value) : value.value })}
        options={[
          { value: "percent", label: "%" },
          { value: "fixed", label: getCurrencyLabel() },
        ]}
      />
      <input
        aria-label={label}
        inputMode="numeric"
        className={cn(inputClass, "h-9 w-24 text-right tabular-nums")}
        placeholder="0"
        value={value.value ? String(value.value) : ""}
        onChange={(e) => {
          const n = Number(e.target.value.replace(/[^\d]/g, "")) || 0;
          onChange({ ...value, value: value.type === "percent" ? Math.min(100, n) : n });
        }}
      />
      <span className="ml-auto text-[12px] tabular-nums text-success">{amount > 0 ? `-${le(amount)}` : ""}</span>
    </div>
  );
}
