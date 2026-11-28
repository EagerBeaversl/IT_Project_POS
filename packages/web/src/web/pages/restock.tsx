import * as React from "react";
import { Link } from "wouter";
import { Download, PackagePlus } from "lucide-react";
import { Badge, Button, Card, CardTitle, Empty, Field, inputClass, LoadError, PageHeader, Stat, TableSkeleton, theadRow, tbodyRow } from "../components/ui/kit";
import { useProducts } from "../queries/products";
import { useOnOrder } from "../queries/purchases";
import { downloadCsv } from "../lib/csv";
import { getCurrencyLabel, le, todayKey } from "../lib/money";
import { suggestedQty } from "../lib/restock";
import { OrderBuilder, type OrderLine } from "./purchases";

export default function RestockPage() {
  const products = useProducts();
  const pending = useOnOrder();
  const [category, setCategory] = React.useState("");
  const [filter, setFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [draft, setDraft] = React.useState<OrderLine[] | null>(null);
  const [saved, setSaved] = React.useState(false);
  const ready = !!products.data && !!pending.data && !products.isError && !pending.isError;
  const categories = [...new Set(products.data?.map((p) => p.category))].sort();
  const rows = (ready ? products.data ?? [] : [])
    .filter((p) => p.stock <= p.reorderLevel && (!category || p.category === category))
    .map((p) => {
      const onOrder = pending.data?.[p.id] ?? 0;
      const qty = suggestedQty(p, onOrder);
      return { ...p, onOrder, qty, estimate: qty * p.costPrice };
    })
    .filter((p) => filter === "all" || (filter === "out" && p.stock <= 0) || (filter === "buy" && p.qty > 0))
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
  const picked = rows.filter((p) => selected.includes(p.id) && p.qty > 0);
  const buyable = rows.filter((p) => p.qty > 0);
  const allSelected = buyable.length > 0 && picked.length === buyable.length;

  return <>
    <PageHeader title="Restock Center" subtitle="See what’s low, what’s already on order, and what still needs buying."
      action={<Button disabled={!rows.length} variant="outline" onClick={() => downloadCsv(`freetownpos-restock-${todayKey()}.csv`, [
        ["Product", "SKU", "Category", "On hand", "Reorder level", "On order", "Suggested quantity", `Estimated cost (${getCurrencyLabel()})`],
        ...rows.map((p) => [p.name, p.sku, p.category, p.stock, p.reorderLevel, p.onOrder, p.qty, p.estimate]),
      ])}><Download className="size-4" /> Export restock CSV</Button>} />
    <div className="mb-6 grid grid-cols-3 gap-4">
      <Stat label="Out of stock in view" value={String(rows.filter((p) => p.stock <= 0).length)} />
      <Stat label="Products to order in view" value={String(buyable.length)} />
      <Stat label="Estimated cost in view" value={le(rows.reduce((n, p) => n + p.estimate, 0))} accent />
    </div>
    {saved && <output className="mb-4 block text-sm text-success">Purchase order created. <Link href="/purchases" className="underline">View purchase orders</Link></output>}
    <div className={draft ? "grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_385px]" : ""}>
      <Card className="min-w-0 p-0">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <Field label="Stock status"><select aria-label="Restock status" className={inputClass} value={filter} onChange={(e) => { setFilter(e.target.value); setSelected([]); }}>
            <option value="all">Low and out of stock</option><option value="out">Out of stock only</option><option value="buy">Still needs ordering</option>
          </select></Field>
          <Field label="Category"><select aria-label="Restock category" className={inputClass} value={category} onChange={(e) => { setCategory(e.target.value); setSelected([]); }}>
            <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
          </select></Field>
          <Button className="h-11" disabled={!picked.length || !!draft} onClick={() => { setSaved(false); setDraft(picked.map((p) => ({ productId: p.id, qty: String(p.qty), unitCost: String(p.costPrice) }))); }}>
            <PackagePlus className="size-4" /> Draft order{picked.length ? ` (${picked.length})` : ""}
          </Button>
        </div>
        <p className="px-4 py-3 text-xs text-muted-foreground">Suggested quantity brings stock up to twice the reorder level (at least one unit), minus what’s on hand and in open orders. Review quantities before placing an order.</p>
        {products.isError || pending.isError ? <div className="p-4"><LoadError what="Restock data" error={products.error ?? pending.error} onRetry={() => { void products.refetch(); void pending.refetch(); }} /></div> : !ready ? <TableSkeleton cols={7} rows={5} /> : !rows.length ? <div className="px-4"><Empty text="No products match this view." /></div> :
          <div className="overflow-x-auto"><table className="w-full text-[13px]">
            <thead><tr className={theadRow}>
              <th className="p-3"><input type="checkbox" aria-label="Select all products needing an order" disabled={!buyable.length || !!draft} checked={allSelected} onChange={() => setSelected(allSelected ? [] : buyable.map((p) => p.id))} /></th>
              <th className="p-3">Product</th>{["On hand", "Reorder at", "On order", "Suggested", "Est. cost"].map((label) => <th key={label} className="whitespace-nowrap p-3 text-right">{label}</th>)}
            </tr></thead>
            <tbody>{rows.map((p) => <tr key={p.id} className={tbodyRow}>
              <td className="p-3"><input type="checkbox" aria-label={`Select ${p.name}`} disabled={!p.qty || !!draft} checked={selected.includes(p.id) && !!p.qty} onChange={() => setSelected((ids) => ids.includes(p.id) ? ids.filter((id) => id !== p.id) : [...ids, p.id])} /></td>
              <td className="p-3"><strong>{p.name}</strong><div className="text-xs text-muted-foreground">{p.sku} · {p.category}</div></td>
              <td className="p-3 text-right"><Badge tone={p.stock <= 0 ? "out" : "low"}>{p.stock}</Badge></td>
              <td className="p-3 text-right tabular-nums">{p.reorderLevel}</td><td className="p-3 text-right tabular-nums">{p.onOrder}</td>
              <td className="p-3 text-right tabular-nums">{p.qty || <span className="text-muted-foreground">Covered</span>}</td>
              <td className="whitespace-nowrap p-3 text-right font-semibold tabular-nums">{le(p.estimate)}</td>
            </tr>)}</tbody>
          </table></div>}
      </Card>
      {draft && <div><CardTitle className="sr-only">Review restock order</CardTitle><OrderBuilder initialLines={draft} onDone={(id) => { setDraft(null); if (id) { setSelected([]); setSaved(true); } }} /></div>}
    </div>
  </>;
}
