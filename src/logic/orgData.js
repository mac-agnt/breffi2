/* Agents › Org chart seed for the dental practice demo: Dr David O'Malley's two-surgery practice.
   Synthetic data only. Integrations, messages and payments are simulated.

   Same schema as the org chart design, so its original data can be pasted in:
   DEPTS, ORCH, AGENTS (built with A), EX, ACT, SCENARIOS and DATA.
   Pulse adds a few optional fields, all safe to leave out:
   - DEPTS[].lead: the team lead's id when it is not the team's own id.
   - shape, tint on any agent: its AgentFace. An agent whose id is an AGENT_DEFS id
     takes that agent's real shape and tint, and Message opens its chat in Agents › Team.
   - ask on any other agent: what its Message button asks Helios instead.
   Team colours are the agent tints in FACE_TINTS, so the chart adds no new colours.
   The four team leads are the practice's AGENT_DEFS agents: coo, booking, recall and finance. */
import { AGENT_DEFS, FACE_SHAPES, FACE_TINTS } from "./data";

const TINT = Object.fromEntries(FACE_TINTS.map((t) => [t[1], { tint: t[0], color: t[2] }]));
const REAL = Object.fromEntries(AGENT_DEFS.map((a) => [a.id, a]));
const roleOf = (id, fallback) => (REAL[id] && REAL[id].role) || fallback;

/* Left to right as a patient moves through the practice: the front desk, the visit, coming back, paying. */
export const DEPTS = [
  { id: "frontdesk", short: "Front desk", name: "Front desk & booking", lead: "booking", ...TINT.Sky },
  { id: "clinical", short: "Clinical ops", name: "Clinical operations", lead: "coo", ...TINT.Teal },
  { id: "growth", short: "Growth", name: "Recalls & growth", lead: "recall", ...TINT.Mint },
  { id: "finance", short: "Finance", name: "Finance & close", lead: "finance", ...TINT.Tangerine },
];

const leadOf = (dept) => {
  const d = DEPTS.find((x) => x.id === dept);
  return d ? d.lead || d.id : dept;
};

export const STATUS = { live: "Live", idle: "Idle", approval: "Waiting on a person", planned: "Planned" };

export const ORCH = {
  id: "orch", kind: "orch", dept: null, name: "Helios", status: "live",
  role: "Routes every signal to the right team",
  summary: "Reads each call note, voicemail, web form, WhatsApp and import as it lands, decides which team owns it and hands it over with the record attached. Anything that messages a patient, posts money or changes a policy waits for a person. Anything that sounds clinical goes straight to reception and a dentist.",
  triggers: ["A call or voicemail is logged", "A web form or practice email", "A WhatsApp to the practice phone", "The 07:00 import from Coincidental (simulated)", "A team lead escalates"],
  tools: ["Coincidental (simulated)", "Phone log", "Practice email", "WhatsApp", "Card terminal", "Google Sheets"],
  outputs: "A routed task with an owner, a due time and the patient or record it belongs to.",
  gate: "Patient messages, ledger postings and new SOP versions always wait for Dr O'Malley or Aoife. Pulse never assesses symptoms.",
  handoffs: [],
  shape: "wide-eyed", tint: TINT.Lime.tint,
};

/* What the orchestrator does, for its card. */
export const DUTIES = [
  ["Reads every call note, email, form and message", "M4 6h16v12H4z M4 7l8 6 8-6"],
  ["Routes each task to the team that owns it", "M16 3h5v5 M4 20 21 3 M21 16v5h-5 M15 15l6 6 M4 4l5 5"],
  ["Holds anything patient-facing for a person's yes", "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z M9 12l2 2 4-4"],
];

