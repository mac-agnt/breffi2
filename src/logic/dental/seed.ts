/* The deterministic seed for the practice demo. Reset puts this back exactly.
   Everything here is illustrative: staff, patients, prices, targets and numbers are
   test fixtures for a single two-surgery practice, not facts about any clinic.
   Scenario clock: Monday 30 November 2026, 09:40, Europe/Dublin. */

import { TODAY, SCENARIO_START, addDays, workingDays } from "./format";
import type {
  AgentAction, ApptType, Appointment, Approval, AvailBlock, ChecklistItem, DailyClose, DataConflict, DentalEvent,
  DentalState, Deposit, Enquiry, Communication, MessageTemplate, Campaign, SopAck, Invoice, Patient, Payment, Recall, ReleasedSlot, ReviewRequest, Sop, SopException,
  SourceSystem, Staff, Surgery, SurgeryId, Task, WaitlistEntry,
} from "./types";

/* Data colours: the agent tints already in data.js (FACE_TINTS), reused for appointment types. */
const C = { lemon: "#ffd35c", sky: "#5eaefc", violet: "#a98bff", tangerine: "#ff9f5a", mint: "#4fdaa0", coral: "#ff7b8f", teal: "#38cfd0", lime: "#b5e655" };

export const STAFF: Staff[] = [
  { id: "st-dom", name: "Dr David O'Malley", short: "Dr O'Malley", initials: "DO", role: "dentist", title: "Principal dentist and owner",
    skills: ["T-NPE", "T-EXAM", "T-FILL", "T-EMERG", "T-TPC", "T-EXT", "T-RCT"], tint: C.sky },
  { id: "st-sk", name: "Dr Sinéad Kavanagh", short: "Dr Kavanagh", initials: "SK", role: "dentist", title: "Associate dentist",
    skills: ["T-NPE", "T-EXAM", "T-FILL", "T-EMERG", "T-TPC", "T-EXT"], tint: C.violet },
  { id: "st-ob", name: "Orla Brennan", short: "Orla", initials: "OB", role: "hygienist", title: "Dental hygienist", skills: ["T-HYG"], tint: C.mint },
  { id: "st-cd", name: "Ciara Doyle", short: "Ciara", initials: "CD", role: "nurse", title: "Dental nurse, Surgery 1", skills: [], tint: C.coral },
  { id: "st-mt", name: "Méabh Tobin", short: "Méabh", initials: "MT", role: "nurse", title: "Dental nurse, Surgery 2", skills: [], tint: C.teal },
  { id: "st-am", name: "Aoife Malone", short: "Aoife", initials: "AM", role: "manager", title: "Practice manager", skills: [], tint: C.tangerine },
  { id: "st-ef", name: "Emma Fitzgerald", short: "Emma", initials: "EF", role: "reception", title: "Reception", skills: [], tint: C.lemon },
  { id: "st-bh", name: "Brian Hegarty", short: "Brian", initials: "BH", role: "accountant", title: "External accountant, Hegarty & Co", skills: [], tint: C.lime },
];

export const SURGERIES: Surgery[] = [
  { id: "S1", name: "Surgery 1", kit: ["Intraoral X-ray sensor", "Rotary endo motor"] },
  { id: "S2", name: "Surgery 2", kit: ["Intraoral X-ray sensor", "Ultrasonic scaler", "Rotary endo motor"] },
];

/** Nurse who works each surgery, for checklist sign-offs. */
export const NURSE_OF: Record<SurgeryId, string> = { S1: "st-cd", S2: "st-mt" };

export const TYPES: ApptType[] = [
  { id: "T-NPE", name: "New patient examination", short: "New patient exam", minutes: 45, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["exam"], deposit: 20, online: true, sop: "SOP-003", color: C.lemon,
    lines: [{ code: "NPE", label: "New patient examination", amount: 75 }, { code: "BW2", label: "Bitewing radiographs (2)", amount: 45 }],
    note: "First visit with a dentist. Needs an exam block and an X-ray sensor in the room." },
  { id: "T-EXAM", name: "Routine examination", short: "Routine exam", minutes: 30, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["exam"], deposit: 0, online: true, sop: "SOP-001", color: C.sky,
    lines: [{ code: "EX", label: "Routine examination", amount: 60 }], note: "Existing patients on recall." },
  { id: "T-HYG", name: "Hygiene visit", short: "Hygiene", minutes: 45, roles: ["hygienist"], rooms: ["S2"],
    blocks: ["hygiene"], deposit: 20, online: true, sop: "SOP-002", color: C.mint,
    lines: [{ code: "SP", label: "Scale and polish", amount: 85 }], note: "Hygienist only, in Surgery 2 where the scaler is." },
  { id: "T-FILL", name: "Composite filling", short: "Filling", minutes: 60, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["treatment"], deposit: 0, online: false, sop: "SOP-004", color: C.violet,
    lines: [{ code: "CF1", label: "Composite filling, one surface", amount: 140 }], note: "Booked from a treatment plan, not online." },
  { id: "T-EMERG", name: "Emergency appointment", short: "Emergency", minutes: 30, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["emergency", "exam"], deposit: 0, online: false, sop: "SOP-005", color: C.coral,
    lines: [{ code: "EM", label: "Emergency appointment", amount: 65 }], note: "Staff speak to the patient first. Never booked by an agent alone." },
  { id: "T-TPC", name: "Treatment plan consultation", short: "Plan consult", minutes: 45, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["exam", "treatment"], deposit: 0, online: false, sop: "SOP-006", color: C.teal,
    lines: [{ code: "TPC", label: "Treatment plan consultation", amount: 40 }], note: "Larger cases: options, costs and finance explained." },
  { id: "T-EXT", name: "Extraction", short: "Extraction", minutes: 60, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["treatment"], deposit: 0, online: false, sop: null, color: C.tangerine,
    lines: [{ code: "XLA", label: "Simple extraction", amount: 150 }], note: "SOP still to be written." },
  { id: "T-RCT", name: "Root canal, stage 1", short: "Root canal", minutes: 60, roles: ["dentist"], rooms: ["S1", "S2"],
    blocks: ["treatment"], deposit: 0, online: false, sop: null, color: C.lime,
    lines: [{ code: "RCT1", label: "Root canal treatment, stage 1", amount: 350 }], note: "Dr O'Malley only. SOP still to be written." },
];

/* Working blocks, the same each weekday: 720 staffed surgery minutes a day. */
function blocksFor(date: string): AvailBlock[] {
  return [
    { id: date + "-sk-am", date, staffId: "st-sk", surgeryId: "S1", start: 540, end: 780, kinds: ["exam", "treatment", "emergency"], label: "Dr Kavanagh, clinic" },
    { id: date + "-sk-pm", date, staffId: "st-sk", surgeryId: "S1", start: 840, end: 960, kinds: ["treatment", "exam"], label: "Dr Kavanagh, treatment" },
    { id: date + "-ob-am", date, staffId: "st-ob", surgeryId: "S2", start: 540, end: 780, kinds: ["hygiene"], label: "Orla, hygiene" },
    { id: date + "-dom-pm1", date, staffId: "st-dom", surgeryId: "S2", start: 840, end: 900, kinds: ["exam", "emergency"], label: "Dr O'Malley, exams" },
    { id: date + "-dom-pm2", date, staffId: "st-dom", surgeryId: "S2", start: 900, end: 960, kinds: ["treatment"], label: "Dr O'Malley, treatment" },
  ];
}

const P = (id: string, name: string, born: number, phone: string, since: string, extra: Partial<Patient> = {}): Patient => ({
  id, name, born, phone, email: name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") + "@example.ie", since,
  status: "active", prefs: { channel: "sms", care: true, marketing: false }, pmsId: "CX-" + id.slice(3), balance: 0,
  docs: [{ id: id + "-mh", name: "Medical history form", kind: "medical history", status: "on file", at: "2026-06-12" }], flags: [], ...extra,
});

