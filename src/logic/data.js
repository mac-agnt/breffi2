/* Demo data and pure helpers for Dental Practice OS. Every record here is synthetic. */

const INK="var(--ink)", BODY="var(--body)", DIM="var(--dim)", FAINT="var(--faint)";
const LIME="var(--accent)", GREEN="var(--ok)", AMBER="var(--warn)", RED="var(--bad)", NEUTRAL="var(--neutral)";
const MONO="var(--mono)";

const ICONS = {
  navHome:"M12 3.2 3.6 9.1v10a1.5 1.5 0 0 0 1.5 1.5h13.8a1.5 1.5 0 0 0 1.5-1.5v-10L12 3.2Z M8.9 13.1h2l1-2.6 1.5 5 1.1-2.4h1.6",
  navAgents:"M12 2.4v2.3 M12 2.4a.9.9 0 1 0 0-.02 M8.2 6.5h7.6A2.2 2.2 0 0 1 18 8.7v5.1a2.2 2.2 0 0 1-2.2 2.2H8.2A2.2 2.2 0 0 1 6 13.8V8.7a2.2 2.2 0 0 1 2.2-2.2Z M9.9 10.6v1.4 M14.1 10.6v1.4 M6 10h-1.9 M18 10h1.9 M9.2 18.6h5.6 M9.2 21.2h5.6",
  navDash:"M4 5.6h7.2v5.1H4V5.6Z M13.6 5.6H20v8.6h-6.4V5.6Z M4 13.1h7.2v5.3H4v-5.3Z M13.6 16.6H20v1.8h-6.4v-1.8Z",
  navWork:"M9.4 4.4h5.2a1.4 1.4 0 0 1 1.4 1.4v1.1h2.4A1.6 1.6 0 0 1 20 8.5v9.1a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.6V8.5a1.6 1.6 0 0 1 1.6-1.6H8V5.8a1.4 1.4 0 0 1 1.4-1.4Z M8 6.9h8 M9.6 13.3l1.8 1.8 3.4-3.6",
  navRecords:"M12 3.6c3.9 0 7 1.1 7 2.5S15.9 8.6 12 8.6 5 7.5 5 6.1 8.1 3.6 12 3.6Z M5 6.1v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6.1 M5 11.8v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5.7",
  navActivity:"M4.6 4.6h14.8A1.6 1.6 0 0 1 21 6.2v11.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8V6.2a1.6 1.6 0 0 1 1.6-1.6Z M6 12.4h2.2l1.5-4.1 2.3 8 1.9-5.4 1.2 1.5H18",
  navAdmin:"M12 2.9 5 5.6v5.9c0 4 2.8 7.1 7 8.6 4.2-1.5 7-4.6 7-8.6V5.6L12 2.9Z M12 8.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z M8.8 16.3a3.6 3.6 0 0 1 6.4 0",
  helios:"M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z M8 12h1.6l1.2-2.6 1.6 5 1.4-2.4H16",
  inbox:"M3 13h4l1.5 3h7l1.5-3h4 M3 13l2.4-7A2 2 0 0 1 7.3 4.6h9.4a2 2 0 0 1 1.9 1.4L21 13v4.4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13Z",
  work:"M6 4.6h12a1.6 1.6 0 0 1 1.6 1.6v12.2A1.6 1.6 0 0 1 18 20H6a1.6 1.6 0 0 1-1.6-1.6V6.2A1.6 1.6 0 0 1 6 4.6Z M8.4 10.4l1.9 1.9 3.9-3.9 M8.4 15.6h7.2",
  approvals:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  insights:"M4.5 19.5V13 M9.7 19.5V7.5 M14.9 19.5v-8 M20 19.5V5",
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  orgs:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5 M7.5 15.5h2.5",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  locations:"M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
  visits:"M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z M9 13.5l1.6 1.6 3.4-3.4",
  autos:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  agents:"M8.5 3.6h7A2.4 2.4 0 0 1 17.9 6v5.6a2.4 2.4 0 0 1-2.4 2.4h-7A2.4 2.4 0 0 1 6.1 11.6V6a2.4 2.4 0 0 1 2.4-2.4Z M9.6 8.2h.01 M14.4 8.2h.01 M12 14v2.6 M7.6 20.4h8.8 M12 16.6c-2.4 0-4.4 1.7-4.4 3.8h8.8c0-2.1-2-3.8-4.4-3.8Z",
  dash:"M4.4 4.4h6v6h-6v-6Z M13.6 4.4h6v3.6h-6V4.4Z M13.6 11.6h6v8h-6v-8Z M4.4 14h6v5.6h-6V14Z",
  files:"M5 7.2a1.8 1.8 0 0 1 1.8-1.8h3l1.8 2.2h5.6A1.8 1.8 0 0 1 19 9.4v7.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 16.8V7.2Z",
  pulseLine:"M2.5 12.5h3.6l2.1-6.4 3.2 12.2 2.6-8.4 1.8 2.6h5.7",
  records:"M6.4 3.6h7.4l4.2 4.2v12.6H6.4V3.6Z M13.4 3.8v4.2h4.2 M9 12.4h6 M9 16h4",
  tree:"M4.5 6h5 M4.5 12h5 M4.5 18h5 M12.5 6h7 M12.5 12h7 M12.5 18h7",
  graph:"M7 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M17.6 10.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M9.4 21.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M8.6 6.4l7.6 2.6 M15.8 11.4l-5.6 5.2",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  brief:"M3.5 17.5h17 M7 17.5a5 5 0 0 1 10 0 M12 5v2.6 M5.4 9.9l1.8 1.3 M18.6 9.9l-1.8 1.3 M9 20.5h6"
};

/* Ontology stays first and is never removed (PulseLogic enforces this too). */
const REC_SECTIONS = [
  {id:"ontology", label:"Ontology", blurb:"How every practice record connects: patients, appointments, payments, recalls and the SOP behind each visit."},
  {id:"files", label:"Files", blurb:"SOPs, policies, close reports and forms, indexed where Helios can read them."},
  {id:"contacts", label:"Contacts", blurb:"The practice team, synthetic patients and the suppliers the practice deals with."},
  {id:"data", label:"Data", blurb:"The tools that used to be silos, the one database they feed, and each team's tables."}
];

const CONTACTS = [
  ["Aoife Malone","Practice manager","aoife@practice.example","Demo practice","staff","var(--accent)"],
  ["Emma Fitzgerald","Reception","emma@practice.example","Demo practice","staff","#ffd35c"],
  ["Dr Sinéad Kavanagh","Associate dentist","sinead@practice.example","Demo practice","staff","#a98bff"],
  ["Orla Brennan","Dental hygienist","orla@practice.example","Demo practice","staff","#4fdaa0"],
  ["Ciara Doyle","Dental nurse, Surgery 1","ciara@practice.example","Demo practice","staff","#ff7b8f"],
  ["Méabh Tobin","Dental nurse, Surgery 2","meabh@practice.example","Demo practice","staff","#38cfd0"],
  ["Brian Hegarty","External accountant","brian@hegarty.example","Hegarty & Co","external","#b5e655"],
  ["Róisín Gallagher","New patient, waitlist","roisin.g@mail.example","Patient","patient","#9fd6f0"],
  ["Sarah Quinn","Patient","sarah.q@mail.example","Patient","patient","#e6c78a"],
  ["Laoise Kenny","Enquiry, whitening","laoise.k@mail.example","Patient","patient","#c8b4f0"],
  ["Hazel Cunningham","New patient","hazel.c@mail.example","Patient","patient","#a8e0c0"],
  ["Niall Brophy","Lab manager","niall@kestrellab.example","Kestrel Dental Lab","supplier","#e2a08c"]
];

const FILE_TREE = [
  {type:"folder", id:"f-sop", name:"Policies and SOPs", depth:0},
  {type:"file", id:"fl-1", name:"SOP-003 New patient examination v1.3 (draft).pdf", depth:1, parent:"f-sop", indexed:true,
   path:"Policies and SOPs / Procedures", title:"SOP-003 New patient examination, v1.3 draft",
   facts:[["TYPE","PDF · 3 pages"],["ADDED","27 Nov 2026"],["INDEXED","All 3 pages"],["OWNER","Aoife Malone"]],
   body:["v1.3 makes recall review a required step before checkout on every new patient examination.",
     "It follows exception EXC-014: recall review was skipped on 4 of 23 new patient visits in the last 30 days, so 4 patients left with no recall date.",
     "It waits for the owner to publish. v1.2 stays live until then."],
   links:[["SOP-003","record"],["Aoife Malone","person"],["New patient examination","workflow"]]},
  {type:"file", id:"fl-2", name:"Deposit policy, new patient and hygiene.pdf", depth:1, parent:"f-sop", indexed:true,
   path:"Policies and SOPs / Booking rules", title:"Deposit policy, new patient and hygiene",
   facts:[["TYPE","PDF · 1 page"],["APPROVED","20 Nov 2026"],["INDEXED","1 page"],["OWNER","Dr David O'Malley"]],
   body:["A €20 deposit holds a new patient examination or a hygiene visit. It comes off the fee on the day.",
     "A reserved slot without its deposit doesn't count as booked, and reception calls before releasing it."],
   links:[["Booking rules","record"],["Dr David O'Malley","person"]]},
  {type:"file", id:"fl-3", name:"Recall and contact preferences.pdf", depth:1, parent:"f-sop", indexed:true,
   path:"Policies and SOPs / Patient contact", title:"Recall and contact preferences",
   facts:[["TYPE","PDF · 2 pages"],["ADDED","4 Sep 2026"],["INDEXED","Both pages"],["OWNER","Aoife Malone"]],
   body:["Recalls follow the care-message preference on file. Marketing preferences are never used for recalls.",
     "Under-16s need a guardian contact before any message. Patients who prefer letters get one printed and posted by reception."],
   links:[["Recall & Retention","workflow"],["Aoife Malone","person"]]},
  {type:"folder", id:"f-fin", name:"Finance", depth:0},
  {type:"file", id:"fl-4", name:"Daily close, Fri 27 Nov.pdf", depth:1, parent:"f-fin", indexed:true,
   path:"Finance / Daily close", title:"Daily close, Friday 27 November",
   facts:[["TYPE","PDF · 2 pages"],["ADDED","27 Nov 2026"],["INDEXED","Both pages"],["OWNER","Aoife Malone"]],
   body:["Cutoff 18:00. Card €700, cash €150, payment links €550 and finance €450: €1,850 taken.",
     "The ledger shows €1,800, so the day is €50 out, all of it cash.",
     "Receipt CASH-050 (€50, Sarah Quinn, 16:20) was scanned at 18:02 and is not yet posted."],
   links:[["Sarah Quinn","person"],["CASH-050","invoice"],["Finance & Close","workflow"]]},
  {type:"file", id:"fl-5", name:"CASH-050 paper receipt.pdf", depth:1, parent:"f-fin", indexed:true,
   path:"Finance / Receipts", title:"CASH-050, paper receipt",
   facts:[["TYPE","PDF · 1 page"],["VALUE","€50"],["SCANNED","27 Nov, 18:02"],["OWNER","Aoife Malone"]],
   body:["Cash receipt for €50 from Sarah Quinn at 16:20 on Friday 27 November, against INV-4791.",
     "The matching payment PAY-2712 is in Pulse but not posted to the ledger. Posting it once closes Friday."],
   links:[["Sarah Quinn","person"],["INV-4791","invoice"]]},
  {type:"folder", id:"f-forms", name:"Patient forms", depth:0},
  {type:"file", id:"fl-6", name:"Medical history form, blank.pdf", depth:1, parent:"f-forms", indexed:false,
   path:"Patient forms / Templates", title:"Medical history form, blank",
   facts:[["TYPE","PDF · 2 pages"],["ADDED","2 Feb 2026"],["INDEXED","Not indexed"],["OWNER","Reception"]],
   body:["The blank form new patients complete before their first examination.",
     "Completed forms are clinical records and are not stored in this demo."],
   links:[["New patient examination","workflow"]]}
];

const ONTO_NODES = [
  ["Patient","entity",500,300,1,"One record per patient. Synthetic in this demo; the practice system would be the source of truth."],
  ["Appointment","entity",300,190,1,"A time, a surgery, a clinician and a type: reserved, confirmed, checked in, complete or checked out."],
  ["Staff","entity",700,190,1,"Dentists, hygienist, nurses, reception and the practice manager, with what each may book."],
  ["Enquiry","entity",250,430,1,"Phone, web or walk-in. Becomes a booking, a waitlist entry or a handoff to staff."],
  ["Recall","entity",690,430,1,"When the patient is due back, set by the clinician, and the reminder drafted against their preference."],
  ["Treatment plan","entity",140,300,0,"Proposed treatment, its value and the patient's decision."],
  ["Surgery","entity",190,95,0,"A room with its kit. Booking rules check the surgery can take the appointment type."],
  ["Deposit","ledger",110,195,0,"€20 that holds a reserved new patient or hygiene slot until it is paid."],
  ["Invoice","ledger",390,95,0,"Completion lines priced from the fee list, with the balance the patient owes."],
  ["Payment","ledger",620,95,0,"Card, cash, payment link or finance, posted to the ledger and checked at the daily close."],
  ["Visit","module",860,320,0,"What happened in the chair: the SOP checklist and the completion lines that become the invoice."],
  ["SOP","module",860,470,0,"The versioned checklist each visit type runs from. A new version needs the owner's approval."],
  ["books","predicate",400,245,0,"Patient → Appointment."],
  ["treats","predicate",500,190,0,"Staff → Appointment."],
  ["becomes","predicate",375,365,0,"Enquiry → Patient."],
  ["due for","predicate",595,365,0,"Patient → Recall."],
  ["paid by","predicate",505,95,0,"Invoice → Payment."]
];

