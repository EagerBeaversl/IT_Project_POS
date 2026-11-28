import * as React from "react";
import { ClipboardCheck, Search, X, Check } from "lucide-react";
import { useStocktake, useStocktakeHistory, useStocktakeActions } from "../queries/stocktake";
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
  Stat,
  useDelayed,
  theadRow,
  tbodyRow,
} from "../components/ui/kit";
import { signedLe, dateTime } from "../lib/money";
import { cn } from "@/lib/utils";

export default function StocktakePage() {
  const current = useStocktake();
  const showSkeleton = useDelayed(current.isLoading);

  if (current.isError)
    return (
      <>
        <PageHeader title="Stocktake" subtitle="Count the shelves and correct the system stock." />
        <LoadError error={current.error} what="The stocktake" onRetry={() => current.refetch()} />
      </>
    );
  if (current.isLoading)
    return (
      <>
        <PageHeader title="Stocktake" subtitle="Count the shelves and correct the system stock." />
        {showSkeleton && (
          <Card className="p-0">
            <TableSkeleton rows={6} cols={5} />
          </Card>
        )}
      </>
    );
  return current.data ? <CountSheet take={current.data} /> : <StartTake />;
}

/* ---------- No take open ---------- */

function StartTake() {
  const { start } = useStocktakeActions();
  const history = useStocktakeHistory();
  const [note, setNote] = React.useState("");
  const rows = history.data ?? [];

  return (
    <>
      <PageHeader title="Stocktake" subtitle="Count the shelves and correct the system stock. One count can be open at a time." />
      <div className="grid grid-cols-[360px_minmax(0,1fr)] items-start gap-6">
        <Card>
          <CardTitle>Start a count</CardTitle>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              start.mutate({ note: note.trim() || undefined });
            }}
          >
            <p className="text-[13px] text-muted-foreground">
              A count sheet is made for every active product. Sales can carry on while you count; the variance is worked out against live stock when you post.
            </p>
            <Field label="Note (optional)">
              <input aria-label="Stocktake note" className={inputClass} maxLength={160} placeholder="e.g. End of month count" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <ErrorText error={start.error} />
            <Button type="submit" size="lg" disabled={start.isPending}>
              {start.isPending ? <Spinner /> : <ClipboardCheck className="size-4" />} Start stocktake
            </Button>
          </form>
        </Card>

        <Card className="p-0">
          <div className="border-b border-border px-5 py-4">
            <CardTitle className="mb-0">Past stocktakes</CardTitle>
          </div>
          {history.isError ? (
            <div className="p-5">
              <LoadError error={history.error} what="Stocktake history" onRetry={() => history.refetch()} />
            </div>
          ) : history.isLoading ? (
            <TableSkeleton rows={3} cols={6} />
          ) : rows.length === 0 ? (
            <div className="px-5">
              <Empty text="No stocktakes yet." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className={theadRow}>
                    <th className="px-5 py-2.5 font-medium">Ref</th>
                    <th className="py-2.5 font-medium">Started</th>
                    <th className="py-2.5 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Counted</th>
                    <th className="py-2.5 text-right font-medium">Adjusted</th>
                    <th className="py-2.5 text-right font-medium">Units</th>
                    <th className="py-2.5 pr-5 text-right font-medium">Value at cost</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={tbodyRow}>
                      <td className="px-5 py-2.5 font-semibold tabular-nums">
                        {r.ref}
                        {r.note && <span className="block text-[11px] font-normal text-muted-foreground">{r.note}</span>}
                      </td>
                      <td className="py-2.5 whitespace-nowrap text-muted-foreground">
                        {dateTime(r.createdAt)}
                        <span className="block text-[11px]">by {r.userName}</span>
                      </td>
                      <td className="py-2.5">
                        <Badge tone={r.status === "posted" ? "ok" : "neutral"}>{r.status === "posted" ? "Posted" : "Cancelled"}</Badge>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{r.counted}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.status === "posted" ? r.adjusted : "-"}</td>
                      <td className={cn("py-2.5 text-right tabular-nums", r.netUnits < 0 && "text-danger")}>{r.status === "posted" ? signed(r.netUnits) : "-"}</td>
                      <td className={cn("py-2.5 pr-5 text-right font-semibold tabular-nums", r.valueDiff < 0 && "text-danger")}>
                        {r.status === "posted" ? signedLe(r.valueDiff) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/* ---------- Count sheet ---------- */

type Take = NonNullable<ReturnType<typeof useStocktake>["data"]>;
type Line = Take["lines"][number];

function CountSheet({ take }: { take: Take }) {
  const { post, cancel } = useStocktakeActions();
  const [filter, setFilter] = React.useState<"all" | "uncounted" | "variance">("all");
  const [q, setQ] = React.useState("");
  const [result, setResult] = React.useState<string | null>(null);

  const lines = take.lines;
  const counted = lines.filter((l) => l.counted !== null);
  const withVariance = counted.filter((l) => (l.counted ?? 0) !== l.onHand);
  const valueDiff = counted.reduce((s, l) => s + ((l.counted ?? 0) - l.onHand) * l.costPrice, 0);
  const pct = lines.length ? Math.round((counted.length / lines.length) * 100) : 0;

  const shown = lines.filter((l) => {
    if (filter === "uncounted" && l.counted !== null) return false;
    if (filter === "variance" && (l.counted === null || l.counted === l.onHand)) return false;
    if (!q) return true;
    const s = q.toLowerCase();
    return l.productName.toLowerCase().includes(s) || (l.sku ?? "").toLowerCase().includes(s) || (l.category ?? "").toLowerCase().includes(s);
  });

  return (
    <>
      <PageHeader
        title={`Stocktake ${take.ref}`}
        subtitle={`Started ${dateTime(take.createdAt)}${take.note ? ` · ${take.note}` : ""}. Type what is on the shelf; each count saves as you leave the box.`}
        action={
          <>
            <Button
              variant="ghost"
              disabled={cancel.isPending || post.isPending}
              onClick={() => {
                if (window.confirm("Cancel this stocktake? Counts are thrown away and stock is not changed.")) cancel.mutate({});
              }}
            >
              <X className="size-4" /> Cancel count
            </Button>
            <Button
              disabled={counted.length === 0 || post.isPending || cancel.isPending}
              onClick={() => {
                const msg =
                  `Post ${counted.length} counted product${counted.length === 1 ? "" : "s"}? ` +
                  `${withVariance.length} will be adjusted (${signedLe(valueDiff)} at cost). Uncounted products are left as they are.`;
                if (!window.confirm(msg)) return;
                post.mutate(
                  {},
                  {
                    onSuccess: (r) => setResult(`${take.ref} posted: ${r.counted} counted, ${r.changed} adjusted, ${signed(r.unitsDiff)} units.`),
                  },
                );
              }}
            >
              {post.isPending ? <Spinner /> : <Check className="size-4" />} Post stocktake
            </Button>
          </>
        }
      />
      {result && <p className="mb-4 text-sm text-success">{result}</p>}
      <ErrorText error={post.error || cancel.error} />

      <div className="mb-6 grid grid-cols-4 gap-4">
        <Card>
          <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">Progress</p>
          <p className="mt-2 text-[26px] font-extrabold tracking-[-0.02em] tabular-nums">
            {counted.length} <span className="text-base font-semibold text-muted-foreground">of {lines.length}</span>
          </p>
          <div className="mt-2 h-2 rounded-full bg-sunken" aria-hidden="true">
            <div className="h-2 rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
          </div>
          <progress className="sr-only" aria-label="Counted products" value={pct} max={100} />
        </Card>
        <Stat label="Products off" value={String(withVariance.length)} />
        <Stat label="Units difference" value={signed(counted.reduce((s, l) => s + (l.counted ?? 0) - l.onHand, 0))} />
        <Stat label="Value at cost" value={signedLe(valueDiff)} tone={valueDiff < 0 ? "bad" : undefined} accent={valueDiff >= 0} />
      </div>

      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Search count sheet" className={cn(inputClass, "h-10 pl-9")} placeholder="Product, SKU or category" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Segmented
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "uncounted", label: `Not counted (${lines.length - counted.length})` },
              { value: "variance", label: `Off (${withVariance.length})` },
            ]}
          />
        </div>
        {shown.length === 0 ? (
          <div className="px-5">
            <Empty text={filter === "uncounted" ? "Everything has been counted." : filter === "variance" ? "No counted product is off." : "No products match."} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className={theadRow}>
                  <th className="px-5 py-2.5 font-medium">Product</th>
                  <th className="py-2.5 font-medium">Category</th>
                  <th className="py-2.5 text-right font-medium">System</th>
                  <th className="py-2.5 text-right font-medium">Counted</th>
                  <th className="py-2.5 text-right font-medium">Difference</th>
                  <th className="py-2.5 pr-5 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <CountRow key={l.id} line={l} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

function CountRow({ line }: { line: Line }) {
  const { setCount } = useStocktakeActions();
  const saved = line.counted === null ? "" : String(line.counted);
  const [draft, setDraft] = React.useState(saved);
  const [error, setError] = React.useState<string | null>(null);

  // Pick up a saved value from the server when not mid-edit.
  React.useEffect(() => setDraft(saved), [saved]);

  const value = draft.trim() === "" ? null : Number(draft.replace(/[^\d]/g, ""));
  const variance = value === null ? null : value - line.onHand;
  const dirty = draft.trim() !== saved;

  function commit() {
    if (!dirty) return;
    setError(null);
    setCount.mutate(
      { lineId: line.id, counted: value },
      { onError: (e) => setError(e instanceof Error ? e.message : "Not saved") },
    );
  }

  return (
    <tr className={cn(tbodyRow, variance !== null && variance !== 0 && "bg-warning-soft/40")}>
      <td className="px-5 py-2">
        <span className="font-semibold">{line.productName}</span>
        {line.sku && <span className="block text-[11px] text-muted-foreground">{line.sku}</span>}
      </td>
      <td className="py-2 text-muted-foreground">{line.category ?? "-"}</td>
      <td className="py-2 text-right tabular-nums">{line.onHand}</td>
      <td className="py-2 text-right">
        <div className="flex items-center justify-end gap-2">
          {setCount.isPending && <Spinner className="text-muted-foreground" />}
          {!setCount.isPending && line.counted !== null && !dirty && <Check aria-label="Saved" className="size-4 text-success" />}
          <input
            aria-label={`Counted ${line.productName}`}
            inputMode="numeric"
            className={cn(inputClass, "h-9 w-24 text-right tabular-nums", error && "border-danger")}
            placeholder="-"
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
                const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[aria-label^="Counted "]'));
                const i = inputs.indexOf(e.currentTarget);
                inputs[i + 1]?.focus();
              }
              if (e.key === "Escape") setDraft(saved);
            }}
          />
        </div>
        {error && <span className="mt-1 block text-[11px] text-danger">{error}</span>}
      </td>
      <td className={cn("py-2 text-right font-semibold tabular-nums", variance !== null && variance < 0 && "text-danger", variance !== null && variance > 0 && "text-success")}>
        {variance === null ? "-" : signed(variance)}
      </td>
      <td className="py-2 pr-5 text-right tabular-nums text-muted-foreground">{variance === null || variance === 0 ? "-" : signedLe(variance * line.costPrice)}</td>
    </tr>
  );
}