export const PATIENTS: Patient[] = [
  P("PT-1001", "Ciarán Walsh", 1979, "087 *** 2210", "2014"),
  P("PT-1002", "Fiona Brady", 1985, "086 *** 4471", "2016"),
  P("PT-1003", "Declan Moore", 1962, "085 *** 1180", "2009"),
  P("PT-1004", "Aisling Kearney", 1991, "087 *** 9034", "2019"),
  P("PT-1005", "Pádraig Nolan", 1988, "083 *** 5521", "2026-11-18", { status: "new" }),
  P("PT-1006", "Louise Farrell", 1974, "087 *** 6619", "2012"),
  P("PT-1007", "Gerard Hughes", 1958, "086 *** 3307", "2008", { prefs: { channel: "phone", care: true, marketing: false } }),
  P("PT-1008", "Niamh Costello", 1993, "089 *** 7712", "2021", { prefs: { channel: "sms", care: true, marketing: true } }),
  P("PT-1009", "Seán Murphy", 1969, "087 *** 4402", "2011", {
    plan: { id: "TP-031", title: "Crown, upper right first molar", value: 950, status: "presented", financing: "third-party finance",
      presentedAt: "2026-11-20", clinician: "st-sk" },
    docs: [{ id: "PT-1009-mh", name: "Medical history form", kind: "medical history", status: "on file", at: "2026-03-02" },
      { id: "PT-1009-tp", name: "Treatment plan TP-031", kind: "plan", status: "on file", at: "2026-11-20" },
      { id: "PT-1009-cs", name: "Consent for crown", kind: "consent", status: "due", at: "2026-11-30" }] }),
  P("PT-1010", "Eileen Daly", 1951, "085 *** 2093", "2006", { prefs: { channel: "phone", care: true, marketing: false } }),
  P("PT-1011", "Kevin Lynch", 1983, "087 *** 8126", "2017"),
  P("PT-1012", "Grace O'Connor", 1996, "083 *** 1408", "2022", { prefs: { channel: "sms", care: true, marketing: true } }),
  P("PT-1013", "Rory Fitzpatrick", 1977, "086 *** 6650", "2015"),
  P("PT-1014", "Ann Marie Reilly", 1966, "087 *** 3378", "2010", { balance: 175,
    plan: { id: "TP-028", title: "Root canal and crown, lower left", value: 1240, status: "in_progress", financing: "pay as you go",
      presentedAt: "2026-11-06", decidedAt: "2026-11-09", clinician: "st-dom" } }),
  P("PT-1015", "Conor Byrne", 1990, "089 *** 2257", "2020"),
  P("PT-1016", "Deirdre Power", 1972, "087 *** 7741", "2013", {
    plan: { id: "TP-025", title: "Two composite fillings, upper left", value: 260, status: "presented", financing: "pay as you go", presentedAt: "2026-11-10", clinician: "st-sk" },
    docs: [{ id: "PT-1016-mh", name: "Medical history form", kind: "medical history", status: "on file", at: "2026-05-20" },
      { id: "PT-1016-cs", name: "Consent for fillings", kind: "consent", status: "due", at: "2026-11-10" }] }),
  P("PT-1017", "Margaret Kelly", 1947, "01 *** 4489", "2003", { prefs: { channel: "post", care: true, marketing: false }, flags: ["Prefers letters"] }),
  P("PT-1018", "Darragh Quinlan", 2012, "086 *** 9921", "2019", { guardian: "", flags: ["Under 16"] }),
  P("PT-1019", "Siobhán McCarthy", 1981, "087 *** 5504", "2018", { prefs: { channel: "sms", care: null, marketing: null } }),
  P("PT-1020", "Barry Sheridan", 1968, "085 *** 1167", "2012", {
    plan: { id: "TP-019", title: "Hygiene course, three visits", value: 255, status: "in_progress", financing: "pay as you go", presentedAt: "2026-10-20", decidedAt: "2026-10-22", clinician: "st-ob" } }),
  P("PT-1021", "Laura Dunne", 1987, "083 *** 4419", "2019", { prefs: { channel: "email", care: true, marketing: true } }),
  P("PT-1022", "Eoin Tierney", 1999, "089 *** 3361", "2023"),
  P("PT-1023", "Tomás Ryan", 1984, "087 *** 2280", "2018", { balance: 30, flags: ["Missed 2 of last 4"] }),
  P("PT-1024", "Patricia Lawlor", 1955, "086 *** 8813", "2007", {
    plan: { id: "TP-022", title: "Partial denture, lower", value: 1100, status: "presented", financing: "third-party finance", presentedAt: "2026-11-04", clinician: "st-dom" },
    docs: [{ id: "PT-1024-mh", name: "Medical history form", kind: "medical history", status: "expired", at: "2025-09-02" }] }),
  P("PT-1025", "Mark Kinsella", 1980, "087 *** 6627", "2016"),
  P("PT-1026", "Orlaith Duffy", 1994, "089 *** 1094", "2022"),
  P("PT-1027", "James Healy", 1971, "085 *** 7705", "2014"),
  P("PT-1028", "Úna Corcoran", 1960, "087 *** 2286", "2011", { prefs: { channel: "phone", care: true, marketing: false } }),
  P("PT-1029", "Michael Foley", 1976, "086 *** 4478", "2015", {
    plan: { id: "TP-026", title: "Crown, lower right first molar", value: 880, status: "presented", financing: null, presentedAt: "2026-11-12", clinician: "st-dom" } }),
  P("PT-1030", "Rachel Hanlon", 1989, "083 *** 9910", "2020"),
  P("PT-1031", "Sarah Quinn", 1982, "087 *** 3315", "2017", { balance: 50,
    docs: [{ id: "PT-1031-mh", name: "Medical history form", kind: "medical history", status: "on file", at: "2026-09-14" },
      { id: "PT-1031-rc", name: "Cash receipt CASH-050", kind: "receipt", status: "on file", at: "2026-11-27" }] }),
  P("PT-1032", "Peter Coyle", 1973, "086 *** 6602", "2012"),
  P("PT-1033", "Bríd Maguire", 1958, "087 *** 1173", "2009"),
  P("PT-1034", "Nora Keane", 1986, "089 *** 5548", "2021"),
  P("PT-1035", "Alan Cullen", 1979, "087 *** 7790", "2017"),
  P("PT-1036", "Liam Doherty", 1987, "086 *** 4421", "2016", { flags: ["Possible duplicate in Coincidental"] }),
  P("PT-1037", "Hazel Cunningham", 1992, "087 *** 3054", "2026-11-26", { status: "new" }),
  P("PT-1038", "Owen Kirwan", 1985, "083 *** 7781", "2026-11-27", { status: "new" }),
  P("PT-1039", "Clare Moloney", 1970, "087 *** 2245", "2013"),
  P("PT-1040", "Fergal Keogh", 1964, "086 *** 8830", "2010", {
    plan: { id: "TP-021", title: "Extraction, upper left, and implant referral", value: 420, status: "presented", financing: null, presentedAt: "2026-10-29", clinician: "st-sk" },
    docs: [{ id: "PT-1040-mh", name: "Medical history form", kind: "medical history", status: "on file", at: "2026-04-11" },
      { id: "PT-1040-rf", name: "Implant referral letter", kind: "referral", status: "due", at: "2026-10-29" }] }),
  P("PT-1041", "Yvonne Carroll", 1983, "085 *** 6619", "2018"),
  P("PT-1042", "Shane Mulligan", 1997, "089 *** 4486", "2022"),
  P("PT-1043", "Treasa Ní Bhriain", 1990, "087 *** 1129", "2020"),
  P("PT-1044", "Colm Brophy", 1961, "086 *** 3392", "2008"),
  P("PT-1045", "Ger Fennelly", 1975, "087 *** 5503", "2014", { prefs: { channel: "phone", care: true, marketing: false }, flags: ["No texts, phone only"] }),
  P("PT-1046", "Lisa Whelan", 1988, "083 *** 2217", "2019"),
  P("PT-1047", "Dermot Lyons", 1979, "087 *** 6688", "2026-11-27", { status: "new", docs: [{ id: "PT-1047-mh", name: "Medical history form", kind: "medical history", status: "due", at: "2026-11-27" }] }),
];

/* Today's diary. 570 of 720 staffed minutes are confirmed (79.2%); APT-1127 was cancelled at 09:31. */
const A = (id: string, patientId: string, typeId: string, staffId: string, surgeryId: SurgeryId, start: number, status: Appointment["status"],
  extra: Partial<Appointment> = {}): Appointment => {
  const t = TYPES.find((x) => x.id === typeId)!;
  return { id, patientId, typeId, staffId, surgeryId, date: TODAY, start, end: start + t.minutes, status, source: "phone",
    createdAt: "2026-11-1" + (id.charCodeAt(id.length - 1) % 9) + ", 10:00", sopId: t.sop, sopVersion: t.sop ? SOP_CURRENT[t.sop] : null,
    checklist: {}, ...extra };
};
const SOP_CURRENT: Record<string, string> = { "SOP-001": "2.1", "SOP-002": "1.4", "SOP-003": "1.2", "SOP-004": "1.0", "SOP-005": "1.1", "SOP-006": "1.0" };

