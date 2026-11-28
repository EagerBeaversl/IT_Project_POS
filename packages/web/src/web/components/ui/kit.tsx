import * as React from "react";
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------- Layout ---------- */

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-foreground pb-5">
      <div className="min-w-0">
        <h1 className="text-[32px] leading-none font-extrabold tracking-[-0.03em] text-foreground">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </header>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={cn("rounded-xl border border-border-soft bg-surface p-5", className)}
    >
      {children}
    </section>
  );
}

export function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("mb-4 text-base font-bold uppercase tracking-[0.06em] text-foreground", className)}>{children}</h2>;
}

/* ---------- Controls ---------- */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "outline" | "ghost" | "danger";
  size?: "md" | "lg" | "sm" | "icon";
};

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: BtnProps) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        "fp-pressable inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-lg font-bold whitespace-nowrap",
        "disabled:pointer-events-none disabled:opacity-45",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-9 px-4 text-sm",
        size === "lg" && "h-11 px-5 text-[15px]",
        size === "icon" && "size-9",
        (variant === "primary" || variant === "accent") && "bg-accent text-accent-foreground hover:brightness-95 dark:hover:brightness-110",
        variant === "outline" && "border-2 border-foreground bg-transparent text-foreground hover:bg-foreground hover:text-background",
        variant === "ghost" && "text-muted-foreground hover:bg-surface hover:text-foreground",
        variant === "danger" && "text-danger hover:bg-danger-soft",
        className,
      )}
    />
  );
}

export const inputClass =
  "h-11 w-full rounded-lg border-2 border-border bg-sunken px-3 text-[15px] text-foreground placeholder:text-muted-foreground transition-[border-color] duration-150 focus:border-ring focus:outline-none disabled:opacity-50";

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <fieldset aria-label={label} className={cn("inline-flex rounded-lg bg-sunken p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "fp-pressable h-8 flex-1 whitespace-nowrap rounded-md px-3 text-[13px] font-medium",
              active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </fieldset>
  );
}

/* ---------- Status ---------- */

export function Badge({ tone, children }: { tone: "ok" | "low" | "out" | "neutral"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums",
        tone === "ok" && "bg-success-soft text-success",
        tone === "low" && "bg-warning-soft text-warning",
        tone === "out" && "bg-danger-soft text-danger",
        tone === "neutral" && "bg-sunken text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function stockTone(stock: number, reorder: number): "ok" | "low" | "out" {
  if (stock <= 0) return "out";
  if (stock <= reorder) return "low";
  return "ok";
}

/* ---------- States ---------- */

export function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Check the connection and try again.";
}

/** Inline error for a failed action (form submit, save). */
export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-[13px] text-danger">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <p>{errorMessage(error)}</p>
    </div>
  );
}

/** Full block for a failed load, with retry. */
export function LoadError({ error, onRetry, what = "This data" }: { error: unknown; onRetry?: () => void; what?: string }) {
  return (
    <Card className="flex flex-col items-start gap-3">
      <div className="flex items-center gap-2 text-danger">
        <AlertTriangle className="size-4" />
        <p className="text-sm font-medium">{what} could not be loaded.</p>
      </div>
      <p className="text-[13px] text-muted-foreground">{errorMessage(error)}</p>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RotateCcw className="size-3.5" /> Try again
        </Button>
      )}
    </Card>
  );
}

export function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 py-8">
      <p className="text-sm text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

/** Returns true only after `ms` of waiting, so fast loads never flash a skeleton. */
export function useDelayed(active: boolean, ms = 150) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    if (!active) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), ms);
    return () => clearTimeout(t);
  }, [active, ms]);
  return show;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("fp-skeleton", className)} />;
}

/** Shape-matched loading placeholder for a table or list. */
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <output aria-label="Loading" className="flex flex-col gap-3 p-5">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 w-[80%]" />
          ))}
        </div>
      ))}
    </output>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cn("size-4 animate-spin", className)} />;
}

/* ---------- Data display ---------- */

export function Stat({ label, value, accent, tone, hint }: { label: string; value: string; accent?: boolean; tone?: "ok" | "bad"; hint?: string }) {
  return (
    <Card className={cn(accent && "border-accent bg-accent text-accent-foreground")}>
      <p className={cn("text-xs font-bold uppercase tracking-[0.06em]", accent ? "text-accent-foreground" : "text-muted-foreground")}>{label}</p>
      <p
        className={cn(
          "mt-2 text-[26px] font-extrabold tracking-[-0.02em] tabular-nums",
          accent ? "text-accent-foreground" : "text-foreground",
          tone === "ok" && "text-success",
          tone === "bad" && "text-danger",
        )}
      >
        {value}
      </p>
      {hint && <p className={cn("mt-1 text-xs", accent ? "text-accent-foreground/80" : "text-muted-foreground")}>{hint}</p>}
    </Card>
  );
}

export const theadRow = "bg-sunken text-left text-[12px] font-medium text-muted-foreground";
export const tbodyRow = "border-t border-border hover:bg-sunken/60";

/** Clickable table row with keyboard support. */
export function rowProps(onSelect: () => void, selected: boolean, label: string) {
  return {
    tabIndex: 0,
    "aria-label": label,
    "aria-selected": selected,
    onClick: onSelect,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect();
      }
    },
    className: cn("cursor-pointer border-t border-border outline-none hover:bg-sunken/60 focus-visible:bg-sunken", selected && "bg-accent/15 hover:bg-accent/20"),
  };
}
