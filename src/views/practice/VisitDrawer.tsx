/* The visit, from check-in to recall: the SOP version it runs on, the checklist (each tick
   recorded against the person who did it), the clinician's sign-off, checkout with the
   deposit applied once, payment, and the recall the clinician sets. Mounted once in
   PracticeOverlays; opened with openVisit(apptId). */

import { useEffect, useState } from "react";
import { Btn, Check, Chip, Drawer, Seg } from "../../components/ui";
import { ActorFace } from "../../components/agent";
import {
  useDental, openVisit, openPatient, openPage, checkIn, completeVisit, checkout, takePayment, tickItem, setRecall,
  apptOf, patientOf, typeOf, sopOf, sopVersion, approvedVersion, staffName,
} from "../../logic/dental/store";
import { canComplete, canTick, roleDef, can } from "../../logic/dental/roles";
import type { Appointment, ChecklistItem, DentalState, PayMethod, ServiceLine } from "../../logic/dental/types";
import { Act, ApptChip, G, Gl, Simulated, eur, fmtDay, hhmm, slotLabel, surgery } from "./common";
import "../../styles/practice-visit.css";

/** fmtDay, with the year when it isn't the scenario year (recalls fall due next year) */
const dayY = (d: string, ref: string) => fmtDay(d) + (d.slice(0, 4) !== ref.slice(0, 4) ? " " + d.slice(0, 4) : "");

const STAGES: { id: ChecklistItem["stage"]; label: string }[] = [
  { id: "before", label: "Before the patient sits down" },
  { id: "during", label: "In the surgery" },
  { id: "after", label: "Handoff and checkout" },
];
const ROLE_LABEL: Record<ChecklistItem["role"], string> = { reception: "Reception", nurse: "Nurse", clinician: "Clinician", manager: "Practice manager" };
const METHODS: { id: PayMethod; label: string }[] = [
  { id: "card (POS)", label: "Card (POS)" },
  { id: "cash", label: "Cash" },
  { id: "payment link", label: "Payment link" },
];
const INTERVALS = [6, 9, 12, 18, 24];

/** Take an invoice balance once: pick a method, then one press. Used here and on Patients. */
export function TakePayment({ invoiceId, compact }: { invoiceId: string; compact?: boolean }) {
  const s = useDental();
  const [method, setMethod] = useState<PayMethod>("card (POS)");
  const inv = s.invoices.find((x) => x.id === invoiceId);
  if (!inv) return null;
  const unposted = s.payments.find((p) => p.invoiceId === inv.id && !p.posted);
  if (inv.balance <= 0) {
    const paid = s.payments.filter((p) => inv.payments.includes(p.id));
    return <p className="vd-paid"><Gl d={G.tick} size={13} w={2.4} /> Paid in full{paid.length ? ": " + paid.map((p) => p.id + " " + eur(p.amount) + " by " + p.method).join(", ") : ""}.</p>;
  }
  if (unposted) {
    return (
      <div className="vd-warn">
        <b>Already paid, not yet posted</b>
        <p>{unposted.ref}: {eur(unposted.amount)} {unposted.method} on {fmtDay(unposted.date)}. Post the receipt in the daily close instead of taking it again.</p>
        <Btn size="sm" onClick={() => openPage("Finance", { finance: "close" })}>Open daily close</Btn>
      </div>
    );
  }
  return (
    <div className={"vd-pay" + (compact ? " is-compact" : "")}>
      <Seg size="sm" label="Payment method" value={method} onPick={(id) => setMethod(id as PayMethod)} items={METHODS} />
      <Act perm="payment" variant="primary" size={compact ? "sm" : "md"} onClick={() => takePayment(inv.id, method)}>Take {eur(inv.balance)}</Act>
    </div>
  );
}

