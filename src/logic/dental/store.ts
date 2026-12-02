/* The practice store. One state object, replaced on every change, read through
   useDental(). Actions here are the only way records change, so every change
   writes an event, and the bridge passes it on to the Pulse shell (Activity feed,
   Work tasks, the island, Approvals). State lasts for the session; Reset puts the
   seed back exactly. Nothing leaves the browser: payments, messages and syncs
   are simulated. */

import { useSyncExternalStore } from "react";
import { seed, NURSE_OF, sopStaff } from "./seed";
import { addDays, addMonths, eur, fmtDay, hhmm, stamp } from "./format";
import { validateSlot, type SlotReq, type Verdict } from "./rules";
import { can, canComplete, canTick, roleDef } from "./roles";
import type {
  AgentAction, Appointment, BookingDraft, Campaign, CommPrefs, Communication, DentalEvent, DentalState, Enquiry, Patient, PayMethod, RoleId,
  ServiceLine, SopAck, SopException, SopVersion, Task, TreatmentPlan, UiState,
} from "./types";

let state: DentalState = seed();
const listeners = new Set<() => void>();

export const getDental = () => state;
export function subscribeDental(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useDental(): DentalState {
  return useSyncExternalStore(subscribeDental, getDental);
}

function commit(next: DentalState) {
  state = next;
  listeners.forEach((l) => l());
}

/* ── Bridge to the Pulse shell. PulseLogic fills these in when it mounts. ───────── */
export type PracticePage = "FrontDesk" | "Diary" | "Patients" | "Clinical" | "Growth" | "Finance";
export const PRACTICE_PAGES: { page: PracticePage; label: string; icon: string }[] = [
  { page: "FrontDesk", label: "Front desk", icon: "M4 19.5h16 M6 19.5V9.5h12v10 M9 9.5V6.5a3 3 0 0 1 6 0v3 M10 14h4" },
  { page: "Diary", label: "Diary", icon: "M4.5 6.5h15v13h-15z M4.5 10.5h15 M8.5 4v4 M15.5 4v4 M8 14h3 M13 14h3 M8 17h3" },
  { page: "Patients", label: "Patients", icon: "M9 11.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z M3.5 19.5c.7-2.9 2.8-4.5 5.5-4.5s4.8 1.6 5.5 4.5 M16 11a2.6 2.6 0 1 0 0-5.2 M17.5 14.6c1.7.5 2.7 2 3 4.4" },
  { page: "Clinical", label: "Clinical operations", icon: "M9 4.5h6 M10 4.5v3h4v-3 M6.5 6.5h-1v14h13v-14h-1 M9 12.5l2 2 4-4.5" },
  { page: "Growth", label: "Growth and retention", icon: "M4 19.5h16 M6.5 15.5l4-4 3 3 5.5-6 M15 8.5h4v4" },
  { page: "Finance", label: "Finance", icon: "M4 7.5h16v11H4z M4 11h16 M7.5 15h3 M16 15h.5" },
];

export const bridge = {
  go: (_page: string, _extra?: Record<string, unknown>) => {},
  addTask: (_t: { id: string; title: string; owner: string; due: string; client: string; priority: "High" | "Medium" | "Low" }) => {},
  event: (_e: DentalEvent) => {},
  ask: (_q: string) => {},
};

/* ── helpers ─────────────────────────────────────────────────────────────────── */
const nextId = (s: DentalState, key: string, pad = 0) => {
  const n = (s.seq[key] || 0) + 1;
  return { id: key + "-" + String(n).padStart(pad, "0"), seq: { ...s.seq, [key]: n } };
};
const now = (s: DentalState) => stamp(s.clock.date, s.clock.at);
export const staffName = (s: DentalState, id: string) => s.staff.find((x) => x.id === id)?.name || (id.startsWith("agent:") ? agentName(id.slice(6)) : id);
export const agentName = (id: string) => ({ coo: "Practice Performance", booking: "Front Desk & Booking", recall: "Recall & Retention", finance: "Finance & Close" } as Record<string, string>)[id] || id;
export const patientOf = (s: DentalState, id?: string) => s.patients.find((p) => p.id === id);
export const typeOf = (s: DentalState, id?: string) => s.types.find((t) => t.id === id);
export const apptOf = (s: DentalState, id?: string | null) => s.appointments.find((a) => a.id === id);
export const sopOf = (s: DentalState, id?: string | null) => s.sops.find((x) => x.id === id);
export const sopVersion = (s: DentalState, sopId?: string | null, v?: string | null): SopVersion | undefined =>
  sopOf(s, sopId)?.versions.find((x) => x.v === v);
export const approvedVersion = (s: DentalState, sopId?: string | null) => sopOf(s, sopId)?.versions.find((x) => x.status === "approved");
export const actingStaff = (s: DentalState) => roleDef(s.role).staffId;
export const actingName = (s: DentalState) => roleDef(s.role).person;

function upd<T extends { id: string }>(list: T[], id: string, patch: Partial<T> | ((x: T) => Partial<T>)): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...(typeof patch === "function" ? patch(x) : patch) } : x));
}

/** One change: next state, then an event for every record it touched. */
function apply(
  fn: (s: DentalState) => { next: Partial<DentalState>; events?: Omit<DentalEvent, "id" | "date" | "at">[]; notice?: string; tone?: "ok" | "warn" | "bad" } | null,
) {
  const s = state;
  const out = fn(s);
  if (!out) return;
  let next: DentalState = { ...s, ...out.next };
  const evs: DentalEvent[] = [];
  for (const e of out.events || []) {
    const n = (next.seq.EV || 0) + 1;
    next = { ...next, seq: { ...next.seq, EV: n } };
    evs.push({ id: "EV-" + String(n).padStart(4, "0"), date: next.clock.date, at: next.clock.at, ...e });
  }
  if (evs.length) next = { ...next, events: evs.reverse().concat(next.events) };
  if (out.notice) next = { ...next, notice: { id: Date.now(), text: out.notice, tone: out.tone || "ok" } };
  commit(next);
  evs.forEach((e) => bridge.event(e));
}

const refuse = (text: string) => apply(() => ({ next: {}, notice: text, tone: "warn" }));

/* ── session ─────────────────────────────────────────────────────────────────── */
export function resetDemo() {
  const role = state.role;
  commit({ ...seed(), role, notice: { id: Date.now(), text: "Demo reset to Monday 30 November, 09:40.", tone: "ok" } });
}

export function setRole(role: RoleId) {
  apply((s) => ({ next: { role, ui: { ...s.ui, visitApptId: null, booking: null } },
    events: [{ actor: roleDef(role).person, kind: "role", title: "Viewing as " + roleDef(role).label.toLowerCase(), detail: "Role preview. Not access control.", source: "Pulse" }],
    notice: "Viewing as " + roleDef(role).person + ", " + roleDef(role).label.toLowerCase() + "." }));
}

export function setUi(patch: Partial<UiState>) {
  commit({ ...state, ui: { ...state.ui, ...patch } });
}

export function clearNotice() {
  if (state.notice) commit({ ...state, notice: null });
}

/** Open a practice page (or any rail page) with some of its UI set first. */
export function openPage(page: string, ui?: Partial<UiState>) {
  if (ui) setUi(ui);
  bridge.go(page);
}
export const openPatient = (id: string) => openPage("Patients", { patientId: id });
export const openVisit = (apptId: string | null) => setUi({ visitApptId: apptId });
export const openBooking = (draft: BookingDraft | null) => setUi({ booking: draft });
export const openInvoice = (id: string | null) => setUi({ invoiceId: id });
export const openKpi = (id: string | null) => setUi({ kpiId: id });

/** Move the scenario clock forward (never back). Story steps that happen later in the day use it. */
export function advanceTo(at: number) {
  if (at > state.clock.at) commit({ ...state, clock: { ...state.clock, at } });
}

/* ── enquiries and patients ──────────────────────────────────────────────────── */
export function logEnquiry(input: { name: string; phone: string; channel: Enquiry["channel"]; source: Enquiry["source"]; typeId: string; request: string;
  prefContact: CommPrefs["channel"]; patientId?: string; clinicalFlag?: string }): string | null {
  if (!can(state, "enquiry").ok) { refuse(can(state, "enquiry").why); return null; }
  let made: string | null = null;
  apply((s) => {
    const { id, seq } = nextId(s, "ENQ", 3);
    made = id;
    const e: Enquiry = { id, date: s.clock.date, at: s.clock.at, ...input, status: input.clinicalFlag ? "new" : "contacted", owner: actingStaff(s), answeredAt: now(s) };
    return { next: { seq, enquiries: [e].concat(s.enquiries), ui: { ...s.ui, enquiryId: id, logEnquiry: false } },
      events: [{ actor: actingName(s), kind: "enquiry", title: "Enquiry logged: " + id, detail: input.name + ", " + (typeOf(s, input.typeId)?.short || "enquiry").toLowerCase() + ". Source: " + input.source + ".", ref: id, patientId: input.patientId, source: "Phone and reception log" }],
      notice: id + " logged for " + input.name + "." };
  });
  return made;
}

