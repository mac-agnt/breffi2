import { useId, useState, type CSSProperties } from "react";
import { Btn, Chip, Drawer, Menu, PageHead, SectionHead, type MenuItem } from "../../components/ui";
import { useDental, openKpi, setBoard } from "../../logic/dental/store";
import { KPIS, kpiOf, judge, fmtTarget, HISTORY_NOTE, type KpiDef, type KpiValue } from "../../logic/dental/kpis";
import type { DentalState, KpiKind } from "../../logic/dental/types";
import { Page, Gl, G } from "./common";
import "../../styles/practice-kpi.css";

/* Dashboards › Practice performance. The KPIs the owner keeps on the board (6 to 8), split
   into leading (what is about to happen) and lagging (what already did). Each opens its drill
   (KpiDrawer). Targets are illustrative and kept apart from the figures. */

export const KIND: Record<KpiKind, { title: string; meta: string; word: string }> = {
  leading: { title: "Leading", meta: "What is about to happen. Act on these today.", word: "Leading" },
  lagging: { title: "Lagging", meta: "What already happened. Read these for direction.", word: "Lagging" },
  operational: { title: "Operational", meta: "How the practice runs its own procedures.", word: "Operational" },
};
const KINDS: KpiKind[] = ["leading", "lagging", "operational"];

const MIN = 6;
const MAX = 8;

/** Saved views: boards for a particular conversation. The owner's Monday board is the default. */
export const VIEWS: { id: string; label: string; ids: string[] }[] = [
  { id: "owner", label: "Owner's Monday", ids: ["chairToday", "unanswered", "conversion", "depositsAwaiting", "overdueRecalls", "missedRate", "collected", "sopAdherence"] },
  { id: "desk", label: "Front desk", ids: ["chairToday", "forward7", "unanswered", "conversion", "depositsAwaiting", "missedRate"] },
  { id: "money", label: "Money", ids: ["collected", "depositsAwaiting", "plansDecided", "chairToday", "forward7", "completedVisits"] },
  { id: "quality", label: "Procedures", ids: ["sopAdherence", "openExceptions", "completedVisits", "missedRate", "overdueRecalls", "retention"] },
];

/** The value, its judgement against the target and the trend, for one KPI. */
export function readKpi(s: DentalState, k: KpiDef) {
  const v: KpiValue = k.compute(s);
  const target = s.kpiTargets[k.id];
  const j = judge(k, v, target);
  const trend = v.value === null ? [] : k.history.concat([v.value]);
  return { v, target, j, trend };
}