export default function VisitDrawer() {
  const s = useDental();
  const id = s.ui.visitApptId;
  const a = apptOf(s, id);
  return (
    <Drawer open={!!a} onClose={() => openVisit(null)} width={640}
      title={a ? patientOf(s, a.patientId)?.name || "Visit" : "Visit"}
      sub={a ? a.id + ", " + (typeOf(s, a.typeId)?.name || "") + ", " + staffName(s, a.staffId) + ", " + surgery(a.surgeryId) + ", " + slotLabel(a) : undefined}
      actions={a ? <ApptChip status={a.status} /> : undefined}>
      {a && <Visit s={s} a={a} />}
    </Drawer>
  );
}

const STEPS: { id: string; label: string; done: (a: Appointment) => boolean }[] = [
  { id: "booked", label: "Booked", done: (a) => a.status !== "reserved" },
  { id: "in", label: "Checked in", done: (a) => ["arrived", "completed", "checked_out"].includes(a.status) },
  { id: "done", label: "Signed off", done: (a) => ["completed", "checked_out"].includes(a.status) },
  { id: "out", label: "Checked out", done: (a) => a.status === "checked_out" },
];

function Visit({ s, a }: { s: DentalState; a: Appointment }) {
  const type = typeOf(s, a.typeId);
  const cancelled = a.status === "cancelled" || a.status === "no_show";
  const inv = a.invoiceId ? s.invoices.find((x) => x.id === a.invoiceId) : undefined;
  const events = s.events.filter((e) => e.apptId === a.id).slice(0, 8);

  return (
    <div className="vd">
      {!cancelled && (
        <ol className="vd-steps" aria-label="Visit progress">
          {STEPS.map((st, i) => {
            const done = st.done(a);
            const paid = st.id === "out" && inv && inv.balance <= 0;
            return (
              <li key={st.id} className={done ? "is-done" : ""} style={{ ["--i" as string]: i }}>
                <span className="vd-step-dot">{done && <Gl d={G.tick} size={10} w={3} />}</span>
                <span>{st.label}{paid ? ", paid" : ""}</span>
              </li>
            );
          })}
        </ol>
      )}

      {a.note && <p className="vd-apptnote"><Gl d={G.doc} size={13} /> {a.note}</p>}

      {cancelled && <p className="vd-note">{a.status === "cancelled" ? "Cancelled" : "Did not attend"}{a.cancelReason ? ": " + a.cancelReason : ""}. Nothing to check.</p>}

      {a.status === "reserved" && <p className="vd-note">Reserved, waiting on the deposit. It becomes a booking, and counts in the diary, once that's paid.</p>}

      {a.status === "confirmed" && (
        <section className="vd-sec">
          <div className="vd-sec-head"><h3>Arrival</h3></div>
          <p className="vd-note">Not checked in yet. {a.start - 4 - s.clock.at > 20 ? "Checking in moves the demo clock forward to " + hhmm(a.start - 4) + "." : ""}</p>
          <Act perm="checkin" variant="primary" onClick={() => checkIn(a.id)}>Check in</Act>
        </section>
      )}

      {!cancelled && <Checklist s={s} a={a} />}
      {!cancelled && type && <Completion s={s} a={a} />}
      {(a.status === "completed" || a.status === "checked_out") && <Checkout s={s} a={a} />}
      {(a.status === "completed" || a.status === "checked_out") && <Recall s={s} a={a} />}

      <section className="vd-sec">
        <div className="vd-sec-head">
          <h3>What happened</h3>
          <button type="button" className="vd-link" onClick={() => { openVisit(null); openPatient(a.patientId); }}>Open patient</button>
        </div>
        {events.length === 0 ? <p className="vd-note">Nothing recorded on this visit yet.</p> : (
          <ul className="vd-events">
            {events.map((e) => (
              <li key={e.id}>
                <ActorFace name={e.agent ? e.actor + " agent" : e.actor} size={22} />
                <span>
                  <b>{e.title}</b>
                  <small>{e.actor}, {e.date === s.clock.date ? "today " : dayY(e.date, s.clock.date) + " "}{hhmm(e.at)}. {e.detail}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Checklist({ s, a }: { s: DentalState; a: Appointment }) {
  const sop = sopOf(s, a.sopId);
  const ver = sopVersion(s, a.sopId, a.sopVersion);
  const live = approvedVersion(s, a.sopId);
  const pending = sop?.versions.find((v) => v.status === "pending");
  if (!sop || !ver) {
    return (
      <section className="vd-sec">
        <div className="vd-sec-head"><h3>Procedure checklist</h3></div>
        <p className="vd-note">No SOP for {typeOf(s, a.typeId)?.short.toLowerCase() || "this visit"} yet, so there's nothing to tick. It's on the list to agree in discovery.</p>
      </section>
    );
  }
  const canWork = a.status === "arrived" || a.status === "completed";
  const req = ver.items.filter((i) => i.required);
  const doneReq = req.filter((i) => a.checklist[i.id]).length;
  return (
    <section className="vd-sec">
      <div className="vd-sec-head">
        <h3>{sop.id}, {sop.name}</h3>
        <Chip tone="accent">v{ver.v}</Chip>
        <span className="vd-meta">{doneReq} of {req.length} required done</span>
      </div>
      {live && live.v !== ver.v && (
        <p className="vd-version">This visit stays on v{ver.v}, the version it was booked on. Visits booked after the change use v{live.v}.</p>
      )}
      {pending && live?.v === ver.v && (
        <p className="vd-version">v{pending.v} is waiting for the owner's approval. This visit runs on v{ver.v} either way.</p>
      )}
      {!canWork && a.status === "checked_out" && <p className="vd-note">Checked out. The checklist is kept as it was.</p>}
      {!canWork && a.status !== "checked_out" && <p className="vd-note">Check the patient in to start the checklist.</p>}
      {STAGES.map((stg) => {
        const items = ver.items.filter((i) => i.stage === stg.id);
        if (!items.length) return null;
        return (
          <div key={stg.id} className="vd-stage">
            <h4>{stg.label}</h4>
            <ul className="vd-items">
              {items.map((it) => {
                const t = a.checklist[it.id];
                const gate = canTick(s, a, it);
                const off = !t && (!canWork || !gate.ok);
                return (
                  <li key={it.id} className={(t ? "is-done" : "") + (off ? " is-off" : "")}>
                    {t || canWork && gate.ok ? (
                      <Check checked={!!t} label={it.label} onChange={() => { if (!t) tickItem(a.id, it.id); }} />
                    ) : (
                      <span className="vd-lock" title={!canWork ? "Check the patient in first" : gate.why}><Gl d={G.lock} size={11} /></span>
                    )}
                    <span className="vd-item">
                      <b>{it.label}</b>
                      <small>
                        {ROLE_LABEL[it.role]}{it.required ? ", required" : ", optional"}
                        {t ? ". Done by " + staffName(s, t.by) + " at " + t.at : canWork ? (gate.ok ? ". Recorded against " + staffName(s, gate.by) : ". " + gate.why) : ""}
                      </small>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <p className="pr-fine">{sop.clinicalReview}</p>
    </section>
  );
}

function Completion({ s, a }: { s: DentalState; a: Appointment }) {
  const type = typeOf(s, a.typeId)!;
  const [lines, setLines] = useState<ServiceLine[]>(type.lines);
  useEffect(() => setLines(type.lines), [a.id, type.lines]);
  const gate = canComplete(s, a);
  const who = staffName(s, a.staffId);
  const clinicalOk = s.role === "owner" || can(s, "see:clinical").ok || roleDef(s.role).staffId === a.staffId;

  if (a.completion) {
    return (
      <section className="vd-sec">
        <div className="vd-sec-head"><h3>Clinical sign-off</h3><Chip tone="info">Signed</Chip></div>
        <p className="vd-note">Signed as clinically complete by {staffName(s, a.completion.by)} at {a.completion.at}. Clinical notes stay in Coincidental.</p>
        <Lines lines={a.completion.lines} />
      </section>
    );
  }
  if (a.status !== "arrived") {
    return (
      <section className="vd-sec is-quiet">
        <div className="vd-sec-head"><h3>Clinical sign-off</h3></div>
        <p className="vd-note">{who} signs the visit off once the patient is in the chair.</p>
      </section>
    );
  }
  const missing = type.lines.filter((l) => !lines.some((x) => x.code === l.code));
  return (
    <section className="vd-sec">
      <div className="vd-sec-head"><h3>Clinical sign-off</h3><span className="vd-meta">Only {who}</span></div>
      {!gate.ok ? (
        <div className="vd-refuse"><Gl d={G.lock} size={14} /><p>{gate.why} Owner approval is administrative and never stands in for a clinician's sign-off.</p></div>
      ) : (
        <>
          <p className="vd-note">Confirm what was done. Lines come from the appointment type; take off anything not done today.</p>
          {clinicalOk && (
            <ul className="vd-lines is-edit">
              {lines.map((l) => (
                <li key={l.code}>
                  <span>{l.label}</span>
                  <b className="pr-num">{eur(l.amount)}</b>
                  <button type="button" className="vd-x" aria-label={"Remove " + l.label} onClick={() => setLines((ls) => ls.filter((x) => x.code !== l.code))} disabled={lines.length === 1}>
                    <Gl d={G.cross} size={11} w={2.4} />
                  </button>
                </li>
              ))}
              {missing.map((l) => (
                <li key={l.code} className="is-add">
                  <span>{l.label}</span>
                  <b className="pr-num">{eur(l.amount)}</b>
                  <button type="button" className="vd-x" aria-label={"Add " + l.label} onClick={() => setLines((ls) => type.lines.filter((x) => ls.some((y) => y.code === x.code) || x.code === l.code))}>
                    <Gl d={G.plus} size={11} w={2.4} />
                  </button>
                </li>
              ))}
              <li className="is-total"><span>Total</span><b className="pr-num">{eur(lines.reduce((t, l) => t + l.amount, 0))}</b><span /></li>
            </ul>
          )}
          <div className="vd-row">
            <Btn variant="primary" onClick={() => completeVisit(a.id, lines)} disabled={!lines.length}>Sign as clinically complete</Btn>
          </div>
        </>
      )}
    </section>
  );
}

function Lines({ lines, deposit, balance, depositId }: { lines: ServiceLine[]; deposit?: number; balance?: number; depositId?: string }) {
  const total = lines.reduce((t, l) => t + l.amount, 0);
  return (
    <ul className="vd-lines">
      {lines.map((l) => <li key={l.code}><span>{l.label}</span><b className="pr-num">{eur(l.amount)}</b></li>)}
      <li className="is-total"><span>Total</span><b className="pr-num">{eur(total)}</b></li>
      {deposit !== undefined && deposit > 0 && <li className="is-credit"><span>Deposit {depositId || ""}, applied once</span><b className="pr-num">{eur(-deposit)}</b></li>}
      {balance !== undefined && <li className="is-total"><span>To pay</span><b className="pr-num">{eur(balance)}</b></li>}
    </ul>
  );
}

function Checkout({ s, a }: { s: DentalState; a: Appointment }) {
  const inv = a.invoiceId ? s.invoices.find((x) => x.id === a.invoiceId) : undefined;
  const dep = s.deposits.find((d) => d.apptId === a.id);
  if (!inv) {
    const total = (a.completion?.lines || []).reduce((t, l) => t + l.amount, 0);
    const credit = dep && dep.status === "paid" ? Math.min(dep.amount, total) : 0;
    return (
      <section className="vd-sec">
        <div className="vd-sec-head"><h3>Checkout</h3></div>
        <p className="vd-note">One invoice from the signed-off lines{credit ? ", with the " + eur(credit) + " deposit (" + dep!.id + ") taken off once" : ""}. {eur(total - credit)} to pay.</p>
        <Act perm="checkout" variant="primary" onClick={() => checkout(a.id)}>Check out and invoice</Act>
      </section>
    );
  }
  return (
    <section className="vd-sec">
      <div className="vd-sec-head"><h3>{inv.id}</h3><Chip tone={inv.balance > 0 ? "warn" : "ok"}>{inv.balance > 0 ? eur(inv.balance) + " to pay" : "Paid"}</Chip>
        <span className="vd-meta">Checked out {a.checkoutAt}</span></div>
      <Lines lines={inv.lines} deposit={inv.depositApplied} balance={inv.balance} depositId={dep?.id} />
      <TakePayment invoiceId={inv.id} />
      <Simulated>Payments are simulated. No card or terminal is charged.</Simulated>
    </section>
  );
}

function Recall({ s, a }: { s: DentalState; a: Appointment }) {
  const [months, setMonths] = useState(6);
  const rc = s.recalls.find((r) => r.apptId === a.id);
  const rv = s.reviews.find((r) => r.apptId === a.id);
  const p = patientOf(s, a.patientId);
  const mine = roleDef(s.role).staffId === a.staffId;
  const growth = () => { openVisit(null); openPage("Growth", { growth: "recalls" }); };
  if (rc) {
    return (
      <section className="vd-sec">
        <div className="vd-sec-head"><h3>Recall and review</h3><button type="button" className="vd-link" onClick={growth}>Open in Growth</button></div>
        <div className="vd-recall">
          <div>
            <b>{rc.id}: due {dayY(rc.due, s.clock.date)}, {rc.interval}</b>
            <small>Set by {staffName(s, rc.setBy)}. {rc.status === "held" ? "Held: " + rc.holdReason : "Ready for a reminder by " + rc.channel + " when it falls due."}</small>
          </div>
          <Chip tone={rc.status === "held" ? "warn" : "ok"}>{rc.status === "held" ? "Held" : rc.status}</Chip>
        </div>
        {rv && (
          <div className="vd-recall">
            <div>
              <b>{rv.id}: review request</b>
              <small>{rv.status === "held" ? rv.holdReason : rv.status === "drafted" ? "Drafted. Waits for approval in Growth; nothing goes out by itself." : "Status: " + rv.status + "."}</small>
            </div>
            <Chip tone={rv.status === "held" ? "warn" : "accent"}>{rv.status === "held" ? "Held" : rv.status === "drafted" ? "Drafted" : rv.status}</Chip>
          </div>
        )}
        {p && (p.prefs.care === null || p.prefs.marketing === null) && (
          <p className="vd-note">{p.name.split(" ")[0]}'s contact preferences aren't recorded yet. Ask at the desk and save them on the patient; the holds lift by themselves.</p>
        )}
      </section>
    );
  }
  return (
    <section className="vd-sec">
      <div className="vd-sec-head"><h3>Recall</h3><span className="vd-meta">Set by {staffName(s, a.staffId)}</span></div>
      {mine ? (
        <>
          <p className="vd-note">Pick the interval. It creates the recall and a review request, held until the patient's preferences allow them.</p>
          <div className="vd-row">
            <Seg size="sm" label="Recall interval" value={String(months)} onPick={(id) => setMonths(Number(id))} items={INTERVALS.map((m) => ({ id: String(m), label: m + " mo" }))} />
            <Act perm="recall:set" variant="primary" size="sm" onClick={() => setRecall(a.id, months)}>Set recall</Act>
          </div>
        </>
      ) : (
        <p className="vd-note">{staffName(s, a.staffId)} sets the recall interval from the chair. It shows here once set.</p>
      )}
    </section>
  );
}
