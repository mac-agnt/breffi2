/* Patients: the directory, one patient's journey across every module (enquiry, diary, visits,
   plan, money, recalls, reviews, documents, events), treatment plans, follow-ups and documents.
   Coincidental stays the clinical system of record; this is the practice's working view of it. */

import { useEffect, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, PageHead, SearchField, Seg, type Tone } from "../../components/ui";
import { ActorFace } from "../../components/agent";
import {
  useDental, setUi, setPrefs, openBooking, openVisit, openPage, openInvoice, staffName, resolveConflict,
  recordPlanDecision, requestDoc, markDocReceived, sendTemplate, templateBlock, closeCallback,
} from "../../logic/dental/store";
import { can, canOpen, roleDef } from "../../logic/dental/roles";
import { daysBetween } from "../../logic/dental/format";
import type { CommPrefs, DentalState, Patient, PatientDoc, TreatmentPlan } from "../../logic/dental/types";
import { Act, ApptChip, Fig, G, Gl, More, Page, Simulated, eur, fmtDay, hhmm, surgery, tshort } from "./common";
import { TakePayment } from "./VisitDrawer";
import "../../styles/practice-patients.css";

/** fmtDay, with the year when it isn't the scenario year (recalls fall due next year) */
const dayY = (d: string, ref: string) => fmtDay(d) + (d.slice(0, 4) !== ref.slice(0, 4) ? " " + d.slice(0, 4) : "");

const AGE = (p: Patient) => 2026 - p.born;
/** what the patient owes: the larger of the mirrored balance and the open invoices in Pulse */
const owedBy = (s: DentalState, p: Patient) => Math.max(p.balance, s.invoices.filter((i) => i.patientId === p.id).reduce((t, i) => t + i.balance, 0));
const noPrefs = (p: Patient) => p.prefs.care === null || p.prefs.marketing === null;
const HELD = new Set(["reserved", "confirmed", "arrived", "completed"]);
/** owner and clinician previews see plan descriptions, X-rays and referrals */
const seesClinical = (s: DentalState) => s.role === "owner" || can(s, "see:clinical").ok;
const RESTRICTED: PatientDoc["kind"][] = ["x-ray", "referral"];
const CHANNEL_LABEL: Record<CommPrefs["channel"], string> = { sms: "Text", email: "Email", phone: "Phone only", post: "Letters" };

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

const nextAppt = (s: DentalState, p: Patient) => s.appointments
  .filter((a) => a.patientId === p.id && HELD.has(a.status) && a.status !== "completed" && (a.date > s.clock.date || (a.date === s.clock.date && a.end >= s.clock.at)))
  .sort((a, b) => (a.date + String(a.start).padStart(4, "0")).localeCompare(b.date + String(b.start).padStart(4, "0")))[0];
const lastVisit = (s: DentalState, p: Patient) => s.appointments
  .filter((a) => a.patientId === p.id && (a.status === "completed" || a.status === "checked_out"))
  .sort((a, b) => (b.date + String(b.start).padStart(4, "0")).localeCompare(a.date + String(a.start).padStart(4, "0")))[0];

const openJourney = (patientId: string) => setUi({ patients: "journey", patientId });

type Tab = DentalState["ui"]["patients"];
type Filter = "all" | "flagged" | "balance" | "new";

/* The patient last shown on the Journey tab. A patient id that arrives while another tab is
   open is a link from elsewhere (a visit, a KPI, the brief), so the page opens that journey;
   the same id still set after leaving the journey is just left over, so it is cleared. */
let shownPid: string | null = null;

