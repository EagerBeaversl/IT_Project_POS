import * as React from "react";
import { Download, Search, X } from "lucide-react";
import { useSalesList, useSalesCashiers, useSale, type SalesFilter } from "../queries/sales";
import { downloadCsv } from "../lib/csv";
import { ReceiptView, PrintButton, type ReceiptSale } from "../components/receipt";
import {
  PageHeader,
  Card,
  Button,
  Field,
  inputClass,
  LoadError,
  Empty,
  TableSkeleton,
  Segmented,
  Badge,
  Skeleton,
  useDelayed,
  theadRow,
  rowProps,
} from "../components/ui/kit";
import { le, dateTime, methodLabel, todayKey, daysAgoKey } from "../lib/money";
import { cn } from "@/lib/utils";

type Method = "all" | "cash" | "mobile_money" | "credit";

export default function ReceiptsPage() {
  const [q, setQ] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [method, setMethod] = React.useState<Method>("all");
  const [cashierId, setCashierId] = React.useState("all");
  const [from, setFrom] = React.useState(daysAgoKey(6));
  const [to, setTo] = React.useState(todayKey());
  const [selected, setSelected] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const filter: SalesFilter = {
    q: debounced || undefined,
    method: method === "all" ? undefined : method,
    cashierId: cashierId === "all" ? undefined : cashierId,
    from: from || undefined,
    to: to || undefined,
  };
  const list = useSalesList(filter);
  const sale = useSale(selected);
  const showSkeleton = useDelayed(list.isLoading);
  const cashiers = useSalesCashiers();
  const rows = list.data ?? [];
  const total = rows.reduce((s, r) => s + r.total, 0);
  const filtered = !!debounced || method !== "all" || cashierId !== "all" || from !== daysAgoKey(6) || to !== todayKey();
  const exportable = rows.length > 0 && rows.length < 300;

  function exportCsv() {
    const header = ["Receipt", "Date", "Cashier", "Customer", "Payment", "Items", "Subtotal", "Discount", "Total"];
    const body = rows.map((r) => [
      r.receiptNo,
      dateTime(r.createdAt),
      r.cashierName,
      r.customerName ?? "",
      methodLabel(r.paymentMethod),
      r.itemCount,
      r.subtotal,
      r.discount,
      r.total,
    ]);
    const totals = ["Total", "", "", "", "", "", "", "", total];
    downloadCsv(`freetownpos-sales-${from || "start"}-to-${to || "end"}.csv`, [header, ...body, totals]);
  }

  function reset() {
    setQ("");
    setMethod("all");
    setCashierId("all");
    setFrom(daysAgoKey(6));
    setTo(todayKey());
  }

  return (
    <>
      <PageHeader title="Receipts" subtitle="Find any past sale and print a copy of its receipt." />
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-wrap items-end gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                aria-label="Search receipts"
                className={cn(inputClass, "pl-9")}
                placeholder="Receipt number, customer or cashier"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Field label="From">
              <input type="date" aria-label="From date" className={cn(inputClass, "w-40")} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To">
              <input type="date" aria-label="To date" className={cn(inputClass, "w-40")} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <Field label="Cashier">
              <select aria-label="Cashier filter" className={cn(inputClass, "w-44")} value={cashierId} onChange={(e) => setCashierId(e.target.value)}>
                <option value="all">All cashiers</option>
                {(cashiers.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </Field>
            <Segmented<Method>
              label="Payment method filter"
              value={method}
              onChange={setMethod}
              className="h-11 items-center"
              options={[
                { value: "all", label: "All" },
                { value: "cash", label: "Cash" },
                { value: "mobile_money", label: "Mobile" },
                { value: "credit", label: "On tab" },
              ]}
            />
            {filtered && (
              <Button variant="ghost" onClick={reset} aria-label="Reset filters">
                <X className="size-4" /> Reset
              </Button>
            )}
          </Card>

          <Card className="p-0">
            <div className="flex items-center justify-between border-b border-border px-5 py-3 text-[13px]">
              <span className="text-muted-foreground">
                {rows.length === 300 ? "Showing the latest 300" : `${rows.length} receipt${rows.length === 1 ? "" : "s"}`}
              </span>
              <div className="flex items-center gap-4">
                <span className="font-semibold tabular-nums">{le(total)}</span>
                <Button size="sm" variant="outline" disabled={!exportable} onClick={exportCsv} title={rows.length >= 300 ? "Narrow the dates to export fewer than 300 receipts" : undefined}>
                  <Download className="size-4" /> Export CSV
                </Button>
              </div>
            </div>
            {list.isError ? (
              <div className="p-5">
                <LoadError error={list.error} what="Receipts" onRetry={() => list.refetch()} />
              </div>
            ) : showSkeleton || (list.isLoading && !list.data) ? (
              <TableSkeleton rows={6} cols={6} />
            ) : rows.length === 0 ? (
              <div className="px-5">
                <Empty text={filtered ? "No receipts match these filters." : "No sales in the last 7 days."} action={filtered ? <Button size="sm" variant="outline" onClick={reset}>Reset filters</Button> : undefined} />
              </div>
            ) : (
              <div className={cn("overflow-x-auto transition-opacity", list.isFetching && "opacity-70")}>
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className="px-5 py-2.5 font-medium">Receipt</th>
                      <th className="py-2.5 pr-4 font-medium">When</th>
                      <th className="py-2.5 pr-4 font-medium">Paid by</th>
                      <th className="py-2.5 pr-4 font-medium">Customer</th>
                      <th className="py-2.5 pr-4 font-medium">Cashier</th>
                      <th className="py-2.5 pr-5 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} {...rowProps(() => setSelected(r.id), selected === r.id, `Open receipt ${r.receiptNo}`)}>
                        <td className="whitespace-nowrap px-5 py-2.5">
                          <span className="block font-semibold">{r.receiptNo}</span>
                          <span className="block text-xs text-muted-foreground">{r.itemCount} item{r.itemCount === 1 ? "" : "s"}</span>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-muted-foreground tabular-nums">{dateTime(r.createdAt)}</td>
                        <td className="whitespace-nowrap py-2.5 pr-4">
                          {r.paymentMethod === "credit" ? <Badge tone="low">On tab</Badge> : methodLabel(r.paymentMethod)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-muted-foreground">{r.customerName ?? "-"}</td>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-muted-foreground">{r.cashierName}</td>
                        <td className="whitespace-nowrap py-2.5 pr-5 text-right tabular-nums">
                          <span className="block font-semibold">{le(r.total)}</span>
                          {r.discount > 0 && <span className="block text-xs text-success">-{le(r.discount)} off</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="sticky top-8 flex flex-col gap-3">
          {!selected ? (
            <Card>
              <p className="text-sm text-muted-foreground">Choose a receipt to see it in full and print a copy.</p>
            </Card>
          ) : sale.isError ? (
            <LoadError error={sale.error} what="This receipt" onRetry={() => sale.refetch()} />
          ) : !sale.data ? (
            <Card className="flex flex-col gap-3">
              <Skeleton className="mx-auto h-5 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </Card>
          ) : (
            <>
              <ReceiptView sale={sale.data as ReceiptSale} />
              <div className="flex gap-2">
                <PrintButton className="flex-1" />
                <Button variant="ghost" onClick={() => setSelected(null)} aria-label="Close receipt">
                  Close
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
