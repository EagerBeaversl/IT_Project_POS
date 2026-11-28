import * as React from "react";
import { Plus, Trash2, Download } from "lucide-react";
import { useExpenses, useExpenseActions } from "../queries/expenses";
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
import { le, dayLabel, todayKey, daysAgoKey, parseAmount, getCurrencyLabel, categoryLabel } from "../lib/money";
import { downloadCsv } from "../lib/csv";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  { value: "rent", label: "Rent" },
  { value: "fuel", label: "Fuel" },
  { value: "transport", label: "Transport" },
  { value: "wages", label: "Wages" },
  { value: "utilities", label: "Utilities" },
  { value: "repairs", label: "Repairs" },
  { value: "other", label: "Other" },
] as const;

type Category = (typeof CATEGORIES)[number]["value"];

export default function ExpensesPage() {
  const [from, setFrom] = React.useState(daysAgoKey(30));
  const [to, setTo] = React.useState(todayKey());
  const list = useExpenses(from || undefined, to || undefined);
  const { remove } = useExpenseActions();
  const showSkeleton = useDelayed(list.isLoading);
  const [category, setCategory] = React.useState("");
  const [source, setSource] = React.useState("");
  const [search, setSearch] = React.useState("");
  const rows = (list.data?.rows ?? []).filter((r) => (!category || category === r.category) &&
    (!source || source === r.paidFrom) && (r.note ?? "").toLowerCase().includes(search.trim().toLowerCase()));
  const data = rows.reduce((d, r) => {
    d.total += r.amount;
    if (r.paidFrom === "till") d.fromTill += r.amount;
    d.byCategory[r.category] = (d.byCategory[r.category] ?? 0) + r.amount;
    return d;
  }, { rows, total: 0, fromTill: 0, byCategory: {} as Record<string, number> });
  const cats = data ? Object.entries(data.byCategory).sort((a, b) => b[1] - a[1]) : [];
  const maxCat = cats.reduce((m, [, v]) => Math.max(m, v), 0);

  return (
    <>
      <PageHeader title="Expenses" subtitle="Money going out of the shop. Totals and CSV match the filters below."
        action={<Button variant="outline" disabled={!rows.length || list.isError} onClick={() => downloadCsv(`freetownpos-expenses-${todayKey()}.csv`, [
          ["Date", "Category", "Paid from", `Amount (${getCurrencyLabel()})`, "Note"],
          ...rows.map((r) => [r.day, categoryLabel(r.category), r.paidFrom === "till" ? "Till" : "Elsewhere", r.amount, r.note ?? ""]),
        ])}><Download className="size-4" /> Export expenses CSV</Button>} />
      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Spent in view" value={le(data?.total ?? 0)} accent />
        <Stat label="Paid from the till" value={le(data?.fromTill ?? 0)} hint="Taken off expected cash at cash-up" />
        <Stat label="Entries" value={String(data?.rows.length ?? 0)} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
        <div className="flex min-w-0 flex-col gap-6">
          <Card className="p-0">
            <div className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-4">
              <Field label="From">
                <input aria-label="From date" type="date" className={cn(inputClass, "h-10 w-44")} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field label="To">
                <input aria-label="To date" type="date" className={cn(inputClass, "h-10 w-44")} value={to} max={todayKey()} onChange={(e) => setTo(e.target.value)} />
              </Field>
            </div>
            <div className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-4">
              <Field label="Category"><select aria-label="Expense category filter" className={cn(inputClass, "h-10")} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select></Field>
              <Field label="Paid from"><select aria-label="Payment source filter" className={cn(inputClass, "h-10")} value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">Any source</option><option value="till">Till</option><option value="other">Elsewhere</option>
              </select></Field>
              <Field label="Search notes"><input aria-label="Search expense notes" className={cn(inputClass, "h-10")} value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
            </div>
            {list.isError ? (
              <div className="p-5">
                <LoadError error={list.error} what="Expenses" onRetry={() => list.refetch()} />
              </div>
            ) : showSkeleton || (list.isLoading && !data) ? (
              <TableSkeleton rows={5} cols={5} />
            ) : !data || data.rows.length === 0 ? (
              <div className="px-5">
                <Empty text="No expenses match these filters." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className={theadRow}>
                      <th className="px-5 py-2.5 font-medium">Day</th>
                      <th className="py-2.5 font-medium">Category</th>
                      <th className="py-2.5 font-medium">Note</th>
                      <th className="py-2.5 font-medium">Paid from</th>
                      <th className="py-2.5 text-right font-medium">Amount</th>
                      <th className="py-2.5 pr-5 text-right font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={r.id} className={tbodyRow}>
                        <td className="px-5 py-2.5 whitespace-nowrap tabular-nums">{dayLabel(r.day)}</td>
                        <td className="py-2.5 font-semibold">{categoryLabel(r.category)}</td>
                        <td className="max-w-[260px] truncate py-2.5 text-muted-foreground" title={r.note ?? undefined}>
                          {r.note || "-"}
                          <span className="block text-[11px]">by {r.userName}</span>
                        </td>
                        <td className="py-2.5">
                          <Badge tone={r.paidFrom === "till" ? "low" : "neutral"}>{r.paidFrom === "till" ? "Till" : "Other"}</Badge>
                        </td>
                        <td className="py-2.5 text-right font-semibold tabular-nums">{le(r.amount)}</td>
                        <td className="py-2.5 pr-5 text-right">
                          <Button
                            size="icon"
                            variant="danger"
                            aria-label={`Delete ${categoryLabel(r.category)} expense of ${le(r.amount)}`}
                            disabled={remove.isPending}
                            onClick={() => {
                              if (window.confirm(`Delete this ${categoryLabel(r.category).toLowerCase()} expense of ${le(r.amount)}?`)) remove.mutate({ id: r.id });
                            }}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {remove.error && (
              <div className="px-5 pb-4">
                <ErrorText error={remove.error} />
              </div>
            )}
          </Card>
        </div>

        <div className="sticky top-8 flex flex-col gap-6">
          <AddExpense />
          <Card>
            <CardTitle>By category</CardTitle>
            {cats.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing spent in this range.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {cats.map(([c, v]) => (
                  <li key={c}>
                    <div className="flex justify-between text-[13px]">
                      <span className="font-semibold">{categoryLabel(c)}</span>
                      <span className="tabular-nums">{le(v)}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-sunken">
                      <div className="h-2 rounded-full bg-accent" style={{ width: `${maxCat ? (v / maxCat) * 100 : 0}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

function AddExpense() {
  const { create } = useExpenseActions();
  const [day, setDay] = React.useState(todayKey());
  const [category, setCategory] = React.useState<Category>("fuel");
  const [amount, setAmount] = React.useState("");
  const [paidFrom, setPaidFrom] = React.useState<"till" | "other">("till");
  const [note, setNote] = React.useState("");
  const [saved, setSaved] = React.useState(false);
  const value = parseAmount(amount);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    create.mutate(
      { day, category, amount: value, paidFrom, note: note.trim() || undefined },
      {
        onSuccess: () => {
          setAmount("");
          setNote("");
          setSaved(true);
        },
      },
    );
  }

  return (
    <Card>
      <CardTitle>Record an expense</CardTitle>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Day">
            <input aria-label="Expense day" type="date" className={inputClass} value={day} max={todayKey()} onChange={(e) => setDay(e.target.value)} required />
          </Field>
          <Field label="Category">
            <select aria-label="Expense category" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={`Amount (${getCurrencyLabel()})`}>
          <input
            aria-label="Expense amount"
            inputMode="numeric"
            className={cn(inputClass, "tabular-nums")}
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Paid from" hint={paidFrom === "till" ? "Comes out of today's cash count." : "Paid from a bank, owner's pocket or elsewhere."}>
          <Segmented
            label="Paid from"
            value={paidFrom}
            onChange={setPaidFrom}
            options={[
              { value: "till", label: "Till" },
              { value: "other", label: "Other" },
            ]}
          />
        </Field>
        <Field label="Note (optional)">
          <input aria-label="Expense note" className={inputClass} maxLength={200} placeholder="e.g. Generator fuel, 10 litres" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <ErrorText error={create.error} />
        {saved && !create.error && <p className="text-[13px] text-success">Expense saved.</p>}
        <Button type="submit" size="lg" disabled={value <= 0 || create.isPending}>
          {create.isPending ? <Spinner /> : <Plus className="size-4" />} Save expense
        </Button>
      </form>
    </Card>
  );
}
