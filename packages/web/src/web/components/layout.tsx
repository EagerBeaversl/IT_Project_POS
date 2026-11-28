import * as React from "react";
import { Link, useLocation } from "wouter";
import {
  ShoppingCart,
  Package,
  Boxes,
  PackagePlus,
  Wallet,
  BarChart3,
  Users,
  LogOut,
  Monitor,
  Sun,
  Moon,
  ReceiptText,
  Contact,
  Truck,
  ClipboardList,
  ClipboardCheck,
  HandCoins,
  TrendingUp,
  History,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogout } from "../queries/auth";
import { useSettings } from "../queries/settings";
import { setCurrencyLabel } from "../lib/money";
import { useTheme, type ThemePref } from "./provider";

type User = { id: string; fullName: string; role: "admin" | "cashier" };

const groups = [
  {
    label: "Counter",
    admin: false,
    items: [
      { href: "/sales", label: "Sales", icon: ShoppingCart },
      { href: "/receipts", label: "Receipts", icon: ReceiptText },
      { href: "/customers", label: "Customers", icon: Contact },
      { href: "/stock", label: "Stock", icon: Boxes },
      { href: "/cashup", label: "Cash-up", icon: Wallet },
    ],
  },
  {
    label: "Buying",
    admin: true,
    items: [
      { href: "/restock", label: "Restock Center", icon: PackagePlus },
      { href: "/suppliers", label: "Suppliers", icon: Truck },
      { href: "/purchases", label: "Purchase orders", icon: ClipboardList },
      { href: "/stocktake", label: "Stocktake", icon: ClipboardCheck },
    ],
  },
  {
    label: "Owner",
    admin: true,
    items: [
      { href: "/products", label: "Products", icon: Package },
      { href: "/expenses", label: "Expenses", icon: HandCoins },
      { href: "/reports", label: "Reports", icon: BarChart3 },
      { href: "/profit", label: "Profit & loss", icon: TrendingUp },
      { href: "/staff", label: "Staff", icon: Users },
      { href: "/audit", label: "Audit log", icon: History },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const themeOptions: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Dark", icon: Moon },
];

export function AppShell({ user, children }: { user: User; children: React.ReactNode }) {
  const [location] = useLocation();
  const logout = useLogout();
  const { pref, setPref } = useTheme();
  const settings = useSettings();
  const currency = settings.data?.currencyLabel ?? "Le";
  // Set before children render so every amount uses the shop's label.
  setCurrencyLabel(currency);
  const visible = groups.filter((g) => !g.admin || user.role === "admin");
  const initials = user.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-[var(--shadow-float)]"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col border-r-2 border-border bg-sunken px-3 py-5">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="grid size-9 place-items-center rounded-lg bg-accent text-base font-extrabold text-accent-foreground">F</div>
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold leading-tight tracking-tight">FreetownPOS</p>
            <p className="truncate text-[12px] leading-tight text-muted-foreground">{settings.data?.shopName ?? "Provisions shop"}</p>
          </div>
        </div>

        <nav aria-label="Main" className="-mx-1 flex flex-1 flex-col gap-4 overflow-y-auto px-1 pb-4">
          {visible.map((g) => (
            <div key={g.label} className="flex flex-col gap-0.5">
              {user.role === "admin" && (
                <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground/80">{g.label}</p>
              )}
              {g.items.map((item) => {
                const active = location === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "fp-pressable flex h-9 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-semibold",
                      active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-surface hover:text-foreground",
                    )}
                  >
                    <Icon className="size-[18px]" strokeWidth={2.25} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-3 border-t-2 border-border pt-4">
          <div className="flex items-center gap-2.5 px-2">
            <div aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-extrabold text-accent-foreground">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{user.fullName}</p>
              <p className="text-xs font-semibold capitalize text-muted-foreground">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={() => logout.mutate({})}
              disabled={logout.isPending}
              aria-label="Sign out"
              title="Sign out"
              className="fp-pressable grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-50"
            >
              <LogOut className="size-4" strokeWidth={1.75} />
            </button>
          </div>
          <fieldset aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-lg bg-sunken p-1">
            {themeOptions.map((o) => {
              const active = pref === o.value;
              const Icon = o.icon;
              return (
                <button
                  key={o.value}
                  type="button"

                  aria-pressed={active}
                  aria-label={`${o.label} theme`}
                  title={`${o.label} theme`}
                  onClick={() => setPref(o.value)}
                  className={cn(
                    "fp-pressable flex h-7 items-center justify-center rounded-md",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={1.75} />
                </button>
              );
            })}
          </fieldset>
        </div>
      </aside>

      <main id="main" className="min-w-0 flex-1 px-10 py-10">
        <div key={`${location}:${currency}`} className="fp-reveal mx-auto max-w-[1200px]">
          {children}
        </div>
      </main>
    </div>
  );
}