const tick = (by: string, at: string) => ({ by, at });

const TODAY_APPTS: Appointment[] = [
  A("APT-1101", "PT-1002", "T-EXAM", "st-sk", "S1", 540, "checked_out", { checkedInAt: "08:52", checkoutAt: "09:34", invoiceId: "INV-4801",
    checklist: { e1: tick("st-ef", "08:52"), e2: tick("st-cd", "08:55"), e3: tick("st-sk", "09:28"), e4: tick("st-ef", "09:33") },
    completion: { by: "st-sk", at: "09:29", lines: [{ code: "EX", label: "Routine examination", amount: 60 }] } }),
  A("APT-1102", "PT-1003", "T-FILL", "st-sk", "S1", 570, "arrived", { checkedInAt: "09:31", checklist: { f1: tick("st-ef", "09:31"), f2: tick("st-cd", "09:33") } }),
  A("APT-1103", "PT-1004", "T-EXAM", "st-sk", "S1", 630, "confirmed"),
  A("APT-1104", "PT-1005", "T-NPE", "st-sk", "S1", 660, "confirmed", { depositId: "DEP-311", source: "web" }),
  A("APT-1105", "PT-1009", "T-TPC", "st-sk", "S1", 735, "confirmed", { note: "Crown plan TP-031: finance options to go through" }),
  A("APT-1106", "PT-1006", "T-FILL", "st-sk", "S1", 840, "confirmed"),
  A("APT-1107", "PT-1007", "T-EXT", "st-sk", "S1", 900, "confirmed"),
  A("APT-1110", "PT-1008", "T-HYG", "st-ob", "S2", 540, "checked_out", { depositId: "DEP-305", checkedInAt: "08:56", checkoutAt: "09:39",
    invoiceId: "INV-4802", checklist: { h1: tick("st-ef", "08:56"), h2: tick("st-mt", "08:58"), h3: tick("st-ob", "09:40"), h4: tick("st-ef", "09:42") },
    completion: { by: "st-ob", at: "09:40", lines: [{ code: "SP", label: "Scale and polish", amount: 85 }] } }),
  A("APT-1111", "PT-1010", "T-HYG", "st-ob", "S2", 585, "arrived", { depositId: "DEP-306", checkedInAt: "09:38", checklist: { h1: tick("st-ef", "09:38") } }),
  A("APT-1112", "PT-1012", "T-HYG", "st-ob", "S2", 630, "confirmed", { depositId: "DEP-307", source: "online booking" }),
  A("APT-1113", "PT-1013", "T-HYG", "st-ob", "S2", 720, "confirmed", { depositId: "DEP-308" }),
  A("APT-1127", "PT-1011", "T-TPC", "st-dom", "S2", 855, "cancelled", { cancelReason: "Rang at 09:31: child sick, will rebook" }),
  A("APT-1128", "PT-1014", "T-RCT", "st-dom", "S2", 900, "confirmed", { note: "Plan TP-028, stage 1" }),
];

/* The rest of the week: generated once from a fixed seed so the diary is always the same. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weekAhead(): { appts: Appointment[]; deposits: Deposit[] } {
  const r = rng(4127);
  const appts: Appointment[] = [];
  const deposits: Deposit[] = [];
  const pool = PATIENTS.filter((p) => !["PT-1005", "PT-1037", "PT-1038", "PT-1047", "PT-1011"].includes(p.id)).map((p) => p.id);
  let n = 1140, pi = 0, dn = 320;
  const days = workingDays(addDays(TODAY, 1), 4);
  for (const date of days) {
    for (const b of blocksFor(date)) {
      const staff = STAFF.find((s) => s.id === b.staffId)!;
      const fits = TYPES.filter((t) => staff.skills.includes(t.id) && t.blocks.some((k) => b.kinds.includes(k)) && t.rooms.includes(b.surgeryId) && t.id !== "T-NPE" && t.id !== "T-EMERG");
      let at = b.start;
      while (at < b.end) {
        if (r() < 0.24) { at += r() < 0.5 ? 15 : 30; continue; }
        const t = fits[Math.floor(r() * fits.length)];
        if (!t || at + t.minutes > b.end) break;
        const id = "APT-" + n++;
        const patientId = pool[pi++ % pool.length];
        let depositId: string | undefined;
        if (t.deposit) {
          depositId = "DEP-" + dn++;
          deposits.push({ id: depositId, apptId: id, patientId, amount: t.deposit, method: "payment link", status: "paid", requestedAt: "2026-11-2" + (n % 7), paidAt: "2026-11-2" + (n % 7) });
        }
        appts.push({ id, patientId, typeId: t.id, staffId: b.staffId, surgeryId: b.surgeryId, date, start: at, end: at + t.minutes,
          status: "confirmed", source: r() < 0.2 ? "online booking" : "phone", createdAt: "2026-11-2" + (n % 7), depositId,
          sopId: t.sop, sopVersion: t.sop ? SOP_CURRENT[t.sop] : null, checklist: {} });
        at += t.minutes;
      }
    }
  }
  return { appts, deposits };
}

/* Three reservations waiting on a deposit, and two new patient exams later in the week on SOP-003 v1.2. */
function reservations(): { appts: Appointment[]; deposits: Deposit[] } {
  const d = workingDays(addDays(TODAY, 1), 4);
  const mk = (id: string, patientId: string, typeId: string, staffId: string, surgeryId: SurgeryId, date: string, start: number, status: Appointment["status"], depId: string, depStatus: Deposit["status"]) => {
    const t = TYPES.find((x) => x.id === typeId)!;
    return {
      appt: { id, patientId, typeId, staffId, surgeryId, date, start, end: start + t.minutes, status, source: "phone" as const, createdAt: "2026-11-27",
        depositId: depId, sopId: t.sop, sopVersion: t.sop ? SOP_CURRENT[t.sop] : null, checklist: {} },
      dep: { id: depId, apptId: id, patientId, amount: t.deposit, method: "payment link" as const, status: depStatus, requestedAt: "2026-11-27",
        paidAt: depStatus === "paid" ? "2026-11-28" : undefined },
    };
  };
  const rows = [
    mk("APT-1190", "PT-1037", "T-NPE", "st-dom", "S2", d[0], 840, "reserved", "DEP-390", "requested"),
    mk("APT-1191", "PT-1025", "T-HYG", "st-ob", "S2", d[2], 540, "reserved", "DEP-391", "requested"),
    mk("APT-1192", "PT-1038", "T-NPE", "st-dom", "S2", d[3], 840, "reserved", "DEP-392", "requested"),
    mk("APT-1193", "PT-1046", "T-NPE", "st-sk", "S1", d[1], 540, "confirmed", "DEP-393", "paid"),
  ];
  return { appts: rows.map((x) => x.appt), deposits: rows.map((x) => x.dep) };
}

/* Generated appointments must not collide with the reservations: drop any that overlap. */
function mergeWeek(): { appts: Appointment[]; deposits: Deposit[] } {
  const w = weekAhead();
  const r = reservations();
  const clash = (a: Appointment) => r.appts.some((b) => b.date === a.date && (b.surgeryId === a.surgeryId || b.staffId === a.staffId) && a.start < b.end && b.start < a.end);
  const keep = w.appts.filter((a) => !clash(a));
  const kept = new Set(keep.map((a) => a.id));
  return { appts: keep.concat(r.appts), deposits: w.deposits.filter((d) => kept.has(d.apptId)).concat(r.deposits) };
}

const TODAY_DEPOSITS: Deposit[] = [
  { id: "DEP-305", apptId: "APT-1110", patientId: "PT-1008", amount: 20, method: "payment link", status: "applied", requestedAt: "2026-11-20", paidAt: "2026-11-20", appliedTo: "INV-4802" },
  { id: "DEP-306", apptId: "APT-1111", patientId: "PT-1010", amount: 20, method: "card on phone", status: "paid", requestedAt: "2026-11-21", paidAt: "2026-11-21" },
  { id: "DEP-307", apptId: "APT-1112", patientId: "PT-1012", amount: 20, method: "payment link", status: "paid", requestedAt: "2026-11-24", paidAt: "2026-11-24" },
  { id: "DEP-308", apptId: "APT-1113", patientId: "PT-1013", amount: 20, method: "payment link", status: "paid", requestedAt: "2026-11-25", paidAt: "2026-11-25" },
  { id: "DEP-311", apptId: "APT-1104", patientId: "PT-1005", amount: 20, method: "payment link", status: "paid", requestedAt: "2026-11-18", paidAt: "2026-11-18" },
];

