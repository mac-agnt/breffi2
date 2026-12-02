/* Store-level acceptance checks for the dental demo. Runs the real store, rules and KPI code
   (no browser): npm run check:dental. Each check prints PASS or FAIL; the exit code is the
   number of failures. */

import * as S from "../src/logic/dental/store";
import { chairMinutes, kpiOf } from "../src/logic/dental/kpis";
import { validateSlot } from "../src/logic/dental/rules";
import { canComplete } from "../src/logic/dental/roles";

let failed = 0;
const check = (name: string, cond: boolean, info?: unknown) => {
  if (cond) console.log("PASS  " + name);
  else {
    failed++;
    console.log("FAIL  " + name + (info === undefined ? "" : "  " + JSON.stringify(info)));
  }
};
const st = () => S.getDental();
const today = () => st().clock.date;
const util = () => chairMinutes(st(), [today()]);

/* ── seed ───────────────────────────────────────────────────────────────── */
check("Seed clock is Mon 30 Nov 2026, 09:40", today() === "2026-11-30" && st().clock.at === 580, st().clock);
check("Chair utilisation today starts at 570 of 720 minutes (79.2%)", util().booked === 570 && util().available === 720, util());

const owed = new Map<string, number>();
st().invoices.forEach((i) => owed.set(i.patientId, (owed.get(i.patientId) || 0) + i.balance));
check("Patient balances match open invoices", st().patients.every((p) => p.balance === (owed.get(p.id) || 0)), st().patients.filter((p) => p.balance !== (owed.get(p.id) || 0)).map((p) => p.id + ":" + p.balance + "/" + (owed.get(p.id) || 0)));

/* ── booking rules ──────────────────────────────────────────────────────── */
const clash = validateSlot(st(), { typeId: "T-EXAM", staffId: "st-sk", surgeryId: "S1", date: today(), start: 600 });
check("Overlapping booking fails with an explanation", !clash.ok && /booked/i.test(clash.reason), clash.reason);
const hyg = validateSlot(st(), { typeId: "T-NPE", staffId: "st-ob", surgeryId: "S2", date: today(), start: 675 });
check("Hygienist can't take a new patient exam", !hyg.ok && /hygienist|set up/i.test(hyg.reason), hyg.reason);
const late = validateSlot(st(), { typeId: "T-EXAM", staffId: "st-sk", surgeryId: "S1", date: today(), start: 555 });
check("A time before the scenario clock fails", !late.ok, late.reason);
const online = validateSlot(st(), { typeId: "T-NPE", staffId: "st-dom", surgeryId: "S2", date: today(), start: 855 }, { online: true });
check("Online booking can't take a same-day slot", !online.ok && /next working day/i.test(online.reason), online.reason);

/* ── Hero A: released slot to the waitlist, deposit, visit, invoice, recall ─ */
const noPatient = S.reserveSlot({ typeId: "T-NPE", staffId: "st-dom", surgeryId: "S2", date: today(), start: 855, patientId: "PT-9999", source: "waitlist" });
check("Booking without a patient record is refused", !noPatient.ok, noPatient.verdict.reason);
const enq = st().enquiries.find((e) => e.id === "ENQ-064")!;
const pid = S.createPatient({ name: enq.name, phone: enq.phone, prefs: { channel: "sms", care: true, marketing: null }, fromEnquiry: "ENQ-064" });
const wl = st().waitlist.find((w) => w.id === "WL-07")!;
check("New patient from ENQ-064 is linked to WL-07", !!pid && wl.patientId === pid);
check("REL-01 released 14:15 to 15:00 in Surgery 2", st().released.some((r) => r.id === "REL-01" && r.start === 855 && r.end === 900 && r.status === "open"));
const req = { typeId: "T-NPE", staffId: "st-dom", surgeryId: "S2" as const, date: today(), start: 855, patientId: wl.patientId!, source: "waitlist" as const, enquiryId: wl.enquiryId, waitlistId: "WL-07" };
const r1 = S.reserveSlot(req);
check("Hero slot reserves", r1.ok && !!r1.apptId, r1.verdict.reason);
const hero = r1.apptId!;
check("A reservation doesn't count as booked capacity", util().booked === 570);
const r2 = S.reserveSlot(req);
check("Booking the same slot twice fails", !r2.ok, r2.verdict.reason);
const pays0 = st().payments.length;
S.payDeposit(hero);
check("€20 deposit confirms the appointment", S.apptOf(st(), hero)?.status === "confirmed");
check("Chair utilisation becomes 615 of 720 (85.4%)", util().booked === 615 && util().available === 720 && ((615 / 720) * 100).toFixed(1) === "85.4", util());
S.payDeposit(hero);
check("Second deposit press takes nothing", st().payments.length === pays0 + 1);
check("REL-01 filled and WL-07 booked", st().released.find((r) => r.id === "REL-01")?.status === "filled" && st().waitlist.find((w) => w.id === "WL-07")?.status === "booked");
check("ENQ-064 now booked", st().enquiries.find((e) => e.id === "ENQ-064")?.status === "booked");

