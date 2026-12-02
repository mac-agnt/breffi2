import { useState, type CSSProperties } from "react";
import { Btn, Card, Chip, PageHead, SectionHead, Seg, type Tone } from "../../components/ui";
import { useDental, setUi, openInvoice, postMissingReceipt, ledgerFor, observedTotal, ledgerCsv, recordExport, patientOf } from "../../logic/dental/store";
import { can } from "../../logic/dental/roles";
import { addDays, eur, fmtDay, hhmm, plural } from "../../logic/dental/format";
import type { DailyClose, DentalState, Invoice, Payment, PayMethod } from "../../logic/dental/types";
import { Act, Fig, Gl, G, Page, Proposal, Simulated } from "./common";
import "../../styles/practice-finance.css";

/* Practice › Finance. Collections, not profit: what came in today, what is owed, and the
   daily close that ties the tills to the ledger, with the accountant's export. */

type Tab = DentalState["ui"]["finance"];
const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "payments", label: "Payments" },
  { id: "invoices", label: "Invoices and balances" },
  { id: "close", label: "Daily close" },
  { id: "export", label: "Export" },
];
export const METHODS: { id: PayMethod; label: string; key: keyof DailyClose["observed"] }[] = [
  { id: "card (POS)", label: "Card terminal", key: "card" },
  { id: "cash", label: "Cash", key: "cash" },
  { id: "payment link", label: "Payment links", key: "links" },
  { id: "third-party finance", label: "Finance settlements", key: "finance" },
];

/** Patient as the role may see them: the accountant gets initials and the id only. */
export function patientLabel(s: DentalState, id?: string) {
  const p = patientOf(s, id);
  if (!p) return id || "No patient";
  if (s.role !== "accountant") return p.name;
  return p.name.split(/\s+/).map((w) => w[0]).join(".").toUpperCase() + "., " + p.id;
}
export const paidOf = (inv: Invoice) => inv.total - inv.depositApplied - inv.balance;
export function invTone(inv: Invoice): Tone {
  return inv.status === "paid" ? "ok" : inv.status === "part paid" ? "warn" : "neutral";
}
const sum = (xs: { amount: number }[]) => xs.reduce((t, x) => t + x.amount, 0);

function PayRow({ p, i }: { p: Payment; i: number }) {
  const s = useDental();
  return (
    <div className="ui-tr" style={{ "--i": i } as CSSProperties}>
      <span className="ui-td pr-num">{hhmm(p.at)}</span>
      <span className="ui-td"><b className="fi-id">{p.id}</b></span>
      <span className="ui-td">{p.method}</span>
      <span className="ui-td fi-dim">{p.ref}</span>
      <span className="ui-td">{patientLabel(s, p.patientId)}</span>
      <span className="ui-td">
        {p.invoiceId ? <button type="button" className="fi-link" onClick={() => openInvoice(p.invoiceId!)}>{p.invoiceId}</button> : <span className="fi-dim">{p.depositId ? "Deposit " + p.depositId : p.note || ""}</span>}
      </span>
      <span className="ui-td is-num">{eur(p.amount, true)}</span>
      <span className="ui-td is-end">{p.posted ? <Chip tone="ok">Posted</Chip> : <Chip tone="warn">Not posted</Chip>}</span>
    </div>
  );
}
const PAY_COLS = "56px 86px minmax(0,1.1fr) minmax(0,.9fr) minmax(0,1.2fr) minmax(0,1fr) 84px 96px";