/* Friday 27 November, cutoff 18:00. The terminal, cash tin, links and finance settlement add to €1,850;
   the ledger has €1,800 because paper receipt CASH-050 was never entered. */
const FRI = "2026-11-27";
const PAYMENTS: Payment[] = [
  { id: "PAY-2701", date: FRI, at: 555, patientId: "PT-1015", amount: 85, method: "card (POS)", ref: "Z-1127 #01", posted: true },
  { id: "PAY-2702", date: FRI, at: 600, patientId: "PT-1016", amount: 120, method: "card (POS)", ref: "Z-1127 #02", posted: true },
  { id: "PAY-2703", date: FRI, at: 628, patientId: "PT-1020", amount: 250, method: "payment link", ref: "LNK-8812", posted: true, note: "Crown deposit" },
  { id: "PAY-2704", date: FRI, at: 661, patientId: "PT-1024", amount: 60, method: "cash", ref: "CASH-048", posted: true, receipt: "CASH-048" },
  { id: "PAY-2705", date: FRI, at: 702, patientId: "PT-1027", amount: 95, method: "card (POS)", ref: "Z-1127 #03", posted: true },
  { id: "PAY-2706", date: FRI, at: 760, patientId: "PT-1029", amount: 180, method: "card (POS)", ref: "Z-1127 #04", posted: true },
  { id: "PAY-2707", date: FRI, at: 812, patientId: "PT-1032", amount: 300, method: "payment link", ref: "LNK-8819", posted: true, note: "Plan instalment" },
  { id: "PAY-2708", date: FRI, at: 868, patientId: "PT-1033", amount: 70, method: "card (POS)", ref: "Z-1127 #05", posted: true },
  { id: "PAY-2709", date: FRI, at: 905, patientId: "PT-1034", amount: 40, method: "cash", ref: "CASH-049", posted: true, receipt: "CASH-049" },
  { id: "PAY-2710", date: FRI, at: 940, patientId: "PT-1035", amount: 150, method: "card (POS)", ref: "Z-1127 #06", posted: true },
  { id: "PAY-2711", date: FRI, at: 990, patientId: "PT-1039", amount: 450, method: "third-party finance", ref: "FIN-SETTLE-2211", posted: true, note: "Finance settlement, plan TP-024" },
  { id: "PAY-2712", date: FRI, at: 980, patientId: "PT-1031", invoiceId: "INV-4791", amount: 50, method: "cash", ref: "CASH-050", posted: false, receipt: "CASH-050",
    note: "Paper receipt scanned at 18:02, not entered in the ledger" },
  // Monday so far
  { id: "PAY-3001", date: TODAY, at: 574, patientId: "PT-1002", invoiceId: "INV-4801", amount: 60, method: "card (POS)", ref: "Z-1130 #01", posted: true },
  { id: "PAY-3002", date: TODAY, at: 579, patientId: "PT-1008", invoiceId: "INV-4802", amount: 65, method: "card (POS)", ref: "Z-1130 #02", posted: true },
];

const INVOICES: Invoice[] = [
  { id: "INV-4791", patientId: "PT-1031", date: FRI, lines: [{ code: "REV", label: "Post-extraction review", amount: 50 }], total: 50, depositApplied: 0,
    balance: 50, status: "issued", payments: [] },
  { id: "INV-4801", patientId: "PT-1002", apptId: "APT-1101", date: TODAY, lines: [{ code: "EX", label: "Routine examination", amount: 60 }], total: 60,
    depositApplied: 0, balance: 0, status: "paid", payments: ["PAY-3001"] },
  { id: "INV-4802", patientId: "PT-1008", apptId: "APT-1110", date: TODAY, lines: [{ code: "SP", label: "Scale and polish", amount: 85 }], total: 85,
    depositApplied: 20, balance: 0, status: "paid", payments: ["PAY-3002"] },
  { id: "INV-4776", patientId: "PT-1023", date: "2026-11-12", lines: [{ code: "FTA", label: "Missed appointment fee", amount: 30 }], total: 30,
    depositApplied: 0, balance: 30, status: "issued", payments: [] },
  { id: "INV-4783", patientId: "PT-1014", date: "2026-11-23", lines: [{ code: "RCT1", label: "Root canal treatment, stage 1", amount: 350 }],
    total: 350, depositApplied: 175, balance: 175, status: "part paid", payments: [] },
];

const CLOSES: DailyClose[] = [
  { id: "DC-2026-11-27", date: FRI, cutoff: "18:00", observed: { card: 700, cash: 150, links: 550, finance: 450 }, status: "variance", missingReceipt: "CASH-050",
    evidence: [
      { id: "EVD-1", label: "Card terminal batch Z-1127: 6 payments, €700", by: "POS export (simulated)", at: "Fri 27 Nov, 18:01" },
      { id: "EVD-2", label: "Cash count sheet: €150 in the tin", by: "Emma Fitzgerald", at: "Fri 27 Nov, 18:05" },
      { id: "EVD-3", label: "Payment links settled: 2 payments, €550", by: "Payment link report (simulated)", at: "Fri 27 Nov, 18:10" },
      { id: "EVD-4", label: "Finance settlement FIN-SETTLE-2211: €450", by: "Finance provider statement (simulated)", at: "Fri 27 Nov, 18:10" },
    ] },
];

const ITEMS_SOP3_12: ChecklistItem[] = [
  { id: "n1", label: "Medical history form on file and in date", role: "reception", required: true, stage: "before" },
  { id: "n2", label: "Deposit received and shown on the visit", role: "reception", required: true, stage: "before" },
  { id: "n3", label: "Room ready: exam kit and X-ray sensor set out", role: "nurse", required: true, stage: "before" },
  { id: "n4", label: "Consent and sign-off status recorded", role: "nurse", required: true, stage: "during" },
  { id: "n5", label: "Checkout handoff assigned to reception", role: "nurse", required: true, stage: "after" },
  { id: "n6", label: "Recall review: interval noted by the clinician", role: "clinician", required: false, stage: "after" },
  { id: "n7", label: "Review request preference checked", role: "reception", required: false, stage: "after" },
];
const ITEMS_SOP3_13: ChecklistItem[] = [
  ITEMS_SOP3_12[0], ITEMS_SOP3_12[1], ITEMS_SOP3_12[2], ITEMS_SOP3_12[3],
  { id: "n6", label: "Recall review: interval recorded by the clinician before handoff", role: "clinician", required: true, stage: "during" },
  ITEMS_SOP3_12[4],
  { id: "n8", label: "Recall date confirmed with the patient at checkout", role: "reception", required: true, stage: "after" },
  ITEMS_SOP3_12[6],
];

const S = (id: string, name: string, typeIds: string[], v: string, items: ChecklistItem[], history: Sop["history"], change: string): Sop => ({
  id, name, typeIds, owner: "st-am", clinicalReview: "Clinical steps live in the clinician's own protocol. This checklist covers the practice's administrative workflow only.",
  versions: [{ v, status: "approved", items, change, proposedBy: "st-am", proposedAt: "2026-10-12", approvedBy: "st-dom", approvedAt: "2026-10-14" }], history,
});

