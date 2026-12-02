/* Clinical operations: today's list, procedure playbooks (SOPs), adoption, exceptions and improvement.
   These are the practice's administrative checklists. They never make or record a clinical
   decision; clinical steps stay in each clinician's own protocol. Styles: practice-clinical.css. */

import { useState, type CSSProperties } from "react";
import { Btn, Card, Chip, PageHead, SectionHead, Seg } from "../../components/ui";
import {
  useDental, setUi, openVisit, exceptionToTask, proposeVersion, publishVersion, rejectVersion, bridge, staffName, sopVersion, approvedVersion,
  acknowledgeSop, remindAcks, actingStaff,
} from "../../logic/dental/store";
import { ActorFace } from "../../components/agent";
import { sopStaff } from "../../logic/dental/seed";
import { KPIS, liveAdherence } from "../../logic/dental/kpis";
import type { Appointment, ChecklistItem, DentalState, Sop, SopVersion } from "../../logic/dental/types";
import { Page, Act, ApptChip, More, Fig, Gl, G, pname, tshort, surgery, hhmm, fmtDay } from "./common";
import "../../styles/practice-clinical.css";

/** Seeded versions carry ISO dates, ones made in the session carry "Mon 30 Nov, 09:40". */
const when = (x?: string) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? fmtDay(x) : x || "");

type Tab = DentalState["ui"]["clinical"];
const STAGES: { id: ChecklistItem["stage"]; label: string }[] = [
  { id: "before", label: "Before the visit" },
  { id: "during", label: "During the visit" },
  { id: "after", label: "After, at checkout" },
];
const ROLE_LABEL: Record<ChecklistItem["role"], string> = { reception: "Reception", nurse: "Nurse", clinician: "Clinician", manager: "Practice manager" };

/* ── helpers ─────────────────────────────────────────────────────────────── */

/** Required steps ticked out of required steps, for the version this visit runs on. */
function progress(s: DentalState, a: Appointment) {
  const items = sopVersion(s, a.sopId, a.sopVersion)?.items || [];
  const req = items.filter((i) => i.required);
  const done = req.filter((i) => a.checklist[i.id]).length;
  return { done, total: req.length, all: items.length, ticked: items.filter((i) => a.checklist[i.id]).length };
}

/** Same test publishVersion uses: a visit not started yet, still ahead of the clock. */
const upcomingUnstarted = (s: DentalState, a: Appointment) =>
  (a.status === "confirmed" || a.status === "reserved") && (a.date > s.clock.date || (a.date === s.clock.date && a.start > s.clock.at)) && Object.keys(a.checklist).length === 0;

/** Visits on each version of an SOP, split into done or under way and upcoming. */
function versionUse(s: DentalState, sopId: string) {
  const out: Record<string, { done: number; upcoming: number }> = {};
  for (const a of s.appointments) {
    if (a.sopId !== sopId || !a.sopVersion || a.status === "cancelled" || a.status === "no_show") continue;
    const row = (out[a.sopVersion] ||= { done: 0, upcoming: 0 });
    if (upcomingUnstarted(s, a)) row.upcoming++;
    else row.done++;
  }
  return out;
}

type Diff = { id: string; label: string; kind: "added" | "removed" | "changed"; notes: string[] };
function diffItems(from: ChecklistItem[], to: ChecklistItem[]): Diff[] {
  const out: Diff[] = [];
  for (const b of to) {
    const a = from.find((x) => x.id === b.id);
    if (!a) { out.push({ id: b.id, label: b.label, kind: "added", notes: [(b.required ? "Required" : "Optional") + ", " + ROLE_LABEL[b.role].toLowerCase() + ", " + b.stage] }); continue; }
    const notes: string[] = [];
    if (a.required !== b.required) notes.push(b.required ? "Made required" : "Made optional");
    if (a.stage !== b.stage) notes.push("Moved from " + a.stage + " to " + b.stage);
    if (a.role !== b.role) notes.push("Now done by " + ROLE_LABEL[b.role].toLowerCase());
    if (a.label !== b.label) notes.push("Reworded");
    if (notes.length) out.push({ id: b.id, label: b.label, kind: "changed", notes });
  }
  for (const a of from) if (!to.some((x) => x.id === a.id)) out.push({ id: a.id, label: a.label, kind: "removed", notes: ["Taken out"] });
  return out;
}