S.checkIn(hero);
const a = () => S.apptOf(st(), hero)!;
check("Check-in works and moves the clock to the visit", a().status === "arrived" && st().clock.at >= 851, { status: a().status, at: st().clock.at });
const items = S.sopVersion(st(), a().sopId, a().sopVersion)!.items;
for (const i of items.filter((x) => x.role !== "clinician")) S.tickItem(hero, i.id);
check("Nurse and reception steps tick (owner preview records them against the duty person)", items.filter((x) => x.role !== "clinician").every((i) => !!a().checklist[i.id]));
const sk = st().appointments.find((x) => x.staffId === "st-sk" && x.date === today() && x.status === "arrived")!;
check("Owner can't complete Dr Kavanagh's visit", !canComplete(st(), sk).ok);
S.completeVisit(sk.id, [{ code: "X", label: "Test", amount: 1 }]);
check("Refused completion leaves her visit as it was", S.apptOf(st(), sk.id)?.status === "arrived");
for (const i of items.filter((x) => x.role === "clinician")) S.tickItem(hero, i.id);
S.completeVisit(hero, S.typeOf(st(), "T-NPE")!.lines);
check("Dr O'Malley signs his own visit complete", a().status === "completed" && a().completion?.by === "st-dom");
S.checkout(hero);
const inv = st().invoices.find((x) => x.apptId === hero)!;
check("Checkout: €120 invoice, €20 deposit applied once, €100 balance", !!inv && inv.total === 120 && inv.depositApplied === 20 && inv.balance === 100, inv);
const invCount = st().invoices.length;
S.checkout(hero);
check("Second checkout makes no second invoice", st().invoices.length === invCount);
check("Deposit marked applied to the invoice", st().deposits.find((d) => d.apptId === hero)?.status === "applied");
S.takePayment(inv.id, "card (POS)");
const pays1 = st().payments.length;
S.takePayment(inv.id, "card (POS)");
check("POS payment once: balance €0, second press takes nothing", st().invoices.find((x) => x.id === inv.id)?.balance === 0 && st().payments.length === pays1);
S.setRecall(hero, 12);
const rc = st().recalls.find((x) => x.apptId === hero);
const rv = st().reviews.find((x) => x.apptId === hero);
check("Recall set from the visit, 12 calendar months on", !!rc && rc.due === "2027-11-30", rc);
check("Review request created, held when marketing preference isn't set", !!rv && (rv.status === "held") === (S.patientOf(st(), wl.patientId)?.prefs.marketing !== true), rv);
const rcCount = st().recalls.length;
S.setRecall(hero, 12);
check("Second recall press makes no duplicate", st().recalls.length === rcCount);

/* ── Hero B: SOP-003 v1.3 ───────────────────────────────────────────────── */
const sopBefore = st().appointments.filter((x) => x.sopId === "SOP-003").map((x) => ({ id: x.id, v: x.sopVersion, past: x.date < today() || (x.date === today() && x.start <= st().clock.at) || Object.keys(x.checklist).length > 0 || !["confirmed", "reserved"].includes(x.status) }));
S.setRole("manager");
S.publishVersion("SOP-003");
check("Manager can't publish v1.3", S.approvedVersion(st(), "SOP-003")?.v === "1.2");
S.setRole("owner");
S.publishVersion("SOP-003");
check("Owner publishes v1.3", S.approvedVersion(st(), "SOP-003")?.v === "1.3");
const heroAfter = S.apptOf(st(), hero)!;
check("Today's finished hero visit keeps v1.2 in its history", heroAfter.sopVersion === "1.2");
const startedKept = sopBefore.filter((b) => b.past).every((b) => S.apptOf(st(), b.id)?.sopVersion === b.v);
check("Started or past visits keep their version", startedKept);
const future = st().appointments.filter((x) => x.sopId === "SOP-003" && ["confirmed", "reserved"].includes(x.status) && x.date > today());
check("Future unstarted visits use v1.3", future.length > 0 && future.every((x) => x.sopVersion === "1.3"), future.map((x) => x.id + ":" + x.sopVersion));
check("a-sop approval decided", st().approvals.find((x) => x.id === "a-sop")?.status === "approved");

/* ── Hero C: missed appointments and the Friday close ──────────────────── */
const missed = kpiOf("missedRate")!.compute(st());
check("Missed appointments 21 of 292 (7.2%)", missed.num === 21 && missed.den === 292 && missed.display === "7.2%", missed);
const close = () => st().closes.find((c) => c.id === "DC-2026-11-27")!;
const ledger = () => S.ledgerFor(st(), "2026-11-27").reduce((t, p) => t + p.amount, 0);
check("Fri 27 Nov: observed €1,850 vs ledger €1,800", S.observedTotal(close()) === 1850 && ledger() === 1800, { observed: S.observedTotal(close()), ledger: ledger() });
S.setRole("accountant");
S.postMissingReceipt("DC-2026-11-27");
check("Accountant preview can't post to the ledger", ledger() === 1800);
S.setRole("owner");
S.postMissingReceipt("DC-2026-11-27");
check("Owner posts CASH-050 once: variance €0, close reconciled", ledger() === 1850 && close().status === "reconciled");
S.postMissingReceipt("DC-2026-11-27");
check("Second post changes nothing", ledger() === 1850);
check("INV-4791 paid", st().invoices.find((x) => x.id === "INV-4791")?.balance === 0);
check("KPI recalculation recorded as an audit event", st().events.some((e) => e.kind === "kpi" && /recalculated/i.test(e.title)));
const exp = S.ledgerCsv(st(), "2026-11-27", "2026-11-27");
const expLines = exp.csv.split("\n").slice(1);
check("Export covers only the selected period", exp.rows > 0 && expLines.every((l) => l.startsWith("2026-11-27,")) && exp.total === 1850, { rows: exp.rows, total: exp.total });