const SOPS: Sop[] = [
  S("SOP-001", "Routine examination", ["T-EXAM"], "2.1", [
    { id: "e1", label: "Arrival recorded and details checked", role: "reception", required: true, stage: "before" },
    { id: "e2", label: "Room ready", role: "nurse", required: true, stage: "before" },
    { id: "e3", label: "Recall interval noted by the clinician", role: "clinician", required: true, stage: "after" },
    { id: "e4", label: "Next visit offered at checkout", role: "reception", required: false, stage: "after" },
  ], { done: 212, due: 224, visits: 56 }, "Next visit offered at checkout added as optional"),
  S("SOP-002", "Hygiene visit", ["T-HYG"], "1.4", [
    { id: "h1", label: "Arrival recorded, deposit shown on the visit", role: "reception", required: true, stage: "before" },
    { id: "h2", label: "Medical history form in date", role: "nurse", required: true, stage: "before" },
    { id: "h3", label: "Hygiene notes signed off by the hygienist", role: "clinician", required: true, stage: "during" },
    { id: "h4", label: "Next hygiene visit offered", role: "reception", required: false, stage: "after" },
  ], { done: 176, due: 180, visits: 45 }, "Deposit check moved to arrival"),
  S("SOP-003", "New patient examination", ["T-NPE"], "1.2", ITEMS_SOP3_12, { done: 84, due: 92, visits: 23 }, "Deposit check added before the visit"),
  S("SOP-004", "Composite filling", ["T-FILL"], "1.0", [
    { id: "f1", label: "Arrival recorded and plan item matched", role: "reception", required: true, stage: "before" },
    { id: "f2", label: "Consent form for the plan item on file", role: "nurse", required: true, stage: "before" },
    { id: "f3", label: "Room ready", role: "nurse", required: true, stage: "before" },
    { id: "f4", label: "Plan item marked delivered by the clinician", role: "clinician", required: true, stage: "after" },
  ], { done: 58, due: 64, visits: 16 }, "First version"),
  S("SOP-005", "Emergency appointment", ["T-EMERG"], "1.1", [
    { id: "m1", label: "Staff spoke to the patient before booking", role: "reception", required: true, stage: "before" },
    { id: "m2", label: "Medical history form in date", role: "nurse", required: true, stage: "before" },
    { id: "m3", label: "Follow-up booked or declined", role: "reception", required: true, stage: "after" },
  ], { done: 30, due: 36, visits: 9 }, "Staff call before booking made required"),
  S("SOP-006", "Treatment plan presentation", ["T-TPC"], "1.0", [
    { id: "p1", label: "Plan and costs printed for the patient", role: "reception", required: true, stage: "before" },
    { id: "p2", label: "Finance options explained if over €500", role: "manager", required: false, stage: "during" },
    { id: "p3", label: "Decision or follow-up date recorded", role: "reception", required: true, stage: "after" },
  ], { done: 26, due: 28, visits: 7 }, "First version"),
];
SOPS[2].versions.push({ v: "1.3", status: "pending", items: ITEMS_SOP3_13,
  change: "Recall review becomes required. The clinician records the interval before handoff and reception confirms the date at checkout. Raised from EXC-014.",
  proposedBy: "st-am", proposedAt: "Fri 27 Nov, 16:10" });

/** The rest of the ~20 procedures, to agree in discovery before any SOP is written. */
export const SOP_CATALOGUE = [
  "Extraction", "Root canal, stage 1", "Root canal, completion", "Crown preparation", "Crown fit", "Bridge", "Denture stages",
  "Whitening", "Fissure sealants", "Child examination", "Orthodontic consultation", "Implant consultation", "Periodontal therapy", "Night guard",
];

const EXCEPTIONS: SopException[] = [
  { id: "EXC-014", sopId: "SOP-003", version: "1.2", item: "Recall review", detail: "Skipped on 4 of 23 new patient visits in the last 30 days, so 4 patients left with no recall date.",
    apptIds: [], openedBy: "st-am", openedAt: "Thu 26 Nov, 11:20", status: "task", taskId: "TSK-208" },
  { id: "EXC-015", sopId: "SOP-002", version: "1.4", item: "Medical history form in date", detail: "Two hygiene visits started with a form over 12 months old.",
    apptIds: [], openedBy: "st-am", openedAt: "Fri 27 Nov, 12:05", status: "open" },
];

const TASKS: Task[] = [
  { id: "TSK-208", title: "Draft SOP-003 v1.3: make recall review required", owner: "st-am", due: "Fri 27 Nov", status: "done", createdAt: "Thu 26 Nov, 11:24",
    source: "EXC-014", link: { page: "Clinical", label: "SOP-003", ui: { clinical: "improvement", sopId: "SOP-003" } } },
  { id: "TSK-209", title: "Chase 3 unpaid deposit links for next week", owner: "st-ef", due: "Today", status: "open", createdAt: "Mon 30 Nov, 07:00",
    source: "Front Desk & Booking agent", link: { page: "FrontDesk", label: "Front desk", ui: { frontdesk: "today" } } },
  { id: "TSK-210", title: "Ask the Coincidental vendor about the online booking module and API access", owner: "st-am", due: "Fri 4 Dec", status: "open",
    createdAt: "Wed 25 Nov, 15:00", source: "Discovery", link: { page: "Settings", label: "Systems" } },
];

const ENQ = (id: string, date: string, at: number, channel: Enquiry["channel"], source: Enquiry["source"], name: string, typeId: string,
  request: string, status: Enquiry["status"], extra: Partial<Enquiry> = {}): Enquiry => ({
  id, date, at, channel, source, name, phone: "08" + (id.charCodeAt(5) % 9) + " *** " + (1000 + (at * 7) % 8999), typeId, request,
  prefContact: "sms", status, owner: "st-ef", ...extra,
});

const ENQUIRIES: Enquiry[] = [
  ENQ("ENQ-053", "2026-11-19", 605, "phone", "Google search", "Pádraig Nolan", "T-NPE", "New patient check-up", "booked", { patientId: "PT-1005", apptId: "APT-1104", answeredAt: "Thu 19 Nov, 10:05" }),
  ENQ("ENQ-054", "2026-11-19", 870, "web", "Website", "Gráinne Holland", "T-TPC", "Cost of Invisalign", "lost", { lostReason: "Wanted orthodontics we don't offer", answeredAt: "Thu 19 Nov, 15:40" }),
  ENQ("ENQ-055", "2026-11-20", 560, "phone", "Referral", "Yvonne Carroll", "T-EXAM", "Check-up, referred by her sister", "booked", { patientId: "PT-1041", answeredAt: "Fri 20 Nov, 09:20" }),
  ENQ("ENQ-056", "2026-11-23", 640, "phone", "Google search", "Fintan Roche", "T-EMERG", "Broken filling", "lost", { lostReason: "No same-day slot, went elsewhere", answeredAt: "Mon 23 Nov, 10:40" }),
  ENQ("ENQ-057", "2026-11-24", 545, "whatsapp", "Existing patient", "Shane Mulligan", "T-HYG", "Hygiene visit", "booked", { patientId: "PT-1042", answeredAt: "Tue 24 Nov, 09:30" }),
  ENQ("ENQ-058", "2026-11-25", 700, "phone", "Google search", "Hazel Cunningham", "T-NPE", "New patient, moved to the area", "booked", { patientId: "PT-1037", apptId: "APT-1190", answeredAt: "Wed 25 Nov, 11:40" }),
  ENQ("ENQ-059", "2026-11-26", 610, "web", "Google Business Profile", "Lisa Whelan", "T-NPE", "New patient exam", "booked", { patientId: "PT-1046", apptId: "APT-1193", prefContact: "email", answeredAt: "Thu 26 Nov, 10:30" }),
  ENQ("ENQ-060", "2026-11-26", 930, "phone", "Walk past", "Owen Kirwan", "T-NPE", "New patient check-up", "booked", { patientId: "PT-1038", apptId: "APT-1192", answeredAt: "Thu 26 Nov, 15:30" }),
  ENQ("ENQ-061", "2026-11-27", 615, "phone", "Social", "Ruth Nevin", "T-HYG", "Price of a clean", "contacted", { answeredAt: "Fri 27 Nov, 10:15", request: "Price of a clean, will call back" }),
  ENQ("ENQ-062", "2026-11-27", 1072, "phone", "Google search", "Dermot Lyons", "T-EMERG", "Voicemail: pain and swelling, lower left, since Thursday", "new",
    { patientId: "PT-1047", prefContact: "phone", clinicalFlag: "Mentions swelling. A clinician must call back. Pulse does not triage symptoms." }),
  ENQ("ENQ-063", "2026-11-29", 1214, "web", "Website", "Laoise Kenny", "T-TPC", "Whitening: price and how many visits", "new", { prefContact: "email" }),
  ENQ("ENQ-064", TODAY, 552, "phone", "Google search", "Róisín Gallagher", "T-NPE", "New patient check-up, earliest available", "waitlist",
    { answeredAt: "Mon 30 Nov, 09:12", prefContact: "sms" }),
];

const WAITLIST: WaitlistEntry[] = [
  { id: "WL-04", name: "Bríd Maguire", patientId: "PT-1033", typeId: "T-HYG", wants: "Earlier hygiene, mornings", addedAt: "Mon 23 Nov", status: "waiting" },
  { id: "WL-05", name: "Alan Cullen", patientId: "PT-1035", typeId: "T-EXAM", wants: "Friday afternoon exam", addedAt: "Tue 24 Nov", status: "waiting" },
  { id: "WL-06", name: "Nora Keane", patientId: "PT-1034", typeId: "T-FILL", wants: "Filling sooner than 9 Dec", addedAt: "Thu 26 Nov", status: "waiting" },
  { id: "WL-07", name: "Róisín Gallagher", enquiryId: "ENQ-064", typeId: "T-NPE", wants: "Earliest new patient check-up, any dentist, free after 2pm today",
    addedAt: "Mon 30 Nov, 09:14", status: "waiting" },
];

