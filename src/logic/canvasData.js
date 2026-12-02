/* Seed data for Work › Canvas (pages, sheets, trackers, pipelines and files).
   Re-skin per client like data.js: names, folders, people and contents.
   Dental practice demo: synthetic documents for Dr David O'Malley's practice. */

/* People who own or edit things. "me" is whoever is signed in. */
export const CANVAS_PEOPLE = {
  me:       {name:"Dr David O'Malley", short:"Me", initials:"DO", tint:"var(--accent)"},
  aoife:    {name:"Aoife Malone", short:"Aoife Malone", initials:"AM", tint:"#f0c48a"},
  sinead:   {name:"Dr Sinéad Kavanagh", short:"Dr Kavanagh", initials:"SK", tint:"#9fd6f0"},
  orla:     {name:"Orla Brennan", short:"Orla Brennan", initials:"OB", tint:"#a8e0c0"},
  emma:     {name:"Emma Fitzgerald", short:"Emma Fitzgerald", initials:"EF", tint:"#e6c78a"},
  uploaded: {name:"Uploaded", short:"Uploaded", initials:"", tint:""},
  signed:   {name:"Signatures", short:"Signatures", initials:"", tint:""}
};

export const CANVAS_FOLDERS = [
  {id:"practice", name:"Practice OS", parent:null},
  {id:"sops", name:"SOPs and checklists", parent:"practice"},
  {id:"frontdesk", name:"Front desk", parent:"practice"},
  {id:"finance", name:"Finance and close", parent:"practice"},
  {id:"team", name:"Team", parent:"practice"},
  {id:"growth", name:"Recalls and growth", parent:null},
  {id:"suppliers", name:"Lab and suppliers", parent:null},
  {id:"compliance", name:"Compliance", parent:null},
  {id:"signed", name:"Signed documents", parent:null},
  {id:"templates", name:"Templates", parent:null}
];

/* kind: page | sheet | tracker | pipeline | pdf | image | file
   access: me (only me) | people (n people) | company | public (link) | records
   ago: minutes since the last activity. live: who has it open right now. */
