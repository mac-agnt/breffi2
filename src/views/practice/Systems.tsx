/* Practice systems, shown in Settings: every source Pulse reads, what it maps to, how fresh it
   is, and the data conflicts found on import. All refreshes are simulated, and Pulse never
   writes back to Coincidental. Styles: practice-systems.css. */

import { useState, type CSSProperties } from "react";
import BrandLogo from "../../components/BrandLogo";
import { markOf } from "../../components/brandMarks";
import { Btn, Card, Chip, type Tone } from "../../components/ui";
import { useDental, refreshSource, resolveConflict } from "../../logic/dental/store";
import type { SourceSystem } from "../../logic/dental/types";
import { Act, Gl, G, Simulated, pname } from "./common";
import "../../styles/practice-systems.css";

/** What each source looks like when it has no logo on file: a plain glyph, never invented initials. */
const GLYPH: Record<string, string> = {
  "SRC-coin": G.doc,
  "SRC-phone": "M5 4.5h3.5l1.8 4.3-2.3 1.6a10.5 10.5 0 0 0 5.6 5.6l1.6-2.3 4.3 1.8v3.5a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 6.1A1.5 1.5 0 0 1 5 4.5Z",
  "SRC-email": "M3.5 6.5h17v11h-17z M3.5 7l8.5 6 8.5-6",
  "SRC-paper": "M7 3.5h7l4 4v13H7z M14 3.5v4h4 M9.5 12h6 M9.5 15.5h6",
  "SRC-pos": "M4 7.5h16v11H4z M4 11h16 M7.5 15h3",
  "SRC-fin": G.euro,
  "SRC-sheets": "M5 3.5h14v17H5z M5 9h14 M5 14.5h14 M11 9v11.5",
  "SRC-acct": G.download,
};
/** Sources whose tool has a real mark in brandMarks.tsx. */
const LOGO: Record<string, string> = { "SRC-wa": "whatsapp" };

function status(src: SourceSystem): { label: string; tone: Tone } {
  if (src.stale) return { label: "Stale", tone: "warn" };
  if (/not connected/i.test(src.lastRefresh)) return { label: "Not connected", tone: "neutral" };
  if (src.status === "access to verify") return { label: "Access to verify", tone: "warn" };
  if (src.status === "manual") return { label: "Manual", tone: "neutral" };
  return { label: "Live (simulated)", tone: "ok" };
}

function Mark({ src }: { src: SourceSystem }) {
  const tool = LOGO[src.id];
  const m = tool ? markOf(tool) : undefined;
  return (
    <span className="sy-mark" style={m ? ({ "--tile": m.tile } as CSSProperties) : undefined} data-logo={m ? "1" : undefined}>
      {m ? <BrandLogo tool={tool!} size={20} /> : <Gl d={GLYPH[src.id] || G.doc} size={17} />}
    </span>
  );
}

function SourceRow({ src, i }: { src: SourceSystem; i: number }) {
  const st = status(src);
  const canRefresh = src.status !== "manual" && !/not connected/i.test(src.lastRefresh);
  return (
    <div className="sy-row" style={{ "--i": i } as CSSProperties}>
      <Mark src={src} />
      <div className="sy-main">
        <div className="sy-title">
          <b>{src.name}</b>
          <Chip tone={st.tone}>{st.label}</Chip>
          {src.stale && <span className="sy-stale">{src.stale}</span>}
        </div>
        <p className="sy-role">{src.role}</p>
        <div className="sy-maps">
          {src.maps.map((m) => (
            <span key={m.from} className="sy-map"><span>{m.from}</span><Gl d={G.arrow} size={11} w={2} /><b>{m.to}</b></span>
          ))}
        </div>
        <p className="sy-note">{src.note}</p>
      </div>
      <div className="sy-side">
        <span className="sy-when"><Gl d={G.clock} size={12} /> {src.lastRefresh}</span>
        {canRefresh ? (
          <Btn size="sm" onClick={() => refreshSource(src.id)} icon={<Gl d={G.refresh} size={13} />}>Refresh (simulated)</Btn>
        ) : (
          <span className="pr-muted sy-manual">{src.status === "manual" ? "Entered by staff" : "Nothing to refresh"}</span>
        )}
      </div>
    </div>
  );
}