const RELEASED: ReleasedSlot[] = [
  { id: "REL-01", fromApptId: "APT-1127", date: TODAY, start: 855, end: 900, surgeryId: "S2", staffId: "st-dom", at: "Mon 30 Nov, 09:31", status: "open" },
];

const R = (id: string, patientId: string, due: string, status: Recall["status"], extra: Partial<Recall> = {}): Recall => ({
  id, patientId, due, interval: "6 months", setBy: "st-sk", setAt: "2026-05-" + (10 + (id.charCodeAt(5) % 18)), status, channel: "sms", ...extra,
});
const draftFor = (first: string) => "Hi " + first + ", you're due your check-up at the practice. Reply to this text or call us and we'll find a time that suits.";

const RECALLS: Recall[] = [
  R("RC-101", "PT-1001", "2026-11-02", "drafted", { draft: draftFor("Ciarán") }),
  R("RC-102", "PT-1015", "2026-11-05", "drafted", { draft: draftFor("Conor") }),
  R("RC-103", "PT-1016", "2026-11-09", "drafted", { draft: draftFor("Deirdre") }),
  R("RC-104", "PT-1020", "2026-11-11", "drafted", { draft: draftFor("Barry"), setBy: "st-dom" }),
  R("RC-105", "PT-1022", "2026-11-13", "drafted", { draft: draftFor("Eoin") }),
  R("RC-106", "PT-1026", "2026-11-16", "drafted", { draft: draftFor("Orlaith") }),
  R("RC-107", "PT-1030", "2026-11-20", "drafted", { draft: draftFor("Rachel") }),
  R("RC-108", "PT-1021", "2026-11-23", "drafted", { draft: "Hi Laura, you're due your check-up at the practice. Reply to this email or call us and we'll find a time that suits.", channel: "email" }),
  R("RC-109", "PT-1039", "2026-11-25", "due"),
  R("RC-110", "PT-1040", "2026-11-27", "due", { interval: "12 months", setBy: "st-dom" }),
  R("RC-111", "PT-1043", "2026-12-01", "due"),
  R("RC-112", "PT-1044", "2026-12-03", "due", { channel: "phone" }),
  R("RC-113", "PT-1017", "2026-11-04", "held", { channel: "post", holdReason: "Prefers letters. Print and post, or record a new preference." }),
  R("RC-114", "PT-1019", "2026-11-10", "held", { holdReason: "No contact preference on file. Ask at next contact before any message." }),
  R("RC-115", "PT-1018", "2026-11-12", "held", { holdReason: "Under 16: guardian contact missing." }),
  R("RC-116", "PT-1036", "2026-11-18", "held", { holdReason: "Possible duplicate record in Coincidental. Resolve before contacting." }),
  R("RC-117", "PT-1023", "2026-11-21", "held", { interval: "3 months", setBy: "st-dom", holdReason: "Clinician to confirm interval after two missed visits." }),
  R("RC-118", "PT-1045", "2026-11-26", "held", { holdReason: "Asked not to be texted. Phone only." , channel: "phone" }),
];

const REVIEWS: ReviewRequest[] = [
  { id: "RV-21", patientId: "PT-1002", apptId: "APT-1101", status: "held", holdReason: "No marketing preference recorded. Review requests count as marketing." },
  { id: "RV-22", patientId: "PT-1008", apptId: "APT-1110", status: "drafted",
    draft: "Thanks for coming in today, Niamh. If you have a minute, a Google review helps other people find us: [link]. No need to reply." },
  { id: "RV-19", patientId: "PT-1012", status: "sent", draft: "Thanks for coming in, Grace. A Google review helps other people find us: [link]." },
];

const APPROVALS: Approval[] = [
  { id: "a-sop", kind: "sop", title: "Publish SOP-003 v1.3, New patient examination", status: "pending", requestedBy: "st-am", at: "Fri 27 Nov, 16:10", ref: "SOP-003" },
  { id: "a-recall", kind: "recalls", title: "Send 8 recall reminders", status: "pending", requestedBy: "agent:recall", at: "Mon 30 Nov, 07:05", ref: "RC-101" },
  { id: "a-close", kind: "close", title: "Post receipt CASH-050 to Friday's ledger", status: "pending", requestedBy: "agent:finance", at: "Mon 30 Nov, 07:10", ref: "DC-2026-11-27" },
  { id: "a-policy", kind: "policy", title: "€20 deposit for new patient exams and hygiene visits", status: "approved", requestedBy: "st-am", at: "Fri 20 Nov, 12:00", ref: "Booking rules" },
];

const ACTIONS: AgentAction[] = [
  { id: "AQ-1", agent: "booking", kind: "offer-slot", status: "proposed", ref: "REL-01", at: "Mon 30 Nov, 09:35",
    title: "Offer today's 14:15 slot to Róisín Gallagher",
    detail: "Kevin Lynch cancelled his 14:15 with Dr O'Malley. Róisín (ENQ-064) asked for the earliest new patient check-up after 2pm. I checked every gap today; one fits all the booking rules.",
    evidence: [
      { label: "APT-1127 cancelled at 09:31, 45 minutes released", ref: "APT-1127" },
      { label: "WL-07 from ENQ-064, logged by Emma at 09:12", ref: "WL-07" },
      { label: "Surgery 1, 11:45: rejected, 30 minutes free and the exam needs 45" },
      { label: "Surgery 2, 11:15: rejected, Orla Brennan is a hygienist and can't do a new patient exam" },
      { label: "Surgery 2, 14:15: fits. Dr O'Malley's exam block, room has an X-ray sensor, no overlap" },
    ],
    draft: "Hi Róisín, a new patient check-up has opened today at 2:15pm with Dr O'Malley. A €20 deposit holds it and comes off your bill. Reply YES and we'll send the link." },
  { id: "AQ-2", agent: "finance", kind: "post-receipt", status: "proposed", ref: "DC-2026-11-27", at: "Mon 30 Nov, 07:10",
    title: "Post CASH-050 to Friday's ledger",
    detail: "Friday's close is €50 out: €1,850 taken, €1,800 in the ledger. The gap is all cash. Receipt CASH-050 (€50, Sarah Quinn, 16:20) was scanned at 18:02 but never entered. Posting it once closes the gap. No new charge.",
    evidence: [{ label: "Cash count €150 vs cash in ledger €100", ref: "EVD-2" }, { label: "Paper receipt CASH-050, €50, Sarah Quinn", ref: "CASH-050" },
      { label: "INV-4791 still shows €50 owing for the same visit", ref: "INV-4791" }] },
  { id: "AQ-3", agent: "recall", kind: "approve-recalls", status: "proposed", ref: "a-recall", at: "Mon 30 Nov, 07:05",
    title: "8 recall reminders drafted, 6 held",
    detail: "18 patients are due a recall. 8 have a care-message preference on file and are drafted. 6 are held: no preference, a letter, a guardian, a possible duplicate, or a clinician to confirm. 4 more fall due this week.",
    evidence: [{ label: "Due dates set by the clinician at the last exam" }, { label: "Care preferences checked; marketing preferences not used for recalls" }] },
  { id: "AQ-4", agent: "coo", kind: "confirm-calls", status: "proposed", ref: "missedRate", at: "Mon 30 Nov, 07:00",
    title: "Missed appointments are 7.2% against a 5% target",
    detail: "21 of the last 292 closed appointments were no-shows. 17 of the 21 had no deposit and no reply to the reminder. A call 48 hours ahead for unconfirmed bookings is the cheapest fix to try first.",
    evidence: [{ label: "21 no-shows of 292 closed outcomes, 90 days (historical aggregate)", ref: "missedRate" }, { label: "17 of 21 had no deposit and no confirmation" },
      { label: "3 deposit links unpaid for next week", ref: "depositsAwaiting" }] },
  { id: "AQ-5", agent: "booking", kind: "reply-enquiry", status: "proposed", ref: "ENQ-063", at: "Mon 30 Nov, 07:15",
    title: "Reply to Laoise Kenny's whitening enquiry",
    detail: "Web form on Sunday night asking about whitening. It's an administrative question, so I drafted a reply with the consultation first. Prices come from the practice list.",
    evidence: [{ label: "ENQ-063, website form, Sun 29 Nov 20:14", ref: "ENQ-063" }],
    draft: "Hi Laoise, thanks for getting in touch. Whitening starts with a short consultation with one of our dentists, who checks it's suitable and explains the options and costs. Would you like us to book one? Reply with a day that suits." },
  { id: "AQ-6", agent: "booking", kind: "clinical-handoff", status: "handed to staff", ref: "ENQ-062", at: "Mon 30 Nov, 07:15",
    title: "Dermot Lyons left a voicemail about pain and swelling",
    detail: "He mentions swelling. I don't assess symptoms or book emergencies on my own, so this went straight to reception and Dr Kavanagh to call him back.",
    evidence: [{ label: "ENQ-062, voicemail Fri 27 Nov 17:52", ref: "ENQ-062" }] },
];