export function setEnquiryStatus(id: string, status: Enquiry["status"], lostReason?: string) {
  apply((s) => {
    const e = s.enquiries.find((x) => x.id === id);
    if (!e || e.status === status) return null;
    return { next: { enquiries: upd(s.enquiries, id, { status, lostReason, answeredAt: e.answeredAt || now(s) }) },
      events: [{ actor: actingName(s), kind: "enquiry", title: id + " marked " + status, detail: lostReason || e.name, ref: id, source: "Pulse" }] };
  });
}

export function addToWaitlist(enquiryId: string, wants: string) {
  apply((s) => {
    const e = s.enquiries.find((x) => x.id === enquiryId);
    if (!e) return null;
    if (s.waitlist.some((w) => w.enquiryId === enquiryId && w.status !== "removed")) return { next: {}, notice: e.name + " is already on the waitlist.", tone: "warn" };
    const { id, seq } = nextId(s, "WL", 2);
    return { next: { seq, waitlist: s.waitlist.concat([{ id, name: e.name, enquiryId, patientId: e.patientId, typeId: e.typeId, wants, addedAt: now(s), status: "waiting" }]),
      enquiries: upd(s.enquiries, enquiryId, { status: "waitlist" }) },
      events: [{ actor: actingName(s), kind: "enquiry", title: e.name + " added to the waitlist", detail: wants, ref: id, source: "Pulse" }],
      notice: e.name + " is on the waitlist." };
  });
}

export function createPatient(input: { name: string; phone: string; prefs: CommPrefs; born?: number; fromEnquiry?: string }): string {
  const existing = input.fromEnquiry ? state.enquiries.find((e) => e.id === input.fromEnquiry)?.patientId : undefined;
  if (existing) return existing;
  let made = "";
  apply((s) => {
    const { id, seq } = nextId(s, "PT");
    made = id;
    const p: Patient = { id, name: input.name, born: input.born || 1990, phone: input.phone, email: "", since: s.clock.date, status: "new", prefs: input.prefs,
      pmsId: null, balance: 0, docs: [{ id: id + "-mh", name: "Medical history form", kind: "medical history", status: "due", at: s.clock.date }], flags: ["Not yet in Coincidental"] };
    return { next: { seq, patients: s.patients.concat([p]),
      enquiries: input.fromEnquiry ? upd(s.enquiries, input.fromEnquiry, { patientId: id }) : s.enquiries,
      waitlist: input.fromEnquiry ? s.waitlist.map((w) => (w.enquiryId === input.fromEnquiry ? { ...w, patientId: id } : w)) : s.waitlist },
      events: [{ actor: actingName(s), kind: "enquiry", title: "Patient record created: " + id, detail: input.name + ". Synthetic record; to be added to Coincidental by reception.", patientId: id, ref: input.fromEnquiry, source: "Pulse" }] };
  });
  return made;
}

export function setPrefs(patientId: string, prefs: Partial<CommPrefs>) {
  apply((s) => {
    const p = patientOf(s, patientId);
    if (!p) return null;
    const merged = { ...p.prefs, ...prefs };
    // A recorded preference can lift a recall or review hold that was waiting on it.
    const recalls = s.recalls.map((r) => r.patientId === patientId && r.status === "held" && /preference/i.test(r.holdReason || "") && merged.care
      ? { ...r, status: "due" as const, holdReason: undefined, channel: merged.channel } : r);
    const reviews = s.reviews.map((r) => r.patientId === patientId && r.status === "held" && merged.marketing ? { ...r, status: "drafted" as const, holdReason: undefined,
      draft: "Thanks for coming in, " + p.name.split(" ")[0] + ". If you have a minute, a Google review helps other people find us: [link]. No need to reply." } : r);
    return { next: { patients: upd(s.patients, patientId, { prefs: merged }), recalls, reviews,
      conflicts: s.conflicts.map((c) => c.kind === "missing field" && c.patientIds.includes(patientId) ? { ...c, status: "linked" as const } : c) },
      events: [{ actor: actingName(s), kind: "recall", title: "Contact preference recorded for " + p.name, detail: "Care: " + (merged.care ? "yes" : merged.care === false ? "no" : "not asked") + ", marketing: " + (merged.marketing ? "yes" : merged.marketing === false ? "no" : "not asked") + ", by " + merged.channel + ".", patientId, source: "Pulse" }],
      notice: "Preference saved for " + p.name + "." };
  });
}

/* ── booking ─────────────────────────────────────────────────────────────────── */
export function checkSlot(req: SlotReq, opts?: { ignore?: string; online?: boolean }): Verdict {
  return validateSlot(state, req, opts);
}

/** Hold a slot. Types with a deposit wait as a reservation until it is paid; it doesn't count as booked capacity yet. */
export function reserveSlot(req: SlotReq & { patientId: string; source: Appointment["source"]; enquiryId?: string; waitlistId?: string; online?: boolean }): { ok: boolean; apptId?: string; verdict: Verdict } {
  if (!req.online && !can(state, "book").ok) { refuse(can(state, "book").why); return { ok: false, verdict: { ok: false, checks: [], reason: can(state, "book").why } }; }
  if (!patientOf(state, req.patientId)) { const why = "Create the patient record first."; refuse(why); return { ok: false, verdict: { ok: false, checks: [], reason: why } }; }
  const verdict = validateSlot(state, req, { online: req.online });
  if (!verdict.ok) { refuse("Can't book: " + verdict.reason); return { ok: false, verdict }; }
  let apptId = "";
  apply((s) => {
    const t = typeOf(s, req.typeId)!;
    const a1 = nextId(s, "APT");
    apptId = a1.id;
    let seq = a1.seq;
    const sopV = t.sop ? approvedVersion(s, t.sop)?.v || null : null;
    let depositId: string | undefined;
    let deposits = s.deposits;
    if (t.deposit) {
      const d = nextId({ ...s, seq }, "DEP");
      seq = d.seq;
      depositId = d.id;
      deposits = deposits.concat([{ id: d.id, apptId, patientId: req.patientId, amount: t.deposit, method: req.online ? "card on phone" : "payment link", status: "requested", requestedAt: now(s) }]);
    }
    const appt: Appointment = { id: apptId, patientId: req.patientId, typeId: req.typeId, staffId: req.staffId, surgeryId: req.surgeryId, date: req.date, start: req.start,
      end: req.start + t.minutes, status: t.deposit ? "reserved" : "confirmed", source: req.waitlistId ? "waitlist" : req.source, createdAt: now(s), enquiryId: req.enquiryId,
      waitlistId: req.waitlistId, depositId, sopId: t.sop, sopVersion: sopV, checklist: {} };
    const p = patientOf(s, req.patientId);
    const when = fmtDay(req.date) + " " + hhmm(req.start);
    return {
      next: { seq, deposits, appointments: s.appointments.concat([appt]),
        waitlist: req.waitlistId ? upd(s.waitlist, req.waitlistId, { status: "offered", apptId }) : s.waitlist,
        ui: { ...s.ui, booking: s.ui.booking ? { ...s.ui.booking, apptId } : s.ui.booking } },
      events: [{ actor: req.online ? (p?.name || "Patient") : actingName(s), kind: "booking", title: (t.deposit ? "Slot reserved: " : "Booked: ") + t.short + ", " + when,
        detail: (p?.name || "") + " with " + staffName(s, req.staffId) + ", " + req.surgeryId.replace("S", "Surgery ") + (t.deposit ? ". Waiting on a " + eur(t.deposit) + " deposit." : "."),
        patientId: req.patientId, apptId, source: req.online ? "Online booking (demo)" : "Pulse" }],
      notice: t.deposit ? "Reserved. Take the " + eur(t.deposit) + " deposit to confirm it." : "Booked " + when + ".",
    };
  });
  return { ok: true, apptId, verdict };
}

