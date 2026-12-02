import { useEffect } from "react";
import { Menu, Seg, type MenuItem } from "../components/ui";
import { useDental, setRole, setUi, resetDemo } from "../logic/dental/store";
import { ROLES, roleDef } from "../logic/dental/roles";
import type { RoleId } from "../logic/dental/types";
import { usePersist } from "../components/usePersist";
import type { Ev } from "./pages/work/calendar/model";
import * as M from "./topbar/model";
import "../styles/me.css";
import "../styles/practice.css";

/* The signed-in card at the foot of the rail: who you are and how reachable you
   are. Available lets everything through; Focus holds anything that isn't urgent
   until the next meeting (or an hour); Away hands approvals to your delegate.
   The top-bar island and Team today read the same status. */

const MODES = [
  { id: "available", label: "Available" },
  { id: "focus", label: "Focus" },
  { id: "away", label: "Away" },
];

function useStatus() {
  const [status, setStatus] = usePersist<M.Status>("me:status", { mode: "available" });
  const [calEvents] = usePersist<Ev[]>("cal:events", []);
  const [filled] = usePersist<string[]>("cal:filled", []);
  const pick = (id: string) => {
    const now = Date.now();
    if (id === "focus") setStatus({ mode: "focus", until: M.focusUntil(M.myMeetings(M.eventsToday(calEvents, filled), now), now) });
    else setStatus({ mode: id as M.Mode });
  };
  return { status, pick };
}

const WORD: Record<M.Mode, string> = { available: "Available", focus: "Focus", away: "Away" };

const initials = (name: string) => name.replace(/^Dr\s+/, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Avatar, name and role. The dot on the avatar is your status. In a role preview it shows who you are viewing as. */
export function MeRow() {
  const { status } = useStatus();
  const d = useDental();
  const r = roleDef(d.role);
  const preview = d.role !== "owner";
  return (
    <div className="me-row">
      <div className={"me-avatar is-" + status.mode} title={WORD[status.mode]}>
        {preview ? initials(r.person) : M.ME.initials}
      </div>
      <div className="me-who">
        <div className="me-name">{preview ? r.person : M.ME.name}</div>
        <div className="me-role">
          {preview ? "Preview · " + r.short : M.ME.org + " · " + M.ME.role}
        </div>
      </div>
    </div>
  );
}

/* URL entry points for the previews: ?view=manager|clinician|accountant and ?experience=booking. */
let readUrl = false;
function useUrlEntry() {
  useEffect(() => {
    if (readUrl || typeof window === "undefined") return;
    readUrl = true;
    const q = new URLSearchParams(window.location.search);
    const view = q.get("view") as RoleId | null;
    if (view && ROLES.some((r) => r.id === view)) setRole(view);
    if (q.get("experience") === "booking") setUi({ experience: "booking" });
  }, []);
}

const SQ = "M4.5 4.5h6v6h-6z M13.5 4.5h6v6h-6z M4.5 13.5h6v6h-6z M13.5 13.5h6v6h-6z";

/** The compact square beside the status control: view the practice as another role, open the
    patient's phone booking, or reset the demo. Each has its way back (the role bar, Back to practice). */
function ViewSquare() {
  const d = useDental();
  useUrlEntry();
  const items: MenuItem[] = [
    ...ROLES.map((r) => ({ label: (d.role === r.id ? "✓ " : "") + "View as " + r.short.toLowerCase() + ", " + r.person, onSelect: () => setRole(r.id) })),
    "divider",
    { label: "Patient booking on a phone", onSelect: () => setUi({ experience: "booking" }) },
    { label: "Reset demo to Monday 09:40", onSelect: resetDemo },
  ];
  return (
    <Menu label="Previews" align="end" items={items}
      trigger={(open, toggle) => (
        <button type="button" className={"me-square" + (open ? " is-on" : "") + (d.role !== "owner" ? " is-preview" : "")} onClick={toggle}
          aria-label="Previews: view as a role, patient booking, reset" title="View as a role, patient booking, reset demo">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d={SQ} /></svg>
        </button>
      )} />
  );
}

/** Available, Focus or Away, and one line on what that does right now. */
export function MeStatus() {
  const { status, pick } = useStatus();
  const note =
    status.mode === "focus"
      ? "Holding updates until " + M.clock(status.until || Date.now()) + ". Urgent still gets through."
      : status.mode === "away"
        ? M.ME.delegate + " has your approvals. Urgent still gets through."
        : "Everything reaches you as it lands.";
  return (
    <div className="me-status">
      <div className="me-status-row">
        <Seg size="sm" label="Your status" value={status.mode} onPick={pick} items={MODES} />
        <ViewSquare />
      </div>
      <p className="me-status-note" key={status.mode}>
        {note}
      </p>
    </div>
  );
}

/** The collapsed rail's avatar, with the same status dot. */
export function MeMini() {
  const { status } = useStatus();
  useUrlEntry();
  return (
    <div className={"me-avatar is-mini is-" + status.mode} title={M.ME.name + ", " + WORD[status.mode]}>
      {M.ME.initials}
    </div>
  );
}