const A = (id, dept, name, role, status, summary, triggers, tools, outputs, handoffs, gate, extra) => {
  const real = REAL[id];
  return {
    id, dept, kind: id === leadOf(dept) ? "head" : "sub", name, role, status, summary, triggers, tools, outputs,
    handoffs: handoffs || [], gate: gate || "",
    shape: (extra && extra.shape) || (real && real.shape) || "",
    tint: (extra && extra.tint) || (real && real.tint) || "",
    ...(extra || {}),
  };
};

export const AGENTS = [
  /* Front desk & booking */
  A("booking", "frontdesk", "Front Desk & Booking", roleOf("booking", "Answers enquiries and keeps the diary full"), "approval",
    "Answers every enquiry and checks each freed slot against the booking rules. At 09:35 it matched Kevin Lynch's cancelled 14:15 to Róisín Gallagher on the waitlist. The offer waits for a person.",
    ["A call, voicemail, web form or WhatsApp", "A cancellation frees a slot", "Weekdays at 08:00: deposit links"], ["Diary", "Front desk log", "Payment links", "Practice email"],
    "A booking proposal that passes every rule, with the message drafted and held.", ["frontdesk.waitlist", "frontdesk.deposits", "clinical.handoff"],
    "Never books an emergency or reads symptoms. Those go to reception and a dentist."),
  A("frontdesk.enquiries", "frontdesk", "Enquiry Log", "Turns every contact into an enquiry", "live",
    "Logs each call, voicemail and web form with its source and a next step. Three came in since Friday: a voicemail, a whitening question and a new patient call.",
    ["A call is logged", "A web form or email arrives"], ["Front desk log", "Practice email", "Phone log"],
    "An enquiry with a source, a type and an owner.", ["booking", "growth.sources"], "",
    { ask: "Which enquiries are still waiting?" }),
  A("frontdesk.waitlist", "frontdesk", "Waitlist", "Keeps the waitlist in order", "live",
    "Holds WL-04 to WL-07 with what each person wants. Róisín Gallagher (WL-07) fits today's 14:15; Bríd Maguire still wants a morning hygiene visit.",
    ["A slot is released", "Someone asks to come in sooner"], ["Diary", "Front desk log"],
    "The best match for each freed slot, with the reason.", ["booking"], "",
    { ask: "Who is on the waitlist?" }),
  A("frontdesk.deposits", "frontdesk", "Deposit Links", "Sends and watches the €20 deposit links", "live",
    "Sends the deposit link for new patient exams and hygiene visits and checks them each morning. Three links for next week are unpaid; Emma is chasing them (TSK-209).",
    ["A visit is reserved", "Weekdays at 08:00"], ["Payment links", "Diary"],
    "A list of unpaid links for reception, every morning.", ["booking", "finance.payments"],
    "Links go out only after reception confirms the booking. No charge is ever made in the demo.", { ask: "Which deposits are unpaid?" }),
  A("frontdesk.reminders", "frontdesk", "Reminders", "Sends appointment reminders", "idle",
    "Sends the reminder 48 hours ahead from approved templates and flags anyone who hasn't replied.",
    ["48 hours before a visit"], ["Diary", "SMS and email templates"],
    "A reminder per booking, and a list of who hasn't confirmed.", ["booking"], "",
    { ask: "Who hasn't confirmed for tomorrow?" }),
  A("frontdesk.online", "frontdesk", "Online Booking", "Takes bookings from the website", "planned",
    "Will take bookings from the website once the Coincidental online booking module is confirmed with the vendor (TSK-210).",
    ["A booking from the website"], ["Diary", "Payment links"],
    "A reserved visit with its deposit link.", ["frontdesk.deposits"], "",
    { ask: "What would online booking need from Coincidental?" }),

  /* Clinical operations */
  A("coo", "clinical", "Practice Performance", roleOf("coo", "Watches how the practice runs and writes Monday's review"), "live",
    "Watches chair time, missed appointments and SOP adherence, and writes Monday's review. This morning: chairs 79.2% booked today, and missed appointments at 7.2% against a 5% target.",
    ["Mondays at 08:30", "A measure moves off target"], ["Diary", "SOP checklists", "Front desk log", "Finance"],
    "One weekly review with what moved and one suggested fix for each.", ["clinical.sops", "booking"],
    "It suggests changes. The owner decides them."),
  A("clinical.sops", "clinical", "SOP Checklists", "Runs each visit's checklist", "approval",
    "Runs the administrative checklist on every visit and holds new versions for approval. SOP-003 v1.3 makes recall review required and is waiting on Dr O'Malley.",
    ["A visit starts or ends", "A new version is drafted"], ["SOP checklists", "Diary"],
    "A ticked checklist per visit, and a version history.", ["clinical.exceptions", "recall"],
    "Clinical steps stay in the clinician's own protocol. Publishing a version needs the owner.", { ask: "What changes in SOP-003 v1.3?" }),
  A("clinical.exceptions", "clinical", "Exceptions", "Logs skipped steps", "live",
    "Logs every skipped required step and opens a task when a pattern repeats. EXC-014 became TSK-208; EXC-015, out-of-date medical history forms on two hygiene visits, is open.",
    ["A required step is skipped", "The same step is skipped twice in 30 days"], ["SOP checklists", "Tasks"],
    "An exception with the visits behind it, and a task when it repeats.", ["coo", "clinical.sops"], "",
    { ask: "Which SOP exceptions are open?" }),
  A("clinical.chairs", "clinical", "Chair Time", "Counts booked chair minutes", "live",
    "Counts confirmed minutes against staffed surgery minutes. 570 of 720 are booked today, before the 14:15 is refilled.",
    ["A booking changes", "Every morning at 07:00"], ["Diary"],
    "Chair time by day and by surgery.", ["coo", "frontdesk.waitlist"], "",
    { ask: "How full are the chairs this week?" }),
  A("clinical.lab", "clinical", "Lab Work", "Tracks lab cases out and back", "idle",
    "Tracks each case sent to Ardmore Dental Laboratory so a fit isn't booked before the work is back. Collections are Tuesday and Thursday.",
    ["A case is collected", "A case is due back"], ["Diary", "Practice email"],
    "An expected return date on every open case.", ["booking"], "",
    { ask: "Which lab cases are due back?" }),
  A("clinical.handoff", "clinical", "Clinical Handoff", "Passes anything clinical to a person", "live",
    "Anything that mentions pain, swelling or a symptom goes straight to reception and a dentist. Dermot Lyons's voicemail went to Dr Kavanagh to ring back.",
    ["A message mentions a symptom"], ["Front desk log", "Phone log"],
    "A handoff to a named dentist, logged against the enquiry.", ["booking"],
    "Never assesses symptoms or gives advice.", { ask: "Which calls were handed to a dentist?" }),

  /* Recalls & growth */
  A("recall", "growth", "Recall & Retention", roleOf("recall", "Brings patients back on time"), "approval",
    "Drafts recall reminders from the interval each clinician set and holds anyone it shouldn't message. 18 are due: 8 drafted for one approval, 4 due this week and 6 held with a reason.",
    ["Weekdays at 07:00", "A recall falls due"], ["Recalls", "Patient preferences", "SMS and email templates"],
    "Recall drafts ready for one approval, and a reason on every one held.", ["growth.reviews", "booking"],
    "Recalls use care preferences only. Sending needs a person."),
  A("growth.plans", "growth", "Treatment Plans", "Follows plans to a decision", "live",
    "Follows each presented plan to a decision. TP-031, Seán Murphy's €950 crown, is discussed with Dr Kavanagh at 12:15 today and the acceptance form is ready.",
    ["A plan is presented", "No decision after 14 days"], ["Treatment plans", "Signatures"],
    "A decision or a follow-up date on every plan.", ["finance.invoices"],
    "Never discusses clinical options. That is the dentist's conversation.", { ask: "Which treatment plans are undecided?" }),
  A("growth.reviews", "growth", "Reviews", "Asks for Google reviews", "approval",
    "Asks for a review after a visit, only where marketing consent is on file. RV-22 for Niamh Costello is drafted; RV-21 is held because no marketing preference is recorded.",
    ["A visit is checked out"], ["Patient preferences", "SMS and email templates"],
    "A review request drafted for a person to send.", ["recall"], "",
    { ask: "Which review requests are waiting?" }),
  A("growth.sources", "growth", "Enquiry Sources", "Tracks where new patients come from", "idle",
    "Counts new patients by source: Google search, the Business Profile, the website, referrals and walk-ins.",
    ["An enquiry is booked"], ["Front desk log"],
    "New patients by source, each month.", ["coo"], "",
    { ask: "Where are new patients coming from?" }),
  A("growth.reactivation", "growth", "Lapsed Patients", "Finds patients who haven't been back", "planned",
    "Will find patients with no visit in 18 months and no recall booked, once visit history comes over from Coincidental.",
    ["Monthly"], ["Patients", "Recalls"],
    "A list of lapsed patients with a care preference on file.", ["recall"], "",
    { ask: "How many patients haven't been in for over a year?" }),

  /* Finance & close */
  A("finance", "finance", "Finance & Close", roleOf("finance", "Closes each day to the euro"), "approval",
    "Runs the daily close against the card terminal, payment links, cash and patient finance. Friday is €50 out, all cash: receipt CASH-050 was scanned but never entered.",
    ["Weekdays at 18:30", "A batch or settlement lands"], ["Card terminal", "Payment links", "Paper receipts", "Google Sheets"],
    "A daily close with every euro matched, or the one line that explains the gap.", ["finance.cashbook", "finance.export"],
    "Posting to the ledger needs the owner's yes. No charge is ever made."),
  A("finance.payments", "finance", "Payments", "Matches payments to invoices", "live",
    "Matches each card, link and cash payment to its invoice. Two this morning: €60 from Fiona Brady and €65 from Niamh Costello.",
    ["A payment is taken", "A link is paid"], ["Card terminal", "Payment links"],
    "Every payment matched to an invoice.", ["finance", "finance.invoices"], "",
    { ask: "What was paid today?" }),
  A("finance.invoices", "finance", "Invoices", "Raises the bill at checkout", "live",
    "Raises the invoice at checkout with any deposit taken off. INV-4791 shows €50 owing until CASH-050 is posted.",
    ["A visit is checked out"], ["Diary", "Treatment plans"],
    "An invoice per visit and a balance per patient.", ["finance.payments"], "",
    { ask: "Who has a balance owing?" }),
  A("finance.cashbook", "finance", "Cash Book", "Keeps the Google Sheets cash book in step", "live",
    "Keeps the cash book the accountant reads in step with the ledger. Friday's receipt is the one line missing.",
    ["After each daily close"], ["Google Sheets"],
    "One set of numbers in the ledger and the cash book.", ["finance.export"], "",
    { ask: "Does the cash book match the ledger?" }),
  A("finance.export", "finance", "Accountant Export", "Builds the ledger CSV for Hegarty & Co", "idle",
    "Builds the export from posted lines only, for the period Brian asks for. November goes once Friday balances.",
    ["Month end", "The accountant asks"], ["Ledger", "Google Sheets"],
    "A ledger CSV for the selected period.", ["finance"],
    "Exports leave only when Aoife sends them.", { ask: "What goes in this month's export?" }),
  A("finance.patientfinance", "finance", "Patient Finance", "Matches finance settlements to plans", "idle",
    "Matches third-party patient finance settlements to the plans they pay for. Friday's €450 settlement is matched.",
    ["A settlement lands"], ["Patient finance", "Treatment plans"],
    "Each settlement matched to its plan and invoice.", ["finance"], "",
    { ask: "Which plans are on patient finance?" }),
];