/** Simulated deposit. Confirms the appointment once; a second press does nothing. */
export function payDeposit(apptId: string, opts: { online?: boolean } = {}) {
  apply((s) => {
    const a = apptOf(s, apptId);
    const d = s.deposits.find((x) => x.apptId === apptId);
    if (!a || !d) return null;
    if (d.status !== "requested") return { next: {}, notice: "Deposit " + d.id + " is already paid. Nothing taken twice.", tone: "warn" };
    if (a.status !== "reserved") return null;
    const p = patientOf(s, a.patientId);
    const t = typeOf(s, a.typeId)!;
    const released = s.released.map((r) => r.status === "open" && r.date === a.date && r.surgeryId === a.surgeryId && a.start < r.end && r.start < a.end
      ? { ...r, status: "filled" as const, filledBy: a.id } : r);
    const enquiries = a.enquiryId ? upd(s.enquiries, a.enquiryId, { status: "booked", apptId: a.id, patientId: a.patientId }) : s.enquiries;
    const waitlist = a.waitlistId ? upd(s.waitlist, a.waitlistId, { status: "booked" }) : s.waitlist;
    const actions = s.actions.map((x) => x.kind === "offer-slot" && x.status === "proposed" && released.some((r) => r.id === x.ref && r.status === "filled") ? { ...x, status: "approved" as const } : x);
    const pay = nextId(s, "PAY");
    const payment = { id: pay.id, date: s.clock.date, at: s.clock.at, patientId: a.patientId, depositId: d.id, amount: d.amount, method: (d.method === "payment link" ? "payment link" : "card (POS)") as PayMethod,
      ref: d.method === "payment link" ? "LNK-" + (9000 + (pay.seq.PAY % 1000)) : "PHONE-" + pay.seq.PAY, posted: true, note: "Deposit for " + a.id };
    return {
      next: { seq: pay.seq, payments: s.payments.concat([payment]), deposits: upd(s.deposits, d.id, { status: "paid", paidAt: now(s) }),
        appointments: upd(s.appointments, a.id, { status: "confirmed" }), released, enquiries, waitlist, actions },
      events: [
        { actor: opts.online ? (p?.name || "Patient") : actingName(s), kind: "deposit", title: eur(d.amount) + " deposit paid (simulated)", detail: d.id + " for " + a.id + ". No real charge was made.", patientId: a.patientId, apptId: a.id, ref: d.id, source: "Payment link (simulated)" },
        { actor: "Front Desk & Booking", agent: "booking", kind: "booking", title: "Confirmed: " + (p?.name || "") + ", " + fmtDay(a.date) + " " + hhmm(a.start),
          detail: t.short + " with " + staffName(s, a.staffId) + ". Confirmation by " + (p?.prefs.channel || "sms") + " (simulated, not sent).", patientId: a.patientId, apptId: a.id, source: "Pulse" },
      ],
      notice: "Deposit taken (simulated) and " + a.id + " confirmed.",
    };
  });
}

export function cancelAppointment(apptId: string, reason: string) {
  apply((s) => {
    const a = apptOf(s, apptId);
    if (!a || !["reserved", "confirmed"].includes(a.status)) return null;
    const { id, seq } = nextId(s, "REL" as string, 2);
    const p = patientOf(s, a.patientId);
    return { next: { seq, appointments: upd(s.appointments, apptId, { status: "cancelled", cancelReason: reason }),
      released: s.released.concat([{ id, fromApptId: apptId, date: a.date, start: a.start, end: a.end, surgeryId: a.surgeryId, staffId: a.staffId, at: now(s), status: "open" }]) },
      events: [{ actor: actingName(s), kind: "booking", title: (p?.name || "") + " cancelled " + fmtDay(a.date) + " " + hhmm(a.start), detail: reason + ". Slot released to the waitlist.", patientId: a.patientId, apptId, ref: id, source: "Pulse" }],
      notice: "Cancelled. " + (a.end - a.start) + " minutes released to the waitlist." };
  });
}

export function reschedule(apptId: string, req: SlotReq) {
  const a = apptOf(state, apptId);
  if (!a) return;
  const v = validateSlot(state, { ...req, patientId: a.patientId }, { ignore: apptId });
  if (!v.ok) { refuse("Can't move it: " + v.reason); return; }
  apply((s) => ({ next: { appointments: upd(s.appointments, apptId, { date: req.date, start: req.start, end: req.start + (a.end - a.start), staffId: req.staffId, surgeryId: req.surgeryId }) },
    events: [{ actor: actingName(s), kind: "booking", title: "Moved " + apptId + " to " + fmtDay(req.date) + " " + hhmm(req.start), detail: "From " + fmtDay(a.date) + " " + hhmm(a.start) + ".", patientId: a.patientId, apptId, source: "Pulse" }],
    notice: "Moved to " + fmtDay(req.date) + " " + hhmm(req.start) + "." }));
}

/* ── the visit ───────────────────────────────────────────────────────────────── */
export function checkIn(apptId: string) {
  if (!can(state, "checkin").ok) { refuse(can(state, "checkin").why); return; }
  const a = apptOf(state, apptId);
  if (!a) return;
  if (a.date === state.clock.date) advanceTo(Math.max(state.clock.at, a.start - 4));
  apply((s) => {
    const x = apptOf(s, apptId);
    if (!x || x.status !== "confirmed") return x && x.status === "reserved" ? { next: {}, notice: "Take the deposit first: the slot is only reserved.", tone: "warn" } : null;
    const p = patientOf(s, x.patientId);
    return { next: { appointments: upd(s.appointments, apptId, { status: "arrived", checkedInAt: hhmm(s.clock.at) }) },
      events: [{ actor: actingName(s), kind: "visit", title: (p?.name || "") + " checked in", detail: typeOf(s, x.typeId)?.short + " with " + staffName(s, x.staffId) + ", " + x.surgeryId.replace("S", "Surgery ") + ".", patientId: x.patientId, apptId, source: "Pulse" }],
      notice: (p?.name || "Patient") + " checked in." };
  });
}

export function tickItem(apptId: string, itemId: string) {
  apply((s) => {
    const a = apptOf(s, apptId);
    if (!a || !a.sopId || !a.sopVersion) return null;
    if (a.checklist[itemId]) return null;
    if (!["arrived", "completed"].includes(a.status)) return { next: {}, notice: "Check the patient in first.", tone: "warn" };
    const item = sopVersion(s, a.sopId, a.sopVersion)?.items.find((i) => i.id === itemId);
    if (!item) return null;
    const ok = canTick(s, a, item);
    if (!ok.ok) return { next: {}, notice: ok.why, tone: "warn" };
    return { next: { appointments: upd(s.appointments, apptId, { checklist: { ...a.checklist, [itemId]: { by: ok.by, at: hhmm(s.clock.at) } } }) },
      events: [{ actor: staffName(s, ok.by), kind: "checklist", title: item.label, detail: a.sopId + " v" + a.sopVersion + (item.required ? ", required" : ", optional") + ". " + apptId + ".", patientId: a.patientId, apptId, source: "Pulse" }] };
  });
}

/** Clinical completion: only the treating clinician. Line items come from the type and can be edited. */
export function completeVisit(apptId: string, lines: ServiceLine[]) {
  const a0 = apptOf(state, apptId);
  if (!a0) return;
  const ok = canComplete(state, a0);
  if (!ok.ok) { refuse(ok.why); return; }
  if (a0.date === state.clock.date) advanceTo(Math.max(state.clock.at, a0.end - 2));
  apply((s) => {
    const a = apptOf(s, apptId)!;
    if (a.status !== "arrived") return a.status === "completed" || a.status === "checked_out" ? { next: {}, notice: "Already signed as complete.", tone: "warn" } : { next: {}, notice: "Check the patient in first.", tone: "warn" };
    const p = patientOf(s, a.patientId);
    return { next: { appointments: upd(s.appointments, apptId, { status: "completed", completion: { by: a.staffId, at: hhmm(s.clock.at), lines } }) },
      events: [{ actor: staffName(s, a.staffId), kind: "clinical", title: "Visit signed as clinically complete", detail: (p?.name || "") + ": " + lines.map((l) => l.label).join(", ") + " (" + eur(lines.reduce((t, l) => t + l.amount, 0)) + "). Clinical notes stay in Coincidental.", patientId: a.patientId, apptId, source: "Pulse" }],
      notice: "Signed off by " + staffName(s, a.staffId) + "." };
  });
}