/* ── KPI targets ────────────────────────────────────────────────────────── */
const hist = kpiOf("missedRate")!.history.slice();
S.setTarget("missedRate", 6);
check("Target edit is logged and history is untouched", st().kpiTargets.missedRate === 6 && st().targetLog[0]?.from === 5 && JSON.stringify(kpiOf("missedRate")!.history) === JSON.stringify(hist));
check("Patient return rate is Unavailable, not zero", kpiOf("retention")!.compute(st()).value === null);

/* ── contact log, acknowledgements, campaigns, online booking, plans ───────── */
S.setRole("owner");
const c0 = st().comms.length;
S.sendTemplate("TPL-5", "PT-1045");
check("Review request refused for a patient who said no to marketing", st().comms.length === c0);
S.sendTemplate("TPL-1", "PT-1045");
check("Text refused for a phone-only patient", st().comms.length === c0);
S.sendTemplate("TPL-1", "PT-1008");
check("Reminder goes to a patient with care consent (simulated)", st().comms.length === c0 + 1 && st().comms[0].status === "sent" && st().comms[0].patientId === "PT-1008");
S.setRole("manager");
S.closeCallback("COM-06");
check("Manager preview can't close a clinical callback", st().comms.find((c) => c.id === "COM-06")?.status === "callback");
S.setRole("owner");
S.closeCallback("COM-06");
check("Owner closes the callback and ENQ-062 is contacted", st().comms.find((c) => c.id === "COM-06")?.status === "done" && st().enquiries.find((e) => e.id === "ENQ-062")?.status === "contacted");
const newAcks = st().acks.filter((x) => x.sopId === "SOP-003" && x.v === "1.3");
check("Publishing v1.3 asks its staff to acknowledge it", newAcks.length > 0 && newAcks.every((x) => x.status === "pending"), newAcks.length);
S.acknowledgeSop(newAcks[0].id);
check("Acknowledgement recorded", st().acks.find((x) => x.id === newAcks[0].id)?.status === "acknowledged");
S.remindAcks("SOP-003");
const reminded = st().acks.filter((x) => x.remindedAt).length;
S.remindAcks("SOP-003");
check("Reminder goes once a day", reminded === newAcks.length - 1 && st().acks.filter((x) => x.remindedAt).length === reminded, reminded);
S.campaignAction("CMP-03", "send");
check("A draft campaign can't be sent", st().campaigns.find((c) => c.id === "CMP-03")?.status === "draft");
S.campaignAction("CMP-03", "approve");
S.campaignAction("CMP-03", "send");
const cmp = st().campaigns.find((c) => c.id === "CMP-03")!;
const yes = st().patients.filter((p) => p.prefs.marketing === true).length;
check("Campaign goes only to patients who said yes to marketing", cmp.status === "sent" && cmp.audience === yes && cmp.audience! + cmp.excluded! === st().patients.length, cmp);
const offline = st().types.find((t) => !t.online && t.id !== "T-EMERG")!;
S.setRole("manager");
S.setOnlineBookable(offline.id, true);
check("Manager preview can't change online booking", S.typeOf(st(), offline.id)?.online === false);
S.setRole("owner");
S.setOnlineBookable("T-EMERG", true);
check("Emergency visits stay off online booking", S.typeOf(st(), "T-EMERG")?.online === false);
S.setOnlineBookable(offline.id, true);
check("Owner opens " + offline.short + " to online booking", S.typeOf(st(), offline.id)?.online === true);
const decided0 = kpiOf("plansDecided")!.compute(st()).num;
S.recordPlanDecision("PT-1029", "accepted");
check("Plan decision updates the plans decided KPI", kpiOf("plansDecided")!.compute(st()).num === (decided0 || 0) + 1);
S.requestDoc("PT-1016", "PT-1016-cs");
S.markDocReceived("PT-1016", "PT-1016-cs");
check("Consent form requested, then on file", S.patientOf(st(), "PT-1016")?.docs.find((d) => d.id === "PT-1016-cs")?.status === "on file");

/* ── reset ──────────────────────────────────────────────────────────────── */
S.resetDemo();
check("Reset restores the seed", st().comms.length === 9 && st().campaigns.every((c) => c.id !== "CMP-03" || c.status === "draft") && util().booked === 570 && !st().appointments.some((x) => x.id === hero) && S.approvedVersion(st(), "SOP-003")?.v === "1.2" && close().status !== "reconciled");

console.log("\n" + (failed ? failed + " failed" : "All checks passed"));
process.exit(failed);
