import * as React from "react";
import { useToday, useSubmitCashUp, useCashHistory } from "../queries/cashup";
import { PageHeader, Card, CardTitle, Button, Field, inputClass, ErrorText, LoadError, Empty, TableSkeleton, Spinner, useDelayed, Skeleton } from "../components/ui/kit";
import { le, signedLe, dayLabel } from "../lib/money";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";

export default function CashUpPage() {
  const today = useToday();
  const history = useCashHistory();
  const submit = useSubmitCashUp();
  const [counted, setCounted] = React.useState("");
  const [note, setNote] = React.useState("");
  const showSkeleton = useDelayed(today.isLoading);

  const t = today.data;
  const countedNum = Number(counted) || 0;
  const diff = t ? countedNum - t.expectedCash : 0;

  if (today.isError) return <LoadError error={today.error} what="Today's takings" onRetry={() => today.refetch()} />;

  return (
    <>
      <PageHeader title="Cash-up" subtitle={t ? `Count the drawer at close. Today is ${dayLabel(t.day)}.` : "Count the drawer at close."} />
      {!t ? (
        <div className="grid grid-cols-2 gap-6">
          <Card className={cn(!showSkeleton && "opacity-0")}>
            <div className="grid grid-cols-2 gap-6">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          </Card>
          <Card className={cn(!showSkeleton && "opacity-0")}>
            <Skeleton className="h-40" />
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 items-start gap-6">
          <Card>
            <CardTitle>Expected from sales today</CardTitle>
            <dl className="grid grid-cols-2 gap-6">
              <div>
                <dt className="text-[12px] font-medium text-muted-foreground">Cash sales</dt>
                <dd className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] tabular-nums">{le(t.cash)}</dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-muted-foreground">Mobile money (not in drawer)</dt>
                <dd className="mt-1.5 text-[30px] font-semibold tracking-[-0.02em] text-muted-foreground tabular-nums">{le(t.mobile)}</dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4 text-sm">
              <Row label="Cash paid on tabs" value={`+ ${le(t.creditCash)}`} />
              <Row label="Paid out of the till" value={`− ${le(t.tillExpenses)}`} />
              <div className="flex items-center justify-between pt-1">
                <span className="font-medium">Should be in the drawer</span>
                <span className="text-lg font-semibold tabular-nums">{le(t.expectedCash)}</span>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {t.salesCount} sale{t.salesCount === 1 ? "" : "s"} today
              {t.credit > 0 && <> · {le(t.credit)} put on tabs (not in drawer)</>}
            </p>
          </Card>

          <Card>
            <CardTitle>Counted cash</CardTitle>
            {t.existing ? (
              <div className="flex flex-col gap-3 text-sm">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="size-4 text-success" />
                  Counted today by {history.data?.find((h) => h.day === t.day)?.counterName ?? "a staff member"}.
                </p>
                <Row label="Counted" value={le(t.existing.countedCash)} />
                <Row label="Expected" value={le(t.existing.expectedCash)} />
                <Row label="Difference" value={signedLe(t.existing.discrepancy)} tone={t.existing.discrepancy === 0 ? "ok" : "bad"} />
                {t.existing.note && <p className="rounded-lg bg-sunken px-3 py-2 text-muted-foreground">Note: {t.existing.note}</p>}
              </div>
            ) : (
              <form
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (counted === "" || submit.isPending) return;
                  if (!window.confirm(`Record ${le(countedNum)} counted? This cannot be changed today.`)) return;
                  submit.mutate({ countedCash: countedNum, note: note.trim() || undefined });
                }}
              >
                <Field label="Cash in the drawer (Le)">
                  <input
                    className={cn(inputClass, "h-12 text-right text-xl font-medium tabular-nums")}
                    aria-label="Cash in the drawer"
                    inputMode="numeric"
                    required
                    value={counted}
                    onChange={(e) => setCounted(e.target.value.replace(/\D/g, ""))}
                  />
                </Field>
                {counted !== "" && <Row label="Difference" value={signedLe(diff)} tone={diff === 0 ? "ok" : "bad"} />}
                <Field label="Note (explain any difference)">
                  <input
                    aria-label="Note explaining the difference"
                    className={inputClass}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. change given wrongly on a Coke sale"
                  />
                </Field>
                <ErrorText error={submit.error} />
                <Button type="submit" size="lg" className="w-full" disabled={counted === "" || submit.isPending}>
                  {submit.isPending ? (
                    <>
                      <Spinner /> Saving
                    </>
                  ) : (
                    "Record cash-up"
                  )}
                </Button>
              </form>
            )}
          </Card>
        </div>
      )}

      <Card className="mt-6 p-0">
        <div className="border-b border-border px-5 py-4">
          <CardTitle className="mb-0">Past cash-ups</CardTitle>
        </div>
        {history.isError ? (
          <div className="p-5">
            <LoadError error={history.error} what="Past cash-ups" onRetry={() => history.refetch()} />
          </div>
        ) : history.isLoading && !history.data ? (
          <TableSkeleton rows={4} cols={5} />
        ) : history.data && history.data.length === 0 ? (
          <div className="px-5">
            <Empty text="No cash-ups recorded yet. Your first one appears here after today's count." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-sunken text-left text-[12px] font-medium text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Day</th>
                  <th className="py-2.5 text-right font-medium">Expected</th>
                  <th className="py-2.5 text-right font-medium">Counted</th>
                  <th className="py-2.5 text-right font-medium">Difference</th>
                  <th className="py-2.5 font-medium">Counted by</th>
                  <th className="py-2.5 pr-5 font-medium">Note</th>
                </tr>
              </thead>
              <tbody>
                {history.data?.map((h) => (
                  <tr key={h.id} className="border-t border-border hover:bg-sunken/60">
                    <td className="px-5 py-2.5">{dayLabel(h.day)}</td>
                    <td className="py-2.5 text-right tabular-nums">{le(h.expectedCash)}</td>
                    <td className="py-2.5 text-right tabular-nums">{le(h.countedCash)}</td>
                    <td className={cn("py-2.5 text-right font-medium tabular-nums", h.discrepancy === 0 ? "text-success" : "text-danger")}>
                      {signedLe(h.discrepancy)}
                    </td>
                    <td className="py-2.5 text-muted-foreground">{h.counterName}</td>
                    <td className="py-2.5 pr-5 text-muted-foreground">{h.note ?? "—"}</td>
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

function Row({ label, value, tone }: { label: string; value: string; tone?: "ok" | "bad" }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium tabular-nums", tone === "ok" && "text-success", tone === "bad" && "text-danger")}>{value}</span>
    </div>
  );
}