const ONTO_EDGES = [
  [500,300,300,190],[500,300,250,430],[500,300,690,430],[500,300,390,95],
  [500,300,140,300],[500,300,860,320],[300,190,700,190],[300,190,190,95],
  [300,190,110,195],[700,190,860,320],[860,320,860,470],[390,95,620,95]
];

const REC_TEMPLATES = [
  ["Field sheet","Records","Labelled fields in a grid. The default for a patient, a supplier or a surgery.",
   "M5 5.5h14v13H5v-13Z M5 10h14 M12 10v8.5","grid"],
  ["Contact card","Records","A portrait, key fields and every linked record in one compact panel.",
   "M12 11.5a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z M5.5 19c.8-3 3.3-4.7 6.5-4.7s5.7 1.7 6.5 4.7","card"],
  ["Directory","Records","A sortable table of many records at once, built for lists.",
   "M4.5 6.5h15 M4.5 12h15 M4.5 17.5h15 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01","rows"],
  ["Timeline","Case work","Ordered events with who did what and when. Good for a complaint or a treatment plan.",
   "M12 3.5v17 M12 7.5h6 M12 13h-6 M12 18h6","timeline"],
  ["Kanban board","Case work","Cards in columns by status. For anything that moves through stages, like lab work.",
   "M5 5h4.5v14H5V5Z M9.75 5h4.5v9h-4.5V5Z M14.5 5H19v6h-4.5V5Z","kanban"],
  ["Checklist","Case work","Ticked steps in order, with an owner and a due date on each.",
   "M5 6.5h2l1.4 1.4L11 5.5 M5 12.5h2l1.4 1.4 2.6-2.4 M5 18.5h2l1.4 1.4 2.6-2.4 M15 6.5h4 M15 12.5h4 M15 18.5h4","checklist"],
  ["Ledger","Finance","Rows and running totals. For anything with amounts and dates.",
   "M4 6h16 M4 12h16 M4 18h16 M9 3.5v17","ledger"],
  ["Invoice","Finance","Line items, totals and a status. Built to be sent, not just stored.",
   "M7 3.5h10v17H7v-17Z M9.5 8h5 M9.5 11.5h5 M9.5 15h3","invoice"],
  ["Document","Notes","Long-form text with linked records pulled out down the side.",
   "M7 3.5h7l5 5v12H7v-17Z M14 3.7v5h5 M10 13h6 M10 16.5h4","document"],
  ["Gallery","Notes","A wall of images and files with a caption on each, for a surgery or a piece of kit.",
   "M4.5 6h6v6h-6V6Z M13.5 6h6v6h-6V6Z M4.5 14h6v4h-6v-4Z M13.5 14h6v4h-6v-4Z","gallery"],
  ["Map & locations","Ops","A pinboard of places, with the record's fields beside each pin.",
   "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z","map"],
  ["Schedule","Ops","A calendar of bookings against this record, with recurring rules.",
   "M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z","schedule"]
];
const REC_TEMPLATE_CATS = ["All","Records","Case work","Finance","Notes","Ops"];

/* ---- admin hub ---- */
/* ---- admin hub: 13 settings areas in five groups ---- */
const PEOPLE = [
  ["Aoife Malone","Practice manager","aoife@practice.example","The practice","active","Admin","2 min ago"],
  ["Emma Fitzgerald","Reception","emma@practice.example","The practice","active","Standard","1 min ago"],
  ["Dr Sinéad Kavanagh","Associate dentist","sinead@practice.example","The practice","active","Manager","12 min ago"],
  ["Orla Brennan","Dental hygienist","orla@practice.example","The practice","active","Standard","31 min ago"],
  ["Ciara Doyle","Dental nurse","ciara@practice.example","The practice","active","Standard","9 min ago"],
  ["Méabh Tobin","Dental nurse","meabh@practice.example","The practice","active","Standard","22 min ago"],
  ["Brian Hegarty","Accountant · Hegarty & Co","brian@hegarty.example","Remote","external","External","3 days ago"]
];
const ROLE_LEVELS = ["Admin","Manager","Standard","External"];
const PERM_KEYS = [["view","View records"],["edit","Edit records"],["approve","Approve payments"]];
const GRANT_DEFS = [
  ["view","View records","Read anything in scope"],
  ["edit","Edit records","Create and change records"],
  ["approve","Approve decisions","Say yes to parked work"],
  ["pay","Release payments","Send money out"],
  ["export","Export data","Download and share out"],
  ["agents","Manage agents","Create and grant agents"],
  ["settings","Change settings","Modules, roles, integrations"],
  ["audit","Read the audit log","Every action, everyone"]
];
const ROLE_SCOPES = ["All records","Their location","Assigned only"];
const DEFAULT_PERMS = {Admin:{view:true,edit:true,approve:true}, Manager:{view:true,edit:true,approve:true},
  Standard:{view:true,edit:true,approve:false}, External:{view:true,edit:false,approve:false}};
const INTEGRATIONS = [
  {name:"Coincidental", blurb:"The practice management system: patients, appointments and charts. Pulse would read it once access is agreed. Until then this demo runs on synthetic records.", tint:"#38cfd0", status:"access to verify", statusKind:"off",
   glyph:"M4 8 12 4.5 20 8 12 11.5 4 8Z M4 13 12 16.5 20 13 M4 18 12 21.5 20 18",
   lastSync:"Not connected", usage:"Synthetic records in the demo", auth:"To agree with the vendor", scopes:[]},
  {name:"Gmail", blurb:"The practice inbox. Enquiries and lab emails attach to the patient or supplier they mention. Simulated in this demo.", tint:"#ea4335", status:"simulated", statusKind:"ok",
   glyph:"M4 7.2 12 13 20 7.2 M4 7.2v10.6h16V7.2 M4 7.2 8.5 4h7L20 7.2",
   lastSync:"Demo data", usage:"12 enquiries this week", auth:"OAuth 2.0", scopes:["Read","Draft"]},
  {name:"Stripe", blurb:"Deposit and payment links. A paid link marks the deposit paid and the slot booked. Simulated: no money moves.", tint:"#635bff", status:"simulated", statusKind:"ok",
   glyph:"M4.5 12a7.5 7.5 0 0 1 12.8-5.3 M19.5 12a7.5 7.5 0 0 1-12.8 5.3 M17.3 4v3.3h-3.3 M6.7 20v-3.3H10",
   lastSync:"Demo data", usage:"3 deposit links open", auth:"API key", scopes:["Read","Create links"]},
  {name:"Xero", blurb:"The ledger behind the daily close. Posted payments land here and the close checks them. Simulated in this demo.", tint:"#13b5ea", status:"simulated", statusKind:"ok",
   glyph:"M12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z M12 4v3.4 M12 16.6V20 M4 12h3.4 M16.6 12H20 M6.5 6.5l2.4 2.4 M15.1 15.1l2.4 2.4 M17.5 6.5l-2.4 2.4 M8.9 15.1l-2.4 2.4",
   lastSync:"Demo data", usage:"Friday's close", auth:"OAuth 2.0", scopes:["Read","Write"]},
  {name:"WhatsApp Business", blurb:"Recall and appointment reminders, drafted by agents and sent only after a yes. Simulated: nothing leaves the demo.", tint:"#25d366", status:"simulated", statusKind:"ok",
   glyph:"M4 19.5 5.3 15A7.7 7.7 0 1 1 8.6 18.2L4 19.5Z M8.6 10.3c0 3 2.4 5.4 5.4 5.4",
   lastSync:"Demo data", usage:"8 recall drafts waiting", auth:"API key", scopes:["Send"]},
  {name:"Google Business Profile", blurb:"Where most new patients find the practice. Enquiries and review requests tie back to the patient. Simulated.", tint:"#4285f4", status:"simulated", statusKind:"ok",
   glyph:"M3.5 12 20.5 4 16 20l-3.4-6.6L3.5 12Z",
   lastSync:"Demo data", usage:"14 of 34 enquiries", auth:"OAuth 2.0", scopes:["Read"]},
  {name:"Composio", blurb:"One connector for the long tail of tools, so a new system does not need a new build.", tint:DIM, status:"not connected", statusKind:"off",
   glyph:"M9 3v5 M15 3v5 M6 8h12v3.5a6 6 0 0 1-12 0V8Z M12 17.5V21",
   lastSync:"Not connected", usage:"None", auth:"None", scopes:[]}
];

/* Background catalogue. Each entry is pure CSS so a tile is the real thing at
   thumbnail size, not a picture of it. */
const BG_DEFS = [
  {id:"bloom", name:"Bloom", cat:"Signature",
   css:"background:radial-gradient(60% 48% at 50% 34%, var(--accent-faint), transparent 72%), radial-gradient(44% 38% at 16% 84%, rgba(255,255,255,.05), transparent 70%)",
   thumb:"background:radial-gradient(62% 58% at 46% 34%, var(--accent-soft), transparent 74%), radial-gradient(50% 46% at 82% 84%, rgba(255,255,255,.08), transparent 72%), var(--surface-2)"},
  {id:"mist", name:"Mist", cat:"Signature",
   css:"background:radial-gradient(52% 44% at 24% 22%, rgba(255,255,255,.07), transparent 70%), radial-gradient(56% 46% at 80% 76%, rgba(255,255,255,.05), transparent 72%)",
   thumb:"background:radial-gradient(58% 52% at 24% 22%, rgba(255,255,255,.16), transparent 72%), radial-gradient(60% 54% at 82% 78%, rgba(255,255,255,.10), transparent 74%), var(--surface-2)"},
  {id:"grid", name:"Grid", cat:"Signature",
   css:"background-image:linear-gradient(var(--border) 1px, transparent 1px),linear-gradient(90deg, var(--border) 1px, transparent 1px);background-size:56px 56px;mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%);-webkit-mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%)",
   thumb:"background-color:var(--surface-2);background-image:linear-gradient(var(--border-strong) 1px, transparent 1px),linear-gradient(90deg, var(--border-strong) 1px, transparent 1px);background-size:14px 14px"},
  {id:"none", name:"None", cat:"Signature", css:"", thumb:"background:var(--surface-2)"},

  {id:"aurora", name:"Aurora", cat:"Gradient",
   css:"background:radial-gradient(70% 52% at 18% 8%, var(--bloom-a), transparent 66%), radial-gradient(64% 48% at 84% 22%, var(--bloom-b), transparent 68%), radial-gradient(70% 60% at 50% 104%, var(--bloom-c), transparent 70%);filter:blur(24px)",
   thumb:"background:radial-gradient(72% 60% at 16% 6%, var(--bloom-a), transparent 68%), radial-gradient(66% 54% at 86% 24%, var(--bloom-b), transparent 70%), radial-gradient(74% 66% at 50% 108%, var(--bloom-c), transparent 72%), var(--surface-2)"},
  {id:"horizon", name:"Horizon", cat:"Gradient",
   css:"background:linear-gradient(180deg, transparent 0%, var(--accent-faint) 58%, transparent 100%), radial-gradient(90% 40% at 50% 72%, var(--accent-soft), transparent 70%)",
   thumb:"background:linear-gradient(180deg, var(--surface-2) 0%, var(--accent-faint) 58%, var(--surface-2) 100%), radial-gradient(90% 44% at 50% 74%, var(--accent-soft), transparent 70%)"},
  {id:"dusk", name:"Dusk", cat:"Gradient",
   css:"background:linear-gradient(200deg, var(--bloom-c) -10%, transparent 46%), linear-gradient(20deg, var(--bloom-b) -10%, transparent 52%);opacity:.5",
   thumb:"background:linear-gradient(200deg, var(--bloom-c) -12%, transparent 48%), linear-gradient(20deg, var(--bloom-b) -12%, transparent 54%), var(--surface-2)"},
  {id:"ember", name:"Ember", cat:"Gradient",
   css:"background:radial-gradient(60% 70% at 84% 96%, var(--bloom-a), transparent 64%), radial-gradient(50% 60% at 10% 96%, var(--bloom-c), transparent 66%)",
   thumb:"background:radial-gradient(64% 76% at 84% 100%, var(--bloom-a), transparent 66%), radial-gradient(54% 66% at 8% 100%, var(--bloom-c), transparent 68%), var(--surface-2)"},

  {id:"mesh", name:"Mesh", cat:"Abstract",
   css:"background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:22px 22px;mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%);-webkit-mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%)",
   thumb:"background-color:var(--surface-2);background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:8px 8px"},
  {id:"contour", name:"Contour", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 30% 110%, transparent 0 22px, var(--border) 22px 23px);mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%);-webkit-mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%)",
   thumb:"background:repeating-radial-gradient(circle at 26% 116%, var(--surface-2) 0 9px, var(--border-strong) 9px 10px)"},
  {id:"weave", name:"Weave", cat:"Abstract",
   css:"background:repeating-linear-gradient(48deg, transparent 0 16px, var(--border) 16px 17px), repeating-linear-gradient(-48deg, transparent 0 16px, var(--border) 16px 17px);opacity:.7",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(48deg, transparent 0 7px, var(--border-strong) 7px 8px), repeating-linear-gradient(-48deg, transparent 0 7px, var(--border-strong) 7px 8px)"},
  {id:"halo", name:"Halo", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 50% 50%, transparent 0 46px, var(--accent-line) 46px 47px);mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%);-webkit-mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%)",
   thumb:"background:repeating-radial-gradient(circle at 50% 50%, var(--surface-2) 0 11px, var(--accent-line) 11px 12px)"},
  {id:"drift", name:"Drift", cat:"Abstract",
   css:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%);filter:blur(30px);opacity:.6",
   thumb:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%), var(--surface-2)"},
  {id:"scan", name:"Scanlines", cat:"Abstract",
   css:"background:repeating-linear-gradient(0deg, var(--border) 0 1px, transparent 1px 7px);mask-image:linear-gradient(180deg, #000, transparent 88%);-webkit-mask-image:linear-gradient(180deg, #000, transparent 88%)",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(0deg, var(--border-strong) 0 1px, transparent 1px 5px)"}
];

