/* Front desk: the desk at a glance, enquiries in, today's patients through check-in and checkout,
   and the calls and messages log. Every action goes through the dental store, so the diary, the
   visit, Finance and Home move with it. */

import { useState, type CSSProperties, type ReactNode } from "react";
import { Btn, Card, Check, Chip, Drawer, PageHead, Seg, type Tone } from "../../components/ui";
import {
  useDental, setUi, logEnquiry, setEnquiryStatus, addToWaitlist, openBooking, openPatient, openVisit, openPage, checkIn, checkout, payDeposit,
  logCall, templateBlock, sendTemplate, closeCallback, staffName, typeOf, patientOf,
} from "../../logic/dental/store";
import { can } from "../../logic/dental/roles";
import type { Appointment, CommPrefs, Communication, DentalState, Enquiry, Patient } from "../../logic/dental/types";
import { Act, ApptChip, Fig, G, Gl, More, Page, Proposal, Simulated, eur, fmtDay, hhmm, pname, slotLabel, surgery, tshort } from "./common";
import "../../styles/practice-frontdesk.css";

type Tab = DentalState["ui"]["frontdesk"];

const ENQ_TONE: Record<Enquiry["status"], [string, Tone]> = {
  new: ["New", "warn"],
  contacted: ["Contacted", "neutral"],
  waitlist: ["On the waitlist", "accent"],
  booked: ["Booked", "ok"],
  lost: ["Lost", "bad"],
};
const CHANNEL: Record<string, string> = { phone: "Phone", web: "Web form", "walk-in": "Walk-in", email: "Email", whatsapp: "WhatsApp", "online booking": "Online booking", recall: "Recall" };
const LOST_REASONS = ["Price", "No suitable time", "Went elsewhere", "Treatment we don't offer", "No reply after two tries"];

const isOpen = (e: Enquiry) => e.status === "new" || e.status === "contacted" || e.status === "waitlist";
const depositsWaiting = (s: DentalState) => s.appointments.filter((a) => a.status === "reserved").sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
const openCallbacks = (s: DentalState) => s.comms.filter((c) => c.status === "callback");

export default function FrontDesk() {
  const s = useDental();
  const tab: Tab = s.ui.frontdesk;
  const today = s.appointments.filter((a) => a.date === s.clock.date);
  const newCount = s.enquiries.filter((e) => e.status === "new").length;
  const toArrive = today.filter((a) => a.status === "confirmed" || a.status === "reserved").length;
  const depositsDue = s.deposits.filter((d) => d.status === "requested" && s.appointments.find((a) => a.id === d.apptId)?.status === "reserved").length;
  const callbacks = openCallbacks(s).length;
  const enquiryOk = can(s, "enquiry").ok;

  return (
    <Page wide>
      <PageHead
        title="Front desk"
        sub={newCount + " new " + (newCount === 1 ? "enquiry" : "enquiries") + ", " + toArrive + " still to arrive today, " + depositsDue + " deposit" + (depositsDue === 1 ? "" : "s") + " waiting, "
          + callbacks + " callback" + (callbacks === 1 ? "" : "s") + " to make"}
        actions={enquiryOk ? (
          <Btn variant="solid" icon={<Gl d={G.plus} size={14} w={2.2} />} onClick={() => setUi({ logEnquiry: true })}>Log enquiry</Btn>
        ) : undefined}>
        <Seg label="Front desk view" value={tab} onPick={(id) => setUi({ frontdesk: id as Tab })}
          items={[
            { id: "overview", label: "Overview" },
            { id: "enquiries", label: "Enquiries", count: newCount || undefined },
            { id: "today", label: "Check-in and out", count: toArrive || undefined },
            { id: "comms", label: "Calls and messages", count: callbacks || undefined },
          ]} />
      </PageHead>
      {tab === "overview" && <Overview s={s} />}
      {tab === "enquiries" && <Enquiries s={s} />}
      {tab === "today" && <Today s={s} />}
      {tab === "comms" && <Comms s={s} />}
      <LogEnquiry open={s.ui.logEnquiry} />
    </Page>
  );
}

/* ── overview ─────────────────────────────────────────────────────────────── */

function Tile({ label, value, note, tone, onClick, i }: { label: string; value: ReactNode; note: string; tone?: Tone; onClick: () => void; i: number }) {
  return (
    <button type="button" className={"fd-tile" + (tone ? " is-" + tone : "")} style={{ "--i": i } as CSSProperties} onClick={onClick}>
      <span className="fd-tile-label">{label}</span>
      <b className="fd-tile-value pr-num">{value}</b>
      <span className="fd-tile-note">{note}<Gl d={G.arrow} size={13} /></span>
    </button>
  );
}

type Waiting = { key: string; who: string; what: string; tone: Tone; chip: string; action: ReactNode };