/** Counts captured the moment a version is approved from this page, to show before and after. */
const SNAP: Record<string, { before: Record<string, { done: number; upcoming: number }>; from: string; to: string }> = {};

function goTasks() {
  bridge.go("Work", { workSection: "tasks" });
}

/* ── today's list ────────────────────────────────────────────────────────── */

function TodayList() {
  const s = useDental();
  const today = s.appointments.filter((a) => a.date === s.clock.date).sort((a, b) => a.start - b.start);
  const by = s.staff.filter((x) => today.some((a) => a.staffId === x.id));
  if (!today.length) return <Card><p className="cl-empty">No visits in the diary today.</p></Card>;
  return (
    <div className="cl-stack">
      {by.map((st, gi) => {
        const rows = today.filter((a) => a.staffId === st.id);
        const live = rows.filter((a) => a.status !== "cancelled");
        const complete = live.filter((a) => { const p = progress(s, a); return a.sopId && p.total > 0 && p.done === p.total; }).length;
        const rooms = [...new Set(rows.map((a) => surgery(a.surgeryId)))].join(" and ");
        return (
          <Card key={st.id} pad={false} style={{ "--i": gi } as CSSProperties}
            title={st.name} meta={st.title + ", " + rooms + ". " + live.length + " visit" + (live.length === 1 ? "" : "s") + (rows.length > live.length ? " (" + (rows.length - live.length) + " cancelled)" : "") + ", " + complete + " checklist" + (complete === 1 ? "" : "s") + " complete"}>
            <div className="ui-table" style={{ "--cols": "92px minmax(0,1.3fr) minmax(0,1fr) 120px 150px 150px" } as CSSProperties}>
              <div className="ui-tr is-head">
                <span className="ui-td">Time</span><span className="ui-td">Patient</span><span className="ui-td">Procedure</span>
                <span className="ui-td">Checklist</span><span className="ui-td">Required steps</span><span className="ui-td">Status</span>
              </div>
              {rows.map((a, i) => {
                const p = progress(s, a);
                const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
                return (
                  <div key={a.id} className={"ui-tr is-click" + (a.status === "cancelled" ? " cl-off" : "")} style={{ "--i": i } as CSSProperties}
                    onClick={() => openVisit(a.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") openVisit(a.id); }}>
                    <span className="ui-td pr-num">{hhmm(a.start)}</span>
                    <span className="ui-td"><span className="ui-who"><span><b>{pname(s, a.patientId)}</b><small>{a.id}</small></span></span></span>
                    <span className="ui-td">{tshort(s, a.typeId)}</span>
                    <span className="ui-td">{a.sopId ? <span className="cl-ver">{a.sopId} <b>v{a.sopVersion}</b></span> : <span className="pr-muted">No checklist</span>}</span>
                    <span className="ui-td">
                      {a.sopId && p.total ? (
                        <span className="ui-bar"><i><b style={{ width: pct + "%" }} /></i><span className="pr-num">{p.done} of {p.total}</span></span>
                      ) : <span className="pr-muted">None</span>}
                    </span>
                    <span className="ui-td"><ApptChip status={a.status} /></span>
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
      <p className="pr-fine">Open a visit to tick its steps. Each step records who did it and when; only the treating clinician signs a visit as clinically complete.</p>
    </div>
  );
}

/* ── playbooks ───────────────────────────────────────────────────────────── */

function Checklist({ items, highlight }: { items: ChecklistItem[]; highlight?: Diff[] }) {
  return (
    <div className="cl-phases">
      {STAGES.map((st) => {
        const list = items.filter((i) => i.stage === st.id);
        if (!list.length) return null;
        return (
          <div key={st.id} className="cl-phase">
            <h4>{st.label}</h4>
            <ul>
              {list.map((it) => {
                const d = highlight?.find((x) => x.id === it.id);
                return (
                  <li key={it.id} className={d ? "is-" + d.kind : undefined}>
                    <span className={"cl-req" + (it.required ? " is-on" : "")} title={it.required ? "Required" : "Optional"} />
                    <span className="cl-item-label">{it.label}</span>
                    <Chip>{ROLE_LABEL[it.role]}</Chip>
                    {!it.required && <span className="cl-opt">Optional</span>}
                    {d && <Chip tone={d.kind === "added" ? "accent" : "warn"}>{d.kind === "added" ? "New" : d.notes[0]}</Chip>}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function VersionDiff({ from, to }: { from: SopVersion; to: SopVersion }) {
  const d = diffItems(from.items, to.items);
  if (!d.length) return <p className="cl-empty">No checklist changes.</p>;
  return (
    <ul className="cl-diff">
      {d.map((x) => (
        <li key={x.id + x.kind} className={"is-" + x.kind}>
          <span className="cl-diff-mark">{x.kind === "added" ? "+" : x.kind === "removed" ? "−" : "~"}</span>
          <span className="cl-diff-text"><b>{x.label}</b><small>{x.notes.join(". ")}</small></span>
        </li>
      ))}
    </ul>
  );
}

/** Propose a new version: reword nothing clinical, just which steps are required and any new step. */
function ProposeForm({ sop, onDone }: { sop: Sop; onDone: () => void }) {
  const s = useDental();
  const cur = approvedVersion(s, sop.id)!;
  const [items, setItems] = useState<ChecklistItem[]>(cur.items.map((i) => ({ ...i })));
  const [change, setChange] = useState("");
  const [label, setLabel] = useState("");
  const [role, setRole] = useState<ChecklistItem["role"]>("reception");
  const [stage, setStage] = useState<ChecklistItem["stage"]>("after");
  const changed = diffItems(cur.items, items).length > 0;
  const add = () => {
    if (!label.trim()) return;
    const prefix = cur.items[0]?.id.replace(/\d+$/, "") || "x";
    const n = Math.max(0, ...items.map((i) => Number(i.id.replace(/\D/g, "")) || 0)) + 1;
    setItems(items.concat([{ id: prefix + n, label: label.trim(), role, stage, required: true }]));
    setLabel("");
  };
  return (
    <div className="cl-propose">
      <p className="cl-note">Change the practice workflow only: which steps are required, and any new administrative step. Clinical content stays in the clinician's protocol.</p>
      <ul className="cl-edit">
        {items.map((it) => (
          <li key={it.id}>
            <label className="cl-toggle">
              <input type="checkbox" checked={it.required} onChange={(e) => setItems(items.map((x) => (x.id === it.id ? { ...x, required: e.target.checked } : x)))} />
              <span>{it.required ? "Required" : "Optional"}</span>
            </label>
            <span className="cl-item-label">{it.label}</span>
            <Chip>{ROLE_LABEL[it.role]}, {it.stage}</Chip>
            {!cur.items.some((c) => c.id === it.id) && (
              <button type="button" className="cl-link" onClick={() => setItems(items.filter((x) => x.id !== it.id))}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      <div className="cl-add">
        <label className="pr-field"><span>New step</span><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="For example, recall date confirmed at checkout" /></label>
        <label className="pr-field"><span>Who</span>
          <select value={role} onChange={(e) => setRole(e.target.value as ChecklistItem["role"])}>
            {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="pr-field"><span>When</span>
          <select value={stage} onChange={(e) => setStage(e.target.value as ChecklistItem["stage"])}>
            {STAGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <Btn size="sm" onClick={add} disabled={!label.trim()}>Add step</Btn>
      </div>
      <label className="pr-field"><span>Why the change</span>
        <textarea rows={2} value={change} onChange={(e) => setChange(e.target.value)} placeholder="What went wrong, and what this fixes" />
      </label>
      <div className="cl-row-actions">
        <Act perm="sop:propose" variant="primary" size="sm" disabled={!changed || !change.trim()}
          onClick={() => { proposeVersion(sop.id, change.trim(), items); onDone(); }}>Send for owner approval</Act>
        <Btn size="sm" variant="ghost" onClick={onDone}>Cancel</Btn>
      </div>
    </div>
  );
}

function SopDetail({ sop }: { sop: Sop }) {
  const s = useDental();
  const [proposing, setProposing] = useState(false);
  const cur = approvedVersion(s, sop.id);
  const pend = sop.versions.find((v) => v.status === "pending");
  const use = versionUse(s, sop.id);
  const visits = s.appointments.filter((a) => a.sopId === sop.id && a.status !== "cancelled").sort((a, b) => (a.date + String(a.start).padStart(4, "0")).localeCompare(b.date + String(b.start).padStart(4, "0")));
  const pct = sop.history.due ? ((sop.history.done / sop.history.due) * 100).toFixed(1) : "0";
  if (!cur) return null;
  return (
    <Card className="cl-detail" title={sop.id + ", " + sop.name} meta={"v" + cur.v + " approved by " + staffName(s, cur.approvedBy || "") + (cur.approvedAt ? ", " + when(cur.approvedAt) : "") + ". Owner " + staffName(s, sop.owner)}
      actions={!pend && !proposing ? <Act perm="sop:propose" size="sm" onClick={() => setProposing(true)}>Propose a change</Act> : undefined}>
      <p className="cl-note">{sop.clinicalReview}</p>
      <div className="cl-figs">
        <Fig label="Adherence, last 30 days" value={pct + "%"} note={sop.history.done + " of " + sop.history.due + " required steps (aggregate)"} />
        <Fig label="Visits, last 30 days" value={String(sop.history.visits)} note="Historical aggregate" />
        {Object.entries(use).sort().map(([v, n]) => (
          <Fig key={v} label={"In the diary on v" + v} value={String(n.done + n.upcoming)} note={n.done + " done or under way, " + n.upcoming + " upcoming"} />
        ))}
      </div>

      {proposing ? (
        <>
          <SectionHead title="Propose a new version" meta={"From v" + cur.v} />
          <ProposeForm sop={sop} onDone={() => setProposing(false)} />
        </>
      ) : (
        <>
          <SectionHead title={"Checklist, v" + cur.v} meta={cur.items.filter((i) => i.required).length + " required of " + cur.items.length} />
          <Checklist items={cur.items} />
        </>
      )}

      {pend && (
        <div className="cl-pending">
          <div className="cl-pending-head">
            <Chip tone="warn">v{pend.v} waiting for the owner</Chip>
            <span className="pr-muted">Proposed by {staffName(s, pend.proposedBy)}, {when(pend.proposedAt)}</span>
          </div>
          <p className="cl-change">{pend.change}</p>
          <VersionDiff from={cur} to={pend} />
          <div className="cl-row-actions">
            <Btn size="sm" onClick={() => setUi({ clinical: "improvement", sopId: sop.id })}>Review in Improvement</Btn>
          </div>
        </div>
      )}

      <SectionHead title="Version history" />
      <ul className="cl-history">
        {sop.versions.slice().reverse().map((v) => (
          <li key={v.v}>
            <b>v{v.v}</b>
            <Chip tone={v.status === "approved" ? "ok" : v.status === "pending" ? "warn" : "neutral"}>{v.status === "superseded" ? "Superseded, history kept" : v.status === "rejected" ? "Sent back" : v.status === "approved" ? "In use" : "Pending"}</Chip>
            <span className="cl-history-text">{v.change}</span>
            <span className="pr-muted">{v.approvedAt ? "Approved " + when(v.approvedAt) : "Proposed " + when(v.proposedAt)}</span>
          </li>
        ))}
      </ul>

      {visits.length > 0 && (
        <>
          <SectionHead title="Visits tied to a version" meta="A visit keeps the version it ran on" />
          <div className="ui-table cl-visits" style={{ "--cols": "minmax(0,1.1fr) minmax(0,1.2fr) 80px 150px" } as CSSProperties}>
            {visits.slice(0, 12).map((a, i) => (
              <div key={a.id} className="ui-tr is-click" style={{ "--i": i } as CSSProperties} onClick={() => openVisit(a.id)}>
                <span className="ui-td">{fmtDay(a.date)}, {hhmm(a.start)}</span>
                <span className="ui-td">{pname(s, a.patientId)}</span>
                <span className="ui-td"><span className="cl-ver"><b>v{a.sopVersion}</b></span></span>
                <span className="ui-td"><ApptChip status={a.status} /></span>
              </div>
            ))}
          </div>
          {visits.length > 12 && <p className="pr-fine">{visits.length - 12} more in the diary.</p>}
        </>
      )}
    </Card>
  );
}

function Playbooks() {
  const s = useDental();
  const sel = s.sops.find((x) => x.id === s.ui.sopId) || s.sops[0];
  return (
    <div className="cl-split">
      <Card pad={false} className="cl-list" title="Procedures" meta={s.sops.length + " written, about 20 to agree"}>
        <div className="cl-sops">
          {s.sops.map((x, i) => {
            const v = x.versions.find((y) => y.status === "approved");
            const pend = x.versions.some((y) => y.status === "pending");
            const pct = x.history.due ? (x.history.done / x.history.due) * 100 : 0;
            return (
              <button key={x.id} type="button" className={"cl-sop" + (x.id === sel.id ? " is-on" : "")} style={{ "--i": i } as CSSProperties}
                onClick={() => setUi({ sopId: x.id })}>
                <span className="cl-sop-main"><b>{x.name}</b><small>{x.id}, v{v?.v}, owner {staffName(s, x.owner).split(" ")[0]}</small></span>
                <span className="cl-sop-side">
                  <span className={"pr-num" + (pct < 92 ? " cl-warn" : "")}>{pct.toFixed(0)}%</span>
                  {pend && <Chip tone="warn">Pending</Chip>}
                </span>
              </button>
            );
          })}
        </div>
      </Card>
      <SopDetail key={sel.id} sop={sel} />
    </div>
  );
}

/* ── adoption: who has read the version in use ───────────────────────────── */

function Adoption() {
  const s = useDental();
  const me = actingStaff(s);
  const rows = s.sops.map((sop) => {
    const v = approvedVersion(s, sop.id);
    const acks = s.acks.filter((a) => a.sopId === sop.id && a.v === v?.v)
      .sort((a, b) => Number(a.status === "acknowledged") - Number(b.status === "acknowledged") || staffName(s, a.staffId).localeCompare(staffName(s, b.staffId)));
    return { sop, v, acks, waiting: acks.filter((a) => a.status === "pending"), next: sop.versions.find((x) => x.status === "pending") };
  }).filter((r) => r.v && r.acks.length)
    .sort((a, b) => Number(b.waiting.length > 0) - Number(a.waiting.length > 0) || a.sop.id.localeCompare(b.sop.id));
  const all = rows.flatMap((r) => r.acks);
  const done = all.filter((a) => a.status === "acknowledged").length;
  const late = all.filter((a) => a.status === "pending" && a.due < s.clock.date).length;
  const people = new Set(all.map((a) => a.staffId)).size;

  return (
    <div className="cl-stack">
      <Card>
        <div className="cl-figs cl-figs-top">
          <Fig label="Acknowledged" value={all.length ? Math.round((done / all.length) * 100) + "%" : "Unavailable"} note={done + " of " + all.length + " on the versions in use"} />
          <Fig label="Waiting" value={String(all.length - done)} note="Asked, not yet read" />
          <Fig label="Past the due date" value={String(late)} tone={late ? "warn" : undefined} note="Two weeks from publishing" />
          <Fig label="Staff on a live SOP" value={String(people)} note={"Across " + rows.length + " procedures"} />
        </div>
        <p className="cl-note cl-note-end">An acknowledgement says the person has read the version in use. It isn't proof of clinical competence. Publishing a new version asks everyone on it to acknowledge again.</p>
      </Card>
      <div className="cl-acks">
        {rows.map(({ sop, v, acks, waiting, next }, i) => (
          <Card key={sop.id} className="cl-ack-card" style={{ "--i": i } as CSSProperties} title={sop.id + ", " + sop.name}
            meta={"v" + v!.v + ", " + (acks.length - waiting.length) + " of " + acks.length + " acknowledged"}
            actions={waiting.length
              ? <Act perm="sop:propose" size="sm" variant="ghost" onClick={() => remindAcks(sop.id)}>Remind {waiting.length}</Act>
              : <Chip tone="ok">Everyone</Chip>}>
            <ul className="cl-ack-list">
              {acks.map((a) => {
                const person = s.staff.find((x) => x.id === a.staffId);
                return (
                  <li key={a.id} className={a.status === "pending" ? "is-waiting" : ""}>
                    <ActorFace name={staffName(s, a.staffId)} size={26} />
                    <span className="cl-ack-who">
                      <b>{staffName(s, a.staffId)}{a.staffId === me ? " (you)" : ""}</b>
                      <small>
                        {person?.title}. {a.status === "acknowledged" ? "Read " + when(a.at) + "." : "Due " + when(a.due) + "." + (a.remindedAt ? " Reminded " + a.remindedAt + "." : "")}
                      </small>
                    </span>
                    {a.status === "acknowledged"
                      ? <Chip tone="ok">Read</Chip>
                      : <Btn size="sm" variant="primary" onClick={() => acknowledgeSop(a.id)}>{a.staffId === me ? "Acknowledge" : "Mark acknowledged"}</Btn>}
                  </li>
                );
              })}
            </ul>
            {next && (
              <p className="cl-ack-next">
                v{next.v} is waiting for the owner. Once published, its {sopStaff(sop, next.items).length} staff are asked to read it, with two weeks to acknowledge.
                {" "}<button type="button" className="cl-link" onClick={() => setUi({ clinical: "improvement", sopId: sop.id })}>Review v{next.v}</button>
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ── exceptions ──────────────────────────────────────────────────────────── */

const pendingOf = (s: DentalState, sopId: string) => s.sops.find((x) => x.id === sopId)?.versions.find((v) => v.status === "pending");
/** The improvement flow for one SOP: its waiting change if there is one, otherwise its playbook to propose from. */
const openChange = (s: DentalState, sopId: string) =>
  pendingOf(s, sopId) ? setUi({ clinical: "improvement", sopId }) : setUi({ clinical: "playbooks", sopId });
const EXC_ORDER = { open: 0, task: 1, resolved: 2 } as const;

function Exceptions() {
  const s = useDental();
  const list = s.exceptions.slice().sort((a, b) => EXC_ORDER[a.status] - EXC_ORDER[b.status] || b.id.localeCompare(a.id));
  const excTasks = s.tasks.filter((t) => /^EXC-/.test(t.source));
  const n = (st: keyof typeof EXC_ORDER) => s.exceptions.filter((e) => e.status === st).length;
  const adh = KPIS.find((k) => k.id === "sopAdherence")!.compute(s);
  return (
    <div className="cl-stack">
      <Card>
        <div className="cl-figs cl-figs-top">
          <Fig label="Open" value={String(n("open"))} tone={n("open") ? "warn" : "ok"} note="Waiting for someone to pick up" />
          <Fig label="With a task" value={String(n("task"))} note="Owned in Work, Tasks" />
          <Fig label="Resolved" value={String(n("resolved"))} note="Closed by a published change" />
          <Fig label="SOP adherence, 30 days" value={adh.display} note="Required steps ticked" />
        </div>
        <p className="cl-note cl-note-end">Operational exceptions only: a required step on the practice checklist that was missed or late. Clinical safety stays with the clinician and isn't handled by agents.</p>
      </Card>
            <Card pad={false}>
        <div className="ui-table" style={{ "--cols": "86px 120px minmax(0,1fr) minmax(0,1.6fr) 120px 170px" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Exception</span><span className="ui-td">Procedure</span><span className="ui-td">Step</span>
            <span className="ui-td">What happened</span><span className="ui-td">Status</span><span className="ui-td is-end">Action</span>
          </div>
          {list.map((e, i) => (
            <div key={e.id} className="ui-tr cl-tall" style={{ "--i": i } as CSSProperties}>
              <span className="ui-td pr-num">{e.id}</span>
              <span className="ui-td"><span className="cl-ver">{e.sopId} <b>v{e.version}</b></span></span>
              <span className="ui-td">{e.item}</span>
              <span className="ui-td cl-wrap">{e.detail}<small className="pr-muted"> Raised by {staffName(s, e.openedBy)}, {e.openedAt}.</small></span>
              <span className="ui-td">
                <Chip tone={e.status === "open" ? "warn" : e.status === "resolved" ? "ok" : "accent"}>{e.status === "open" ? "Open" : e.status === "resolved" ? "Resolved" : "Task " + e.taskId}</Chip>
              </span>
              <span className="ui-td is-end">
                <span className="cl-acts">
                  {e.status === "open" ? (
                    <Act perm="sop:propose" size="sm" variant="primary" onClick={() => exceptionToTask(e.id)}>Turn into task</Act>
                  ) : e.status === "task" ? (
                    <Btn size="sm" variant="primary" onClick={() => openChange(s, e.sopId)}>{pendingOf(s, e.sopId) ? "Review v" + pendingOf(s, e.sopId)!.v : "Open " + e.sopId}</Btn>
                  ) : null}
                  <More items={[
                    ...(e.status !== "open" ? [{ label: "Open in Work, Tasks", onSelect: goTasks }] : []),
                    { label: "Open " + e.sopId + " playbook", onSelect: () => setUi({ clinical: "playbooks", sopId: e.sopId }) },
                    ...(e.status === "open" ? [{ label: "Propose a change", onSelect: () => openChange(s, e.sopId) }] : []),
                  ]} />
                </span>
              </span>
            </div>
          ))}
        </div>
      </Card>

      {excTasks.length > 0 && (
        <>
          <SectionHead title="Tasks from exceptions" meta="Also in Work, Tasks" actions={<Btn size="sm" variant="ghost" onClick={goTasks}>Open Work</Btn>} />
          <Card pad={false}>
            <div className="ui-table" style={{ "--cols": "90px minmax(0,1.6fr) 140px 120px 100px" } as CSSProperties}>
              {excTasks.map((t, i) => (
                <div key={t.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
                  <span className="ui-td pr-num">{t.id}</span>
                  <span className="ui-td">{t.title}</span>
                  <span className="ui-td">{staffName(s, t.owner)}</span>
                  <span className="ui-td">Due {t.due}</span>
                  <span className="ui-td"><Chip tone={t.status === "done" ? "ok" : "neutral"}>{t.status === "done" ? "Done" : "Open"}</Chip></span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

    </div>
  );
}

/* ── improvement ─────────────────────────────────────────────────────────── */

function Improvement() {
  const s = useDental();
  const pending = s.sops.filter((x) => x.versions.some((v) => v.status === "pending"));
  const sop3 = s.sops.find((x) => x.id === "SOP-003");
  const published = s.events.filter((e) => e.kind === "sop" && / published$/.test(e.title));
  const rejected = sop3?.versions.find((v) => v.status === "rejected");
  const canRepropose = sop3 && !sop3.versions.some((v) => v.status === "pending") && rejected && approvedVersion(s, "SOP-003")?.v !== rejected.v;
  const feeding = s.exceptions.filter((e) => e.status !== "resolved").length;

  return (
    <div className="cl-stack">
      {feeding > 0 && (
        <Card>
          <div className="cl-inline">
            <span>{feeding} exception{feeding === 1 ? "" : "s"} still open or with a task. Changes here usually start from one.</span>
            <Btn size="sm" variant="ghost" onClick={() => setUi({ clinical: "exceptions" })}>Open exceptions</Btn>
          </div>
        </Card>
      )}
      <SectionHead title="Proposed changes" meta={pending.length ? pending.length + " waiting for the owner" : "Nothing waiting"} />
      {pending.map((sop) => {
        const cur = approvedVersion(s, sop.id)!;
        const pend = sop.versions.find((v) => v.status === "pending")!;
        const move = s.appointments.filter((a) => a.sopId === sop.id && a.sopVersion !== pend.v && upcomingUnstarted(s, a)).length;
        const keep = s.appointments.filter((a) => a.sopId === sop.id && a.sopVersion === cur.v && a.status !== "cancelled" && !upcomingUnstarted(s, a)).length;
        const ex = s.exceptions.find((e) => e.sopId === sop.id && pend.change.includes(e.id));
        return (
          <Card key={sop.id} className="cl-proposal" title={"Publish " + sop.id + " v" + pend.v + ", " + sop.name}
            meta={"Proposed by " + staffName(s, pend.proposedBy) + ", " + when(pend.proposedAt) + (ex ? ". Raised from " + ex.id : "")}>
            <p className="cl-change">{pend.change}</p>
            <div className="cl-two">
              <div>
                <h4 className="cl-h4">What changes, v{cur.v} to v{pend.v}</h4>
                <VersionDiff from={cur} to={pend} />
              </div>
              <div>
                <h4 className="cl-h4">If you approve</h4>
                <ul className="cl-effects">
                  <li><b className="pr-num">{move}</b> upcoming visit{move === 1 ? "" : "s"} not yet started move to v{pend.v}.</li>
                  <li>{keep ? <><b className="pr-num">{keep}</b> visit{keep === 1 ? "" : "s"} done or under way keep v{cur.v} in their history.</> : <>Visits already done keep v{cur.v} in their history.</>}</li>
                  <li>New bookings use v{pend.v}. v{cur.v} stays on file as superseded.</li>
                </ul>
              </div>
            </div>
            <p className="cl-note">Owner approval is an administrative sign-off on the practice workflow. It doesn't approve, change or assess any clinical protocol or treatment.</p>
            <div className="cl-row-actions">
              <Act perm="sop:publish" variant="primary" onClick={() => {
                SNAP[sop.id] = { before: versionUse(s, sop.id), from: cur.v, to: pend.v };
                publishVersion(sop.id);
              }}>Approve v{pend.v}</Act>
              <Act perm="sop:publish" variant="ghost" onClick={() => rejectVersion(sop.id)}>Send back</Act>
              <Btn variant="ghost" onClick={() => setUi({ clinical: "playbooks", sopId: sop.id })}>Open {sop.id}</Btn>
            </div>
          </Card>
        );
      })}
      {canRepropose && rejected && (
        <Card>
          <div className="cl-inline">
            <span>v{rejected.v} of SOP-003 was sent back. v{approvedVersion(s, "SOP-003")?.v} is still in use.</span>
            <Act perm="sop:propose" size="sm" onClick={() => proposeVersion("SOP-003", rejected.change, rejected.items)}>Propose it again</Act>
          </div>
        </Card>
      )}

      {published.length > 0 && (
        <>
          <SectionHead title="Published" meta="Before and after, by version" />
          {published.map((ev) => {
            const sop = s.sops.find((x) => x.id === ev.ref);
            if (!sop) return null;
            const now = versionUse(s, sop.id);
            const snap = SNAP[sop.id];
            const versions = [...new Set([...Object.keys(now), ...(snap ? Object.keys(snap.before) : [])])].sort();
            return (
              <Card key={ev.id} title={ev.title} meta={ev.actor + ", " + fmtDay(ev.date) + " " + hhmm(ev.at)}>
                <p className="cl-change">{ev.detail}</p>
                <div className="ui-table" style={{ "--cols": "100px repeat(2,minmax(0,1fr))" } as CSSProperties}>
                  <div className="ui-tr is-head"><span className="ui-td">Version</span><span className="ui-td">Before</span><span className="ui-td">After</span></div>
                  {versions.map((v) => {
                    const b = snap?.before[v];
                    const a = now[v];
                    return (
                      <div key={v} className="ui-tr">
                        <span className="ui-td"><span className="cl-ver"><b>v{v}</b></span></span>
                        <span className="ui-td">{snap ? (b ? b.done + " done or under way, " + b.upcoming + " upcoming" : "None") : <span className="pr-muted">Approved outside this page</span>}</span>
                        <span className="ui-td">{a ? a.done + " done or under way, " + a.upcoming + " upcoming" : "None"}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
}

/* ── page ────────────────────────────────────────────────────────────────── */

export default function Clinical() {
  const s = useDental();
  const tab: Tab = s.ui.clinical;
  const today = s.appointments.filter((a) => a.date === s.clock.date && a.status !== "cancelled");
  const adh = KPIS.find((k) => k.id === "sopAdherence")!.compute(s);
  const live = liveAdherence(s);
  const open = s.exceptions.filter((e) => e.status === "open").length;
  const pending = s.sops.filter((x) => x.versions.some((v) => v.status === "pending")).length;
  const acksWaiting = s.acks.filter((a) => a.status === "pending" && approvedVersion(s, a.sopId)?.v === a.v).length;
  const meta = today.length + " visits today. SOP adherence " + adh.display + " over 30 days" + (live.due ? " (" + live.done + " of " + live.due + " required steps today)" : "") + ". "
    + (open ? open + " open exception" + (open === 1 ? "" : "s") : "No open exceptions") + (pending ? ", " + pending + " change waiting for the owner." : ".");
  return (
    <Page>
      <PageHead title="Clinical operations" sub={meta}>
        <Seg label="Clinical operations view" value={tab} onPick={(id) => setUi({ clinical: id as Tab })}
          items={[
            { id: "today", label: "Today's list", count: String(today.length) },
            { id: "playbooks", label: "Procedure playbooks" },
            { id: "adoption", label: "Adoption", count: acksWaiting ? String(acksWaiting) : "" },
            { id: "exceptions", label: "Exceptions", count: open ? String(open) : "" },
            { id: "improvement", label: "Improvement", count: pending ? String(pending) : "" },
          ]} />
        <span className="cl-head-note"><Gl d={G.doc} size={13} /> Administrative checklists only. Clinical decisions stay with the clinician.</span>
      </PageHead>
      {tab === "today" && <TodayList />}
      {tab === "playbooks" && <Playbooks />}
      {tab === "adoption" && <Adoption />}
      {tab === "exceptions" && <Exceptions />}
      {tab === "improvement" && <Improvement />}
    </Page>
  );
}
