/* Patients: the directory, and one patient's journey across every module (enquiry, diary,
   visits, plan, money, recalls, reviews, documents, events). Coincidental stays the
   clinical system of record; this is the practice's working view of it. */

import { useState } from "react";
import { Btn, Card, Chip, Empty, PageHead, SearchField, Seg, type Tone } from "../../components/ui";
import { ActorFace } from "../../components/agent";
import { useDental, setUi, setPrefs, openBooking, openVisit, openPage, staffName, resolveConflict } from "../../logic/dental/store";
import { can, canOpen, roleDef } from "../../logic/dental/roles";
import type { CommPrefs, DentalState, Patient } from "../../logic/dental/types";
import { Act, ApptChip, G, Gl, Page, Simulated, eur, fmtDay, hhmm, surgery, tshort } from "./common";
import { TakePayment } from "./VisitDrawer";
import "../../styles/practice-patients.css";

/** fmtDay, with the year when it isn't the scenario year (recalls fall due next year) */
const dayY = (d: string, ref: string) => fmtDay(d) + (d.slice(0, 4) !== ref.slice(0, 4) ? " " + d.slice(0, 4) : "");

const AGE = (p: Patient) => 2026 - p.born;
/** what the patient owes: the larger of the mirrored balance and the open invoices in Pulse */
const owedBy = (s: DentalState, p: Patient) => Math.max(p.balance, s.invoices.filter((i) => i.patientId === p.id).reduce((t, i) => t + i.balance, 0));
const noPrefs = (p: Patient) => p.prefs.care === null || p.prefs.marketing === null;
const HELD = new Set(["reserved", "confirmed", "arrived", "completed"]);

function flagsOf(s: DentalState, p: Patient): { label: string; tone: Tone }[] {
  const out: { label: string; tone: Tone }[] = [];
  const owed = owedBy(s, p);
  if (owed > 0) out.push({ label: eur(owed) + " owing", tone: "warn" });
  if (p.flags.some((f) => /duplicate/i.test(f))) out.push({ label: "Possible duplicate", tone: "bad" });
  if (AGE(p) < 16) out.push({ label: "Under 16", tone: "info" });
  if (noPrefs(p)) out.push({ label: "No contact preference", tone: "warn" });
  if (p.status === "new") out.push({ label: "New", tone: "accent" });
  p.flags.filter((f) => !/duplicate|under 16/i.test(f)).forEach((f) => out.push({ label: f, tone: "neutral" }));
  return out;
}

type Filter = "all" | "flagged" | "balance" | "new";