/* Faces: agents without a real Pulse face take their team's tint and a shape no one else in the team has. */
const SHAPES = FACE_SHAPES.map((s) => s[0]);
DEPTS.forEach((d, di) => {
  const team = AGENTS.filter((a) => a.dept === d.id);
  const used = new Set(team.map((a) => a.shape).filter(Boolean));
  let k = di * 5;
  team.forEach((a) => {
    if (!a.tint) a.tint = d.tint;
    if (a.shape) return;
    while (used.has(SHAPES[k % SHAPES.length])) k++;
    a.shape = SHAPES[k % SHAPES.length];
    used.add(a.shape);
    k++;
  });
});

/* What each agent handles, for the inspector. */
export const EX = {
  "orch": ["Routing every new signal", "Holding drafts for a person", "Clinical messages to a dentist"],
  "booking": ["Freed slots", "Booking rules", "Drafted offers"],
  "frontdesk.enquiries": ["Calls and voicemails", "Web forms", "Enquiry sources"],
  "frontdesk.waitlist": ["Waitlist order", "Slot matches", "What each person wants"],
  "frontdesk.deposits": ["€20 deposit links", "Unpaid links", "Morning check"],
  "frontdesk.reminders": ["48-hour reminders", "Unconfirmed bookings", "Approved templates"],
  "frontdesk.online": ["Website bookings", "Deposit at booking", "Vendor questions"],
  "coo": ["Chair time", "Missed appointments", "Monday's review"],
  "clinical.sops": ["Visit checklists", "Version approvals", "SOP-003 v1.3"],
  "clinical.exceptions": ["Skipped steps", "Repeat patterns", "Exception tasks"],
  "clinical.chairs": ["Booked minutes", "Gaps by surgery", "Next 7 days"],
  "clinical.lab": ["Cases out", "Cases due back", "Collection days"],
  "clinical.handoff": ["Symptom mentions", "Dentist callbacks", "Handoff log"],
  "recall": ["Recall drafts", "Held recalls", "Care preferences"],
  "growth.plans": ["Presented plans", "Decisions", "Acceptance forms"],
  "growth.reviews": ["Review requests", "Marketing consent", "Held requests"],
  "growth.sources": ["Google search", "Business Profile", "Referrals"],
  "growth.reactivation": ["Lapsed patients", "No recall booked", "Visit history"],
  "finance": ["Daily close", "Variances", "Ledger postings"],
  "finance.payments": ["Card payments", "Link payments", "Cash receipts"],
  "finance.invoices": ["Checkout invoices", "Deposits applied", "Balances owing"],
  "finance.cashbook": ["Google Sheets rows", "Ledger match", "Missing lines"],
  "finance.export": ["Ledger CSV", "Posted lines only", "Hegarty & Co"],
  "finance.patientfinance": ["Settlements", "Plans paid over time", "Matching"],
};