const SOURCES: SourceSystem[] = [
  { id: "SRC-coin", name: "Coincidental", role: "Clinical system of record: patients, diary, notes, payments, communications", status: "access to verify",
    lastRefresh: "Mon 30 Nov, 07:00", holds: ["Patients", "Appointments", "Clinical notes", "Treatment plans", "Payments", "Communications"],
    maps: [{ from: "Patient", to: "Patient (PT-)" }, { from: "Appointment", to: "Appointment (APT-)" }, { from: "Treatment plan", to: "Treatment plan (TP-)" },
      { from: "Payment", to: "Payment (PAY-)" }],
    note: "Import is simulated in this demo. API access, the online booking module and any write permission are to be confirmed with the vendor. Coincidental stays the system of record; nothing here writes back." },
  { id: "SRC-phone", name: "Phone and reception log", role: "Most enquiries arrive by phone after a web search", status: "manual", lastRefresh: "Live",
    holds: ["Enquiries", "Call notes"], maps: [{ from: "Call", to: "Enquiry (ENQ-)" }], note: "Reception logs each call in Front desk." },
  { id: "SRC-email", name: "Practice email", role: "Web forms and patient emails", status: "access to verify", lastRefresh: "Mon 30 Nov, 07:00",
    holds: ["Enquiries", "Documents"], maps: [{ from: "Web form", to: "Enquiry (ENQ-)" }], note: "Discussed as one of several channels. Which mailboxes, and what may be read, to confirm." },
  { id: "SRC-wa", name: "WhatsApp", role: "Patients message the practice phone", status: "access to verify", lastRefresh: "Not connected",
    holds: ["Messages"], maps: [{ from: "Message", to: "Enquiry (ENQ-)" }], note: "Usage and permitted ingestion to confirm before any production work." },
  { id: "SRC-paper", name: "Paper forms and receipts", role: "Medical history forms, consent, cash receipts", status: "manual", lastRefresh: "Fri 27 Nov, 18:02",
    holds: ["Documents", "Cash receipts"], maps: [{ from: "Scan", to: "Document" }], note: "Scanned at reception. Receipts are matched to the ledger at close." },
  { id: "SRC-pos", name: "Card terminal and payment links", role: "In-person card payments and deposit links", status: "simulated", lastRefresh: "Mon 30 Nov, 09:39",
    holds: ["Card payments", "Deposits"], maps: [{ from: "Terminal batch", to: "Payment (PAY-)" }, { from: "Link payment", to: "Deposit (DEP-)" }],
    note: "Provider not confirmed. Payments here are simulated; no real charge is ever made." },
  { id: "SRC-fin", name: "Third-party patient finance", role: "Larger treatment plans paid over time", status: "simulated", lastRefresh: "Fri 27 Nov, 18:10",
    holds: ["Settlements"], maps: [{ from: "Settlement", to: "Payment (PAY-)" }], note: "Provider not confirmed." },
  { id: "SRC-sheets", name: "Google Sheets cash book", role: "Simple accounting kept by the practice", status: "simulated", lastRefresh: "Fri 27 Nov, 18:20",
    holds: ["Ledger lines"], maps: [{ from: "Row", to: "Ledger line" }], note: "Kept for the accountant today.", stale: "One cash receipt from Friday not entered" },
  { id: "SRC-acct", name: "Accountant export", role: "Minimal ledger CSV for Hegarty & Co", status: "simulated", lastRefresh: "Fri 27 Nov, 18:30",
    holds: ["Ledger CSV"], maps: [{ from: "Ledger line", to: "CSV row" }], note: "Out only. Selected period, posted lines only." },
];

const CONFLICTS: DataConflict[] = [
  { id: "CF-1", kind: "duplicate patient", title: "Two records for Liam Doherty", sourceId: "SRC-coin", patientIds: ["PT-1036"], status: "open",
    detail: "Same name and phone, dates of birth 1987 and 1978. Pulse won't merge them. Check with the patient, then link them or keep them apart." },
  { id: "CF-2", kind: "missing field", title: "Siobhán McCarthy has no contact preference", sourceId: "SRC-coin", patientIds: ["PT-1019"], status: "open",
    detail: "Imported without a care or marketing preference, so her recall is held." },
];

const EV = (id: string, date: string, at: number, actor: string, kind: DentalEvent["kind"], title: string, detail: string, extra: Partial<DentalEvent> = {}): DentalEvent =>
  ({ id, date, at, actor, kind, title, detail, source: "Pulse", ...extra });

const EVENTS: DentalEvent[] = [
  EV("EV-0035", TODAY, 575, "Front Desk & Booking", "agent", "Offer proposed for the 14:15 slot", "Róisín Gallagher matches the released slot. Waiting for reception to confirm.", { agent: "booking", ref: "AQ-1" }),
  EV("EV-0034", TODAY, 573, "Pulse", "booking", "Slot released: today 14:15, Surgery 2", "45 minutes with Dr O'Malley, from APT-1127.", { apptId: "APT-1127", ref: "REL-01" }),
  EV("EV-0033", TODAY, 571, "Emma Fitzgerald", "booking", "Kevin Lynch cancelled today's 14:15", "Child sick, will rebook. Cancelled, not a no-show.", { patientId: "PT-1011", apptId: "APT-1127" }),
  EV("EV-0032", TODAY, 579, "Emma Fitzgerald", "payment", "€65 card payment, Niamh Costello", "INV-4802 paid. €20 deposit applied once.", { patientId: "PT-1008", ref: "INV-4802", source: "Card terminal (simulated)" }),
  EV("EV-0031", TODAY, 578, "Emma Fitzgerald", "visit", "Eileen Daly checked in", "Hygiene with Orla, Surgery 2.", { patientId: "PT-1010", apptId: "APT-1111" }),
  EV("EV-0030", TODAY, 554, "Emma Fitzgerald", "enquiry", "Róisín Gallagher added to the waitlist", "Earliest new patient check-up, free after 2pm today.", { ref: "WL-07" }),
  EV("EV-0029", TODAY, 552, "Emma Fitzgerald", "enquiry", "Phone enquiry logged: ENQ-064", "Róisín Gallagher, new patient check-up. Found us on Google. Prefers text.", { ref: "ENQ-064" }),
  EV("EV-0028", TODAY, 574, "Emma Fitzgerald", "payment", "€60 card payment, Fiona Brady", "INV-4801 paid.", { patientId: "PT-1002", ref: "INV-4801", source: "Card terminal (simulated)" }),
  EV("EV-0027", TODAY, 435, "Front Desk & Booking", "agent", "Voicemail handed to staff", "ENQ-062 mentions swelling. Reception and Dr Kavanagh to call back.", { agent: "booking", ref: "ENQ-062", patientId: "PT-1047" }),
  EV("EV-0026", TODAY, 430, "Finance & Close", "agent", "CASH-050 linked to Friday's close", "Paper receipt €50 explains the whole variance. Waiting for the owner.", { agent: "finance", ref: "DC-2026-11-27", patientId: "PT-1031" }),
  EV("EV-0025", TODAY, 425, "Recall & Retention", "agent", "8 recall reminders drafted, 6 held", "Held for preference, letter, guardian, duplicate or clinician review.", { agent: "recall", ref: "a-recall" }),
  EV("EV-0024", TODAY, 420, "Practice Performance", "agent", "Morning briefing compiled", "Three things need David today.", { agent: "coo" }),
  EV("EV-0023", TODAY, 420, "Coincidental import", "sync", "Overnight import (simulated)", "312 appointments and 1,148 patients read. One possible duplicate found.", { source: "Coincidental (simulated)" }),
  EV("EV-0022", "2026-11-27", 1110, "Finance & Close", "close", "Friday's close is €50 out", "€1,850 taken, €1,800 in the ledger at the 18:00 cutoff.", { agent: "finance", ref: "DC-2026-11-27" }),
  EV("EV-0021", "2026-11-27", 970, "Aoife Malone", "sop", "SOP-003 v1.3 sent for approval", "Recall review becomes required. Raised from EXC-014.", { ref: "SOP-003" }),
  EV("EV-0020", "2026-11-26", 680, "Aoife Malone", "sop", "Exception opened: EXC-014", "Recall review skipped on 4 of 23 new patient visits.", { ref: "EXC-014" }),
];