function Overview({ s }: { s: DentalState }) {
  const today = s.appointments.filter((a) => a.date === s.clock.date);
  const newEnq = s.enquiries.filter((e) => e.status === "new");
  const toArrive = today.filter((a) => a.status === "confirmed" || a.status === "reserved");
  const ready = today.filter((a) => a.status === "completed");
  const deposits = depositsWaiting(s);
  const callbacks = openCallbacks(s);
  const next = today.filter((a) => (a.status === "confirmed" || a.status === "reserved" || a.status === "arrived") && a.end > s.clock.at)
    .sort((a, b) => a.start - b.start).slice(0, 5);
  const proposals = s.actions.filter((x) => x.agent === "booking" && x.status === "proposed");
  const goTab = (frontdesk: Tab, extra: Partial<DentalState["ui"]> = {}) => setUi({ frontdesk, ...extra });

  const calledFor = new Set(callbacks.map((c) => c.ref).filter(Boolean));
  const waiting: Waiting[] = [
    ...callbacks.map((c): Waiting => {
      const enq = c.ref ? s.enquiries.find((e) => e.id === c.ref) : undefined;
      return { key: c.id, who: c.name, what: c.text, tone: enq?.clinicalFlag ? "bad" : "warn", chip: enq?.clinicalFlag ? "Clinician to call" : "Callback",
        action: <Act perm={enq?.clinicalFlag ? "see:clinical" : "enquiry"} size="sm" variant="primary" onClick={() => closeCallback(c.id)}>Called back</Act> };
    }),
    ...newEnq.filter((e) => !calledFor.has(e.id)).map((e): Waiting => ({ key: e.id, who: e.name, what: e.request + ", " + e.source, tone: "warn", chip: "New enquiry",
      action: <Btn size="sm" variant="primary" onClick={() => goTab("enquiries", { enquiryId: e.id })}>Open</Btn> })),
    ...deposits.map((a): Waiting => ({ key: a.id, who: pname(s, a.patientId), what: tshort(s, a.typeId) + ", " + slotLabel(a), tone: "accent", chip: "Deposit due",
      action: <Act perm="payment" size="sm" variant="primary" onClick={() => payDeposit(a.id)}>Take deposit</Act> })),
  ];

  return (
    <div className="fd-stack">
      <div className="fd-tiles">
        <Tile i={0} label="New enquiries" value={newEnq.length} note="Answer them" tone={newEnq.length ? "warn" : undefined} onClick={() => goTab("enquiries")} />
        <Tile i={1} label="Still to arrive" value={toArrive.length} note={next[0] ? "Next at " + hhmm(next[0].start) : "None left today"} onClick={() => goTab("today")} />
        <Tile i={2} label="Ready to check out" value={ready.length} note="Signed off by the clinician" tone={ready.length ? "warn" : undefined} onClick={() => goTab("today")} />
        <Tile i={3} label="Deposits waiting" value={deposits.length} note={deposits.length ? eur(deposits.reduce((t, a) => t + (s.deposits.find((d) => d.id === a.depositId)?.amount || 0), 0)) + " to come in" : "All paid"}
          tone={deposits.length ? "accent" : undefined} onClick={() => goTab("today")} />
        <Tile i={4} label="Callbacks to make" value={callbacks.length} note="Calls and messages" tone={callbacks.length ? "bad" : undefined} onClick={() => goTab("comms")} />
      </div>

      {proposals.length > 0 && (
        <div className="fd-props">
          {proposals.map((x) => <Proposal key={x.id} action={x} />)}
        </div>
      )}

      <div className="fd-over">
        <Card pad={false} title="Next in" meta={fmtDay(s.clock.date) + ", now " + hhmm(s.clock.at)}
          actions={<Btn size="sm" variant="ghost" onClick={() => goTab("today")}>Whole day</Btn>}>
          {next.length === 0 && <p className="fd-empty">No one else is due in today.</p>}
          <div className="fd-day">
            {next.map((a, i) => (
              <div key={a.id} className="fd-appt-row is-compact" style={{ ["--i" as string]: i }}>
                <span className="fd-time pr-num">{hhmm(a.start)}<small>{hhmm(a.end)}</small></span>
                <span className="fd-bar" style={{ background: typeOf(s, a.typeId)?.color }} />
                <button type="button" className="fd-who" onClick={() => openVisit(a.id)}>
                  <b>{pname(s, a.patientId)}</b>
                  <small>{tshort(s, a.typeId)}, {staffName(s, a.staffId)}, {surgery(a.surgeryId)}</small>
                </button>
                <span className="fd-next">{nextStep(s, a)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card pad={false} title="Waiting on the desk" meta={waiting.length ? waiting.length + " to deal with" : "Nothing waiting"}>
          {waiting.length === 0 && <p className="fd-empty">The desk is clear.</p>}
          <div className="fd-waiting">
            {waiting.map((w, i) => (
              <div key={w.key} className="fd-wait-row" style={{ ["--i" as string]: i }}>
                <span className="fd-wait-who">
                  <b>{w.who}</b>
                  <small>{w.what}</small>
                </span>
                <Chip tone={w.tone}>{w.chip}</Chip>
                <span className="fd-next">{w.action}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ── calls and messages ───────────────────────────────────────────────────── */

const COMM_STATUS: Record<Communication["status"], [string, Tone]> = {
  logged: ["Logged", "neutral"],
  sent: ["Sent (simulated)", "info"],
  callback: ["Callback due", "warn"],
  done: ["Called back", "ok"],
};
const commHow = (c: Communication) =>
  c.channel === "phone" ? (c.direction === "in" ? "Call in" : "Call out") : c.channel === "sms" ? "Text" : c.channel === "email" ? "Email" : "Letter";
const commWhen = (s: DentalState, c: Communication) => (c.date === s.clock.date ? "Today " : fmtDay(c.date) + " ") + hhmm(c.at);

function noTextReason(p: Patient): string {
  if (p.prefs.channel === "phone") return "Phone calls only";
  if (p.prefs.channel === "post") return "Letters only";
  if (p.prefs.care === false) return "Said no to care messages";
  if (p.prefs.care !== true) return "Care preference not asked yet";
  return "";
}

function refItems(s: DentalState, c: Communication) {
  const items: { label: string; onSelect: () => void }[] = [];
  if (c.patientId) items.push({ label: "Open patient", onSelect: () => openPatient(c.patientId!) });
  const ref = c.ref || "";
  if (ref.startsWith("ENQ-")) items.push({ label: "Open " + ref, onSelect: () => setUi({ frontdesk: "enquiries", enquiryId: ref }) });
  if (ref.startsWith("APT-") && s.appointments.some((a) => a.id === ref)) items.push({ label: "Open visit " + ref, onSelect: () => openVisit(ref) });
  if (ref.startsWith("WL-")) items.push({ label: "Open the waitlist", onSelect: () => openPage("Diary", { diary: "waitlist" }) });
  return items;
}

function Comms({ s }: { s: DentalState }) {
  const [filter, setFilter] = useState<"all" | "calls" | "messages">("all");
  const callbacks = openCallbacks(s);
  const log = s.comms
    .filter((c) => (filter === "all" ? true : filter === "calls" ? c.channel === "phone" : c.channel !== "phone"))
    .slice()
    .sort((a, b) => (b.date + String(b.at).padStart(4, "0")).localeCompare(a.date + String(a.at).padStart(4, "0")));
  const noText = s.patients.filter((p) => noTextReason(p)).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="fd-comms">
      <div className="fd-stack">
        <Card pad={false} title="Callbacks to make" meta={callbacks.length ? "Ring back, then mark it done" : "No callbacks waiting"}>
          {callbacks.length === 0 && <p className="fd-empty">Everyone who asked for a call has had one.</p>}
          <div className="fd-waiting">
            {callbacks.map((c, i) => {
              const enq = c.ref ? s.enquiries.find((e) => e.id === c.ref) : undefined;
              return (
                <div key={c.id} className="fd-wait-row" style={{ ["--i" as string]: i }}>
                  <span className="fd-wait-who">
                    <b>{c.name}</b>
                    <small>{c.text} Logged {commWhen(s, c)} by {c.by}.</small>
                  </span>
                  {enq?.clinicalFlag ? <Chip tone="bad">Clinician to call</Chip> : <Chip tone="warn">Callback</Chip>}
                  <span className="fd-next">
                    <Act perm={enq?.clinicalFlag ? "see:clinical" : "enquiry"} size="sm" variant="primary" onClick={() => closeCallback(c.id)}
                      title={enq?.clinicalFlag ? "A clinician makes this call. Pulse does not triage symptoms." : undefined}>Called back</Act>
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card pad={false} title="Contact log" meta={s.comms.length + " calls and messages, newest first"}
          actions={<Seg size="sm" label="Filter the log" value={filter} onPick={(id) => setFilter(id as typeof filter)}
            items={[{ id: "all", label: "All" }, { id: "calls", label: "Calls" }, { id: "messages", label: "Messages" }]} />}>
          <div className="ui-table fd-log">
            {log.length === 0 && <p className="fd-empty">Nothing logged yet.</p>}
            {log.map((c, i) => {
              const [label, tone] = COMM_STATUS[c.status];
              const items = refItems(s, c);
              return (
                <div key={c.id} className="ui-tr fd-log-row" style={{ ["--i" as string]: i }}>
                  <div className="ui-td fd-log-when">
                    <span className="pr-num">{commWhen(s, c)}</span>
                    <small>{commHow(c)}</small>
                  </div>
                  <div className="ui-td fd-log-what">
                    <b>{c.name}<span>{c.template}</span></b>
                    <small>{c.text}</small>
                    <small className="fd-log-by">{c.by}{c.ref ? ", " + c.ref : ""}</small>
                  </div>
                  <div className="ui-td fd-log-status"><Chip tone={tone}>{label}</Chip></div>
                  <div className="ui-td is-end">{items.length > 0 ? <More items={items} label={"More for " + c.id} /> : <span />}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="fd-stack">
        <LogCallForm s={s} />
        <SendMessageForm s={s} />
        <Card pad={false} title="No texts" meta={noText.length + " patients to ring or write to instead"}>
          <div className="fd-notext">
            {noText.map((p) => (
              <div key={p.id} className="fd-notext-row">
                <span className="fd-wait-who"><b>{p.name}</b><small>{noTextReason(p)}</small></span>
                <Btn size="sm" variant="ghost" onClick={() => openPatient(p.id)}>Open</Btn>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

const byName = (s: DentalState) => s.patients.slice().sort((a, b) => a.name.localeCompare(b.name));

function LogCallForm({ s }: { s: DentalState }) {
  const blank = { patientId: "", name: "", direction: "in" as "in" | "out", text: "", callback: false };
  const [f, setF] = useState(blank);
  const [tried, setTried] = useState(false);
  const p = f.patientId ? patientOf(s, f.patientId) : undefined;
  const who = p ? p.name : f.name.trim();
  const save = () => {
    setTried(true);
    if (!who || !f.text.trim()) return;
    const id = logCall({ patientId: p ? p.id : null, name: who, direction: f.direction, text: f.text, callback: f.callback });
    if (id) { setF(blank); setTried(false); }
  };
  return (
    <Card title="Log a call" meta="While you're on the phone, or straight after">
      <div className="fd-form">
        <label className="pr-field">
          <span>Patient</span>
          <select value={f.patientId} onChange={(e) => setF((x) => ({ ...x, patientId: e.target.value }))}>
            <option value="">Not a patient yet</option>
            {byName(s).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        {!p && (
          <label className="pr-field">
            <span>Name</span>
            <input value={f.name} onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} placeholder="First and last name" />
            {tried && !who && <small className="is-bad">Add who the call was with.</small>}
          </label>
        )}
        <div className="pr-field">
          <span>Who rang</span>
          <Seg size="sm" label="Call direction" value={f.direction} onPick={(id) => setF((x) => ({ ...x, direction: id as "in" | "out" }))}
            items={[{ id: "in", label: "They rang us" }, { id: "out", label: "We rang them" }]} />
        </div>
        <label className="pr-field">
          <span>What was said</span>
          <textarea rows={3} value={f.text} onChange={(e) => setF((x) => ({ ...x, text: e.target.value }))} placeholder="Wants a Friday morning, will confirm by text" />
          {tried && !f.text.trim() && <small className="is-bad">Note what the call was about.</small>}
        </label>
        <label className="fd-checkline">
          <Check checked={f.callback} onChange={(v) => setF((x) => ({ ...x, callback: v }))} label="Someone needs to ring back" />
          <span>Someone needs to ring back</span>
        </label>
        <div className="fd-row">
          <Act perm="enquiry" variant="primary" onClick={save}>Log call</Act>
        </div>
      </div>
    </Card>
  );
}

function SendMessageForm({ s }: { s: DentalState }) {
  const [tpl, setTpl] = useState(s.templates[0]?.id || "");
  const [pid, setPid] = useState("");
  const t = s.templates.find((x) => x.id === tpl);
  const p = pid ? patientOf(s, pid) : undefined;
  const block = pid && tpl ? templateBlock(s, tpl, pid) : "";
  const preview = t ? t.text.replace(/\{first\}/g, p ? p.name.split(" ")[0] : "{first}") : "";
  return (
    <Card title="Send a message" meta="Approved templates only">
      <div className="fd-form">
        <label className="pr-field">
          <span>Template</span>
          <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
            {s.templates.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.channel === "sms" ? "text" : "email"}</option>)}
          </select>
          {t && <small>{t.purpose === "care" ? "Care message: needs a yes to care messages." : "Marketing: only goes to patients who said yes to marketing."}</small>}
        </label>
        <label className="pr-field">
          <span>Patient</span>
          <select value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">Pick a patient</option>
            {byName(s).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          {block && <small className="is-bad">{block}</small>}
        </label>
        {t && <blockquote className="pr-draft-read">{preview}</blockquote>}
        <div className="fd-row">
          <Act perm="enquiry" variant="primary" disabled={!pid || !!block} onClick={() => { sendTemplate(tpl, pid); setPid(""); }}>Send (simulated)</Act>
        </div>
        <Simulated>No text or email leaves this demo. The send is written to the log.</Simulated>
      </div>
    </Card>
  );
}

/* ── enquiries ────────────────────────────────────────────────────────────── */

function Enquiries({ s }: { s: DentalState }) {
  const [filter, setFilter] = useState<"open" | "all" | "closed">("open");
  const list = s.enquiries
    .filter((e) => (filter === "all" ? true : filter === "open" ? isOpen(e) : !isOpen(e)))
    .slice()
    .sort((a, b) => (b.date + String(b.at).padStart(4, "0")).localeCompare(a.date + String(a.at).padStart(4, "0")));
  const sel = s.enquiries.find((e) => e.id === s.ui.enquiryId) || list[0] || null;
  const openN = s.enquiries.filter(isOpen).length;

  return (
    <div className="fd-split">
      <Card pad={false} className="fd-list" title="Enquiries" meta={openN + " open of " + s.enquiries.length + " in the last fortnight"}
        actions={<Seg size="sm" label="Filter enquiries" value={filter} onPick={(id) => setFilter(id as typeof filter)}
          items={[{ id: "open", label: "Open" }, { id: "closed", label: "Closed" }, { id: "all", label: "All" }]} />}>
        <div className="ui-table fd-enq-table">
          {list.length === 0 && <p className="fd-empty">Nothing here. New enquiries land at the top.</p>}
          {list.map((e, i) => {
            const [label, tone] = ENQ_TONE[e.status];
            return (
              <div key={e.id} className={"ui-tr is-click" + (sel?.id === e.id ? " is-selected" : "")} style={{ ["--i" as string]: i }}
                onClick={() => setUi({ enquiryId: e.id })} role="button" tabIndex={0}
                onKeyDown={(ev) => { if (ev.key === "Enter") setUi({ enquiryId: e.id }); }}>
                <div className="ui-td">
                  <div className="ui-who">
                    <span>
                      <b>{e.name}</b>
                      <small>{CHANNEL[e.channel] || e.channel}, {e.source}</small>
                    </span>
                  </div>
                </div>
                <div className="ui-td fd-req">
                  {e.clinicalFlag && <span className="fd-flag" title="A clinician calls back"><Gl d={G.flag} size={12} /></span>}
                  {e.request}
                </div>
                <div className="ui-td fd-when">{e.date === s.clock.date ? "Today " + hhmm(e.at) : fmtDay(e.date)}</div>
                <div className="ui-td is-end"><Chip tone={tone}>{label}</Chip></div>
              </div>
            );
          })}
        </div>
      </Card>
      {sel ? <EnquiryDetail s={s} e={sel} /> : <Card><p className="fd-empty">Pick an enquiry to see it here.</p></Card>}
    </div>
  );
}

function EnquiryDetail({ s, e }: { s: DentalState; e: Enquiry }) {
  const [losing, setLosing] = useState(false);
  const [reason, setReason] = useState(LOST_REASONS[0]);
  const type = typeOf(s, e.typeId);
  const wl = s.waitlist.find((w) => w.enquiryId === e.id && w.status !== "removed");
  const appt = e.apptId ? s.appointments.find((a) => a.id === e.apptId) : wl?.apptId ? s.appointments.find((a) => a.id === wl.apptId) : undefined;
  const proposals = s.actions.filter((x) => x.ref === e.id || (wl && x.evidence.some((ev) => ev.ref === wl.id)) || x.evidence.some((ev) => ev.ref === e.id && x.kind !== "post-receipt"));
  const pending = proposals.find((x) => x.status === "proposed");
  const [label, tone] = ENQ_TONE[e.status];
  const book = () => openBooking({ typeId: e.typeId, enquiryId: e.id, patientId: e.patientId, waitlistId: wl?.id });

  let primary: ReactNode = null;
  if (e.status === "new" && !pending) {
    primary = e.clinicalFlag
      ? <Act perm="enquiry" variant="primary" onClick={() => setEnquiryStatus(e.id, "contacted")}>Mark called back</Act>
      : <Act perm="enquiry" variant="primary" onClick={() => setEnquiryStatus(e.id, "contacted")}>Mark contacted</Act>;
  } else if (e.status === "contacted" && !e.clinicalFlag) {
    primary = <Act perm="book" variant="primary" onClick={book}>Book</Act>;
  } else if (e.status === "contacted" && e.clinicalFlag) {
    primary = <Act perm="book" variant="primary" onClick={book}>Book after the call</Act>;
  } else if (e.status === "waitlist" && !pending) {
    primary = <Act perm="book" variant="primary" onClick={book}>Book from waitlist</Act>;
  } else if (e.status === "booked" && e.patientId) {
    primary = <Btn variant="primary" onClick={() => openPatient(e.patientId!)}>Open patient</Btn>;
  } else if (e.status === "lost") {
    primary = <Act perm="enquiry" onClick={() => setEnquiryStatus(e.id, "contacted")}>Reopen</Act>;
  }

  const more = [
    ...(e.status === "new" || e.status === "contacted" || e.status === "lost" ? [{ label: "Add to the waitlist", onSelect: () => addToWaitlist(e.id, e.request) }] : []),
    ...(e.status === "new" ? [{ label: "Book", onSelect: book }] : []),
    ...(isOpen(e) ? [{ label: "Mark lost", onSelect: () => setLosing(true) }] : []),
    ...(e.patientId ? [{ label: "Open patient", onSelect: () => openPatient(e.patientId!) }] : []),
  ];

  return (
    <Card className="fd-detail" key={e.id}
      title={e.name}
      meta={e.id + ", " + (CHANNEL[e.channel] || e.channel).toLowerCase() + ", " + e.source + ", " + (e.date === s.clock.date ? "today " : fmtDay(e.date) + " ") + hhmm(e.at)}
      actions={<><Chip tone={tone}>{label}</Chip>{can(s, "enquiry").ok && more.length > 0 && <More items={more} label={"More for " + e.id} />}</>}>
      <p className="fd-request">{e.request}</p>
      <div className="fd-facts">
        <span><Gl d={G.calendar} size={13} /> {type?.name || "Enquiry"}{type?.deposit ? ", " + eur(type.deposit) + " deposit" : ""}</span>
        <span><Gl d={G.phone} size={13} /> {e.phone}, prefers {e.prefContact === "sms" ? "a text" : e.prefContact}</span>
        <span><Gl d={G.user} size={13} /> Owner: {staffName(s, e.owner)}</span>
      </div>

      {e.clinicalFlag && (
        <div className="fd-clinical" role="note">
          <Gl d={G.flag} size={15} />
          <div>
            <b>A clinician calls back</b>
            <p>{e.clinicalFlag} Reception books only after that call. Pulse gives no clinical advice and doesn't decide urgency.</p>
          </div>
        </div>
      )}

      {wl && (
        <div className="fd-wl">
          <div>
            <b>{wl.id} on the waitlist</b>
            <p>{wl.wants}. Added {wl.addedAt}.</p>
          </div>
          <Chip tone={wl.status === "booked" ? "ok" : wl.status === "offered" ? "accent" : "neutral"}>{wl.status === "waiting" ? "Waiting" : wl.status === "offered" ? "Offered, deposit due" : wl.status === "booked" ? "Booked" : "Removed"}</Chip>
        </div>
      )}

      {appt && (
        <button type="button" className="fd-appt" onClick={() => openVisit(appt.id)}>
          <span>
            <b>{appt.id}: {tshort(s, appt.typeId)}</b>
            <small>{slotLabel(appt)}, {staffName(s, appt.staffId)}, {surgery(appt.surgeryId)}</small>
          </span>
          <ApptChip status={appt.status} />
        </button>
      )}

      {e.status === "lost" && e.lostReason && <p className="fd-lost">Lost: {e.lostReason}.</p>}

      {proposals.length > 0 && (
        <div className="fd-props">
          {proposals.map((x) => <Proposal key={x.id} action={x} />)}
        </div>
      )}

      {losing ? (
        <div className="fd-losing">
          <label className="pr-field">
            <span>Why was it lost?</span>
            <select value={reason} onChange={(ev) => setReason(ev.target.value)}>
              {LOST_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <div className="fd-row">
            <Btn variant="danger" onClick={() => { setEnquiryStatus(e.id, "lost", reason); setLosing(false); }}>Mark lost</Btn>
            <Btn variant="ghost" onClick={() => setLosing(false)}>Keep it open</Btn>
          </div>
        </div>
      ) : primary ? (
        <div className="fd-row fd-primary">{primary}</div>
      ) : null}
    </Card>
  );
}

/* ── log an enquiry ──────────────────────────────────────────────────────── */

const CHANNELS: Enquiry["channel"][] = ["phone", "web", "walk-in", "email", "whatsapp"];
const SOURCES: Enquiry["source"][] = ["Google search", "Google Business Profile", "Website", "Referral", "Existing patient", "Walk past", "Social"];
const PREFS: CommPrefs["channel"][] = ["sms", "phone", "email", "post"];
const PREF_LABEL: Record<CommPrefs["channel"], string> = { sms: "Text message", phone: "Phone call", email: "Email", post: "Letter" };

function LogEnquiry({ open }: { open: boolean }) {
  const s = useDental();
  const blank = { name: "", phone: "", channel: "phone" as Enquiry["channel"], source: "Google search" as Enquiry["source"], typeId: "T-NPE", request: "", prefContact: "sms" as CommPrefs["channel"], concern: "" };
  const [f, setF] = useState(blank);
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof blank>(k: K, v: (typeof blank)[K]) => setF((x) => ({ ...x, [k]: v }));
  const close = () => { setUi({ logEnquiry: false }); setTried(false); };
  const missing = { name: !f.name.trim(), phone: !f.phone.trim(), request: !f.request.trim() };
  const save = () => {
    setTried(true);
    if (missing.name || missing.phone || missing.request) return;
    const id = logEnquiry({ name: f.name.trim(), phone: f.phone.trim(), channel: f.channel, source: f.source, typeId: f.typeId, request: f.request.trim(),
      prefContact: f.prefContact, clinicalFlag: f.concern.trim() ? f.concern.trim() + " A clinician must call back." : undefined });
    if (id) {
      setUi({ frontdesk: "enquiries", enquiryId: id });
      setF(blank);
      setTried(false);
    }
  };
  return (
    <Drawer open={open} onClose={close} title="Log an enquiry" sub="Most enquiries come by phone after a search. Log it while you're on the call." width={560}>
      <div className="fd-form">
        <div className="pr-fields">
          <label className="pr-field">
            <span>Name</span>
            <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="First and last name" autoFocus />
            {tried && missing.name && <small className="is-bad">Add the caller's name.</small>}
          </label>
          <label className="pr-field">
            <span>Phone</span>
            <input value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="087 000 0000" inputMode="tel" />
            {tried && missing.phone && <small className="is-bad">Add a number to call back on.</small>}
          </label>
          <label className="pr-field">
            <span>How they got in touch</span>
            <select value={f.channel} onChange={(e) => set("channel", e.target.value as Enquiry["channel"])}>
              {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL[c]}</option>)}
            </select>
          </label>
          <label className="pr-field">
            <span>Where they found us</span>
            <select value={f.source} onChange={(e) => set("source", e.target.value as Enquiry["source"])}>
              {SOURCES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="pr-field">
            <span>What they're after</span>
            <select value={f.typeId} onChange={(e) => set("typeId", e.target.value)}>
              {s.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <small>{typeOf(s, f.typeId)?.note}</small>
          </label>
          <label className="pr-field">
            <span>Best way to reach them</span>
            <select value={f.prefContact} onChange={(e) => set("prefContact", e.target.value as CommPrefs["channel"])}>
              {PREFS.map((c) => <option key={c} value={c}>{PREF_LABEL[c]}</option>)}
            </select>
          </label>
        </div>
        <label className="pr-field">
          <span>Request, in their words</span>
          <textarea rows={3} value={f.request} onChange={(e) => set("request", e.target.value)} placeholder="New patient check-up, mornings suit best" />
          {tried && missing.request && <small className="is-bad">Note what they asked for.</small>}
        </label>
        <label className="pr-field">
          <span>Clinical concern (optional)</span>
          <textarea rows={2} value={f.concern} onChange={(e) => set("concern", e.target.value)} placeholder="Pain, swelling, bleeding or a medical question" />
          <small>Anything clinical goes to a dentist to call back. Pulse doesn't assess symptoms or give advice.</small>
        </label>
        <div className="fd-row">
          <Btn variant="primary" onClick={save}>Log enquiry</Btn>
          <Btn variant="ghost" onClick={close}>Cancel</Btn>
        </div>
        <Simulated>Saved in this demo only. Nothing is written to Coincidental.</Simulated>
      </div>
    </Drawer>
  );
}

/* ── today: check-in and out ─────────────────────────────────────────────── */

function nextStep(s: DentalState, a: Appointment): ReactNode {
  const inv = a.invoiceId ? s.invoices.find((x) => x.id === a.invoiceId) : undefined;
  switch (a.status) {
    case "reserved":
      return <Act perm="payment" size="sm" variant="primary" onClick={() => payDeposit(a.id)}>Take deposit</Act>;
    case "confirmed": {
      const jump = a.start - 4 - s.clock.at;
      return (
        <span className="fd-step">
          <Act perm="checkin" size="sm" variant="primary" onClick={() => checkIn(a.id)}
            title={jump > 20 ? "Moves the demo clock forward to " + hhmm(a.start - 4) : undefined}>Check in</Act>
          {jump > 20 && <small>Clock moves to {hhmm(a.start - 4)}</small>}
        </span>
      );
    }
    case "arrived":
      return <Btn size="sm" variant="primary" onClick={() => openVisit(a.id)}>Open visit</Btn>;
    case "completed":
      return <Act perm="checkout" size="sm" variant="primary" onClick={() => { checkout(a.id); openVisit(a.id); }}>Check out</Act>;
    case "checked_out":
      return inv && inv.balance > 0
        ? <Act perm="payment" size="sm" variant="primary" onClick={() => openVisit(a.id)}>Take {eur(inv.balance)}</Act>
        : <Chip tone="ok">Paid</Chip>;
    default:
      return null;
  }
}

function Today({ s }: { s: DentalState }) {
  const today = s.appointments.filter((a) => a.date === s.clock.date).sort((a, b) => a.start - b.start);
  const by = (st: Appointment["status"][]) => today.filter((a) => st.includes(a.status)).length;
  const reserved = s.appointments.filter((a) => a.status === "reserved").sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const awaitingPay = today.filter((a) => a.status === "checked_out" && (s.invoices.find((i) => i.id === a.invoiceId)?.balance || 0) > 0).length;

  return (
    <>
      <div className="fd-figs">
        <Fig label="Practice clock" value={hhmm(s.clock.at)} note={fmtDay(s.clock.date) + ", scenario time"} />
        <Fig label="Still to arrive" value={by(["confirmed", "reserved"])} note="confirmed or reserved" />
        <Fig label="In the chair" value={by(["arrived"])} note="checked in" />
        <Fig label="Ready to check out" value={by(["completed"])} note="signed off by the clinician" tone={by(["completed"]) ? "warn" : undefined} />
        <Fig label="Balances to take" value={awaitingPay} note="checked out, not yet paid" tone={awaitingPay ? "warn" : undefined} />
      </div>
      <p className="fd-clocknote"><Gl d={G.clock} size={13} /> The demo runs on a scenario clock. Checking in a later patient moves it forward to just before their time, so the rest of the day can be walked through now.</p>

      <div className="fd-surgeries">
        {s.surgeries.map((room) => {
          const rows = today.filter((a) => a.surgeryId === room.id);
          const who = [...new Set(rows.filter((a) => a.status !== "cancelled").map((a) => staffName(s, a.staffId)))].join(", ");
          let nowShown = false;
          return (
            <Card key={room.id} pad={false} title={room.name} meta={who || "No one booked"}>
              <div className="fd-day">
                {rows.map((a, i) => {
                  const showNow = !nowShown && a.start >= s.clock.at;
                  if (showNow) nowShown = true;
                  return (
                    <div key={a.id}>
                      {showNow && <div className="fd-now"><span>Now {hhmm(s.clock.at)}</span></div>}
                      <Row s={s} a={a} i={i} />
                    </div>
                  );
                })}
                {!nowShown && rows.length > 0 && <div className="fd-now"><span>Now {hhmm(s.clock.at)}</span></div>}
              </div>
            </Card>
          );
        })}
      </div>

      <Card pad={false} className="fd-deposits" title="Deposits waiting" meta={reserved.length ? "Reserved slots don't count as booked until the deposit is in" : "Every reserved slot is paid"}>
        {reserved.length === 0 && <p className="fd-empty">No deposits outstanding.</p>}
        {reserved.map((a, i) => {
          const d = s.deposits.find((x) => x.id === a.depositId);
          return (
            <div key={a.id} className="ui-tr fd-dep-row" style={{ ["--i" as string]: i }}>
              <div className="ui-td"><div className="ui-who"><span><b>{pname(s, a.patientId)}</b><small>{a.id}, {tshort(s, a.typeId)}</small></span></div></div>
              <div className="ui-td">{slotLabel(a)}</div>
              <div className="ui-td">{d ? eur(d.amount) + " by " + d.method + ", asked " + d.requestedAt : ""}</div>
              <div className="ui-td is-end"><Act perm="payment" size="sm" onClick={() => payDeposit(a.id)}>Mark paid</Act></div>
            </div>
          );
        })}
        <div className="fd-dep-foot"><Simulated>Deposits here are simulated. No card is charged.</Simulated></div>
      </Card>
    </>
  );
}

function Row({ s, a, i }: { s: DentalState; a: Appointment; i: number }) {
  const p = patientOf(s, a.patientId);
  const cancelled = a.status === "cancelled" || a.status === "no_show";
  const released = s.released.find((r) => r.fromApptId === a.id);
  const filled = released?.filledBy ? s.appointments.find((x) => x.id === released.filledBy) : undefined;
  return (
    <div className={"fd-appt-row" + (cancelled ? " is-off" : "") + (a.status === "checked_out" ? " is-done" : "")} style={{ ["--i" as string]: i }}>
      <span className="fd-time pr-num">{hhmm(a.start)}<small>{hhmm(a.end)}</small></span>
      <span className="fd-bar" style={{ background: typeOf(s, a.typeId)?.color }} />
      <button type="button" className="fd-who" onClick={() => (cancelled ? p && openPatient(p.id) : openVisit(a.id))} disabled={cancelled && !p}>
        <b>{p?.name || "Unknown"}</b>
        <small>
          {tshort(s, a.typeId)}, {staffName(s, a.staffId)}
          {a.checkedInAt && a.status !== "cancelled" ? ", in at " + a.checkedInAt : ""}
          {cancelled && a.cancelReason ? ". " + a.cancelReason : ""}
          {released ? (filled ? ". Refilled by " + pname(s, filled.patientId) : ". " + (released.end - released.start) + " minutes released to the waitlist") : ""}
        </small>
      </button>
      <span className="fd-status"><ApptChip status={a.status} /></span>
      <span className="fd-next">{nextStep(s, a)}</span>
      {!cancelled && (
        <More label={"More for " + a.id} items={[
          { label: "Open visit", onSelect: () => openVisit(a.id) },
          { label: "Open patient", onSelect: () => openPatient(a.patientId) },
        ]} />
      )}
    </div>
  );
}
