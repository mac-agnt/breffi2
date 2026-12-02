/* Role previews. Four views of the same practice, switched from the rail's status card.
   This is a mock of who sees what, to talk through with the practice. It is not access
   control: a browser preview can't enforce anything, and the UI says so. */

import type { Appointment, ChecklistItem, DentalState, RoleId } from "./types";

export type Perm =
  | "book" | "checkin" | "checkout" | "payment" | "recall:set" | "recall:approve" | "review:approve" | "sop:propose" | "sop:publish"
  | "close:reconcile" | "export" | "kpi:edit" | "agent:approve" | "see:clinical" | "see:finance" | "see:patients" | "enquiry" | "settings";

export type RoleDef = {
  id: RoleId;
  label: string;
  short: string;
  person: string;
  staffId: string;
  blurb: string;
  /** rail pages this role can open; "*" is everything */
  pages: string[] | "*";
  perms: Perm[];
};

const ALL: Perm[] = ["book", "checkin", "checkout", "payment", "recall:set", "recall:approve", "review:approve", "sop:propose", "sop:publish",
  "close:reconcile", "export", "kpi:edit", "agent:approve", "see:clinical", "see:finance", "see:patients", "enquiry", "settings"];

export const ROLES: RoleDef[] = [
  { id: "owner", label: "Owner", short: "Owner", person: "Dr David O'Malley", staffId: "st-dom",
    blurb: "The whole practice: numbers, approvals, and his own clinical sign-off.", pages: "*", perms: ALL },
  { id: "manager", label: "Practice manager and reception", short: "Manager", person: "Aoife Malone", staffId: "st-am",
    blurb: "Front desk, diary, recalls, payments and SOP drafts. Not clinical notes, not publishing SOPs.",
    pages: ["Home", "Brief", "Dashboard", "FrontDesk", "Diary", "Patients", "Clinical", "Growth", "Finance", "Agents", "Approvals", "Records", "Work", "Activity"],
    perms: ["book", "checkin", "checkout", "payment", "recall:approve", "review:approve", "sop:propose", "export", "agent:approve", "see:finance", "see:patients", "enquiry"] },
  { id: "clinician", label: "Clinician and nurse", short: "Clinician", person: "Dr Sinéad Kavanagh", staffId: "st-sk",
    blurb: "Today's list, her own visits, checklists and recall intervals. No finance or marketing.",
    pages: ["Home", "Diary", "Patients", "Clinical", "Work"], perms: ["recall:set", "see:clinical", "see:patients"] },
  { id: "accountant", label: "Accountant", short: "Accountant", person: "Brian Hegarty", staffId: "st-bh",
    blurb: "Ledger, daily close and the export. No patient or clinical detail.", pages: ["Home", "Finance"], perms: ["export", "see:finance"] },
];

export const roleDef = (id: RoleId) => ROLES.find((r) => r.id === id) || ROLES[0];

export function canOpen(role: RoleId, page: string): boolean {
  const r = roleDef(role);
  if (page === "Settings") return role === "owner" || role === "manager";
  return r.pages === "*" || r.pages.includes(page);
}

export function can(s: DentalState, perm: Perm): { ok: boolean; why: string } {
  const r = roleDef(s.role);
  return r.perms.includes(perm) ? { ok: true, why: "" } : { ok: false, why: "Not in the " + r.short.toLowerCase() + " preview." };
}

/** Who may tick a checklist item, and who it is recorded against. The owner preview acts
    for the team on admin items (recorded against the person on duty); clinical items only
    ever record against the appointment's own clinician. */
export function canTick(s: DentalState, appt: Appointment, item: ChecklistItem): { ok: boolean; why: string; by: string } {
  const r = roleDef(s.role);
  const nurse = appt.surgeryId === "S1" ? "st-cd" : "st-mt";
  if (item.role === "clinician") {
    if (r.staffId === appt.staffId) return { ok: true, why: "", by: appt.staffId };
    const who = s.staff.find((x) => x.id === appt.staffId);
    return { ok: false, why: "Only " + (who?.name || "the clinician") + " records this.", by: "" };
  }
  if (s.role === "accountant") return { ok: false, why: "Not in the accountant preview.", by: "" };
  if (item.role === "nurse") {
    if (s.role === "manager") return { ok: false, why: "Nurse step. Not in the manager preview.", by: "" };
    return { ok: true, why: "", by: nurse };
  }
  if (item.role === "manager") {
    if (s.role === "clinician") return { ok: false, why: "Practice manager step.", by: "" };
    return { ok: true, why: "", by: "st-am" };
  }
  // reception
  if (s.role === "clinician") return { ok: true, why: "", by: "st-ef" };
  return { ok: true, why: "", by: s.role === "manager" ? "st-am" : "st-ef" };
}

/** Clinical completion: only the appointment's own dentist or hygienist. */
export function canComplete(s: DentalState, appt: Appointment): { ok: boolean; why: string } {
  const r = roleDef(s.role);
  if (r.staffId === appt.staffId) return { ok: true, why: "" };
  const who = s.staff.find((x) => x.id === appt.staffId);
  return { ok: false, why: "Only " + (who?.name || "the treating clinician") + " can sign this visit as clinically complete." };
}