export default function Patients() {
  const s = useDental();
  const pid = s.ui.patientId;
  const linked = s.ui.patients !== "journey" && !!pid && pid !== shownPid;
  const tab: Tab = linked ? "journey" : s.ui.patients;

  useEffect(() => {
    if (!pid) return;
    if (s.ui.patients === "journey") { shownPid = pid; return; }
    if (pid !== shownPid) setUi({ patients: "journey" });
    else { shownPid = null; setUi({ patientId: null }); }
  }, [pid, s.ui.patients]);

  if (!canOpen(s.role, "Patients")) {
    return <Page><PageHead title="Patients" /><Empty title="Not in this preview" sub={roleDef(s.role).short + " preview has no patient records."} /></Page>;
  }
  const owing = s.patients.filter((p) => owedBy(s, p) > 0).length;
  const fresh = s.patients.filter((p) => p.status === "new").length;
  const undecided = s.patients.filter((p) => p.plan && (p.plan.status === "presented" || p.plan.status === "proposed")).length;
  const follow = followUps(s).length;
  const docsOut = s.patients.flatMap((p) => visibleDocs(s, p)).filter((d) => d.status !== "on file").length;

  return (
    <Page wide>
      <PageHead title="Patients"
        sub={s.patients.length + " patients, " + fresh + " new this month, " + owing + " with a balance, " + undecided + " plan" + (undecided === 1 ? "" : "s") + " waiting on a decision. Synthetic records for the demo."}>
        <Seg label="Patients view" value={tab} onPick={(id) => setUi({ patients: id as Tab })}
          items={[
            { id: "directory", label: "Directory" },
            { id: "journey", label: "Journey" },
            { id: "plans", label: "Treatment plans", count: undecided || undefined },
            { id: "followups", label: "Follow-ups", count: follow || undefined },
            { id: "documents", label: "Documents", count: docsOut || undefined },
          ]} />
      </PageHead>
      {tab === "directory" && <Directory s={s} />}
      {tab === "journey" && <JourneyTab s={s} />}
      {tab === "plans" && <Plans s={s} />}
      {tab === "followups" && <FollowUps s={s} />}
      {tab === "documents" && <Documents s={s} />}
    </Page>
  );
}

/* ── directory ───────────────────────────────────────────────────────────── */

const matches = (p: Patient, q: string) => {
  const needle = q.trim().toLowerCase().replace(/\s+/g, "");
  return !needle || p.name.toLowerCase().replace(/\s+/g, "").includes(needle) || p.id.toLowerCase().includes(needle)
    || p.phone.replace(/\s+/g, "").includes(needle) || (p.pmsId || "").toLowerCase().includes(needle);
};