/** A small line through the past readings and the live one. Points only, no chart library. */
export function TrendLine({ values, target, tone, w = 120, h = 34, big }: { values: number[]; target?: number; tone: string; w?: number; h?: number; big?: boolean }) {
  const id = "kp" + useId().replace(/[^a-zA-Z0-9]/g, "");
  if (values.length < 2) return null;
  const all = target !== undefined ? values.concat([target]) : values;
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const y = (x: number) => 3 + (h - 6) * (1 - (x - lo) / (hi - lo || 1));
  const pts = values.map((x, i) => [(i * w) / (values.length - 1), y(x)] as const);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const last = pts[pts.length - 1];
  const col = tone === "bad" ? "var(--bad)" : tone === "warn" ? "var(--warn)" : tone === "ok" ? "var(--ok)" : "var(--accent)";
  return (
    <svg className={"kp-trend" + (big ? " is-big" : "")} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: col, stopOpacity: 0.22 }} />
          <stop offset="1" style={{ stopColor: col, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      {target !== undefined && <line className="kp-trend-target" x1="0" x2={w} y1={y(target)} y2={y(target)} vectorEffect="non-scaling-stroke" />}
      <path d={line + ` L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path className="kp-trend-line" d={line} fill="none" style={{ stroke: col }} strokeWidth={big ? 2 : 1.6} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r={big ? 3.2 : 2.4} style={{ fill: col }} />
    </svg>
  );
}

function Tile({ k, i }: { k: KpiDef; i: number }) {
  const s = useDental();
  const { v, target, j, trend } = readKpi(s, k);
  const missing = v.value === null;
  return (
    <button type="button" className={"kp-tile" + (missing ? " is-missing" : "")} style={{ "--i": i } as CSSProperties} onClick={() => openKpi(k.id)}
      aria-label={k.label + ", " + v.display + ". " + j.text + ". Open the detail"}>
      <span className="kp-tile-top">
        <span className="kp-tile-label">{k.label}</span>
        <Chip tone={j.tone === "neutral" ? "neutral" : j.tone}>{missing ? "No data" : j.tone === "ok" ? "On target" : j.tone === "neutral" ? "No target" : "Off target"}</Chip>
      </span>
      <span className="kp-tile-mid">
        <span className="kp-tile-value">{v.display}</span>
        {!missing && <TrendLine values={trend} target={target} tone={j.tone} />}
      </span>
      <span className="kp-tile-note">{v.note}</span>
      <span className="kp-tile-foot">
        <span>{missing ? "Unavailable: " + k.source : j.text}</span>
        <span className="kp-tile-when">{k.period}, {k.freshness(s)}</span>
      </span>
      {target !== undefined && !missing && <span className="kp-sr">Target {fmtTarget(k, target)}</span>}
    </button>
  );
}

function Library({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useDental();
  const [msg, setMsg] = useState("");
  const toggle = (id: string) => {
    const on = s.kpiBoard.includes(id);
    if (on && s.kpiBoard.length <= MIN) return setMsg("The board keeps at least " + MIN + ". Add another before taking this one off.");
    if (!on && s.kpiBoard.length >= MAX) return setMsg("The board holds " + MAX + " at most. Take one off first.");
    setMsg("");
    setBoard(on ? s.kpiBoard.filter((x) => x !== id) : s.kpiBoard.concat([id]));
  };
  return (
    <Drawer open={open} onClose={onClose} title="KPI library" sub={KPIS.length + " KPIs defined, " + s.kpiBoard.length + " on the board. The board holds " + MIN + " to " + MAX + "."} width={600}>
      {msg && <p className="kp-msg" role="status">{msg}</p>}
      {KINDS.map((kind) => (
        <section key={kind} className="kp-lib-group">
          <h3>{KIND[kind].title}</h3>
          <p className="kp-lib-meta">{KIND[kind].meta}</p>
          {KPIS.filter((k) => k.kind === kind).map((k) => {
            const on = s.kpiBoard.includes(k.id);
            const v = k.compute(s);
            return (
              <div key={k.id} className={"kp-lib-row" + (on ? " is-on" : "")}>
                <div className="kp-lib-text">
                  <b>{k.label} <span className="kp-lib-val">{v.display}</span></b>
                  <p>{k.definition}</p>
                  <small>{k.period}{k.denominator ? ", out of " + k.denominator.toLowerCase() : ""}. Source: {k.source}.</small>
                </div>
                <div className="kp-lib-actions">
                  <Btn size="sm" on={on} onClick={() => toggle(k.id)}>{on ? "On the board" : "Add to board"}</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => { onClose(); openKpi(k.id); }}>Detail</Btn>
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </Drawer>
  );
}

export default function KpiBoard() {
  const s = useDental();
  const [lib, setLib] = useState(false);
  const board = s.kpiBoard.map((id) => kpiOf(id)).filter((k): k is KpiDef => !!k);
  const reads = board.map((k) => ({ k, r: readKpi(s, k) }));
  const off = reads.filter((x) => x.r.j.tone === "warn" || x.r.j.tone === "bad").length;
  const missing = reads.filter((x) => x.r.v.value === null).length;
  const view = VIEWS.find((x) => x.ids.length === s.kpiBoard.length && x.ids.every((id, n) => s.kpiBoard[n] === id));
  const viewItems: MenuItem[] = VIEWS.map((x) => ({ label: (view?.id === x.id ? "✓ " : "") + x.label + " (" + x.ids.length + ")", onSelect: () => setBoard(x.ids) }));
  let n = 0;
  return (
    <Page wide>
      <PageHead
        title="Practice performance"
        sub={board.length + " KPIs on the board, " + (off ? off + " off target" : "all on target") + (missing ? ", " + missing + " unavailable" : "") + ". Leading numbers say what is about to happen; lagging ones what already did."}
        actions={
          <>
            <Menu label="Saved views" align="end" items={viewItems}
              trigger={(open, toggle) => <Btn on={open} onClick={toggle}>{view ? view.label : "Custom view"}</Btn>} />
            <Btn variant="solid" onClick={() => setLib(true)} icon={<Gl d={G.doc} size={13} />}>KPI library</Btn>
          </>
        }
      />
      {KINDS.map((kind) => {
        const ks = board.filter((k) => k.kind === kind);
        if (!ks.length) return null;
        return (
          <section key={kind} className="kp-group">
            <SectionHead title={KIND[kind].title} meta={KIND[kind].meta} />
            <div className="kp-grid">
              {ks.map((k) => <Tile key={k.id} k={k} i={n++} />)}
            </div>
          </section>
        );
      })}
      <section className="kp-foot">
        <SectionHead title="Targets" meta="Illustrative. Stored apart from the figures, so changing one never rewrites history." />
        {s.targetLog.length ? (
          <ul className="kp-log">
            {s.targetLog.map((t, i) => {
              const k = kpiOf(t.kpiId);
              return (
                <li key={i}>
                  <b>{k?.label || t.kpiId}</b> target changed from {k ? fmtTarget(k, t.from) : t.from} to {k ? fmtTarget(k, t.to) : t.to} by {t.by}, {t.at}.
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="kp-quiet">No target has been changed this session. Open a KPI to set its target.</p>
        )}
        <p className="kp-quiet">{HISTORY_NOTE} Figures from today onwards are computed live from the practice records in this demo.</p>
      </section>
      <Library open={lib} onClose={() => setLib(false)} />
    </Page>
  );
}
