import * as React from "react";
import { Search } from "lucide-react";
import { useAuditLog } from "../queries/audit";
import { PageHeader, Card, inputClass, LoadError, Empty, TableSkeleton, Badge, useDelayed, theadRow, tbodyRow } from "../components/ui/kit";
import { dateTime } from "../lib/money";
import { cn } from "@/lib/utils";

const AREAS = [
  { value: "", label: "All areas" },
  { value: "sale", label: "Sales" },
  { value: "cashup", label: "Cash-up" },
  { value: "product", label: "Products" },
  { value: "stock", label: "Stock" },
  { value: "stocktake", label: "Stocktake" },
  { value: "customer", label: "Customers" },
  { value: "supplier", label: "Suppliers" },
  { value: "purchase", label: "Purchase orders" },
  { value: "expense", label: "Expenses" },
  { value: "staff", label: "Staff" },
  { value: "settings", label: "Settings" },
];

const areaLabel = (a: string) => AREAS.find((x) => x.value === a)?.label ?? a;

export default function AuditPage() {
  const [area, setArea] = React.useState("");
  const [text, setText] = React.useState("");
  const [q, setQ] = React.useState("");
  React.useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);
  const log = useAuditLog(area || undefined, q || undefined);
  const showSkeleton = useDelayed(log.isLoading);
  const rows = log.data ?? [];

  return (
    <>
      <PageHeader title="Audit log" subtitle="Who changed what, and when. Entries cannot be edited or deleted." />
      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search audit log" className={cn(inputClass, "h-10 pl-9")} placeholder="Search summary or staff name" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <select aria-label="Filter by area" className={cn(inputClass, "h-10 w-52")} value={area} onChange={(e) => setArea(e.target.value)}>
            {AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        {log.isError ? (
          <div className="p-5">
            <LoadError error={log.error} what="The audit log" onRetry={() => log.refetch()} />
          </div>
        ) : showSkeleton || (log.isLoading && !log.data) ? (
          <TableSkeleton rows={8} cols={5} />
        ) : rows.length === 0 ? (
          <div className="px-5">
            <Empty text={q || area ? "No entries match these filters." : "Nothing recorded yet. Changes to products, stock, staff and money show up here."} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className={theadRow}>
                  <th className="px-5 py-2.5 font-medium">When</th>
                  <th className="py-2.5 font-medium">Staff</th>
                  <th className="py-2.5 font-medium">Area</th>
                  <th className="py-2.5 font-medium">Action</th>
                  <th className="py-2.5 pr-5 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className={cn(log.isFetching && "opacity-70")}>
                {rows.map((r) => (
                  <tr key={r.id} className={tbodyRow}>
                    <td className="px-5 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">{dateTime(r.createdAt)}</td>
                    <td className="py-2.5 font-semibold whitespace-nowrap">{r.userName}</td>
                    <td className="py-2.5">
                      <Badge tone="neutral">{areaLabel(r.area)}</Badge>
                    </td>
                    <td className="py-2.5 whitespace-nowrap">{r.action}</td>
                    <td className="py-2.5 pr-5 text-muted-foreground">{r.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {rows.length >= 300 && <p className="mt-3 text-xs text-muted-foreground">Showing the latest 300 entries. Narrow the search to see older ones.</p>}
    </>
  );
}