function Today() {
  const s = useDental();
  const day = s.clock.date;
  const todays = s.payments.filter((p) => p.date === day).sort((a, b) => a.at - b.at);
  const posted = todays.filter((p) => p.posted);
  const deposits = posted.filter((p) => p.depositId);
  const unposted = s.payments.filter((p) => !p.posted);
  const raised = s.invoices.filter((i) => i.date === day);
  const owing = s.invoices.filter((i) => i.balance > 0);
  return (
    <>
      <div className="ui-grid is-4 fi-figs">
        <Card><Fig label="Collected today" value={eur(sum(posted))} note={plural(posted.length, "payment") + " posted, to " + hhmm(s.clock.at)} /></Card>
        <Card><Fig label="Deposits taken today" value={eur(sum(deposits))} note={deposits.length ? plural(deposits.length, "deposit") : "None yet today"} /></Card>
        <Card><Fig label="Not posted" value={eur(sum(unposted))} tone={unposted.length ? "warn" : "ok"} note={unposted.length ? plural(unposted.length, "receipt") + " outside the ledger" : "Everything is in the ledger"} /></Card>
        <Card><Fig label="Owed to the practice" value={eur(sum(owing.map((i) => ({ amount: i.balance }))))} note={plural(owing.length, "invoice") + " with a balance"} /></Card>
      </div>

      <div className="fi-split">
        <Card title="Today by method" meta="Posted payments only">
          <div className="fi-methods">
            {METHODS.map((m) => {
              const xs = posted.filter((p) => p.method === m.id);
              return (
                <div key={m.id} className="fi-method">
                  <span>{m.label}</span>
                  <span className="fi-dim">{xs.length ? plural(xs.length, "payment") : "None"}</span>
                  <b className="pr-num">{eur(sum(xs))}</b>
                </div>
              );
            })}
            <div className="fi-method is-total">
              <span>Total</span>
              <span />
              <b className="pr-num">{eur(sum(posted))}</b>
            </div>
          </div>
        </Card>
        <Card title="Needs a look" meta={unposted.length ? "Receipts taken but not in the ledger" : "Nothing outside the ledger"}>
          {unposted.length ? (
            unposted.map((p) => (
              <div key={p.id} className="fi-alert">
                <div>
                  <b>{p.ref}, {eur(p.amount)} {p.method}</b>
                  <p>{fmtDay(p.date)}, {hhmm(p.at)}. {patientLabel(s, p.patientId)}{p.invoiceId ? ", " + p.invoiceId : ""}. {p.note}</p>
                </div>
                <Btn size="sm" onClick={() => setUi({ finance: "close" })}>Open the close</Btn>
              </div>
            ))
          ) : (
            <p className="fi-dim fi-pad">Every receipt is posted.</p>
          )}
          {raised.filter((i) => i.balance > 0).map((inv) => (
            <div key={inv.id} className="fi-alert">
              <div>
                <b>{inv.id} raised today with {eur(inv.balance)} to pay</b>
                <p>{patientLabel(s, inv.patientId)}</p>
              </div>
              <Btn size="sm" onClick={() => openInvoice(inv.id)}>Open</Btn>
            </div>
          ))}
        </Card>
      </div>

      <SectionHead title="Payments today" meta={fmtDay(day) + ", " + plural(todays.length, "payment")} />
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": PAY_COLS } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Time</span><span className="ui-td">Payment</span><span className="ui-td">Method</span><span className="ui-td">Reference</span>
            <span className="ui-td">Patient</span><span className="ui-td">For</span><span className="ui-td is-num">Amount</span><span className="ui-td is-end">Ledger</span>
          </div>
          {todays.map((p, i) => <PayRow key={p.id} p={p} i={i} />)}
          {todays.length === 0 && <div className="ui-tr"><span className="ui-td fi-dim">No payments yet today.</span></div>}
        </div>
      </Card>
      <Simulated>Card terminal, payment links and finance settlements are simulated. No real money moves.</Simulated>
    </>
  );
}

/* ── payments ledger ─────────────────────────────────────────────────────── */

const PAY_ALL_COLS = "112px 86px minmax(0,1fr) minmax(0,.9fr) minmax(0,1.2fr) minmax(0,1fr) 84px 96px";