const THEMES = [
  {id:"dark", label:"Dark", group:"Dark", bg:"#0b0c0b", surface:"#1a1c19", ink:"#f2f3ef", accent:"#c8f04b"},
  {id:"indigo", label:"Indigo", group:"Dark", bg:"#0a0b13", surface:"#1a1b26", ink:"#f0f1fa", accent:"#8b93ff"},
  {id:"slate", label:"Slate", group:"Dark", bg:"#100e0c", surface:"#211c17", ink:"#f4f0ea", accent:"#e8a14a"},
  {id:"plum", label:"Plum", group:"Dark", bg:"#100a10", surface:"#20151f", ink:"#f6eef4", accent:"#f077b0"},
  {id:"ember", label:"Ember", group:"Dark", bg:"#0b0b0b", surface:"#1c1714", ink:"#f7f3ef", accent:"#f4561a"},
  {id:"harbour", label:"Harbour", group:"Dark", bg:"#0b0e10", surface:"#13171a", ink:"#f3f5f4", accent:"#5fbfb4"},
  {id:"cargo", label:"Cargo", group:"Dark", bg:"#0a0a0a", surface:"#1a1c1a", ink:"#f2f5f2", accent:"#4ade80"},
  {id:"ocean", label:"Ocean", group:"Dark", bg:"#080e12", surface:"#141f25", ink:"#eaf4f8", accent:"#4fd4d0"},
  {id:"graphite", label:"Graphite", group:"Dark", bg:"#111112", surface:"#212124", ink:"#f4f4f5", accent:"#f4f4f5"},
  {id:"light", label:"Cream", group:"Light", bg:"#f4f2ed", surface:"#ffffff", ink:"#16181c", accent:"#0071e3"},
  {id:"warm", label:"Warm paper", group:"Light", bg:"#faf5ec", surface:"#fffdf9", ink:"#2a2016", accent:"#c9683f"},
  {id:"mist", label:"Mist", group:"Light", bg:"#eef1f4", surface:"#ffffff", ink:"#141e20", accent:"#0e9f6e"},
  {id:"sand", label:"Sand", group:"Light", bg:"#f6f1e6", surface:"#fffdf7", ink:"#221d12", accent:"#7d5fd6"}
];

const ADMIN_ICONS = {
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  structure:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5",
  shield:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  agent:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5",
  flow:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  plug:"M9 3.5v5 M15 3.5v5 M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z M12 17v3.5",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  lock:"M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Z M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3",
  audit:"M8 3.5h8l3.5 3.5v13a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5h2Z M9 12h6 M9 16h4",
  brand:"M12 3.5 14.6 9l6.4.6-4.8 4.2 1.4 6.2-5.6-3.3-5.6 3.3 1.4-6.2L3 9.6 9.4 9 12 3.5Z",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  data:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"
};

const ADMIN_CARDS = [
  {id:"people", group:"ORGANISATION", title:"People & access", icon:"people", tint:"#6ad0f0",
   blurb:"Invite, suspend and offboard the people who use Pulse.",
   tags:["8 people","4 teams","1 location"], badge:"1 waiting", badgeKind:"warn",
   footer:"Last login checked 4 minutes ago", action:"Review 1 invite",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Add, invite or remove staff","",""],["Create teams","4 teams"],["Assign managers","2 reporting lines"],
     ["Set locations","The practice"],["Suspend accounts","none suspended"],["View last login","8 people tracked"]]},
  {id:"teams", group:"ORGANISATION", title:"Roles & permissions", icon:"shield", tint:"var(--accent)",
   blurb:"Role templates, and what each person can reach.",
   tags:["5 roles","Preview only","2 scopes"],
   heroLabel:"THE QUESTION THIS ANSWERS", heroAction:"Show me what someone can access",
   heroText:"Pick a person and see every record and action their role reaches. In this demo it is a preview, not access control.",
   footer:"Preview Pulse as another role", action:"Open preview",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create permission templates","5 in use"],["View, edit, export and delete access","per permission"],
     ["Restrict by team or record owner","2 scopes"],["Set approval limits","Owner approves SOPs, recalls and closes"],["Preview Pulse as another user",""]]},
  {id:"structure", group:"ORGANISATION", title:"Practice structure", icon:"structure", tint:"#f0c04b",
   blurb:"Who reports to whom, where they work and when.",
   tags:["1 location","2 surgeries","EUR"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company details","Demo practice"],["Departments","3"],["Teams","4"],["Locations","1"],
     ["Reporting lines","2"],["Working hours","08:30 to 17:30, Mon to Fri"],["Holidays","Irish public holidays"],
     ["Default currency and timezone","EUR · Europe/Dublin"]]},

  {id:"agents", group:"CONTROL", title:"Agents & AI controls", icon:"agent", tint:"var(--accent)",
   blurb:"What agents may read, what they may do, and where they must stop.",
   tags:["4 agents","212 actions today","€0.31 spent"],
   heroLabel:"GLOBAL CONTROL", heroAction:"Pause every agent",
   heroText:"One switch stops every agent immediately. Anything mid-run finishes its current step and then holds.",
   footer:"Anything that writes or sends always needs a yes", action:"Review limits",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create approved agent roles","4 approved"],["Control which data agents can read","by permission"],
     ["Control which actions agents can take","read · write · external"],["Set approval requirements","all write tools", true],
     ["Clinical decisions","always a clinician"],
     ["Set spending and usage limits","€40/month cap"],["Manage agent memory and retention","90 days"]]},
  {id:"wf", group:"CONTROL", title:"Workflow controls", icon:"flow", tint:"#9d8cf5",
   blurb:"The guardrails for anything that runs on its own.",
   tags:["Owner and manager","4 approval gates","Retry twice"],
   footer:"Recurring runs live in Work, on the Calendar", action:"Open Work",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Who can create workflows","Owner and practice manager"],["Maximum autonomy","proposes, never sends", true],
     ["Approval rules","4 configured"],["Failure handling","retry twice, then notify"],
     ["Usage limits","500 runs/day"],["Global pause","all workflows", true],["Default notification settings","inbox only"]]},
  {id:"notif", group:"CONTROL", title:"Notifications", icon:"bell", tint:"#f0994b",
   blurb:"Which events reach people, on which channel, and when not to.",
   tags:["Inbox","WhatsApp","Quiet 19:00 to 07:00"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Which events trigger notifications","12 of 19 events"],["Email","", true],["WhatsApp","", true],
     ["Mobile push","", false],["In-app","", true],["Escalation rules","after 4 hours unread"],
     ["Quiet hours","19:00 to 07:00"],["Daily and weekly summaries","07:00 daily"]]},

  {id:"integrations", group:"SYSTEMS", title:"Integrations", icon:"plug", tint:"#6ad0f0",
   blurb:"Practice system, payments, accounts and messaging, and which way data flows. Simulated in this demo.",
   tags:["5 simulated","1 to verify","Nothing live"],
   footer:"Coincidental access is still to verify", action:"Open integrations",
   listLabel:"CONNECTIONS",
   rows:[["Coincidental","access to verify"],["Gmail","simulated"],["Stripe","simulated"],["Xero","simulated"],
     ["WhatsApp Business","simulated"],["Google Business Profile","simulated"],["Composio","not connected"]]},
  {id:"modules", group:"SYSTEMS", title:"Modules & configuration", icon:"modules", tint:"#f0c04b",
   blurb:"Turn modules on, and make Pulse speak the practice's own words.",
   tags:["6 practice pages","2 renamed terms"],
   heroLabel:"TERMINOLOGY", heroAction:"Edit terminology",
   heroText:"Customer reads as Patient, and Job reads as Visit, everywhere in the interface, including what Helios says back to you.",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Enable or disable modules","6 practice pages"],["Rename business terminology","2 overridden"],
     ["Create custom fields","7 fields"],["Configure statuses","5 sets"],["Edit record types","12 types"],
     ["Set required information","per record type"],["Manage form layouts","3 layouts"]]},
  {id:"health", group:"SYSTEMS", title:"Data health", icon:"health", tint:"#e2705c",
   blurb:"What Pulse found in the records, and the next step for each.",
   tags:["4 issue types","4 records affected"], badge:"4 to review", badgeKind:"warn",
   footer:"Last scanned 12 minutes ago", action:"Review",
   listLabel:"ISSUES FOUND",
   trend:[9,8,8,7,6,5,4],
   bySeverity:[["High","1",RED],["Medium","2",AMBER],["Low","1",DIM]],
   issues:[["Possible duplicate patient","1","high","PT-1036 may match another record in the practice system","Review"],
     ["No contact preference","1","medium","One recall held until a preference is recorded","Review"],
     ["Guardian contact missing","1","medium","One under-16 recall held","Review"],
     ["Receipt not posted","1","low","CASH-050 waits on the owner","Review"]],
   rows:[]},

  {id:"security", group:"GOVERNANCE", title:"Security", icon:"lock", tint:"#8fa6ff",
   blurb:"Sign-in, sessions and devices. Shown for the demo, not a statement about production security.",
   tags:["Demo settings","Not a security claim"],
   footer:"Illustrative settings only", action:"Review",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Single sign-on","Google Workspace", true],["Two-factor authentication","required", true],
     ["Login policies","8-hour session"],["Active sessions","9"],["Approved devices","11"],
     ["IP restrictions","off", false],["Security alerts","on", true],["API keys","none in the demo"],
     ["Data retention rules","set by the practice"]]},
  {id:"audit", group:"GOVERNANCE", title:"Audit log", icon:"audit", tint:"#9d8cf5",
   blurb:"A history of who changed what. Searchable and exportable.",
   tags:["Append-only","This session only"],
   footer:"The demo keeps the log for this session", action:"Export",
   listLabel:"WHAT IS RECORDED",
   rows:[["Permission changes","3 this month"],["Staff access","8"],["Data exports","1"],
     ["Integration changes","0"],["Agent actions","212"],["Deleted records","0"],["Admin changes","5"]]},
  {id:"datamgmt", group:"GOVERNANCE", title:"Data management", icon:"data", tint:"#5fe0a8",
   blurb:"Import, export, restore and, carefully, delete.",
   tags:["Synthetic data","Resets on reload"],
   footer:"Demo data resets when the page reloads", action:"Export",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Import data","CSV, Coincidental once verified"],["Export data","full or per module"],["Backup status","not used in the demo"],
     ["Restore previous versions","reload resets the demo"],["Merge records","1 candidate"],
     ["Data retention","set by the practice"],["Delete company data","requires two admins"]]},

  {id:"brand", group:"EXPERIENCE", title:"Branding", icon:"brand", tint:"var(--accent)",
   blurb:"Logo, accent colour, templates and how agents appear.",
   tags:["Harbour accent","2 templates"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company logo","practice-mark.svg"],["Pulse accent colour","oklch(0.86 0.19 118)"],
     ["Email templates","3"],["Document templates","2"],["Agent appearance","4 faces"],
     ["Patient booking page branding","on", true]]},
  {id:"appearance", group:"EXPERIENCE", title:"Appearance & themes", icon:"brand", tint:"#6ad0f0",
   blurb:"Pick a light or dark theme for how Pulse looks to you.",
   tags:["13 themes","9 dark","4 light"],
   listLabel:"THEMES", rows:[]}
];

/* How each Settings row is changed, keyed by the row's label in ADMIN_CARDS.
   A list = pick one from a menu (include the row's current value). "text" = type it in.
   A row with no entry here is shown as a fact and can't be edited. Re-skin with the rows. */
const ADMIN_CHOICES = {
  "Set approval limits": ["Owner approves SOPs, recalls and closes", "Practice manager approves recalls", "Owner approves everything"],
  "Company details": "text",
  "Working hours": "text",
  "Holidays": ["Irish public holidays", "Irish public holidays and Christmas week", "No holidays set"],
  "Default currency and timezone": ["EUR · Europe/Dublin", "GBP · Europe/London"],
  "Set spending and usage limits": ["€20/month cap", "€40/month cap", "€100/month cap", "No cap"],
  "Manage agent memory and retention": ["30 days", "90 days", "1 year", "Until deleted"],
  "Who can create workflows": ["Owner only", "Owner and practice manager", "Everyone"],
  "Failure handling": ["retry once, then notify", "retry twice, then notify", "notify at once"],
  "Usage limits": ["100 runs/day", "500 runs/day", "2,000 runs/day"],
  "Default notification settings": ["inbox only", "inbox and email", "inbox and WhatsApp"],
  "Escalation rules": ["after 1 hour unread", "after 4 hours unread", "after 1 day unread", "never"],
  "Quiet hours": ["18:00 to 08:00", "19:00 to 07:00", "22:00 to 06:00", "off"],
  "Daily and weekly summaries": ["07:00 daily", "08:00 daily", "Mondays 07:00", "off"],
  "Login policies": ["8-hour session", "7-day session", "30-day session"],
  "Data retention rules": ["set by the practice", "7 years", "10 years"],
  "Data retention": ["set by the practice", "7 years", "10 years"],
  "Export data": ["full or per module", "full only", "admins only"],
  "Pulse accent colour": "text"
};

const ADMIN_GROUPS = [
  ["ORGANISATION", "repeat(3,1fr)"],
  ["CONTROL", "repeat(3,1fr)"],
  ["SYSTEMS", "repeat(3,1fr)"],
  ["GOVERNANCE", "repeat(3,1fr)"],
  ["EXPERIENCE", "repeat(3,1fr)"]
];

/* ---- activity feeds ---- */
const SRC_TINT = {Gmail:"#f07a9d", Pulse:"var(--accent)", Sage:"#6ad0f0", WhatsApp:"#5fe0a8",
  HubSpot:"#f0994b", Xero:"#8fa6ff", Agent:"var(--accent)", Stripe:"#a98bff", Google:"#f0c04b", Coincidental:"#38cfd0"};