export default function Patients() {
  const s = useDental();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  if (!canOpen(s.role, "Patients")) {
    return <Page><PageHead title="Patients" /><Empty title="Not in this preview" sub={roleDef(s.role).short + " preview has no patient records."} /></Page>;
  }
  const needle = q.trim().toLowerCase().replace(/\s+/g, "");
  const list = s.patients
    .filter((p) => !needle || p.name.toLowerCase().replace(/\s+/g, "").includes(needle) || p.id.toLowerCase().includes(needle) || p.phone.replace(/\s+/g, "").includes(needle) || (p.pmsId || "").toLowerCase().includes(needle))
    .filter((p) => filter === "all" ? true : filter === "balance" ? owedBy(s, p) > 0 : filter === "new" ? p.status === "new" : flagsOf(s, p).some((f) => f.tone !== "accent"))
    .sort((a, b) => a.name.localeCompare(b.name));
  const sel = s.patients.find((p) => p.id === s.ui.patientId) || null;
  const owing = s.patients.filter((p) => owedBy(s, p) > 0).length;
  const fresh = s.patients.filter((p) => p.status === "new").length;

  return (
    <Page wide>
      <PageHead title="Patients"
        sub={s.patients.length + " patients, " + fresh + " new this month, " + owing + " with a balance. Synthetic records for the demo."}>
        <SearchField value={q} onChange={setQ} placeholder="Search by name, phone or ID" />
        <Seg size="sm" label="Filter patients" value={filter} onPick={(id) => setFilter(id as Filter)}
          items={[{ id: "all", label: "All" }, { id: "flagged", label: "Needs a look" }, { id: "balance", label: "Balance" }, { id: "new", label: "New" }]} />
      </PageHead>
      <div className={"pt-split" + (sel ? " has-sel" : "")}>
        <Card pad={false} className="pt-list" title="Directory" meta={list.length + " shown"}>
          <div className="pt-rows">
            {list.length === 0 && <p className="pt-empty">No patient matches "{q}".</p>}
            {list.map((p, i) => {
              const next = s.appointments.filter((a) => a.patientId === p.id && HELD.has(a.status) && (a.date > s.clock.date || (a.date === s.clock.date && a.end >= s.clock.at)))
                .sort((a, b) => (a.date + String(a.start).padStart(4, "0")).localeCompare(b.date + String(b.start).padStart(4, "0")))[0];
              const flags = flagsOf(s, p);
              return (
                <button key={p.id} type="button" className={"pt-row" + (sel?.id === p.id ? " is-on" : "")} style={{ ["--i" as string]: Math.min(i, 20) }}
                  onClick={() => setUi({ patientId: p.id })}>
                  <span className="pt-row-main">
                    <b>{p.name}</b>
                    <small>{p.id}, {p.phone}{next ? ", next " + (next.date === s.clock.date ? "today " + hhmm(next.start) : dayY(next.date, s.clock.date)) : ""}</small>
                  </span>
                  <span className="pt-row-flags">
                    {flags.slice(0, 2).map((f) => <Chip key={f.label} tone={f.tone}>{f.label}</Chip>)}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
        {sel ? <Journey s={s} p={sel} /> : (
          <Card className="pt-none"><Empty title="Pick a patient" sub="Their whole journey shows here: enquiry, visits, plan, money, recalls and messages." /></Card>
        )}
      </div>
    </Page>
  );
}

/* ── one patient's journey ───────────────────────────────────────────────── */

const CHANNELS: { id: CommPrefs["channel"]; label: string }[] = [
  { id: "sms", label: "Text" }, { id: "email", label: "Email" }, { id: "phone", label: "Phone" }, { id: "post", label: "Letter" },
];
const yn = (v: boolean | null) => (v === true ? "yes" : v === false ? "no" : "unset");
const YN = [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }, { id: "unset", label: "Not asked" }];
const fromYn = (id: string): boolean | null => (id === "yes" ? true : id === "no" ? false : null);

function Journey({ s, p }: { s: DentalState; p: Patient }) {
  const clinical = s.role === "owner" || can(s, "see:clinical").ok;
  const appts = s.appointments.filter((a) => a.patientId === p.id).sort((a, b) => (b.date + String(b.start).padStart(4, "0")).localeCompare(a.date + String(a.start).padStart(4, "0")));
  const upcoming = appts.filter((a) => HELD.has(a.status) && a.status !== "completed" && (a.date > s.clock.date || (a.date === s.clock.date && a.end >= s.clock.at))).reverse();
  const past = appts.filter((a) => !upcoming.includes(a));
  const invoices = s.invoices.filter((i) => i.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const recalls = s.recalls.filter((r) => r.patientId === p.id);
  const reviews = s.reviews.filter((r) => r.patientId === p.id);
  const enquiries = s.enquiries.filter((e) => e.patientId === p.id);
  const events = s.events.filter((e) => e.patientId === p.id).slice(0, 12);
  const docs = p.docs.filter((d) => clinical || !["x-ray", "referral"].includes(d.kind));
  const conflict = s.conflicts.find((c) => c.patientIds.includes(p.id) && c.status === "open");

  return (
    <div className="pt-journey" key={p.id}>
      <Card className="pt-head">
        <div className="pt-head-row">
          <div className="pt-head-who">
            <h2>{p.name}</h2>
            <p>{p.id}{p.pmsId ? ", Coincidental " + p.pmsId : ", not yet in Coincidental"}. Age {AGE(p)}, patient since {p.since.length === 4 ? p.since : dayY(p.since, s.clock.date)}.</p>
            <p>{p.phone}, {p.email || "no email"}{p.guardian !== undefined ? ", guardian " + (p.guardian || "not recorded") : ""}</p>
          </div>
          <div className="pt-head-act">
            {can(s, "book").ok && <Btn variant="primary" onClick={() => openBooking({ patientId: p.id })}>Book</Btn>}
          </div>
        </div>
        <div className="pt-flags">{flagsOf(s, p).map((f) => <Chip key={f.label} tone={f.tone}>{f.label}</Chip>)}</div>
        {conflict && (
          <div className="pt-warn">
            <Gl d={G.flag} size={13} />
            <div>
              <p>{conflict.title}. {conflict.detail}</p>
              <div className="pt-warn-act">
                {conflict.kind === "duplicate patient" ? (<>
                  <Act perm="book" size="sm" variant="primary" onClick={() => resolveConflict(conflict.id, "linked")}>Link in Pulse</Act>
                  <Act perm="book" size="sm" variant="ghost" onClick={() => resolveConflict(conflict.id, "kept separate")}>Keep separate</Act>
                </>) : <Act perm="book" size="sm" variant="primary" onClick={() => resolveConflict(conflict.id, "linked")}>Record in Pulse</Act>}
              </div>
            </div>
          </div>
        )}
        {!clinical && <p className="pt-admin"><Gl d={G.lock} size={12} /> Admin view for the {roleDef(s.role).short.toLowerCase()} preview: clinical detail (plan descriptions, X-rays, referrals) stays with clinicians.</p>}
      </Card>

      <Card title="Contact preferences" meta="Care messages and marketing are asked and kept separately">
        <div className="pt-prefs">
          <div className="pt-pref">
            <span>Preferred channel</span>
            <Seg size="sm" label="Preferred channel" value={p.prefs.channel} onPick={(id) => setPrefs(p.id, { channel: id as CommPrefs["channel"] })} items={CHANNELS} />
          </div>
          <div className="pt-pref">
            <span>Care messages: reminders and recalls</span>
            <Seg size="sm" label="Care messages" value={yn(p.prefs.care)} onPick={(id) => setPrefs(p.id, { care: fromYn(id) })} items={YN} />
          </div>
          <div className="pt-pref">
            <span>Marketing, including review requests</span>
            <Seg size="sm" label="Marketing messages" value={yn(p.prefs.marketing)} onPick={(id) => setPrefs(p.id, { marketing: fromYn(id) })} items={YN} />
          </div>
        </div>
        <Simulated>Recorded in Pulse for the demo. Nothing is sent and Coincidental isn't changed.</Simulated>
      </Card>

      <div className="pt-grid">
        <Card title="Appointments" meta={upcoming.length + " coming up, " + past.length + " before"} pad={false}>
          <div className="pt-appts">
            {appts.length === 0 && <p className="pt-empty">No appointments yet.</p>}
            {[...upcoming, ...past].map((a) => (
              <button key={a.id} type="button" className={"pt-appt" + (upcoming.includes(a) ? " is-next" : "")} onClick={() => openVisit(a.id)}>
                <span className="pt-appt-when pr-num">{a.date === s.clock.date ? "Today" : dayY(a.date, s.clock.date)}<small>{hhmm(a.start)}</small></span>
                <span className="pt-appt-what"><b>{tshort(s, a.typeId)}</b><small>{staffName(s, a.staffId)}, {surgery(a.surgeryId)}{a.invoiceId ? ", " + a.invoiceId : ""}</small></span>
                <ApptChip status={a.status} />
              </button>
            ))}
          </div>
        </Card>

        <Card title="Money" meta={owedBy(s, p) > 0 ? eur(owedBy(s, p)) + " owing" : "Nothing owing"}>
          {invoices.length === 0 && <p className="pt-note">No invoices in the demo period.</p>}
          <div className="pt-invs">
            {invoices.map((inv) => (
              <div key={inv.id} className="pt-inv">
                <div className="pt-inv-head">
                  <b>{inv.id}</b>
                  <span>{dayY(inv.date, s.clock.date)}, {eur(inv.total)}{inv.depositApplied ? ", " + eur(inv.depositApplied) + " deposit applied" : ""}</span>
                  <Chip tone={inv.balance > 0 ? "warn" : "ok"}>{inv.balance > 0 ? eur(inv.balance) + " due" : "Paid"}</Chip>
                </div>
                {inv.balance > 0 && <TakePayment invoiceId={inv.id} compact />}
              </div>
            ))}
          </div>
          {p.plan && (
            <div className="pt-plan">
              <div className="pt-inv-head">
                <b>{p.plan.id}</b>
                <span>{clinical ? p.plan.title : "Treatment plan"}, {eur(p.plan.value)}</span>
                <Chip tone={p.plan.status === "accepted" || p.plan.status === "in_progress" ? "ok" : p.plan.status === "declined" ? "bad" : "accent"}>{p.plan.status.replace("_", " ")}</Chip>
              </div>
              <p className="pt-note">
                {p.plan.financing ? "Financing: " + p.plan.financing + ". " : ""}
                {p.plan.presentedAt ? "Presented " + dayY(p.plan.presentedAt, s.clock.date) + " by " + staffName(s, p.plan.clinician) + ". " : ""}
                {p.plan.decidedAt ? "Decided " + dayY(p.plan.decidedAt, s.clock.date) + "." : "No decision yet."}
              </p>
            </div>
          )}
        </Card>

        <Card title="Recalls and reviews" meta={recalls.length + " recall" + (recalls.length === 1 ? "" : "s") + ", " + reviews.length + " review request" + (reviews.length === 1 ? "" : "s")}
          actions={<button type="button" className="pt-link" onClick={() => openPage("Growth", { growth: "recalls" })}>Open in Growth</button>}>
          {recalls.length + reviews.length === 0 && <p className="pt-note">Nothing set. The clinician sets a recall at the end of a visit.</p>}
          <div className="pt-items">
            {recalls.map((r) => (
              <div key={r.id} className="pt-item">
                <span><b>{r.id}: due {dayY(r.due, s.clock.date)}</b><small>{r.interval}, set by {staffName(s, r.setBy)}{r.holdReason ? ". Held: " + r.holdReason : ""}</small></span>
                <Chip tone={r.status === "held" ? "warn" : r.status === "booked" ? "ok" : r.status === "sent" ? "accent" : "neutral"}>{r.status}</Chip>
              </div>
            ))}
            {reviews.map((r) => (
              <div key={r.id} className="pt-item">
                <span><b>{r.id}: review request</b><small>{r.holdReason || (r.status === "drafted" ? "Drafted, waiting for approval." : r.status === "sent" ? "Sent (simulated)." : "Approved.")}</small></span>
                <Chip tone={r.status === "held" ? "warn" : r.status === "sent" ? "ok" : "accent"}>{r.status}</Chip>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Documents and enquiries" meta={docs.length + " on the record"}>
          <div className="pt-items">
            {docs.map((d) => (
              <div key={d.id} className="pt-item">
                <span><b>{d.name}</b><small>{d.kind}, {d.at.length === 10 ? fmtDay(d.at) : d.at}</small></span>
                <Chip tone={d.status === "on file" ? "ok" : d.status === "due" ? "warn" : "bad"}>{d.status}</Chip>
              </div>
            ))}
            {docs.length === 0 && <p className="pt-note">No documents on file yet. The medical history form comes before the first visit.</p>}
            {enquiries.map((e) => (
              <div key={e.id} className="pt-item">
                <span><b>{e.id}: {e.request}</b><small>{e.channel}, {e.source}, {dayY(e.date, s.clock.date)}</small></span>
                <button type="button" className="pt-link" onClick={() => openPage("FrontDesk", { frontdesk: "enquiries", enquiryId: e.id })}>Open</button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Timeline" meta="Every action on this patient, across the practice">
        {events.length === 0 ? <p className="pt-note">Nothing recorded in the demo period yet.</p> : (
          <ul className="pt-events">
            {events.map((e) => (
              <li key={e.id}>
                <ActorFace name={e.agent ? e.actor + " agent" : e.actor} size={24} />
                <span>
                  <b>{e.title}</b>
                  <small>{e.actor}, {e.date === s.clock.date ? "today" : dayY(e.date, s.clock.date)} {hhmm(e.at)}. {e.detail}</small>
                </span>
                {e.apptId && <button type="button" className="pt-link" onClick={() => openVisit(e.apptId!)}>Visit</button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