/* What each agent is doing now. Live agents with more than one line cycle through them. */
export const ACT = {
  "orch": ["Routing Róisín Gallagher's call to Front desk", "Holding 8 recall drafts for a yes", "Filing a scanned receipt to Friday's close", "Passing a voicemail to Dr Kavanagh"],
  "booking": ["Matched the 14:15 to Róisín Gallagher at 09:35", "Checking the diary for other gaps"],
  "frontdesk.enquiries": ["Logging a new patient call", "Tagging an enquiry's source", "Checking the voicemail"],
  "frontdesk.waitlist": ["Matching WL-07 to the 14:15", "Checking Orla's mornings for WL-04", "Ordering the waitlist"],
  "frontdesk.deposits": ["3 links unpaid for next week", "Checking this morning's links", "Listing unpaid links for Emma"],
  "frontdesk.reminders": ["Next reminders at 16:00"],
  "frontdesk.online": ["Waiting on the vendor call (TSK-210)"],
  "coo": ["Weekly review written at 08:30", "Watching chair time today", "Comparing missed appointments to target"],
  "clinical.sops": ["Holding SOP-003 v1.3 for the owner", "Ticking this morning's checklists"],
  "clinical.exceptions": ["EXC-015 is open", "Checking this morning's checklists", "Linking EXC-014 to TSK-208"],
  "clinical.chairs": ["570 of 720 minutes booked today", "Counting the 14:15 gap", "Looking at the next 7 days"],
  "clinical.lab": ["Next collection on Tuesday"],
  "clinical.handoff": ["Dermot Lyons passed to Dr Kavanagh", "Watching new messages for symptoms"],
  "recall": ["Drafted 8 recalls at 07:05", "Holding 6 with a reason each"],
  "growth.plans": ["TP-031 consult at 12:15", "Acceptance form ready in Signatures"],
  "growth.reviews": ["RV-22 drafted for a person to send"],
  "growth.sources": ["Next count on the 1st"],
  "growth.reactivation": ["Waiting on visit history from Coincidental"],
  "finance": ["Traced Friday's €50 to CASH-050", "Next close at 18:30"],
  "finance.payments": ["€60 matched to INV-4801", "€65 matched to INV-4802", "Watching the card terminal"],
  "finance.invoices": ["INV-4791 shows €50 owing", "Raising this morning's invoices", "Applying deposits at checkout"],
  "finance.cashbook": ["One Friday receipt missing", "Checking the cash book against the ledger"],
  "finance.export": ["November export waits for Friday"],
  "finance.patientfinance": ["Friday's €450 settlement matched"],
};

