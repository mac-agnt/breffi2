/* Growth and retention: an overview, the enquiry funnel, recalls, review requests and campaigns.
   Drafted, approved, sent (simulated) and booked are kept distinct; held means a person has to
   decide something first. Nothing here sends a real message. Styles: practice-growth.css. */

import { useState, type CSSProperties, type ReactNode } from "react";
import { Btn, Card, Chip, PageHead, SectionHead, Seg, type Tone } from "../../components/ui";
import {
  useDental, setUi, openPage, openPatient, openKpi, approveRecalls, sendRecalls, draftRecall, editRecallDraft, markRecallBooked, reviewAction, staffName,
  campaignAudience, campaignAction, draftCampaign,
} from "../../logic/dental/store";
import { KPIS, judge } from "../../logic/dental/kpis";
import { addDays } from "../../logic/dental/format";
import type { Campaign, DentalState, Enquiry, Recall, ReviewRequest } from "../../logic/dental/types";
import { Page, Act, More, Fig, Proposal, Simulated, G, Gl, pname, tshort, fmtDay } from "./common";
import "../../styles/practice-growth.css";

type Tab = DentalState["ui"]["growth"];
const STAGES: { id: Enquiry["status"]; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "waitlist", label: "Waitlist" },
  { id: "booked", label: "Booked" },
  { id: "lost", label: "Lost" },
];
const plural = (n: number, w: string) => n + " " + w + (n === 1 ? "" : "s");
const enquiries = (n: number, pre = "") => n + " " + pre + (n === 1 ? "enquiry" : "enquiries");

/* ── funnel ──────────────────────────────────────────────────────────────── */

