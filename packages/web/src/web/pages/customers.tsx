import * as React from "react";
import { Search, UserPlus, X, Trash2 } from "lucide-react";
import { useMe } from "../queries/auth";
import { useCustomers, useCustomer, useSaveCustomer, usePayCustomer, useDeactivateCustomer } from "../queries/customers";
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
  rowProps,
} from "../components/ui/kit";
import { le, dateTime, parseAmount, getCurrencyLabel } from "../lib/money";
import { cn } from "@/lib/utils";

export default function CustomersPage() {
  const me = useMe();
  const isAdmin = me.data?.role === "admin";
  const customers = useCustomers();
  const [q, setQ] = React.useState("");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);
  const showSkeleton = useDelayed(customers.isLoading);

  const all = customers.data ?? [];
  const rows = all.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.phone ?? "").includes(q));
  const owed = all.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const owing = all.filter((c) => c.balance > 0).length;

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Regulars, their tabs and what they have paid back."
        action={
          <Button
            onClick={() => {
              setAdding(true);
              setSelected(null);
            }}
          >
            <UserPlus className="size-4" /> Add customer
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Owed to the shop" value={le(owed)} accent />
        <Stat label="Customers with a tab" value={String(owing)} />
        <Stat label="Customers" value={String(all.length)} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-6">
        <Card className="p-0">
          <div className="border-b border-border px-5 py-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input aria-label="Search customers" className={cn(inputClass, "h-10 pl-9")} placeholder="Name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
          {customers.isError ? (
            <div className="p-5">
              <LoadError error={customers.error} what="Customers" onRetry={() => customers.refetch()} />
            </div>
          ) : showSkeleton || (customers.isLoading && !customers.data) ? (
            <TableSkeleton rows={5} cols={5} />
          ) : rows.length === 0 ? (
            <div className="px-5">
              <Empty
                text={q ? `No customers match "${q}".` : "No customers yet. Add a regular to start a tab for them."}
                action={!q ? <Button size="sm" variant="outline" onClick={() => setAdding(true)}>Add customer</Button> : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className={theadRow}>
                    <th className="px-5 py-2.5 font-medium">Name</th>
                    <th className="py-2.5 font-medium">Phone</th>
                    <th className="py-2.5 text-right font-medium">Owes</th>
                    <th className="py-2.5 text-right font-medium">Limit</th>
                    <th className="py-2.5 pr-5 text-right font-medium">Available</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const available = Math.max(0, c.creditLimit - c.balance);
                    return (
                      <tr
                        key={c.id}
                        {...rowProps(
                          () => {
                            setSelected(c.id);
                            setAdding(false);
                          },
                          selected === c.id,
                          `Open ${c.name}`,
                        )}
                      >
                        <td className="px-5 py-2.5 font-semibold">{c.name}</td>
                        <td className="py-2.5 text-muted-foreground tabular-nums">{c.phone ?? "-"}</td>
                        <td className={cn("py-2.5 text-right font-semibold tabular-nums", c.balance > 0 && "text-warning")}>{le(c.balance)}</td>
                        <td className="py-2.5 text-right tabular-nums text-muted-foreground">{c.creditLimit > 0 ? le(c.creditLimit) : "No credit"}</td>
                        <td className="py-2.5 pr-5 text-right tabular-nums">
                          {c.creditLimit > 0 ? <Badge tone={available === 0 ? "out" : available < c.creditLimit * 0.2 ? "low" : "ok"}>{le(available)}</Badge> : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="sticky top-8">
          {adding ? (
            <AddCustomer isAdmin={isAdmin} onDone={(id) => { setAdding(false); if (id) setSelected(id); }} />
          ) : selected ? (
            <CustomerDetail key={selected} id={selected} isAdmin={isAdmin} onClose={() => setSelected(null)} />
          ) : (
            <Card>
              <p className="text-sm text-muted-foreground">Choose a customer to see their tab and take a payment.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function AddCustomer({ isAdmin, onDone }: { isAdmin: boolean; onDone: (id?: string) => void }) {
  const { create } = useSaveCustomer();
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [note, setNote] = React.useState("");
  const [limit, setLimit] = React.useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || create.isPending) return;
    create.mutate(
      { name: name.trim(), phone: phone.trim() || undefined, note: note.trim() || undefined, creditLimit: isAdmin ? parseAmount(limit) : undefined },
      { onSuccess: (row) => onDone(row.id) },
    );
  }

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <CardTitle className="mb-0">New customer</CardTitle>
        <Button size="icon" variant="ghost" onClick={() => onDone()} aria-label="Close new customer form">
          <X className="size-4" />
        </Button>
      </div>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Field label="Name">
          <input aria-label="Customer name" className={inputClass} required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aminata Kamara" />
        </Field>
        <Field label="Phone (optional)">
          <input aria-label="Customer phone" className={inputClass} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+232 76 000000" />
        </Field>
        <Field label="Note (optional)">
          <input aria-label="Customer note" className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Lives on Kissy Road" />
        </Field>
        {isAdmin ? (
          <Field label={`Credit limit (${getCurrencyLabel()})`} hint="0 means cash and mobile money only.">
            <input aria-label="Credit limit" className={cn(inputClass, "text-right tabular-nums")} inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^\d,]/g, ""))} placeholder="0" />
          </Field>
        ) : (
          <p className="rounded-lg bg-sunken px-3 py-2 text-xs text-muted-foreground">New customers start with no credit. An admin can set a limit.</p>
        )}
        <ErrorText error={create.error} />
        <Button type="submit" size="lg" disabled={name.trim().length < 2 || create.isPending}>
          {create.isPending ? <Spinner /> : <UserPlus className="size-4" />} Save customer
        </Button>
      </form>
    </Card>
  );
}

function CustomerDetail({ id, isAdmin, onClose }: { id: string; isAdmin: boolean; onClose: () => void }) {
  const c = useCustomer(id);
  const pay = usePayCustomer();
  const { update } = useSaveCustomer();
  const deactivate = useDeactivateCustomer();
  const [amount, setAmount] = React.useState("");
  const [method, setMethod] = React.useState<"cash" | "mobile_money">("cash");
  const [limit, setLimit] = React.useState<string | null>(null);
  const [profile, setProfile] = React.useState<{ name: string; phone: string; note: string } | null>(null);
  const [paid, setPaid] = React.useState<string | null>(null);

  if (c.isError) return <LoadError error={c.error} what="This customer" onRetry={() => c.refetch()} />;
  if (!c.data)
    return (
      <Card>
        <TableSkeleton rows={4} cols={2} />
      </Card>
    );
  const d = c.data;
  const amountNum = parseAmount(amount);
  const available = Math.max(0, d.creditLimit - d.balance);

  function submitPay(e: React.FormEvent) {
    e.preventDefault();
    if (amountNum <= 0 || pay.isPending) return;
    setPaid(null);
    pay.mutate(
      { customerId: d.id, amount: amountNum, method },
      {
        onSuccess: (res) => {
          setPaid(`Payment of ${le(amountNum)} recorded. ${res.balance > 0 ? `Still owes ${le(res.balance)}.` : "Tab is clear."}`);
          setAmount("");
        },
      },
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-lg font-extrabold tracking-tight">{d.name}</p>
          <p className="text-xs text-muted-foreground">{[d.phone, d.note].filter(Boolean).join(" · ") || "No contact details"}</p>
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close customer">
          <X className="size-4" />
        </Button>
      </div>

      {isAdmin && (profile ? (
        <form className="flex flex-col gap-3 border-t border-border pt-4" onSubmit={(e) => {
          e.preventDefault();
          if (!update.isPending) update.mutate({ id, ...profile }, { onSuccess: () => setProfile(null) });
        }}>
          <Field label="Name"><input aria-label="Edit customer name" className={inputClass} required minLength={2} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
          <Field label="Phone"><input aria-label="Edit customer phone" className={inputClass} type="tel" maxLength={30} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
          <Field label="Note"><input aria-label="Edit customer note" className={inputClass} maxLength={200} value={profile.note} onChange={(e) => setProfile({ ...profile, note: e.target.value })} /></Field>
          <div className="flex gap-2">
            <Button type="submit" disabled={update.isPending || profile.name.trim().length < 2}>Save profile</Button>
            <Button type="button" variant="outline" disabled={update.isPending} onClick={() => { update.reset(); setProfile(null); }}>Cancel</Button>
          </div>
        </form>
      ) : <Button size="sm" variant="outline" className="self-start" onClick={() => { update.reset(); setProfile({ name: d.name, phone: d.phone ?? "", note: d.note ?? "" }); }}>Edit profile</Button>)}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-sunken p-3">
          <p className="text-xs text-muted-foreground">Owes</p>
          <p className={cn("text-xl font-extrabold tabular-nums", d.balance > 0 && "text-warning")}>{le(d.balance)}</p>
        </div>
        <div className="rounded-lg bg-sunken p-3">
          <p className="text-xs text-muted-foreground">Credit available</p>
          <p className="text-xl font-extrabold tabular-nums">{d.creditLimit > 0 ? le(available) : "None"}</p>
        </div>
      </div>

      {d.balance > 0 && (
        <form className="flex flex-col gap-3 border-t border-border pt-4" onSubmit={submitPay}>
          <p className="text-sm font-bold">Take a payment</p>
          <Segmented<"cash" | "mobile_money">
            label="Payment method"
            className="w-full"
            value={method}
            onChange={setMethod}
            options={[
              { value: "cash", label: "Cash" },
              { value: "mobile_money", label: "Mobile money" },
            ]}
          />
          <div className="flex gap-2">
            <input
              aria-label={`Payment amount in ${getCurrencyLabel()}`}
              className={cn(inputClass, "text-right tabular-nums")}
              inputMode="numeric"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d,]/g, ""))}
            />
            <Button variant="outline" className="h-11" onClick={() => setAmount(String(d.balance))}>
              All
            </Button>
          </div>
          {amountNum > d.balance && <p className="text-xs text-danger">That is more than {d.name} owes.</p>}
          <ErrorText error={pay.error} />
          {paid && <output className="block rounded-lg bg-success-soft px-3 py-2 text-[13px] text-success">{paid}</output>}
          <Button type="submit" disabled={amountNum <= 0 || amountNum > d.balance || pay.isPending}>
            {pay.isPending && <Spinner />} Record payment {amountNum > 0 ? le(amountNum) : ""}
          </Button>
        </form>
      )}
      {d.balance <= 0 && paid && <output className="block rounded-lg bg-success-soft px-3 py-2 text-[13px] text-success">{paid}</output>}

      {isAdmin && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <p className="text-sm font-bold">Credit limit</p>
          <div className="flex gap-2">
            <input
              aria-label={`Credit limit in ${getCurrencyLabel()}`}
              className={cn(inputClass, "text-right tabular-nums")}
              inputMode="numeric"
              value={limit ?? String(d.creditLimit)}
              onChange={(e) => setLimit(e.target.value.replace(/[^\d,]/g, ""))}
            />
            <Button
              className="h-11"
              disabled={limit === null || parseAmount(limit) === d.creditLimit || update.isPending}
              onClick={() => update.mutate({ id: d.id, creditLimit: parseAmount(limit ?? "0") }, { onSuccess: () => setLimit(null) })}
            >
              {update.isPending && <Spinner />} Save
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">0 means no tab. Lowering it below what they owe blocks new credit until they pay.</p>
          <ErrorText error={update.error} />
        </div>
      )}

      <div className="border-t border-border pt-4">
        <p className="mb-2 text-sm font-bold">Tab history</p>
        {d.ledger.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Nothing on the tab yet.</p>
        ) : (
          <ul className="flex max-h-[320px] flex-col divide-y divide-border overflow-y-auto text-[13px]">
            {d.ledger.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.type === "charge" ? (l.note ?? "Sale on tab") : `Paid by ${l.method === "mobile_money" ? "mobile money" : "cash"}`}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {dateTime(l.createdAt)} · {l.userName}
                  </p>
                </div>
                <span className={cn("shrink-0 font-semibold tabular-nums", l.amount < 0 ? "text-success" : "text-warning")}>
                  {l.amount < 0 ? `-${le(-l.amount)}` : `+${le(l.amount)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isAdmin && (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <ErrorText error={deactivate.error} />
          <Button
            variant="danger"
            className="self-start"
            disabled={deactivate.isPending}
            onClick={() => {
              if (window.confirm(`Remove ${d.name}? Their history is kept.`)) deactivate.mutate({ id: d.id }, { onSuccess: onClose });
            }}
          >
            <Trash2 className="size-4" /> Remove customer
          </Button>
        </div>
      )}
    </Card>
  );
}
