import type { CSSProperties, ReactNode } from "react";
import { Card } from "../../components/ui";
import { useDental, openPage, openVisit, patientOf } from "../../logic/dental/store";
import { canOpen } from "../../logic/dental/roles";
import { CONFIRMED } from "../../logic/dental/rules";
import { chairMinutes } from "../../logic/dental/kpis";
import { eur, fmtDay, hhmm, plural } from "../../logic/dental/format";
import type { DentalState, UiState } from "../../logic/dental/types";
import { Gl, G } from "./common";
import "../../styles/practice-kpi.css";

/* Home's right rail: Today in the practice. The chair, who is next, money waiting and what
   waits for a decision, each one tap from where it is dealt with. Numbers stay out of the
   Home centre; this widget is where they sit. */

const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

const APPROVAL_LINK: Record<string, { page: string; ui: Partial<UiState> }> = {
  "a-sop": { page: "Clinical", ui: { clinical: "playbooks", sopId: "SOP-003" } },
  "a-recall": { page: "Growth", ui: { growth: "recalls" } },
  "a-close": { page: "Finance", ui: { finance: "close" } },
};

const who = (s: DentalState, id: string) => {
  const p = patientOf(s, id);
  if (!p) return id;
  if (s.role === "accountant") return p.name.split(/\s+/).map((w) => w[0]).join(".").toUpperCase() + ".";
  return p.name;
};

export default function HomeToday({ i, edit, leaving, actions }: { i: number; edit: boolean; leaving: boolean; actions?: ReactNode }) {
  const s = useDental();
  const day = s.clock.date;
  const m = chairMinutes(s, [day]);
  const util = m.available ? (m.booked / m.available) * 100 : 0;
  const target = s.kpiTargets.chairToday;
  const next = s.appointments
    .filter((a) => a.date === day && CONFIRMED.has(a.status) && a.status !== "checked_out" && a.status !== "completed" && a.end > s.clock.at)
    .sort((a, b) => a.start - b.start)
    .slice(0, 3);
  const deposits = s.deposits.filter((d) => d.status === "requested");
  const owing = s.invoices.filter((x) => x.balance > 0);
  const owed = owing.reduce((t, x) => t + x.balance, 0);
  const pendingAll = s.approvals.filter((a) => a.status === "pending");
  // A role only sees the decisions it can open; the rest are counted, not named.
  const approvals = pendingAll.filter((a) => !!APPROVAL_LINK[a.id] && canOpen(s.role, APPROVAL_LINK[a.id].page));
  const others = pendingAll.length - approvals.length;
  const diary = canOpen(s.role, "Diary");
  const money = canOpen(s.role, "Finance");
  const visits = s.role !== "accountant";

  return (
    <Card className={cls("hm-w", "kp-today", edit && "is-edit", leaving && "is-leaving")} style={{ "--i": i } as CSSProperties}
      title="Today in the practice" meta={fmtDay(day) + ", " + hhmm(s.clock.at)} actions={actions}>
      <button type="button" className="kp-t-chair" disabled={!diary} onClick={() => openPage("Diary", { diary: "day", diaryDate: day })}
        aria-label={"Chair utilisation " + util.toFixed(1) + "%, " + m.booked + " of " + m.available + " minutes. Open the diary"}>
        <span className="kp-t-label">Chair utilisation</span>
        <span className="kp-t-big">
          <b>{util.toFixed(1)}%</b>
          <small>{m.booked} of {m.available} staffed minutes</small>
        </span>
        <span className="kp-t-meter" aria-hidden="true"><i style={{ transform: "scaleX(" + Math.min(1, util / 100) + ")" }} /><em style={{ left: Math.min(100, target ?? 0) + "%" }} /></span>
        <span className={"kp-t-sub" + (target !== undefined && util < target ? " is-warn" : "")}>{target !== undefined ? (util >= target ? "At or above the " + target + "% target" : (target - util).toFixed(1) + " points under the " + target + "% target") : "No target set"}</span>
      </button>

      <div className="kp-t-sec">
        <span className="kp-t-label">Next in</span>
        {next.length ? next.map((a) => (
          <button key={a.id} type="button" className="kp-t-row" disabled={!visits} onClick={() => openVisit(a.id)}>
            <span className="kp-t-time pr-num">{hhmm(a.start)}</span>
            <span className="kp-t-what">
              <b>{who(s, a.patientId)}</b>
              <small>{visits ? s.types.find((t) => t.id === a.typeId)?.short : "Appointment"}, {s.staff.find((x) => x.id === a.staffId)?.short}, {a.surgeryId.replace("S", "Surgery ")}</small>
            </span>
            {a.status === "arrived" && <span className="kp-t-tag">In</span>}
          </button>
        )) : <p className="kp-t-empty">Nobody else booked today.</p>}
      </div>

      <div className="kp-t-sec">
        <span className="kp-t-label">Money waiting</span>
        <button type="button" className="kp-t-row" disabled={!money} onClick={() => openPage("Finance", { finance: "invoices" })}>
          <span className="kp-t-ico"><Gl d={G.euro} size={14} /></span>
          <span className="kp-t-what">
            <b>{eur(owed)} owed on {plural(owing.length, "invoice")}</b>
            <small>{deposits.length ? plural(deposits.length, "deposit") + " not paid, so those slots aren't booked yet" : "Every deposit is paid"}</small>
          </span>
        </button>
      </div>

      <div className="kp-t-sec">
        <span className="kp-t-label">Waiting for a decision</span>
        {approvals.map((a) => {
          const l = APPROVAL_LINK[a.id];
          return (
            <button key={a.id} type="button" className="kp-t-row" onClick={() => openPage(l.page, l.ui)}>
              <span className="kp-t-ico"><Gl d={G.flag} size={14} /></span>
              <span className="kp-t-what"><b>{a.title}</b><small>Raised {a.at}</small></span>
            </button>
          );
        })}
        {!pendingAll.length && <p className="kp-t-empty">Nothing waiting. Every approval is decided.</p>}
        {others > 0 && <p className="kp-t-empty">{plural(others, "more decision")} for the owner, outside this view.</p>}
      </div>
    </Card>
  );
}