const SRC_ABBR = {Gmail:"GM", Pulse:"PL", Sage:"SG", WhatsApp:"WA", HubSpot:"HS", Xero:"XR", Agent:"AI", Stripe:"ST", Google:"GO", Coincidental:"CO"};

const DATA_EVENTS = [
  ["Phone enquiry logged","ENQ-064: new patient check-up. Found the practice on Google and prefers text.","Emma Fitzgerald","Róisín Gallagher","Pulse","completed"],
  ["Web form received","ENQ-063: whitening, the price and how many visits.","Website form","Laoise Kenny","Google","completed"],
  ["Voicemail logged","ENQ-062 mentions pain and swelling. Handed to reception and Dr Kavanagh.","Phone line","Dermot Lyons","Pulse","completed"],
  ["Card payment posted","€60 for a routine examination, matched to INV-4801.","Card terminal","INV-4801","Stripe","completed"],
  ["Receipt scanned","CASH-050, €50 cash, filed against the patient's invoice.","Aoife Malone","Sarah Quinn","Pulse","completed"],
  ["Deposit link sent","€20 deposit requested for a new patient examination.","Front Desk & Booking","Hazel Cunningham","Stripe","completed"],
  ["Patient checked in","Arrived 09:31 for a filling in Surgery 1.","Emma Fitzgerald","Surgery 1","Pulse","completed"],
  ["Cancellation recorded","Today's 14:15 with Dr O'Malley released to the waitlist.","Reception","Kevin Lynch","Pulse","completed"],
  ["Diary read","Today's 13 appointments across two surgeries. Synthetic in this demo.","Pulse diary","13 appointments","Pulse","completed"]
];

const PEOPLE_EVENTS = [
  ["Aoife sent SOP-003 v1.3 for approval","Recall review becomes a required step on new patient exams.","Aoife Malone","SOP-003","Pulse","awaiting"],
  ["Emma added a patient to the waitlist","Róisín Gallagher, earliest new patient check-up after 2pm.","Emma Fitzgerald","WL-07","Pulse","completed"],
  ["Dr Kavanagh completed a visit","Routine examination signed off at 09:29 in Surgery 1.","Dr Sinéad Kavanagh","Surgery 1","Pulse","completed"],
  ["Ciara ticked the set-up checklist","Surgery 1 ready for the 09:30 filling.","Ciara Doyle","Surgery 1","Pulse","completed"],
  ["Owner approved the deposit policy","€20 deposit for new patient exams and hygiene visits.","Dr David O'Malley","Booking rules","Pulse","completed"],
  ["Méabh set up Surgery 2","Ready for the afternoon list.","Méabh Tobin","Surgery 2","Pulse","completed"],
  ["Friday's close sent for posting","CASH-050 waits on the owner.","Aoife Malone","DC-2026-11-27","Pulse","awaiting"]
];

const AI_EVENTS = [
  ["Front Desk & Booking matched the 14:15","Róisín Gallagher fits every booking rule. Waiting for reception.","Front Desk & Booking","REL-01","Agent","awaiting"],
  ["Finance & Close linked CASH-050","The €50 receipt explains all of Friday's variance.","Finance & Close","DC-2026-11-27","Agent","awaiting"],
  ["Recall & Retention drafted 8 reminders","6 held for a person to check. Nothing sent.","Recall & Retention","18 due recalls","Agent","awaiting"],
  ["Practice Performance posted the brief","Four things need the owner today.","Practice Performance","Dr David O'Malley","Agent","completed"],
  ["Front Desk & Booking drafted a reply","Whitening enquiry: consultation first. Waiting for a yes.","Front Desk & Booking","Laoise Kenny","Agent","awaiting"],
  ["Front Desk & Booking handed off a voicemail","Swelling mentioned, so it went to Dr Kavanagh.","Front Desk & Booking","Dermot Lyons","Agent","completed"],
  ["Practice Performance checked missed visits","7.2% against a 5% target. Confirmation calls proposed.","Practice Performance","Missed appointments","Agent","working"],
  ["Finance & Close checked deposits","3 reserved slots waiting on €20 each.","Finance & Close","Deposits","Agent","working"]
];