/** Checkout: one invoice from the signed lines, the deposit applied once. Missing required checklist items open an exception; they never block care. */
export function checkout(apptId: string) {
  if (!can(state, "checkout").ok) { refuse(can(state, "checkout").why); return; }
  apply((s) => {
    const a = apptOf(s, apptId);
    if (!a) return null;
    if (a.invoiceId) return { next: {}, notice: a.invoiceId + " already exists for this visit. No second invoice.", tone: "warn" };
    if (a.status !== "completed" || !a.completion) return { next: {}, notice: "The clinician signs the visit off before checkout.", tone: "warn" };
    const inv = nextId(s, "INV");
    let seq = inv.seq;
    const total = a.completion.lines.reduce((t, l) => t + l.amount, 0);
    const d = s.deposits.find((x) => x.apptId === apptId && x.status === "paid");
    const applied = d ? Math.min(d.amount, total) : 0;
    const p = patientOf(s, a.patientId);
    const missing = (sopVersion(s, a.sopId, a.sopVersion)?.items || []).filter((i) => i.required && !a.checklist[i.id]);
    let exceptions = s.exceptions;
    const events: Omit<DentalEvent, "id" | "date" | "at">[] = [
      { actor: actingName(s), kind: "invoice", title: inv.id + " issued: " + eur(total), detail: (p?.name || "") + (applied ? ". " + d!.id + " " + eur(applied) + " applied once; " + eur(total - applied) + " to pay." : "."), patientId: a.patientId, apptId, ref: inv.id, source: "Pulse" },
    ];
    if (missing.length && a.sopId) {
      const ex = nextId({ ...s, seq }, "EXC", 3);
      seq = ex.seq;
      exceptions = [{ id: ex.id, sopId: a.sopId, version: a.sopVersion || "", item: missing.map((m) => m.label).join("; "), detail: "Checked out with " + missing.length + " required step" + (missing.length > 1 ? "s" : "") + " open on " + apptId + ".", apptIds: [apptId], openedBy: "Pulse", openedAt: now(s), status: "open" } as SopException, ...s.exceptions];
      events.push({ actor: "Pulse", kind: "sop", title: "Exception opened: " + ex.id, detail: missing.length + " required step" + (missing.length > 1 ? "s" : "") + " not ticked on " + apptId + ". Care was not held up.", patientId: a.patientId, apptId, ref: ex.id, source: "Pulse" });
    }
    return {
      next: { seq, exceptions,
        invoices: s.invoices.concat([{ id: inv.id, patientId: a.patientId, apptId, date: s.clock.date, lines: a.completion.lines, total, depositApplied: applied, balance: total - applied, status: total - applied > 0 ? "issued" : "paid", payments: [] }]),
        deposits: d ? upd(s.deposits, d.id, { status: "applied", appliedTo: inv.id }) : s.deposits,
        appointments: upd(s.appointments, apptId, { status: "checked_out", checkoutAt: hhmm(s.clock.at), invoiceId: inv.id }),
        patients: upd(s.patients, a.patientId, (pp) => ({ balance: pp.balance + total - applied })) },
      events,
      notice: inv.id + ": " + eur(total) + (applied ? ", " + eur(applied) + " deposit applied, " + eur(total - applied) + " to pay." : "."),
    };
  });
}

/** Simulated settlement of an invoice balance. One payment per balance: a second press does nothing. */
export function takePayment(invoiceId: string, method: PayMethod) {
  if (!can(state, "payment").ok) { refuse(can(state, "payment").why); return; }
  apply((s) => {
    const inv = s.invoices.find((x) => x.id === invoiceId);
    if (!inv) return null;
    if (inv.balance <= 0) return { next: {}, notice: invoiceId + " is already paid. Nothing taken twice.", tone: "warn" };
    const pay = nextId(s, "PAY");
    const ref = method === "card (POS)" ? "Z-" + s.clock.date.slice(5).replace("-", "") + " #" + String(pay.seq.PAY % 100).padStart(2, "0") : method === "payment link" ? "LNK-" + (9000 + (pay.seq.PAY % 1000)) : "CASH-" + (pay.seq.PAY % 1000);
    const p = patientOf(s, inv.patientId);
    return {
      next: { seq: pay.seq, payments: s.payments.concat([{ id: pay.id, date: s.clock.date, at: s.clock.at, patientId: inv.patientId, invoiceId, amount: inv.balance, method, ref, posted: true }]),
        invoices: upd(s.invoices, invoiceId, { balance: 0, status: "paid", payments: inv.payments.concat([pay.id]) }),
        patients: upd(s.patients, inv.patientId, (pp) => ({ balance: Math.max(0, pp.balance - inv.balance) })) },
      events: [{ actor: actingName(s), kind: "payment", title: eur(inv.balance) + " " + method + " payment (simulated)", detail: invoiceId + " paid in full for " + (p?.name || "") + ". " + ref + ".", patientId: inv.patientId, ref: pay.id, source: method === "card (POS)" ? "Card terminal (simulated)" : "Pulse" }],
      notice: eur(inv.balance) + " taken by " + method + " (simulated). " + invoiceId + " paid.",
    };
  });
}

/* ── recalls and reviews ─────────────────────────────────────────────────────── */
/** The clinician sets the interval; that creates the recall, and a review request held or drafted by preference. */
export function setRecall(apptId: string, months: number) {
  apply((s) => {
    const a = apptOf(s, apptId);
    if (!a) return null;
    const r = roleDef(s.role);
    if (r.staffId !== a.staffId) return { next: {}, notice: "Only " + staffName(s, a.staffId) + " sets this patient's recall interval.", tone: "warn" };
    const p = patientOf(s, a.patientId)!;
    if (s.recalls.some((x) => x.apptId === apptId)) return { next: {}, notice: "Recall already set from this visit.", tone: "warn" };
    const rc = nextId(s, "RC");
    let seq = rc.seq;
    const due = addMonths(a.date, months);
    const careOk = p.prefs.care === true;
    const recall = { id: rc.id, patientId: p.id, due, interval: months + " months", setBy: a.staffId, setAt: a.date, status: (careOk ? "due" : "held") as "due" | "held",
      holdReason: careOk ? undefined : "No care-message preference on file yet.", channel: p.prefs.channel, apptId };
    let reviews = s.reviews;
    const events: Omit<DentalEvent, "id" | "date" | "at">[] = [{ actor: staffName(s, a.staffId), kind: "recall", title: "Recall set: " + months + " months", detail: p.name + " due " + fmtDay(due) + (careOk ? "." : ". Held: no care preference yet."), patientId: p.id, apptId, ref: rc.id, source: "Pulse" }];
    if (!s.reviews.some((x) => x.apptId === apptId)) {
      const rv = nextId({ ...s, seq }, "RV");
      seq = rv.seq;
      const mk = p.prefs.marketing === true;
      const hold = p.prefs.marketing === false ? "Said no to marketing. Review requests count as marketing." : "Marketing preference not asked yet. Review requests count as marketing.";
      reviews = reviews.concat([{ id: rv.id, patientId: p.id, apptId, status: mk ? "drafted" : "held",
        holdReason: mk ? undefined : hold,
        draft: mk ? "Thanks for coming in today, " + p.name.split(" ")[0] + ". If you have a minute, a Google review helps other people find us: [link]. No need to reply." : undefined }]);
      events.push({ actor: "Recall & Retention", agent: "recall", kind: "review", title: mk ? "Review request drafted" : "Review request held", detail: mk ? p.name + ": waiting for approval." : p.name + ": " + hold.charAt(0).toLowerCase() + hold.slice(1) + " Nothing goes out.", patientId: p.id, ref: rv.id, source: "Pulse" });
    }
    return { next: { seq, recalls: s.recalls.concat([recall]), reviews }, events, notice: "Recall set for " + fmtDay(due) + "." };
  });
}

export function draftRecall(id: string) {
  apply((s) => {
    const r = s.recalls.find((x) => x.id === id);
    if (!r || r.status !== "due") return r && r.status === "held" ? { next: {}, notice: "Held: " + r.holdReason, tone: "warn" } : null;
    const p = patientOf(s, r.patientId)!;
    const first = p.name.split(" ")[0];
    const draft = r.channel === "post" ? "Letter: Dear " + first + ", you are due your check-up. Please call the practice to arrange a time."
      : r.channel === "phone" ? "Call script: Hi " + first + ", it's the practice. You're due your check-up; can we find you a time?"
        : "Hi " + first + ", you're due your check-up at the practice. Reply to this " + (r.channel === "email" ? "email" : "text") + " or call us and we'll find a time that suits.";
    return { next: { recalls: upd(s.recalls, id, { status: "drafted", draft }) },
      events: [{ actor: "Recall & Retention", agent: "recall", kind: "recall", title: "Recall reminder drafted", detail: p.name + ", by " + r.channel + ". Waiting for approval.", patientId: p.id, ref: id, source: "Pulse" }],
      notice: "Drafted for " + p.name + ". Approve it to send." };
  });
}

export function editRecallDraft(id: string, draft: string) {
  commit({ ...state, recalls: upd(state.recalls, id, { draft }) });
}

