import { useState, type CSSProperties } from "react";
import { Btn, Card, Chip, PageHead, Seg, SectionHead, type MenuItem } from "../../components/ui";
import {
  useDental, setUi, openBooking, openVisit, openPatient, payDeposit, cancelAppointment, reschedule, approveAction, approvedVersion, staffName,
} from "../../logic/dental/store";
import { can } from "../../logic/dental/roles";
import { HOLDS, CONFIRMED, freeGaps, explainDay, eligibleSlots, validateSlot, type SlotReq } from "../../logic/dental/rules";
import { chairMinutes } from "../../logic/dental/kpis";
import { addDays, weekday, workingDays, relDay, pct, plural } from "../../logic/dental/format";
import type { Appointment, DentalState, ReleasedSlot, SurgeryId, UiState } from "../../logic/dental/types";
import { Page, Act, Checks, Proposal, ApptChip, Fig, Gl, G, More, pname, tshort, sname, surgery, hhmm, fmtDay, eur } from "./common";
import "../../styles/practice-diary.css";

/* The diary: two surgeries, the working sessions behind them and every appointment on one grid.
   All booking goes through the same rules (logic/dental/rules.ts) the agents and the phone use. */

const DAY_START = 540; // 09:00
const DAY_END = 960; // 16:00
const K = 1.6; // px per minute
const y = (min: number) => (min - DAY_START) * K;

const TABS: { id: UiState["diary"]; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "waitlist", label: "Waitlist" },
  { id: "rules", label: "Booking rules" },
];

const roundUp15 = (m: number) => Math.ceil(m / 15) * 15;
const mondayOf = (d: string) => addDays(d, -((weekday(d) + 6) % 7));

/** The waiting entry that best fills a released slot: valid under every rule, using the most of it. */
export function bestMatch(s: DentalState, rel: ReleasedSlot) {
  const rows = s.waitlist.filter((w) => w.status === "waiting").map((w) => {
    const req: SlotReq = { typeId: w.typeId, staffId: rel.staffId, surgeryId: rel.surgeryId, date: rel.date, start: rel.start, patientId: w.patientId };
    const v = validateSlot(s, req);
    const t = s.types.find((x) => x.id === w.typeId);
    const used = t ? Math.min(t.minutes, rel.end - rel.start) : 0;
    const fitsLength = !!t && rel.start + t.minutes <= rel.end;
    return { w, v, used, fitsLength, t };
  });
  const ok = rows.filter((r) => r.v.ok && r.fitsLength).sort((a, b) => b.used - a.used);
  return { rows, best: ok[0] || null };
}

function openFromRelease(s: DentalState, rel: ReleasedSlot) {
  const offer = s.actions.find((a) => a.kind === "offer-slot" && a.status === "proposed" && a.ref === rel.id);
  if (offer && can(s, "agent:approve").ok) return approveAction(offer.id);
  const { best } = bestMatch(s, rel);
  openBooking({
    typeId: best?.w.typeId, waitlistId: best?.w.id, enquiryId: best?.w.enquiryId, patientId: best?.w.patientId,
    slot: { date: rel.date, start: rel.start, staffId: rel.staffId, surgeryId: rel.surgeryId },
  });
}

export default function Diary() {
  const s = useDental();
  const tab = s.ui.diary;
  const today = s.clock.date;
  const m = chairMinutes(s, [today]);
  const openRel = s.released.filter((r) => r.status === "open");
  const waiting = s.waitlist.filter((w) => w.status === "waiting").length;
  const sub = "Today " + m.booked + " of " + m.available + " staffed minutes confirmed (" + pct(m.booked, m.available) + "). "
    + (openRel.length ? plural(openRel.length, "released slot") + " open, " : "No released slots open, ") + waiting + " on the waitlist.";
  return (
    <Page wide>
      <PageHead title="Diary" sub={sub}
        actions={<Act perm="book" variant="primary" icon={<Gl d={G.plus} size={14} w={2.2} />} onClick={() => openBooking({})}>Book appointment</Act>}>
        <Seg label="Diary view" value={tab} onPick={(id) => setUi({ diary: id as UiState["diary"] })}
          items={TABS.map((t) => ({ id: t.id, label: t.label, count: t.id === "waitlist" && waiting ? String(waiting) : undefined }))} />
      </PageHead>
      {tab === "day" && <DayView />}
      {tab === "week" && <WeekView />}
      {tab === "waitlist" && <WaitlistView />}
      {tab === "rules" && <RulesView />}
    </Page>
  );
}

