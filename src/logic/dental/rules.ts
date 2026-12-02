/* Booking rules: one place decides whether an appointment type fits a practitioner,
   a room and a time. The diary, the booking drawer, the agent's proposal and the
   patient's phone booking all ask the same function, so they can never disagree. */

import { hhmm, fmtDay, addDays, workingDays } from "./format";
import type { Appointment, DentalState, SurgeryId } from "./types";

export type SlotReq = { typeId: string; staffId: string; surgeryId: SurgeryId; date: string; start: number; patientId?: string };
export type Check = { id: "type" | "eligible" | "room" | "block" | "template" | "roomFree" | "staffFree" | "time" | "patient"; ok: boolean; text: string };
export type Verdict = { ok: boolean; checks: Check[]; reason: string };

/** Statuses that hold chair time. Cancelled and no-show free it. */
export const HOLDS = new Set<Appointment["status"]>(["reserved", "confirmed", "arrived", "completed", "checked_out"]);
/** Statuses that count as confirmed capacity (a reservation does not). */
export const CONFIRMED = new Set<Appointment["status"]>(["confirmed", "arrived", "completed", "checked_out"]);

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

export function validateSlot(s: DentalState, req: SlotReq, opts: { ignore?: string; online?: boolean } = {}): Verdict {
  const checks: Check[] = [];
  const type = s.types.find((t) => t.id === req.typeId);
  const staff = s.staff.find((x) => x.id === req.staffId);
  const room = s.surgeries.find((x) => x.id === req.surgeryId);
  if (!type || !staff || !room) {
    const c: Check = { id: "type", ok: false, text: "Pick an appointment type, a practitioner and a room." };
    return { ok: false, checks: [c], reason: c.text };
  }
  const end = req.start + type.minutes;
  const span = hhmm(req.start) + " to " + hhmm(end);

  if (opts.online && !type.online)
    checks.push({ id: "type", ok: false, text: type.name + " isn't bookable online. Reception books it after a call." });

  const eligible = type.roles.includes(staff.role) && staff.skills.includes(type.id);
  checks.push({ id: "eligible", ok: eligible, text: eligible
    ? staff.name + " is set up for " + type.short.toLowerCase()
    : staff.name + (staff.role === "hygienist" ? " is a hygienist and" : "") + " isn't set up for " + type.name.toLowerCase() });

  const roomOk = type.rooms.includes(room.id);
  checks.push({ id: "room", ok: roomOk, text: roomOk ? room.name + " has what " + type.short.toLowerCase() + " needs" : type.name + " needs " + type.rooms.map((r) => r.replace("S", "Surgery ")).join(" or ") });

  const blocks = s.blocks.filter((b) => b.date === req.date && b.staffId === staff.id && b.surgeryId === room.id);
  const within = blocks.find((b) => req.start >= b.start && end <= b.end);
  const startsIn = blocks.find((b) => req.start >= b.start && req.start < b.end);
  if (within) {
    checks.push({ id: "block", ok: true, text: staff.short + " is working in " + room.name + " " + span });
  } else if (startsIn) {
    // A run across two adjoining blocks is fine when every block it touches allows the type.
    const touched = blocks.filter((b) => overlaps(b, { start: req.start, end })).sort((a, b) => a.start - b.start);
    const covered = touched.length > 1 && touched[0].start <= req.start && touched[touched.length - 1].end >= end && touched.every((b, i) => i === 0 || b.start === touched[i - 1].end);
    checks.push({ id: "block", ok: covered, text: covered ? staff.short + " is working in " + room.name + " " + span : "Runs past the end of " + staff.short + "'s session at " + hhmm(startsIn.end) });
  } else {
    checks.push({ id: "block", ok: false, text: staff.short + " isn't working in " + room.name + " at " + hhmm(req.start) + " on " + fmtDay(req.date) });
  }

  const touched = blocks.filter((b) => overlaps(b, { start: req.start, end }));
  const templateOk = touched.length > 0 && touched.every((b) => b.kinds.some((k) => type.blocks.includes(k)));
  const wrong = touched.find((b) => !b.kinds.some((k) => type.blocks.includes(k)));
  checks.push({ id: "template", ok: templateOk, text: templateOk
    ? "Session template allows " + type.short.toLowerCase()
    : wrong ? hhmm(wrong.start) + " to " + hhmm(wrong.end) + " is held for " + wrong.kinds.join(" and ") + ", not " + type.short.toLowerCase() : "No session template covers this time" });

  const live = s.appointments.filter((a) => a.id !== opts.ignore && a.date === req.date && HOLDS.has(a.status));
  const roomClash = live.find((a) => a.surgeryId === room.id && overlaps(a, { start: req.start, end }));
  const nameOf = (a: Appointment) => (s.types.find((t) => t.id === a.typeId)?.short || "appointment");
  checks.push({ id: "roomFree", ok: !roomClash, text: roomClash
    ? room.name + " is booked " + hhmm(roomClash.start) + " to " + hhmm(roomClash.end) + " (" + roomClash.id + ", " + nameOf(roomClash).toLowerCase() + ")"
    : room.name + " is free " + span });
  const staffClash = live.find((a) => a.staffId === staff.id && a.surgeryId !== room.id && overlaps(a, { start: req.start, end }));
  checks.push({ id: "staffFree", ok: !staffClash, text: staffClash
    ? staff.short + " is with another patient " + hhmm(staffClash.start) + " to " + hhmm(staffClash.end) + " (" + staffClash.id + ")"
    : staff.short + " has no other patient then" });

  const past = req.date < s.clock.date || (req.date === s.clock.date && req.start < s.clock.at);
  const leadOk = !opts.online || req.date > s.clock.date;
  checks.push({ id: "time", ok: !past && leadOk, text: past ? hhmm(req.start) + " has already passed" : !leadOk ? "Online booking opens from the next working day. Same day goes through reception." : "Time is ahead of the scenario clock" });

  if (req.patientId) {
    const dup = s.appointments.find((a) => a.id !== opts.ignore && a.patientId === req.patientId && HOLDS.has(a.status) && a.status !== "checked_out" && a.status !== "completed" &&
      (a.typeId === req.typeId || (a.date === req.date && overlaps(a, { start: req.start, end }))));
    checks.push({ id: "patient", ok: !dup, text: dup ? "Already booked: " + dup.id + " on " + fmtDay(dup.date) + " at " + hhmm(dup.start) : "No other booking for this patient clashes" });
  }

  const fail = checks.find((c) => !c.ok);
  return { ok: !fail, checks, reason: fail ? fail.text : "Fits every booking rule" };
}

