import { useEffect, useState, type CSSProperties } from "react";
import { Btn, Chip, Drawer } from "../../components/ui";
import { useDental, openKpi, openPage, openPatient, openVisit, setTarget } from "../../logic/dental/store";
import { canOpen } from "../../logic/dental/roles";
import { kpiOf, fmtTarget, type DrillRow } from "../../logic/dental/kpis";
import { Act, Proposal, Fig } from "./common";
import { KIND, TrendLine, readKpi } from "./KpiBoard";
import "../../styles/practice-kpi.css";

/* One KPI opened: what it counts, out of what, where it comes from and how fresh it is,
   the target (illustrative, editable), the trend, and the rows behind the number. */

const PAGE_LABEL: Record<string, string> = { Diary: "Diary", FrontDesk: "Front desk", Growth: "Growth and retention", Finance: "Finance", Clinical: "Clinical operations", Patients: "Patients", Settings: "Settings" };

export default function KpiDrawer() {
  const s = useDental();
  const k = kpiOf(s.ui.kpiId || "");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    if (k) setDraft(String(s.kpiTargets[k.id] ?? ""));
  }, [k?.id, k ? s.kpiTargets[k.id] : 0]);
  if (!k) return null;
  const { v, target, j, trend } = readKpi(s, k);
  const missing = v.value === null;
  const rows = k.drill(s);
  const log = s.targetLog.filter((t) => t.kpiId === k.id);
  const proposals = s.actions.filter((a) => a.ref === k.id);
  const num = Number(draft);
  const valid = draft.trim() !== "" && Number.isFinite(num) && num >= 0 && (k.unit !== "%" || num <= 100);
  const go = (fn: () => void) => { openKpi(null); fn(); };
  const openRow = (r: DrillRow) => {
    if (r.apptId && s.role !== "accountant") return go(() => openVisit(r.apptId!));
    if (r.patientId && canOpen(s.role, "Patients")) return go(() => openPatient(r.patientId!));
    if (r.page && canOpen(s.role, r.page)) return go(() => openPage(r.page!));
  };
  const clickable = (r: DrillRow) => (r.apptId && s.role !== "accountant") || (r.patientId && canOpen(s.role, "Patients")) || (r.page && canOpen(s.role, r.page));
  const cols = "repeat(" + k.cols.length + ", minmax(0, 1fr))";

  return (
    <Drawer open onClose={() => openKpi(null)} title={k.label} sub={KIND[k.kind].word + " indicator. " + k.period + "."} width={680}>
      <div className="kp-d-top">
        <div>
          <span className="kp-d-value">{v.display}</span>
          <span className="kp-d-note">{v.note}</span>
        </div>
        <Chip tone={j.tone === "neutral" ? "neutral" : j.tone}>{missing ? "Unavailable" : j.text}</Chip>
      </div>
      {!missing && trend.length > 1 && (
        <div className="kp-d-trend">
          <TrendLine values={trend} target={target} tone={j.tone} w={600} h={96} big />
          <div className="kp-d-trend-legend">
            <span>Last {trend.length} readings, the latest is live</span>
            {target !== undefined && <span><i className="kp-dash" aria-hidden="true" /> Target {fmtTarget(k, target)}</span>}
          </div>
        </div>
      )}

      <dl className="kp-facts">
        <div><dt>What it counts</dt><dd>{k.definition}</dd></div>
        {k.denominator && <div><dt>Out of</dt><dd>{k.denominator}{v.den !== undefined ? ": " + v.den.toLocaleString("en-IE") : ""}</dd></div>}
        <div><dt>Period</dt><dd>{k.period}</dd></div>
        <div><dt>Source</dt><dd>{k.source}</dd></div>
        <div><dt>Freshness</dt><dd>{k.freshness(s)}</dd></div>
        <div><dt>Better when</dt><dd>{k.better === "higher" ? "Higher" : "Lower"}</dd></div>
      </dl>

      {!missing && (
        <section className="kp-d-sec">
          <h3>Target</h3>
          <div className="kp-target">
            <Fig label="Current target" value={target !== undefined ? fmtTarget(k, target) : "None"} />
            <label className="pr-field kp-target-field">
              <span>New target{k.unit === "%" ? " (%)" : k.unit === "eur" ? " (€)" : ""}</span>
              <input inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} aria-invalid={!valid}
                onKeyDown={(e) => { if (e.key === "Enter" && valid) setTarget(k.id, num); }} />
              {!valid && <small className="is-bad">Enter a number{k.unit === "%" ? " from 0 to 100" : " of 0 or more"}.</small>}
            </label>
            <Act perm="kpi:edit" size="sm" variant="primary" disabled={!valid || num === target} onClick={() => setTarget(k.id, num)}>Save target</Act>
          </div>
          <p className="kp-quiet">Illustrative. Targets are kept apart from the figures: saving one never recalculates history.</p>
          {log.length > 0 && (
            <ul className="kp-log">
              {log.map((t, i) => <li key={i}>Changed from {fmtTarget(k, t.from)} to {fmtTarget(k, t.to)} by {t.by}, {t.at}.</li>)}
            </ul>
          )}
        </section>
      )}

      {proposals.map((a) => (
        <section key={a.id} className="kp-d-sec">
          <Proposal action={a} />
        </section>
      ))}

      <section className="kp-d-sec">
        <h3>Behind the number</h3>
        {k.aggregate && <p className="kp-quiet">{k.aggregate}</p>}
        <div className="ui-card is-flush kp-drill">
          <div className="ui-table" style={{ "--cols": cols } as CSSProperties}>
            <div className="ui-tr is-head">{k.cols.map((c) => <span key={c} className="ui-td">{c}</span>)}</div>
            {rows.map((r, i) => {
              const click = clickable(r);
              return (
                <div key={r.key} className={"ui-tr" + (click ? " is-click" : "") + (r.tone ? " kp-row-" + r.tone : "")} style={{ "--i": i } as CSSProperties}
                  onClick={click ? () => openRow(r) : undefined} role={click ? "button" : undefined} tabIndex={click ? 0 : undefined}
                  onKeyDown={click ? (e) => { if (e.key === "Enter") openRow(r); } : undefined}>
                  {r.cells.map((c, n) => <span key={n} className={"ui-td" + (missing ? " kp-wrap" : "")} title={c}>{c}</span>)}
                </div>
              );
            })}
            {rows.length === 0 && <div className="ui-tr"><span className="ui-td kp-quiet">Nothing behind this number right now.</span></div>}
          </div>
        </div>
      </section>

      <div className="kp-d-next">
        <div>
          <b>Suggested next step</b>
          <p>{k.action}</p>
        </div>
        {canOpen(s.role, k.actionPage) ? (
          <Btn variant="primary" onClick={() => go(() => openPage(k.actionPage))}>Open {PAGE_LABEL[k.actionPage] || k.actionPage}</Btn>
        ) : (
          <span className="kp-quiet">{PAGE_LABEL[k.actionPage] || k.actionPage} isn't in this preview.</span>
        )}
      </div>
    </Drawer>
  );
}