export const CANVAS_DOCS = [
  {id:"d-huddle", title:"Weekly huddle notes", kind:"page", folder:"team", owner:"aoife", access:"company", ago:45, shared:true, live:["aoife"]},
  {id:"d-sop3", title:"SOP-003 New patient examination, draft v1.3", kind:"page", folder:"sops", owner:"aoife", access:"people", people:3, ago:60 * 64, shared:true, starred:true},
  {id:"d-recall", title:"Recall tracker, November", kind:"tracker", folder:"growth", owner:"emma", access:"company", ago:155, shared:true, starred:true},
  {id:"d-export", title:"Accountant export checklist", kind:"tracker", folder:"finance", owner:"aoife", access:"people", people:3, ago:150, shared:true},
  {id:"d-deposit", title:"Deposit policy: new patient exams and hygiene", kind:"page", folder:"frontdesk", owner:"aoife", access:"company", ago:60 * 24 * 10, shared:true},
  {id:"d-plans", title:"Treatment plans to a decision", kind:"pipeline", folder:"growth", owner:"me", access:"people", people:3, ago:60 * 20},
  {id:"d-missed", title:"Missed appointments: 48-hour call trial", kind:"page", folder:"frontdesk", owner:"me", access:"me", ago:100},
  {id:"d-cashbook", title:"Cash book, week of 23 November", kind:"sheet", folder:"finance", owner:"aoife", access:"people", people:2, ago:60 * 64, shared:true},
  {id:"d-fees", title:"Fee list 2026", kind:"sheet", folder:"frontdesk", owner:"me", access:"company", ago:60 * 24 * 12, starred:true},
  {id:"d-onboarding", title:"New starter checklist", kind:"page", folder:"team", owner:"aoife", access:"company", ago:60 * 24 * 15, shared:true},
  {id:"f-sop2", title:"SOP-002 Hygiene visit v1.4.pdf", kind:"pdf", folder:"sops", owner:"uploaded", access:"records", ago:60 * 24 * 47, size:"184 KB", pages:2,
   body:["The administrative checklist for a hygiene visit, approved on 14 October. Clinical steps stay in the hygienist's own protocol.",
     "Before the visit: arrival recorded with the deposit shown, and the medical history form in date. During: hygiene notes signed off by the hygienist. After: the next hygiene visit offered.",
     "Version 1.4 moved the deposit check to arrival."]},
  {id:"f-lab-terms", title:"Ardmore Dental Laboratory price list 2026.pdf", kind:"pdf", folder:"suppliers", owner:"uploaded", access:"records", ago:60 * 24 * 33, size:"296 KB", pages:3,
   body:["The laboratory's 2026 price list and turnaround times, sent with the draft services agreement.",
     "Cases are collected on Tuesdays and Thursdays and returned within seven working days unless agreed otherwise.",
     "The 2027 agreement in Signatures keeps the same collection days."]},
  {id:"f-insurance", title:"Practice insurance schedule 2026.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 58, size:"512 KB", pages:6,
   body:["Synthetic schedule for the demo: premises, contents and public liability for the practice, renewing on 1 March 2027.",
     "Professional indemnity is held by each dentist individually and is not part of this schedule."]},
  {id:"f-signed-consent", title:"Consent and fee agreement, TP-028 (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 21, size:"142 KB", pages:2,
   body:["Fee agreement for treatment plan TP-028, root canal and crown, €1,240 paid as treatment goes. Signed by Ann Marie Reilly and Dr David O'Malley on 9 November.",
     "The clinical explanation was given in person by the dentist. This form records the decision and the agreed fee."]},
  {id:"f-signed-policy", title:"Deposit policy sign-off (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 10, size:"88 KB", pages:1,
   body:["A €20 deposit for new patient examinations and hygiene visits, taken by payment link and taken off the bill. Signed by Aoife Malone and Dr David O'Malley on 20 November."]},
  {id:"f-signed-waste", title:"Clinical waste collection agreement (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 30, size:"121 KB", pages:2,
   body:["Fortnightly collection of clinical and sharps waste from the practice by Carraig Clinical Waste Ltd. Signed by Ronan Kiely and Dr David O'Malley."]},
  {id:"f-signed-meabh", title:"Méabh Tobin contract variation (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 16, size:"96 KB", pages:2,
   body:["Variation to Méabh Tobin's contract moving her to four days a week in Surgery 2 from 1 December 2026. Signed by Méabh Tobin and Dr David O'Malley."]},
  {id:"d-tpl-sop", title:"SOP checklist template", kind:"page", folder:"templates", owner:"aoife", access:"company", ago:60 * 24 * 40},
  {id:"d-tpl-close", title:"Daily close sheet", kind:"sheet", folder:"templates", owner:"aoife", access:"company", ago:60 * 24 * 44},
  {id:"b-xmas", title:"Christmas opening hours, draft", kind:"page", folder:"", owner:"emma", access:"company", ago:60 * 24 * 3, binned:true, shared:true}
];