/* ── front desk contact log, message templates, campaigns ──────────────────────── */
const COM = (id: string, patientId: string | null, name: string, channel: Communication["channel"], direction: Communication["direction"], template: string,
  text: string, status: Communication["status"], date: string, at: number, by: string, ref?: string): Communication =>
  ({ id, patientId, name, channel, direction, template, text, status, date, at, by, ref });

const COMMS: Communication[] = [
  COM("COM-09", "PT-1011", "Kevin Lynch", "phone", "in", "Call log", "Cancelled 14:15 today, child sick. Will ring back to rebook next week.", "logged", TODAY, 571, "Emma Fitzgerald", "APT-1127"),
  COM("COM-08", null, "Róisín Gallagher", "phone", "in", "Call log", "New patient check-up, earliest available. Free after 2pm today. Added to the waitlist.", "logged", TODAY, 552, "Emma Fitzgerald", "WL-07"),
  COM("COM-07", "PT-1013", "Rory Fitzpatrick", "sms", "out", "Appointment reminder", "Reminder of your hygiene visit Mon 30 Nov at 12:00. Reply C to confirm.", "sent", "2026-11-29", 600, "Front Desk & Booking", "APT-1113"),
  COM("COM-06", "PT-1047", "Dermot Lyons", "phone", "in", "Voicemail", "Pain and swelling, lower left, since Thursday. A clinician to ring back.", "callback", "2026-11-27", 1072, "Emma Fitzgerald", "ENQ-062"),
  COM("COM-05", null, "Ruth Nevin", "phone", "out", "Call log", "Gave the price of a hygiene visit. She'll call back to book.", "logged", "2026-11-27", 615, "Emma Fitzgerald", "ENQ-061"),
  COM("COM-04", "PT-1009", "Seán Murphy", "phone", "out", "Call log", "Talked through finance options for plan TP-031. Coming in today at 12:15 to decide.", "logged", "2026-11-26", 840, "Aoife Malone", "TP-031"),
  COM("COM-03", "PT-1023", "Tomás Ryan", "sms", "out", "Balance reminder", "A balance of €30 is on your account from your last visit. Pay by phone or at your next visit.", "sent", "2026-11-25", 600, "Finance & Close", "PT-1023"),
  COM("COM-02", "PT-1033", "Bríd Maguire", "phone", "out", "Call log", "Offered an earlier hygiene slot. Mornings only, kept on the waitlist.", "logged", "2026-11-24", 650, "Emma Fitzgerald", "WL-04"),
  COM("COM-01", "PT-1045", "Ger Fennelly", "phone", "in", "Preference change", "Asked not to be texted. Phone only.", "logged", "2026-11-12", 725, "Emma Fitzgerald", "PT-1045"),
];

const TEMPLATES: MessageTemplate[] = [
  { id: "TPL-1", name: "Appointment reminder", channel: "sms", purpose: "care", text: "Hi {first}, a reminder of your appointment at the practice. Reply C to confirm or call us to change it." },
  { id: "TPL-2", name: "Recall due", channel: "sms", purpose: "care", text: "Hi {first}, you're due your check-up. Reply to this text or call us and we'll find a time that suits." },
  { id: "TPL-3", name: "Deposit link", channel: "sms", purpose: "care", text: "Hi {first}, a €20 deposit holds your appointment and comes off your bill on the day: [link]." },
  { id: "TPL-4", name: "Balance reminder", channel: "email", purpose: "care", text: "Hi {first}, there's a balance on your account from your last visit. You can pay by phone or at your next visit." },
  { id: "TPL-5", name: "Review request", channel: "sms", purpose: "marketing", text: "Thanks for coming in, {first}. If you have a minute, a Google review helps other people find us: [link]." },
];

const CAMPAIGNS: Campaign[] = [
  { id: "CMP-03", name: "Lapsed hygiene patients", goal: "Patients with no hygiene visit in 18 months who said yes to marketing", channel: "SMS", status: "draft", by: "agent:recall" },
  { id: "CMP-02", name: "New patient awareness", goal: "Local search visibility and referral thank-you cards", channel: "Google Business Profile, referral card", status: "draft", by: "st-am" },
  { id: "CMP-01", name: "Autumn check-up reminder", goal: "Patients due a check-up before Christmas who said yes to marketing", channel: "SMS", status: "sent", by: "agent:recall",
    decidedBy: "st-dom", audience: 3, excluded: 44, sentAt: "Mon 2 Nov, 10:00" },
];

/* Who each SOP applies to: the clinicians set up for its types, plus anyone with a step in it. */
const STAFF_FOR_ROLE: Record<string, string[]> = { reception: ["st-ef"], nurse: ["st-cd", "st-mt"], manager: ["st-am"] };
export function sopStaff(sop: Sop, items: ChecklistItem[]): string[] {
  const out = new Set<string>();
  STAFF.filter((x) => x.skills.some((t) => sop.typeIds.includes(t))).forEach((x) => out.add(x.id));
  items.forEach((i) => (STAFF_FOR_ROLE[i.role] || []).forEach((id) => out.add(id)));
  return Array.from(out);
}

function acks(): SopAck[] {
  const out: SopAck[] = [];
  let n = 0;
  const pending: Record<string, string> = { "SOP-002:st-mt": addDays(TODAY, 4), "SOP-005:st-ef": addDays(TODAY, 2) };
  SOPS.forEach((sop) => {
    const v = sop.versions.find((x) => x.status === "approved");
    if (!v) return;
    sopStaff(sop, v.items).forEach((staffId, k) => {
      n++;
      const due = pending[sop.id + ":" + staffId];
      out.push({ id: "ACK-" + String(600 + n), sopId: sop.id, v: v.v, staffId, status: due ? "pending" : "acknowledged",
        at: due ? undefined : addDays("2026-10-14", 1 + (k % 4)), due: due || "2026-10-28" });
    });
  });
  return out;
}

export function seed(): DentalState {
  const week = mergeWeek();
  const blocks = [TODAY].concat(workingDays(addDays(TODAY, 1), 4)).flatMap(blocksFor);
  return {
    clock: { date: TODAY, at: SCENARIO_START },
    role: "owner",
    staff: STAFF,
    surgeries: SURGERIES,
    types: TYPES,
    blocks,
    appointments: TODAY_APPTS.concat(week.appts),
    patients: PATIENTS,
    enquiries: ENQUIRIES,
    waitlist: WAITLIST,
    released: RELEASED,
    deposits: TODAY_DEPOSITS.concat(week.deposits),
    invoices: INVOICES,
    payments: PAYMENTS,
    closes: CLOSES,
    recalls: RECALLS,
    reviews: REVIEWS,
    sops: SOPS,
    exceptions: EXCEPTIONS,
    tasks: TASKS,
    approvals: APPROVALS,
    actions: ACTIONS,
    events: EVENTS,
    sources: SOURCES,
    conflicts: CONFLICTS,
    comms: COMMS,
    templates: TEMPLATES,
    campaigns: CAMPAIGNS,
    acks: acks(),
    kpiTargets: { chairToday: 85, forward7: 80, unanswered: 0, conversion: 65, depositsAwaiting: 0, overdueRecalls: 5, missedRate: 5,
      collected: 52000, sopAdherence: 95, openExceptions: 0, completedVisits: 300, plansDecided: 75, retention: 70 },
    targetLog: [],
    kpiBoard: ["chairToday", "unanswered", "conversion", "depositsAwaiting", "overdueRecalls", "missedRate", "collected", "sopAdherence"],
    kpiPeriod: "30d",
    seq: { ENQ: 64, PT: 1047, APT: 1200, DEP: 400, INV: 4810, PAY: 3010, TSK: 210, EXC: 15, EV: 35, WL: 7, RC: 118, RV: 22, AQ: 6, REL: 1, COM: 9, CMP: 3, ACK: 640 },
    ui: { frontdesk: "overview", diary: "day", diaryDate: TODAY, clinical: "today", growth: "overview", finance: "today", patients: "directory", patientId: null, enquiryId: null,
      sopId: null, visitApptId: null, invoiceId: null, kpiId: null, booking: null, logEnquiry: false, experience: null },
    notice: null,
  };
}
