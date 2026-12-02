/* Dental Practice OS: one typed model for the whole practice demo.
   Every page reads the same records through the store (store.ts), so a booking,
   a payment or a published SOP shows up everywhere at once.
   All records are synthetic. Times are minutes since midnight, Europe/Dublin. */

export type RoleId = "owner" | "manager" | "clinician" | "accountant";
export type StaffRole = "dentist" | "hygienist" | "nurse" | "manager" | "reception" | "accountant";
export type BlockKind = "exam" | "treatment" | "hygiene" | "emergency";
export type SurgeryId = "S1" | "S2";

export interface Staff {
  id: string;
  name: string;
  short: string;
  initials: string;
  role: StaffRole;
  title: string;
  /** appointment type ids this person may deliver */
  skills: string[];
  tint: string;
}

export interface Surgery {
  id: SurgeryId;
  name: string;
  kit: string[];
}

export interface ServiceLine {
  code: string;
  label: string;
  amount: number;
}

export interface ApptType {
  id: string;
  name: string;
  short: string;
  minutes: number;
  /** staff roles allowed to deliver it; staff skills narrow it further */
  roles: StaffRole[];
  rooms: SurgeryId[];
  blocks: BlockKind[];
  deposit: number;
  online: boolean;
  sop: string | null;
  color: string;
  lines: ServiceLine[];
  /** one line for reception: when to use it */
  note: string;
}

export interface AvailBlock {
  id: string;
  date: string;
  staffId: string;
  surgeryId: SurgeryId;
  start: number;
  end: number;
  kinds: BlockKind[];
  label: string;
}

export type ApptStatus =
  | "reserved"
  | "confirmed"
  | "arrived"
  | "completed"
  | "checked_out"
  | "cancelled"
  | "no_show";

export type Channel = "phone" | "web" | "walk-in" | "email" | "whatsapp" | "online booking" | "recall";

export interface ChecklistTick {
  by: string;
  at: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  typeId: string;
  staffId: string;
  surgeryId: SurgeryId;
  date: string;
  start: number;
  end: number;
  status: ApptStatus;
  source: Channel | "waitlist";
  createdAt: string;
  enquiryId?: string;
  waitlistId?: string;
  depositId?: string;
  /** SOP and the exact approved version this visit runs on */
  sopId: string | null;
  sopVersion: string | null;
  checklist: Record<string, ChecklistTick>;
  completion?: { by: string; at: string; lines: ServiceLine[] };
  checkedInAt?: string;
  checkoutAt?: string;
  invoiceId?: string;
  cancelReason?: string;
  note?: string;
}

export interface CommPrefs {
  channel: "sms" | "email" | "phone" | "post";
  /** care-related messages (reminders, recalls) */
  care: boolean | null;
  /** marketing and review requests, kept separate from care */
  marketing: boolean | null;
}

export interface TreatmentPlan {
  id: string;
  title: string;
  value: number;
  status: "proposed" | "presented" | "accepted" | "declined" | "in_progress" | "completed";
  financing: "third-party finance" | "pay as you go" | null;
  presentedAt?: string;
  decidedAt?: string;
  clinician: string;
}

export interface PatientDoc {
  id: string;
  name: string;
  kind: "medical history" | "consent" | "x-ray" | "referral" | "receipt" | "plan";
  status: "on file" | "due" | "expired" | "requested";
  at: string;
}

export interface Patient {
  id: string;
  name: string;
  born: number;
  phone: string;
  email: string;
  since: string;
  status: "active" | "new" | "lapsed";
  prefs: CommPrefs;
  /** id in Coincidental (simulated mapping) */
  pmsId: string | null;
  balance: number;
  plan?: TreatmentPlan;
  docs: PatientDoc[];
  flags: string[];
  /** a guardian contact is needed under 16 */
  guardian?: string;
}

export interface Enquiry {
  id: string;
  date: string;
  at: number;
  channel: Channel;
  source: "Google search" | "Referral" | "Website" | "Walk past" | "Social" | "Existing patient" | "Google Business Profile";
  name: string;
  phone: string;
  patientId?: string;
  typeId: string;
  request: string;
  prefContact: CommPrefs["channel"];
  status: "new" | "contacted" | "waitlist" | "booked" | "lost";
  lostReason?: string;
  apptId?: string;
  owner: string;
  answeredAt?: string;
  /** staff must handle: symptoms, medical questions, uncertain suitability */
  clinicalFlag?: string;
}