function Payments() {
  const s = useDental();
  const days = Array.from(new Set(s.payments.map((p) => p.date))).sort((a, b) => b.localeCompare(a));
  const [day, setDay] = useState<string>(days.includes(s.clock.date) ? s.clock.date : days[0] || "all");
  const rows = s.payments
    .filter((p) => day === "all" || p.date === day)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const posted = rows.filter((p) => p.posted);
  const unposted = rows.filter((p) => !p.posted);
  const deposits = posted.filter((p) => p.depositId);
  const scope = day === "all" ? "every day in the demo" : day === s.clock.date ? "today, to " + hhmm(s.clock.at) : fmtDay(day);
  return (
    <>
      <SectionHead title="Payments ledger" meta={plural(rows.length, "payment") + ", " + scope}
        actions={<Seg size="sm" label="Day" value={day} onPick={setDay}
          items={days.slice(0, 4).map((d) => ({ id: d, label: d === s.clock.date ? "Today" : fmtDay(d) })).concat([{ id: "all", label: "All" }])} />} />
      <div className="ui-grid is-4 fi-figs">
        <Card><Fig label="In the ledger" value={eur(sum(posted))} note={plural(posted.length, "payment") + " posted"} /></Card>
        <Card><Fig label="Deposits" value={eur(sum(deposits))} note={deposits.length ? "Held until checkout, then applied once" : "None in this period"} /></Card>
        <Card><Fig label="Not posted" value={eur(sum(unposted))} tone={unposted.length ? "warn" : "ok"} note={unposted.length ? plural(unposted.length, "receipt") + " to post at the close" : "Everything is in the ledger"} /></Card>
        <Card><Fig label="Largest method" value={(() => { const top = METHODS.map((m) => ({ m, v: sum(posted.filter((p) => p.method === m.id)) })).sort((a, b) => b.v - a.v)[0]; return top && top.v ? top.m.label : "None"; })()} note="By value, posted only" /></Card>
      </div>

      <div className="fi-split is-pay">
        <Card title="By method" meta="Posted payments only">
          <div className="fi-methods">
            {METHODS.map((m) => {
              const xs = posted.filter((p) => p.method === m.id);
              return (
                <div key={m.id} className="fi-method">
                  <span>{m.label}</span>
                  <span className="fi-dim">{xs.length ? plural(xs.length, "payment") : "None"}</span>
                  <b className="pr-num">{eur(sum(xs))}</b>
                </div>
              );
            })}
            <div className="fi-method is-total">
              <span>Total</span>
              <span />
              <b className="pr-num">{eur(sum(posted))}</b>
            </div>
          </div>
        </Card>
        <Card title="How the ledger works">
          <ul className="fi-notes">
            <li>Every receipt links to its patient and to the invoice or deposit it paid.</li>
            <li>A deposit is an advance payment. Checkout applies it to the invoice once, so it never counts twice.</li>
            <li>A receipt taken but not entered shows as not posted until the daily close posts it.</li>
            <li>Card numbers are never stored here.</li>
          </ul>
          {unposted.length > 0 && (
            <div className="fi-row-end"><Btn size="sm" onClick={() => setUi({ finance: "close" })}>Open the daily close</Btn></div>
          )}
        </Card>
      </div>

      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": PAY_ALL_COLS } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">When</span><span className="ui-td">Payment</span><span className="ui-td">Method</span><span className="ui-td">Reference</span>
            <span className="ui-td">Patient</span><span className="ui-td">For</span><span className="ui-td is-num">Amount</span><span className="ui-td is-end">Ledger</span>
          </div>
          {rows.map((p, i) => (
            <div key={p.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
              <span className="ui-td pr-num">{p.date === s.clock.date ? "Today" : fmtDay(p.date)}, {hhmm(p.at)}</span>
              <span className="ui-td"><b className="fi-id">{p.id}</b></span>
              <span className="ui-td">{p.method}</span>
              <span className="ui-td fi-dim">{p.ref}</span>
              <span className="ui-td">{patientLabel(s, p.patientId)}</span>
              <span className="ui-td">
                {p.invoiceId ? <button type="button" className="fi-link" onClick={() => openInvoice(p.invoiceId!)}>{p.invoiceId}</button> : <span className="fi-dim">{p.depositId ? "Deposit " + p.depositId : p.note || ""}</span>}
              </span>
              <span className="ui-td is-num">{eur(p.amount, true)}</span>
              <span className="ui-td is-end">{p.posted ? <Chip tone="ok">Posted</Chip> : <Chip tone="warn">Not posted</Chip>}</span>
            </div>
          ))}
          {rows.length === 0 && <div className="ui-tr"><span className="ui-td fi-dim">No payments on this day.</span></div>}
        </div>
      </Card>
      <Simulated>Card terminal, payment links and finance settlements are simulated. No real money moves.</Simulated>
    </>
  );
}

function Invoices() {
  const s = useDental();
  const [filter, setFilter] = useState<"owing" | "all" | "paid">("owing");
  const list = s.invoices
    .filter((i) => (filter === "all" ? true : filter === "owing" ? i.balance > 0 : i.balance === 0))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const owing = s.invoices.filter((i) => i.balance > 0);
  const waiting = s.deposits.filter((d) => d.status === "requested");
  const cols = "96px minmax(0,1.3fr) 96px 80px 84px 74px 84px 104px";
  return (
    <>
      <SectionHead title="Invoices" meta={plural(owing.length, "invoice") + " owing " + eur(sum(owing.map((i) => ({ amount: i.balance }))))}
        actions={<Seg size="sm" label="Show" value={filter} onPick={(id) => setFilter(id as typeof filter)}
          items={[{ id: "owing", label: "Owing", count: owing.length }, { id: "paid", label: "Paid" }, { id: "all", label: "All" }]} />} />
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": cols } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Invoice</span><span className="ui-td">Patient</span><span className="ui-td">Date</span><span className="ui-td is-num">Total</span>
            <span className="ui-td is-num">Deposit</span><span className="ui-td is-num">Paid</span><span className="ui-td is-num">Balance</span><span className="ui-td is-end">Status</span>
          </div>
          {list.map((inv, i) => (
            <div key={inv.id} className="ui-tr is-click" style={{ "--i": i } as CSSProperties} role="button" tabIndex={0}
              onClick={() => openInvoice(inv.id)} onKeyDown={(e) => { if (e.key === "Enter") openInvoice(inv.id); }}>
              <span className="ui-td"><b className="fi-id">{inv.id}</b></span>
              <span className="ui-td">{patientLabel(s, inv.patientId)}</span>
              <span className="ui-td">{fmtDay(inv.date)}</span>
              <span className="ui-td is-num">{eur(inv.total)}</span>
              <span className="ui-td is-num">{inv.depositApplied ? eur(inv.depositApplied) : "None"}</span>
              <span className="ui-td is-num">{eur(paidOf(inv))}</span>
              <span className={"ui-td is-num" + (inv.balance ? " fi-owing" : "")}>{eur(inv.balance)}</span>
              <span className="ui-td is-end"><Chip tone={invTone(inv)}>{inv.status === "paid" ? "Paid" : inv.status === "part paid" ? "Part paid" : "Issued"}</Chip></span>
            </div>
          ))}
          {list.length === 0 && <div className="ui-tr"><span className="ui-td fi-dim">{filter === "owing" ? "Nothing owing. Every invoice is paid." : "No invoices here."}</span></div>}
        </div>
      </Card>

      <SectionHead title="Deposits" meta={waiting.length ? plural(waiting.length, "deposit") + " not paid yet; those slots are reserved, not booked" : "Every requested deposit is paid"} />
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": "92px minmax(0,1.2fr) minmax(0,1.2fr) 70px minmax(0,1fr) 110px" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Deposit</span><span className="ui-td">Patient</span><span className="ui-td">Appointment</span><span className="ui-td is-num">Amount</span>
            <span className="ui-td">Method</span><span className="ui-td is-end">Status</span>
          </div>
          {s.deposits.slice().sort((a, b) => (a.status === "requested" ? 0 : 1) - (b.status === "requested" ? 0 : 1) || b.id.localeCompare(a.id)).slice(0, 14).map((d, i) => {
            const a = s.appointments.find((x) => x.id === d.apptId);
            return (
              <div key={d.id} className="ui-tr" style={{ "--i": i } as CSSProperties}>
                <span className="ui-td"><b className="fi-id">{d.id}</b></span>
                <span className="ui-td">{patientLabel(s, d.patientId)}</span>
                <span className="ui-td">{a ? fmtDay(a.date) + ", " + hhmm(a.start) + " (" + a.id + ")" : d.apptId}</span>
                <span className="ui-td is-num">{eur(d.amount)}</span>
                <span className="ui-td">{d.method}</span>
                <span className="ui-td is-end">
                  <Chip tone={d.status === "requested" ? "warn" : d.status === "applied" ? "neutral" : "ok"}>
                    {d.status === "requested" ? "Awaiting" : d.status === "applied" ? "Applied to " + d.appliedTo : "Paid"}
                  </Chip>
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}

function ExportCard() {
  const s = useDental();
  const end = "2026-11-27";
  const [from, setFrom] = useState(addDays(end, -4));
  const [to, setTo] = useState(end);
  const ok = !!from && !!to && from <= to;
  const out = ok ? ledgerCsv(s, from, to) : { csv: "", rows: 0, total: 0 };
  const allowed = can(s, "export").ok;
  const quick = [
    { label: "Fri 27 Nov", f: end, t: end },
    { label: "Week to Fri 27 Nov", f: addDays(end, -4), t: end },
    { label: "Today so far", f: s.clock.date, t: s.clock.date },
  ];
  const download = () => {
    if (!ok || !allowed) return;
    const url = URL.createObjectURL(new Blob([out.csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledger-" + from + (from === to ? "" : "-to-" + to) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    recordExport(from, to, out.rows);
  };
  const preview = out.csv.split("\n").slice(1, 6);
  return (
    <Card title="Export for the accountant" meta="Posted ledger lines inside the period you pick. Nothing outside it goes in the file.">
      <div className="fi-quick">
        {quick.map((q) => (
          <Btn key={q.label} size="sm" on={from === q.f && to === q.t} onClick={() => { setFrom(q.f); setTo(q.t); }}>{q.label}</Btn>
        ))}
      </div>
      <div className="pr-fields fi-dates">
        <label className="pr-field"><span>From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="pr-field"><span>To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          {!ok && <small className="is-bad">The start has to be on or before the end.</small>}</label>
      </div>
      {ok && (
        <div className="fi-export">
          <p>
            <b>{plural(out.rows, "line")}, {eur(out.total, true)}</b> posted {from === to ? "on " + fmtDay(from) : "from " + fmtDay(from) + " to " + fmtDay(to)}. Only this period is exported.
          </p>
          {preview.length > 0 && (
            <pre className="fi-csv" aria-label="First lines of the file">{"date,time,payment_id,method,reference,invoice,amount_eur\n" + preview.join("\n") + (out.rows > 5 ? "\n…" + (out.rows - 5) + " more" : "")}</pre>
          )}
        </div>
      )}
      <div className="fi-row-end">
        <Act perm="export" variant="primary" disabled={!ok || out.rows === 0} onClick={download} icon={<Gl d={G.download} size={13} />}>Download CSV</Act>
      </div>
      <Simulated>The file downloads in this browser. Nothing is sent to an accounting package from this demo.</Simulated>
    </Card>
  );
}

/* ── export ──────────────────────────────────────────────────────────────── */

const CSV_COLS: [string, string][] = [
  ["date", "The day the payment was taken"],
  ["time", "When it was taken, 24 hour"],
  ["payment_id", "The ledger line, for queries"],
  ["method", "Card terminal, cash, payment link or finance settlement"],
  ["reference", "Terminal batch, receipt or provider reference"],
  ["invoice", "The invoice it paid, when there is one"],
  ["amount_eur", "Euro, two decimals"],
];

function ExportTab() {
  const s = useDental();
  const past = s.events.filter((e) => /ledger exported/i.test(e.title));
  return (
    <div className="fi-split is-export">
      <ExportCard />
      <div className="fi-stack">
        <Card title="What the accountant gets" meta="Financial columns only">
          <ul className="fi-cols">
            {CSV_COLS.map(([c, d]) => (
              <li key={c}><code>{c}</code><span>{d}</span></li>
            ))}
          </ul>
          <p className="fi-body fi-gap">No patient names, contact details or clinical notes go in the file. Only posted lines count, so a receipt waiting at the daily close stays out until it is posted.</p>
          {s.closes.some((c) => c.status !== "reconciled") && (
            <div className="fi-row-end"><Btn size="sm" onClick={() => setUi({ finance: "close" })}>Open the daily close</Btn></div>
          )}
        </Card>
        <Card title="Exports" meta={past.length ? plural(past.length, "export") + " this session" : "None yet this session"}>
          {past.length ? (
            <ul className="fi-audit is-tight">
              {past.map((e) => (
                <li key={e.id}>
                  <span className="fi-dim pr-num">{fmtDay(e.date)}, {hhmm(e.at)}</span>
                  <div><b>{e.detail}</b><small>{e.actor}</small></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="fi-dim fi-pad">Each download is recorded here and on the close's audit trail.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Close() {
  const s = useDental();
  const c = s.closes[0];
  const [openId, setOpenId] = useState(c?.id);
  const close = s.closes.find((x) => x.id === openId) || c;
  if (!close) return <p className="fi-dim">No closes to review.</p>;
  const ledger = ledgerFor(s, close.date);
  const observed = observedTotal(close);
  const inLedger = sum(ledger);
  const variance = observed - inLedger;
  const receipt = s.payments.find((p) => p.receipt === close.missingReceipt);
  const proposal = s.actions.find((a) => a.kind === "post-receipt" && a.ref === close.id);
  const audit = s.events.filter((e) => e.ref === close.id || (e.kind === "kpi" && e.ref === "collected") || e.title.includes(close.missingReceipt) || /exported/i.test(e.title));
  const accountant = s.role === "accountant";
  const done = close.status === "reconciled";
  return (
    <>
      {s.closes.length > 1 && (
        <Seg size="sm" label="Close" value={close.id} onPick={setOpenId} items={s.closes.map((x) => ({ id: x.id, label: fmtDay(x.date) }))} />
      )}
      <div className="fi-split is-close">
        <Card title={"Close for " + fmtDay(close.date) + ", cut-off " + close.cutoff} meta={close.id}
          actions={<Chip tone={done ? "ok" : "warn"}>{done ? "Reconciled" : "Variance " + eur(variance)}</Chip>}>
          <div className="ui-table fi-recon" style={{ "--cols": "minmax(0,1.4fr) 90px 90px 90px" } as CSSProperties}>
            <div className="ui-tr is-head">
              <span className="ui-td">Method</span><span className="ui-td is-num">Counted</span><span className="ui-td is-num">Ledger</span><span className="ui-td is-num">Gap</span>
            </div>
            {METHODS.map((m) => {
              const l = sum(ledger.filter((p) => p.method === m.id));
              const o = close.observed[m.key];
              return (
                <div key={m.id} className="ui-tr">
                  <span className="ui-td">{m.label}</span>
                  <span className="ui-td is-num">{eur(o)}</span>
                  <span className="ui-td is-num">{eur(l)}</span>
                  <span className={"ui-td is-num" + (o - l ? " fi-owing" : "")}>{eur(o - l)}</span>
                </div>
              );
            })}
            <div className="ui-tr fi-total">
              <span className="ui-td">Total</span>
              <span className="ui-td is-num">{eur(observed)}</span>
              <span className="ui-td is-num">{eur(inLedger)}</span>
              <span className={"ui-td is-num" + (variance ? " fi-owing" : " fi-zero")}>{eur(variance)}</span>
            </div>
          </div>
          {done && close.reconciledAt && (
            <p className="fi-done"><Gl d={G.tick} size={13} w={2.4} /> Reconciled at {close.reconciledAt} by {s.staff.find((x) => x.id === close.reconciledBy)?.name || close.reconciledBy}. Variance {eur(0)}.</p>
          )}
        </Card>

        <Card title="Evidence" meta={plural(close.evidence.length, "item")}>
          <ul className="fi-evidence">
            {close.evidence.map((e) => (
              <li key={e.id}>
                <Gl d={G.doc} size={14} />
                <div>
                  <b>{e.label}</b>
                  <small>{e.by}, {e.at}</small>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SectionHead title="The gap" meta={done ? "Closed" : eur(variance) + " counted but not in the ledger"} />
      <div className="fi-split">
        {accountant || !proposal ? (
          <Card title="What the Finance & Close agent found">
            <p className="fi-body">Receipt {close.missingReceipt}, {eur(receipt?.amount || 0)} cash, was taken on {fmtDay(close.date)} but never entered. The owner or the practice manager posts it once; no new charge is made.</p>
          </Card>
        ) : (
          <Proposal action={proposal} />
        )}
        <Card title={"Receipt " + close.missingReceipt} meta={receipt ? fmtDay(receipt.date) + ", " + hhmm(receipt.at) : ""}
          actions={receipt && <Chip tone={receipt.posted ? "ok" : "warn"}>{receipt.posted ? "Posted" : "Not posted"}</Chip>}>
          {receipt && (
            <dl className="fi-facts">
              <div><dt>Amount</dt><dd>{eur(receipt.amount, true)} {receipt.method}</dd></div>
              <div><dt>Patient</dt><dd>{patientLabel(s, receipt.patientId)}</dd></div>
              <div><dt>Invoice</dt><dd>{receipt.invoiceId ? <button type="button" className="fi-link" onClick={() => openInvoice(receipt.invoiceId!)}>{receipt.invoiceId}</button> : "None"}</dd></div>
              <div><dt>Note</dt><dd>{receipt.note}</dd></div>
            </dl>
          )}
          <div className="fi-row-end">
            <Act perm="close:reconcile" variant={receipt?.posted ? "secondary" : "primary"} disabled={!receipt || receipt.posted} onClick={() => postMissingReceipt(close.id)}>
              {receipt?.posted ? "Posted once" : "Post " + close.missingReceipt + " to the ledger"}
            </Act>
          </div>
          <p className="pr-fine">Posts the existing receipt once. Pressing again changes nothing.</p>
        </Card>
      </div>

      <SectionHead title="Export" meta="For the accountant" />
      <Card>
        <div className="fi-alert is-plain">
          <div>
            <b>Posted ledger lines for any period, as a CSV</b>
            <p>{done ? "Friday is reconciled, so the file now carries every receipt." : "Post the missing receipt first and Friday's file carries every receipt."}</p>
          </div>
          <Btn size="sm" onClick={() => setUi({ finance: "export" })} icon={<Gl d={G.download} size={13} />}>Open export</Btn>
        </div>
      </Card>

      <SectionHead title="Audit trail" meta={plural(audit.length, "event")} />
      <Card pad={false}>
        {audit.length ? (
          <ul className="fi-audit">
            {audit.map((e) => (
              <li key={e.id}>
                <span className="fi-dim pr-num">{fmtDay(e.date)}, {hhmm(e.at)}</span>
                <div>
                  <b>{e.title}</b>
                  <p>{accountant && e.patientId ? e.detail.replace(patientOf(s, e.patientId)?.name || "\u0000", patientLabel(s, e.patientId)) : e.detail}</p>
                  <small>{e.actor === e.source ? e.actor : e.actor + ", " + e.source}</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="fi-dim fi-pad">Nothing recorded on this close yet. Posting the receipt and exporting both write here.</p>
        )}
      </Card>
    </>
  );
}

export default function Finance() {
  const s = useDental();
  const tab = s.ui.finance;
  const day = s.clock.date;
  const collected = sum(s.payments.filter((p) => p.date === day && p.posted));
  const owing = s.invoices.filter((i) => i.balance > 0).length;
  const open = s.closes.filter((c) => c.status !== "reconciled").length;
  return (
    <Page wide>
      <PageHead
        title="Finance"
        sub={eur(collected) + " collected today, " + plural(owing, "invoice") + " with a balance, " + (open ? plural(open, "close") + " to reconcile" : "every close reconciled") + ". Collections, not profit."}
        actions={can(s, "export").ok && tab !== "export" ? <Btn onClick={() => setUi({ finance: "export" })} icon={<Gl d={G.download} size={13} />}>Export ledger</Btn> : undefined}
      >
        <Seg label="Finance view" value={tab} onPick={(id) => setUi({ finance: id as Tab })}
          items={TABS.map((t) => ({ id: t.id, label: t.label, count: t.id === "close" && open ? open : t.id === "invoices" && owing ? owing : undefined }))} />
      </PageHead>
      {tab === "today" && <Today />}
      {tab === "payments" && <Payments />}
      {tab === "invoices" && <Invoices />}
      {tab === "close" && <Close />}
      {tab === "export" && <ExportTab />}
    </Page>
  );
}