/* Workflows the Run button plays: [agent id, what it does at that step], and the line it ends on. */
export const SCENARIOS = [
  { id: "slot", name: "A cancellation gets refilled", done: "Done. The 14:15 offer to Róisín is waiting for a person.", steps: [
    ["orch", "Emma logs Kevin Lynch's cancellation at 09:31. The 14:15 with Dr O'Malley is free."],
    ["clinical.chairs", "Chair time drops by 45 minutes in Surgery 2."],
    ["frontdesk.waitlist", "Róisín Gallagher (WL-07) wants a new patient check-up after 2pm today."],
    ["booking", "Checks every gap against the rules. Only Surgery 2 at 14:15 fits."],
    ["frontdesk.deposits", "Prepares the €20 deposit link, held until the booking is confirmed."]]},
  { id: "close", name: "Friday's close is out", done: "Done. CASH-050 is waiting for your yes.", steps: [
    ["finance", "At 18:00 Friday's takings are €1,850 against €1,800 in the ledger."],
    ["finance.payments", "Card, links and patient finance all match. The €50 gap is cash."],
    ["finance.cashbook", "The Google Sheets cash book is missing one Friday receipt too."],
    ["finance.invoices", "INV-4791 still shows €50 owing for Sarah Quinn."],
    ["finance", "Finds receipt CASH-050, scanned at 18:02, and proposes posting it once."]]},
  { id: "recall", name: "Recalls fall due", done: "Done. 8 recall reminders wait for one approval.", steps: [
    ["orch", "Weekdays at 07:00, the recall run starts."],
    ["recall", "18 patients are due. Checks each one's care preference and interval."],
    ["clinical.sops", "Confirms each interval was set by the clinician at the last exam."],
    ["recall", "8 drafted. 6 held: a letter, no preference, a guardian, a duplicate, an interval to confirm, phone only."],
    ["booking", "Keeps time in the diary for replies this week."]]},
  { id: "sop", name: "A skipped step becomes a new version", done: "Done. SOP-003 v1.3 waits for Dr O'Malley.", steps: [
    ["clinical.exceptions", "Recall review was skipped on 4 of 23 new patient visits. Opens EXC-014."],
    ["coo", "Flags it in the weekly review: 4 patients left with no recall date."],
    ["clinical.sops", "Aoife drafts v1.3 (TSK-208): recall review becomes required."],
    ["recall", "Will pick up the date reception confirms at checkout."],
    ["clinical.sops", "Holds v1.3 for the owner's approval."]]},
  { id: "voicemail", name: "A voicemail mentions pain", done: "Done. Dr Kavanagh is ringing him back. Pulse assessed nothing.", steps: [
    ["orch", "Dermot Lyons leaves a voicemail on Friday at 17:52."],
    ["frontdesk.enquiries", "Logs it as ENQ-062."],
    ["clinical.handoff", "It mentions pain and swelling, so it goes straight to reception and a dentist."],
    ["booking", "Books nothing itself and drafts nothing to the patient."]]},
];