export function approveRecalls(ids?: string[]) {
  if (!can(state, "recall:approve").ok) { refuse(can(state, "recall:approve").why); return; }
  apply((s) => {
    const pick = s.recalls.filter((r) => r.status === "drafted" && (!ids || ids.includes(r.id)));
    if (!pick.length) return { next: {}, notice: "Nothing drafted to approve.", tone: "warn" };
    const set = new Set(pick.map((r) => r.id));
    const batchDone = !ids || s.recalls.filter((r) => r.status === "drafted" && !set.has(r.id)).length === 0;
    return { next: { recalls: s.recalls.map((r) => (set.has(r.id) ? { ...r, status: "approved" as const } : r)),
      approvals: batchDone ? upd(s.approvals, "a-recall", { status: "approved" }) : s.approvals,
      actions: batchDone ? s.actions.map((x) => (x.kind === "approve-recalls" ? { ...x, status: "approved" as const } : x)) : s.actions },
      events: [{ actor: actingName(s), kind: "recall", title: pick.length + " recall reminder" + (pick.length > 1 ? "s" : "") + " approved", detail: "Approved, not sent yet. Held recalls stay held.", ref: "a-recall", source: "Pulse" }],
      notice: pick.length + " approved. Send them when ready (simulated)." };
  });
}

export function sendRecalls(ids?: string[]) {
  apply((s) => {
    const pick = s.recalls.filter((r) => r.status === "approved" && (!ids || ids.includes(r.id)));
    if (!pick.length) return { next: {}, notice: "Approve a reminder before sending it.", tone: "warn" };
    const set = new Set(pick.map((r) => r.id));
    return { next: { recalls: s.recalls.map((r) => (set.has(r.id) ? { ...r, status: "sent" as const } : r)) },
      events: pick.map((r) => ({ actor: "Recall & Retention", agent: "recall" as const, kind: "recall" as const, title: "Recall reminder sent (simulated)", detail: patientOf(s, r.patientId)?.name + " by " + r.channel + ". Nothing actually left the demo.", patientId: r.patientId, ref: r.id, source: "Pulse" })),
      notice: pick.length + " marked sent. Simulated: no message left the demo." };
  });
}

export function markRecallBooked(id: string, apptId?: string) {
  apply((s) => {
    const r = s.recalls.find((x) => x.id === id);
    if (!r || r.status === "booked") return null;
    return { next: { recalls: upd(s.recalls, id, { status: "booked", apptId }) },
      events: [{ actor: actingName(s), kind: "recall", title: "Recall booked", detail: patientOf(s, r.patientId)?.name + (apptId ? ", " + apptId : "") + ".", patientId: r.patientId, ref: id, source: "Pulse" }],
      notice: "Recall booked." };
  });
}

export function reviewAction(id: string, step: "approve" | "send") {
  if (!can(state, "review:approve").ok) { refuse(can(state, "review:approve").why); return; }
  apply((s) => {
    const r = s.reviews.find((x) => x.id === id);
    if (!r) return null;
    if (step === "approve" && r.status !== "drafted") return r.status === "held" ? { next: {}, notice: "Held: " + r.holdReason, tone: "warn" } : null;
    if (step === "send" && r.status !== "approved") return { next: {}, notice: "Approve it first.", tone: "warn" };
    const status = step === "approve" ? ("approved" as const) : ("sent" as const);
    return { next: { reviews: upd(s.reviews, id, { status }) },
      events: [{ actor: step === "send" ? "Recall & Retention" : actingName(s), agent: step === "send" ? "recall" : undefined, kind: "review", title: step === "approve" ? "Review request approved" : "Review request sent (simulated)", detail: patientOf(s, r.patientId)?.name + ".", patientId: r.patientId, ref: id, source: "Pulse" }],
      notice: step === "approve" ? "Approved." : "Marked sent (simulated)." };
  });
}

/* ── contact log, templated messages, callbacks ──────────────────────────────── */
const firstName = (name: string) => name.split(" ")[0];

export function logCall(input: { patientId: string | null; name: string; direction: "in" | "out"; text: string; callback?: boolean; ref?: string }): string | null {
  if (!can(state, "enquiry").ok) { refuse(can(state, "enquiry").why); return null; }
  if (!input.name.trim() || !input.text.trim()) { refuse("Add who the call was with and what was said."); return null; }
  let made: string | null = null;
  apply((s) => {
    const { id, seq } = nextId(s, "COM", 2);
    made = id;
    const c: Communication = { id, patientId: input.patientId, name: input.name.trim(), channel: "phone", direction: input.direction,
      template: input.callback ? "Callback needed" : "Call log", text: input.text.trim(), status: input.callback ? "callback" : "logged",
      date: s.clock.date, at: s.clock.at, by: actingName(s), ref: input.ref };
    return { next: { seq, comms: [c].concat(s.comms) },
      events: [{ actor: actingName(s), kind: "comms", title: (input.callback ? "Callback logged: " : "Call logged: ") + c.name, detail: c.text, ref: id, patientId: input.patientId || undefined, source: "Phone and reception log" }],
      notice: id + " logged." };
  });
  return made;
}

/** Why a template can't go to this patient, or "" when it can. Care messages need care consent, marketing needs a yes. */
export function templateBlock(s: DentalState, templateId: string, patientId: string): string {
  const t = s.templates.find((x) => x.id === templateId);
  const p = patientOf(s, patientId);
  if (!t || !p) return "Pick a template and a patient.";
  if (t.purpose === "marketing" && p.prefs.marketing !== true) return p.prefs.marketing === false ? p.name + " said no to marketing." : p.name + " hasn't been asked about marketing yet.";
  if (t.purpose === "care" && p.prefs.care !== true) return "No care-message preference on file for " + p.name + ".";
  if (p.prefs.channel === "phone" || p.prefs.channel === "post") return p.name + " prefers " + (p.prefs.channel === "phone" ? "a phone call" : "letters") + ". Log a call instead.";
  if (t.channel === "email" && !p.email) return "No email address on file for " + p.name + ".";
  return "";
}

export function sendTemplate(templateId: string, patientId: string, ref?: string) {
  if (!can(state, "enquiry").ok) { refuse(can(state, "enquiry").why); return; }
  apply((s) => {
    const t = s.templates.find((x) => x.id === templateId);
    const p = patientOf(s, patientId);
    if (!t || !p) return null;
    const block = templateBlock(s, templateId, patientId);
    if (block) return { next: {}, notice: "Not sent. " + block, tone: "warn" };
    const { id, seq } = nextId(s, "COM", 2);
    const c: Communication = { id, patientId, name: p.name, channel: t.channel, direction: "out", template: t.name,
      text: t.text.replace(/\{first\}/g, firstName(p.name)), status: "sent", date: s.clock.date, at: s.clock.at, by: actingName(s), ref };
    return { next: { seq, comms: [c].concat(s.comms) },
      events: [{ actor: actingName(s), kind: "comms", title: t.name + " sent to " + p.name + " (simulated)", detail: "By " + t.channel + ". Nothing left the browser.", ref: id, patientId, source: "Pulse" }],
      notice: t.name + " sent to " + p.name + " (simulated)." };
  });
}

export function closeCallback(commId: string) {
  const c0 = state.comms.find((x) => x.id === commId);
  const enq0 = c0?.ref ? state.enquiries.find((e) => e.id === c0.ref) : undefined;
  if (enq0?.clinicalFlag && !can(state, "see:clinical").ok) { refuse("A clinician makes this call. Pulse does not triage symptoms."); return; }
  apply((s) => {
    const c = s.comms.find((x) => x.id === commId);
    if (!c || c.status !== "callback") return null;
    const enq = c.ref ? s.enquiries.find((e) => e.id === c.ref) : undefined;
    return { next: { comms: upd(s.comms, commId, { status: "done" as const }),
      enquiries: enq && enq.status === "new" ? upd(s.enquiries, enq.id, { status: "contacted" as const, answeredAt: now(s) }) : s.enquiries },
      events: [{ actor: actingName(s), kind: "comms", title: "Called back: " + c.name, detail: "Callback from " + fmtDay(c.date) + " closed." + (enq && enq.status === "new" ? " " + enq.id + " marked contacted." : ""), ref: commId, patientId: c.patientId || undefined, source: "Phone and reception log" }],
      notice: "Callback to " + c.name + " closed." };
  });
}