/* ── day ─────────────────────────────────────────────────────────────────── */

type Piece = { surgeryId: SurgeryId; staffId: string; start: number; end: number; rel?: ReleasedSlot };

function DayView() {
  const s = useDental();
  const date = s.ui.diaryDate || s.clock.date;
  const isToday = date === s.clock.date;
  const days = workingDays(addDays(date, 1), 1);
  const prev = (() => { let d = addDays(date, -1); while (weekday(d) === 0 || weekday(d) === 6) d = addDays(d, -1); return d; })();
  const m = chairMinutes(s, [date]);
  const reservedMin = s.appointments.filter((a) => a.date === date && a.status === "reserved").reduce((t, a) => t + a.end - a.start, 0);
  const rels = s.released.filter((r) => r.date === date && r.status === "open");
  const [moving, setMoving] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  // free time, split around released slots so those read as their own thing
  const pieces: Piece[] = [];
  for (const g of freeGaps(s, date)) {
    const inside = rels.filter((r) => r.surgeryId === g.surgeryId && r.start >= g.start && r.end <= g.end).sort((a, b) => a.start - b.start);
    let at = g.start;
    for (const r of inside) {
      if (r.start > at) pieces.push({ surgeryId: g.surgeryId, staffId: g.staffId, start: at, end: r.start });
      pieces.push({ surgeryId: g.surgeryId, staffId: g.staffId, start: r.start, end: r.end, rel: r });
      at = r.end;
    }
    if (at < g.end) pieces.push({ surgeryId: g.surgeryId, staffId: g.staffId, start: at, end: g.end });
  }

  const hours: number[] = [];
  for (let h = DAY_START; h <= DAY_END; h += 60) hours.push(h);

  return (
    <div className="dy-day">
      <div className="dy-toolbar">
        <div className="dy-nav">
          <Btn size="sm" variant="ghost" aria-label="Previous working day" onClick={() => setUi({ diaryDate: prev })}><Gl d="M15 6l-6 6 6 6" size={14} w={2.2} /></Btn>
          <b className="dy-date">{relDay(date, s.clock.date) === fmtDay(date) ? fmtDay(date) : relDay(date, s.clock.date) + ", " + fmtDay(date)}</b>
          <Btn size="sm" variant="ghost" aria-label="Next working day" onClick={() => setUi({ diaryDate: days[0] })}><Gl d="M9 6l6 6-6 6" size={14} w={2.2} /></Btn>
          {!isToday && <Btn size="sm" onClick={() => setUi({ diaryDate: s.clock.date })}>Today</Btn>}
        </div>
        <span className="dy-util">
          <b className="pr-num">{m.booked} of {m.available} minutes, {pct(m.booked, m.available)}</b> confirmed
          {reservedMin > 0 && <span className="pr-muted">. {reservedMin} reserved minutes don't count until the deposit is paid</span>}
        </span>
      </div>

      <div className="dy-layout">
        <div className="dy-grid" style={{ "--h": (DAY_END - DAY_START) * K + "px" } as CSSProperties}>
          <div className="dy-axis" aria-hidden="true">
            {hours.map((h) => <span key={h} style={{ top: y(h) }}>{hhmm(h)}</span>)}
          </div>
          {s.surgeries.map((room) => {
            const blocks = s.blocks.filter((b) => b.date === date && b.surgeryId === room.id).sort((a, b) => a.start - b.start);
            const appts = s.appointments.filter((a) => a.date === date && a.surgeryId === room.id && HOLDS.has(a.status));
            const who = Array.from(new Set(blocks.map((b) => sname(s, b.staffId)))).join(", then ");
            return (
              <div key={room.id} className="dy-col">
                <div className="dy-col-head"><b>{room.name}</b><small>{who || "Not staffed"}</small></div>
                <div className="dy-lane">
                  {hours.map((h) => <i key={h} className="dy-hour" style={{ top: y(h) }} />)}
                  {blocks.map((b) => (
                    <div key={b.id} className="dy-block" style={{ top: y(b.start), height: (b.end - b.start) * K }}>
                      <span>{b.label}</span>
                    </div>
                  ))}
                  {pieces.filter((p) => p.surgeryId === room.id).map((p) => {
                    const past = isToday && p.end <= s.clock.at;
                    const from = isToday ? Math.max(p.start, roundUp15(s.clock.at)) : p.start;
                    const style = { top: y(p.start), height: (p.end - p.start) * K };
                    if (p.rel) {
                      const rel = p.rel;
                      return (
                        <button key={"r" + rel.id} type="button" className="dy-gap is-rel" style={style} disabled={past}
                          onClick={() => openFromRelease(s, rel)} title="Fill from the waitlist">
                          <b>Released {hhmm(rel.start)} to {hhmm(rel.end)}</b>
                          <small>Fill from waitlist</small>
                        </button>
                      );
                    }
                    if (past || p.end - from < 15) return <div key={"g" + p.start} className="dy-gap is-past" style={style} />;
                    return (
                      <button key={"g" + p.start} type="button" className="dy-gap" style={style} disabled={!can(s, "book").ok}
                        title={can(s, "book").ok ? "Book into this gap" : can(s, "book").why}
                        onClick={() => openBooking({ slot: { date, start: from, staffId: p.staffId, surgeryId: room.id } })}>
                        <span>Free {hhmm(from)} to {hhmm(p.end)}, {p.end - from} min</span>
                      </button>
                    );
                  })}
                  {appts.map((a) => <ApptBlock key={a.id} a={a} onMove={() => { setCancelling(null); setMoving(a.id); }} onCancel={() => { setMoving(null); setCancelling(a.id); }} />)}
                  {isToday && s.clock.at > DAY_START && s.clock.at < DAY_END && <i className="dy-now" style={{ top: y(s.clock.at) }} aria-label={"Now " + hhmm(s.clock.at)} />}
                </div>
              </div>
            );
          })}
        </div>

        <aside className="dy-side">
          <Card title="This day" meta={fmtDay(date)}>
            <div className="dy-figs">
              <Fig label="Chair utilisation" value={pct(m.booked, m.available)} note={m.booked + " of " + m.available + " staffed minutes"}
                tone={m.available && m.booked / m.available >= (s.kpiTargets.chairToday || 85) / 100 ? "ok" : undefined} />
              <Fig label="Appointments" value={s.appointments.filter((a) => a.date === date && CONFIRMED.has(a.status)).length}
                note={s.appointments.filter((a) => a.date === date && a.status === "reserved").length + " reserved, deposit due"} />
            </div>
            <p className="pr-fine">Target {s.kpiTargets.chairToday || 85}%, illustrative. Reserved slots and cancellations don't count.</p>
          </Card>
          {moving && <MovePanel id={moving} onClose={() => setMoving(null)} />}
          {cancelling && <CancelPanel id={cancelling} onClose={() => setCancelling(null)} />}
          {rels.map((rel) => <ReleasedCard key={rel.id} rel={rel} />)}
          {!rels.length && isToday && s.released.some((r) => r.date === date && r.status === "filled") && (
            <Card title="Released slots" meta="All filled">
              {s.released.filter((r) => r.date === date && r.status === "filled").map((r) => (
                <p key={r.id} className="dy-line"><Gl d={G.tick} size={13} w={2.2} /> {hhmm(r.start)} to {hhmm(r.end)}, {surgery(r.surgeryId)}: filled by {r.filledBy}</p>
              ))}
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}

function ApptBlock({ a, onMove, onCancel }: { a: Appointment; onMove: () => void; onCancel: () => void }) {
  const s = useDental();
  const t = s.types.find((x) => x.id === a.typeId);
  const h = (a.end - a.start) * K;
  const items: MenuItem[] = [];
  if (a.date === s.clock.date && a.status !== "reserved") items.push({ label: "Open visit", onSelect: () => openVisit(a.id) });
  items.push({ label: "Open patient", onSelect: () => openPatient(a.patientId) });
  if (a.status === "reserved" && can(s, "payment").ok) items.push({ label: "Take deposit (simulated)", onSelect: () => payDeposit(a.id) });
  if ((a.status === "confirmed" || a.status === "reserved") && can(s, "book").ok) {
    items.push("divider", { label: "Move", onSelect: onMove }, { label: "Cancel", danger: true, onSelect: onCancel });
  }
  const done = a.status === "checked_out" || a.status === "completed";
  return (
    <div className={"dy-appt is-" + a.status + (done ? " is-done" : "")} style={{ top: y(a.start), height: h, "--tc": t?.color || "var(--accent)" } as CSSProperties}>
      <More label={"Actions for " + a.id} items={items} />
      <button type="button" className="dy-appt-body" onClick={() => (a.date === s.clock.date && a.status !== "reserved" ? openVisit(a.id) : openPatient(a.patientId))}
        title={pname(s, a.patientId) + ", " + (t?.name || "") + ", " + hhmm(a.start) + " to " + hhmm(a.end)}>
        <span className="dy-appt-l1"><b>{hhmm(a.start)}</b> {pname(s, a.patientId)}</span>
        {h >= 40 && <span className="dy-appt-l2">{t?.short}, {sname(s, a.staffId)}</span>}
        {h >= 64 && a.status !== "confirmed" && <span className="dy-appt-l3"><ApptChip status={a.status} /></span>}
        {h < 64 && a.status === "reserved" && <span className="dy-appt-tag">Deposit due</span>}
      </button>
    </div>
  );
}

function ReleasedCard({ rel }: { rel: ReleasedSlot }) {
  const s = useDental();
  const offer = s.actions.find((a) => a.kind === "offer-slot" && a.ref === rel.id);
  const from = s.appointments.find((a) => a.id === rel.fromApptId);
  const { best } = bestMatch(s, rel);
  return (
    <Card title={"Released " + hhmm(rel.start) + " to " + hhmm(rel.end)} meta={surgery(rel.surgeryId) + ", " + staffName(s, rel.staffId) + ", " + (rel.end - rel.start) + " minutes"}>
      <p className="dy-line pr-muted">{from ? pname(s, from.patientId) + " cancelled " + from.id + " (" + (from.cancelReason || "no reason given") + "). " : ""}Released at {rel.at.split(", ")[1] || rel.at}.</p>
      {offer && offer.status === "proposed" ? (
        <Proposal action={offer} compact />
      ) : best ? (
        <div className="dy-rel-best">
          <p className="dy-line">Best fit on the waitlist: <b>{best.w.name}</b>, {best.t?.short.toLowerCase()}, uses {best.used} of {rel.end - rel.start} minutes.</p>
          <Act perm="book" variant="primary" size="sm" onClick={() => openFromRelease(s, rel)}>Fill from waitlist</Act>
        </div>
      ) : (
        <p className="dy-line pr-muted">Nobody waiting fits every rule for this slot. It stays open for a phone booking.</p>
      )}
      <Btn size="sm" variant="ghost" onClick={() => setUi({ diary: "waitlist" })}>See who else was checked</Btn>
    </Card>
  );
}

function MovePanel({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useDental();
  const a = s.appointments.find((x) => x.id === id);
  if (!a || !["confirmed", "reserved"].includes(a.status)) return null;
  const options = eligibleSlots(s, a.typeId, { from: a.date, days: 5, limit: 40 })
    .filter((o) => !(o.date === a.date && o.start === a.start && o.surgeryId === a.surgeryId))
    .filter((o) => validateSlot(s, { ...o, patientId: a.patientId }, { ignore: a.id }).ok)
    .slice(0, 8);
  return (
    <Card title={"Move " + a.id} meta={pname(s, a.patientId) + ", " + tshort(s, a.typeId) + ", now " + fmtDay(a.date) + " " + hhmm(a.start)}
      actions={<Btn size="sm" variant="ghost" onClick={onClose}>Close</Btn>}>
      {options.length ? (
        <div className="dy-opts">
          {options.map((o) => (
            <button key={o.date + o.start + o.surgeryId} type="button" className="dy-opt" onClick={() => { reschedule(a.id, o); onClose(); }}>
              <b>{fmtDay(o.date)}, {hhmm(o.start)}</b>
              <small>{surgery(o.surgeryId)}, {sname(s, o.staffId)}</small>
            </button>
          ))}
        </div>
      ) : <p className="dy-line pr-muted">No valid time in the next five working days.</p>}
      <p className="pr-fine">Only times that pass every booking rule are listed.</p>
    </Card>
  );
}

const CANCEL_REASONS = ["Patient rang to cancel", "Patient unwell", "Clinician unavailable", "Booked in error"];

function CancelPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useDental();
  const a = s.appointments.find((x) => x.id === id);
  if (!a || !["confirmed", "reserved"].includes(a.status)) return null;
  return (
    <Card title={"Cancel " + a.id} meta={pname(s, a.patientId) + ", " + fmtDay(a.date) + " " + hhmm(a.start) + " to " + hhmm(a.end)}
      actions={<Btn size="sm" variant="ghost" onClick={onClose}>Keep it</Btn>}>
      <p className="dy-line">Why? The time is released to the waitlist straight away.</p>
      <div className="dy-opts">
        {CANCEL_REASONS.map((r) => (
          <button key={r} type="button" className="dy-opt" onClick={() => { cancelAppointment(a.id, r); onClose(); }}>
            <b>{r}</b>
          </button>
        ))}
      </div>
    </Card>
  );
}

/* ── week ────────────────────────────────────────────────────────────────── */

function WeekView() {
  const s = useDental();
  const start = mondayOf(s.ui.diaryDate || s.clock.date);
  const days = workingDays(start, 5);
  const m = chairMinutes(s, days);
  return (
    <>
      <div className="dy-toolbar">
        <div className="dy-nav">
          <Btn size="sm" variant="ghost" aria-label="Previous week" onClick={() => setUi({ diaryDate: addDays(start, -7) })}><Gl d="M15 6l-6 6 6 6" size={14} w={2.2} /></Btn>
          <b className="dy-date">Week of {fmtDay(start)}</b>
          <Btn size="sm" variant="ghost" aria-label="Next week" onClick={() => setUi({ diaryDate: addDays(start, 7) })}><Gl d="M9 6l6 6-6 6" size={14} w={2.2} /></Btn>
          {mondayOf(s.clock.date) !== start && <Btn size="sm" onClick={() => setUi({ diaryDate: s.clock.date })}>This week</Btn>}
        </div>
        <span className="dy-util"><b className="pr-num">{m.booked.toLocaleString("en-IE")} of {m.available.toLocaleString("en-IE")} minutes, {pct(m.booked, m.available)}</b> confirmed this week</span>
      </div>
      <div className="dy-week">
        {days.map((d, i) => {
          const dm = chairMinutes(s, [d]);
          const list = s.appointments.filter((a) => a.date === d && HOLDS.has(a.status)).sort((a, b) => a.start - b.start || a.surgeryId.localeCompare(b.surgeryId));
          const room = (id: SurgeryId) => {
            const blocks = s.blocks.filter((b) => b.date === d && b.surgeryId === id);
            const av = blocks.reduce((t, b) => t + b.end - b.start, 0);
            const bk = s.appointments.filter((a) => a.date === d && a.surgeryId === id && CONFIRMED.has(a.status)).reduce((t, a) => t + a.end - a.start, 0);
            return pct(bk, av, 0);
          };
          const rel = s.released.filter((r) => r.date === d && r.status === "open").length;
          return (
            <section key={d} className={"dy-wday" + (d === s.clock.date ? " is-today" : "")} style={{ "--i": i } as CSSProperties}>
              <button type="button" className="dy-wday-head" onClick={() => setUi({ diary: "day", diaryDate: d })}>
                <span><b>{relDay(d, s.clock.date)}</b>{relDay(d, s.clock.date) !== fmtDay(d) && <small>{fmtDay(d)}</small>}</span>
                <span className="dy-wday-pct pr-num">{pct(dm.booked, dm.available, 0)}</span>
              </button>
              <div className="dy-wday-rooms">
                <span>Surgery 1 <b className="pr-num">{room("S1")}</b></span>
                <span>Surgery 2 <b className="pr-num">{room("S2")}</b></span>
              </div>
              {rel > 0 && <Chip tone="accent">{plural(rel, "released slot")} open</Chip>}
              <ul className="dy-wday-list">
                {list.map((a) => (
                  <li key={a.id} className={a.status === "reserved" ? "is-reserved" : undefined} style={{ "--tc": s.types.find((t) => t.id === a.typeId)?.color } as CSSProperties}>
                    <span className="pr-num">{hhmm(a.start)}</span>
                    <span className="dy-wday-who">{pname(s, a.patientId)}<small>{tshort(s, a.typeId)}, S{a.surgeryId.slice(1)}{a.status === "reserved" ? ", deposit due" : ""}</small></span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

/* ── waitlist ────────────────────────────────────────────────────────────── */

function WaitlistView() {
  const s = useDental();
  const rels = s.released.filter((r) => r.status === "open");
  const list = s.waitlist.filter((w) => w.status !== "removed");
  return (
    <div className="dy-wl">
      {rels.map((rel) => <MatchCard key={rel.id} rel={rel} />)}
      <SectionHead title="Waitlist" meta={plural(list.filter((w) => w.status === "waiting").length, "person", "people") + " waiting"} />
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": "minmax(150px,1.1fr) minmax(120px,.8fr) minmax(180px,1.4fr) minmax(220px,1.6fr) 120px" } as CSSProperties}>
          <div className="ui-tr is-head"><span>Who</span><span>Wants</span><span>Asked for</span><span>Next valid times</span><span /></div>
          {list.map((w, i) => {
            const t = s.types.find((x) => x.id === w.typeId);
            const next = w.status === "waiting" ? eligibleSlots(s, w.typeId, { days: 5, patientId: w.patientId, limit: 3 }) : [];
            const appt = w.apptId ? s.appointments.find((a) => a.id === w.apptId) : undefined;
            const draft = { typeId: w.typeId, waitlistId: w.id, enquiryId: w.enquiryId, patientId: w.patientId };
            return (
              <div key={w.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
                <span className="ui-who"><span><b>{w.name}</b><small>{w.id}, added {w.addedAt}</small></span></span>
                <span className="ui-td">{t?.short}</span>
                <span className="ui-td dy-wrap">{w.wants}</span>
                <span className="dy-chips">
                  {w.status === "waiting" ? (next.length ? next.map((o) => (
                    <button key={o.date + o.start + o.surgeryId} type="button" className="dy-time" disabled={!can(s, "book").ok}
                      onClick={() => openBooking({ ...draft, slot: { date: o.date, start: o.start, staffId: o.staffId, surgeryId: o.surgeryId } })}>
                      {relDay(o.date, s.clock.date) === "Today" ? "Today" : fmtDay(o.date)} {hhmm(o.start)}
                    </button>
                  )) : <span className="pr-muted">Nothing in the next 5 days</span>)
                    : appt ? <ApptChip status={appt.status} /> : <Chip>{w.status}</Chip>}
                </span>
                <span className="ui-td is-end">
                  {w.status === "waiting" ? <Act perm="book" size="sm" onClick={() => openBooking(draft)}>Book</Act>
                    : appt ? <Btn size="sm" variant="ghost" onClick={() => { setUi({ diary: "day", diaryDate: appt.date }); }}>{appt.id}</Btn> : null}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/** Why one person gets a released slot and the others don't: every rule, for everyone waiting. */
function MatchCard({ rel }: { rel: ReleasedSlot }) {
  const s = useDental();
  const { rows, best } = bestMatch(s, rel);
  const len = rel.end - rel.start;
  const offer = s.actions.find((a) => a.kind === "offer-slot" && a.ref === rel.id && a.status === "proposed");
  const bestType = best?.w.typeId;
  const elsewhere = bestType ? explainDay(s, bestType, rel.date, best?.w.patientId).filter((c) => c.released !== rel.id) : [];
  return (
    <Card title={"Who fits the released " + hhmm(rel.start) + " slot"} meta={fmtDay(rel.date) + ", " + surgery(rel.surgeryId) + ", " + staffName(s, rel.staffId) + ", " + len + " minutes"}
      actions={best ? <Act perm="book" variant="primary" size="sm" onClick={() => openFromRelease(s, rel)}>{offer ? "Review the offer" : "Offer to " + best.w.name.split(" ")[0]}</Act> : undefined}>
      <div className="dy-match">
        {rows.map((r) => {
          const fail = r.v.checks.find((c) => !c.ok);
          const isBest = best && best.w.id === r.w.id;
          const reason = fail ? fail.text : !r.fitsLength ? (r.t?.short || "It") + " needs " + r.t?.minutes + " minutes; the slot has " + len
            : isBest ? "Fits every rule and uses all " + r.used + " minutes" + (r.t && r.t.deposit ? ". " + eur(r.t.deposit) + " deposit to confirm" : "")
            : "Fits every rule but uses " + r.used + " of " + len + " minutes. Asked for: " + r.w.wants.toLowerCase();
          return (
            <div key={r.w.id} className={"dy-match-row" + (isBest ? " is-best" : r.v.ok && r.fitsLength ? " is-ok" : " is-bad")}>
              <span className="pr-check-ico"><Gl d={isBest || (r.v.ok && r.fitsLength) ? G.tick : G.cross} size={12} w={2.4} /></span>
              <span className="dy-match-who"><b>{r.w.name}</b><small>{r.w.id}, {r.t?.short.toLowerCase()}, {r.t?.minutes} min</small></span>
              <span className="dy-match-why">{reason}</span>
              {isBest && <Chip tone="accent">{offer ? "Agent's pick" : "Best fit"}</Chip>}
            </div>
          );
        })}
        {!rows.length && <p className="dy-line pr-muted">Nobody is waiting.</p>}
      </div>
      {best && elsewhere.length > 0 && (
        <>
          <p className="dy-sub">Other gaps on {fmtDay(rel.date)} for {best.w.name.split(" ")[0]}'s {best.t?.short.toLowerCase()}</p>
          <div className="dy-match">
            {elsewhere.map((c) => (
              <div key={c.surgeryId + c.start} className={"dy-match-row" + (c.verdict.ok ? " is-ok" : " is-bad")}>
                <span className="pr-check-ico"><Gl d={c.verdict.ok ? G.tick : G.cross} size={12} w={2.4} /></span>
                <span className="dy-match-who"><b>{surgery(c.surgeryId)}, {hhmm(c.start)}</b><small>{sname(s, c.staffId)}</small></span>
                <span className="dy-match-why">{c.verdict.reason}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {offer && <div className="dy-prop"><Proposal action={offer} /></div>}
    </Card>
  );
}

/* ── rules ───────────────────────────────────────────────────────────────── */

const TIMES: number[] = [];
for (let t = DAY_START; t < DAY_END; t += 15) TIMES.push(t);

function RulesView() {
  const s = useDental();
  const date = s.clock.date;
  const blocks = s.blocks.filter((b) => b.date === date).sort((a, b) => a.surgeryId.localeCompare(b.surgeryId) || a.start - b.start);
  const policy = s.approvals.find((a) => a.kind === "policy");
  const clinicians = s.staff.filter((x) => x.role === "dentist" || x.role === "hygienist");
  const days = workingDays(s.clock.date, 5);
  const [req, setReq] = useState<SlotReq>({ typeId: "T-HYG", staffId: "st-dom", surgeryId: "S2", date: s.clock.date, start: 855 });
  const v = validateSlot(s, req);
  const set = (p: Partial<SlotReq>) => setReq((r) => ({ ...r, ...p }));
  return (
    <div className="dy-rules">
      <Card title="Check a slot" meta="The same rules the diary, the agents and online booking use">
        <div className="dy-check">
          <label className="pr-field"><span>Appointment type</span>
            <select value={req.typeId} onChange={(e) => set({ typeId: e.target.value })}>
              {s.types.map((t) => <option key={t.id} value={t.id}>{t.short}, {t.minutes} min</option>)}
            </select>
          </label>
          <label className="pr-field"><span>Clinician</span>
            <select value={req.staffId} onChange={(e) => set({ staffId: e.target.value })}>
              {clinicians.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="pr-field"><span>Surgery</span>
            <select value={req.surgeryId} onChange={(e) => set({ surgeryId: e.target.value as SurgeryId })}>
              {s.surgeries.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
          <label className="pr-field"><span>Day</span>
            <select value={req.date} onChange={(e) => set({ date: e.target.value })}>
              {days.map((d) => <option key={d} value={d}>{relDay(d, s.clock.date) === fmtDay(d) ? fmtDay(d) : relDay(d, s.clock.date) + ", " + fmtDay(d)}</option>)}
            </select>
          </label>
          <label className="pr-field"><span>Start</span>
            <select value={req.start} onChange={(e) => set({ start: Number(e.target.value) })}>
              {TIMES.map((t) => <option key={t} value={t}>{hhmm(t)}</option>)}
            </select>
          </label>
        </div>
        <div className={"dy-verdict" + (v.ok ? " is-ok" : " is-bad")}>
          <Chip tone={v.ok ? "ok" : "bad"}>{v.ok ? "Fits every rule" : "Can't book"}</Chip>
          <span>{v.reason}</span>
          {v.ok && <Act perm="book" size="sm" onClick={() => openBooking({ typeId: req.typeId, slot: { date: req.date, start: req.start, staffId: req.staffId, surgeryId: req.surgeryId } })}>Book this</Act>}
        </div>
        <Checks checks={v.checks} />
      </Card>

      <Card title="Session templates" meta={"Each weekday, " + blocks.reduce((t, b) => t + b.end - b.start, 0) + " staffed surgery minutes"} pad={false}>
        <div className="ui-table" style={{ "--cols": "minmax(150px,1.2fr) 110px 130px minmax(160px,1.2fr)" } as CSSProperties}>
          <div className="ui-tr is-head"><span>Who</span><span>Room</span><span>Time</span><span>Held for</span></div>
          {blocks.map((b, i) => (
            <div key={b.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
              <span className="ui-td">{staffName(s, b.staffId)}</span>
              <span className="ui-td">{surgery(b.surgeryId)}</span>
              <span className="ui-td pr-num">{hhmm(b.start)} to {hhmm(b.end)}</span>
              <span className="ui-td">{b.kinds.join(", ")}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Appointment types" meta="Who can do what, where, and what it needs" pad={false}>
        <div className="ui-table" style={{ "--cols": "minmax(170px,1.4fr) 56px minmax(150px,1.2fr) 110px 120px 74px 64px 92px" } as CSSProperties}>
          <div className="ui-tr is-head"><span>Type</span><span>Min</span><span>Who</span><span>Rooms</span><span>Sessions</span><span>Deposit</span><span>Online</span><span>SOP</span></div>
          {s.types.map((t, i) => {
            const who = s.staff.filter((x) => t.roles.includes(x.role) && x.skills.includes(t.id)).map((x) => x.short);
            const sop = t.sop ? approvedVersion(s, t.sop) : undefined;
            return (
              <div key={t.id} className="ui-tr" style={{ "--i": i, "--tc": t.color } as CSSProperties} title={t.note}>
                <span className="ui-td dy-type"><i />{t.name}</span>
                <span className="ui-td is-num">{t.minutes}</span>
                <span className="ui-td">{who.join(", ")}</span>
                <span className="ui-td">{t.rooms.map((r) => r.replace("S", "S")).join(", ")}</span>
                <span className="ui-td">{t.blocks.join(", ")}</span>
                <span className="ui-td is-num">{t.deposit ? eur(t.deposit) : "None"}</span>
                <span className="ui-td">{t.online ? "Yes" : "No"}</span>
                <span className="ui-td">{t.sop ? t.sop.replace("SOP-", "") + (sop ? " v" + sop.v : "") : "To write"}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Booking policies">
        <ul className="dy-policies">
          <li><b>Deposits.</b> {policy ? policy.title + (policy.status === "approved" ? ", approved " + policy.at.split(",")[0] + "." : ", " + policy.status + ".") : "None set."} A slot with a deposit is reserved, not booked, until it is paid.</li>
          <li><b>Online booking.</b> Patients can book {s.types.filter((t) => t.online).map((t) => t.short.toLowerCase()).join(", ")} themselves, from the next working day. Same day goes through reception.</li>
          <li><b>Emergencies.</b> {s.types.find((t) => t.id === "T-EMERG")?.note}</li>
          <li><b>Agents.</b> They propose times that pass these rules. A person approves every offer and every booking.</li>
        </ul>
      </Card>
    </div>
  );
}