/* Data layer: what each team keeps in the shared database, and which agents use each table. */
export const DATA = {
  frontdesk: { name: "Front desk data", tables: [["Enquiries", ["frontdesk.enquiries", "booking", "growth.sources"]], ["Appointments", ["booking", "frontdesk.reminders", "clinical.chairs"]], ["Waitlist", ["frontdesk.waitlist", "booking"]], ["Deposits", ["frontdesk.deposits", "finance.payments"]]] },
  clinical: { name: "Clinical ops data", tables: [["SOP checklists", ["clinical.sops", "coo"]], ["SOP exceptions", ["clinical.exceptions", "coo"]], ["Chair time", ["clinical.chairs", "coo"]], ["Lab cases", ["clinical.lab"]], ["Clinical handoffs", ["clinical.handoff", "booking"]]] },
  growth: { name: "Growth data", tables: [["Patients", ["recall", "growth.reactivation", "booking"]], ["Recalls", ["recall"]], ["Treatment plans", ["growth.plans", "finance.patientfinance"]], ["Review requests", ["growth.reviews"]]] },
  finance: { name: "Finance data", tables: [["Invoices", ["finance.invoices", "finance"]], ["Payments", ["finance.payments", "finance"]], ["Daily closes", ["finance", "finance.cashbook"]], ["Cash receipts", ["finance", "finance.cashbook"]], ["Ledger export", ["finance.export"]]] },
};