/* ── SOP acknowledgements ────────────────────────────────────────────────────── */
export function acknowledgeSop(ackId: string) {
  apply((s) => {
    const a = s.acks.find((x) => x.id === ackId);
    if (!a || a.status === "acknowledged") return null;
    const self = actingStaff(s) === a.staffId;
    return { next: { acks: upd(s.acks, ackId, { status: "acknowledged" as const, at: s.clock.date }) },
      events: [{ actor: actingName(s), kind: "sop", title: a.sopId + " v" + a.v + " acknowledged by " + staffName(s, a.staffId), detail: self ? "Read and acknowledged." : "Recorded by " + actingName(s) + " on their behalf.", ref: a.sopId, source: "Pulse" }],
      notice: staffName(s, a.staffId) + " acknowledged " + a.sopId + " v" + a.v + "." };
  });
}

export function remindAcks(sopId: string) {
  if (!can(state, "sop:propose").ok) { refuse(can(state, "sop:propose").why); return; }
  apply((s) => {
    const pend = s.acks.filter((a) => a.sopId === sopId && a.status === "pending");
    if (!pend.length) return { next: {}, notice: "Everyone has acknowledged " + sopId + "." };
    const today = fmtDay(s.clock.date);
    const fresh = pend.filter((a) => !a.remindedAt || !a.remindedAt.startsWith(today));
    if (!fresh.length) return { next: {}, notice: "Already reminded today.", tone: "warn" };
    const ids = new Set(fresh.map((a) => a.id));
    return { next: { acks: s.acks.map((a) => (ids.has(a.id) ? { ...a, remindedAt: now(s) } : a)) },
      events: [{ actor: actingName(s), kind: "sop", title: "Reminder sent for " + sopId + " (simulated)", detail: fresh.map((a) => staffName(s, a.staffId)).join(", ") + ".", ref: sopId, source: "Pulse" }],
      notice: "Reminded " + fresh.length + " staff (simulated)." };
  });
}

/* ── campaigns ───────────────────────────────────────────────────────────────── */
export const campaignAudience = (s: DentalState) => {
  const yes = s.patients.filter((p) => p.prefs.marketing === true).length;
  return { audience: yes, excluded: s.patients.length - yes };
};

export function draftCampaign(input: { name: string; goal: string; channel: string }): string | null {
  if (!can(state, "review:approve").ok) { refuse(can(state, "review:approve").why); return null; }
  if (!input.name.trim()) { refuse("Give the campaign a name."); return null; }
  let made: string | null = null;
  apply((s) => {
    const { id, seq } = nextId(s, "CMP", 2);
    made = id;
    const c: Campaign = { id, name: input.name.trim(), goal: input.goal.trim() || "Patients who said yes to marketing", channel: input.channel || "SMS", status: "draft", by: actingStaff(s) };
    return { next: { seq, campaigns: [c].concat(s.campaigns) },
      events: [{ actor: actingName(s), kind: "campaign", title: "Campaign drafted: " + c.name, detail: c.goal + ". " + c.channel + ".", ref: id, source: "Pulse" }],
      notice: c.name + " drafted. It needs approval before it goes." };
  });
  return made;
}

export function campaignAction(id: string, step: "approve" | "send") {
  if (!can(state, "review:approve").ok) { refuse(can(state, "review:approve").why); return; }
  apply((s) => {
    const c = s.campaigns.find((x) => x.id === id);
    if (!c) return null;
    if (step === "approve") {
      if (c.status !== "draft") return null;
      return { next: { campaigns: upd(s.campaigns, id, { status: "approved" as const, decidedBy: actingStaff(s) }) },
        events: [{ actor: actingName(s), kind: "campaign", title: "Campaign approved: " + c.name, detail: "Ready to send.", ref: id, source: "Pulse" }],
        notice: c.name + " approved." };
    }
    if (c.status === "sent") return null;
    if (c.status !== "approved") return { next: {}, notice: "Approve it first.", tone: "warn" };
    const { audience, excluded } = campaignAudience(s);
    return { next: { campaigns: upd(s.campaigns, id, { status: "sent" as const, audience, excluded, sentAt: now(s) }) },
      events: [{ actor: actingName(s), kind: "campaign", title: "Campaign sent (simulated): " + c.name, detail: audience + " patients who said yes to marketing. " + excluded + " left out by their preference.", ref: id, source: "Pulse" }],
      notice: c.name + " sent to " + audience + " (simulated). " + excluded + " left out by preference." };
  });
}

/* ── online booking, plans, documents ────────────────────────────────────────── */
export function setOnlineBookable(typeId: string, on: boolean) {
  if (!can(state, "settings").ok) { refuse("Only the owner changes what patients can book online. " + can(state, "settings").why); return; }
  apply((s) => {
    const t = typeOf(s, typeId);
    if (!t || t.online === on) return null;
    if (on && typeId === "T-EMERG") return { next: {}, notice: "Emergency visits need a staff call before booking (SOP-005). They stay off online booking.", tone: "warn" };
    return { next: { types: s.types.map((x) => (x.id === typeId ? { ...x, online: on } : x)) },
      events: [{ actor: actingName(s), kind: "booking", title: t.name + (on ? " opened to online booking" : " taken off online booking"), detail: on ? "Patients can book it from the phone booking page, from the next working day." : "Reception books it after a call.", ref: typeId, source: "Pulse" }],
      notice: t.short + (on ? " is now bookable online." : " is no longer bookable online.") };
  });
}

export function recordPlanDecision(patientId: string, decision: "accepted" | "declined") {
  if (!can(state, "see:patients").ok) { refuse(can(state, "see:patients").why); return; }
  apply((s) => {
    const p = patientOf(s, patientId);
    const pl = p?.plan;
    if (!p || !pl || (pl.status !== "presented" && pl.status !== "proposed")) return null;
    const plan: TreatmentPlan = { ...pl, status: decision, decidedAt: s.clock.date };
    return { next: { patients: upd(s.patients, patientId, { plan }) },
      events: [{ actor: actingName(s), kind: "clinical", title: pl.id + " " + decision, detail: p.name + ", " + eur(pl.value) + ". Plans decided KPI recalculated.", ref: pl.id, patientId, source: "Pulse" }],
      notice: pl.id + " marked " + decision + "." };
  });
}

export function requestDoc(patientId: string, docId: string) {
  if (!can(state, "see:patients").ok) { refuse(can(state, "see:patients").why); return; }
  apply((s) => {
    const p = patientOf(s, patientId);
    const d = p?.docs.find((x) => x.id === docId);
    if (!p || !d || d.status === "on file" || d.status === "requested") return null;
    const { id, seq } = nextId(s, "COM", 2);
    const channel = p.prefs.channel === "phone" ? ("post" as const) : p.prefs.channel;
    const c: Communication = { id, patientId, name: p.name, channel, direction: "out", template: "Form request", text: d.name + " sent to complete before the next visit.", status: "sent", date: s.clock.date, at: s.clock.at, by: actingName(s), ref: docId };
    return { next: { seq, comms: [c].concat(s.comms), patients: upd(s.patients, patientId, { docs: p.docs.map((x) => (x.id === docId ? { ...x, status: "requested" as const, at: s.clock.date } : x)) }) },
      events: [{ actor: actingName(s), kind: "comms", title: d.name + " requested from " + p.name + " (simulated)", detail: "By " + channel + ".", ref: id, patientId, source: "Pulse" }],
      notice: d.name + " requested (simulated)." };
  });
}

export function markDocReceived(patientId: string, docId: string) {
  if (!can(state, "see:patients").ok) { refuse(can(state, "see:patients").why); return; }
  apply((s) => {
    const p = patientOf(s, patientId);
    const d = p?.docs.find((x) => x.id === docId);
    if (!p || !d || d.status === "on file") return null;
    return { next: { patients: upd(s.patients, patientId, { docs: p.docs.map((x) => (x.id === docId ? { ...x, status: "on file" as const, at: s.clock.date } : x)) }) },
      events: [{ actor: actingName(s), kind: "clinical", title: d.name + " on file for " + p.name, detail: "Received " + fmtDay(s.clock.date) + ".", ref: docId, patientId, source: "Pulse" }],
      notice: d.name + " on file." };
  });
}

/* ── SOPs ────────────────────────────────────────────────────────────────────── */
export function createTask(input: { title: string; owner: string; due: string; source: string; link?: Task["link"]; priority?: "High" | "Medium" | "Low" }): string {
  let made = "";
  apply((s) => {
    const { id, seq } = nextId(s, "TSK");
    made = id;
    return { next: { seq, tasks: [{ id, title: input.title, owner: input.owner, due: input.due, status: "open", createdAt: now(s), source: input.source, link: input.link } as Task, ...s.tasks] },
      events: [{ actor: actingName(s), kind: "task", title: "Task created: " + input.title, detail: "Owner " + staffName(s, input.owner) + ", due " + input.due + ". From " + input.source + ".", ref: id, source: "Pulse" }],
      notice: "Task " + id + " created for " + staffName(s, input.owner) + "." };
  });
  const o = state.staff.find((x) => x.id === input.owner);
  bridge.addTask({ id: made, title: input.title, owner: o?.initials || "DO", due: input.due, client: input.link?.label || input.source, priority: input.priority || "Medium" });
  return made;
}

