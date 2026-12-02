/* The practice KPI library. Leading indicators say what is about to happen; lagging
   results say what did. Each one carries its definition, period, denominator, source,
   freshness, an illustrative target, a trend and the rows behind it.
   Missing data is "Unavailable", never zero. Collections are not profit. */

import { CONFIRMED } from "./rules";
import { addDays, daysBetween, eur, fmtDay, hhmm, workingDays } from "./format";
import type { DentalState, KpiKind } from "./types";

export type DrillRow = { key: string; cells: string[]; patientId?: string; apptId?: string; page?: string; tone?: "ok" | "warn" | "bad" };
export type KpiValue = { value: number | null; num?: number; den?: number; display: string; note: string };
export type KpiDef = {
  id: string;
  label: string;
  kind: KpiKind;
  unit: "%" | "count" | "eur";
  better: "higher" | "lower";
  definition: string;
  period: string;
  denominator?: string;
  source: string;
  freshness: (s: DentalState) => string;
  /** what to do when it is off target */
  action: string;
  actionPage: string;
  compute: (s: DentalState) => KpiValue;
  /** eleven past points, oldest first; the twelfth is the live value */
  history: number[];
  cols: string[];
  drill: (s: DentalState) => DrillRow[];
  /** true when the drill rows are examples behind an aggregate, not every row */
  aggregate?: string;
};

const pname = (s: DentalState, id?: string) => s.patients.find((p) => p.id === id)?.name || "Unknown";
const tname = (s: DentalState, id?: string) => s.types.find((t) => t.id === id)?.short || "";
const sname = (s: DentalState, id?: string) => s.staff.find((t) => t.id === id)?.short || "";

export function chairMinutes(s: DentalState, dates: string[]) {
  const set = new Set(dates);
  const available = s.blocks.filter((b) => set.has(b.date)).reduce((t, b) => t + (b.end - b.start), 0);
  const booked = s.appointments.filter((a) => set.has(a.date) && CONFIRMED.has(a.status)).reduce((t, a) => t + (a.end - a.start), 0);
  return { booked, available };
}
const next7 = (s: DentalState) => workingDays(s.clock.date, 7).filter((d) => daysBetween(s.clock.date, d) < 7);

/* Fixed historical aggregates (to Fri 27 Nov). Labelled where they show. */
const HIST = {
  enquiries: { booked: 19, lost: 7, contacted: 27, total: 29 },
  missed: { noShows: 21, closed: 292, from: "1 Sep", to: "27 Nov" },
  collectedBase: 46520,
  completedBase: 286,
  plans: { presented: 13, accepted: 8, declined: 3 },
};
export const HISTORY_NOTE = "Historical aggregates to Fri 27 Nov are illustrative figures standing in for a Coincidental import.";

const ratio = (num: number, den: number, dp = 1): KpiValue => ({ value: den ? (num / den) * 100 : null, num, den, display: den ? ((num / den) * 100).toFixed(dp) + "%" : "Unavailable", note: num + " of " + den });

