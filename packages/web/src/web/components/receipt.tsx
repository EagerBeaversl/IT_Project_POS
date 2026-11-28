import { Printer } from "lucide-react";
import { useSettings } from "../queries/settings";
import { le, dateTime, methodLabel } from "../lib/money";
import { Button } from "./ui/kit";
import { cn } from "@/lib/utils";

export type ReceiptSale = {
  receiptNo: string;
  createdAt: number;
  paymentMethod: "cash" | "mobile_money" | "credit";
  subtotal: number;
  discount: number;
  total: number;
  amountTendered: number;
  change: number;
  cashierName: string;
  customerName: string | null;
  items: { id: string; productName: string; qty: number; unitPrice: number; discount: number; lineTotal: number }[];
};

/**
 * A receipt as the customer sees it. Wrapped in .fp-print so that window.print()
 * prints only this block (see @media print in styles.css).
 */
export type ReceiptShop = { shopName: string; address?: string | null; phone?: string | null; receiptFooter?: string | null; receiptHeader?: string | null; businessEmail?: string | null; website?: string | null; storeCode?: string | null; taxId?: string | null; registrationNo?: string | null; logoDataUrl?: string | null; currencyLabel?: string | null };

export function ReceiptView({ sale, className, preview }: { sale: ReceiptSale; className?: string; preview?: ReceiptShop }) {
  const settings = useSettings();
  const s: ReceiptShop | undefined = preview ?? settings.data;
  const money = (n: number) => s?.currencyLabel ? `${s.currencyLabel} ${Math.round(n).toLocaleString("en-GB")}` : le(n);
  const lineDiscounts = sale.items.reduce((n, i) => n + i.discount, 0);
  const saleDiscount = sale.discount - lineDiscounts;

  return (
    <div className={cn("fp-print rounded-xl border border-border-soft bg-surface p-6 text-sm", className)} aria-label={`Receipt ${sale.receiptNo}`}>
      <div className="border-b border-dashed border-border pb-4 text-center">
        {s?.logoDataUrl && <img src={s.logoDataUrl} alt="" className="mx-auto mb-2 max-h-16 max-w-[160px] object-contain" />}
        <p className="text-[17px] font-extrabold tracking-tight">{s?.shopName ?? "FreetownPOS"}</p>
        {s?.receiptHeader && <p className="break-words text-xs font-semibold">{s.receiptHeader}</p>}
        {s?.storeCode && <p className="text-xs text-muted-foreground">Store {s.storeCode}</p>}
        {s?.businessEmail && <p className="break-all text-xs text-muted-foreground">{s.businessEmail}</p>}
        {s?.website && <p className="break-all text-xs text-muted-foreground">{s.website}</p>}
        {s?.address && <p className="text-xs text-muted-foreground">{s.address}</p>}
        {s?.taxId && <p className="text-xs text-muted-foreground">TIN {s.taxId}</p>}
        {s?.registrationNo && <p className="text-xs text-muted-foreground">Reg. No. {s.registrationNo}</p>}
        {s?.phone && <p className="text-xs text-muted-foreground">Tel {s.phone}</p>}
      </div>
      <div className="grid grid-cols-2 gap-y-1 border-b border-dashed border-border py-3 text-xs">
        <span className="text-muted-foreground">Receipt</span>
        <span className="text-right font-semibold">{sale.receiptNo}</span>
        <span className="text-muted-foreground">Date</span>
        <span className="text-right tabular-nums">{dateTime(sale.createdAt)}</span>
        <span className="text-muted-foreground">Served by</span>
        <span className="text-right">{sale.cashierName}</span>
        {sale.customerName && (
          <>
            <span className="text-muted-foreground">Customer</span>
            <span className="text-right">{sale.customerName}</span>
          </>
        )}
      </div>
      <ul className="divide-y divide-border-soft py-1">
        {sale.items.map((i) => (
          <li key={i.id} className="py-2">
            <div className="flex justify-between gap-3">
              <span className="min-w-0">
                <span className="tabular-nums text-muted-foreground">{i.qty} ×</span> {i.productName}
              </span>
              <span className="tabular-nums">{money(i.qty * i.unitPrice)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span className="tabular-nums">@ {money(i.unitPrice)}</span>
              {i.discount > 0 && <span className="tabular-nums text-success">less {money(i.discount)}</span>}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 border-t border-dashed border-border pt-3">
        {sale.discount > 0 && (
          <>
            <Line label="Subtotal" value={money(sale.subtotal)} />
            {lineDiscounts > 0 && <Line label="Item discounts" value={`-${money(lineDiscounts)}`} />}
            {saleDiscount > 0 && <Line label="Sale discount" value={`-${money(saleDiscount)}`} />}
          </>
        )}
        <div className="flex items-baseline justify-between pt-1">
          <span className="font-semibold">Total</span>
          <span className="text-[24px] font-extrabold tracking-[-0.02em] tabular-nums">{money(sale.total)}</span>
        </div>
        <Line label="Paid by" value={methodLabel(sale.paymentMethod)} />
        {sale.paymentMethod === "cash" && (
          <>
            <Line label="Cash received" value={money(sale.amountTendered)} />
            <Line label="Change" value={money(sale.change)} strong />
          </>
        )}
        {sale.paymentMethod === "credit" && <Line label="Added to tab" value={money(sale.total)} strong />}
      </div>
      {s?.receiptFooter && <p className="mt-4 border-t border-dashed border-border pt-3 text-center text-xs text-muted-foreground">{s.receiptFooter}</p>}
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between text-[13px]", strong && "font-semibold")}>
      <span className={strong ? undefined : "text-muted-foreground"}>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

export function PrintButton({ className }: { className?: string }) {
  return (
    <Button variant="outline" className={className} onClick={() => window.print()} aria-label="Print receipt">
      <Printer className="size-4" /> Print
    </Button>
  );
}
