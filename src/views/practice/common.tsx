/* Shared pieces for the practice pages (Front desk, Diary, Patients, Clinical ops, Growth,
   Finance). Built on the template primitives in components/ui.tsx and agent.tsx; styles in
   styles/practice.css. Theme tokens only. */

import { useState, type ReactNode } from "react";
import { Btn, Chip, Menu, type MenuItem, type Tone } from "../../components/ui";
import { ActorFace } from "../../components/agent";
import { useDental, approveAction, rejectAction, editActionDraft, agentName, patientOf, staffName, typeOf } from "../../logic/dental/store";
import { can, type Perm } from "../../logic/dental/roles";
import { hhmm, fmtDay, eur } from "../../logic/dental/format";
import type { AgentAction, Appointment, DentalState } from "../../logic/dental/types";
import type { Check } from "../../logic/dental/rules";
import "../../styles/practice.css";

export { hhmm, fmtDay, eur };

/** A 24px line glyph from a path string, like the rail's icons. */
export const Gl = ({ d, size = 15, w = 1.7 }: { d: string; size?: number; w?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
export const G = {
  tick: "M5 12.5l4.2 4.2L19 7",
  cross: "M6.5 6.5l11 11 M17.5 6.5l-11 11",
  dot: "M12 12h.01",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  plus: "M12 5v14 M5 12h14",
  more: "M5.5 12h.01 M12 12h.01 M18.5 12h.01",
  phone: "M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5Z M11 17.5h2",
  clock: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z M12 8v4.5l3 2",
  lock: "M7 11V8a5 5 0 0 1 10 0v3 M5.5 11h13v9h-13z",
  euro: "M17 6.5a6.5 6.5 0 1 0 0 11 M5 10.5h8 M5 13.5h8",
  doc: "M7 3.5h7l4 4v13H7z M14 3.5v4h4 M9.5 12h6 M9.5 15.5h6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 20c.9-3.4 3.8-5.5 7.5-5.5s6.6 2.1 7.5 5.5",
  chat: "M20.5 11.5a8 8 0 0 1-11.6 7.2L4 20l1.3-4.4A8 8 0 1 1 20.5 11.5Z",
  calendar: "M4.5 6.5h15v13h-15z M4.5 10.5h15 M8.5 4v4 M15.5 4v4",
  refresh: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3 M19.5 4.5v4h-4",
  download: "M12 4v11 M7 10.5l5 5 5-5 M5 19.5h14",
  flag: "M5.5 20.5v-16 M5.5 5h11l-2 4 2 4h-11",
  star: "M12 4.5l2.3 4.8 5.2.6-3.9 3.6 1 5.2L12 16.2l-4.6 2.5 1-5.2-3.9-3.6 5.2-.6z",
};

export const pname = (s: DentalState, id?: string) => patientOf(s, id)?.name || "Unknown patient";
export const tshort = (s: DentalState, id?: string) => typeOf(s, id)?.short || "Appointment";
export const sname = (s: DentalState, id: string) => s.staff.find((x) => x.id === id)?.short || staffName(s, id);
export const surgery = (id: string) => id.replace("S", "Surgery ");
export const slotLabel = (a: { date: string; start: number; end?: number }) => fmtDay(a.date) + ", " + hhmm(a.start) + (a.end ? " to " + hhmm(a.end) : "");

/** Practice page frame: the template page with its head. */
export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={"ui-page pr-page" + (wide ? " is-wide" : "")}>{children}</div>;
}

const STATUS: Record<Appointment["status"], [string, Tone]> = {
  reserved: ["Reserved, deposit due", "warn"],
  confirmed: ["Confirmed", "neutral"],
  arrived: ["Checked in", "accent"],
  completed: ["Clinically complete", "info"],
  checked_out: ["Checked out", "ok"],
  cancelled: ["Cancelled", "bad"],
  no_show: ["Did not attend", "bad"],
};
export const apptStatus = (s: Appointment["status"]) => STATUS[s];
export function ApptChip({ status }: { status: Appointment["status"] }) {
  const [label, tone] = STATUS[status];
  return <Chip tone={tone}>{label}</Chip>;
}

/** The booking rules, one line each: what passed and the first thing that didn't. */
export function Checks({ checks, compact }: { checks: Check[]; compact?: boolean }) {
  return (
    <ul className={"pr-checks" + (compact ? " is-compact" : "")}>
      {checks.map((c) => (
        <li key={c.id + c.text} className={c.ok ? "is-ok" : "is-bad"}>
          <span className="pr-check-ico"><Gl d={c.ok ? G.tick : G.cross} size={12} w={2.4} /></span>
          <span>{c.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** A button that respects the role preview: off, with the reason on hover, when the role can't do it. */
export function Act({ perm, children, variant = "secondary", size, onClick, disabled, title, icon }: {
  perm?: Perm; children: ReactNode; variant?: "primary" | "secondary" | "solid" | "ghost" | "dashed" | "danger"; size?: "sm" | "md";
  onClick: () => void; disabled?: boolean; title?: string; icon?: ReactNode;
}) {
  const s = useDental();
  const c = perm ? can(s, perm) : { ok: true, why: "" };
  return (
    <span className="pr-act" title={!c.ok ? c.why : title}>
      <Btn variant={variant} size={size} icon={icon} disabled={disabled || !c.ok} onClick={onClick}>
        {!c.ok && <Gl d={G.lock} size={12} />}
        {children}
      </Btn>
    </span>
  );
}

/** A three-dot menu for the secondary actions on a row. */
export function More({ items, label = "More actions" }: { items: MenuItem[]; label?: string }) {
  return (
    <Menu label={label} align="end" items={items}
      trigger={(open, toggle) => (
        <button type="button" className={"pr-more" + (open ? " is-on" : "")} aria-label={label} onClick={toggle}>
          <Gl d={G.more} size={16} w={2.6} />
        </button>
      )} />
  );
}

/** One agent proposal: who raised it, what it wants, the evidence, an editable draft and one decision. */
export function Proposal({ action, compact }: { action: AgentAction; compact?: boolean }) {
  const s = useDental();
  const [editing, setEditing] = useState(false);
  const decided = action.status !== "proposed";
  return (
    <div className={"pr-prop" + (decided ? " is-decided" : "") + (compact ? " is-compact" : "")}>
      <div className="pr-prop-head">
        <ActorFace name={agentName(action.agent)} size={28} state={decided ? "complete" : "waiting"} />
        <div className="pr-prop-who">
          <b>{action.title}</b>
          <small>{agentName(action.agent)} agent, {action.at}</small>
        </div>
        {decided && <Chip tone={action.status === "rejected" ? "neutral" : "ok"}>{action.status === "approved" ? "Approved" : action.status === "rejected" ? "Rejected" : "Handed to staff"}</Chip>}
      </div>
      {!compact && <p className="pr-prop-detail">{action.detail}</p>}
      {!compact && action.evidence.length > 0 && (
        <div className="pr-prop-ev">
          {action.evidence.map((e) => <span key={e.label} className="pr-ev">{e.label}</span>)}
        </div>
      )}
      {action.draft !== undefined && !compact && (
        editing && !decided ? (
          <textarea className="pr-draft" value={action.draft} onChange={(e) => editActionDraft(action.id, e.target.value)} rows={4} />
        ) : (
          <blockquote className="pr-draft-read">{action.draft}</blockquote>
        )
      )}
      {!decided && (
        <div className="pr-prop-actions">
          <Act perm="agent:approve" variant="primary" size="sm" onClick={() => approveAction(action.id)}>
            {action.kind === "offer-slot" ? "Review the offer" : action.kind === "clinical-handoff" ? "Hand to clinician" : "Approve"}
          </Act>
          {action.draft !== undefined && !compact && <Btn size="sm" variant="ghost" onClick={() => setEditing((e) => !e)}>{editing ? "Done editing" : "Edit draft"}</Btn>}
          <Btn size="sm" variant="ghost" onClick={() => rejectAction(action.id)}>Reject</Btn>
        </div>
      )}
      {s.role !== "owner" && !decided && <p className="pr-fine">Agents propose; a person decides. Nothing is sent from this demo.</p>}
    </div>
  );
}

/** A labelled figure, small. */
export function Fig({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: Tone }) {
  return (
    <div className={"pr-fig" + (tone ? " is-" + tone : "")}>
      <span className="pr-fig-label">{label}</span>
      <b className="pr-fig-value">{value}</b>
      {note && <span className="pr-fig-note">{note}</span>}
    </div>
  );
}

/** "Simulated" footnote for anything that would leave the practice in real life. */
export const Simulated = ({ children }: { children?: ReactNode }) => (
  <p className="pr-fine"><Gl d={G.lock} size={11} /> {children || "Simulated. Nothing leaves this demo."}</p>
);