const STREAM_DEFS = [
  {id:"data", title:"New data", sub:"Information entering Pulse", pool:DATA_EVENTS, every:3200,
   tint:"#6ad0f0", icon:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"},
  {id:"people", title:"Employee activity", sub:"Decisions people made", pool:PEOPLE_EVENTS, every:6400,
   tint:"#f0c04b", icon:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9"},
  {id:"ai", title:"AI activity", sub:"Agents at work", pool:AI_EVENTS, every:4600,
   tint:"var(--accent)", icon:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5"}
];

/* The side rail. Order is locked (PulseLogic puts it back): Home, Briefing, then the Dashboards
   group (Overview, one dashboard per ASPECT_DEFS area, then any added with Add dashboard), then
   the Workspace group (Agents, Approvals, Records, Work, Activity). Re-skin the labels, icons and
   the two group titles here. Records and Work nest their own tabs from REC_SECTIONS and WORK_SECTIONS. */
const NAV = [
  {label:"Home", icon:"helios", page:"Home"},
  {label:"Briefing", icon:"brief", page:"Brief"},
  {section:"Dashboards"},
  {label:"Overview", icon:"navDash", page:"Dashboard"},
  {section:"Workspace"},
  {label:"Agents", icon:"navAgents", page:"Agents"},
  {label:"Approvals", icon:"approvals", page:"Approvals"},
  {label:"Records", icon:"navRecords", page:"Records"},
  {label:"Work", icon:"navWork", page:"Work"},
  {label:"Activity", icon:"pulseLine", page:"Activity", live:true}
];

/* The signed-in owner: the rail card and the top bar read this. While they are
   Away, delegate takes their approvals. */
const OWNER = {name:"Dr David O'Malley", initials:"DO", role:"Owner", org:"Demo practice", delegate:"Aoife Malone"};

/* The top-bar island and its Today card.
   needs: what only the owner can do, most important first. key = an ITEMS key, so acting
   here clears the inbox item (and the Approvals entry when approval is set). subject names
   the record in short, for the line that confirms what was done.
   raised = minutes ago. due = {in: minutes from now} or {day: days from today, at: "HH:MM"};
   with no deadline give stat instead, the one number that matters.
   act: done = handled with that label, ask = a question for Helios, open = a page.
   busy shows while a done action runs. critical items still reach the owner in Focus or Away.
   updates: for your information. They never badge the island.
   arrival: one live update the island shows once, delay seconds after the app opens. */
/* `by` on a need is the AGENT_DEFS id of the agent that raised it: its face shows on the item. */
const NOTIFY = {
  needs: [
    {key:"slot", by:"booking", subject:"14:15 slot", title:"Fill today's 14:15", meta:"Surgery 2, Dr O'Malley. Róisín Gallagher fits every booking rule.",
     tone:"accent", raised:5, due:{in:275}, dueLabel:"Slot starts",
     act:{label:"Offer the slot", done:"Offer opened"}, open:{page:"Diary", extra:{practiceTab:"day"}, label:"Open the diary"}},
    {key:"close", by:"finance", subject:"CASH-050", title:"Post CASH-050 to Friday", meta:"Friday is €50 out. One paper receipt explains all of it.",
     tone:"warn", raised:150, stat:{n:"€50", u:"variance"},
     act:{label:"Post it", done:"Posted"}, approval:"a-close", open:{page:"Finance", extra:{practiceTab:"close"}, label:"Open daily close"}},
    {key:"sop", by:"coo", subject:"SOP-003 v1.3", title:"Publish SOP-003 v1.3", meta:"Makes recall review required on new patient exams. Drafted by Aoife.",
     tone:"warn", raised:3930, stat:{n:"4 of 23", u:"skipped"},
     act:{label:"Publish", done:"Published"}, approval:"a-sop", open:{page:"Clinical", extra:{practiceTab:"improvement"}, label:"Open Improvement"}},
    {key:"recall", by:"recall", subject:"Recall reminders", title:"Approve 8 recall reminders", meta:"8 drafted, 6 held for a person to check. Nothing sends from the demo.",
     tone:"warn", raised:155, stat:{n:"8", u:"drafted"},
     act:{label:"Approve 8", done:"Approved"}, approval:"a-recall", open:{page:"Growth", extra:{practiceTab:"recalls"}, label:"Open Recalls"}}
  ],
  updates: [
    {id:"u-waitlist", who:"Emma Fitzgerald", person:"emma", text:"logged Róisín Gallagher's enquiry and added her to the waitlist", ago:26,
     open:{page:"FrontDesk", extra:{practiceTab:"enquiries"}}},
    {id:"u-voicemail", who:"Front Desk & Booking", text:"handed Friday's voicemail about swelling to Dr Kavanagh", ago:145,
     open:{page:"FrontDesk", extra:{practiceTab:"enquiries"}}},
    {id:"u-brief", who:"Practice Performance", text:"posted your morning brief. Three things need you, and the 14:15 came free since.", at:"07:00",
     open:{page:"Brief"}}
  ],
  arrival: {id:"u-aoife", who:"Aoife Malone", person:"aoife", text:"Read the brief. I'll ring the three deposit patients before lunch.",
    delay:40, open:{page:"FrontDesk", extra:{practiceTab:"today"}}}
};

/* Top-bar presence: who is working today. who = a CAL_PEOPLE key (calendarData.js),
   seen = minutes since they were last active in Pulse, where = where they are today.
   Each person's next commitment comes from the calendar seed. */
const TEAM_TODAY = [
  {who:"emma", role:"Reception", where:"Front desk", seen:1},
  {who:"aoife", role:"Practice manager", where:"Office", seen:3},
  {who:"ciara", role:"Dental nurse", where:"Surgery 1", seen:9},
  {who:"sinead", role:"Associate dentist", where:"Surgery 1", seen:12},
  {who:"meabh", role:"Dental nurse", where:"Surgery 2", seen:22},
  {who:"orla", role:"Dental hygienist", where:"Surgery 2", seen:31}
];

/* Real places for the maps, as [lat, lng]. Re-skin per client.
   places: where each location sits (the names in LOCATIONS and the Operations legend).
   sites: this week's jobs per location, [name, lat, lng, van]; van = a van is on its way there now. */
const GEO = {
  places: {
    "The practice": [53.2744, -7.4889]
  },
  sites: {
    "The practice": [
      ["Town centre", 53.2752, -7.4932],
      ["Clara", 53.3436, -7.6131],
      ["Kilbeggan", 53.3686, -7.5014],
      ["Rahan", 53.2836, -7.6142],
      ["Daingean", 53.2969, -7.2903],
      ["Killeigh", 53.2156, -7.4503]
    ]
  }
};

/* Inbox items follow the real InboxItem shape: what happened, why it matters, what I can do. */
const ITEMS = {
  slot:{kind:"Task", importance:"high", icon:ICONS.work, age:"5m",
    title:"Today's 14:15 in Surgery 2 is free",
    why:"Kevin Lynch cancelled at 09:31. That leaves 45 minutes with Dr O'Malley.",
    detail:"Róisín Gallagher (WL-07) asked for the earliest new patient check-up after 2pm. Front Desk & Booking checked every gap today and only this one passes all the booking rules. Offering it opens the booking with the €20 deposit request.",
    actionLabel:"Offer the slot", secondaryLabel:"Leave it open", group:"Work",
    fields:[{k:"Released",v:"REL-01, from APT-1127"},{k:"When",v:"Today, 14:15 to 15:00"},{k:"Clinician",v:"Dr O'Malley, Surgery 2"},{k:"Best match",v:"WL-07, Róisín Gallagher"}],
    history:[{when:"Today 09:14",text:"Emma Fitzgerald added Róisín Gallagher to the waitlist"},{when:"Today 09:31",text:"Kevin Lynch cancelled APT-1127"},{when:"Today 09:35",text:"Front Desk & Booking proposed the offer"}]},
  close:{kind:"Approval", importance:"high", icon:ICONS.approvals, age:"2h",
    title:"Friday's close is €50 out",
    why:"€1,850 taken, €1,800 in the ledger. The gap is all cash.",
    detail:"Paper receipt CASH-050 (€50, Sarah Quinn, 16:20) was scanned at 18:02 but never entered. Posting it once closes the gap. No new charge to the patient.",
    actionLabel:"Post CASH-050", secondaryLabel:"Open the close", group:"Approvals",
    fields:[{k:"Close",v:"DC-2026-11-27"},{k:"Taken",v:"€1,850"},{k:"In the ledger",v:"€1,800"},{k:"Receipt",v:"CASH-050, €50"}],
    history:[{when:"Fri 27 Nov 18:30",text:"Cutoff check: Friday is €50 out"},{when:"Today 07:10",text:"Finance & Close linked CASH-050 to the gap"}]},
  sop:{kind:"Approval", importance:"normal", icon:ICONS.approvals, age:"Fri",
    title:"SOP-003 v1.3 is ready to publish",
    why:"Recall review was skipped on 4 of 23 new patient visits, so 4 patients left with no recall date.",
    detail:"v1.3 makes recall review a required step before checkout. Aoife Malone drafted it from exception EXC-014. Publishing makes it the version every new patient exam runs from.",
    actionLabel:"Publish v1.3", secondaryLabel:"Read the changes", group:"Approvals",
    fields:[{k:"Procedure",v:"New patient examination"},{k:"Live version",v:"v1.2"},{k:"Change",v:"Recall review becomes required"},{k:"Drafted by",v:"Aoife Malone"}],
    history:[{when:"Thu 26 Nov 11:24",text:"EXC-014 became task TSK-208"},{when:"Fri 27 Nov 16:10",text:"Aoife Malone sent v1.3 for approval"}]},
  recall:{kind:"Approval", importance:"normal", icon:ICONS.autos, age:"2h",
    title:"8 recall reminders drafted",
    why:"18 patients are due a recall. 8 are drafted, 6 are held for a person to check and 4 more fall due this week.",
    detail:"Each draft follows the patient's care-message preference. Held ones need a preference, a letter, a guardian contact, a duplicate check or a clinician's interval first. Approving queues the 8; nothing leaves this demo.",
    actionLabel:"Approve 8", secondaryLabel:"Review the held 6", group:"Approvals",
    fields:[{k:"Drafted",v:"8"},{k:"Held",v:"6"},{k:"Not yet drafted",v:"4"},{k:"Channel",v:"7 texts, 1 email"}],
    history:[{when:"Today 07:05",text:"Recall & Retention drafted 8 and held 6"}]}
};
const ORDER = ["slot","close","sop","recall"];

const ANSWERS = {
  chair:{tool:"diary_read", effect:"read",
    text:"Today's chairs are 79.2% booked: 570 of 720 staffed minutes. The gap worth filling is 14:15 to 15:00 in Surgery 2, released when Kevin Lynch cancelled. Róisín Gallagher on the waitlist fits every booking rule.",
    cols:["Today","Minutes"],
    rows:[["Staffed","720"],["Booked","570"],["Free","150"],["Released at 14:15","45"]],
    actions:[["Offer the 14:15 to Róisín",1],["Open the diary",0]]},
  missed:{tool:"kpi_read", effect:"read",
    text:"Missed appointments ran at 7.2% from 1 September to 27 November: 21 no-shows out of 292 closed appointments, against a 5% target. 17 of the 21 had no deposit and no reply to the reminder, so Practice Performance proposed a confirmation call 48 hours ahead.",
    cols:["Measure","Value"],
    rows:[["No-shows","21"],["Closed appointments","292"],["Rate","7.2%"],["Target","5%"]],
    actions:[["Show the proposal",1],["Open the KPI",0]]},
  deposits:{tool:"deposits_find", effect:"read",
    text:"Three reserved slots are waiting on a €20 deposit: two new patient exams with Dr O'Malley and one hygiene visit with Orla, on Tuesday, Thursday and Friday. They hold the time but don't count as booked until the deposit lands. Emma has the chase on her list today.",
    cols:["Deposit","Patient","Visit","Amount"],
    rows:[["DEP-390","Hazel Cunningham","New patient exam, Tue 14:00","€20"],["DEP-391","Mark Kinsella","Hygiene, Thu 09:00","€20"],["DEP-392","Owen Kirwan","New patient exam, Fri 14:00","€20"]],
    actions:[["Open the deposits",1],["Open Front desk",0]]},
  recalls:{tool:"recalls_find", effect:"read",
    text:"18 patients are due a recall. Recall & Retention drafted 8, held 6 for a person to check, and 4 more fall due this week. 8 are more than 14 days past due. The drafts wait for your yes; nothing sends from this demo.",
    cols:["Recall status","Patients"],
    rows:[["Drafted, waiting for a yes","8"],["Held for a person","6"],["Due, not drafted yet","4"]],
    actions:[["Review the 8 drafts",1],["See why 6 are held",0]]},
  close:{tool:"ledger_read", effect:"read",
    text:"Friday 27 November is €50 out: €1,850 taken, €1,800 in the ledger at the 18:00 cutoff. It's all cash. Receipt CASH-050 (€50, Sarah Quinn, 16:20) was scanned at 18:02 but never entered. Posting it once closes the gap, with no new charge to the patient.",
    cols:["Friday","Amount"],
    rows:[["Card","€700"],["Cash","€150"],["Payment links","€550"],["Finance","€450"],["In the ledger","€1,800"]],
    actions:[["Open the daily close",1],["Show the receipt",0]]},
  collected:{tool:"ledger_read", effect:"read",
    text:"€48,445 collected in the last 30 days: €46,520 to 26 November from the history figures, plus €1,925 itemised since. That's collections, not profit. Friday's €50 receipt is not in it until it's posted.",
    cols:["Collections","Amount"],
    rows:[["To 26 November","€46,520"],["Itemised since","€1,925"],["Last 30 days","€48,445"]],
    actions:[["Open Collections",1],["Open the daily close",0]]},
  fallback:{tool:"core_search", effect:"read",
    text:"I can answer from the practice records you have access to: the diary, enquiries, recalls, payments and SOPs. Everything here is synthetic demo data. I propose actions and a person decides, and I don't give clinical advice.",
    actions:[["Show me what you can do",0]]}
};

// Turns a plain-English filter name into a full dashboard area — the "primitive
// vibe-coding" bit: no real backend, just a seeded generator so the same phrase
// always produces the same numbers, with direction and vocabulary nudged by
// keywords in the text (expansion/growth trends up, risk/issue trends down, a
// region/cost/people/ops/customer word picks which metrics show).
function synthesizeCustomArea(name){
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  let seed = 0;
  for (let i = 0; i < trimmed.length; i++) seed = (seed * 31 + trimmed.charCodeAt(i)) >>> 0;
  const rnd = (n) => (((seed >>> (n % 24)) ^ (seed << ((n * 7) % 13))) >>> 0) % 997 / 997;
  const low = trimmed.toLowerCase();
  const has = (...words) => words.some(w => low.indexOf(w) > -1);
  const growth = has("expansion","growth","launch","scale","pilot","new site","open","opening","grow");
  const risk = has("risk","issue","delay","problem","complaint","fault","incident","churn","decline");
  const dir = risk ? -1 : (growth ? 1 : (rnd(2) > 0.45 ? 1 : -1));

  let vocab = "generic";
  if (has("scotland","ireland","wales","england","region","dublin","belfast","cork","galway","london","glasgow","edinburgh"))
    vocab = "region";
  else if (has("cost","spend","budget","saving","margin")) vocab = "cost";
  else if (has("staff","hiring","team","recruit","headcount")) vocab = "people";
  else if (has("supplier","stock","inventory","lab")) vocab = "ops";
  else if (has("patient","customer","client","retention","recall")) vocab = "customer";

  const V = {
    region:   {labels:["New enquiries","Patients booked","Collected","Chair cover"], unit:"EUR · 30 DAYS"},
    cost:     {labels:["Spend","Cost per visit","Savings found","Budget used"], unit:"EUR · 30 DAYS"},
    people:   {labels:["Headcount","Open roles","Time to hire","Retention"], unit:"PEOPLE"},
    ops:      {labels:["Stock cover","Lab turnaround","Stockouts","Reorders raised"], unit:"DAYS"},
    customer: {labels:["Active patients","Return rate","Lapsed","Reviews"], unit:"PATIENTS"},
    generic:  {labels:["Volume","Rate","Cost","Coverage"], unit:"ACTIVITY · 30 DAYS"}
  }[vocab];

  const months = ["Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"];
  let v0 = 40 + Math.floor(rnd(1) * 220);
  const chart = months.map((m, i) => {
    v0 = Math.max(8, Math.round(v0 * (1 + dir * (0.03 + rnd(i + 3) * 0.07))));
    return [m, v0, String(v0)];
  });
  const metrics = V.labels.map((label, i) => {
    const val = 20 + Math.floor(rnd(i + 5) * 400);
    const pct = 2 + Math.round(rnd(i + 9) * 18);
    const up = dir > 0 ? rnd(i + 12) > 0.25 : rnd(i + 12) > 0.7;
    const bars = [0,1,2,3,4,5,6,7,8].map(k => 0.3 + rnd(i * 3 + k) * 0.7);
    return [label, i === 1 ? pct + "%" : String(val), (up ? "+" : "\u2212") + pct + (i === 1 ? "pt" : "%"), up ? "up" : "down", "vs last month", bars];
  });
  const capName = trimmed.replace(/\b\w/g, c => c.toUpperCase());
  const split = [
    [capName + ", direct", String(Math.round(v0 * 0.5)), "48%", 1],
    ["Existing pipeline", String(Math.round(v0 * 0.3)), "31%", 0],
    ["Everything else", String(Math.round(v0 * 0.2)), "21%", 0]
  ];
  const table = [1,2,3].map(w => [capName + ", week " + w, String(20 + Math.floor(rnd(20 + w) * 200)),
    (dir > 0 ? "+" : "\u2212") + (3 + Math.floor(rnd(23 + w) * 14)) + "%", "Auto-tagged from records mentioning \u201c" + low + "\u201d"]);
  table.push(["Everything else", String(20 + Math.floor(rnd(30) * 200)), "0%", "Baseline"]);
  return {
    id: trimmed, label: capName, color: "var(--accent)", owner: "CUSTOM DASHBOARD",
    description: "Built from \u201c" + trimmed + "\u201d in plain words, out of the records Pulse already reads. Rename it to tighten it up.",
    kind: "columns", chartTitle: capName + " over time", chartUnit: V.unit,
    chart, splitTitle: "Where \u201c" + low + "\u201d shows up", split,
    tableCols: ["Item","Value","Change","Note"], table,
    metrics, legend: [capName, "Pipeline", "Other"]
  };
}

function pickAnswer(q){
  const s = q.toLowerCase();
  if (/miss|no.?show|did not attend|dna/.test(s)) return ANSWERS.missed;
  if (/deposit/.test(s)) return ANSWERS.deposits;
  if (/recall|reminder|retention|due back/.test(s)) return ANSWERS.recalls;
  if (/close|variance|friday|cash-050|receipt|reconcil|€50 out|ledger/.test(s)) return ANSWERS.close;
  if (/collect|payment|money|takings|cash|revenue/.test(s)) return ANSWERS.collected;
  if (/chair|utilis|diary|slot|gap|free|14:15|cancel|waitlist|book/.test(s)) return ANSWERS.chair;
  return ANSWERS.fallback;
}

const ORGS = [
  ["Kestrel Dental Lab","Lab","€1,240","12 days","active"],
  ["Corrib Dental Supplies","Supplier","€386","8 days","active"],
  ["Hegarty & Co","Accountant","€0","Current","active"],
  ["Patient finance partner","Finance","€0","Current","active"]
];
const TEAMS = [
  ["Clinical","5 members","Dr Sinéad Kavanagh","core:visit:complete"],
  ["Front desk","2 members","Aoife Malone","core:appointment:book"],
  ["Finance","2 members","Aoife Malone","core:payment:post"],
  ["Management","2 members","Dr David O'Malley","all core permissions"]
];
const LOCATIONS = [
  ["The practice","Town centre","8 staff","active"]
];

const AGENT_DEFS = [
  {id:"coo", name:"Practice Performance", shape:"crown-pebble", tint:"#191c1f", state:"working",
   role:"Reads the whole practice every morning, watches the numbers and tells you what needs you",
   when:"09:36", preview:"the 14:15 came free. front desk has a match.",
   thread:[
     {kind:"stamp", text:"Today 07:00"},
     {kind:"routine", text:"Ran routine", routine:"Morning brief"},
     {kind:"agent", text:"morning brief:", lines:[
       {k:"Chairs", v:"79.2% booked today · 570 of 720 minutes"},
       {k:"Money", v:"Friday is €50 out · CASH-050 explains it"},
       {k:"Patients", v:"18 recalls due · 8 drafted, 6 held"}]},
     {kind:"agent", text:"three things need you: posting CASH-050, publishing SOP-003 v1.3 and the 8 recall reminders. everything else is in hand."},
     {kind:"agent", text:"one to watch: missed appointments are 7.2% against a 5% target. 17 of the last 21 no-shows had no deposit and no reply, so i've proposed a confirmation call 48 hours ahead."},
     {kind:"stamp", text:"Today 09:36"},
     {kind:"agent", text:"kevin lynch cancelled his 14:15 with you. front desk & booking has a match on the waitlist, so that's four things now."},
     {kind:"user", text:"why v1.3"},
     {kind:"agent", text:"recall review was skipped on 4 of 23 new patient visits in the last 30 days, so 4 patients left with no recall date. v1.3 makes it a required step before checkout. aoife drafted it on friday."}
   ]},
  {id:"booking", name:"Front Desk & Booking", shape:"low-dome", tint:"#1b2430", state:"waiting",
   role:"Matches enquiries and waitlist patients to free chair time, inside the booking rules",
   when:"09:35", preview:"róisín fits the 14:15. waiting on reception.",
   thread:[
     {kind:"stamp", text:"Today 07:15"},
     {kind:"agent", text:"dermot lyons left a voicemail on friday evening mentioning swelling (ENQ-062). i don't assess symptoms or book emergencies on my own, so it went straight to reception and dr kavanagh to call back."},
     {kind:"agent", text:"laoise kenny asked about whitening on the website. i drafted a reply offering a consultation first. it waits for a yes."},
     {kind:"stamp", text:"Today 09:35"},
     {kind:"agent", text:"kevin lynch cancelled his 14:15 with dr o'malley (APT-1127), so REL-01 is open: 45 minutes in surgery 2."},
     {kind:"agent", text:"róisín gallagher (WL-07) asked emma for the earliest new patient check-up after 2pm. she fits every booking rule. i've proposed the offer; reception confirms it and the €20 deposit link goes with it."},
     {kind:"user", text:"any other gaps today"},
     {kind:"agent", text:"none that fit a new patient exam. the rest of today is booked or too short."}
   ]},
  {id:"recall", name:"Recall & Retention", shape:"executive-capsule", tint:"#16241f", state:"waiting",
   role:"Drafts recall reminders against each patient's preference and holds the ones a person must check",
   when:"07:05", preview:"8 drafted, 6 held. nothing sent.",
   thread:[
     {kind:"stamp", text:"Today 07:05"},
     {kind:"routine", text:"Ran routine", routine:"Recall drafting"},
     {kind:"agent", text:"18 patients are due a recall:", lines:[
       {k:"Drafted", v:"8 · care preference on file"},
       {k:"Held", v:"6 · a person checks first"},
       {k:"Not yet drafted", v:"4 · due this week"}]},
     {kind:"agent", text:"the held ones need a contact preference, a letter, a guardian contact, a duplicate check or a clinician's interval. i won't message any of them until that's done."},
     {kind:"agent", text:"the 8 drafts wait for your yes. care preferences only, never marketing ones, and nothing sends from this demo."}
   ]},
  {id:"finance", name:"Finance & Close", shape:"shield", tint:"#2a2118", state:"waiting",
   role:"Checks each day's takings against the ledger and finds what explains a gap",
   when:"07:10", preview:"friday is €50 out. one receipt explains it.",
   thread:[
     {kind:"stamp", text:"Fri 27 Nov 18:30"},
     {kind:"agent", text:"friday's close is €50 out: €1,850 taken, €1,800 in the ledger at the 18:00 cutoff."},
     {kind:"stamp", text:"Today 07:10"},
     {kind:"agent", text:"the gap is all cash. receipt CASH-050 (€50, sarah quinn, 16:20) was scanned at 18:02 but never entered."},
     {kind:"agent", text:"posting it once closes friday, with no new charge to the patient. it waits for your yes."},
     {kind:"user", text:"and deposits?"},
     {kind:"agent", text:"three reserved slots are waiting on €20 each, tuesday, thursday and friday. they don't count as booked until the deposit lands. emma has the chase today."}
   ]}
];

const KPI_DEFS = {
  chair:{label:"Chair utilisation today", value:"79.2%", delta:"−2.8pt", dir:"down", hint:"570 of 720 minutes", hero:true},
  collected:{label:"Collected payments", value:"€48,445", delta:"+0.7%", dir:"up", hint:"last 30 days"},
  missed:{label:"Missed appointments", value:"7.2%", delta:"−0.1pt", dir:"up", hint:"21 of 292, target 5%"},
  deposits:{label:"Deposits awaiting", value:"3", delta:"0", dir:"down", hint:"reserved slots"},
  recalls:{label:"Overdue recalls", value:"8", delta:"0", dir:"down", hint:"over 14 days past due"},
  forward:{label:"Chairs, next 7 days", value:"71.7%", delta:"−0.3pt", dir:"down", hint:"2,580 of 3,600 minutes"},
  enquiries:{label:"Unanswered enquiries", value:"2", delta:"0", dir:"up", hint:"waiting now"},
  conversion:{label:"Enquiry to booking", value:"73.5%", delta:"+8.5pt", dir:"up", hint:"25 of 34 decided"},
  sop:{label:"SOP adherence", value:"94.0%", delta:"+0.4pt", dir:"up", hint:"592 of 630 steps"},
  plans:{label:"Treatment plans decided", value:"78.6%", delta:"−0.4pt", dir:"down", hint:"11 of 14 presented"}
};

const ASPECT_DEFS = [
  {id:"chair", label:"Chair time", color:"var(--accent)", owner:"AOIFE MALONE", description:"Booked chair minutes against staffed minutes, and where the gaps are.",
   kind:"columns", chartTitle:"Chair utilisation by month", chartUnit:"% BOOKED",
   chart:[["Dec",70,"70%"],["Jan",66,"66%"],["Feb",72,"72%"],["Mar",74,"74%"],["Apr",73,"73%"],["May",75,"75%"],["Jun",71,"71%"],["Jul",68,"68%"],["Aug",70,"70%"],["Sep",76,"76%"],["Oct",78,"78%"],["Nov",77,"77%"]],
   splitTitle:"Today's 720 staffed minutes",
   split:[["Booked","570 min","79%",1],["Released at 14:15","45 min","6%",0],["Other free time","105 min","15%",0]],
   tableCols:["Clinician","Booked today","Surgery","Staffed"],
   table:[["Dr Sinéad Kavanagh","330 min","Surgery 1","360 min staffed"],["Orla Brennan","180 min","Surgery 2","240 min staffed"],["Dr David O'Malley","60 min","Surgery 2","120 min staffed"]],
   metrics:[["Chair utilisation today","79.2%","−2.8pt","down","570 of 720 minutes",[.7,.76,.82,.74,.7,.78,.84,.8,.74]],
     ["Next 7 days","71.7%","−0.3pt","down","2,580 of 3,600 minutes",[.66,.7,.72,.68,.66,.72,.74,.72,.7]],
     ["Released slots open","1","+1","down","14:15, Surgery 2",[.2,.4,.2,.2,.4,.2,.2,.4,.4]],
     ["Waitlist","4","+1","up","1 fits the 14:15",[.4,.5,.5,.6,.5,.6,.7,.7,.8]]]},
  {id:"newpatients", label:"New patients", color:"#e6c78a", owner:"EMMA FITZGERALD", description:"Enquiries in, how fast they're answered, and what turns into a first visit.",
   kind:"funnel", funnel:[["Enquiries decided","34","booked or lost",34],["Booked","25","73.5% of decided",25],["Deposit paid","22","88% of bookings",22],["Attended","19","of visits held so far",19]],
   chartTitle:"Enquiries by month", chartUnit:"ENQUIRIES",
   chart:[["Dec",22,"22"],["Jan",31,"31"],["Feb",27,"27"],["Mar",29,"29"],["Apr",26,"26"],["May",30,"30"],["Jun",24,"24"],["Jul",21,"21"],["Aug",25,"25"],["Sep",33,"33"],["Oct",36,"36"],["Nov",34,"34"]],
   splitTitle:"Where they found the practice",
   split:[["Google search","14","41%",1],["Referral","9","26%",0],["Website","7","21%",0],["Walk past","4","12%",0]],
   tableCols:["Patient","Channel","Status","Asked for"],
   table:[["Róisín Gallagher","Phone","Waitlist","New patient check-up"],["Laoise Kenny","Website","Reply drafted","Whitening"],["Dermot Lyons","Voicemail","With Dr Kavanagh","Pain and swelling"],["Owen Kirwan","Walk past","Booked","New patient check-up"]],
   metrics:[["Enquiry to booking","73.5%","+8.5pt","up","25 of 34 decided",[.58,.61,.57,.63,.6,.59,.64,.62,.74]],
     ["Unanswered enquiries","2","0","up","waiting now",[.5,.4,.6,.3,.4,.2,.5,.3,.2]],
     ["New patient exams this week","3","+1","up","2 waiting on a deposit",[.3,.4,.3,.5,.4,.5,.4,.6,.7]],
     ["Deposits awaiting","3","0","down","reserved slots",[.6,.5,.7,.4,.5,.6,.3,.5,.4]]]},
  {id:"recalls", label:"Recalls and retention", color:"#9fd6f0", owner:"AOIFE MALONE", description:"Who is due back, what's drafted, what's held and why.",
   kind:"rows", rows:[["drafted, waiting for a yes","8 patients",8],["held for a person to check","6 patients",6],["due, not drafted yet","4 patients",4]],
   chartTitle:"Recalls due by month", chartUnit:"PATIENTS",
   chart:[["Dec",16,"16"],["Jan",21,"21"],["Feb",19,"19"],["Mar",17,"17"],["Apr",18,"18"],["May",15,"15"],["Jun",14,"14"],["Jul",13,"13"],["Aug",16,"16"],["Sep",19,"19"],["Oct",17,"17"],["Nov",18,"18"]],
   splitTitle:"Why 6 are held",
   split:[["No contact preference","1","17%",1],["Letters only","1","17%",0],["Guardian contact missing","1","17%",0],["Possible duplicate","1","17%",0],["Clinician to confirm","1","16%",0],["Phone only","1","16%",0]],
   tableCols:["Recall","Due","Status","Channel"],
   table:[["RC-101","2 Nov","Drafted","Text"],["RC-108","23 Nov","Drafted","Email"],["RC-113","4 Nov","Held, letters only","Post"],["RC-115","12 Nov","Held, guardian missing","Text"],["RC-117","21 Nov","Held, clinician to confirm","Text"]],
   metrics:[["Recalls due","18","+2","up","this month",[.5,.6,.55,.5,.52,.44,.4,.46,.52]],
     ["Overdue recalls","8","0","down","over 14 days past due",[.7,.66,.74,.6,.56,.66,.6,.56,.5]],
     ["Drafted","8","+8","up","since 07:05",[.2,.3,.3,.4,.5,.5,.6,.8,1]],
     ["Return rate","Not yet","to verify","up","needs visit history from Coincidental",[.5,.5,.5,.5,.5,.5,.5,.5,.5]]]},
  {id:"collections", label:"Collections", color:"#7fd8a4", owner:"AOIFE MALONE", description:"Money taken and posted: card, cash, payment links and finance. Collections, not profit.",
   kind:"area", chartTitle:"Collected by month", chartUnit:"EUR",
   chart:[["Dec",41,"€41k"],["Jan",39,"€39k"],["Feb",43,"€43k"],["Mar",44,"€44k"],["Apr",45,"€45k"],["May",46,"€46k"],["Jun",44,"€44k"],["Jul",42,"€42k"],["Aug",45,"€45k"],["Sep",47,"€47k"],["Oct",47,"€47k"],["Nov",48,"€48k"]],
   splitTitle:"How Friday was paid",
   split:[["Card","€700","38%",1],["Payment links","€550","30%",0],["Finance","€450","24%",0],["Cash","€150","8%",0]],
   tableCols:["Invoice","Balance","Status","Patient"],
   table:[["INV-4783","€175","Part paid","Ann Marie Reilly, plan TP-028"],["INV-4791","€50","Paid in cash","Sarah Quinn, CASH-050 to post"],["INV-4776","€30","Issued 12 Nov","Tomás Ryan"]],
   metrics:[["Collected","€48,445","+0.7%","up","last 30 days",[.5,.56,.6,.55,.6,.64,.66,.62,.7]],
     ["Friday's variance","€50","CASH-050","down","one receipt explains it",[.1,.1,.1,.1,.1,.1,.1,.1,.6]],
     ["Patient balances","€255","3 invoices","up","open today",[.5,.46,.5,.44,.4,.42,.38,.36,.34]],
     ["Deposits waiting","€60","3 links","up","€20 each",[.4,.5,.3,.4,.5,.4,.3,.5,.5]]]},
  {id:"quality", label:"Clinical quality", color:"#c8b4f0", owner:"DR SINÉAD KAVANAGH", description:"Administrative SOP steps done on closed visits, open exceptions and plan decisions. Nothing here judges clinical outcomes.",
   kind:"dots", target:95, targetLabel:"Target: 95% of required steps", chartTitle:"SOP adherence by month", chartUnit:"% OF STEPS",
   chart:[["Dec",88,"88%"],["Jan",89,"89%"],["Feb",90,"90%"],["Mar",89,"89%"],["Apr",91,"91%"],["May",92,"92%"],["Jun",92,"92%"],["Jul",93,"93%"],["Aug",92,"92%"],["Sep",93,"93%"],["Oct",94,"94%"],["Nov",94,"94%"]],
   splitTitle:"Required steps, last 30 days",
   split:[["Done","592","94%",1],["Missed","38","6%",0]],
   tableCols:["Checklist","Steps done","Live version","Visits"],
   table:[["SOP-003 New patient exam","91.3%","v1.2","23 visits, last 30 days"],["SOP-001 Routine exam","94.6%","v2.1","56 visits, last 30 days"],["SOP-002 Hygiene visit","97.8%","v1.4","45 visits, last 30 days"],["SOP-005 Emergency appointment","83.3%","v1.1","9 visits, last 30 days"]],
   metrics:[["SOP adherence","94.0%","+0.4pt","up","592 of 630 steps",[.88,.89,.9,.9,.91,.92,.93,.93,.94]],
     ["Open SOP exceptions","2","0","up","1 with a task",[.5,.4,.6,.5,.4,.5,.3,.4,.4]],
     ["Treatment plans decided","78.6%","−0.4pt","down","11 of 14 presented",[.64,.7,.66,.72,.69,.71,.75,.79,.78]],
     ["Completed visits","288","+2","up","since 31 Oct",[.6,.64,.62,.66,.65,.67,.7,.72,.74]]]}
];

/* Metrics: what each area's day-by-day activity grid counts, and about how many a
   day, keyed by ASPECT_DEFS id. A new area without an entry counts "records". */
const ASPECT_ACTIVITY = {
  chair:{grid:"Appointments", unit:"appointments", week:"Appointments by weekday", rate:13},
  newpatients:{grid:"Enquiries", unit:"enquiries", week:"Enquiries by weekday", rate:1.2},
  recalls:{grid:"Recalls due", unit:"recalls", week:"Recalls by weekday", rate:0.8},
  collections:{grid:"Payments taken", unit:"payments", week:"Payments by weekday", rate:11},
  quality:{grid:"Checklists closed", unit:"checklists", week:"Checklists by weekday", rate:12}
};

/* Add dashboard: one-tap ideas, named the way the owner talks. Each becomes a live dashboard
   built by synthesizeCustomArea. Re-skin per client. */
const DASHBOARD_IDEAS = ["Hygiene list", "New patient exams", "Treatment plans", "Card and cash takings", "Lab work"];

const FILTER_GROUPS = [
  {title:"AREA", items:["Chair time","New patients","Recalls and retention","Collections","Clinical quality"]},
  {title:"SPINE", items:["Surgery","Clinician","Patient","Appointment type","Channel"]},
  {title:"TIME", items:["This week","This month","This quarter","Year to date"]}
];

const OPS_DEFS = [
  {id:"o1", name:"Morning brief", kind:"routine", owner:"Practice Performance", ownerKind:"agent", initials:"PP",
   trigger:"Weekdays, 07:00", triggerKind:"schedule", next:"Tomorrow", last:"Delivered 07:00", status:"healthy", rate:100, on:true,
   what:"Reads the diary, money and patient lists before the practice opens and says what needs the owner today.",
   why:"The morning used to start with three systems open and a phone call to reception.",
   saved:"8 hours a month",
   steps:[["Trigger","Every weekday at 07:00"],["Find","Today's diary, Friday's close, recalls and enquiries"],["Check","Drop anything already handled"],["Draft","Write the brief"],["Send","Post to Home"]],
   runs:[["Today 07:00","21s","ok","1 brief","€0.02"],["Fri 07:00","19s","ok","1 brief","€0.02"],["Thu 07:00","23s","ok","1 brief","€0.02"]]},
  {id:"o2", name:"Recall drafting", kind:"automation", owner:"Recall & Retention", ownerKind:"agent", initials:"RR",
   trigger:"Weekdays, 07:05", triggerKind:"schedule", next:"Tomorrow", last:"8 drafted, 6 held", status:"approval", rate:97, on:true,
   what:"Finds patients due a recall, drafts a reminder on the channel they chose and holds anyone a person must check first.",
   why:"Recalls were sent in batches when someone had time, so overdue patients slipped further.",
   saved:"10 hours a month",
   steps:[["Trigger","Every weekday at 07:05"],["Find","Patients due or overdue a recall"],["Check","Care preference, guardian contact, duplicates"],["Draft","Write each reminder"],["Approval","The owner approves the batch","gate"],["Update","Mark recalls as drafted"]],
   runs:[["Today 07:05","34s","ok","8 drafted, 6 held","€0.03"],["Fri 07:05","29s","ok","5 drafted, 2 held","€0.02"],["Thu 07:05","31s","ok","6 drafted, 3 held","€0.02"]]},
  {id:"o3", name:"Waitlist matching", kind:"automation", owner:"Front Desk & Booking", ownerKind:"agent", initials:"FD",
   trigger:"A slot is released", triggerKind:"event", next:"Event-based", last:"1 match today", status:"approval", rate:99, on:true,
   what:"When an appointment is cancelled, checks the waitlist against the booking rules and proposes the best fit to reception.",
   why:"Cancelled slots were going empty because nobody had time to work the waitlist.",
   saved:"6 hours a month",
   steps:[["Trigger","An appointment is cancelled"],["Find","Waitlist patients who asked for that time"],["Check","Booking rules: length, clinician, deposit"],["Approval","Reception confirms the offer","gate"],["Update","Hold the slot and send the deposit link"]],
   runs:[["Today 09:35","4s","ok","WL-07 for REL-01","€0.01"],["Thu 11:10","5s","ok","1 match","€0.01"],["Tue 16:40","4s","ok","no fit","€0.00"]]},
  {id:"o4", name:"Enquiry first reply", kind:"automation", owner:"Front Desk & Booking", ownerKind:"agent", initials:"FD",
   trigger:"A new enquiry arrives", triggerKind:"event", next:"Event-based", last:"1 reply drafted", status:"approval", rate:98, on:true,
   what:"Drafts a first reply to new enquiries and routes anything that mentions pain or swelling straight to a person.",
   why:"Evening enquiries were waiting until reception opened the next day.",
   saved:"7 hours a month",
   steps:[["Trigger","An enquiry comes in by web, phone or email"],["Check","Does it mention symptoms? Route to a person"],["Draft","Write the first reply"],["Approval","Reception approves","gate"],["Update","Log the enquiry"]],
   runs:[["Today 07:15","6s","ok","1 drafted, 1 routed","€0.01"],["Fri 18:20","5s","ok","1 drafted","€0.01"]]},
  {id:"o5", name:"Daily close check", kind:"automation", owner:"Finance & Close", ownerKind:"agent", initials:"FC",
   trigger:"Weekdays, 18:30", triggerKind:"schedule", next:"Today 18:30", last:"€50 explained", status:"approval", rate:96, on:true,
   what:"Matches the day's takings by method against the ledger and finds the receipt or entry that explains any gap.",
   why:"Small gaps were found weeks later, when nobody remembered the day.",
   saved:"9 hours a month",
   steps:[["Trigger","Every weekday at 18:30"],["Find","Takings by method and the ledger at cutoff"],["Check","Match each method"],["Draft","Explain any gap"],["Approval","The owner posts any correction","gate"]],
   runs:[["Fri 18:30","12s","ok","€50 explained by CASH-050","€0.01"],["Thu 18:30","10s","ok","matched","€0.01"],["Wed 18:30","11s","ok","matched","€0.01"]]},
  {id:"o6", name:"Deposit link reminder", kind:"task", owner:"Reception", ownerKind:"person", initials:"EF",
   trigger:"24 hours after a link is sent", triggerKind:"event", next:"Tue 09:00", last:"3 waiting", status:"healthy", rate:94, on:true,
   what:"Reminds reception which reserved slots are still waiting on a €20 deposit.",
   why:"Reserved slots with no deposit were the biggest source of no-shows.",
   saved:"3 hours a month",
   steps:[["Trigger","A deposit link is a day old"],["Find","Reserved slots with no deposit"],["Send","Remind reception"],["Update","Create a chase task"]],
   runs:[["Today 09:00","3s","ok","3 waiting","€0.00"],["Fri 09:00","3s","ok","1 waiting","€0.00"]]},
  {id:"o7", name:"Missed appointment review", kind:"report", owner:"Practice Performance", ownerKind:"agent", initials:"PP",
   trigger:"Mon, 07:00", triggerKind:"schedule", next:"Mon 7 Dec", last:"7.2% against 5%", status:"healthy", rate:100, on:true,
   what:"Looks at last month's missed appointments and what they had in common, then proposes one change.",
   why:"Missed appointments were counted but never explained.",
   saved:"4 hours a month",
   steps:[["Trigger","Every Monday at 07:00"],["Find","Missed appointments, last 30 days"],["Check","Deposit, confirmation and channel"],["Draft","Write one proposed change"],["Send","Post to the brief"]],
   runs:[["Today 07:00","18s","ok","21 of 292","€0.02"],["Mon 23 Nov 07:00","17s","ok","20 of 281","€0.02"]]},
  {id:"o8", name:"SOP exception review", kind:"task", owner:"Practice manager", ownerKind:"person", initials:"AM",
   trigger:"Fri, 15:00", triggerKind:"schedule", next:"Fri 4 Dec", last:"2 open", status:"healthy", rate:100, on:true,
   what:"Lists the administrative SOP steps skipped this week so the practice manager can close each one.",
   why:"Skipped steps were found at audit time rather than the week they happened.",
   saved:"3 hours a month",
   steps:[["Trigger","Every Friday at 15:00"],["Find","Visits with a skipped required step"],["Send","List them for the practice manager"],["Update","Open a task per exception"]],
   runs:[["Fri 15:00","6s","ok","2 open","€0.00"],["Fri 20 Nov 15:00","5s","ok","1 open","€0.00"]]}
];

const OPS_FILTERS = [
  ["all","All"], ["routine","Agent routines"], ["automation","Automations"],
  ["report","Scheduled reports"], ["task","Recurring tasks"], ["approval","Needs approval"]
];

const WORK_SECTIONS = [
  {id:"tasks", label:"Tasks", blurb:"Everything assigned to you or your team, in one permission-filtered list.",
   views:["All tasks","Due tasks","Review","Done"], filters:["Due date","Any status","Anyone","Any due date"]},
  {id:"canvas", label:"Canvas", blurb:"Pages, sheets, trackers and files in one place, filed by client and team.",
   views:[], filters:[]},
  {id:"signatures", label:"Signatures", blurb:"Send a PDF, place the fields, and watch it come back signed.",
   views:[], filters:[]},
  {id:"schedules", label:"Calendar", blurb:"Meetings, agent routines and time blocked for tasks, beside the list of what is next.",
   views:[], filters:[]}
];

const WORK_TASKS = [
  {id:"w1", title:"Offer 14:15 to Róisín Gallagher", status:"In progress", priority:"High", who:"EF",
   due:"Due today", late:false, client:"Surgery 2", day:"Today", mins:"10 mins", view:"Due tasks"},
  {id:"w2", title:"Chase 3 deposit links", status:"Not started", priority:"Medium", who:"EF",
   due:"Due today", late:false, client:"Front desk", day:"Today", mins:"20 mins", view:"Due tasks"},
  {id:"w3", title:"Publish SOP-003 v1.3", status:"Review", priority:"Medium", who:"DO",
   due:"Due today", late:false, client:"Clinical", day:"Today", mins:"10 mins", view:"Review"},
  {id:"w4", title:"Post CASH-050 to Friday's close", status:"Review", priority:"High", who:"DO",
   due:"Due 12:00", late:false, client:"Finance", day:"Today", mins:"5 mins", view:"Review"},
  {id:"w5", title:"Ask Coincidental about API access", status:"Not started", priority:"Medium", who:"AM",
   due:"Thursday", late:false, client:"Systems", day:"Thu", mins:"30 mins", view:"All tasks"},
  {id:"w6", title:"Call Dermot Lyons back", status:"In progress", priority:"High", who:"DS",
   due:"Due today", late:false, client:"Front desk", day:"Today", mins:"10 mins", view:"Due tasks"},
  {id:"w7", title:"Draft SOP-003 v1.3", status:"Done", priority:"Medium", who:"AM",
   due:"Done Friday", late:false, client:"Clinical", day:"Fri", mins:"1 hour", view:"Done", done:true}
];

const WORKFLOWS = [
  {name:"Recall drafting", state:"live", trigger:"schedule · weekdays 07:05",
   actions:[["recalls.draft","write"],["approvals.raise","write"]], lastRun:"Today 07:05",
   result:"8 drafted, 6 held", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Waitlist matching", state:"live", trigger:"event · diary.slot.released",
   actions:[["waitlist.match","read"],["notify.inbox","write"]], lastRun:"Today 09:35",
   result:"ok", resultKind:"ok", runSummary:"9 ok",
   runs:["idle","ok","idle","ok","ok","idle","ok","ok","idle","ok","ok","idle","ok","ok"]},
  {name:"Daily close check", state:"live", trigger:"schedule · weekdays 18:30",
   actions:[["ledger.read","read"],["approvals.raise","write"]], lastRun:"Fri 18:30",
   result:"ok", resultKind:"ok", runSummary:"12 ok",
   runs:["ok","ok","ok","ok","ok","idle","idle","ok","ok","ok","ok","ok","idle","idle"]},
  {name:"Deposit link reminder", state:"live", trigger:"event · deposit.link.aged",
   actions:[["notify.inbox","write"],["tasks.create","write"]], lastRun:"Today 09:00",
   result:"ok", resultKind:"ok", runSummary:"11 ok",
   runs:["ok","ok","idle","ok","ok","ok","idle","ok","ok","ok","ok","idle","ok","ok"]}
];

const SCHEDULES = [
  {id:"s1", name:"Morning brief", cadence:"Every weekday · 07:00", next:"Tomorrow 07:00", owner:"Practice Performance", on:true, day:1},
  {id:"s2", name:"Recall drafting", cadence:"Every weekday · 07:05", next:"Tomorrow 07:05", owner:"Recall & Retention", on:true, day:1},
  {id:"s3", name:"Daily close check", cadence:"Every weekday · 18:30", next:"Today 18:30", owner:"Finance & Close", on:true, day:0},
  {id:"s4", name:"Missed appointment review", cadence:"Mondays · 07:00", next:"Mon 7 Dec", owner:"Practice Performance", on:true, day:0},
  {id:"s5", name:"SOP exception review", cadence:"Fridays · 15:00", next:"Fri 15:00", owner:"Aoife Malone", on:true, day:4}
];

const WIDGET_DEFS = [["today","Today in the practice"],["brief","Morning brief"],["inbox","Agents"],["work","My work"],["activity","Activity"],["kpi","Today's numbers"],["visits","Next in the diary"]];
const WORK_WIDGETS = [
  {id:"queue", label:"My queue", value:"3", hint:"assigned to you", icon:"work", queue:"mine"},
  {id:"late", label:"Running late", value:"0", hint:"nothing past its due time", icon:"health", queue:"overdue"},
  {id:"unassigned", label:"Unassigned", value:"1", hint:"nobody owns it yet", icon:"teams", queue:"unassigned"},
  {id:"week", label:"Next 7 days", value:"2", hint:"due this week", icon:"visits", queue:"upcoming"}
];
const PERSONALITIES = ["Straight-talking","Warm","Formal","Dry"];
const ANSWER_STYLES = ["Short answers","Show the working","Ask before acting"];
/* Every context source and every registered tool the agent could be granted —
   the builder shows the whole catalogue, grouped, rather than a sample. */
const CONTEXT_DEFS = [
  ["Patients","records","Synthetic patient records, preferences, recalls"],
  ["Staff","records","Clinicians, nurses and reception"],
  ["Files","records","SOPs, policies and forms"],
  ["Appointments","work","Diary, surgeries, clinicians"],
  ["Enquiries","work","New patient enquiries and replies"],
  ["Approvals","work","What is waiting on a decision"],
  ["Invoices","money","Issued, paid, balances"],
  ["Payments","money","Card, cash, links and finance"],
  ["Deposits","money","Reserved slots and links"],
  ["Activity log","system","Every event, agent and person"],
  ["SOPs","system","Live versions and exceptions"],
  ["Insights","system","Saved metrics and trends"]
];
const CONTEXT_SOURCES = CONTEXT_DEFS.map(c => c[0]);
const SKILL_DEFS = [
  ["Search records","read"],["Summarise activity","read"],["Read the diary","read"],
  ["Read invoices","read"],["Check booking rules","read"],
  ["Draft reply","write"],["Create task","write"],["Update record","write"],
  ["Hold a slot","write"],["Raise approval","write"],
  ["Send text","external"],["Send email","external"],["Send payment link","external"],["Post to Xero","external"]
];
/* The two questions the agent asks back once it knows the job. */
const TRAIN_PHASES = [
  ["Reading the whole ontology", "1,240 synthetic records"],
  ["Learning how this practice words things", "customer → patient"],
  ["Reading the practice's SOPs and booking rules", "6 documents"],
  ["Writing its own system prompt", "1,180 tokens"]
];
const BRIEF_QUESTIONS = [
  {title:"What should it cover?", sub:"Pick as many as you like, you can change it later.",
   options:[["Diary","Today's chairs and any gaps"],["Enquiries","New patients waiting on a reply"],
            ["Money","Takings, deposits and the close"],["Recalls","Who is due back and what's held"],
            ["Something else","Tell me in the next message"]]},
  {title:"When should it land?", sub:"One is enough to start.",
   options:[["Every morning 07:00","Before the first patient"],["Weekdays 08:00","Monday to Friday only"],
            ["Only when something changes","Event-driven, no noise"],["On demand","When you ask for it"]]}
];
/* The words under a name, keyed to the same state the face lights with. */
const STATE_LABELS = {working:"working", thinking:"thinking", waiting:"waiting on you",
  complete:"up to date", attention:"needs you", idle:"idle"};

/* Every agent is a ball with two eyes (components/AgentFace.tsx); this picks its eyes.
   The ids are the ones agents already store, from when they named an outline. */
const FACE_SHAPES = [
  ["crown-pebble","Steady eyes"],["executive-capsule","Round eyes"],["shield","Keen eyes"],
  ["glass-visor","Visor"],["control-cube","Square eyes"],["low-dome","Smiling eyes"],
  ["offset-pebble","Soft eyes"],["rim-capsule","Narrow eyes"],["wide-eyed","Wide eyes"],
  ["precision-brow","Lidded eyes"],["tall-unit","Small eyes"],["soft-asymmetric","One eye"]
];
/* Agent colours. Each pair is [deep, name, shell]: the shell is the bright body
   every theme shows, the deep tone draws the eyes. The first value is the id an
   agent stores. The badge on the shoulder keeps the state, cut out from the body. */
const FACE_TINTS = [
  ["#191c1f","Lemon","#ffd35c"],["#1b2430","Sky","#5eaefc"],["#241b2e","Violet","#a98bff"],
  ["#2a2118","Tangerine","#ff9f5a"],["#16241f","Mint","#4fdaa0"],["#2b1b1e","Coral","#ff7b8f"],
  ["#10282a","Teal","#38cfd0"],["#1f2a10","Lime","#b5e655"]
];

/* ---- ontology graph: generation, Dijkstra traversal, canvas render ---- */
const CLUSTERS = [
  ["Patients",     "#c8f04b", 0.00, 0.62, 46],
  ["Staff",        "#6ad0f0", 0.90, 0.70, 52],
  ["Files",        "#b06cf0", 1.75, 0.66, 58],
  ["Appointments", "#f0c04b", 2.55, 0.72, 44],
  ["Invoices",     "#f0567f", 3.35, 0.60, 38],
  ["Visits",       "#5fe0a8", 4.15, 0.70, 40],
  ["Surgeries",    "#f0803a", 4.95, 0.64, 30],
  ["Approvals",    "#5f7cf0", 5.65, 0.72, 34]
];

function mulberry(seed){
  return function(){
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Hub-and-spoke clusters around a dense phyllotaxis core, in unit space
   (-1..1 on both axes) so the layout is resolution independent. */
const _hexCache = {};
function hexRGB(hex){
  if (_hexCache[hex]) return _hexCache[hex];
  const h = hex.replace("#", "");
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _hexCache[hex] = v;
  return v;
}


function buildGraph(){
  const rnd = mulberry(20260902);
  const nodes = [], edges = [], adj = [];
  const add = (x, y, z, r, cluster, kind) => {
    nodes.push({x, y, z, r, cluster, kind}); adj.push([]); return nodes.length - 1;
  };
  const link = (a, b) => {
    const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, dz = nodes[a].z - nodes[b].z;
    const w = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.004;
    const id = edges.length;
    edges.push({a, b, w});
    adj[a].push([b, w, id]); adj[b].push([a, w, id]);
  };

  // the core is a filled sphere on a Fibonacci lattice, not a disc
  const CORE = 880, coreIds = [];
  for (let i = 0; i < CORE; i++){
    const t = (i + 0.5) / CORE;
    const phi = Math.acos(1 - 2 * t);
    const theta = i * 2.39996;
    const shell = 0.16 + 0.28 * Math.pow(rnd(), 0.5);
    const grade = rnd();
    coreIds.push(add(
      Math.sin(phi) * Math.cos(theta) * shell * 1.04,
      Math.cos(phi) * shell * 0.96,
      Math.sin(phi) * Math.sin(theta) * shell,
      grade < 0.06 ? 3.4 + rnd() * 1.4 : grade < 0.3 ? 2.1 + rnd() * 0.7 : 1.0 + rnd() * 0.8, 0, "core"));
  }
  // lattice neighbours plus a mesh of chords, so the sphere reads as a volume
  for (let i = 1; i < coreIds.length; i++){
    link(coreIds[i], coreIds[i - 1]);
    if (i >= 13) link(coreIds[i], coreIds[i - 13]);
    if (i >= 21 && i % 2 === 0) link(coreIds[i], coreIds[i - 21]);
    if (i >= 34 && i % 3 === 0) link(coreIds[i], coreIds[i - 34]);
    if (i >= 55 && i % 4 === 0) link(coreIds[i], coreIds[i - 55]);
    if (i >= 89 && i % 5 === 0) link(coreIds[i], coreIds[i - 89]);
    if (i % 6 === 0) link(coreIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // a mid shell between the nucleus and the lobes: the layer that makes it
  // read as a network rather than a ball with satellites
  const MID = 560, midIds = [];
  for (let i = 0; i < MID; i++){
    const t = (i + 0.5) / MID;
    const phi = Math.acos(1 - 2 * t), theta = i * 2.39996 + 0.7;
    const d = 0.52 + 0.16 * Math.pow(rnd(), 0.6);
    const g2 = rnd();
    midIds.push(add(
      Math.sin(phi) * Math.cos(theta) * d * 1.02,
      Math.cos(phi) * d * 0.96,
      Math.sin(phi) * Math.sin(theta) * d,
      g2 < 0.05 ? 2.6 + rnd() * 1.0 : g2 < 0.3 ? 1.6 + rnd() * 0.6 : 0.8 + rnd() * 0.7, 0, "core"));
  }
  for (let i = 0; i < midIds.length; i++){
    if (i >= 1) link(midIds[i], midIds[i - 1]);
    if (i >= 17) link(midIds[i], midIds[i - 17]);
    if (i >= 29 && i % 2 === 0) link(midIds[i], midIds[i - 29]);
    // radial spokes tying the shell to the nucleus
    if (i % 2 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
    if (i % 9 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // clusters ride a sphere: each hub gets its own latitude as well as longitude
  const hubs = [], clusterLeaves = [];
  const onSphere = (lon, lat, d0) => { const d = d0 * 1.22;
    return [Math.cos(lat) * Math.cos(lon) * d * 1.02, Math.sin(lat) * d * 0.96, Math.cos(lat) * Math.sin(lon) * d]; };
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist, leaves] = c;
    const lat = (ci % 2 ? 1 : -1) * (0.26 + rnd() * 0.5);
    const wob = 1.06 + rnd() * 0.16;
    const hp = onSphere(ang, lat, dist * wob);
    const hub = add(hp[0], hp[1], hp[2], 5.4, ci, "hub");
    hubs.push(hub);
    const mine = [];
    clusterLeaves.push(mine);
    for (let k = 0; k < 3; k++) link(hub, coreIds[Math.floor(rnd() * coreIds.length)]);
    for (let k = 0; k < 5; k++) link(hub, midIds[Math.floor(rnd() * midIds.length)]);

    const subs = 5 + Math.floor(rnd() * 4);
    const subIds = [];
    for (let s = 0; s < subs; s++){
      const sa = ang + (rnd() - 0.5) * 0.52, sl = lat + (rnd() - 0.5) * 0.3;
      const sd = dist + 0.08 + rnd() * 0.18;
      const sp = onSphere(sa, sl, sd);
      const sub = add(sp[0], sp[1], sp[2], 3.2, ci, "sub");
      subIds.push(sub);
      link(sub, hub);
      if (s > 0 && rnd() < 0.7) link(sub, subIds[s - 1]);
      const fan = Math.floor((leaves * 7.4) / subs);
      const spread = 0.17 + rnd() * 0.2;
      let prev = -1;
      for (let l = 0; l < fan; l++){
        const la = sa + (rnd() - 0.5) * spread * 2 + (rnd() - 0.5) * 0.06;
        const ll = sl + (rnd() - 0.5) * spread * 1.1;
        const ld = sd + 0.03 + Math.pow(rnd(), 0.8) * 0.17;
        const lp = onSphere(la, ll, ld);
        const lg = rnd();
        const leaf = add(lp[0], lp[1], lp[2],
          lg < 0.08 ? 2.8 + rnd() * 1.2 : lg < 0.34 ? 1.8 + rnd() * 0.6 : 1.0 + rnd() * 0.7, ci, "leaf");
        link(leaf, sub);
        mine.push(leaf);
        if (rnd() < 0.14) link(leaf, hub);
        if (prev >= 0 && rnd() < 0.34) link(leaf, prev);
        if (rnd() < 0.16) link(leaf, midIds[Math.floor(rnd() * midIds.length)]);
        prev = leaf;
      }
    }
  });
  // far satellites hanging off the outer leaves
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist] = c;
    for (let s = 0; s < 7; s++){
      const sa = ang + (rnd() - 0.5) * 1.5, sl = (rnd() - 0.5) * 1.3;
      const sd = dist + 0.42 + rnd() * 0.22;
      const ap = onSphere(sa, sl, sd);
      const anchor = add(ap[0], ap[1], ap[2], 2.4, ci, "sub");
      link(anchor, hubs[ci]);
      const n = 14 + Math.floor(rnd() * 18);
      for (let l = 0; l < n; l++){
        const la = sa + (rnd() - 0.5) * 0.9, ll = sl + (rnd() - 0.5) * 0.7;
        const ld = sd + 0.02 + Math.pow(rnd(), 0.8) * 0.18;
        const p = onSphere(la, ll, ld);
        const leaf = add(p[0], p[1], p[2], 0.8 + rnd() * 0.9, ci, "leaf");
        link(leaf, anchor);
        clusterLeaves[ci].push(leaf);
      }
    }
  });

  // two hub rings and long chords across the sphere
  hubs.forEach((h, i) => {
    link(h, hubs[(i + 1) % hubs.length]);
    link(h, hubs[(i + 2) % hubs.length]);
    if (i % 3 === 0) link(h, hubs[(i + 4) % hubs.length]);
  });
  // neighbouring clusters share records, so their leaves cross-link
  for (let ci = 0; ci < clusterLeaves.length; ci++){
    const a = clusterLeaves[ci], b = clusterLeaves[(ci + 1) % clusterLeaves.length];
    const n = 26 + Math.floor(rnd() * 16);
    for (let k = 0; k < n; k++){
      link(a[Math.floor(rnd() * a.length)], b[Math.floor(rnd() * b.length)]);
    }
    // and a good number reach right across to the far side
    for (let k = 0; k < 12; k++){
      const far = clusterLeaves[(ci + 3) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
    for (let k = 0; k < 8; k++){
      const far = clusterLeaves[(ci + 4) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
  }

  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const n of nodes){
    if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
    if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
  }
  const bounds = {minX, maxX, minY, maxY, cx:(minX + maxX) / 2, cy:(minY + maxY) / 2,
    cz:(minZ + maxZ) / 2, w:maxX - minX, h:maxY - minY, d:maxZ - minZ,
    radius: Math.max(maxX - minX, maxY - minY, maxZ - minZ) / 2,
    reach: nodes.reduce((m, n) => Math.max(m, Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z)), 0)};
  return {nodes, edges, adj, hubs, coreIds, bounds};
}

export {
  INK,
  BODY,
  DIM,
  FAINT,
  LIME,
  GREEN,
  AMBER,
  RED,
  NEUTRAL,
  MONO,
  ICONS,
  REC_SECTIONS,
  CONTACTS,
  FILE_TREE,
  ONTO_NODES,
  ONTO_EDGES,
  REC_TEMPLATES,
  REC_TEMPLATE_CATS,
  PEOPLE,
  ROLE_LEVELS,
  PERM_KEYS,
  GRANT_DEFS,
  ROLE_SCOPES,
  DEFAULT_PERMS,
  INTEGRATIONS,
  BG_DEFS,
  THEMES,
  ADMIN_ICONS,
  ADMIN_CARDS,
  ADMIN_GROUPS,
  ADMIN_CHOICES,
  SRC_TINT,
  SRC_ABBR,
  DATA_EVENTS,
  PEOPLE_EVENTS,
  AI_EVENTS,
  STREAM_DEFS,
  NAV,
  OWNER,
  NOTIFY,
  TEAM_TODAY,
  GEO,
  ITEMS,
  ORDER,
  ANSWERS,
  synthesizeCustomArea,
  pickAnswer,
  ORGS,
  TEAMS,
  LOCATIONS,
  AGENT_DEFS,
  KPI_DEFS,
  ASPECT_DEFS,
  ASPECT_ACTIVITY,
  FILTER_GROUPS,
  DASHBOARD_IDEAS,
  OPS_DEFS,
  OPS_FILTERS,
  WORK_SECTIONS,
  WORK_TASKS,
  WORKFLOWS,
  SCHEDULES,
  WIDGET_DEFS,
  WORK_WIDGETS,
  PERSONALITIES,
  ANSWER_STYLES,
  CONTEXT_DEFS,
  CONTEXT_SOURCES,
  SKILL_DEFS,
  TRAIN_PHASES,
  BRIEF_QUESTIONS,
  STATE_LABELS,
  FACE_SHAPES,
  FACE_TINTS,
  CLUSTERS,
  mulberry,
  _hexCache,
  hexRGB,
  buildGraph
};
