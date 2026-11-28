import * as React from "react";
import { Save } from "lucide-react";
import { useLoadPractice, usePracticeStatus } from "../queries/practice";
import { useSettings, useUpdateSettings } from "../queries/settings";
import { PageHeader, Card, CardTitle, Button, Field, inputClass, ErrorText, LoadError, Skeleton, Spinner, useDelayed } from "../components/ui/kit";
import { ReceiptView } from "../components/receipt";
import { dateTime } from "../lib/money";
import { cn } from "@/lib/utils";

type Settings = NonNullable<ReturnType<typeof useSettings>["data"]>;

export default function SettingsPage() {
  const settings = useSettings();
  const showSkeleton = useDelayed(settings.isLoading);
  return (
    <>
      <PageHeader title="Settings" subtitle="Shop details printed on receipts, and the limits staff work within." />
      {settings.isError ? (
        <LoadError error={settings.error} what="Settings" onRetry={() => settings.refetch()} />
      ) : settings.data ? (
        <SettingsForm key={settings.data.updatedAt ?? 0} initial={settings.data} />
      ) : showSkeleton ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : null}
      <PracticeCard />
    </>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const update = useUpdateSettings();
  const [shopName, setShopName] = React.useState(initial.shopName);
  const [address, setAddress] = React.useState(initial.address ?? "");
  const [phone, setPhone] = React.useState(initial.phone ?? "");
  const [email, setEmail] = React.useState(initial.businessEmail ?? "");
  const [website, setWebsite] = React.useState(initial.website ?? "");
  const [storeCode, setStoreCode] = React.useState(initial.storeCode ?? "");
  const [taxId, setTaxId] = React.useState(initial.taxId ?? "");
  const [registrationNo, setRegistrationNo] = React.useState(initial.registrationNo ?? "");
  const [header, setHeader] = React.useState(initial.receiptHeader ?? "");
  const [logo, setLogo] = React.useState<string | null>(initial.logoDataUrl ?? null);
  const [logoError, setLogoError] = React.useState("");
  const [footer, setFooter] = React.useState(initial.receiptFooter ?? "");
  const [currency, setCurrency] = React.useState(initial.currencyLabel);
  const [maxPct, setMaxPct] = React.useState(String(initial.cashierMaxDiscountPct));
  const [saved, setSaved] = React.useState(false);

  const pct = Math.min(100, Math.max(0, Number(maxPct) || 0));
  const dirty =
    email !== (initial.businessEmail ?? "") || website !== (initial.website ?? "") ||
    storeCode !== (initial.storeCode ?? "") || header !== (initial.receiptHeader ?? "") ||
    taxId !== (initial.taxId ?? "") || registrationNo !== (initial.registrationNo ?? "") || logo !== (initial.logoDataUrl ?? null) ||
    shopName !== initial.shopName ||
    address !== (initial.address ?? "") ||
    phone !== (initial.phone ?? "") ||
    footer !== (initial.receiptFooter ?? "") ||
    currency !== initial.currencyLabel ||
    pct !== initial.cashierMaxDiscountPct;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    update.mutate(
      {
        shopName: shopName.trim(),
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        businessEmail: email.trim() || null, website: website.trim() || null,
        storeCode: storeCode.trim() || null, receiptHeader: header.trim() || null,
        taxId: taxId.trim() || null, registrationNo: registrationNo.trim() || null, logoDataUrl: logo,
        receiptFooter: footer.trim() || undefined,
        currencyLabel: currency.trim(),
        cashierMaxDiscountPct: pct,
      },
      { onSuccess: () => setSaved(true) },
    );
  }

  function pickLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setLogoError("Use a PNG, JPEG or WebP image."); return; }
    if (file.size > 300_000) { setLogoError("Logo must be under 300 KB. Resize it and try again."); return; }
    const reader = new FileReader();
    reader.onload = () => { setLogo(String(reader.result)); setLogoError(""); setSaved(false); };
    reader.readAsDataURL(file);
  }

  const now = React.useMemo(() => Date.now(), []);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={submit} className="flex flex-col gap-6">
        <Card>
          <CardTitle>Shop details</CardTitle>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Shop name">
              <input aria-label="Shop name" className={inputClass} maxLength={60} required value={shopName} onChange={(e) => setShopName(e.target.value)} />
            </Field>
            <Field label="Phone">
              <input aria-label="Shop phone" className={inputClass} maxLength={30} placeholder="+232 ..." value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <div className="col-span-2">
              <Field label="Address">
                <input aria-label="Shop address" className={inputClass} maxLength={160} placeholder="e.g. 12 Kissy Road, Freetown" value={address} onChange={(e) => setAddress(e.target.value)} />
              </Field>
            </div>
            <Field label="Business email"><input aria-label="Business email" className={inputClass} type="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label="Business website"><input aria-label="Business website" className={inputClass} type="url" placeholder="https://example.com" maxLength={120} value={website} onChange={(e) => setWebsite(e.target.value)} /></Field>
            <Field label="Store code" hint="Optional branch label, e.g. FT-01."><input aria-label="Store code" className={inputClass} maxLength={16} pattern="[A-Za-z0-9\-]+" value={storeCode} onChange={(e) => setStoreCode(e.target.value.toUpperCase())} /></Field>
            <Field label="TIN" hint="Tax identification number. Printed on every receipt."><input aria-label="TIN" className={inputClass} maxLength={30} value={taxId} onChange={(e) => setTaxId(e.target.value)} /></Field>
            <Field label="Business logo" hint="PNG, JPEG or WebP, under 300 KB. Printed at the top of every receipt.">
              <div className="flex items-center gap-4">
                {logo ? <img src={logo} alt="Current logo" className="size-16 rounded-md border border-border-soft bg-white object-contain p-1" /> : <div className="grid size-16 place-items-center rounded-md border border-dashed border-border text-xs text-muted-foreground">No logo</div>}
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm hover:bg-muted">
                    {logo ? "Replace logo" : "Upload logo"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickLogo} aria-label="Upload business logo" />
                  </label>
                  {logo && <button type="button" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground" onClick={() => { setLogo(null); setSaved(false); }}>Remove</button>}
                </div>
              </div>
              {logoError && <ErrorText error={new Error(logoError)} />}
            </Field>
            <Field label="Registration number" hint="Business registration number. Printed on every receipt."><input aria-label="Registration number" className={inputClass} maxLength={30} value={registrationNo} onChange={(e) => setRegistrationNo(e.target.value)} /></Field>
            <Field label="Receipt header"><input aria-label="Receipt header" className={inputClass} maxLength={120} value={header} onChange={(e) => setHeader(e.target.value)} /></Field>
            <div className="col-span-2">
              <Field label="Receipt footer" hint="Printed at the bottom of every receipt.">
                <input aria-label="Receipt footer" className={inputClass} maxLength={160} placeholder="Thank you for shopping with us" value={footer} onChange={(e) => setFooter(e.target.value)} />
              </Field>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle>Money and limits</CardTitle>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Currency label" hint="Shown before every amount, e.g. Le or SLE.">
              <input aria-label="Currency label" className={inputClass} maxLength={6} required value={currency} onChange={(e) => setCurrency(e.target.value)} />
            </Field>
            <Field label="Cashier discount limit (%)" hint="The most a cashier can take off a sale. Admins have no limit.">
              <input
                aria-label="Cashier discount limit"
                inputMode="numeric"
                className={cn(inputClass, "tabular-nums")}
                value={maxPct}
                onChange={(e) => setMaxPct(e.target.value.replace(/[^\d]/g, "").slice(0, 3))}
              />
            </Field>
          </div>
        </Card>

        <ErrorText error={update.error} />
        <div className="flex items-center gap-4">
          <Button type="submit" size="lg" disabled={!dirty || update.isPending || shopName.trim().length < 2 || !currency.trim()}>
            {update.isPending ? <Spinner /> : <Save className="size-4" />} Save settings
          </Button>
          {saved && !dirty && <p className="text-[13px] text-success">Saved.</p>}
          {initial.updatedAt ? <p className="text-xs text-muted-foreground">Last changed {dateTime(initial.updatedAt)}</p> : null}
        </div>
      </form>

      <div className="sticky top-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">Receipt preview</p>
        <ReceiptView
          preview={{ shopName: shopName || "Shop name", address, phone, receiptFooter: footer, receiptHeader: header, businessEmail: email, website, storeCode, taxId, registrationNo, currencyLabel: currency}}
          sale={{
            receiptNo: "R-0001",
            createdAt: now,
            cashierName: "Cashier",
            customerName: null,
            paymentMethod: "cash",
            subtotal: 27000,
            discount: 2000,
            total: 25000,
            amountTendered: 30000,
            change: 5000,
            items: [
              { id: "a", productName: "Rice 1kg", qty: 2, unitPrice: 9000, discount: 0, lineTotal: 18000 },
              { id: "b", productName: "Palm oil 1L", qty: 1, unitPrice: 9000, discount: 2000, lineTotal: 7000 },
            ],
          }}
        />
      </div>
    </div>
  );
}

function PracticeCard() {
  const status = usePracticeStatus();
  const load = useLoadPractice();
  const [acknowledged, setAcknowledged] = React.useState(false);
  if (!status.data?.available) return null;
  return <Card className="mt-6 max-w-3xl">
    <CardTitle>Practice shop · local only</CardTitle>
    <p className="mb-3 text-sm text-muted-foreground">Load fictional data into a separate training installation: 10 suppliers, 20 expenses, 25 customers, seven stocktakes, an open order, and 18 inactive cashiers (19 accounts including you). This affects the training reports and cannot be undone from Settings.</p>
    <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" aria-label="This is a practice database, not a live shop" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} /> This is a practice database, not a live shop.</label>
    <Button variant="outline" disabled={!acknowledged || load.isPending || !!load.data} onClick={() => load.mutate()}>{load.isPending ? "Loading practice shop…" : "Load practice shop"}</Button>
    <ErrorText error={load.error} />
    {load.data && <output className="mt-2 block text-sm text-success">{load.data.alreadyLoaded ? "Practice shop was already loaded." : "Practice shop is ready."}</output>}
  </Card>;
}
