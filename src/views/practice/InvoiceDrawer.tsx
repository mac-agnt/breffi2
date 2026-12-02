import { useState } from "react";
import { Btn, Chip, Drawer, Seg } from "../../components/ui";
import { useDental, openInvoice, openPatient, openVisit, setUi, takePayment } from "../../logic/dental/store";
import { canOpen } from "../../logic/dental/roles";
import { eur, fmtDay, hhmm } from "../../logic/dental/format";
import type { PayMethod } from "../../logic/dental/types";
import { Act, Fig, Simulated } from "./common";
import { invTone, paidOf, patientLabel } from "./Finance";
import "../../styles/practice-finance.css";

/* One invoice: its lines, the deposit applied once, every payment against it, the balance and
   one way to take it. A receipt already taken but not yet posted blocks a second charge. */

const TAKE: { id: PayMethod; label: string }[] = [
  { id: "card (POS)", label: "Card" },
  { id: "cash", label: "Cash" },
  { id: "payment link", label: "Payment link" },
];

export default function InvoiceDrawer() {
  const s = useDental();
  const [method, setMethod] = useState<PayMethod>("card (POS)");
  const inv = s.invoices.find((x) => x.id === s.ui.invoiceId);
  if (!inv) return null;
  const accountant = s.role === "accountant";
  const deposit = s.deposits.find((d) => d.appliedTo === inv.id);
  const pays = s.payments.filter((p) => inv.payments.includes(p.id));
  const pending = s.payments.filter((p) => p.invoiceId === inv.id && !p.posted);
  const appt = s.appointments.find((a) => a.id === inv.apptId);
  const close = () => openInvoice(null);
  const label = TAKE.find((t) => t.id === method)?.label.toLowerCase() || method;

  return (
    <Drawer open onClose={close} title={inv.id} width={560}
      sub={patientLabel(s, inv.patientId) + ", " + fmtDay(inv.date) + (appt ? ", " + appt.id : "")}
      actions={<Chip tone={invTone(inv)}>{inv.status === "paid" ? "Paid" : inv.status === "part paid" ? "Part paid" : "Issued"}</Chip>}>
      <section className="fi-d-sec">
        <h3>Lines</h3>
        <div className="fi-lines">
          {inv.lines.map((l, i) => (
            <div key={l.code + i} className="fi-line">
              <span className="fi-dim pr-num">{accountant ? "Line " + (i + 1) : l.code}</span>
              <span>{accountant ? "Service" : l.label}</span>
              <b className="pr-num">{eur(l.amount, true)}</b>
            </div>
          ))}
          <div className="fi-line is-total"><span /><span>Total</span><b className="pr-num">{eur(inv.total, true)}</b></div>
          {inv.depositApplied > 0 && (
            <div className="fi-line"><span /><span>Deposit {deposit ? deposit.id : ""} applied once</span><b className="pr-num">{eur(-inv.depositApplied, true)}</b></div>
          )}
          {pays.map((p) => (
            <div key={p.id} className="fi-line">
              <span className="fi-dim pr-num">{p.id}</span>
              <span>{p.method}, {p.ref}, {fmtDay(p.date)} {hhmm(p.at)}</span>
              <b className="pr-num">{eur(-p.amount, true)}</b>
            </div>
          ))}
          {inv.status === "part paid" && pays.length === 0 && paidOf(inv) > 0 && (
            <div className="fi-line"><span /><span>Paid before Pulse (from the previous system)</span><b className="pr-num">{eur(-paidOf(inv), true)}</b></div>
          )}
        </div>
        {accountant && <p className="pr-fine">Treatment detail is hidden in the accountant preview.</p>}
      </section>

      <div className="fi-balance">
        <Fig label="Balance" value={eur(inv.balance, true)} tone={inv.balance ? "warn" : "ok"} note={inv.balance ? "Owed by the patient" : "Paid in full. Nothing more to take."} />
      </div>

      {pending.map((p) => (
        <div key={p.id} className="fi-alert is-warn">
          <div>
            <b>{p.ref}: {eur(p.amount)} {p.method} taken {fmtDay(p.date)}, not posted</b>
            <p>This balance is already paid on paper. Post the receipt from the daily close rather than taking it twice.</p>
          </div>
          <Btn size="sm" onClick={() => { close(); setUi({ finance: "close" }); }}>Open the close</Btn>
        </div>
      ))}

      {inv.balance > 0 && pending.length === 0 && (
        <section className="fi-d-sec">
          <h3>Take payment</h3>
          <div className="fi-take">
            <Seg size="sm" label="Payment method" value={method} onPick={(id) => setMethod(id as PayMethod)} items={TAKE.map((t) => ({ id: t.id, label: t.label }))} />
            <Act perm="payment" variant="primary" onClick={() => takePayment(inv.id, method)}>Take {eur(inv.balance)} by {label}</Act>
          </div>
          <Simulated>No card is charged and no link is sent. The payment is recorded once; a second press does nothing.</Simulated>
        </section>
      )}

      {!accountant && (
        <div className="fi-d-links">
          {appt && <Btn size="sm" onClick={() => { close(); openVisit(appt.id); }}>Open the visit</Btn>}
          {canOpen(s.role, "Patients") && <Btn size="sm" variant="ghost" onClick={() => { close(); openPatient(inv.patientId); }}>Open the patient</Btn>}
        </div>
      )}
    </Drawer>
  );
}
