const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const plain = new Intl.NumberFormat("en-IN");

export const money = (n) => rupees.format(n ?? 0);
export const number = (n) => plain.format(n ?? 0);
export const signed = (n) => (n > 0 ? `+${number(n)}` : number(n));
export const dateTime = (s) =>
  new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const rupeesWhole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const moneyWhole = (n) => rupeesWhole.format(n ?? 0);

// percent(1, 3) → "33%". A tiny non-zero share shows as "<1%" rather than "0%".
export function percent(part, whole) {
  if (!whole) return "0%";
  const p = (part / whole) * 100;
  return p > 0 && p < 1 ? "<1%" : `${Math.round(p)}%`;
}

const relative = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
// "just now", "5 minutes ago", "3 hours ago", "yesterday"; older than a week shows the date.
export function timeAgo(s) {
  const seconds = (new Date(s) - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 45) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 7 * 86400) return relative.format(Math.round(seconds / 86400), "day");
  return new Date(s).toLocaleDateString("en-IN", { dateStyle: "medium" });
}

// Local calendar day, e.g. "2026-12-07", for grouping by day.
export const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shortDay = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const weekdayDay = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

// The API and the database count a product as low when stock < min_stock.
export const isLow = (p) => p.min_stock > 0 && p.stock < p.min_stock;