export function exceptionToTask(excId: string) {
  const ex = state.exceptions.find((x) => x.id === excId);
  if (!ex || ex.taskId) return;
  const id = createTask({ title: "Fix " + ex.sopId + ": " + ex.item.toLowerCase(), owner: "st-am", due: fmtDay(addDays(state.clock.date, 4)), source: ex.id,
    link: { page: "Clinical", label: ex.sopId, ui: { clinical: "improvement", sopId: ex.sopId } } });
  apply((s) => ({ next: { exceptions: upd(s.exceptions, excId, { status: "task", taskId: id }) } }));
}

export function proposeVersion(sopId: string, change: string, items: SopVersion["items"]) {
  if (!can(state, "sop:propose").ok) { refuse(can(state, "sop:propose").why); return; }
  apply((s) => {
    const sop = sopOf(s, sopId);
    if (!sop) return null;
    if (sop.versions.some((v) => v.status === "pending")) return { next: {}, notice: "A version is already waiting for approval.", tone: "warn" };
    const cur = approvedVersion(s, sopId)!;
    const [maj, min] = cur.v.split(".").map(Number);
    const v = maj + "." + (min + 1);
    const apId = "a-sop-" + sopId.toLowerCase() + "-" + v.replace(".", "");
    return { next: { sops: upd(s.sops, sopId, { versions: sop.versions.concat([{ v, status: "pending", items, change, proposedBy: actingStaff(s), proposedAt: now(s) }]) }),
      approvals: s.approvals.concat([{ id: apId, kind: "sop", title: "Publish " + sopId + " v" + v + ", " + sop.name, status: "pending", requestedBy: actingStaff(s), at: now(s), ref: sopId }]) },
      events: [{ actor: actingName(s), kind: "sop", title: sopId + " v" + v + " sent for approval", detail: change, ref: sopId, source: "Pulse" }],
      notice: sopId + " v" + v + " is waiting for the owner." };
  });
}

/** Owner approval publishes for future visits. Visits already started keep the version they ran on. */
export function publishVersion(sopId: string) {
  if (!can(state, "sop:publish").ok) { refuse("Only the owner publishes a new version. " + can(state, "sop:publish").why); return; }
  apply((s) => {
    const sop = sopOf(s, sopId);
    const pend = sop?.versions.find((v) => v.status === "pending");
    if (!sop || !pend) return null;
    const prev = approvedVersion(s, sopId);
    const versions = sop.versions.map((v) => (v === pend ? { ...v, status: "approved" as const, approvedBy: actingStaff(s), approvedAt: now(s) } : v.status === "approved" ? { ...v, status: "superseded" as const } : v));
    let moved = 0;
    const appointments = s.appointments.map((a) => {
      if (a.sopId !== sopId || a.sopVersion === pend.v) return a;
      const future = a.date > s.clock.date || (a.date === s.clock.date && a.start > s.clock.at);
      if ((a.status === "confirmed" || a.status === "reserved") && future && Object.keys(a.checklist).length === 0) { moved++; return { ...a, sopVersion: pend.v }; }
      return a;
    });
    let ackN = s.seq.ACK || 0;
    const newAcks: SopAck[] = sopStaff(sop, pend.items).map((staffId) => ({ id: "ACK-" + String(++ackN), sopId, v: pend.v, staffId, status: "pending" as const, due: addDays(s.clock.date, 14) }));
    return { next: { sops: upd(s.sops, sopId, { versions }), appointments, acks: newAcks.concat(s.acks), seq: { ...s.seq, ACK: ackN },
      approvals: s.approvals.map((x) => (x.kind === "sop" && x.ref === sopId && x.status === "pending" ? { ...x, status: "approved" as const } : x)),
      exceptions: s.exceptions.map((e) => (e.sopId === sopId && e.status !== "resolved" && e.version === prev?.v && /recall/i.test(e.item) ? { ...e, status: "resolved" as const } : e)) },
      events: [{ actor: actingName(s), kind: "sop", title: sopId + " v" + pend.v + " published", detail: moved + " upcoming visit" + (moved === 1 ? "" : "s") + " now run on v" + pend.v + ". Visits already done keep v" + (prev?.v || "") + " in their history.", ref: sopId, source: "Pulse" }],
      notice: sopId + " v" + pend.v + " published. " + moved + " upcoming visit" + (moved === 1 ? "" : "s") + " moved over. " + newAcks.length + " staff asked to acknowledge it." };
  });
}

export function rejectVersion(sopId: string) {
  if (!can(state, "sop:publish").ok) { refuse(can(state, "sop:publish").why); return; }
  apply((s) => {
    const sop = sopOf(s, sopId);
    const pend = sop?.versions.find((v) => v.status === "pending");
    if (!sop || !pend) return null;
    return { next: { sops: upd(s.sops, sopId, { versions: sop.versions.map((v) => (v === pend ? { ...v, status: "rejected" as const } : v)) }),
      approvals: s.approvals.map((x) => (x.kind === "sop" && x.ref === sopId && x.status === "pending" ? { ...x, status: "rejected" as const } : x)) },
      events: [{ actor: actingName(s), kind: "sop", title: sopId + " v" + pend.v + " sent back", detail: "Current version stays in use.", ref: sopId, source: "Pulse" }],
      notice: "Sent back. v" + approvedVersion(s, sopId)?.v + " stays in use." };
  });
}

/* ── daily close ─────────────────────────────────────────────────────────────── */
export const ledgerFor = (s: DentalState, date: string) => s.payments.filter((p) => p.date === date && p.posted);
export const observedTotal = (c: DentalState["closes"][number]) => c.observed.card + c.observed.cash + c.observed.links + c.observed.finance;

/** Post the existing receipt once. Never a new charge. */
export function postMissingReceipt(closeId: string) {
  if (!can(state, "close:reconcile").ok) { refuse(can(state, "close:reconcile").why); return; }
  apply((s) => {
    const c = s.closes.find((x) => x.id === closeId);
    if (!c) return null;
    const pay = s.payments.find((p) => p.receipt === c.missingReceipt);
    if (!pay) return null;
    if (pay.posted) return { next: {}, notice: c.missingReceipt + " is already in the ledger. Posted once only.", tone: "warn" };
    const ledger = ledgerFor(s, c.date).reduce((t, p) => t + p.amount, 0) + pay.amount;
    const variance = observedTotal(c) - ledger;
    const inv = pay.invoiceId ? s.invoices.find((x) => x.id === pay.invoiceId) : undefined;
    return {
      next: { payments: upd(s.payments, pay.id, { posted: true, note: "Posted at close review by " + actingName(s) }),
        invoices: inv ? upd(s.invoices, inv.id, { balance: 0, status: "paid", payments: inv.payments.concat([pay.id]) }) : s.invoices,
        patients: pay.patientId ? upd(s.patients, pay.patientId, (p) => ({ balance: Math.max(0, p.balance - pay.amount) })) : s.patients,
        closes: upd(s.closes, closeId, { status: variance === 0 ? "reconciled" : "variance", reconciledBy: variance === 0 ? actingStaff(s) : undefined, reconciledAt: variance === 0 ? now(s) : undefined,
          evidence: c.evidence.concat([{ id: "EVD-" + c.missingReceipt, label: "Receipt " + c.missingReceipt + " posted to the ledger: " + eur(pay.amount), by: actingName(s), at: now(s) }]) }),
        approvals: upd(s.approvals, "a-close", { status: "approved" }),
        actions: s.actions.map((x) => (x.kind === "post-receipt" ? { ...x, status: "approved" as const } : x)),
        sources: upd(s.sources, "SRC-sheets", { stale: undefined, lastRefresh: now(s) }) },
      events: [
        { actor: actingName(s), kind: "close", title: c.missingReceipt + " posted to " + fmtDay(c.date) + "'s ledger", detail: eur(pay.amount) + " cash, " + (patientOf(s, pay.patientId)?.name || "") + ". Existing receipt, no new charge. Variance now " + eur(variance) + ".", patientId: pay.patientId, ref: closeId, source: "Pulse" },
        { actor: "Pulse", kind: "kpi", title: "Collected payments recalculated", detail: "+" + eur(pay.amount) + " from the corrected ledger for " + fmtDay(c.date) + ". Audit trail kept.", ref: "collected", source: "Pulse" },
      ],
      notice: variance === 0 ? closeId + " reconciled. Variance " + eur(0) + "." : "Posted. Variance now " + eur(variance) + ".",
    };
  });
}