export type Gap = { date: string; surgeryId: SurgeryId; staffId: string; start: number; end: number };

/** Free time inside working sessions on a day, merged across adjoining sessions of the same person. */
export function freeGaps(s: DentalState, date: string): Gap[] {
  const out: Gap[] = [];
  const blocks = s.blocks.filter((b) => b.date === date).sort((a, b) => a.surgeryId.localeCompare(b.surgeryId) || a.start - b.start);
  for (const b of blocks) {
    const taken = s.appointments.filter((a) => a.date === date && a.surgeryId === b.surgeryId && HOLDS.has(a.status)).sort((x, y) => x.start - y.start);
    let at = b.start;
    for (const a of taken) {
      if (a.end <= at || a.start >= b.end) continue;
      if (a.start > at) out.push({ date, surgeryId: b.surgeryId, staffId: b.staffId, start: at, end: Math.min(a.start, b.end) });
      at = Math.max(at, a.end);
    }
    if (at < b.end) out.push({ date, surgeryId: b.surgeryId, staffId: b.staffId, start: at, end: b.end });
  }
  // merge gaps that touch across two sessions of the same person in the same room
  const merged: Gap[] = [];
  for (const g of out) {
    const last = merged[merged.length - 1];
    if (last && last.surgeryId === g.surgeryId && last.staffId === g.staffId && last.end === g.start) last.end = g.end;
    else merged.push({ ...g });
  }
  return merged;
}

export type Candidate = SlotReq & { verdict: Verdict; released?: string };

/** Every gap on a day checked for a type: the ones that fail are kept, so staff see why. */
export function explainDay(s: DentalState, typeId: string, date: string, patientId?: string): Candidate[] {
  const type = s.types.find((t) => t.id === typeId);
  if (!type) return [];
  const rel = s.released.filter((r) => r.status === "open" && r.date === date);
  return freeGaps(s, date)
    .filter((g) => !(date === s.clock.date && g.end <= s.clock.at))
    .map((g) => {
      const r = rel.find((x) => x.surgeryId === g.surgeryId && x.start >= g.start && x.end <= g.end);
      const start = r ? r.start : Math.max(g.start, date === s.clock.date ? Math.ceil(s.clock.at / 15) * 15 : g.start);
      const req: SlotReq = { typeId, staffId: g.staffId, surgeryId: g.surgeryId, date, start, patientId };
      return { ...req, verdict: validateSlot(s, req), released: r?.id };
    });
}

/** Valid start times for a type over the next working days, every 15 minutes. */
export function eligibleSlots(s: DentalState, typeId: string, opts: { days?: number; from?: string; online?: boolean; staffId?: string; patientId?: string; limit?: number } = {}): SlotReq[] {
  const days = workingDays(opts.from || s.clock.date, opts.days || 5);
  const out: SlotReq[] = [];
  const type = s.types.find((t) => t.id === typeId);
  if (!type) return out;
  for (const date of days) {
    for (const g of freeGaps(s, date)) {
      if (opts.staffId && g.staffId !== opts.staffId) continue;
      for (let at = Math.ceil(g.start / 15) * 15; at + type.minutes <= g.end; at += 15) {
        const req: SlotReq = { typeId, staffId: g.staffId, surgeryId: g.surgeryId, date, start: at, patientId: opts.patientId };
        if (validateSlot(s, req, { online: opts.online }).ok) out.push(req);
        if (opts.limit && out.length >= opts.limit) return out;
      }
    }
  }
  return out;
}

export const nextDays = (s: DentalState, n: number) => workingDays(s.clock.date, n);
export const tomorrowOf = (s: DentalState) => workingDays(addDays(s.clock.date, 1), 1)[0];
