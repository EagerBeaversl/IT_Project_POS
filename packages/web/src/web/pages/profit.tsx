import * as React from "react";
import { Download } from "lucide-react";
import { downloadCsv } from "../lib/csv";
import { usePnl } from "../queries/profit";
import { PageHeader, Card, CardTitle, Button, LoadError, Segmented, Skeleton, Stat, useDelayed, theadRow, tbodyRow } from "../components/ui/kit";
import { le, signedLe, dayLabel, monthLabel, categoryLabel, getCurrencyLabel, todayKey } from "../lib/money";
import { cn } from "@/lib/utils";

type Period = "day" | "month";

export default function ProfitPage() {
  const [period, setPeriod] = React.useState<Period>("day");
  const pnl = usePnl(period);
  const showSkeleton = useDelayed(pnl.isLoading);
  const d = pnl.data;
  const header = (
    <PageHeader
      title="Profit and loss"
      subtitle={period === "day" ? "Last 30 days. Revenue is after discounts; cost of goods uses the cost price at the time of sale." : "Last 12 months. Revenue is after discounts; cost of goods uses the cost price at the time of sale."}
      action={
        <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Period"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "day", label: "By day" },
            { value: "month", label: "By month" },
          ]}
        />
        <Button variant="outline" disabled={!d || pnl.isError} onClick={() => {
          if (!d) return;
          const currency = getCurrencyLabel();
          const cells = (r: typeof d.totals | (typeof d.rows)[number]) => [r.salesCount, r.revenue, r.discounts, r.cogs, r.gross, r.expenses, r.net];
          downloadCsv(`freetownpos-profit-${d.period}-${todayKey()}.csv`, [
            [d.period === "day" ? "Day" : "Month", "Sales", ...["Revenue", "Discounts", "Cost of goods", "Gross profit", "Expenses", "Net profit"].map((label) => `${label} (${currency})`)],
            ...d.rows.map((r) => [r.key, ...cells(r)]),
            ["Total", ...cells(d.totals)],
          ]);
        }}><Download className="size-4" /> Export P&amp;L CSV</Button>
        </div>
      }
    />
  );

  if (pnl.isError && !d)
    return (
      <>
        {header}
        <LoadError error={pnl.error} what="Profit and loss" onRetry={() => pnl.refetch()} />
      </>
    );
  if (!d)
    return (
      <>
        {header}
        {showSkeleton && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[104px] rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        )}
      </>
    );

  const t = d.totals;
  const label = (k: string) => (d.period === "day" ? dayLabel(k) : monthLabel(k));
  const maxAbs = Math.max(1, ...d.rows.map((r) => Math.abs(r.net)));
  const rowsDesc = [...d.rows].reverse().filter((r) => r.salesCount > 0 || r.expenses > 0);
  const maxCat = Math.max(1, ...d.expensesByCategory.map((e) => e.amount));

  return (
    <>
      {header}
      <div className="grid grid-cols-5 gap-4">
        <Stat label="Revenue" value={le(t.revenue)} hint={`${t.salesCount} sales, ${le(t.discounts)} discounts`} />
        <Stat label="Cost of goods" value={le(t.cogs)} />
        <Stat label="Gross profit" value={le(t.gross)} hint={`${t.margin}% margin`} />
        <Stat label="Expenses" value={le(t.expenses)} />
        <Stat label="Net profit" value={signedLe(t.net)} accent />
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-6">
        <Card>
          <CardTitle>Net profit {d.period === "day" ? "by day" : "by month"}</CardTitle>
          <div className="relative flex h-56 items-stretch gap-1.5">
            <div aria-hidden className="absolute inset-x-0 top-1/2 border-t border-border" />
            {d.rows.map((r) => {
              const h = (Math.abs(r.net) / maxAbs) * 50;
              return (
                <div key={r.key} className="relative flex-1" title={`${label(r.key)}: ${signedLe(r.net)}`}>
                  {r.net !== 0 && (
                    <div
                      className={cn("absolute inset-x-0 rounded-sm", r.net > 0 ? "bg-accent" : "bg-danger")}
                      style={r.net > 0 ? { bottom: "50%", height: `${Math.max(1, h)}%` } : { top: "50%", height: `${Math.max(1, h)}%` }}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5">
            {d.rows.map((r, i) => (
              <span key={r.key} className="flex-1 text-center text-[10px] text-muted-foreground">
                {d.period === "day" ? (i % 5 === 4 || i === d.rows.length - 1 ? r.key.slice(8) : "") : monthLabel(r.key).slice(0, 3)}
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" /> Profit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-danger" /> Loss
            </span>
          </div>
        </Card>

        <Card>
          <CardTitle>Where the money went</CardTitle>
          {d.expensesByCategory.length === 0 ? (
            <p className="text-sm text-muted-foreground">No expenses recorded in this period.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {d.expensesByCategory.map((e) => (
                <li key={e.category}>
                  <div className="flex justify-between text-[13px]">
                    <span className="font-semibold">{categoryLabel(e.category)}</span>
                    <span className="tabular-nums">{le(e.amount)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-sunken">
                    <div className="h-2 rounded-full bg-foreground/40" style={{ width: `${(e.amount / maxCat) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-0">
        <div className="border-b border-border px-5 py-4">
          <CardTitle className="mb-0">Breakdown</CardTitle>
        </div>
        {rowsDesc.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground">No sales or expenses in this period yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className={theadRow}>
                  <th className="px-5 py-2.5 font-medium">{d.period === "day" ? "Day" : "Month"}</th>
                  <th className="py-2.5 text-right font-medium">Sales</th>
                  <th className="py-2.5 text-right font-medium">Revenue</th>
                  <th className="py-2.5 text-right font-medium">Discounts</th>
                  <th className="py-2.5 text-right font-medium">Cost of goods</th>
                  <th className="py-2.5 text-right font-medium">Gross</th>
                  <th className="py-2.5 text-right font-medium">Expenses</th>
                  <th className="py-2.5 pr-5 text-right font-medium">Net</th>
                </tr>
              </thead>
              <tbody>
                {rowsDesc.map((r) => (
                  <tr key={r.key} className={tbodyRow}>
                    <td className="px-5 py-2.5 whitespace-nowrap">{label(r.key)}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.salesCount}</td>
                    <td className="py-2.5 text-right tabular-nums">{le(r.revenue)}</td>
                    <td className="py-2.5 text-right tabular-nums text-muted-foreground">{le(r.discounts)}</td>
                    <td className="py-2.5 text-right tabular-nums text-muted-foreground">{le(r.cogs)}</td>
                    <td className="py-2.5 text-right tabular-nums">{le(r.gross)}</td>
                    <td className="py-2.5 text-right tabular-nums text-muted-foreground">{le(r.expenses)}</td>
                    <td className={cn("py-2.5 pr-5 text-right font-semibold tabular-nums", r.net < 0 ? "text-danger" : "text-success")}>{signedLe(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