function Directory({ s }: { s: DentalState }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const money = can(s, "see:finance").ok;
  const list = s.patients
    .filter((p) => matches(p, q))
    .filter((p) => filter === "all" ? true : filter === "balance" ? owedBy(s, p) > 0 : filter === "new" ? p.status === "new" : flagsOf(s, p).some((f) => f.tone !== "accent"))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="pt-stack">
      <div className="pt-tools">
        <SearchField value={q} onChange={setQ} placeholder="Search by name, phone or ID" />
        <Seg size="sm" label="Filter patients" value={filter} onPick={(id) => setFilter(id as Filter)}
          items={[{ id: "all", label: "All" }, { id: "flagged", label: "Needs a look" }, { id: "balance", label: "Balance" }, { id: "new", label: "New" }]} />
      </div>
      <Card pad={false} title="Directory" meta={list.length + " of " + s.patients.length + " shown. Open a patient for their journey."}>
        <div className="ui-table pt-dir" style={{ "--cols": "minmax(0,1.5fr) 120px minmax(0,1fr) 100px 90px minmax(0,1fr)" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Patient</span><span className="ui-td">Contact</span><span className="ui-td">Next appointment</span>
            <span className="ui-td">Last visit</span><span className="ui-td is-num">Balance</span><span className="ui-td">Needs a look</span>
          </div>
          {list.length === 0 && <p className="pt-empty">No patient matches "{q}".</p>}
          {list.map((p, i) => {
            const next = nextAppt(s, p);
            const last = lastVisit(s, p);
            const owed = owedBy(s, p);
            const flags = flagsOf(s, p).filter((f) => !/owing$/.test(f.label));
            return (
              <button key={p.id} type="button" className="ui-tr is-click pt-trow" style={{ "--i": Math.min(i, 20) } as CSSProperties} onClick={() => openJourney(p.id)}>
                <span className="ui-td pt-who"><b>{p.name}</b><small>{p.id}, {p.phone}</small></span>
                <span className="ui-td">{p.prefs.care === null ? <span className="pr-muted">Not asked</span> : CHANNEL_LABEL[p.prefs.channel]}</span>
                <span className="ui-td">{next ? (next.date === s.clock.date ? "Today " + hhmm(next.start) : dayY(next.date, s.clock.date) + ", " + hhmm(next.start)) + ", " + tshort(s, next.typeId).toLowerCase() : <span className="pr-muted">None booked</span>}</span>
                <span className="ui-td">{last ? (last.date === s.clock.date ? "Today" : dayY(last.date, s.clock.date)) : <span className="pr-muted">In Coincidental</span>}</span>
                <span className="ui-td is-num">{money ? (owed ? eur(owed) : <span className="pr-muted">0</span>) : <span className="pr-muted">Hidden</span>}</span>
                <span className="ui-td pt-row-flags">{flags.slice(0, 2).map((f) => <Chip key={f.label} tone={f.tone}>{f.label}</Chip>)}</span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ── journey: a picker beside one patient's whole story ─────────────────── */

function JourneyTab({ s }: { s: DentalState }) {
  const [q, setQ] = useState("");
  const sel = s.patients.find((p) => p.id === s.ui.patientId) || null;
  const list = s.patients.filter((p) => matches(p, q)).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className={"pt-split" + (sel ? " has-sel" : "")}>
      <Card pad={false} className="pt-list" title="Patients" meta={list.length + " shown"}>
        <div className="pt-find"><SearchField value={q} onChange={setQ} placeholder="Find a patient" /></div>
        <div className="pt-rows">
          {list.length === 0 && <p className="pt-empty">No patient matches "{q}".</p>}
          {list.map((p, i) => {
            const next = nextAppt(s, p);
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
  );
}

/* ── treatment plans ─────────────────────────────────────────────────────── */

const PLAN_TONE: Record<TreatmentPlan["status"], Tone> = { proposed: "neutral", presented: "accent", accepted: "ok", declined: "neutral", in_progress: "ok", completed: "ok" };
const PLAN_LABEL: Record<TreatmentPlan["status"], string> = { proposed: "Proposed", presented: "Waiting on a decision", accepted: "Accepted", declined: "Declined", in_progress: "In progress", completed: "Completed" };
const open = (pl: TreatmentPlan) => pl.status === "presented" || pl.status === "proposed";

function Plans({ s }: { s: DentalState }) {
  const clinical = seesClinical(s);
  const rows = s.patients.filter((p) => p.plan).map((p) => ({ p, pl: p.plan! }))
    .sort((a, b) => Number(open(b.pl)) - Number(open(a.pl)) || (a.pl.presentedAt || "").localeCompare(b.pl.presentedAt || ""));
  const waiting = rows.filter((r) => open(r.pl));
  const value = waiting.reduce((t, r) => t + r.pl.value, 0);
  const accepted = rows.filter((r) => ["accepted", "in_progress", "completed"].includes(r.pl.status)).length;
  const declined = rows.filter((r) => r.pl.status === "declined").length;

  return (
    <div className="pt-stack">
      <div className="pt-figs">
        <Fig label="Waiting on a decision" value={String(waiting.length)} note={"of " + rows.length + " plans in Pulse"} />
        <Fig label="Value waiting" value={eur(value)} note="A proposal, not revenue" />
        <Fig label="Accepted or under way" value={String(accepted)} tone="ok" />
        <Fig label="Declined" value={String(declined)} />
      </div>
      <Card pad={false} title="Plans" meta="The clinician writes the plan; the patient decides. Decisions here are recorded neutrally.">
        <div className="ui-table" style={{ "--cols": "minmax(0,1.3fr) minmax(0,1.5fr) 80px minmax(0,1.2fr) 150px 150px" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Patient</span><span className="ui-td">Plan</span><span className="ui-td is-num">Value</span>
            <span className="ui-td">Presented</span><span className="ui-td">Status</span><span className="ui-td is-end">Action</span>
          </div>
          {rows.map(({ p, pl }, i) => {
            const age = pl.presentedAt ? daysBetween(pl.presentedAt, s.clock.date) : 0;
            return (
              <div key={pl.id} className="ui-tr cl-tall pt-tall" style={{ "--i": i } as CSSProperties}>
                <span className="ui-td pt-who"><b>{p.name}</b><small>{p.id}</small></span>
                <span className="ui-td pt-who"><b>{clinical ? pl.title : "Treatment plan"}</b><small>{pl.id}{pl.financing ? ", " + pl.financing : ", financing not discussed"}</small></span>
                <span className="ui-td is-num">{eur(pl.value)}</span>
                <span className="ui-td pt-who">
                  <b>{pl.presentedAt ? dayY(pl.presentedAt, s.clock.date) : "Not yet"}</b>
                  <small>{staffName(s, pl.clinician)}{open(pl) && age > 0 ? ", " + age + " day" + (age === 1 ? "" : "s") + " ago" : pl.decidedAt ? ", decided " + dayY(pl.decidedAt, s.clock.date) : ""}</small>
                </span>
                <span className="ui-td"><Chip tone={PLAN_TONE[pl.status]}>{PLAN_LABEL[pl.status]}</Chip></span>
                <span className="ui-td is-end pt-acts">
                  {open(pl) ? (<>
                    <Act perm="see:patients" size="sm" variant="primary" onClick={() => recordPlanDecision(p.id, "accepted")}>Mark accepted</Act>
                    <More items={[
                      { label: "Mark declined", onSelect: () => recordPlanDecision(p.id, "declined") },
                      { label: "Open journey", onSelect: () => openJourney(p.id) },
                    ]} />
                  </>) : pl.status === "accepted" && can(s, "book").ok ? (<>
                    <Btn size="sm" onClick={() => openBooking({ patientId: p.id })}>Book treatment</Btn>
                    <More items={[{ label: "Open journey", onSelect: () => openJourney(p.id) }]} />
                  </>) : (
                    <More items={[{ label: "Open journey", onSelect: () => openJourney(p.id) }]} />
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <p className="pt-foot">Follow-up is an administrative reminder only. Pulse makes no diagnosis or recommendation, and the plan itself stays in Coincidental.</p>
      </Card>
    </div>
  );
}

/* ── follow-ups: everything to chase, across patients ───────────────────── */

type FuKind = "plan" | "money" | "document" | "preference" | "callback";
type FollowUp = { key: string; kind: FuKind; p: Patient; title: string; detail: string; tone: Tone };
const FU_LABEL: Record<FuKind, string> = { plan: "Plan", money: "Balance", document: "Document", preference: "Preference", callback: "Callback" };

function visibleDocs(s: DentalState, p: Patient) {
  return seesClinical(s) ? p.docs : p.docs.filter((d) => !RESTRICTED.includes(d.kind));
}

function followUps(s: DentalState): FollowUp[] {
  const out: FollowUp[] = [];
  const money = can(s, "see:finance").ok;
  for (const p of s.patients) {
    const pl = p.plan;
    if (pl && open(pl) && pl.presentedAt && daysBetween(pl.presentedAt, s.clock.date) > 7) {
      const d = daysBetween(pl.presentedAt, s.clock.date);
      out.push({ key: p.id + "-plan", kind: "plan", p, tone: "accent", title: pl.id + " waiting " + d + " days",
        detail: (seesClinical(s) ? pl.title : "Treatment plan") + ", " + eur(pl.value) + ". Presented by " + staffName(s, pl.clinician) + "." });
    }
    const owed = owedBy(s, p);
    if (owed > 0 && money) out.push({ key: p.id + "-money", kind: "money", p, tone: "warn", title: eur(owed) + " owing", detail: "From visits already invoiced." });
    for (const d of visibleDocs(s, p).filter((x) => x.status !== "on file")) {
      out.push({ key: d.id, kind: "document", p, tone: d.status === "requested" ? "neutral" : "warn",
        title: d.name + (d.status === "expired" ? " out of date" : d.status === "requested" ? " requested" : " due"),
        detail: d.status === "requested" ? "Sent " + dayY(d.at, s.clock.date) + ". Mark it received when it comes back." : "Needed before the next visit." });
    }
    if (noPrefs(p)) out.push({ key: p.id + "-pref", kind: "preference", p, tone: "warn", title: "Contact preference not asked",
      detail: "Care messages and marketing are asked separately. Recalls and reviews wait until they're recorded." });
  }
  for (const c of s.comms.filter((x) => x.status === "callback" && x.patientId)) {
    const p = s.patients.find((x) => x.id === c.patientId);
    if (p) out.push({ key: c.id, kind: "callback", p, tone: "warn", title: "Ring back, " + c.template.toLowerCase(), detail: c.text + " Logged " + dayY(c.date, s.clock.date) + " " + hhmm(c.at) + "." });
  }
  const order: FuKind[] = ["callback", "plan", "document", "money", "preference"];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.p.name.localeCompare(b.p.name));
}

function FollowUpAction({ s, f }: { s: DentalState; f: FollowUp }) {
  const journey = { label: "Open journey", onSelect: () => openJourney(f.p.id) };
  if (f.kind === "plan") return (<>
    <Btn size="sm" variant="primary" onClick={() => setUi({ patients: "plans" })}>Open plan</Btn>
    <More items={[journey]} />
  </>);
  if (f.kind === "money") {
    const inv = s.invoices.find((i) => i.patientId === f.p.id && i.balance > 0);
    const block = templateBlock(s, "TPL-4", f.p.id);
    return (<>
      {inv ? <Btn size="sm" variant="primary" onClick={() => openInvoice(inv.id)}>Open {inv.id}</Btn>
        : <Act perm="enquiry" size="sm" variant="primary" disabled={!!block} title={block || undefined} onClick={() => sendTemplate("TPL-4", f.p.id, f.p.id)}>Send reminder</Act>}
      <More items={[...(inv && !block ? [{ label: "Send balance reminder", onSelect: () => sendTemplate("TPL-4", f.p.id, inv.id) }] : []), journey]} />
    </>);
  }
  if (f.kind === "document") {
    const d = f.p.docs.find((x) => x.id === f.key)!;
    return (<>
      {d.status === "requested"
        ? <Act perm="see:patients" size="sm" variant="primary" onClick={() => markDocReceived(f.p.id, d.id)}>Mark received</Act>
        : <Act perm="see:patients" size="sm" variant="primary" onClick={() => requestDoc(f.p.id, d.id)}>Request it</Act>}
      <More items={[...(d.status !== "requested" ? [{ label: "Mark received", onSelect: () => markDocReceived(f.p.id, d.id) }] : []), journey]} />
    </>);
  }
  if (f.kind === "callback") return (<>
    <Btn size="sm" variant="primary" onClick={() => closeCallback(f.key)}>Mark called back</Btn>
    <More items={[{ label: "Open calls and messages", onSelect: () => openPage("FrontDesk", { frontdesk: "comms" }) }, journey]} />
  </>);
  return <Btn size="sm" variant="primary" onClick={() => openJourney(f.p.id)}>Record preference</Btn>;
}

function FollowUps({ s }: { s: DentalState }) {
  const [kind, setKind] = useState<FuKind | "all">("all");
  const all = followUps(s);
  const list = all.filter((f) => kind === "all" || f.kind === kind);
  const count = (k: FuKind) => all.filter((f) => f.kind === k).length || undefined;
  return (
    <div className="pt-stack">
      <div className="pt-tools">
        <Seg size="sm" label="Filter follow-ups" value={kind} onPick={(id) => setKind(id as FuKind | "all")}
          items={[{ id: "all", label: "All", count: all.length || undefined }, { id: "callback", label: "Callbacks", count: count("callback") },
            { id: "plan", label: "Plans", count: count("plan") }, { id: "document", label: "Documents", count: count("document") },
            ...(can(s, "see:finance").ok ? [{ id: "money", label: "Balances", count: count("money") }] : []),
            { id: "preference", label: "Preferences", count: count("preference") }]} />
        <Btn size="sm" variant="ghost" onClick={() => openPage("Growth", { growth: "recalls" })}>Recalls are in Growth</Btn>
      </div>
      <Card pad={false} title="To chase" meta={list.length ? list.length + " across " + new Set(list.map((f) => f.p.id)).size + " patients" : "Nothing to chase"}>
        {list.length === 0 && <div className="pt-pad"><Empty title="All caught up" sub="Nothing in this group needs chasing." /></div>}
        <div className="pt-fu">
          {list.map((f, i) => (
            <div key={f.key} className="pt-fu-row" style={{ "--i": Math.min(i, 20) } as CSSProperties}>
              <Chip tone={f.tone}>{FU_LABEL[f.kind]}</Chip>
              <span className="pt-fu-main">
                <b>{f.title}</b>
                <small><button type="button" className="pt-inline" onClick={() => openJourney(f.p.id)}>{f.p.name}</button>. {f.detail}</small>
              </span>
              <span className="pt-acts"><FollowUpAction s={s} f={f} /></span>
            </div>
          ))}
        </div>
        <div className="pt-pad"><Simulated>Reminders and form requests are marked sent in the demo. Nothing leaves the browser.</Simulated></div>
      </Card>
    </div>
  );
}

/* ── documents ───────────────────────────────────────────────────────────── */

const DOC_TONE: Record<PatientDoc["status"], Tone> = { "on file": "ok", due: "warn", expired: "warn", requested: "neutral" };

function Documents({ s }: { s: DentalState }) {
  const [view, setView] = useState<"outstanding" | "all">("outstanding");
  const clinical = seesClinical(s);
  const all = s.patients.flatMap((p) => p.docs.map((d) => ({ p, d })));
  const shown = all.filter(({ d }) => clinical || !RESTRICTED.includes(d.kind));
  const hidden = all.length - shown.length;
  const outstanding = shown.filter(({ d }) => d.status !== "on file");
  const rows = (view === "outstanding" ? outstanding : shown).slice()
    .sort((a, b) => Number(a.d.status === "on file") - Number(b.d.status === "on file") || b.d.at.localeCompare(a.d.at) || a.p.name.localeCompare(b.p.name));
  return (
    <div className="pt-stack">
      <div className="pt-tools">
        <Seg size="sm" label="Documents shown" value={view} onPick={(id) => setView(id as "outstanding" | "all")}
          items={[{ id: "outstanding", label: "Outstanding", count: outstanding.length || undefined }, { id: "all", label: "All", count: shown.length }]} />
      </div>
      <Card pad={false} title="Patient documents" meta={outstanding.length + " outstanding, " + (shown.length - outstanding.length) + " on file" + (hidden ? ". " + hidden + " clinical document" + (hidden === 1 ? "" : "s") + " hidden in this preview" : "")}>
        <div className="ui-table" style={{ "--cols": "minmax(0,1.5fr) minmax(0,1.2fr) 120px 100px 110px 150px" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Document</span><span className="ui-td">Patient</span><span className="ui-td">Kind</span>
            <span className="ui-td">Date</span><span className="ui-td">Status</span><span className="ui-td is-end">Action</span>
          </div>
          {rows.length === 0 && <p className="pt-empty">Every document is on file.</p>}
          {rows.map(({ p, d }, i) => (
            <div key={d.id} className="ui-tr" style={{ "--i": Math.min(i, 20) } as CSSProperties}>
              <span className="ui-td"><b className="pt-strong">{d.name}</b></span>
              <span className="ui-td"><button type="button" className="pt-inline" onClick={() => openJourney(p.id)}>{p.name}</button></span>
              <span className="ui-td">{d.kind}</span>
              <span className="ui-td">{d.at.length === 10 ? dayY(d.at, s.clock.date) : d.at}</span>
              <span className="ui-td"><Chip tone={DOC_TONE[d.status]}>{d.status === "expired" ? "Out of date" : d.status === "on file" ? "On file" : d.status === "due" ? "Due" : "Requested"}</Chip></span>
              <span className="ui-td is-end pt-acts">
                {d.status === "on file" ? <More items={[{ label: "Open journey", onSelect: () => openJourney(p.id) }]} /> : (<>
                  {d.status === "requested"
                    ? <Act perm="see:patients" size="sm" variant="primary" onClick={() => markDocReceived(p.id, d.id)}>Mark received</Act>
                    : <Act perm="see:patients" size="sm" variant="primary" onClick={() => requestDoc(p.id, d.id)}>Request it</Act>}
                  <More items={[...(d.status !== "requested" ? [{ label: "Mark received", onSelect: () => markDocReceived(p.id, d.id) }] : []), { label: "Open journey", onSelect: () => openJourney(p.id) }]} />
                </>)}
              </span>
            </div>
          ))}
        </div>
        <div className="pt-pad"><Simulated>Synthetic administrative documents only. Nothing is uploaded, scanned or sent.</Simulated></div>
      </Card>
    </div>
  );
}

/* ── one patient's journey ───────────────────────────────────────────────── */

const CHANNELS: { id: CommPrefs["channel"]; label: string }[] = [
  { id: "sms", label: "Text" }, { id: "email", label: "Email" }, { id: "phone", label: "Phone" }, { id: "post", label: "Letter" },
];
const yn = (v: boolean | null) => (v === true ? "yes" : v === false ? "no" : "unset");
const YN = [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }, { id: "unset", label: "Not asked" }];
const fromYn = (id: string): boolean | null => (id === "yes" ? true : id === "no" ? false : null);

const JOURNEY = ["Enquiry", "Booked", "Arrived", "Seen", "Checked out", "Recall set"];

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
  const live = appts.filter((a) => a.status !== "cancelled");
  const reached = [
    enquiries.length > 0 || appts.length > 0,
    live.length > 0,
    live.some((a) => ["arrived", "completed", "checked_out"].includes(a.status)),
    live.some((a) => a.status === "completed" || a.status === "checked_out"),
    live.some((a) => a.status === "checked_out") || invoices.length > 0,
    recalls.length > 0,
  ];
  const at = reached.lastIndexOf(true);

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
        <ol className="pt-stages" aria-label="Where this patient is">
          {JOURNEY.map((label, i) => (
            <li key={label} className={(reached[i] ? "is-done" : "") + (i === at ? " is-at" : "")}>
              <span className="pt-stage-dot">{reached[i] && <Gl d={G.tick} size={10} w={2.6} />}</span>{label}
            </li>
          ))}
        </ol>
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
                {d.status === "due" || d.status === "expired"
                  ? <Act perm="see:patients" size="sm" onClick={() => requestDoc(p.id, d.id)}>Request it</Act>
                  : d.status === "requested" ? <Act perm="see:patients" size="sm" onClick={() => markDocReceived(p.id, d.id)}>Mark received</Act>
                  : <Chip tone={DOC_TONE[d.status]}>On file</Chip>}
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