/* The one database underneath. */
export const DB = {
  name: "Practice database",
  blurb: "One place for the front desk, the surgeries and the books. Coincidental stays the system of record: its import here is simulated and read-only, and anything that leaves the practice waits for a person.",
  syncs: ["Coincidental", "Card terminal", "Payment links", "Google Sheets", "WhatsApp"],
};

/* The connectors: each tool that used to be a silo, what it holds, where that lands and who
   watches it. Re-skin them here. Every one is live: the demo shows the tools working.
   All of them are simulated in this demo. Nothing is read from or written to a real system.
   - id: the tool's key in the brand logo file under components/, which draws its real logo.
     A tool with no logo on file shows its initials.
   - last: when it last synced. note: an optional line of reassurance under what it brings in.
   - holds: what sits in the tool, with a count each (sample figures, like the rest of the seed).
   - feeds: the DATA teams it lands in. by: the agent that looks after it (an agent id, or "orch"). */
export const CONNECTORS = [
  { id: "coincidental", name: "Coincidental", status: "live", last: "Simulated import at 07:00",
    brings: "Brings in patients, appointments, treatment plans and payments from the practice's system of record.",
    note: "Read-only and simulated. API access and online booking are to confirm with the vendor (TSK-210). Nothing writes back.",
    holds: [["Patients", "1,148"], ["Appointments", "312"], ["Treatment plans", "64"], ["Payments", "2,410"]],
    feeds: ["frontdesk", "growth", "finance"], by: "orch", how: "Read by" },
  { id: "phone", name: "Phone and voicemail", status: "live", last: "Last call logged 09:31",
    brings: "Brings in call notes and voicemails, logged by reception as enquiries.",
    holds: [["Calls logged", "1,862"], ["Voicemails", "214"], ["Enquiries", "1,047"], ["Callbacks", "388"]],
    feeds: ["frontdesk"], by: "frontdesk.enquiries", how: "Logged by" },
  { id: "email", name: "Practice email", status: "live", last: "Last read 09:30",
    brings: "Brings in website forms, patient emails, lab notices and the accountant's threads.",
    note: "Helios reads and files. Nothing is sent without a person's yes.",
    holds: [["Threads", "6,240"], ["Web forms", "512"], ["Lab notices", "386"], ["Attachments filed", "1,904"]],
    feeds: ["frontdesk", "clinical", "finance"], by: "orch", how: "Read by" },
  { id: "whatsapp", name: "WhatsApp", status: "live", last: "Last message 09:30",
    brings: "Brings in messages to the practice phone: questions, rebooking requests and waitlist replies.",
    note: "Simulated. What may be read is to confirm before any real use.",
    holds: [["Conversations", "1,236"], ["Rebooking requests", "418"], ["Waitlist replies", "97"], ["Directions asked", "64"]],
    feeds: ["frontdesk"], by: "booking", how: "Routed by" },
  { id: "paper", name: "Paper forms and receipts", status: "live", last: "Last scan Fri 18:02",
    brings: "Brings in scanned medical history forms, consent forms and cash receipts.",
    holds: [["Medical history forms", "1,092"], ["Consent forms", "348"], ["Cash receipts", "1,410"], ["Other scans", "226"]],
    feeds: ["clinical", "finance"], by: "finance", how: "Matched by" },
  { id: "card", name: "Card terminal", status: "live", last: "Last batch line 09:39",
    brings: "Brings in card payments taken at checkout, batch by batch.",
    note: "Provider to confirm. Payments here are simulated; no real charge is made.",
    holds: [["Card payments", "2,104"], ["Daily batches", "512"], ["Refunds", "41"], ["Terminals", "2"]],
    feeds: ["finance"], by: "finance.payments", how: "Matched by" },
  { id: "links", name: "Payment links", status: "live", last: "Last payment 09:12",
    brings: "Brings in deposit links and the payments made through them.",
    holds: [["Links sent", "1,326"], ["Deposits paid", "1,188"], ["Unpaid links", "3"], ["Payouts", "96"]],
    feeds: ["frontdesk", "finance"], by: "frontdesk.deposits", how: "Watched by" },
  { id: "sheets", name: "Google Sheets cash book", status: "live", last: "Last row Fri 18:20",
    brings: "Brings in the cash book the practice keeps for the accountant.",
    holds: [["Ledger rows", "4,860"], ["Weeks", "104"], ["Cash lines", "1,402"], ["Notes", "212"]],
    feeds: ["finance"], by: "finance.cashbook", how: "Kept in step by" },
  { id: "accountant", name: "Accountant export", status: "live", last: "Last export Fri 18:30",
    brings: "Sends a ledger CSV of posted lines to Hegarty & Co. It reads nothing back.",
    holds: [["Exports", "23"], ["Rows exported", "11,240"], ["Periods", "12"], ["Queries answered", "38"]],
    feeds: ["finance"], by: "finance.export", how: "Built by" },
];

/* What each table holds and where it comes from: [rows, the connector that feeds it or ""].
   Keyed by the table names in DATA. Sample figures; a table with no connector is made in Pulse. */
export const TABLE_ROWS = {
  "Enquiries": ["1,047", "phone"], "Appointments": ["312", "coincidental"], "Waitlist": ["4", ""], "Deposits": ["1,188", "links"],
  "SOP checklists": ["586", ""], "SOP exceptions": ["15", ""], "Chair time": ["260", ""], "Lab cases": ["74", "email"], "Clinical handoffs": ["112", ""],
  "Patients": ["1,148", "coincidental"], "Recalls": ["18", ""], "Treatment plans": ["64", "coincidental"], "Review requests": ["22", ""],
  "Invoices": ["3,212", "coincidental"], "Payments": ["2,410", "coincidental"], "Daily closes": ["260", ""], "Cash receipts": ["1,410", "paper"], "Ledger export": ["23", "accountant"],
};
