/* Formatting for the practice demo. Europe/Dublin, euro, Irish date order. */

export const TODAY = "2026-11-30";
export const SCENARIO_START = 9 * 60 + 40;

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (dt: Date) => dt.toISOString().slice(0, 10);

export function addDays(date: string, n: number): string {
  const dt = parse(date);
  dt.setUTCDate(dt.getUTCDate() + n);
  return iso(dt);
}

/** Same day of the month, n months on (clamped to the month's last day). */
export function addMonths(date: string, n: number): string {
  const dt = parse(date);
  const day = dt.getUTCDate();
  dt.setUTCDate(1);
  dt.setUTCMonth(dt.getUTCMonth() + n);
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(day, last));
  return iso(dt);
}

export function weekday(date: string): number {
  return parse(date).getUTCDay();
}

/** The next n working days (Mon to Fri) starting at date, date included when it is one. */
export function workingDays(date: string, n: number): string[] {
  const out: string[] = [];
  let d = date;
  while (out.length < n) {
    const w = weekday(d);
    if (w !== 0 && w !== 6) out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
}

export const hhmm = (min: number) => String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");

/** "Mon 30 Nov" */
export const fmtDay = (date: string) => {
  const dt = parse(date);
  // The year only shows when it isn't the scenario year (recalls a year out, say).
  return DAY[dt.getUTCDay()] + " " + dt.getUTCDate() + " " + MON[dt.getUTCMonth()] + (dt.getUTCFullYear() !== parse(TODAY).getUTCFullYear() ? " " + dt.getUTCFullYear() : "");
};

/** "Today", "Tomorrow" or "Tue 1 Dec", relative to the scenario day */
export const relDay = (date: string, today = TODAY) => {
  const n = daysBetween(today, date);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return fmtDay(date);
};

/** "Mon 30 Nov, 09:40" */
export const stamp = (date: string, at: number) => fmtDay(date) + ", " + hhmm(at);

export const eur = (n: number, cents = false) =>
  (n < 0 ? "−€" : "€") +
  Math.abs(n).toLocaleString("en-IE", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });

export const pct = (num: number, den: number, dp = 1) => (den ? ((num / den) * 100).toFixed(dp) + "%" : "Unavailable");

export const plural = (n: number, one: string, many = one + "s") => n + " " + (n === 1 ? one : many);