/* Page contents. Each block: [type, text, checked]. Types: h1 h2 h3 p bullet number todo quote callout divider */
export const CANVAS_PAGES = {
  "d-huddle": [
    ["callout","Monday 30 November, 08:45. Everyone in. Notes by Aoife."],
    ["h2","Today"],
    ["bullet","Chairs 79.2% booked: 570 of 720 minutes. Kevin Lynch cancelled the 14:15 with Dr O'Malley at 09:31; the waitlist has a fit."],
    ["bullet","Seán Murphy is in with Dr Kavanagh at 12:15 for the TP-031 plan. Consent form due today."],
    ["bullet","Ann Marie Reilly's root canal at 15:00 with Dr O'Malley."],
    ["h2","From Friday"],
    ["bullet","Close was €50 out, all cash. Receipt CASH-050 for Sarah Quinn was scanned but never entered. With Dr O'Malley to post."],
    ["bullet","Dermot Lyons left a voicemail about pain. Dr Kavanagh is ringing him back."],
    ["h2","This week"],
    ["todo","Emma to chase the 3 unpaid deposit links for next week (TSK-209)", false],
    ["todo","SOP-003 v1.3 training on Thursday at 1, whole team", false],
    ["todo","Check medical history forms at arrival for every hygiene visit (EXC-015)", false],
    ["todo","Aoife and Dr O'Malley on the Coincidental call, Friday at 11 (TSK-210)", false]
  ],
  "d-sop3": [
    ["callout","Pending approval. Raised from EXC-014: recall review was skipped on 4 of 23 new patient visits in the last 30 days, so 4 patients left with no recall date."],
    ["p","This checklist covers the practice's administrative workflow only. Clinical steps stay in the clinician's own protocol."],
    ["h2","Before the visit"],
    ["todo","Medical history form on file and in date (reception, required)", true],
    ["todo","Deposit received and shown on the visit (reception, required)", true],
    ["todo","Room ready: exam kit and X-ray sensor set out (nurse, required)", true],
    ["h2","During"],
    ["todo","Consent and sign-off status recorded (nurse, required)", true],
    ["todo","Recall review: interval recorded by the clinician before handoff (clinician, now required)", false],
    ["h2","After"],
    ["todo","Checkout handoff assigned to reception (nurse, required)", true],
    ["todo","Recall date confirmed with the patient at checkout (reception, new and required)", false],
    ["todo","Review request preference checked (reception, optional)", true],
    ["divider"],
    ["p","What changes from v1.2: the recall review moves before handoff and becomes required, and reception confirms the date at checkout. Drafted by Aoife Malone on Friday 27 November (TSK-208)."]
  ],
  "d-deposit": [
    ["callout","Approved by Dr David O'Malley on 20 November 2026."],
    ["h2","What it covers"],
    ["p","A €20 deposit holds every new patient examination and every hygiene visit. It is taken by payment link when the booking is made and comes off the bill at checkout."],
    ["h2","How reception uses it"],
    ["number","Book the visit as reserved and send the deposit link the same day."],
    ["number","The booking is confirmed when the deposit is paid."],
    ["number","Unpaid links are checked every morning at 08:00 and chased by phone."],
    ["h2","Why"],
    ["p","17 of the last 21 missed appointments had no deposit and no reply to the reminder. A small deposit is the cheapest way to make a booking feel real."],
    ["divider"],
    ["p","Payments in this demo are simulated. No real charge is made."]
  ],
  "d-missed": [
    ["callout","Missed appointments are 7.2% over 90 days (21 of 292) against a 5% target."],
    ["h2","What the numbers say"],
    ["p","17 of the 21 no-shows had no deposit and no reply to the reminder. The deposit policy now covers new patient exams and hygiene visits."],
    ["h2","The trial"],
    ["p","For four weeks, reception rings every booking still unconfirmed 48 hours before the visit. Practice Performance counts the result in Monday's review."],
    ["todo","Agree the call script with Emma", false],
    ["todo","Add the 48-hour list to the morning deposit check", false],
    ["todo","Review after four weeks", false]
  ],
  "d-onboarding": [
    ["p","What a new team member needs in their first week, in the order they need it."],
    ["h2","Day one"],
    ["todo","Coincidental and Pulse logins set up by Aoife", false],
    ["todo","Read the six SOP checklists in Clinical operations", false],
    ["todo","Shadow reception for the morning huddle and check-in", false],
    ["h2","By Friday"],
    ["todo","Run a daily close with Aoife", false],
    ["todo","Walk through the deposit policy and the recall rules", false]
  ],
  "d-tpl-sop": [
    ["p","One checklist per appointment type. Administrative steps only; clinical steps stay in the clinician's protocol."],
    ["h2","Before the visit"],
    ["todo","", false],
    ["h2","During"],
    ["todo","", false],
    ["h2","After"],
    ["todo","", false],
    ["divider"],
    ["p","Who owns each step, and whether it is required. New versions need the owner's approval."]
  ],
  "b-xmas": [
    ["p","Closed from 1pm on 24 December, reopening on 29 December. Emergency cover details go on the voicemail."]
  ],
  "t-meeting": [
    ["p","Date, time and who was there."],
    ["h2","Decisions"],
    ["bullet",""],
    ["h2","Actions"],
    ["todo","", false]
  ]
};

