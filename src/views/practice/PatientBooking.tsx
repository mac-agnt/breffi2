import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDental, setUi, createPatient, reserveSlot, payDeposit, openPage } from "../../logic/dental/store";
import { eligibleSlots, tomorrowOf, type SlotReq } from "../../logic/dental/rules";
import { relDay } from "../../logic/dental/format";
import type { DentalState } from "../../logic/dental/types";
import { Gl, G, sname, hhmm, fmtDay, eur } from "./common";
import "../../styles/practice-booking.css";

/* What a patient sees booking on their phone (ui.experience === "booking").
   Same booking rules as reception, online types only, from the next working day.
   Creates the patient, reserves the slot and takes a simulated deposit, once. */

type Step = "type" | "time" | "details" | "pay" | "done";
const STEPS: Step[] = ["type", "time", "details", "pay", "done"];

const close = () => setUi({ experience: null });

export default function PatientBooking() {
  const s = useDental();
  const open = s.ui.experience === "booking";
  const [host, setHost] = useState<Element | null>(null);
  const gen = useRef(0);
  const [run, setRun] = useState(0);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) gen.current += 1;
  wasOpen.current = open;

  useEffect(() => {
    if (!open) return;
    setHost(document.querySelector("[data-theme]") || document.body);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  if (!open || !host) return null;
  return createPortal(
    <div className="bk-ov" role="dialog" aria-modal="true" aria-label="Patient booking on a phone">
      <div className="bk-scrim" onClick={close} />
      <button type="button" className="bk-back-out" onClick={close}>
        <Gl d="M15 6l-6 6 6 6" size={14} w={2.2} /> Back to practice
      </button>
      <p className="bk-caption">What a patient sees on their phone. Simulated: nothing is sent and no card is charged.</p>
      <div className="bk-stage">
        <div className="bk-phone">
          <Phone key={gen.current + "-" + run} onAgain={() => setRun((r) => r + 1)} />
        </div>
      </div>
    </div>,
    host,
  );
}

function Phone({ onAgain }: { onAgain: () => void }) {
  const s = useDental();
  const [step, setStep] = useState<Step>("type");
  const [typeId, setTypeId] = useState("");
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState<SlotReq | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [care, setCare] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState("");
  const [apptId, setApptId] = useState<string | null>(null);
  const patientRef = useRef<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [step]);

  const types = s.types.filter((t) => t.online);
  const type = s.types.find((t) => t.id === typeId);
  const from = tomorrowOf(s);
  const all = typeId ? eligibleSlots(s, typeId, { from, days: 5, online: true }) : [];
  const days = Array.from(new Set(all.map((o) => o.date)));
  const shownDay = day && days.includes(day) ? day : days[0] || "";
  const times = all.filter((o) => o.date === shownDay);
  const appt = apptId ? s.appointments.find((a) => a.id === apptId) : undefined;
  const dep = apptId ? s.deposits.find((d) => d.apptId === apptId) : undefined;

  const nameOk = name.trim().length > 1;
  const phoneOk = phone.replace(/\D/g, "").length >= 9;
  const idx = STEPS.indexOf(step);
  const total = type && !type.deposit ? 4 : 5;

  const reserve = () => {
    if (!type || !slot || apptId) return;
    setErr("");
    let pid = patientRef.current;
    if (!pid) {
      pid = createPatient({ name: name.trim(), phone: phone.trim(), prefs: { channel: "sms", care, marketing } });
      patientRef.current = pid || null;
    }
    if (!pid) { setErr("Something went wrong saving your details. Try again."); return; }
    const r = reserveSlot({ ...slot, patientId: pid, source: "online booking", online: true });
    if (!r.ok || !r.apptId) {
      setErr("That time has just gone: " + r.verdict.reason + " Pick another.");
      setSlot(null);
      setStep("time");
      return;
    }
    setApptId(r.apptId);
    setStep(type.deposit ? "pay" : "done");
  };

  const back = () => {
    if (step === "time") setStep("type");
    else if (step === "details") setStep("time");
  };

  return (
    <div className="bk-screen">
      <div className="bk-status" aria-hidden="true">
        <b className="pr-num">{hhmm(s.clock.at)}</b>
        <span className="bk-notch" />
        <span className="bk-status-r">5G</span>
      </div>
      <header className="bk-top">
        {(step === "time" || step === "details") ? (
          <button type="button" className="bk-icon" aria-label="Back a step" onClick={back}><Gl d="M15 6l-6 6 6 6" size={16} w={2.2} /></button>
        ) : <span className="bk-icon is-blank" />}
        <span className="bk-brand"><b>Book online</b><small>Dr O'Malley's practice</small></span>
        <button type="button" className="bk-icon bk-back-in" aria-label="Back to practice" onClick={close}><Gl d={G.cross} size={15} w={2.2} /></button>
      </header>
      {step !== "done" && (
        <div className="bk-progress" aria-label={"Step " + (Math.min(idx, total - 1) + 1) + " of " + total}>
          {Array.from({ length: total }).map((_, i) => <i key={i} className={i <= idx ? "is-on" : undefined} />)}
        </div>
      )}

      <div className="bk-body" ref={scroller} key={step}>
        {step === "type" && (
          <>
            <h2 className="bk-h">What do you need?</h2>
            <p className="bk-p">Online booking is for these visits. For pain or anything urgent, ring the practice.</p>
            <div className="bk-stack">
              {types.map((t) => {
                const next = eligibleSlots(s, t.id, { from, days: 5, online: true, limit: 1 })[0];
                return (
                  <button key={t.id} type="button" className={"bk-card" + (typeId === t.id ? " is-on" : "")} disabled={!next}
                    onClick={() => { setTypeId(t.id); setSlot(null); setDay(""); setErr(""); setStep("time"); }}>
                    <span className="bk-card-main"><b>{t.name}</b><small>{t.minutes} minutes{t.deposit ? ", " + eur(t.deposit) + " deposit" : ""}</small></span>
                    <span className="bk-card-next">{next ? "From " + dayShort(s, next.date) + " " + hhmm(next.start) : "Nothing free this week"}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "time" && type && (
          <>
            <h2 className="bk-h">Pick a time</h2>
            <p className="bk-p">{type.name}, {type.minutes} minutes. Every time here is free and fits.</p>
            {err && <p className="bk-alert">{err}</p>}
            {days.length ? (
              <>
                <div className="bk-dayrow" role="group" aria-label="Day">
                  {days.map((d) => (
                    <button key={d} type="button" className={"bk-dchip" + (d === shownDay ? " is-on" : "")} aria-pressed={d === shownDay} onClick={() => { setDay(d); setSlot(null); }}>
                      <small>{fmtDay(d).split(" ")[0]}</small>
                      <b>{fmtDay(d).split(" ")[1]}</b>
                    </button>
                  ))}
                </div>
                <div className="bk-slots">
                  {times.map((o) => {
                    const on = !!slot && slot.date === o.date && slot.start === o.start && slot.surgeryId === o.surgeryId;
                    return (
                      <button key={o.surgeryId + o.start} type="button" className={"bk-tslot" + (on ? " is-on" : "")} aria-pressed={on} onClick={() => setSlot(o)}>
                        <b className="pr-num">{hhmm(o.start)}</b><small>{sname(s, o.staffId)}</small>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : <p className="bk-p">Nothing free online in the next week. Ring the practice and we'll find you a time.</p>}
          </>
        )}

        {step === "details" && type && slot && (
          <>
            <h2 className="bk-h">Your details</h2>
            <p className="bk-p">{type.short}, {dayShort(s, slot.date)} at {hhmm(slot.start)} with {sname(s, slot.staffId)}.</p>
            <label className="bk-field"><span>Full name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="First and last name" />
              {touched && !nameOk && <small className="is-bad">Add your full name.</small>}
            </label>
            <label className="bk-field"><span>Mobile</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="off" placeholder="08x xxx xxxx" />
              {touched && !phoneOk && <small className="is-bad">Add a mobile we can text.</small>}
            </label>
            <div className="bk-toggles">
              <Toggle on={care} onChange={setCare} title="Text me reminders about my appointments" note="Reminders and recall dates. You can stop them any time." />
              <Toggle on={marketing} onChange={setMarketing} title="Send me practice news" note="Offers and review requests. Off unless you turn it on." />
            </div>
            <button type="button" className="bk-link" onClick={() => { setName("Niamh Kearney"); setPhone("087 214 6630"); }}>Fill sample details (demo)</button>
            {err && <p className="bk-alert">{err}</p>}
          </>
        )}

        {step === "pay" && appt && type && (
          <>
            <h2 className="bk-h">Hold your place</h2>
            <p className="bk-p">Your time is held. A {eur(dep?.amount || type.deposit)} deposit confirms it and comes off your bill on the day.</p>
            <Summary s={s} apptId={appt.id} />
            <div className="bk-demo"><Gl d={G.lock} size={13} /> No real payment. This demo never asks for card details and nothing is charged.</div>
          </>
        )}

        {step === "done" && appt && (
          <div className="bk-ok">
            <span className="bk-ok-ico"><Gl d={G.tick} size={26} w={2.4} /></span>
            <h2 className="bk-h">You're booked in</h2>
            <p className="bk-p">{appt.status === "confirmed" ? "See you " + dayShort(s, appt.date) + " at " + hhmm(appt.start) + "." : "Your time is held."}{care ? " We'll text you a reminder the day before (simulated, nothing is sent)." : ""}</p>
            <Summary s={s} apptId={appt.id} />
            <p className="bk-fine">Please fill in your medical history form before you come in. Reception will text you the link (simulated).</p>
          </div>
        )}
      </div>

      <footer className="bk-foot">
        {step === "time" && <button type="button" className="bk-cta" disabled={!slot} onClick={() => { setErr(""); setStep("details"); }}>{slot ? "Continue with " + hhmm(slot.start) : "Pick a time"}</button>}
        {step === "details" && (
          <button type="button" className="bk-cta" onClick={() => { setTouched(true); if (nameOk && phoneOk) reserve(); }}>
            {type?.deposit ? "Continue to deposit" : "Book it"}
          </button>
        )}
        {step === "pay" && appt && (
          <button type="button" className="bk-cta" disabled={appt.status !== "reserved"} onClick={() => { payDeposit(appt.id, { online: true }); setStep("done"); }}>
            Pay {eur(dep?.amount || type?.deposit || 0)} (demo)
          </button>
        )}
        {step === "done" && appt && (
          <>
            <button type="button" className="bk-cta" onClick={() => { close(); openPage("Diary", { diary: "day", diaryDate: appt.date }); }}>See it in the practice diary</button>
            <button type="button" className="bk-ghost" onClick={onAgain}>Book another</button>
          </>
        )}
        {step === "type" && <p className="bk-fine">Bookable from {dayShort(s, from)}. Same-day visits go through reception.</p>}
      </footer>
    </div>
  );
}

const dayShort = (s: DentalState, d: string) => {
  const r = relDay(d, s.clock.date);
  return r === fmtDay(d) ? fmtDay(d) : r.toLowerCase();
};

function Summary({ s, apptId }: { s: DentalState; apptId: string }) {
  const a = s.appointments.find((x) => x.id === apptId);
  if (!a) return null;
  const t = s.types.find((x) => x.id === a.typeId);
  const d = s.deposits.find((x) => x.apptId === apptId);
  return (
    <dl className="bk-dl">
      <dt>Visit</dt><dd>{t?.name}</dd>
      <dt>When</dt><dd>{fmtDay(a.date)}, {hhmm(a.start)} to {hhmm(a.end)}</dd>
      <dt>With</dt><dd>{sname(s, a.staffId)}, {a.surgeryId.replace("S", "Surgery ")}</dd>
      {d && <><dt>Deposit</dt><dd>{eur(d.amount)}, {d.status === "paid" ? "paid (demo)" : "to pay"}</dd></>}
      <dt>Reference</dt><dd className="pr-num">{a.id}</dd>
    </dl>
  );
}

function Toggle({ on, onChange, title, note }: { on: boolean; onChange: (v: boolean) => void; title: string; note: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={"bk-toggle" + (on ? " is-on" : "")} onClick={() => onChange(!on)}>
      <span className="bk-toggle-text"><b>{title}</b><small>{note}</small></span>
      <span className="bk-switch" aria-hidden="true"><i /></span>
    </button>
  );
}