export const KPIS: KpiDef[] = [
  {
    id: "chairToday", label: "Chair utilisation today", kind: "leading", unit: "%", better: "higher",
    definition: "Confirmed appointment minutes divided by staffed surgery minutes today. Reservations waiting on a deposit and cancelled visits don't count.",
    period: "Today", denominator: "Staffed surgery minutes (2 surgeries)", source: "Pulse diary", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Fill released slots from the waitlist", actionPage: "Diary",
    compute: (s) => { const m = chairMinutes(s, [s.clock.date]); return { ...ratio(m.booked, m.available), note: m.booked + " of " + m.available + " minutes" }; },
    history: [74, 77, 81, 76, 72, 79, 83, 78, 75, 80, 82],
    cols: ["Time", "Surgery", "Clinician", "Appointment", "Status"],
    drill: (s) => s.appointments.filter((a) => a.date === s.clock.date).sort((a, b) => a.surgeryId.localeCompare(b.surgeryId) || a.start - b.start)
      .map((a) => ({ key: a.id, apptId: a.id, patientId: a.patientId, tone: a.status === "cancelled" ? "warn" : a.status === "reserved" ? "warn" : undefined,
        cells: [hhmm(a.start) + " to " + hhmm(a.end), a.surgeryId.replace("S", "Surgery "), sname(s, a.staffId), tname(s, a.typeId) + ", " + pname(s, a.patientId), CONFIRMED.has(a.status) ? "Counts" : a.status === "reserved" ? "Reserved, not counted" : "Cancelled, not counted"] })),
  },
  {
    id: "forward7", label: "Chair utilisation, next 7 days", kind: "leading", unit: "%", better: "higher",
    definition: "Confirmed minutes over staffed minutes for every working day in the next seven days, today included.",
    period: "Next 7 days", denominator: "Staffed surgery minutes", source: "Pulse diary", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Release gaps to the waitlist and recall list", actionPage: "Diary",
    compute: (s) => { const m = chairMinutes(s, next7(s)); return { ...ratio(m.booked, m.available), note: m.booked.toLocaleString("en-IE") + " of " + m.available.toLocaleString("en-IE") + " minutes" }; },
    history: [69, 71, 73, 70, 68, 72, 74, 71, 70, 73, 72],
    cols: ["Day", "Booked", "Staffed", "Utilisation"],
    drill: (s) => next7(s).map((d) => { const m = chairMinutes(s, [d]); return { key: d, cells: [fmtDay(d), m.booked + " min", m.available + " min", ((m.booked / m.available) * 100).toFixed(1) + "%"], page: "Diary" }; }),
  },
  {
    id: "unanswered", label: "Unanswered enquiries", kind: "leading", unit: "count", better: "lower",
    definition: "Enquiries nobody has replied to yet: voicemails, web forms and messages still marked new.",
    period: "Now", source: "Front desk log, practice email (simulated)", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Reply or call back today", actionPage: "FrontDesk",
    compute: (s) => { const n = s.enquiries.filter((e) => e.status === "new").length; return { value: n, display: String(n), note: n === 1 ? "1 waiting" : n + " waiting" }; },
    history: [5, 4, 6, 3, 4, 2, 5, 3, 4, 3, 2],
    cols: ["Enquiry", "Received", "Channel", "Request", "Note"],
    drill: (s) => s.enquiries.filter((e) => e.status === "new").map((e) => ({ key: e.id, page: "FrontDesk", tone: e.clinicalFlag ? "bad" : "warn",
      cells: [e.id + ", " + e.name, fmtDay(e.date) + " " + hhmm(e.at), e.channel, e.request, e.clinicalFlag ? "Clinician to call" : "Admin reply"] })),
  },
  {
    id: "conversion", label: "Enquiry to booking", kind: "leading", unit: "%", better: "higher",
    definition: "Enquiries that became a booking, out of enquiries that closed (booked or lost) in the last 30 days. Open enquiries are left out.",
    period: "Last 30 days", denominator: "Closed enquiries", source: "Front desk log + historical aggregate", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Look at why enquiries were lost", actionPage: "Growth",
    compute: (s) => { const b = HIST.enquiries.booked + s.enquiries.filter((e) => e.status === "booked").length; const l = HIST.enquiries.lost + s.enquiries.filter((e) => e.status === "lost").length; return ratio(b, b + l); },
    history: [58, 61, 57, 63, 60, 59, 64, 62, 66, 63, 65],
    cols: ["Enquiry", "Source", "Request", "Outcome"],
    aggregate: "29 enquiries from 31 Oct to 18 Nov are a historical aggregate; the 12 since are itemised below.",
    drill: (s) => s.enquiries.map((e) => ({ key: e.id, page: "FrontDesk", tone: e.status === "lost" ? "bad" : e.status === "booked" ? "ok" : undefined,
      cells: [e.id + ", " + e.name, e.source, e.request, e.status === "lost" ? "Lost: " + (e.lostReason || "") : e.status] })),
  },
  {
    id: "depositsAwaiting", label: "Deposits awaiting confirmation", kind: "leading", unit: "count", better: "lower",
    definition: "Reserved slots whose deposit link hasn't been paid. Until it is, the slot doesn't count as booked.",
    period: "Now", source: "Payment links (simulated)", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Call before the slot is released", actionPage: "FrontDesk",
    compute: (s) => { const n = s.deposits.filter((d) => d.status === "requested" && s.appointments.find((a) => a.id === d.apptId)?.status === "reserved").length; return { value: n, display: String(n), note: n + " reserved slot" + (n === 1 ? "" : "s") }; },
    history: [6, 5, 7, 4, 5, 6, 3, 5, 4, 4, 3],
    cols: ["Deposit", "Patient", "Appointment", "Requested"],
    drill: (s) => s.deposits.filter((d) => d.status === "requested").map((d) => { const a = s.appointments.find((x) => x.id === d.apptId); return { key: d.id, patientId: d.patientId, apptId: d.apptId, tone: "warn" as const,
      cells: [d.id + ", " + eur(d.amount), pname(s, d.patientId), a ? tname(s, a.typeId) + ", " + fmtDay(a.date) + " " + hhmm(a.start) : "", d.requestedAt] }; }),
  },
  {
    id: "overdueRecalls", label: "Overdue recall follow-ups", kind: "leading", unit: "count", better: "lower",
    definition: "Recalls more than 14 days past the clinician's due date with no reminder sent and nothing booked. Held recalls count: they still need a decision.",
    period: "Now", source: "Recall list (clinician-set dates)", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Approve drafted reminders, resolve holds", actionPage: "Growth",
    compute: (s) => { const cut = addDays(s.clock.date, -14); const n = s.recalls.filter((r) => r.due < cut && !["sent", "booked"].includes(r.status)).length; return { value: n, display: String(n), note: "over 14 days past due" }; },
    history: [12, 11, 13, 10, 9, 11, 10, 9, 8, 9, 8],
    cols: ["Recall", "Patient", "Due", "Status"],
    drill: (s) => { const cut = addDays(s.clock.date, -14); return s.recalls.filter((r) => r.due < cut && !["sent", "booked"].includes(r.status)).map((r) => ({ key: r.id, patientId: r.patientId, page: "Growth", tone: r.status === "held" ? "warn" as const : undefined,
      cells: [r.id, pname(s, r.patientId), fmtDay(r.due), r.status === "held" ? "Held: " + (r.holdReason || "") : r.status] })); },
  },
  {
    id: "missedRate", label: "Missed appointments", kind: "lagging", unit: "%", better: "lower",
    definition: "No-shows divided by closed attendance outcomes (attended plus no-shows). Cancellations and visits still in the future are left out.",
    period: "1 Sep to 27 Nov (90 days), snapshot", denominator: "Closed attendance outcomes", source: "Historical aggregate (Coincidental, simulated)", freshness: () => "Snapshot Fri 27 Nov, 18:30",
    action: "Call unconfirmed bookings 48 hours ahead", actionPage: "FrontDesk",
    compute: () => ratio(HIST.missed.noShows, HIST.missed.closed),
    history: [8.4, 8.1, 7.9, 8.6, 7.7, 7.5, 7.8, 7.4, 7.6, 7.3, 7.2],
    cols: ["Date", "Patient", "Appointment", "Deposit", "Confirmed"],
    aggregate: "21 no-shows out of 292 closed outcomes is a historical aggregate. Eight example rows below.",
    drill: (s) => [
      ["2026-11-25", "PT-1023", "T-EXAM", "No", "No reply"], ["2026-11-24", "PT-1029", "T-FILL", "No", "No reply"], ["2026-11-19", "PT-1018", "T-EXAM", "No", "No reply"],
      ["2026-11-12", "PT-1023", "T-HYG", "No", "No reply"], ["2026-11-10", "PT-1040", "T-EXAM", "No", "Replied yes"], ["2026-11-05", "PT-1022", "T-HYG", "Yes", "Replied yes"],
      ["2026-10-29", "PT-1044", "T-FILL", "No", "No reply"], ["2026-10-21", "PT-1027", "T-EXAM", "No", "No reply"],
    ].map((r) => ({ key: r[0] + r[1], patientId: r[1], cells: [fmtDay(r[0]), pname(s, r[1]), tname(s, r[2]), r[3], r[4]], tone: r[3] === "No" && r[4] === "No reply" ? "bad" as const : undefined })),
  },
  {
    id: "collected", label: "Collected payments", kind: "lagging", unit: "eur", better: "higher",
    definition: "Money received and posted to the practice ledger: card, cash, payment links and finance settlements. This is collections, not profit or revenue.",
    period: "Last 30 days", source: "Ledger: card terminal, cash book, links (simulated)", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Reconcile the daily close", actionPage: "Finance",
    compute: (s) => { const live = s.payments.filter((p) => p.posted && p.date >= "2026-11-27").reduce((t, p) => t + p.amount, 0); const v = HIST.collectedBase + live; return { value: v, display: eur(v), note: eur(HIST.collectedBase) + " to 26 Nov + " + eur(live) + " itemised" }; },
    history: [41200, 43800, 45100, 42900, 44600, 46300, 47100, 45800, 46900, 47700, 48100],
    cols: ["Date", "Payment", "Method", "Patient", "Amount"],
    aggregate: "€46,520 from 31 Oct to 26 Nov is a historical aggregate; payments since are itemised.",
    drill: (s) => s.payments.filter((p) => p.date >= "2026-11-27").sort((a, b) => (b.date + String(b.at).padStart(4, "0")).localeCompare(a.date + String(a.at).padStart(4, "0")))
      .map((p) => ({ key: p.id, patientId: p.patientId, page: "Finance", tone: p.posted ? undefined : "warn" as const,
        cells: [fmtDay(p.date) + " " + hhmm(p.at), p.id + (p.posted ? "" : " (not posted)"), p.method, pname(s, p.patientId), eur(p.amount)] })),
  },
  {
    id: "sopAdherence", label: "SOP adherence", kind: "operational", unit: "%", better: "higher",
    definition: "Required checklist steps completed, out of required steps due, on visits that have closed. Administrative steps only; it says nothing about clinical outcomes.",
    period: "Last 30 days", denominator: "Required steps due", source: "Visit checklists", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Open the procedure with the most misses", actionPage: "Clinical",
    compute: (s) => { const live = liveAdherence(s); const done = s.sops.reduce((t, x) => t + x.history.done, 0) + live.done; const due = s.sops.reduce((t, x) => t + x.history.due, 0) + live.due; return ratio(done, due); },
    history: [88.2, 89.1, 90.4, 89.8, 91.2, 92.0, 91.6, 92.8, 93.1, 93.4, 93.6],
    cols: ["Procedure", "Version", "Visits", "Steps done", "Adherence"],
    drill: (s) => s.sops.map((x) => { const v = x.versions.find((y) => y.status === "approved"); const p = x.history.due ? (x.history.done / x.history.due) * 100 : 0; return { key: x.id, page: "Clinical", tone: p < 92 ? "warn" as const : undefined,
      cells: [x.id + ", " + x.name, "v" + (v?.v || ""), String(x.history.visits), x.history.done + " of " + x.history.due, p.toFixed(1) + "%"] }; }),
  },
  {
    id: "openExceptions", label: "Open SOP exceptions", kind: "operational", unit: "count", better: "lower",
    definition: "Checklist exceptions not yet resolved: a required step missed, raised automatically at checkout or by the practice manager.",
    period: "Now", source: "Visit checklists", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Turn each into an owned task", actionPage: "Clinical",
    compute: (s) => { const n = s.exceptions.filter((e) => e.status !== "resolved").length; return { value: n, display: String(n), note: "open or with a task" }; },
    history: [4, 3, 5, 4, 3, 4, 2, 3, 3, 2, 2],
    cols: ["Exception", "Procedure", "Step", "Status"],
    drill: (s) => s.exceptions.map((e) => ({ key: e.id, page: "Clinical", tone: e.status === "open" ? "warn" as const : undefined, cells: [e.id, e.sopId + " v" + e.version, e.item, e.status] })),
  },
  {
    id: "completedVisits", label: "Completed visits", kind: "lagging", unit: "count", better: "higher",
    definition: "Visits signed off as clinically complete by the treating clinician.",
    period: "Last 30 days", source: "Diary + historical aggregate", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Check chair utilisation", actionPage: "Diary",
    compute: (s) => { const n = HIST.completedBase + s.appointments.filter((a) => a.completion && a.date >= "2026-11-30").length; return { value: n, display: String(n), note: "286 to Fri 27 Nov + today" }; },
    history: [262, 271, 268, 280, 274, 277, 283, 279, 281, 284, 286],
    cols: ["Time", "Patient", "Appointment", "Signed by"],
    aggregate: "286 visits to Fri 27 Nov are a historical aggregate; today's are itemised.",
    drill: (s) => s.appointments.filter((a) => a.completion).map((a) => ({ key: a.id, apptId: a.id, patientId: a.patientId, cells: [fmtDay(a.date) + " " + hhmm(a.start), pname(s, a.patientId), tname(s, a.typeId), sname(s, a.completion!.by)] })),
  },
  {
    id: "plansDecided", label: "Treatment plans decided", kind: "lagging", unit: "%", better: "higher",
    definition: "Plans the patient accepted or declined, out of plans presented in the last 30 days. Accepted share shown alongside.",
    period: "Last 30 days", denominator: "Plans presented", source: "Treatment plans + historical aggregate", freshness: (s) => "Live, " + hhmm(s.clock.at),
    action: "Follow up undecided plans", actionPage: "Patients",
    compute: (s) => { const pl = s.patients.map((p) => p.plan).filter(Boolean); const dec = HIST.plans.accepted + HIST.plans.declined + pl.filter((p) => p!.status === "accepted" || p!.status === "declined").length; const pres = HIST.plans.presented + pl.filter((p) => p!.presentedAt && p!.presentedAt >= "2026-11-15").length; const v = ratio(dec, pres); return { ...v, note: dec + " of " + pres + " decided, " + HIST.plans.accepted + " accepted" }; },
    history: [64, 70, 66, 72, 69, 71, 75, 73, 76, 74, 79],
    cols: ["Plan", "Patient", "Value", "Status"],
    aggregate: "13 plans presented to 14 Nov are a historical aggregate.",
    drill: (s) => s.patients.filter((p) => p.plan).map((p) => ({ key: p.plan!.id, patientId: p.id, cells: [p.plan!.id + ", " + p.plan!.title, p.name, eur(p.plan!.value), p.plan!.status + (p.plan!.financing ? ", " + p.plan!.financing : "")] })),
  },
  {
    id: "retention", label: "Patient return rate", kind: "lagging", unit: "%", better: "higher",
    definition: "Patients seen 12 to 18 months ago who have been back since. Needs 18 months of visit history.",
    period: "Rolling 18 months", denominator: "Patients seen in the cohort window", source: "Coincidental visit history (not imported)", freshness: () => "No data yet",
    action: "Confirm read access to Coincidental history", actionPage: "Settings",
    compute: () => ({ value: null, display: "Unavailable", note: "Needs visit history from Coincidental: access to verify" }),
    history: [],
    cols: ["Why it's missing"],
    drill: () => [{ key: "missing", cells: ["The demo has 90 days of aggregate history. A return rate needs 18 months of visits from Coincidental, which is still to be confirmed with the vendor."] }],
  },
];