/* Sheets. rows: first row first; strings starting with = are formulas.
   fmt: per-column number format (eur | pct). bold: 1-based rows drawn bold. */
export const CANVAS_SHEETS = {
  "d-cashbook": [
    {name:"Week of 23 Nov", widths:{A:150, G:210}, fmt:{B:"eur", C:"eur", D:"eur", E:"eur", F:"eur"}, bold:[1, 8],
     rows:[
       ["Day","Card","Cash","Links","Finance","Total","Notes"],
       ["Mon 23 Nov","1240","90","380","0","=SUM(B2:E2)",""],
       ["Tue 24 Nov","1065","60","420","300","=SUM(B3:E3)",""],
       ["Wed 25 Nov","980","120","310","0","=SUM(B4:E4)",""],
       ["Thu 26 Nov","1130","45","460","0","=SUM(B5:E5)",""],
       ["Fri 27 Nov","700","100","550","450","=SUM(B6:E6)","Counted €150 cash. CASH-050 (€50) not yet entered"],
       [],
       ["Week","=SUM(B2:B6)","=SUM(C2:C6)","=SUM(D2:D6)","=SUM(E2:E6)","=SUM(F2:F6)","Sample figures for the demo"]
     ]}
  ],
  "d-fees": [
    {name:"Fees", widths:{A:240}, fmt:{B:"eur", C:"eur"}, bold:[1],
     rows:[
       ["Appointment","Fee","Deposit","Minutes"],
       ["New patient examination","75","20","45"],
       ["Bitewing radiographs (2)","45","0",""],
       ["Routine examination","60","0","30"],
       ["Hygiene visit, scale and polish","85","20","45"],
       ["Composite filling, one surface","140","0","60"],
       ["Emergency appointment","65","0","30"],
       ["Treatment plan consultation","40","0","45"],
       ["Simple extraction","150","0","60"],
       ["Root canal treatment, stage 1","350","0","60"]
     ]}
  ],
  "d-tpl-close": [
    {name:"Close", widths:{A:180}, fmt:{B:"eur", C:"eur", D:"eur"}, bold:[1, 7],
     rows:[
       ["Channel","Observed","Ledger","Difference"],
       ["Card terminal","0","0","=B2-C2"],
       ["Cash","0","0","=B3-C3"],
       ["Payment links","0","0","=B4-C4"],
       ["Patient finance","0","0","=B5-C5"],
       [],
       ["Day","=SUM(B2:B5)","=SUM(C2:C5)","=B7-C7"]
     ]}
  ]
};

