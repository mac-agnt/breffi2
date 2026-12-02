import { useEffect } from "react";
import { useDental, clearNotice, setRole } from "../../logic/dental/store";
import { roleDef } from "../../logic/dental/roles";
import BookingDrawer from "./BookingDrawer";
import VisitDrawer from "./VisitDrawer";
import InvoiceDrawer from "./InvoiceDrawer";
import KpiDrawer from "./KpiDrawer";
import PatientBooking from "./PatientBooking";
import FrontDesk from "./FrontDesk";
import Diary from "./Diary";
import Patients from "./Patients";
import Clinical from "./Clinical";
import Growth from "./Growth";
import Finance from "./Finance";
import "../../styles/practice.css";

/* The practice page in view (rail: Practice group). */
export function PracticePage({ page }: { page: string }) {
  switch (page) {
    case "FrontDesk": return <FrontDesk />;
    case "Diary": return <Diary />;
    case "Patients": return <Patients />;
    case "Clinical": return <Clinical />;
    case "Growth": return <Growth />;
    case "Finance": return <Finance />;
    default: return null;
  }
}

/** Who you are viewing as, inside the main panel, with the way back. */
export function RoleBar() {
  const s = useDental();
  if (s.role === "owner") return null;
  const r = roleDef(s.role);
  return (
    <div className="pr-rolebar" role="status">
      <span>Viewing as <b>{r.person}</b>, {r.label.toLowerCase()}. A preview, not access control.</span>
      <button type="button" onClick={() => setRole("owner")}>Back to owner</button>
    </div>
  );
}

/** The one-line result of the last action, bottom centre. */
function Notice() {
  const s = useDental();
  const n = s.notice;
  useEffect(() => {
    if (!n) return;
    const t = window.setTimeout(clearNotice, n.tone === "ok" ? 3600 : 5200);
    return () => window.clearTimeout(t);
  }, [n?.id]);
  if (!n) return null;
  return (
    <div key={n.id} className={"pr-toast" + (n.tone !== "ok" ? " is-" + n.tone : "")} role="status" aria-live="polite">
      <span>{n.text}</span>
      <button type="button" onClick={clearNotice}>Dismiss</button>
    </div>
  );
}

/** Drawers and the patient's phone, mounted once for every page. */
export default function PracticeOverlays() {
  return (
    <>
      <BookingDrawer />
      <VisitDrawer />
      <InvoiceDrawer />
      <KpiDrawer />
      <PatientBooking />
      <Notice />
    </>
  );
}
