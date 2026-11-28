/** Currency label shown before amounts. Set once from shop settings (AppShell). */
let currencyLabel = "Le";

export function setCurrencyLabel(label: string | null | undefined) {
  currencyLabel = label?.trim() || "Le";
}

export const getCurrencyLabel = () => currencyLabel;

/** Whole Leones, e.g. 12500 -> "Le 12,500". */
export const le = (n: number) => `${currencyLabel} ${Math.round(n).toLocaleString("en-GB")}`;

export const signedLe = (n: number) => (n > 0 ? `+${le(n)}` : n < 0 ? `-${le(Math.abs(n))}` : le(0));

export const dateTime = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" });

export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** Today's shop day (Freetown is UTC+0). */
export const todayKey = () => new Date().toISOString().slice(0, 10);

export const daysAgoKey = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

/** Parses a typed money amount ("12,500" -> 12500). */
export const parseAmount = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;

export const methodLabel = (m: string) => (m === "cash" ? "Cash" : m === "mobile_money" ? "Mobile money" : m === "credit" ? "On tab" : m);

const EXPENSE_LABELS: Record<string, string> = {
  rent: "Rent",
  fuel: "Fuel",
  transport: "Transport",
  wages: "Wages",
  utilities: "Utilities",
  repairs: "Repairs",
  other: "Other",
};

export const categoryLabel = (c: string) => EXPENSE_LABELS[c] ?? c;