/* Trackers and pipelines. who: a key of CANVAS_PEOPLE. value: euro, pipelines only. */
export const CANVAS_BOARDS = {
  "d-recall": {view:"board",
    columns:[{id:"due", name:"Due"},{id:"drafted", name:"Drafted"},{id:"held", name:"Held"},{id:"sent", name:"Sent or booked"}],
    cards:[
      {id:"r1", title:"Ciarán Walsh, 6-month check-up", col:"drafted", who:"emma", due:"Text", tag:"Medium"},
      {id:"r2", title:"Conor Byrne, 6-month check-up", col:"drafted", who:"emma", due:"Text", tag:"Medium"},
      {id:"r3", title:"Laura Dunne, 6-month check-up", col:"drafted", who:"emma", due:"Email", tag:"Medium"},
      {id:"r4", title:"Clare Moloney, check-up", col:"due", who:"emma", due:"25 Nov", tag:"Medium"},
      {id:"r5", title:"Fergal Keogh, 12-month check-up", col:"due", who:"emma", due:"27 Nov", tag:"Low"},
      {id:"r6", title:"Siobhán McCarthy, no contact preference", col:"held", who:"emma", due:"Ask at next contact", tag:"High"},
      {id:"r7", title:"Liam Doherty, possible duplicate record", col:"held", who:"aoife", due:"Check first", tag:"High"},
      {id:"r8", title:"Tomás Ryan, interval to confirm", col:"held", who:"me", due:"Clinician", tag:"Medium"}
    ]},
  "d-export": {view:"table",
    columns:[{id:"todo", name:"Not started"},{id:"doing", name:"In progress"},{id:"done", name:"Done"}],
    cards:[
      {id:"x1", title:"Card terminal batches matched to the ledger", col:"done", who:"aoife", due:"Fri 27 Nov", tag:"High"},
      {id:"x2", title:"Payment link payouts matched", col:"done", who:"aoife", due:"Fri 27 Nov", tag:"Medium"},
      {id:"x3", title:"Patient finance settlements matched", col:"done", who:"aoife", due:"Fri 27 Nov", tag:"Medium"},
      {id:"x4", title:"Friday's close balanced (CASH-050)", col:"doing", who:"me", due:"Today", tag:"High"},
      {id:"x5", title:"Google Sheets cash book agrees with the ledger", col:"todo", who:"aoife", due:"Tue", tag:"High"},
      {id:"x6", title:"November ledger CSV sent to Hegarty & Co", col:"todo", who:"aoife", due:"Fri", tag:"Medium"},
      {id:"x7", title:"Brian's queries answered", col:"todo", who:"aoife", due:"After the check-in", tag:"Low"}
    ]},
  "d-plans": {view:"board",
    columns:[{id:"presented", name:"Presented"},{id:"thinking", name:"Thinking it over"},{id:"accepted", name:"Accepted"},{id:"booked", name:"In treatment"}],
    cards:[
      {id:"p1", title:"Seán Murphy, crown (TP-031)", col:"presented", who:"sinead", due:"Consult today 12:15", value:950},
      {id:"p2", title:"Ann Marie Reilly, root canal and crown (TP-028)", col:"booked", who:"me", due:"Today 15:00", value:1240}
    ]}
};

/* The template gallery. from: a seeded doc whose contents the template copies. */
export const CANVAS_TEMPLATES = [
  {id:"t-page", kind:"page", title:"Blank page", sub:"Write anything. Type / for blocks", blank:true},
  {id:"t-sheet", kind:"sheet", title:"Blank sheet", sub:"Formulas, totals, tabs", blank:true},
  {id:"t-tracker", kind:"tracker", title:"Blank tracker", sub:"Table and board views", blank:true},
  {id:"t-pipeline", kind:"pipeline", title:"Blank pipeline", sub:"Stages you drag cards through", blank:true},
  {id:"t-meeting", kind:"page", title:"Meeting notes", sub:"Who was there, decisions, actions", from:"t-meeting"},
  {id:"t-sop", kind:"page", title:"SOP checklist", sub:"Before, during and after a visit", from:"d-tpl-sop"},
  {id:"t-huddle", kind:"page", title:"Huddle notes", sub:"Today, from yesterday, this week", from:"d-huddle"},
  {id:"t-close", kind:"sheet", title:"Daily close", sub:"Observed against the ledger", from:"d-tpl-close"},
  {id:"t-recall", kind:"tracker", title:"Recall tracker", sub:"Due, drafted, held, sent", from:"d-recall"},
  {id:"t-export", kind:"tracker", title:"Export checklist", sub:"Owners, due dates, status", from:"d-export"},
  {id:"t-plans", kind:"pipeline", title:"Treatment plans", sub:"Presented to in treatment, with values", from:"d-plans"},
  {id:"t-onboard", kind:"page", title:"New starter", sub:"The first week, step by step", from:"d-onboarding"}
];