function Funnel() {
  const s = useDental();
  const conv = KPIS.find((k) => k.id === "conversion")!;
  const v = conv.compute(s);
  const verdict = judge(conv, v, s.kpiTargets.conversion);
  const items = s.enquiries;
  const itemBooked = items.filter((e) => e.status === "booked").length;
  const itemLost = items.filter((e) => e.status === "lost").length;
  const aggBooked = (v.num || 0) - itemBooked;
  const aggLost = (v.den || 0) - (v.num || 0) - itemLost;
  const count = (st: Enquiry["status"]) => items.filter((e) => e.status === st).length;
  const max = Math.max(1, ...STAGES.map((x) => count(x.id)));
  const sources = [...new Set(items.map((e) => e.source))];
  const lost = items.filter((e) => e.status === "lost");
  const first = items.reduce((m, e) => (e.date < m ? e.date : m), items[0]?.date || s.clock.date);

  return (
    <div className="gr-stack">
      <div className="ui-grid is-3">
        <Card style={{ "--i": 0 } as CSSProperties}>
          <Fig label="Enquiry to booking, last 30 days" value={v.display} note={v.note + " closed enquiries"} tone={verdict.tone === "neutral" ? undefined : verdict.tone} />
          <p className="gr-small">{verdict.text}. Same figure as the dashboard.</p>
          <div className="gr-card-foot"><Btn size="sm" variant="ghost" onClick={() => openKpi("conversion")}>How it's counted</Btn></div>
        </Card>
        <Card style={{ "--i": 1 } as CSSProperties}>
          <Fig label={"Itemised since " + fmtDay(first)} value={String(items.length)} note={itemBooked + " booked, " + itemLost + " lost, " + (items.length - itemBooked - itemLost) + " still open"} />
          <p className="gr-small">Every enquiry logged in Front desk, with its source.</p>
        </Card>
        <Card style={{ "--i": 2 } as CSSProperties}>
          <Fig label="Historical aggregate, 31 Oct to 18 Nov" value={String(aggBooked + aggLost)} note={aggBooked + " booked, " + aggLost + " lost"} />
          <p className="gr-small">Closed enquiries before the log started. Counted in the conversion rate, not itemised.</p>
        </Card>
      </div>

      <SectionHead title="Where the itemised enquiries are now" meta={enquiries(items.length)} />
      <Card>
        <div className="gr-stages">
          {STAGES.map((st, i) => {
            const n = count(st.id);
            return (
              <button key={st.id} type="button" className={"gr-stage is-" + st.id} style={{ "--i": i } as CSSProperties}
                onClick={() => openPage("FrontDesk", { frontdesk: "enquiries" })} title={"Open " + st.label.toLowerCase() + " enquiries in Front desk"}>
                <span className="gr-stage-label">{st.label}</span>
                <b className="pr-num">{n}</b>
                <i><em style={{ width: (n / max) * 100 + "%" }} /></i>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="gr-two">
        <Card pad={false} title="By source" meta="Itemised enquiries">
          <div className="ui-table" style={{ "--cols": "minmax(0,1.4fr) repeat(4,64px)" } as CSSProperties}>
            <div className="ui-tr is-head">
              <span className="ui-td">Source</span><span className="ui-td is-num">Total</span><span className="ui-td is-num">Booked</span>
              <span className="ui-td is-num">Lost</span><span className="ui-td is-num">Open</span>
            </div>
            {sources.map((src, i) => {
              const rows = items.filter((e) => e.source === src);
              const b = rows.filter((e) => e.status === "booked").length;
              const l = rows.filter((e) => e.status === "lost").length;
              return (
                <div key={src} className="ui-tr" style={{ "--i": i } as CSSProperties}>
                  <span className="ui-td">{src}</span>
                  <span className="ui-td is-num">{rows.length}</span>
                  <span className="ui-td is-num">{b}</span>
                  <span className="ui-td is-num">{l}</span>
                  <span className="ui-td is-num">{rows.length - b - l}</span>
                </div>
              );
            })}
          </div>
        </Card>
        <Card pad={false} title="Why enquiries were lost" meta={enquiries(lost.length, "lost ") + ", itemised"}>
          {lost.length ? (
            <div className="gr-lost">
              {lost.map((e) => (
                <div key={e.id} className="gr-lost-row">
                  <span className="ui-who"><span><b>{e.name}</b><small>{e.id}, {tshort(s, e.typeId)}, {e.source}</small></span></span>
                  <span className="gr-lost-why">{e.lostReason || "No reason recorded"}</span>
                </div>
              ))}
            </div>
          ) : <p className="gr-pad pr-muted">Nothing lost since the log started.</p>}
        </Card>
      </div>
    </div>
  );
}

/* ── recalls ─────────────────────────────────────────────────────────────── */

const RECALL_GROUPS: { id: Recall["status"]; title: string; meta: string; tone: Tone }[] = [
  { id: "drafted", title: "Drafted, waiting for approval", meta: "Nothing goes out until someone approves it", tone: "warn" },
  { id: "approved", title: "Approved, not sent", meta: "Send when ready. Sending is simulated", tone: "accent" },
  { id: "sent", title: "Sent (simulated)", meta: "Marked sent in the demo; no message left it", tone: "info" },
  { id: "due", title: "Due, not drafted yet", meta: "Draft one to put it in the approval queue", tone: "neutral" },
  { id: "held", title: "Held", meta: "A person has to decide something before any message", tone: "bad" },
  { id: "booked", title: "Booked", meta: "Back in the diary", tone: "ok" },
];

function RecallRow({ r, i }: { r: Recall; i: number }) {
  const s = useDental();
  const [edit, setEdit] = useState(false);
  const p = s.patients.find((x) => x.id === r.patientId);
  const overdue = r.due < addDays(s.clock.date, -14) && r.status !== "booked" && r.status !== "sent";
  const more = [
    { label: "Open patient", onSelect: () => openPatient(r.patientId) },
    ...(r.status === "drafted" ? [{ label: edit ? "Close the draft" : "Edit the draft", onSelect: () => setEdit((e) => !e) }] : []),
    ...(r.status !== "booked" && r.status !== "held" ? [{ label: "Mark booked", onSelect: () => markRecallBooked(r.id) }] : []),
  ];
  let primary: ReactNode = null;
  if (r.status === "drafted") primary = <Act perm="recall:approve" size="sm" variant="primary" onClick={() => approveRecalls([r.id])}>Approve</Act>;
  else if (r.status === "approved") primary = <Act perm="recall:approve" size="sm" onClick={() => sendRecalls([r.id])}>Send (simulated)</Act>;
  else if (r.status === "sent") primary = <Btn size="sm" onClick={() => markRecallBooked(r.id)}>Mark booked</Btn>;
  else if (r.status === "due") primary = <Act perm="recall:approve" size="sm" onClick={() => draftRecall(r.id)}>Draft reminder</Act>;
  else if (r.status === "held") primary = <Btn size="sm" onClick={() => openPatient(r.patientId)}>Open patient</Btn>;
  return (
    <div className="gr-recall" style={{ "--i": i } as CSSProperties}>
      <div className="ui-tr gr-recall-row">
        <span className="ui-td"><span className="ui-who"><span><b>{p?.name || r.patientId}</b><small>{r.id}, set by {staffName(s, r.setBy)}</small></span></span></span>
        <span className="ui-td">
          <span className={"pr-num" + (overdue ? " gr-late" : "")}>{fmtDay(r.due)}</span>
          <small className="gr-sub">{r.interval}{overdue ? ", over 14 days past due" : ""}</small>
        </span>
        <span className="ui-td">{r.channel === "sms" ? "Text" : r.channel === "post" ? "Letter" : r.channel === "phone" ? "Phone call" : "Email"}</span>
        <span className="ui-td gr-wrap">
          {r.status === "held" ? <span className="gr-hold">{r.holdReason}</span>
            : r.draft ? <span className="gr-draft-line">{r.draft}</span> : <span className="pr-muted">No draft yet</span>}
        </span>
        <span className="ui-td is-end gr-actions">{primary}<More items={more} /></span>
      </div>
      {edit && r.status === "drafted" && (
        <div className="gr-edit">
          <textarea className="pr-draft" rows={3} value={r.draft || ""} onChange={(e) => editRecallDraft(r.id, e.target.value)} aria-label={"Draft for " + (p?.name || "")} />
          <div className="gr-edit-foot"><span className="pr-muted">Saved as you type.</span><Btn size="sm" variant="ghost" onClick={() => setEdit(false)}>Done</Btn></div>
        </div>
      )}
    </div>
  );
}

function Recalls() {
  const s = useDental();
  const proposal = s.actions.find((x) => x.kind === "approve-recalls" && x.status === "proposed");
  const n = (st: Recall["status"]) => s.recalls.filter((r) => r.status === st).length;
  const due = s.recalls.length;
  return (
    <div className="gr-stack">
      {proposal && <Proposal action={proposal} />}
      <Card>
        <div className="gr-figs">
          <Fig label="Due a recall" value={String(due)} note="Dates set by the clinician" />
          <Fig label="Drafted" value={String(n("drafted"))} tone={n("drafted") ? "warn" : undefined} />
          <Fig label="Approved" value={String(n("approved"))} />
          <Fig label="Sent (simulated)" value={String(n("sent"))} />
          <Fig label="Booked" value={String(n("booked"))} tone={n("booked") ? "ok" : undefined} />
          <Fig label="Held" value={String(n("held"))} note="Need a decision" tone={n("held") ? "bad" : undefined} />
        </div>
        <div className="gr-bar">
          <Act perm="recall:approve" variant="primary" disabled={!n("drafted")} onClick={() => approveRecalls()}>Approve all drafted ({n("drafted")})</Act>
          <Act perm="recall:approve" disabled={!n("approved")} onClick={() => sendRecalls()}>Send approved, simulated ({n("approved")})</Act>
          <span className="pr-muted gr-bar-note">Care preferences decide recalls. Marketing preferences are never used for them.</span>
        </div>
        <Simulated>Sending is simulated. No text, email or letter leaves this demo.</Simulated>
      </Card>

      {RECALL_GROUPS.map((g) => {
        const rows = s.recalls.filter((r) => r.status === g.id).sort((a, b) => a.due.localeCompare(b.due));
        if (!rows.length) return null;
        return (
          <section key={g.id}>
            <SectionHead title={<span className="gr-group-title"><Chip tone={g.tone}>{rows.length}</Chip> {g.title}</span>} meta={g.meta} />
            <Card pad={false}>
              <div className="ui-table" style={{ "--cols": "minmax(0,1.2fr) 130px 92px minmax(0,2fr) 210px" } as CSSProperties}>
                {rows.map((r, i) => <RecallRow key={r.id} r={r} i={i} />)}
              </div>
            </Card>
          </section>
        );
      })}
    </div>
  );
}

/* ── reviews ─────────────────────────────────────────────────────────────── */

const REVIEW_TONE: Record<ReviewRequest["status"], Tone> = { held: "bad", drafted: "warn", approved: "accent", sent: "info" };
const REVIEW_LABEL: Record<ReviewRequest["status"], string> = { held: "Held", drafted: "Drafted", approved: "Approved", sent: "Sent (simulated)" };

function Reviews() {
  const s = useDental();
  const order: ReviewRequest["status"][] = ["drafted", "approved", "held", "sent"];
  const rows = s.reviews.slice().sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <div className="gr-stack">
      <Card>
        <div className="gr-figs">
          {order.map((st) => <Fig key={st} label={REVIEW_LABEL[st]} value={String(s.reviews.filter((r) => r.status === st).length)} />)}
        </div>
        <p className="gr-small">A review request counts as marketing, so it only goes to patients who said yes to marketing. Held requests wait until someone asks them.</p>
      </Card>
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": "minmax(0,1.1fr) 120px minmax(0,2fr) 200px" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Patient</span><span className="ui-td">Status</span><span className="ui-td">Message or reason</span><span className="ui-td is-end">Action</span>
          </div>
          {rows.map((r, i) => (
            <div key={r.id} className="ui-tr gr-tall" style={{ "--i": i } as CSSProperties}>
              <span className="ui-td"><span className="ui-who"><span><b>{pname(s, r.patientId)}</b><small>{r.id}{r.apptId ? ", after " + r.apptId : ""}</small></span></span></span>
              <span className="ui-td"><Chip tone={REVIEW_TONE[r.status]}>{REVIEW_LABEL[r.status]}</Chip></span>
              <span className="ui-td gr-wrap">{r.status === "held" ? <span className="gr-hold">{r.holdReason}</span> : <span className="gr-draft-line">{r.draft}</span>}</span>
              <span className="ui-td is-end gr-actions">
                {r.status === "drafted" && <Act perm="review:approve" size="sm" variant="primary" onClick={() => reviewAction(r.id, "approve")}>Approve</Act>}
                {r.status === "approved" && <Act perm="review:approve" size="sm" onClick={() => reviewAction(r.id, "send")}>Send (simulated)</Act>}
                {r.status === "held" && <Btn size="sm" onClick={() => openPatient(r.patientId)}>Ask the patient</Btn>}
                {r.status === "sent" && <span className="pr-muted">Done</span>}
                <More items={[{ label: "Open patient", onSelect: () => openPatient(r.patientId) }]} />
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Simulated />
    </div>
  );
}

/* ── overview ────────────────────────────────────────────────────────────── */

function Tile({ label, value, note, tone, onClick, i }: { label: string; value: ReactNode; note: string; tone?: Tone; onClick: () => void; i: number }) {
  return (
    <button type="button" className={"gr-tile" + (tone ? " is-" + tone : "")} style={{ "--i": i } as CSSProperties} onClick={onClick}>
      <span className="gr-tile-label">{label}</span>
      <b className="gr-tile-value pr-num">{value}</b>
      <span className="gr-tile-note">{note}<Gl d={G.arrow} size={13} /></span>
    </button>
  );
}

const RECALL_ORDER: Recall["status"][] = ["due", "drafted", "approved", "sent", "booked", "held"];
const RECALL_SHORT: Record<Recall["status"], string> = { due: "Due", drafted: "Drafted", approved: "Approved", sent: "Sent (simulated)", booked: "Booked", held: "Held" };

function Overview() {
  const s = useDental();
  const conv = KPIS.find((k) => k.id === "conversion")!;
  const v = conv.compute(s);
  const verdict = judge(conv, v, s.kpiTargets.conversion);
  const go = (growth: Tab) => setUi({ growth });
  const openEnq = s.enquiries.filter((e) => e.status === "new" || e.status === "contacted" || e.status === "waitlist").length;
  const rc = (st: Recall["status"]) => s.recalls.filter((r) => r.status === st).length;
  const revWaiting = s.reviews.filter((r) => r.status === "drafted" || r.status === "approved").length;
  const cmpWaiting = s.campaigns.filter((c) => c.status !== "sent").length;
  const proposals = s.actions.filter((x) => x.agent === "recall" && x.status === "proposed");
  const sources = [...new Set(s.enquiries.map((e) => e.source))]
    .map((src) => { const rows = s.enquiries.filter((e) => e.source === src); return { src, total: rows.length, booked: rows.filter((e) => e.status === "booked").length }; })
    .sort((a, b) => b.total - a.total);
  const maxSrc = Math.max(1, ...sources.map((x) => x.total));
  const maxRc = Math.max(1, ...RECALL_ORDER.map(rc));

  return (
    <div className="gr-stack">
      <div className="gr-tiles">
        <Tile i={0} label="Enquiry to booking, 30 days" value={v.display} note={verdict.text} tone={verdict.tone === "neutral" ? undefined : verdict.tone} onClick={() => go("funnel")} />
        <Tile i={1} label="Open enquiries" value={openEnq} note="New, contacted or waitlisted" onClick={() => openPage("FrontDesk", { frontdesk: "enquiries" })} />
        <Tile i={2} label="Recalls to approve" value={rc("drafted")} note={rc("due") + " due, " + rc("held") + " held"} tone={rc("drafted") ? "warn" : undefined} onClick={() => go("recalls")} />
        <Tile i={3} label="Review requests" value={revWaiting} note="Drafted or approved" onClick={() => go("reviews")} />
        <Tile i={4} label="Campaigns" value={cmpWaiting} note={cmpWaiting ? "Waiting to approve or send" : "Nothing waiting"} onClick={() => go("campaigns")} />
      </div>

      {proposals.length > 0 && proposals.map((x) => <Proposal key={x.id} action={x} />)}

      <div className="gr-two">
        <Card title="Recall to booking" meta={s.recalls.length + " recalls set by the clinicians"}
          actions={<Btn size="sm" variant="ghost" onClick={() => go("recalls")}>Open recalls</Btn>}>
          <div className="gr-bars">
            {RECALL_ORDER.map((st, i) => {
              const n = rc(st);
              return (
                <button key={st} type="button" className={"gr-barrow is-" + st} style={{ "--i": i } as CSSProperties} onClick={() => go("recalls")}>
                  <span>{RECALL_SHORT[st]}</span>
                  <i><em style={{ width: (n / maxRc) * 100 + "%" }} /></i>
                  <b className="pr-num">{n}</b>
                </button>
              );
            })}
          </div>
          <p className="gr-small">Care preferences decide recalls. Held means a person has to decide something before any message.</p>
        </Card>
        <Card title="Where enquiries come from" meta={"Booked of logged, " + s.enquiries.length + " itemised"}
          actions={<Btn size="sm" variant="ghost" onClick={() => go("funnel")}>Open funnel</Btn>}>
          <div className="gr-bars">
            {sources.map((x, i) => (
              <button key={x.src} type="button" className="gr-barrow is-source" style={{ "--i": i } as CSSProperties} onClick={() => go("funnel")}>
                <span>{x.src}</span>
                <i><em style={{ width: (x.total / maxSrc) * 100 + "%" }} /><em className="is-booked" style={{ width: (x.booked / maxSrc) * 100 + "%" }} /></i>
                <b className="pr-num">{x.booked}/{x.total}</b>
              </button>
            ))}
          </div>
          <p className="gr-small">No advertising spend is recorded, so there's no cost per enquiry.</p>
        </Card>
      </div>
    </div>
  );
}

/* ── campaigns ───────────────────────────────────────────────────────────── */

const CMP_STATUS: Record<Campaign["status"], [string, Tone]> = { draft: ["Draft, needs approval", "warn"], approved: ["Approved, not sent", "accent"], sent: ["Sent (simulated)", "info"] };
const CMP_CHANNELS = ["SMS", "Email", "Google Business Profile", "Referral card", "Letter"];
const proposer = (s: DentalState, by: string) => staffName(s, by) + (by.startsWith("agent:") ? " agent" : "");

function Campaigns() {
  const s = useDental();
  const now = campaignAudience(s);
  const blank = { name: "", goal: "", channel: CMP_CHANNELS[0] };
  const [f, setF] = useState(blank);
  const [tried, setTried] = useState(false);
  const order: Campaign["status"][] = ["draft", "approved", "sent"];
  const rows = s.campaigns.slice().sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const save = () => {
    setTried(true);
    if (!f.name.trim()) return;
    if (draftCampaign(f)) { setF(blank); setTried(false); }
  };

  return (
    <div className="gr-stack">
      <Card>
        <div className="gr-aud">
          <Fig label="Would go to now" value={String(now.audience)} note="said yes to marketing" />
          <Fig label="Left out by preference" value={String(now.excluded)} note="said no, or not asked yet" />
          <p className="gr-small gr-aud-note">A campaign goes only to patients who said yes to marketing. The count is taken when it's sent. Recalls and care messages never use this list, and no campaign targets anyone on health details.</p>
        </div>
      </Card>

      <div className="gr-cmp">
        <Card pad={false} title="Campaigns" meta={rows.length + " in all, " + rows.filter((c) => c.status !== "sent").length + " waiting"}>
          <div className="gr-cmp-list">
            {rows.length === 0 && <p className="gr-pad pr-muted">No campaigns yet. Draft one to put it up for approval.</p>}
            {rows.map((c, i) => {
              const [label, tone] = CMP_STATUS[c.status];
              return (
                <div key={c.id} className="gr-cmp-row" style={{ "--i": i } as CSSProperties}>
                  <span className="gr-cmp-main">
                    <b>{c.name}</b>
                    <small>{c.goal}</small>
                    <small className="gr-cmp-meta">
                      {c.id}, {c.channel}. Proposed by {proposer(s, c.by)}{c.decidedBy ? ", approved by " + staffName(s, c.decidedBy) : ""}.
                      {c.status === "sent" ? " Sent " + (c.sentAt || "") + " to " + c.audience + ", " + c.excluded + " left out by preference." : ""}
                    </small>
                  </span>
                  <Chip tone={tone}>{label}</Chip>
                  <span className="gr-actions">
                    {c.status === "draft" && <Act perm="review:approve" size="sm" variant="primary" onClick={() => campaignAction(c.id, "approve")}>Approve</Act>}
                    {c.status === "approved" && <Act perm="review:approve" size="sm" variant="primary" onClick={() => campaignAction(c.id, "send")}>Send (simulated)</Act>}
                    {c.status === "sent" && <span className="pr-muted">Done</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Draft a campaign" meta="It waits for approval before it goes">
          <div className="gr-form">
            <label className="pr-field">
              <span>Name</span>
              <input value={f.name} onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} placeholder="Spring hygiene reminder" />
              {tried && !f.name.trim() && <small className="is-bad">Give the campaign a name.</small>}
            </label>
            <label className="pr-field">
              <span>Who it's for</span>
              <input value={f.goal} onChange={(e) => setF((x) => ({ ...x, goal: e.target.value }))} placeholder="Patients who said yes to marketing" />
            </label>
            <label className="pr-field">
              <span>Channel</span>
              <select value={f.channel} onChange={(e) => setF((x) => ({ ...x, channel: e.target.value }))}>
                {CMP_CHANNELS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <div className="gr-form-foot">
              <Act perm="review:approve" variant="primary" onClick={save}>Save draft</Act>
            </div>
            <Simulated>Campaigns are simulated. Nothing is sent and no ad spend is recorded.</Simulated>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ── page ────────────────────────────────────────────────────────────────── */

export default function Growth() {
  const s = useDental();
  const tab: Tab = s.ui.growth;
  const open = s.enquiries.filter((e) => e.status === "new" || e.status === "contacted" || e.status === "waitlist").length;
  const drafted = s.recalls.filter((r) => r.status === "drafted").length;
  const held = s.recalls.filter((r) => r.status === "held").length;
  const reviewsWaiting = s.reviews.filter((r) => r.status === "drafted" || r.status === "approved").length;
  const campaignsWaiting = s.campaigns.filter((c) => c.status !== "sent").length;
  const sub = s.enquiries.length + " enquiries logged, " + open + " still open. " + s.recalls.length + " recalls due: " + drafted + " drafted, " + held + " held. "
    + (reviewsWaiting ? plural(reviewsWaiting, "review request") + " waiting." : "No review requests waiting.")
    + (campaignsWaiting ? " " + plural(campaignsWaiting, "campaign") + " waiting." : "");
  return (
    <Page>
      <PageHead title="Growth and retention" sub={sub}>
        <Seg label="Growth view" value={tab} onPick={(id) => setUi({ growth: id as Tab })}
          items={[
            { id: "overview", label: "Overview" },
            { id: "funnel", label: "Funnel" },
            { id: "recalls", label: "Recalls", count: drafted ? String(drafted) : "" },
            { id: "reviews", label: "Review requests", count: reviewsWaiting ? String(reviewsWaiting) : "" },
            { id: "campaigns", label: "Campaigns", count: campaignsWaiting ? String(campaignsWaiting) : "" },
          ]} />
      </PageHead>
      {tab === "overview" && <Overview />}
      {tab === "funnel" && <Funnel />}
      {tab === "recalls" && <Recalls />}
      {tab === "reviews" && <Reviews />}
      {tab === "campaigns" && <Campaigns />}
    </Page>
  );
}
