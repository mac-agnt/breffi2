import { useRef, useState, type CSSProperties } from "react";
import { Btn, Check, Chip, Drawer, SearchField } from "../../components/ui";
import {
  useDental, openBooking, reserveSlot, payDeposit, createPatient, openVisit, setUi, openPage, approvedVersion, patientOf,
} from "../../logic/dental/store";
import { can } from "../../logic/dental/roles";
import { explainDay, eligibleSlots, validateSlot, type SlotReq } from "../../logic/dental/rules";
import { chairMinutes } from "../../logic/dental/kpis";
import { workingDays, relDay, pct } from "../../logic/dental/format";
import type { BookingDraft, CommPrefs, DentalState } from "../../logic/dental/types";
import { Act, Checks, Gl, G, Simulated, pname, sname, surgery, hhmm, fmtDay, eur } from "./common";
import "../../styles/practice-booking.css";

/* One booking flow for reception: who and what, when (every gap checked against the booking
   rules, failures kept visible with their reason), then reserve and take the deposit once.
   Opened from the diary, the waitlist, enquiries and the agent's offer (ui.booking). */

export default function BookingDrawer() {
  const s = useDental();
  const draft = s.ui.booking;
  // A fresh flow each time the drawer opens; reserving inside it doesn't reset it.
  const gen = useRef(0);
  const wasOpen = useRef(false);
  if (draft && !wasOpen.current) gen.current += 1;
  wasOpen.current = !!draft;
  const appt = draft?.apptId ? s.appointments.find((a) => a.id === draft.apptId) : undefined;
  const title = appt ? (appt.status === "reserved" ? "Take the deposit" : "Booked") : "Book an appointment";
  const sub = appt ? appt.id + ", " + pname(s, appt.patientId) : draft?.waitlistId ? "From the waitlist, " + draft.waitlistId : draft?.enquiryId ? "From enquiry " + draft.enquiryId : "Every time shown is checked against the booking rules";
  return (
    <Drawer open={!!draft} onClose={() => openBooking(null)} title={title} sub={sub} width={620}>
      {draft && <Flow key={gen.current} draft={draft} />}
    </Drawer>
  );
}

const fmtDate = (s: DentalState, d: string) => (relDay(d, s.clock.date) === fmtDay(d) ? fmtDay(d) : relDay(d, s.clock.date) + ", " + fmtDay(d));

function Flow({ draft }: { draft: BookingDraft }) {
  const s = useDental();
  const appt = draft.apptId ? s.appointments.find((a) => a.id === draft.apptId) : undefined;
  if (appt) return appt.status === "reserved" ? <DepositStep apptId={appt.id} /> : <DoneStep apptId={appt.id} />;
  return <Build draft={draft} />;
}

/* ── build the booking ─────────────────────────────────────────────────────── */

