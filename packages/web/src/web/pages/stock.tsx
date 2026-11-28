import * as React from "react";
import { PackageCheck, SlidersHorizontal, Download } from "lucide-react";
import { useProducts } from "../queries/products";
import { useMovements, useStockChange } from "../queries/stock";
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
  TableSkeleton,
  Spinner,
  useDelayed,
  Segmented,
} from "../components/ui/kit";
import { dateTime, todayKey } from "../lib/money";
import { downloadCsv } from "../lib/csv";
import { cn } from "@/lib/utils";

type Product = { id: string; sku: string; name: string; category: string; stock: number; reorderLevel: number };
const typeLabel: Record<string, string> = { receive: "Received", sale: "Sold", adjust: "Adjusted" };

function exportReorderList(products: Product[]) {
  downloadCsv(`freetownpos-reorder-${todayKey()}.csv`, [["Product", "SKU", "Category", "On hand", "Reorder level", "Units to reach reorder level + 1"],
    ...products.map((p) => [p.name, p.sku, p.category, p.stock, p.reorderLevel, p.reorderLevel + 1 - p.stock])]);
}

export default function StockPage() {
  const products = useProducts();
  const list = (products.data as Product[] | undefined) ?? [];
  const { receive, adjust } = useStockChange();
  const [mode, setMode] = React.useState<"receive" | "adjust">("receive");
  const [productId, setProductId] = React.useState("");
  const [qty, setQty] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [filter, setFilter] = React.useState("");
  const [saved, setSaved] = React.useState<string | null>(null);
  const movements = useMovements(filter || undefined);
  const showMovementSkeleton = useDelayed(movements.isLoading);

  const low = list.filter((p) => p.stock <= p.reorderLevel).sort((a, b) => a.stock - b.stock);
  const selected = list.find((p) => p.id === productId);
  const busy = receive.isPending || adjust.isPending;
  const error = receive.error ?? adjust.error;
  const qtyNum = Number(qty) || 0;
  const valid = !!productId && (mode === "receive" ? qtyNum > 0 : qtyNum !== 0 && reason.trim().length >= 3);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setSaved(null);
    const name = selected?.name ?? "Product";
    const done = () => {
      setSaved(`${mode === "receive" ? "Delivery recorded" : "Correction recorded"} for ${name}.`);
      setQty("");
      setReason("");
    };
    if (mode === "receive") receive.mutate({ productId, qty: qtyNum, reason: reason.trim() || undefined }, { onSuccess: done });
    else adjust.mutate({ productId, qty: qtyNum, reason: reason.trim() }, { onSuccess: done });
  }

  return (
    <>
      <PageHeader title="Stock" subtitle="Stock on hand is the running total of every movement. Nothing is typed over." />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <CardTitle className="mb-0">Movement history</CardTitle>
              <select
                aria-label="Filter movements by product"
                className={cn(inputClass, "h-9 w-56")}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All products</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            {movements.isError ? (
              <div className="p-5">
                <LoadError error={movements.error} what="Movements" onRetry={() => movements.refetch()} />
              </div>
            ) : showMovementSkeleton || (movements.isLoading && !movements.data) ? (
              <TableSkeleton rows={6} cols={5} />
            ) : (movements.data ?? []).length === 0 ? (
              <div className="px-5">
                <Empty text={filter ? "No movements for this product yet." : "No stock has moved yet. Record a delivery to start the book."} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="bg-sunken text-left text-[12px] font-medium text-muted-foreground">
                      <th className="px-5 py-2.5 font-medium">When</th>
                      <th className="py-2.5 font-medium">Product</th>
                      <th className="py-2.5 font-medium">Type</th>
                      <th className="py-2.5 text-right font-medium">Qty</th>
                      <th className="py-2.5 pl-6 font-medium">Reason</th>
                      <th className="py-2.5 pr-5 font-medium">By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.data?.map((m) => (
                      <tr key={m.id} className="border-t border-border hover:bg-sunken/60">
                        <td className="whitespace-nowrap px-5 py-2.5 text-muted-foreground tabular-nums">{dateTime(m.createdAt)}</td>
                        <td className="py-2.5 font-medium">{m.productName}</td>
                        <td className="py-2.5">{typeLabel[m.type]}</td>
                        <td className={cn("py-2.5 text-right font-medium tabular-nums", m.qty < 0 ? "text-danger" : "text-success")}>
                          {m.qty > 0 ? `+${m.qty}` : m.qty}
                        </td>
                        <td className="py-2.5 pl-6 text-muted-foreground">{m.reason}</td>
                        <td className="py-2.5 pr-5 text-muted-foreground">{m.userName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="mb-0">Low and out of stock {low.length > 0 && `(${low.length})`}</CardTitle>
              <Button variant="outline" size="sm" disabled={low.length === 0 || products.isError} onClick={() => exportReorderList(low)}>
                <Download className="size-3.5" /> Export reorder CSV
              </Button>
            </div>
            {products.isError ? (
              <LoadError error={products.error} what="Stock levels" onRetry={() => products.refetch()} />
            ) : products.isLoading && !products.data ? (
              <TableSkeleton rows={2} cols={2} />
            ) : low.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <PackageCheck className="size-4 text-success" /> Everything is above its reorder level.
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3">
                {low.map((p) => (
                  <li key={p.id} className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">Reorder at {p.reorderLevel}</p>
                    </div>
                    <Badge tone={stockTone(p.stock, p.reorderLevel)}>{p.stock <= 0 ? "Out" : `${p.stock} left`}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="sticky top-8">
          <CardTitle>Record stock</CardTitle>
          <Segmented<"receive" | "adjust">
            label="Stock action"
            className="mb-5 w-full"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setSaved(null);
              receive.reset();
              adjust.reset();
            }}
            options={[
              { value: "receive", label: "Delivery in" },
              { value: "adjust", label: "Correction" },
            ]}
          />
          <form className="flex flex-col gap-4" onSubmit={submit}>
            <Field label="Product">
              <select className={inputClass} required value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">Choose a product</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.stock} in stock)
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={mode === "receive" ? "Quantity received" : "Change (use − to remove)"}
              hint={
                selected && valid
                  ? `Stock will be ${selected.stock + qtyNum}`
                  : mode === "adjust"
                    ? "Enter a negative number to take stock out, such as -2."
                    : undefined
              }
            >
              {mode === "receive" ? (
                <input aria-label="Quantity received" className={inputClass} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
              ) : (
                <input
                  aria-label="Quantity change"
                  className={inputClass}
                  inputMode="numeric"
                  placeholder="e.g. -2"
                  value={qty}
                  onChange={(e) => setQty(e.target.value.replace(/[^\d-]/g, ""))}
                />
              )}
            </Field>
            <Field label={mode === "receive" ? "Supplier or note (optional)" : "Reason (required)"}>
              <input
                aria-label="Reason or supplier"
                className={inputClass}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={mode === "adjust" ? "Spoiled, stolen, counted wrong" : "Supplier name"}
              />
            </Field>
            <ErrorText error={error} />
            {saved && !error && (
              <output className="block rounded-lg bg-success-soft px-3 py-2.5 text-[13px] text-success">
                {saved}
              </output>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={!valid || busy}>
              {busy ? (
                <>
                  <Spinner /> Saving
                </>
              ) : mode === "receive" ? (
                "Record delivery"
              ) : (
                <>
                  <SlidersHorizontal className="size-4" /> Record correction
                </>
              )}
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