export interface WaitlistEntry {
  id: string;
  name: string;
  patientId?: string;
  enquiryId?: string;
  typeId: string;
  wants: string;
  addedAt: string;
  status: "waiting" | "offered" | "booked" | "removed";
  apptId?: string;
}

export interface ReleasedSlot {
  id: string;
  fromApptId: string;
  date: string;
  start: number;
  end: number;
  surgeryId: SurgeryId;
  staffId: string;
  at: string;
  status: "open" | "filled";
  filledBy?: string;
}

export interface Deposit {
  id: string;
  apptId: string;
  patientId: string;
  amount: number;
  method: "payment link" | "card on phone";
  status: "requested" | "paid" | "applied";
  requestedAt: string;
  paidAt?: string;
  appliedTo?: string;
}

export interface Invoice {
  id: string;
  patientId: string;
  apptId?: string;
  date: string;
  lines: ServiceLine[];
  total: number;
  depositApplied: number;
  balance: number;
  status: "issued" | "part paid" | "paid";
  payments: string[];
}

export type PayMethod = "card (POS)" | "payment link" | "cash" | "third-party finance";

export interface Payment {
  id: string;
  date: string;
  at: number;
  patientId?: string;
  invoiceId?: string;
  depositId?: string;
  amount: number;
  method: PayMethod;
  ref: string;
  /** posted to the practice ledger */
  posted: boolean;
  receipt?: string;
  note?: string;
}

export interface DailyClose {
  id: string;
  date: string;
  cutoff: string;
  observed: { card: number; cash: number; links: number; finance: number };
  status: "variance" | "reconciled";
  evidence: { id: string; label: string; by: string; at: string }[];
  missingReceipt: string;
  reconciledBy?: string;
  reconciledAt?: string;
}

export type RecallStatus = "due" | "held" | "drafted" | "approved" | "sent" | "booked";

export interface Recall {
  id: string;
  patientId: string;
  due: string;
  interval: string;
  setBy: string;
  setAt: string;
  status: RecallStatus;
  holdReason?: string;
  channel: CommPrefs["channel"];
  draft?: string;
  apptId?: string;
}

export interface ReviewRequest {
  id: string;
  patientId: string;
  apptId?: string;
  status: "held" | "drafted" | "approved" | "sent";
  holdReason?: string;
  draft?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  role: "reception" | "nurse" | "clinician" | "manager";
  required: boolean;
  stage: "before" | "during" | "after";
}