function Build({ draft }: { draft: BookingDraft }) {
  const s = useDental();
  const wl = draft.waitlistId ? s.waitlist.find((w) => w.id === draft.waitlistId) : undefined;
  const enquiryId = draft.enquiryId || wl?.enquiryId;
  const enq = enquiryId ? s.enquiries.find((e) => e.id === enquiryId) : undefined;
  const presetPatient = draft.patientId || wl?.patientId || enq?.patientId;

  // types that fit a preset slot, for a gap clicked in the diary with no type yet
  const fitsSlot = (typeId: string) => !!draft.slot && validateSlot(s, { ...draft.slot, typeId }).ok;
  const [typeId, setTypeId] = useState<string>(draft.typeId || wl?.typeId || enq?.typeId || (draft.slot ? s.types.find((t) => fitsSlot(t.id))?.id || "" : ""));
  const [mode, setMode] = useState<"existing" | "new">(presetPatient || !(enq || wl) ? "existing" : "new");
  const [patientId, setPatientId] = useState<string | undefined>(presetPatient);
  const [query, setQuery] = useState("");
  const [name, setName] = useState(enq?.name || wl?.name || "");
  const [phone, setPhone] = useState(enq?.phone || "");
  const [channel, setChannel] = useState<CommPrefs["channel"]>(enq?.prefContact || "sms");
  const [care, setCare] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [day, setDay] = useState<string>(draft.slot?.date || s.clock.date);
  const [pick, setPick] = useState<SlotReq | null>(draft.slot ? { ...draft.slot, typeId: draft.typeId || "" } : null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const type = s.types.find((t) => t.id === typeId);
  const pid = mode === "existing" ? patientId : undefined;
  const chosen: SlotReq | null = pick && typeId ? { ...pick, typeId, patientId: pid } : null;
  const verdict = chosen ? validateSlot(s, chosen) : null;

  const days = Array.from(new Set(workingDays(s.clock.date, 6).concat(draft.slot ? [draft.slot.date] : []))).sort();
  const candidates = typeId ? explainDay(s, typeId, day, pid) : [];
  const valid = typeId ? eligibleSlots(s, typeId, { from: day, days: 1, patientId: pid, limit: 40 }) : [];
  const same = (a: { date: string; start: number; surgeryId: string }, b: { date: string; start: number; surgeryId: string } | null) =>
    !!b && a.date === b.date && a.start === b.start && a.surgeryId === b.surgeryId;
  const presetVerdict = draft.slot && typeId ? validateSlot(s, { ...draft.slot, typeId, patientId: pid }) : null;

  const matches = query.trim().length > 1
    ? s.patients.filter((p) => (p.name + " " + p.id + " " + p.phone).toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6) : [];
  const patient = pid ? patientOf(s, pid) : undefined;

  const newOk = name.trim().length > 1 && phone.trim().length > 5;
  const ready = !!type && !!chosen && !!verdict?.ok && (mode === "existing" ? !!patient : newOk);
  const m = chosen ? chairMinutes(s, [chosen.date]) : null;

  const confirm = () => {
    if (!ready || !chosen || busy) return;
    setErr("");
    setBusy(true);
    let id = pid;
    if (mode === "new") id = createPatient({ name: name.trim(), phone: phone.trim(), prefs: { channel, care, marketing }, fromEnquiry: enquiryId });
    if (!id) { setErr("The patient record couldn't be created."); setBusy(false); return; }
    const r = reserveSlot({ ...chosen, patientId: id, source: draft.waitlistId ? "waitlist" : enq?.channel || "phone", enquiryId, waitlistId: draft.waitlistId });
    if (!r.ok) { setErr(r.verdict.reason); setBusy(false); }
    // on success the store writes the new id into ui.booking and the flow moves to the deposit or done step
  };

  return (
    <div className="bk-flow">
      <section className="bk-sec">
        <h3><span className="bk-n">1</span>Who and what</h3>
        <label className="pr-field"><span>Appointment type</span>
          <select value={typeId} onChange={(e) => { setTypeId(e.target.value); setErr(""); }}>
            <option value="" disabled>Choose a type</option>
            {s.types.map((t) => (
              <option key={t.id} value={t.id}>{t.short}, {t.minutes} min{t.deposit ? ", " + eur(t.deposit) + " deposit" : ""}{draft.slot && !draft.typeId ? (fitsSlot(t.id) ? ", fits this gap" : ", doesn't fit this gap") : ""}</option>
            ))}
          </select>
          {type && <small>{type.note}</small>}
        </label>

        {mode === "existing" ? (
          patient ? (
            <div className="bk-patient">
              <span className="bk-patient-who"><b>{patient.name}</b><small>{patient.id}, {patient.phone}, prefers {patient.prefs.channel}{patient.flags.length ? ". " + patient.flags.join(". ") : ""}</small></span>
              {!presetPatient && <Btn size="sm" variant="ghost" onClick={() => setPatientId(undefined)}>Change</Btn>}
            </div>
          ) : (
            <div className="bk-search">
              <SearchField value={query} onChange={setQuery} placeholder="Find a patient by name, ID or phone" />
              {matches.length > 0 && (
                <div className="bk-matches">
                  {matches.map((p) => (
                    <button key={p.id} type="button" className="bk-opt" onClick={() => { setPatientId(p.id); setQuery(""); }}>
                      <span><b>{p.name}</b><small>{p.id}, {p.phone}, since {p.since}</small></span>
                    </button>
                  ))}
                </div>
              )}
              <Btn size="sm" variant="dashed" icon={<Gl d={G.plus} size={13} w={2.2} />} onClick={() => setMode("new")}>New patient</Btn>
            </div>
          )
        ) : (
          <div className="bk-new">
            {enq && <p className="bk-note">From {enq.id}: {enq.request.toLowerCase()}. A patient record is created when you book, linked to the enquiry{wl ? " and " + wl.id : ""}.</p>}
            <div className="pr-fields">
              <label className="pr-field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></label>
              <label className="pr-field"><span>Mobile</span><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08x xxx xxxx" /></label>
            </div>
            <label className="pr-field"><span>Contact by</span>
              <select value={channel} onChange={(e) => setChannel(e.target.value as CommPrefs["channel"])}>
                <option value="sms">Text</option><option value="email">Email</option><option value="phone">Phone call</option><option value="post">Post</option>
              </select>
            </label>
            <div className="bk-consents">
              <label className="bk-consent"><Check checked={care} onChange={setCare} label="Appointment reminders and recalls" /><span><b>Appointment reminders and recalls</b><small>Care messages. Asked separately from news.</small></span></label>
              <label className="bk-consent"><Check checked={marketing} onChange={setMarketing} label="Practice news and review requests" /><span><b>Practice news and review requests</b><small>Marketing. Off unless the patient says yes.</small></span></label>
            </div>
            {!enq && <Btn size="sm" variant="ghost" onClick={() => setMode("existing")}>Find an existing patient instead</Btn>}
          </div>
        )}
      </section>

      <section className={"bk-sec" + (!typeId ? " is-off" : "")}>
        <h3><span className="bk-n">2</span>When</h3>
        {!typeId ? <p className="bk-note">Choose an appointment type first.</p> : (
          <>
            <div className="bk-days" role="group" aria-label="Day">
              {days.map((d) => {
                const n = eligibleSlots(s, typeId, { from: d, days: 1, patientId: pid }).length;
                return (
                  <button key={d} type="button" className={"bk-day" + (d === day ? " is-on" : "")} aria-pressed={d === day} onClick={() => setDay(d)}>
                    <b>{relDay(d, s.clock.date) === fmtDay(d) ? fmtDay(d).slice(0, 3) + " " + fmtDay(d).split(" ")[1] : relDay(d, s.clock.date)}</b>
                    <small>{n ? n + (n === 1 ? " time" : " times") : "Full"}</small>
                  </button>
                );
              })}
            </div>

            {draft.slot && presetVerdict && draft.slot.date === day && (
              <SlotRow s={s} req={{ ...draft.slot, typeId }} ok={presetVerdict.ok} reason={presetVerdict.reason} label="Proposed"
                on={same(draft.slot, pick)} onPick={() => setPick({ ...draft.slot!, typeId })} released={s.released.some((r) => r.status === "open" && r.date === draft.slot!.date && r.start === draft.slot!.start && r.surgeryId === draft.slot!.surgeryId)} />
            )}
            <p className="bk-label">Every gap on {fmtDate(s, day)}</p>
            <div className="bk-list">
              {candidates.filter((c) => !(draft.slot && same(c, draft.slot))).map((c) => (
                <SlotRow key={c.surgeryId + c.start} s={s} req={c} ok={c.verdict.ok} reason={c.verdict.reason} released={!!c.released}
                  on={same(c, pick)} onPick={() => setPick(c)} />
              ))}
              {!candidates.length && <p className="bk-note">No free time left in any session on this day.</p>}
            </div>
            {valid.length > 0 && (
              <>
                <p className="bk-label">Other valid start times</p>
                <div className="bk-times">
                  {valid.map((o) => (
                    <button key={o.surgeryId + o.start} type="button" className={"bk-time" + (same(o, pick) ? " is-on" : "")} onClick={() => setPick(o)}>
                      {hhmm(o.start)} <small>S{o.surgeryId.slice(1)}, {sname(s, o.staffId)}</small>
                    </button>
                  ))}
                </div>
              </>
            )}
            {chosen && verdict && (
              <div className="bk-verdict">
                <p className="bk-label">{verdict.ok ? "Fits every booking rule" : "Can't book this time"}</p>
                <Checks checks={verdict.checks} />
              </div>
            )}
          </>
        )}
      </section>

      <section className={"bk-sec" + (!ready ? " is-off" : "")}>
        <h3><span className="bk-n">3</span>Confirm</h3>
        {chosen && type ? (
          <div className="bk-sum">
            <span>Patient</span><b>{mode === "existing" ? patient?.name || "Not chosen" : name || "Not entered"}{mode === "new" ? " (new record)" : ""}</b>
            <span>Appointment</span><b>{type.name}, {type.minutes} min</b>
            <span>When</span><b>{fmtDate(s, chosen.date)}, {hhmm(chosen.start)} to {hhmm(chosen.start + type.minutes)}</b>
            <span>With</span><b>{sname(s, chosen.staffId)}, {surgery(chosen.surgeryId)}</b>
            {type.sop && <><span>Procedure</span><b>{type.sop} v{approvedVersion(s, type.sop)?.v}, the approved version today</b></>}
            {type.deposit > 0 && <><span>Deposit</span><b>{eur(type.deposit)}. Reserved until it is paid; it comes off the bill once.</b></>}
            {m && <><span>Chair time {relDay(chosen.date, s.clock.date) === "Today" ? "today" : "that day"}</span>
              <b className="pr-num">{m.booked} of {m.available} min, {pct(m.booked, m.available)}. Once {type.deposit ? "the deposit is paid" : "booked"}: {m.booked + type.minutes} of {m.available}, {pct(m.booked + type.minutes, m.available)}</b></>}
          </div>
        ) : <p className="bk-note">Pick a patient, a type and a time that fits.</p>}
        {err && <p className="bk-err">{err}</p>}
        <div className="bk-actions">
          <Act perm="book" variant="primary" disabled={!ready || busy} onClick={confirm}>
            {type?.deposit ? "Reserve and take " + eur(type.deposit) + " deposit" : "Book appointment"}
          </Act>
          <Btn variant="ghost" onClick={() => openBooking(null)}>Cancel</Btn>
        </div>
        {!can(s, "book").ok && <p className="pr-fine">{can(s, "book").why}</p>}
      </section>
    </div>
  );
}

function SlotRow({ s, req, ok, reason, on, onPick, released, label }: {
  s: DentalState; req: SlotReq; ok: boolean; reason: string; on: boolean; onPick: () => void; released?: boolean; label?: string;
}) {
  const t = s.types.find((x) => x.id === req.typeId);
  return (
    <button type="button" className={"bk-opt bk-slot" + (on ? " is-on" : "") + (ok ? "" : " is-bad")} disabled={!ok} aria-pressed={on} onClick={onPick}>
      <span className="pr-check-ico"><Gl d={ok ? G.tick : G.cross} size={12} w={2.4} /></span>
      <span>
        <b>{label ? label + ": " : ""}{hhmm(req.start)} to {hhmm(req.start + (t?.minutes || 0))}, {surgery(req.surgeryId)}, {sname(s, req.staffId)}</b>
        <small>{ok ? "Fits every rule" : reason}</small>
      </span>
      {released && <Chip tone="accent">Released</Chip>}
    </button>
  );
}

/* ── deposit ───────────────────────────────────────────────────────────────── */

function DepositStep({ apptId }: { apptId: string }) {
  const s = useDental();
  const a = s.appointments.find((x) => x.id === apptId)!;
  const t = s.types.find((x) => x.id === a.typeId);
  const dep = s.deposits.find((d) => d.apptId === apptId);
  const p = patientOf(s, a.patientId);
  const m = chairMinutes(s, [a.date]);
  return (
    <div className="bk-flow">
      <section className="bk-sec">
        <h3><span className="bk-n"><Gl d={G.clock} size={13} w={2} /></span>Reserved, waiting on the deposit</h3>
        <div className="bk-sum">
          <span>Patient</span><b>{p?.name} ({a.patientId})</b>
          <span>Appointment</span><b>{t?.name}, {fmtDate(s, a.date)}, {hhmm(a.start)} to {hhmm(a.end)}</b>
          <span>With</span><b>{sname(s, a.staffId)}, {surgery(a.surgeryId)}</b>
          <span>Deposit</span><b>{dep ? dep.id + ", " + eur(dep.amount) + ", requested " + dep.requestedAt : "None"}</b>
          <span>Chair time</span><b className="pr-num">{m.booked} of {m.available} min, {pct(m.booked, m.available)}. The reservation doesn't count yet; paid, it's {m.booked + (a.end - a.start)} of {m.available}, {pct(m.booked + (a.end - a.start), m.available)}</b>
        </div>
        <div className="bk-actions">
          <Act perm="payment" variant="primary" onClick={() => payDeposit(apptId)}>Take {eur(dep?.amount || t?.deposit || 0)} deposit (simulated)</Act>
          <Btn variant="ghost" onClick={() => openBooking(null)}>Leave reserved, link sent</Btn>
        </div>
        <Simulated>Simulated payment. No card is charged and no link is sent.</Simulated>
      </section>
    </div>
  );
}

/* ── done ──────────────────────────────────────────────────────────────────── */

function DoneStep({ apptId }: { apptId: string }) {
  const s = useDental();
  const a = s.appointments.find((x) => x.id === apptId)!;
  const t = s.types.find((x) => x.id === a.typeId);
  const dep = s.deposits.find((d) => d.apptId === apptId);
  const p = patientOf(s, a.patientId);
  const m = chairMinutes(s, [a.date]);
  const counted = a.status !== "cancelled" && a.status !== "reserved" ? a.end - a.start : 0;
  const rel = s.released.find((r) => r.filledBy === apptId);
  const wl = a.waitlistId ? s.waitlist.find((w) => w.id === a.waitlistId) : undefined;
  const enq = a.enquiryId ? s.enquiries.find((e) => e.id === a.enquiryId) : undefined;
  const lines: string[] = [
    a.id + " " + (a.status === "confirmed" ? "confirmed" : a.status) + ": " + (t?.short || "") + ", " + fmtDate(s, a.date) + " " + hhmm(a.start) + " to " + hhmm(a.end) + ", " + sname(s, a.staffId) + ", " + surgery(a.surgeryId) + ".",
  ];
  if (dep) lines.push(dep.id + ": " + eur(dep.amount) + " deposit " + (dep.status === "requested" ? "still due" : "paid (simulated)") + ". It comes off the bill once, at checkout.");
  if (p) lines.push("Confirmation to " + p.name + " by " + (p.prefs.channel === "sms" ? "text" : p.prefs.channel) + " (simulated, not sent).");
  if (rel) lines.push(rel.id + " filled: the " + hhmm(rel.start) + " slot released by " + rel.fromApptId + ".");
  if (wl) lines.push(wl.id + " is " + wl.status + (enq ? ", " + enq.id + " is " + enq.status : "") + ".");
  if (a.sopId) lines.push("Runs on " + a.sopId + " v" + a.sopVersion + ".");
  return (
    <div className="bk-flow">
      <section className="bk-sec is-done">
        <h3><span className="bk-n is-ok"><Gl d={G.tick} size={13} w={2.4} /></span>{p?.name} is booked</h3>
        <ul className="bk-done">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        <div className="bk-util" style={{ "--p": m.available ? m.booked / m.available : 0 } as CSSProperties}>
          <span>Chair utilisation {relDay(a.date, s.clock.date) === "Today" ? "today" : fmtDay(a.date)}</span>
          <b className="pr-num">{m.booked} of {m.available} minutes, {pct(m.booked, m.available)}</b>
          {counted > 0 && <small>Was {m.booked - counted} of {m.available}, {pct(m.booked - counted, m.available)}, before this booking</small>}
        </div>
        <div className="bk-actions">
          {a.date === s.clock.date && <Btn variant="primary" onClick={() => { openBooking(null); openVisit(a.id); }}>Open the visit</Btn>}
          <Btn onClick={() => { openBooking(null); openPage("Diary", { diary: "day", diaryDate: a.date }); }}>Show in the diary</Btn>
          <Btn variant="ghost" onClick={() => openBooking(null)}>Close</Btn>
        </div>
      </section>
    </div>
  );
}

// keep setUi referenced for callers that switch the diary tab from here in future edits
void setUi;