/** Minimal ledger CSV for the accountant: posted lines inside the period only. */
export function ledgerCsv(s: DentalState, from: string, to: string): { csv: string; rows: number; total: number } {
  const rows = s.payments.filter((p) => p.posted && p.date >= from && p.date <= to).sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);
  const head = "date,time,payment_id,method,reference,invoice,amount_eur";
  const lines = rows.map((p) => [p.date, hhmm(p.at), p.id, p.method, p.ref, p.invoiceId || "", p.amount.toFixed(2)].join(","));
  return { csv: [head].concat(lines).join("\n"), rows: rows.length, total: rows.reduce((t, p) => t + p.amount, 0) };
}

export function recordExport(from: string, to: string, rows: number) {
  if (!can(state, "export").ok) { refuse(can(state, "export").why); return; }
  apply((s) => ({ next: {}, events: [{ actor: actingName(s), kind: "close", title: "Ledger exported for the accountant", detail: rows + " posted lines, " + fmtDay(from) + (from === to ? "" : " to " + fmtDay(to)) + ". CSV downloaded in the browser.", source: "Accountant export (simulated)" }], notice: "CSV ready: " + rows + " lines." }));
}

/* ── KPIs ────────────────────────────────────────────────────────────────────── */
export function setTarget(kpiId: string, to: number) {
  if (!can(state, "kpi:edit").ok) { refuse(can(state, "kpi:edit").why); return; }
  apply((s) => {
    const from = s.kpiTargets[kpiId];
    if (from === to) return null;
    return { next: { kpiTargets: { ...s.kpiTargets, [kpiId]: to }, targetLog: [{ kpiId, from, to, by: actingName(s), at: now(s) }].concat(s.targetLog) },
      events: [{ actor: actingName(s), kind: "kpi", title: "Target changed", detail: kpiId + ": " + from + " to " + to + ". History is not recalculated.", ref: kpiId, source: "Pulse" }],
      notice: "Target updated. Past figures are unchanged." };
  });
}
export const setBoard = (ids: string[]) => commit({ ...state, kpiBoard: ids });
export const setPeriod = (p: DentalState["kpiPeriod"]) => commit({ ...state, kpiPeriod: p });

/* ── agents ──────────────────────────────────────────────────────────────────── */
export function editActionDraft(id: string, draft: string) {
  commit({ ...state, actions: upd(state.actions, id, { draft }) });
}

/** Approving an agent's proposal does the human step it was waiting for, or opens the screen where that step happens. */
export function approveAction(id: string) {
  const x = state.actions.find((a) => a.id === id);
  if (!x || x.status !== "proposed") return;
  if (!can(state, "agent:approve").ok) { refuse(can(state, "agent:approve").why); return; }
  switch (x.kind) {
    case "offer-slot": {
      const rel = state.released.find((r) => r.id === x.ref);
      const wl = state.waitlist.find((w) => w.id === "WL-07") || state.waitlist.find((w) => w.status === "waiting");
      if (rel && wl) openBooking({ typeId: wl.typeId, enquiryId: wl.enquiryId, waitlistId: wl.id, patientId: wl.patientId, slot: { date: rel.date, start: rel.start, staffId: rel.staffId, surgeryId: rel.surgeryId } });
      return;
    }
    case "post-receipt":
      postMissingReceipt(x.ref);
      return;
    case "approve-recalls":
      approveRecalls();
      return;
    case "confirm-calls":
      createTask({ title: "Call unconfirmed bookings 48 hours ahead", owner: "st-ef", due: fmtDay(addDays(state.clock.date, 1)), source: "Practice Performance agent", priority: "High",
        link: { page: "FrontDesk", label: "Front desk", ui: { frontdesk: "today" } } });
      break;
    case "reply-enquiry":
      apply((s) => ({ next: { enquiries: upd(s.enquiries, x.ref, { status: "contacted", answeredAt: now(s) }) },
        events: [{ actor: "Front Desk & Booking", agent: "booking", kind: "enquiry", title: "Reply sent to " + s.enquiries.find((e) => e.id === x.ref)?.name + " (simulated)", detail: "Approved by " + actingName(s) + ". Nothing actually left the demo.", ref: x.ref, source: "Practice email (simulated)" }] }));
      break;
    default:
      break;
  }
  apply((s) => ({ next: { actions: upd(s.actions, id, { status: "approved" }) },
    events: [{ actor: actingName(s), kind: "agent", title: "Approved: " + x.title, detail: agentName(x.agent) + " proposal.", agent: x.agent, ref: x.ref, source: "Pulse" }],
    notice: "Approved." }));
}

export function rejectAction(id: string) {
  apply((s) => {
    const x = s.actions.find((a) => a.id === id);
    if (!x || x.status !== "proposed") return null;
    return { next: { actions: upd(s.actions, id, { status: "rejected" }) },
      events: [{ actor: actingName(s), kind: "agent", title: "Rejected: " + x.title, detail: "Nothing was done. The agent will not retry it.", agent: x.agent, ref: x.ref, source: "Pulse" }],
      notice: "Rejected. Nothing was done." };
  });
}

/* ── systems ─────────────────────────────────────────────────────────────────── */
export function refreshSource(id: string) {
  apply((s) => {
    const src = s.sources.find((x) => x.id === id);
    if (!src || src.status === "manual") return null;
    return { next: { sources: upd(s.sources, id, { lastRefresh: now(s) }) },
      events: [{ actor: "Pulse", kind: "sync", title: src.name + " refreshed (simulated)", detail: "No live connection in this demo. " + (src.status === "access to verify" ? "Access still to verify." : ""), source: src.name }],
      notice: src.name + " refreshed (simulated)." };
  });
}

export function resolveConflict(id: string, choice: "linked" | "kept separate") {
  apply((s) => {
    const c = s.conflicts.find((x) => x.id === id);
    if (!c || c.status !== "open") return null;
    const recalls = choice ? s.recalls.map((r) => (c.patientIds.includes(r.patientId) && r.status === "held" && /duplicate/i.test(r.holdReason || "") ? { ...r, status: "due" as const, holdReason: undefined } : r)) : s.recalls;
    return { next: { conflicts: upd(s.conflicts, id, { status: choice }), recalls, patients: c.kind === "duplicate patient" ? s.patients.map((p) => c.patientIds.includes(p.id) ? { ...p, flags: p.flags.filter((f) => !/duplicate/i.test(f)) } : p) : s.patients },
      events: [{ actor: actingName(s), kind: "sync", title: c.title + ": " + choice, detail: "Recorded in Pulse only. Nothing written back to Coincidental.", patientId: c.patientIds[0], source: "Pulse" }],
      notice: choice === "linked" ? "Linked in Pulse. Coincidental unchanged." : "Kept separate. Coincidental unchanged." };
  });
}

/* ── template links: what the Pulse shell's inbox and approvals mean here ──────── */
/** Inbox keys (ITEMS in data.js) resolved by practice state. */
export function templateResolved(s: DentalState): Record<string, boolean> {
  const hero = s.appointments.find((a) => a.waitlistId === "WL-07" && a.status !== "reserved" && a.status !== "cancelled");
  return {
    slot: !!hero || s.released.every((r) => r.status !== "open"),
    sop: !s.sops.some((x) => x.id === "SOP-003" && x.versions.some((v) => v.status === "pending")),
    close: s.closes.every((c) => c.status === "reconciled"),
    recall: s.recalls.filter((r) => r.status === "drafted").length === 0,
  };
}
/** Approvals ids (PulseLogic APPROVALS) decided by practice state. */
export function templateApproved(s: DentalState): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  s.approvals.forEach((a) => { if (a.status !== "pending") out[a.id] = true; });
  return out;
}
/** Approving in the shell (Approvals page, island, brief) runs the real action. */
export function approveFromShell(id: string) {
  if (id === "a-sop") publishVersion("SOP-003");
  else if (id === "a-recall") approveRecalls();
  else if (id === "a-close") postMissingReceipt("DC-2026-11-27");
}
export function resolveFromShell(key: string) {
  if (key === "slot") {
    // The slot is only filled once the patient pays; acting in the shell opens the agent's offer.
    const x = state.actions.find((a) => a.kind === "offer-slot" && a.status === "proposed");
    bridge.go("Diary", { practiceTab: "day" });
    if (x) approveAction(x.id);
  } else if (key === "sop") publishVersion("SOP-003");
  else if (key === "close") postMissingReceipt("DC-2026-11-27");
  else if (key === "recall") approveRecalls();
}

/* unused-import guard for helpers other modules use through this file */
export type { AgentAction };
export { NURSE_OF };