export interface SopVersion {
  v: string;
  status: "approved" | "pending" | "superseded" | "rejected";
  items: ChecklistItem[];
  change: string;
  proposedBy: string;
  proposedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface Sop {
  id: string;
  name: string;
  typeIds: string[];
  owner: string;
  clinicalReview: string;
  versions: SopVersion[];
  /** 30-day historical adherence, required items done / due */
  history: { done: number; due: number; visits: number };
}

export interface SopException {
  id: string;
  sopId: string;
  version: string;
  item: string;
  detail: string;
  apptIds: string[];
  openedBy: string;
  openedAt: string;
  status: "open" | "task" | "resolved";
  taskId?: string;
}

export interface Task {
  id: string;
  title: string;
  owner: string;
  due: string;
  status: "open" | "done";
  createdAt: string;
  source: string;
  link?: { page: string; label: string; ui?: Partial<UiState> };
}

export interface Approval {
  id: string;
  kind: "sop" | "recalls" | "close" | "policy";
  title: string;
  status: "pending" | "approved" | "rejected";
  requestedBy: string;
  at: string;
  ref: string;
}

export type AgentId = "coo" | "booking" | "recall" | "finance";

export interface AgentAction {
  id: string;
  agent: AgentId;
  title: string;
  detail: string;
  evidence: { label: string; ref?: string }[];
  draft?: string;
  status: "proposed" | "approved" | "rejected" | "handed to staff";
  kind: "offer-slot" | "post-receipt" | "approve-recalls" | "confirm-calls" | "reply-enquiry" | "clinical-handoff";
  ref: string;
  at: string;
}

export interface DentalEvent {
  id: string;
  date: string;
  at: number;
  actor: string;
  agent?: AgentId;
  kind: "enquiry" | "booking" | "deposit" | "visit" | "checklist" | "clinical" | "invoice" | "payment" | "recall" | "review" | "sop" | "close" | "kpi" | "task" | "agent" | "sync" | "role" | "comms" | "campaign";
  title: string;
  detail: string;
  patientId?: string;
  apptId?: string;
  ref?: string;
  source: string;
}

export interface SourceSystem {
  id: string;
  name: string;
  role: string;
  status: "simulated" | "access to verify" | "manual";
  lastRefresh: string;
  holds: string[];
  maps: { from: string; to: string }[];
  note: string;
  stale?: string;
}

export interface DataConflict {
  id: string;
  kind: "duplicate patient" | "missing field";
  title: string;
  detail: string;
  sourceId: string;
  patientIds: string[];
  status: "open" | "linked" | "kept separate";
}

export type KpiKind = "leading" | "lagging" | "operational";

export interface UiState {
  frontdesk: "overview" | "enquiries" | "today" | "comms";
  diary: "day" | "week" | "waitlist" | "rules" | "online" | "capacity";
  diaryDate: string;
  clinical: "today" | "playbooks" | "adoption" | "exceptions" | "improvement";
  growth: "overview" | "funnel" | "recalls" | "reviews" | "campaigns";
  finance: "today" | "payments" | "invoices" | "close" | "export";
  patients: "directory" | "journey" | "plans" | "followups" | "documents";
  patientId: string | null;
  enquiryId: string | null;
  sopId: string | null;
  visitApptId: string | null;
  invoiceId: string | null;
  kpiId: string | null;
  booking: BookingDraft | null;
  logEnquiry: boolean;
  experience: "booking" | null;
}

export interface BookingDraft {
  typeId?: string;
  patientId?: string;
  enquiryId?: string;
  waitlistId?: string;
  /** a proposed slot to start from */
  slot?: { date: string; start: number; staffId: string; surgeryId: SurgeryId };
  /** the appointment this flow created, once reserved */
  apptId?: string;
  rescheduleId?: string;
}

export interface DentalState {
  clock: { date: string; at: number };
  role: RoleId;
  staff: Staff[];
  surgeries: Surgery[];
  types: ApptType[];
  blocks: AvailBlock[];
  appointments: Appointment[];
  patients: Patient[];
  enquiries: Enquiry[];
  waitlist: WaitlistEntry[];
  released: ReleasedSlot[];
  deposits: Deposit[];
  invoices: Invoice[];
  payments: Payment[];
  closes: DailyClose[];
  recalls: Recall[];
  reviews: ReviewRequest[];
  sops: Sop[];
  exceptions: SopException[];
  tasks: Task[];
  approvals: Approval[];
  actions: AgentAction[];
  events: DentalEvent[];
  sources: SourceSystem[];
  conflicts: DataConflict[];
  comms: Communication[];
  templates: MessageTemplate[];
  campaigns: Campaign[];
  acks: SopAck[];
  kpiTargets: Record<string, number>;
  targetLog: { kpiId: string; from: number; to: number; by: string; at: string }[];
  kpiBoard: string[];
  kpiPeriod: "7d" | "30d" | "90d";
  seq: Record<string, number>;
  ui: UiState;
  /** one line the last action produced, for a toast */
  notice: { id: number; text: string; tone: "ok" | "warn" | "bad" } | null;
}

/* ── communications, campaigns and SOP acknowledgements ──────────────────────── */

/** One line in the front desk's contact log: a call logged by hand or a templated message (simulated). */
export interface Communication {
  id: string;
  patientId: string | null;
  /** who it was with, for people without a patient record */
  name: string;
  channel: CommPrefs["channel"];
  direction: "in" | "out";
  /** the template's name, or "Call log" */
  template: string;
  text: string;
  /** a callback stays open until someone rings back */
  status: "logged" | "sent" | "callback" | "done";
  date: string;
  at: number;
  by: string;
  ref?: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: "sms" | "email";
  /** care messages need care consent; marketing needs a yes to marketing */
  purpose: "care" | "marketing";
  text: string;
}

export interface Campaign {
  id: string;
  name: string;
  goal: string;
  channel: string;
  status: "draft" | "approved" | "sent";
  /** who proposed it: a staff id or "agent:<id>" */
  by: string;
  decidedBy?: string;
  /** counted when it was sent */
  audience?: number;
  excluded?: number;
  sentAt?: string;
}

/** A staff member's acknowledgement of a published SOP version. */
export interface SopAck {
  id: string;
  sopId: string;
  v: string;
  staffId: string;
  status: "pending" | "acknowledged";
  at?: string;
  due: string;
  remindedAt?: string;
}
