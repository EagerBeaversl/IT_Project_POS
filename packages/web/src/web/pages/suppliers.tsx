import * as React from "react";
import { Link } from "wouter";
import { Plus, X, Pencil, Trash2, Truck } from "lucide-react";
import { useSuppliers, useSupplier, useSaveSupplier, useDeactivateSupplier, useReactivateSupplier, usePriceHistory } from "../queries/suppliers";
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
  Badge,
  Spinner,
  useDelayed,
  theadRow,
  rowProps,
} from "../components/ui/kit";
import { le, dateTime } from "../lib/money";

type SupplierForm = { name: string; contactName: string; phone: string; address: string; note: string };
const blank: SupplierForm = { name: "", contactName: "", phone: "", address: "", note: "" };
const statusTone = { ordered: "low", received: "ok", cancelled: "neutral" } as const;
const statusLabel = { ordered: "Open", received: "Received", cancelled: "Cancelled" } as const;

export default function SuppliersPage() {
  const [archived, setArchived] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const suppliers = useSuppliers(archived);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<{ id: string | null; form: SupplierForm } | null>(null);
  const showSkeleton = useDelayed(suppliers.isLoading);
  const rows = (suppliers.data ?? []).filter((s) => [s.name, s.contactName, s.phone].some((value) => value?.toLowerCase().includes(search.trim().toLowerCase())));

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Who you buy from, and what has come in from each."
        action={
          <Button onClick={() => { setArchived(false); setEditing({ id: null, form: blank }); setSelected(null); }}>
            <Plus className="size-4" /> Add supplier
          </Button>
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-6">
        <Card className="min-w-0 p-0">
          <div className="flex flex-wrap gap-3 border-b border-border p-4">
            <input aria-label="Search suppliers" className={`${inputClass} max-w-xs`} placeholder="Supplier, contact or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Supplier status" className={`${inputClass} w-auto`} value={archived ? "archived" : "active"} onChange={(e) => { setArchived(e.target.value === "archived"); setSelected(null); setEditing(null); }}>
              <option value="active">Active</option><option value="archived">Archived</option>
            </select>
          </div>
          {suppliers.isError ? (
            <div className="p-5">
              <LoadError error={suppliers.error} what="Suppliers" onRetry={() => suppliers.refetch()} />
            </div>
          ) : showSkeleton || (suppliers.isLoading && !suppliers.data) ? (
            <TableSkeleton rows={4} cols={5} />
          ) : rows.length === 0 ? (
            <div className="px-5">
              <Empty text={search ? "No suppliers match this search." : archived ? "No archived suppliers." : "No active suppliers. Add the wholesalers you buy from."} />
            </div>
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-[13px]">
              <thead>
                <tr className={theadRow}>
                  <th className="px-5 py-2.5 font-medium">Supplier</th>
                  <th className="py-2.5 font-medium">Contact</th>
                  <th className="py-2.5 text-right font-medium">Orders</th>
                  <th className="py-2.5 text-right font-medium">Received value</th>
                  <th className="py-2.5 pr-5 text-right font-medium">Last delivery</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} {...rowProps(() => { setSelected(s.id); setEditing(null); }, selected === s.id, `Open ${s.name}`)}>
                    <td className="px-5 py-2.5 font-semibold">{s.name}</td>
                    <td className="py-2.5 text-muted-foreground">{[s.contactName, s.phone].filter(Boolean).join(" · ") || "-"}</td>
                    <td className="py-2.5 text-right tabular-nums">
                      {s.orders}
                      {s.openOrders > 0 && <span className="ml-2"><Badge tone="low">{s.openOrders} open</Badge></span>}
                    </td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">{le(s.receivedValue)}</td>
                    <td className="py-2.5 pr-5 text-right text-muted-foreground tabular-nums">{s.lastDelivery ? dateTime(s.lastDelivery) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>

        <div className="sticky top-8">
          {editing ? (
            <SupplierEditor
              key={editing.id ?? "new"}
              id={editing.id}
              initial={editing.form}
              onDone={(id) => { setEditing(null); if (id) setSelected(id); }}
            />
          ) : selected ? (
            <SupplierDetail
              key={selected}
              id={selected}
              onClose={() => setSelected(null)}
              onEdit={(form) => setEditing({ id: selected, form })}
            />
          ) : (
            <Card>
              <p className="text-sm text-muted-foreground">Choose a supplier to see their orders.</p>
            </Card>
          )}
        </div>
      </div>
      <div className="mt-6"><PriceHistory /></div>
    </>
  );
}

function PriceHistory() {
  const [productId, setProductId] = React.useState("");
  const products = useProducts();
  const history = usePriceHistory(productId);
  const productList = (products.data as { id: string; name: string }[] | undefined) ?? [];
  const rows = history.data ?? [];

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <CardTitle className="mb-0">Price history</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Unit cost paid per product on each order, oldest first. Cancelled orders are excluded.</p>
        </div>
        <select aria-label="Product for price history" className={`${inputClass} w-auto min-w-56`} value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">All products</option>
          {productList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      {history.isError ? (
        <div className="p-5"><LoadError error={history.error} what="Price history" onRetry={() => history.refetch()} /></div>
      ) : history.isLoading ? (
        <TableSkeleton rows={3} cols={6} />
      ) : rows.length === 0 ? (
        <div className="px-5 pb-5"><Empty text="No purchase orders for this product yet." /></div>
      ) : (
        <div className="overflow-x-auto"><table className="w-full text-[13px]">
          <thead>
            <tr className={theadRow}>
              <th className="px-5 py-2.5 font-medium">Ordered</th>
              <th className="py-2.5 font-medium">PO</th>
              <th className="py-2.5 font-medium">Supplier</th>
              <th className="py-2.5 font-medium">Product</th>
              <th className="py-2.5 text-right font-medium">Qty</th>
              <th className="py-2.5 pr-5 text-right font-medium">Unit cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.poId}-${r.productId}`} className="border-t border-border">
                <td className="px-5 py-2.5 text-muted-foreground tabular-nums">{dateTime(r.orderedAt)}</td>
                <td className="py-2.5 tabular-nums">{r.poNo}{r.status === "ordered" && <span className="ml-2"><Badge tone="low">open</Badge></span>}</td>
                <td className="py-2.5">{r.supplierName}</td>
                <td className="py-2.5">{r.productName}</td>
                <td className="py-2.5 text-right tabular-nums">{r.qty}</td>
                <td className="py-2.5 pr-5 text-right font-semibold tabular-nums">{le(r.unitCost)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </Card>
  );
}

function SupplierEditor({ id, initial, onDone }: { id: string | null; initial: SupplierForm; onDone: (id?: string) => void }) {
  const { create, update } = useSaveSupplier();
  const [f, setF] = React.useState(initial);
  const m = id ? update : create;
  const set = (k: keyof SupplierForm) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (f.name.trim().length < 2 || m.isPending) return;
    const body = { name: f.name.trim(), contactName: f.contactName.trim(), phone: f.phone.trim(), address: f.address.trim(), note: f.note.trim() };
    if (id) update.mutate({ id, ...body }, { onSuccess: () => onDone(id) });
    else create.mutate(body, { onSuccess: (row) => onDone(row.id) });
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <CardTitle className="mb-0">{id ? "Edit supplier" : "New supplier"}</CardTitle>
        <Button size="icon" variant="ghost" onClick={() => onDone(id ?? undefined)} aria-label="Close supplier form">
          <X className="size-4" />
        </Button>
      </div>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field label="Business name">
          <input aria-label="Business name" className={inputClass} required minLength={2} value={f.name} onChange={set("name")} placeholder="e.g. Kissy Wholesale" />
        </Field>
        <Field label="Contact person">
          <input aria-label="Contact person" className={inputClass} value={f.contactName} onChange={set("contactName")} />
        </Field>
        <Field label="Phone">
          <input aria-label="Supplier phone" className={inputClass} inputMode="tel" value={f.phone} onChange={set("phone")} />
        </Field>
        <Field label="Address">
          <input aria-label="Supplier address" className={inputClass} value={f.address} onChange={set("address")} />
        </Field>
        <Field label="Note">
          <input aria-label="Supplier note" className={inputClass} value={f.note} onChange={set("note")} placeholder="e.g. Delivers Tuesdays" />
        </Field>
        <ErrorText error={m.error} />
        <Button type="submit" size="lg" disabled={f.name.trim().length < 2 || m.isPending}>
          {m.isPending && <Spinner />} Save supplier
        </Button>
      </form>
    </Card>
  );
}

function SupplierDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (f: SupplierForm) => void }) {
  const s = useSupplier(id);
  const deactivate = useDeactivateSupplier();
  const reactivate = useReactivateSupplier();
  if (s.isError) return <LoadError error={s.error} what="This supplier" onRetry={() => s.refetch()} />;
  if (!s.data)
    return (
      <Card>
        <TableSkeleton rows={4} cols={2} />
      </Card>
    );
  const d = s.data;
  return (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold tracking-tight">{d.name}</p>
          <p className="text-xs text-muted-foreground">{[d.contactName, d.phone].filter(Boolean).join(" · ") || "No contact details"}</p>
          {d.address && <p className="text-xs text-muted-foreground">{d.address}</p>}
          {d.note && <p className="mt-1 text-xs">{d.note}</p>}
        </div>
        <div className="flex gap-1">
          <Button
            size="icon"
            variant="ghost"
            aria-label="Edit supplier"
            onClick={() => onEdit({ name: d.name, contactName: d.contactName ?? "", phone: d.phone ?? "", address: d.address ?? "", note: d.note ?? "" })}
          >
            <Pencil className="size-4" />
          </Button>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close supplier">
            <X className="size-4" />
          </Button>
        </div>
      </div>
      {d.active && <Link href={`/purchases?supplier=${encodeURIComponent(d.id)}`} className="fp-pressable inline-flex h-9 items-center justify-center gap-2 rounded-lg border-2 border-foreground text-sm font-bold hover:bg-foreground hover:text-background">
        <Truck className="size-4" /> New purchase order
      </Link>}
      <div>
        <p className="mb-2 text-sm font-bold">Order history</p>
        {d.orders.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No orders placed with this supplier yet.</p>
        ) : (
          <ul className="flex max-h-[360px] flex-col divide-y divide-border overflow-y-auto text-[13px]">
            {d.orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-semibold">{o.poNo}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {dateTime(o.receivedAt ?? o.createdAt)} · {o.itemCount} units
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-semibold tabular-nums">{le(o.total)}</span>
                  <Badge tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <ErrorText error={deactivate.error ?? reactivate.error} />
        {!d.active ? <Button className="self-start" disabled={reactivate.isPending} onClick={() => reactivate.mutate({ id: d.id }, { onSuccess: onClose })}>Restore supplier</Button> :
        <Button
          variant="danger"
          className="self-start"
          disabled={deactivate.isPending}
          onClick={() => {
            if (window.confirm(`Archive ${d.name}? Past orders are kept.`)) deactivate.mutate({ id: d.id }, { onSuccess: onClose });
          }}
        >
          <Trash2 className="size-4" /> Archive supplier
        </Button>}
      </div>
    </Card>
  );
}
