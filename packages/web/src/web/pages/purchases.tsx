import * as React from "react";
import { Link, useSearch } from "wouter";
import { Plus, X, Trash2, PackageCheck, Ban } from "lucide-react";
import { usePurchases, usePurchase, usePurchaseActions, useOnOrder } from "../queries/purchases";
import { useSuppliers } from "../queries/suppliers";
import { useProducts } from "../queries/products";
import {
  PageHeader,
  Card,
  CardTitle,
  Button,
  Field,
  inputClass,
  ErrorText,
  LoadError,
  Empty,
  TableSkeleton,
  Segmented,
  Badge,
  Spinner,
  useDelayed,
  theadRow,
  rowProps,
} from "../components/ui/kit";
import { le, dateTime, parseAmount, getCurrencyLabel } from "../lib/money";
import { suggestedQty } from "../lib/restock";
import { cn } from "@/lib/utils";

type Status = "all" | "ordered" | "received" | "cancelled";
const statusTone = { ordered: "low", received: "ok", cancelled: "neutral" } as const;
const statusLabel = { ordered: "Open", received: "Received", cancelled: "Cancelled" } as const;

export default function PurchasesPage() {
  const [status, setStatus] = React.useState<Status>("ordered");
  const list = usePurchases(status === "all" ? undefined : status);
  const [selected, setSelected] = React.useState<string | null>(null);
  const search = useSearch();
  const params = new URLSearchParams(search);
  const presetSupplier = params.get("supplier") ?? "";
  const [building, setBuilding] = React.useState(Boolean(presetSupplier));
  const showSkeleton = useDelayed(list.isLoading);
  const rows = list.data ?? [];

  return (
    <>
      <PageHeader
        title="Purchase orders"
        subtitle="Order from a supplier, then receive what actually arrived. Stock only moves on receipt."
        action={
          <Button onClick={() => { setBuilding(true); setSelected(null); }}>
            <Plus className="size-4" /> New order
          </Button>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)_420px] items-start gap-6">
        <Card className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <Segmented<Status>
              label="Order status filter"
              value={status}
              onChange={setStatus}
              options={[
                { value: "ordered", label: "Open" },
                { value: "received", label: "Received" },
                { value: "cancelled", label: "Cancelled" },
                { value: "all", label: "All" },
              ]}
            />
            <span className="text-[13px] text-muted-foreground">{rows.length} order{rows.length === 1 ? "" : "s"}</span>
          </div>
          {list.isError ? (
            <div className="p-5">
              <LoadError error={list.error} what="Purchase orders" onRetry={() => list.refetch()} />
            </div>
          ) : showSkeleton || (list.isLoading && !list.data) ? (
            <TableSkeleton rows={4} cols={5} />
          ) : rows.length === 0 ? (
            <div className="px-5">
              <Empty
                text={status === "ordered" ? "No open orders. Everything ordered has been received or cancelled." : "No orders here yet."}
                action={<Button size="sm" variant="outline" onClick={() => setBuilding(true)}>New order</Button>}
              />
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead>
                <tr className={theadRow}>
                  <th className="px-5 py-2.5 font-medium">Order</th>
                  <th className="py-2.5 font-medium">Supplier</th>
                  <th className="py-2.5 font-medium">Placed</th>
                  <th className="py-2.5 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Units</th>
                  <th className="py-2.5 pr-5 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} {...rowProps(() => { setSelected(o.id); setBuilding(false); }, selected === o.id, `Open ${o.poNo}`)}>
                    <td className="px-5 py-2.5 font-semibold">{o.poNo}</td>
                    <td className="py-2.5">{o.supplierName}</td>
                    <td className="whitespace-nowrap py-2.5 text-muted-foreground tabular-nums">{dateTime(o.createdAt)}</td>
                    <td className="py-2.5"><Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge></td>
                    <td className="py-2.5 text-right tabular-nums">{o.itemCount}</td>
                    <td className="py-2.5 pr-5 text-right font-semibold tabular-nums">{le(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <div className="sticky top-8">
          {building ? (
            <OrderBuilder presetSupplier={presetSupplier} onDone={(id) => { setBuilding(false); if (id) { setStatus("ordered"); setSelected(id); } }} />
          ) : selected ? (
            <OrderDetail key={selected} id={selected} onClose={() => setSelected(null)} />
          ) : (
            <Card>
              <p className="text-sm text-muted-foreground">Choose an order to receive it, or start a new one.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export type OrderLine = { productId: string; qty: string; unitCost: string };

export function OrderBuilder({ onDone, presetSupplier = "", initialLines = [] }: {
  onDone: (id?: string) => void; presetSupplier?: string; initialLines?: OrderLine[];
}) {
  const suppliers = useSuppliers();
  const products = useProducts();
  const onOrder = useOnOrder();
  const { create } = usePurchaseActions();
  const [supplierId, setSupplierId] = React.useState(presetSupplier);
  const [note, setNote] = React.useState("");
  const [lines, setLines] = React.useState<OrderLine[]>(initialLines);
  const [pick, setPick] = React.useState("");

  const productList = products.data ?? [];
  const byId = new Map(productList.map((p) => [p.id, p]));
  const parsed = lines.map((l) => ({ ...l, q: Number(l.qty) || 0, c: parseAmount(l.unitCost) }));
  const total = parsed.reduce((s, l) => s + l.q * l.c, 0);
  const valid = !!suppliers.data?.some((s) => s.id === supplierId) && parsed.length > 0 && parsed.every((l) => byId.has(l.productId) && Number.isSafeInteger(l.q) && l.q > 0);

  function addLine(productId: string) {
    const p = byId.get(productId);
    if (!p || lines.some((l) => l.productId === productId)) return;
    const suggested = Math.max(1, suggestedQty(p, onOrder.data?.[p.id] ?? 0));
    setLines([...lines, { productId, qty: String(suggested), unitCost: String(p.costPrice) }]);
    setPick("");
  }
  const update = (i: number, patch: Partial<OrderLine>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  function addLowStock() {
    if (!onOrder.data) return;
    const pending = onOrder.data;
    const low = productList.filter((p) => p.stock <= p.reorderLevel && !lines.some((l) => l.productId === p.id));
    setLines([...lines, ...low.flatMap((p) => {
      const qty = suggestedQty(p, pending[p.id] ?? 0);
      return qty > 0 ? [{ productId: p.id, qty: String(qty), unitCost: String(p.costPrice) }] : [];
    })]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || create.isPending) return;
    create.mutate(
      { supplierId, note: note.trim() || undefined, items: parsed.map((l) => ({ productId: l.productId, qty: l.q, unitCost: l.c })) },
      { onSuccess: (res) => onDone(res.id) },
    );
  }

  const noSuppliers = suppliers.data && suppliers.data.length === 0;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <CardTitle className="mb-0">New purchase order</CardTitle>
        <Button size="icon" variant="ghost" onClick={() => onDone()} aria-label="Close order form">
          <X className="size-4" />
        </Button>
      </div>
      {noSuppliers ? (
        <Empty text="Add a supplier before placing an order." action={<Link href="/suppliers" className="text-sm font-bold underline underline-offset-4">Go to Suppliers</Link>} />
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <Field label="Supplier">
            <select aria-label="Supplier" className={inputClass} required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Choose a supplier</option>
              {suppliers.data?.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>
          <div className="flex gap-2">
            <select aria-label="Add a product to the order" className={cn(inputClass, "flex-1")} value={pick} onChange={(e) => addLine(e.target.value)}>
              <option value="">Add a product</option>
              {productList
                .filter((p) => !lines.some((l) => l.productId === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.stock} in stock)
                  </option>
                ))}
            </select>
            <Button variant="outline" className="h-11" onClick={addLowStock} disabled={!onOrder.data || onOrder.isError} title="Add low stock, accounting for open orders">
              Low stock
            </Button>
          </div>
          {lines.length > 0 && (
            <div className="rounded-lg border border-border">
              <div className="grid grid-cols-[minmax(0,1fr)_64px_96px_28px] gap-2 border-b border-border bg-sunken px-3 py-2 text-[11px] font-medium text-muted-foreground">
                <span>Product</span>
                <span className="text-right">Qty</span>
                <span className="text-right">Unit cost</span>
                <span />
              </div>
              <ul className="divide-y divide-border">
                {parsed.map((l, i) => {
                  const p = byId.get(l.productId);
                  return (
                    <li key={l.productId} className="grid grid-cols-[minmax(0,1fr)_64px_96px_28px] items-center gap-2 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{p?.name ?? "Product"}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">{le(l.q * l.c)}</p>
                      </div>
                      <input
                        aria-label={`Quantity of ${p?.name ?? "product"}`}
                        className={cn(inputClass, "h-9 px-2 text-right tabular-nums")}
                        inputMode="numeric"
                        value={l.qty}
                        onChange={(e) => update(i, { qty: e.target.value.replace(/\D/g, "") })}
                      />
                      <input
                        aria-label={`Unit cost of ${p?.name ?? "product"}`}
                        className={cn(inputClass, "h-9 px-2 text-right tabular-nums")}
                        inputMode="numeric"
                        value={l.unitCost}
                        onChange={(e) => update(i, { unitCost: e.target.value.replace(/[^\d,]/g, "") })}
                      />
                      <button
                        type="button"
                        aria-label={`Remove ${p?.name ?? "product"}`}
                        className="fp-pressable grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-danger"
                        onClick={() => setLines(lines.filter((_, j) => j !== i))}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <Field label="Note (optional)">
            <input aria-label="Order note" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Deliver before Friday" />
          </Field>
          <div className="flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Order value ({getCurrencyLabel()})</span>
            <span className="text-2xl font-extrabold tabular-nums">{le(total)}</span>
          </div>
          <ErrorText error={create.error} />
          <Button type="submit" size="lg" disabled={!valid || create.isPending}>
            {create.isPending && <Spinner />} Place order
          </Button>
        </form>
      )}
    </Card>
  );
}

function OrderDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const po = usePurchase(id);
  const { receive, cancel } = usePurchaseActions();
  const [got, setGot] = React.useState<Record<string, string>>({});
  const [updateCosts, setUpdateCosts] = React.useState(true);
  const [done, setDone] = React.useState<string | null>(null);

  if (po.isError) return <LoadError error={po.error} what="This order" onRetry={() => po.refetch()} />;
  if (!po.data)
    return (
      <Card>
        <TableSkeleton rows={4} cols={3} />
      </Card>
    );
  const d = po.data;
  const open = d.status === "ordered";
  const qtyOf = (itemId: string, ordered: number) => (got[itemId] === undefined ? ordered : Number(got[itemId]) || 0);
  const receivedTotal = d.items.reduce((s, i) => s + qtyOf(i.id, i.qty) * i.unitCost, 0);
  const over = d.items.some((i) => qtyOf(i.id, i.qty) > i.qty);
  const nothing = d.items.every((i) => qtyOf(i.id, i.qty) === 0);

  function submitReceive(e: React.FormEvent) {
    e.preventDefault();
    if (over || nothing || receive.isPending) return;
    receive.mutate(
      { id: d.id, updateCosts, lines: d.items.map((i) => ({ itemId: i.id, receivedQty: qtyOf(i.id, i.qty) })) },
      { onSuccess: (res) => setDone(`Received into stock. Value ${le(res.total)}.`) },
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-lg font-extrabold tracking-tight">{d.poNo}</p>
            <Badge tone={statusTone[d.status]}>{statusLabel[d.status]}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {d.supplierName} · placed {dateTime(d.createdAt)} by {d.userName}
          </p>
          {d.receivedAt && <p className="text-xs text-muted-foreground">Received {dateTime(d.receivedAt)}</p>}
          {d.note && <p className="mt-1 text-xs">{d.note}</p>}
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close order">
          <X className="size-4" />
        </Button>
      </div>

      {done && <output className="block rounded-lg bg-success-soft px-3 py-2 text-[13px] text-success">{done}</output>}

      <form className="flex flex-col gap-4" onSubmit={submitReceive}>
        <div className="rounded-lg border border-border">
          <div className="grid grid-cols-[minmax(0,1fr)_56px_80px] gap-2 border-b border-border bg-sunken px-3 py-2 text-[11px] font-medium text-muted-foreground">
            <span>Product</span>
            <span className="text-right">Ordered</span>
            <span className="text-right">{open ? "Arrived" : "Received"}</span>
          </div>
          <ul className="divide-y divide-border">
            {d.items.map((i) => {
              const q = qtyOf(i.id, i.qty);
              return (
                <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_56px_80px] items-center gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{i.productName}</p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">@ {le(i.unitCost)}</p>
                  </div>
                  <span className="text-right text-[13px] tabular-nums text-muted-foreground">{i.qty}</span>
                  {open ? (
                    <input
                      aria-label={`Quantity of ${i.productName} that arrived`}
                      className={cn(inputClass, "h-9 px-2 text-right tabular-nums", q > i.qty && "border-danger", q < i.qty && "border-warning")}
                      inputMode="numeric"
                      value={got[i.id] ?? String(i.qty)}
                      onChange={(e) => setGot({ ...got, [i.id]: e.target.value.replace(/\D/g, "") })}
                    />
                  ) : (
                    <span className={cn("text-right text-[13px] font-semibold tabular-nums", i.receivedQty < i.qty && d.status === "received" && "text-warning")}>
                      {d.status === "received" ? i.receivedQty : "-"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">{open ? "Value arriving" : "Order value"}</span>
          <span className="text-2xl font-extrabold tabular-nums">{le(open ? receivedTotal : d.total)}</span>
        </div>
        {open && (
          <>
            <label className="flex items-start gap-2.5 text-[13px]">
              <input type="checkbox" aria-label="Update cost prices" className="mt-0.5 size-4 accent-[var(--accent)]" checked={updateCosts} onChange={(e) => setUpdateCosts(e.target.checked)} />
              <span>
                Update each product's cost price to this order's unit cost
                <span className="block text-xs text-muted-foreground">Keeps profit figures accurate when prices change.</span>
              </span>
            </label>
            {over && <p className="text-xs text-danger">A line has more arriving than was ordered.</p>}
            {nothing && <p className="text-xs text-muted-foreground">Nothing arriving. Cancel the order instead.</p>}
            <ErrorText error={receive.error ?? cancel.error} />
            <Button type="submit" size="lg" disabled={over || nothing || receive.isPending}>
              {receive.isPending ? <Spinner /> : <PackageCheck className="size-4" />} Receive into stock
            </Button>
            <Button
              variant="danger"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm(`Cancel ${d.poNo}? Nothing will be added to stock.`)) cancel.mutate({ id: d.id });
              }}
            >
              <Ban className="size-4" /> Cancel order
            </Button>
          </>
        )}
      </form>
    </Card>
  );
}
