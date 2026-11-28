import * as React from "react";
import { useStaff, useCreateStaff, useSetStaffActive, useEditStaff, useMe } from "../queries/auth";
import { PageHeader, Card, CardTitle, Button, Field, inputClass, ErrorText, LoadError, Badge, Empty, TableSkeleton, Spinner, useDelayed } from "../components/ui/kit";
import { cn } from "@/lib/utils";

export default function StaffPage() {
  const staff = useStaff();
  const me = useMe();
  const { update, remove } = useEditStaff();
  const [editing, setEditing] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const self = editing !== null && editing === me.data?.id;
  const create = useCreateStaff();
  const setActive = useSetStaffActive();
  const showSkeleton = useDelayed(staff.isLoading);
  const [form, setForm] = React.useState({ username: "", fullName: "", role: "cashier" as "admin" | "cashier", pin: "", password: "" });

  const busy = create.isPending || update.isPending || remove.isPending || setActive.isPending;
  const rows = (staff.data ?? []).filter((u) => `${u.fullName} ${u.username} ${u.role}`.toLowerCase().includes(search.trim().toLowerCase()));
  function reset() {
    setEditing(null);
    setForm({ username: "", fullName: "", role: "cashier", pin: "", password: "" });
    update.reset();
    create.reset();
  }

  return (
    <>
      <PageHeader title="Staff" subtitle="Each person signs in with their own account, so every sale has a name on it." />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
        <Card className="min-w-0 p-0">
          <div className="border-b border-border p-4"><input aria-label="Search staff" placeholder="Name, username or role" className={inputClass} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          {staff.isError ? (
            <div className="p-5">
              <LoadError error={staff.error} what="Staff accounts" onRetry={() => staff.refetch()} />
            </div>
          ) : showSkeleton || (staff.isLoading && !staff.data) ? (
            <TableSkeleton rows={3} cols={4} />
          ) : rows.length === 0 ? (
            <div className="px-5">
              <Empty text="No staff accounts match." />
            </div>
          ) : (
            <div className="overflow-x-auto"><table className="w-full text-[13px]">
              <thead>
                <tr className="bg-sunken text-left text-[12px] font-medium text-muted-foreground">
                  <th className="px-5 py-2.5 font-medium">Name</th>
                  <th className="py-2.5 font-medium">Username</th>
                  <th className="py-2.5 font-medium">Role</th>
                  <th className="py-2.5 font-medium">Status</th>
                  <th className="py-2.5 pr-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id} className="border-t border-border hover:bg-sunken/60">
                    <td className="px-5 py-3 font-medium">{u.fullName}</td>
                    <td className="py-3 text-muted-foreground">{u.username}</td>
                    <td className="py-3 capitalize">{u.role}</td>
                    <td className="py-3">
                      <Badge tone={u.active ? "ok" : "neutral"}>{u.active ? "Active" : "Disabled"}</Badge>
                    </td>
                    <td className="py-3 pr-5 text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                      <Button size="sm" variant="ghost" aria-label={`Edit ${u.fullName}`} disabled={busy} onClick={() => {
                        reset(); setEditing(u.id);
                        setForm({ fullName: u.fullName, username: u.username, role: u.role, pin: "", password: "" });
                      }}>Edit</Button>
                      {u.id !== me.data?.id && <Button
                        size="sm"
                        variant="outline"
                        aria-label={`${u.active ? "Disable" : "Enable"} ${u.fullName}`}
                        disabled={busy}
                        onClick={() => setActive.mutate({ id: u.id, active: !u.active })}
                      >
                        {u.active ? "Disable" : "Enable"}
                      </Button>}
                      {u.id !== me.data?.id && !u.hasActivity && <Button size="sm" variant="danger" aria-label={`Delete ${u.fullName}`} disabled={busy} onClick={() => {
                        if (window.confirm(`Permanently delete the unused account for ${u.fullName}?`)) remove.mutate({ id: u.id }, { onSuccess: () => { if (editing === u.id) reset(); } });
                      }}>Delete</Button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
          <div className="px-5 pb-4">
            <ErrorText error={setActive.error ?? remove.error} />
            <p className="pt-3 text-xs text-muted-foreground">Only unused accounts can be deleted. Disable accounts with activity to keep their history.</p>
          </div>
        </Card>

        <Card className="sticky top-8">
          <CardTitle>{editing ? "Edit staff account" : "Add a staff account"}</CardTitle>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              const payload = { ...form, password: form.password || undefined, pin: form.pin || undefined };
              if (editing) update.mutate({ ...payload, id: editing }, { onSuccess: reset });
              else if (payload.pin) create.mutate({ ...payload, pin: payload.pin }, { onSuccess: reset });
            }}
          >
            <Field label="Full name">
              <input aria-label="Full name" className={inputClass} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Username" hint="3 to 32 characters, no spaces">
              <input aria-label="Username" className={inputClass} required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "") })} />
            </Field>
            <Field label="Role">
              <select aria-label="Role" disabled={self} className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "cashier" })}>
                <option value="cashier">Cashier (sell, stock, cash-up)</option>
                <option value="admin">Admin (everything)</option>
              </select>
            </Field>
            <Field label={editing ? "New PIN (optional)" : "PIN"} hint={editing ? "Leave blank to keep the current PIN. Four digits." : "Four digits. Used to sign in at the till."}>
              <input aria-label={editing ? "New PIN" : "PIN"} className={inputClass} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="off" required={!editing} value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
            </Field>
            {!self && <Field label={editing ? "Reset password (optional)" : "Password (optional)"} hint={editing ? "Leave blank to keep their password. Saving signs them out." : "Only for signing in with a password. At least 6 characters."}>
              <input aria-label={editing ? "Reset password" : "Password"} className={inputClass} type="password" autoComplete="new-password" minLength={6} maxLength={128} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>}
            <ErrorText error={create.error ?? update.error} />
            <Button type="submit" disabled={busy} className={cn("w-full")}>
              {create.isPending || update.isPending ? (
                <>
                  <Spinner /> Saving
                </>
              ) : (
                editing ? "Save staff changes" : "Create account"
              )}
            </Button>
            {editing && <Button type="button" variant="outline" disabled={busy} onClick={reset}>Cancel</Button>}
          </form>
        </Card>
      </div>
    </>
  );
}