export default function Systems({ compact }: { compact?: boolean }) {
  const s = useDental();
  const [open, setOpen] = useState(!compact);
  const verify = s.sources.filter((x) => x.status === "access to verify").length;
  const stale = s.sources.filter((x) => x.stale).length;
  const conflicts = s.conflicts.filter((c) => c.status === "open");
  const summary = s.sources.length + " sources. " + verify + " with access to verify, " + stale + " stale, " + conflicts.length + " data conflict" + (conflicts.length === 1 ? "" : "s") + " open.";

  if (!open)
    return (
      <Card className="sy-compact">
        <div className="sy-compact-row">
          <span className="sy-compact-text"><b>Practice systems</b><span>{summary}</span></span>
          <Btn size="sm" onClick={() => setOpen(true)}>Show systems</Btn>
        </div>
      </Card>
    );

  return (
    <div className="sy-wrap">
      <Card pad={false} title="Practice systems" meta={summary}
        actions={compact ? <Btn size="sm" variant="ghost" onClick={() => setOpen(false)}>Hide</Btn> : undefined}>
        <div className="sy-list">
          {s.sources.map((src, i) => <SourceRow key={src.id} src={src} i={i} />)}
        </div>
        <div className="sy-foot">
          <Simulated>Every connection here is simulated for the demo. Coincidental stays the system of record and Pulse never writes back to it.</Simulated>
        </div>
      </Card>

      <Card pad={false} title="Data conflicts" meta={conflicts.length ? conflicts.length + " to decide" : "None open"}>
        <div className="sy-list">
          {s.conflicts.map((c, i) => (
            <div key={c.id} className="sy-row is-conflict" style={{ "--i": i } as CSSProperties}>
              <span className="sy-mark"><Gl d={c.kind === "duplicate patient" ? "M9 11.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z M3.5 19.5c.7-2.9 2.8-4.5 5.5-4.5s4.8 1.6 5.5 4.5 M16 11a2.6 2.6 0 1 0 0-5.2 M17.5 14.6c1.7.5 2.7 2 3 4.4" : G.flag} size={17} /></span>
              <div className="sy-main">
                <div className="sy-title">
                  <b>{c.title}</b>
                  <Chip tone={c.status === "open" ? "warn" : "ok"}>{c.status === "open" ? "Open" : c.status === "kept separate" ? "Kept separate" : c.kind === "duplicate patient" ? "Linked in Pulse" : "Recorded in Pulse"}</Chip>
                </div>
                <p className="sy-role">{c.detail}</p>
                <p className="sy-note">{c.kind === "duplicate patient" ? "Duplicate patient" : "Missing field"}, from {s.sources.find((x) => x.id === c.sourceId)?.name || c.sourceId}. Patient: {c.patientIds.map((id) => pname(s, id)).join(", ")}. Nothing is written back to Coincidental.</p>
              </div>
              <div className="sy-side">
                {c.status === "open" ? (
                  c.kind === "duplicate patient" ? (
                    <>
                      <Act perm="book" size="sm" variant="primary" onClick={() => resolveConflict(c.id, "linked")}>Link in Pulse</Act>
                      <Act perm="book" size="sm" variant="ghost" onClick={() => resolveConflict(c.id, "kept separate")}>Keep separate</Act>
                    </>
                  ) : (
                    <Act perm="book" size="sm" variant="primary" onClick={() => resolveConflict(c.id, "linked")}>Record in Pulse</Act>
                  )
                ) : <span className="pr-muted">Decided</span>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
