import { useReports } from "../queries/reports";
import {
  PageHeader,
  Card,
  CardTitle,
  LoadError,
  Badge,
  Empty,
  Skeleton,
  useDelayed,
} from "../components/ui/kit";
import { le, signedLe, dayLabel } from "../lib/money";
import { cn } from "@/lib/utils";

export default function ReportsPage() {
  const r = useReports();
  const showSkeleton = useDelayed(r.isLoading);
  if (r.isLoading) {
    return (
      <>
        <PageHeader title="Reports" subtitle="For the owner. Figures are live from the sales and stock records." />
        {showSkeleton ? (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[104px] rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        ) : null}
      </>
    );
  }
  if (!r.data)
    return (
      <>
        <PageHeader title="Reports" subtitle="For the owner. Figures are live from the sales and stock records." />
        <LoadError error={r.error} onRetry={() => r.refetch()} what="Reports" />
      </>
    );
  const d = r.data;
  const maxDay = Math.max(1, ...d.salesByDay.map((x) => x.sales));
  const last14Total = d.salesByDay.reduce((s, x) => s + x.sales, 0);
  const last14Count = d.salesByDay.reduce((s, x) => s + x.count, 0);

  return (
    <>
      <PageHeader title="Reports" subtitle="For the owner. Figures are live from the sales and stock records." />

      <div className="grid grid-cols-4 gap-4">
        <Stat label="Sales, last 14 days" value={le(last14Total)} />
        <Stat label="Receipts, last 14 days" value={String(last14Count)} />
        <Stat label="Stock at cost" value={le(d.stockValue.cost)} />
        <Stat label="Stock at shelf price" value={le(d.stockValue.retail)} accent />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6">
        <Card>
          <CardTitle>Sales by day</CardTitle>
          <div className="flex h-56 items-end gap-2 border-b border-border pb-1">
            {d.salesByDay.map((x) => (
              <div key={x.day} className="flex h-full flex-1 flex-col justify-end gap-1" title={`${dayLabel(x.day)}: ${le(x.sales)}`}>
                <span className="text-center text-[10px] tabular-nums text-muted-foreground">{x.sales ? Math.round(x.sales / 1000) + "k" : ""}</span>
                <div
                  className={cn("w-full rounded-t-md", x.day === d.salesByDay[d.salesByDay.length - 1].day ? "bg-accent" : "bg-foreground/20")}
                  style={{ height: `${Math.max(2, (x.sales / maxDay) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            {d.salesByDay.map((x) => (
              <span key={x.day} className="flex-1 text-center text-[10px] text-muted-foreground">
                {x.day.slice(8)}
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle>Top products (30 days)</CardTitle>
          {d.topProducts.length === 0 ? (
            <Empty text="No sales in the last 30 days." />
          ) : (
            <ol className="flex flex-col gap-3">
              {d.topProducts.map((p, i) => (
                <li key={p.productName} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-secondary text-xs font-bold">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{p.productName}</p>
                    <p className="text-xs text-muted-foreground">{p.qty} sold</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{le(p.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <Card>
          <CardTitle>Reorder now</CardTitle>
          {d.lowStock.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing at or below reorder level.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {d.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5">
                  <span className="text-sm font-medium">{p.name}</span>
                  <Badge tone={p.stock <= 0 ? "out" : "low"}>{p.stock <= 0 ? "Out" : `${p.stock} of ${p.reorderLevel}`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-0">
          <div className="border-b border-border px-5 py-4">
            <CardTitle>Cash-up history</CardTitle>
          </div>
          {d.cashHistory.length === 0 ? (
            <div className="px-5"><Empty text="No cash-ups yet." /></div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[12px] uppercase tracking-[0.06em] text-muted-foreground">
                  <th className="px-5 py-2 font-semibold">Day</th>
                  <th className="py-2 text-right font-semibold">Expected</th>
                  <th className="py-2 pr-5 text-right font-semibold">Difference</th>
                </tr>
              </thead>
              <tbody>
                {d.cashHistory.map((h) => (
                  <tr key={h.day} className="border-t border-border">
                    <td className="px-5 py-2">{dayLabel(h.day)}</td>
                    <td className="py-2 text-right tabular-nums">{le(h.expectedCash)}</td>
                    <td className={cn("py-2 pr-5 text-right font-semibold tabular-nums", h.discrepancy === 0 ? "text-success" : "text-destructive")}>
                      {signedLe(h.discrepancy)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Card className={cn(accent && "border-accent bg-accent text-accent-foreground")}>
      <p className={cn("text-xs font-bold uppercase tracking-[0.06em]", accent ? "text-accent-foreground" : "text-muted-foreground")}>{label}</p>
      <p className={cn("mt-2 text-[28px] font-extrabold tracking-[-0.02em] tabular-nums", accent ? "text-accent-foreground" : "text-foreground")}>{value}</p>
    </Card>
  );
}