export function liveAdherence(s: DentalState) {
  let done = 0, due = 0;
  for (const a of s.appointments) {
    if (a.date !== s.clock.date || a.status !== "checked_out" || !a.sopId) continue;
    const v = s.sops.find((x) => x.id === a.sopId)?.versions.find((y) => y.v === a.sopVersion);
    for (const i of v?.items || []) if (i.required) { due++; if (a.checklist[i.id]) done++; }
  }
  return { done, due };
}

export const kpiOf = (id: string) => KPIS.find((k) => k.id === id);

/** Off target, and by how much, in plain words. null target = no judgement. */
export function judge(k: KpiDef, v: KpiValue, target: number | undefined): { tone: "ok" | "warn" | "bad" | "neutral"; text: string } {
  if (v.value === null || target === undefined) return { tone: "neutral", text: "No target" };
  const fmt = (n: number) => (k.unit === "%" ? n.toFixed(1).replace(/\.0$/, "") + "%" : k.unit === "eur" ? eur(n) : String(n));
  const ok = k.better === "higher" ? v.value >= target : v.value <= target;
  if (ok) return { tone: "ok", text: "On target (" + (k.better === "higher" ? "≥ " : "≤ ") + fmt(target) + ")" };
  const gap = Math.abs(v.value - target);
  const far = k.unit === "%" ? gap > 5 : k.unit === "eur" ? gap > target * 0.1 : gap > 2;
  const by = k.unit === "%" ? gap.toFixed(1).replace(/\.0$/, "") + (gap === 1 ? " point" : " points") : fmt(gap);
  return { tone: far ? "bad" : "warn", text: (k.better === "higher" ? "Below" : "Above") + " target " + fmt(target) + " by " + by };
}

export const fmtTarget = (k: KpiDef, n: number) => (k.unit === "%" ? n + "%" : k.unit === "eur" ? eur(n) : String(n));
