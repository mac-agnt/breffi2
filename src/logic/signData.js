/* Signatures (Work › Signatures): seed data for the e-sign tab.
   Re-skin per client like data.js: people, documents and wording all live here.
   Dental practice demo: synthetic people and documents. Nothing is sent from the demo.
   Times are minutes before the page loads, so the demo always reads as recent. */

const D = 1440, H = 60;

/* Who is signed in. Envelopes with this email show "Your turn to sign". */
export const SIGN_ME = { name: "Dr David O'Malley", email: "david@practice.example" };

/* One colour per signer, in the order they are added. Muted enough to read on dark and light. */
export const SIGN_COLORS = ["#5b8def", "#d98a3a", "#a07ad6", "#2fa39a"];

/* Shown in the audit trail next to each signer's IP. */
export const SIGN_WHERE = "Ireland";

/* Closing clauses every seeded document shares. */
export const SIGN_COMMON_CLAUSES = [
  ["Notices", "Notices under this agreement are given in writing to the addresses above, or by email to the named contacts, and take effect on the next working day."],
  ["Entire agreement", "This document is the whole agreement between the parties on its subject. It replaces any earlier understanding, written or spoken."],
  ["Governing law", "This agreement is governed by the laws of Ireland. The parties submit to the jurisdiction of the Irish courts."]
];

/* The practice's letterhead, set on every document so none falls back to a default. */
const PRACTICE = { org: "DEMO DENTAL PRACTICE", addr: "Demo address, Ireland" };

/* Documents render as real pages. `sides` label the two signature columns; `org`/`addr` set the letterhead.
   Patient documents record a decision and a fee. The clinical explanation is always given in person by the dentist. */
export const SIGN_DOCS = {
  "plan-acceptance": {
    title: "Treatment Plan Acceptance, TP-031", ref: "TP-031", ...PRACTICE,
    intro: "This form records that Seán Murphy (“the Patient”) accepts treatment plan TP-031 from Demo Dental Practice (“the Practice”), as presented by Dr Sinéad Kavanagh on 20 November 2026 and discussed again on 30 November 2026.",
    sides: ["For the Practice", "Patient"],
    clauses: [
      ["Treatment", "Crown, upper right first molar, as described to the Patient in person by the dentist. Questions about the treatment itself are answered by the dentist, not by this form."],
      ["Fee", "€950 in total. The fee covers the appointments set out in the plan. Any change to the plan is agreed with the Patient before it goes ahead."],
      ["Payment", "Paid through the third-party patient finance option the Patient chose, or at each appointment. No payment is taken by this form."],
      ["Consent", "The separate consent form for the crown is completed with the dentist before treatment starts."],
      ["Changing your mind", "The Patient may withdraw at any time before treatment starts. Fees are only charged for appointments that have taken place."]
    ]
  },
  "associate": {
    title: "Associate Dentist Agreement (draft)", ref: "AD-2027-01", ...PRACTICE,
    intro: "Placeholder for the demo. This agreement will be made between Demo Dental Practice (“the Practice”) and [associate name] (“the Associate”). Terms in square brackets are still to agree.",
    sides: ["For the Practice", "Associate"],
    clauses: [
      ["Start date", "[Start date to agree], for an initial term of twelve months."],
      ["Sessions", "[Number] clinical sessions a week in Surgery 1 or Surgery 2, set out in the diary a month ahead."],
      ["Fees", "[Percentage] of fees collected for the Associate's own treatment, less laboratory costs, paid monthly."],
      ["Indemnity and registration", "The Associate holds their own professional indemnity and registration throughout, and shows evidence of both before the first session."],
      ["Practice systems", "The Associate follows the practice's administrative checklists in Pulse. Clinical decisions stay with the Associate."]
    ]
  },
  "lab": {
    title: "Laboratory Services Agreement 2027", ref: "ADL-2027-014", org: "ARDMORE DENTAL LABORATORY", addr: "Unit 6, Demo Business Park, Ireland",
    intro: "This agreement is made between Ardmore Dental Laboratory Ltd (“the Laboratory”) and Demo Dental Practice (“the Practice”) for laboratory work from 1 January 2027.",
    sides: ["For Ardmore Dental Laboratory Ltd", "For the Practice"],
    clauses: [
      ["Work", "Crowns, bridges, dentures and appliances made to each case's written prescription from the treating dentist."],
      ["Collection", "Cases are collected from the Practice on Tuesdays and Thursdays and returned within seven working days, unless agreed otherwise for a case."],
      ["Prices", "The 2026 price list holds until 31 March 2027, then moves with the Laboratory's published list on thirty days' notice."],
      ["Remakes", "A case that doesn't fit is remade at no charge if it is returned within thirty days of delivery."],
      ["Patient information", "Only the information each case needs is shared, and both parties keep it confidential."]
    ]
  },
  "consent": {
    title: "Consent and Fee Agreement Template", ref: "CF-TPL-02", ...PRACTICE,
    intro: "Template for recording a patient's decision on a treatment plan and the agreed fee. The dentist explains the treatment, the alternatives and the risks in person before this form is used.",
    sides: ["For the Practice", "Patient"],
    clauses: [
      ["Plan", "[Plan reference and title], as explained by [dentist]."],
      ["Fee", "[Total fee], paid [at each appointment / through patient finance]."],
      ["Questions", "The patient has had the chance to ask the dentist questions and is happy to go ahead."],
      ["Withdrawing", "The patient may withdraw before any stage starts. Fees are charged only for appointments that have taken place."]
    ]
  },
  "consent-028": {
    title: "Consent and Fee Agreement, TP-028", ref: "TP-028", ...PRACTICE,
    intro: "This form records that Ann Marie Reilly (“the Patient”) accepts treatment plan TP-028, as explained in person by Dr David O'Malley on 6 November 2026.",
    sides: ["For the Practice", "Patient"],
    clauses: [
      ["Plan", "Root canal and crown, lower left."],
      ["Fee", "€1,240 in total, paid as treatment goes."],
      ["Questions", "The Patient has had the chance to ask the dentist questions and is happy to go ahead."],
      ["Withdrawing", "The Patient may withdraw before any stage starts. Fees are charged only for appointments that have taken place."]
    ]
  },
  "deposit-policy": {
    title: "Deposit Policy Sign-off", ref: "POL-2026-04", ...PRACTICE,
    intro: "This sign-off records the deposit policy for new patient examinations and hygiene visits at Demo Dental Practice, effective 23 November 2026.",
    sides: ["Practice manager", "Principal dentist"],
    clauses: [
      ["Deposit", "€20 for every new patient examination and every hygiene visit, taken by payment link when the booking is made."],
      ["Applying it", "The deposit comes off the patient's bill at checkout."],
      ["Unpaid links", "Reception checks unpaid links each morning and rings the patient before releasing the slot."],
      ["Review", "Reviewed after three months against the missed appointment rate."]
    ]
  },
  "waste": {
    title: "Clinical Waste Collection Agreement", ref: "CCW-2026-221", org: "CARRAIG CLINICAL WASTE", addr: "Demo Industrial Estate, Ireland",
    intro: "This agreement is made between Carraig Clinical Waste Ltd (“the Contractor”) and Demo Dental Practice (“the Practice”) for collection of clinical and sharps waste.",
    sides: ["For Carraig Clinical Waste Ltd", "For the Practice"],
    clauses: [
      ["Collections", "Every second Wednesday before 10:00, with containers replaced at each collection."],
      ["Records", "A consignment note is left at each collection and a copy emailed to the practice manager."],
      ["Charges", "€96 a collection plus VAT, invoiced monthly."]
    ]
  },
  "variation": {
    title: "Contract Variation, Dental Nurse", ref: "HR-2026-011", ...PRACTICE,
    intro: "This letter varies the contract of employment between Demo Dental Practice (“the Practice”) and Méabh Tobin (“the Employee”). All other terms stay the same.",
    sides: ["For the Practice", "Employee"],
    clauses: [
      ["Role", "Dental nurse, Surgery 2, effective 1 December 2026."],
      ["Hours", "Four days a week, Monday to Thursday, 08:30 to 16:30."],
      ["Pay", "Pay is adjusted pro rata to the new hours, paid monthly."]
    ]
  },
  "nda": {
    title: "Mutual Non-Disclosure Agreement", ref: "NDA-2026-03", ...PRACTICE,
    intro: "This agreement is made between Demo Dental Practice and Coincidental's vendor team ahead of talks about the online booking module and API access.",
    sides: ["For the Practice", "For the vendor"],
    clauses: [
      ["Confidential information", "System documentation, pricing and anything marked confidential that either party shares during the talks. No patient records are shared."],
      ["Use", "Confidential information is used only to assess the online booking module and API access."],
      ["Duration", "These obligations last for two years from signing."]
    ]
  }
};

/* What "From Canvas" offers. `doc` points at SIGN_DOCS. */
export const SIGN_CANVAS_PICKS = [
  { name: "Consent and fee agreement template.pdf", where: "Templates", meta: "2 pages", doc: "consent" },
  { name: "Associate dentist agreement, draft.pdf", where: "Practice OS / Team", meta: "2 pages", doc: "associate" },
  { name: "Deposit policy sign-off.pdf", where: "Practice OS / Front desk", meta: "1 page", doc: "deposit-policy" },
  { name: "Coincidental vendor NDA.pdf", where: "Lab and suppliers", meta: "2 pages", doc: "nda" }
];

/* Envelopes in the Sent list, newest work first. `party` is the signature column (0 left, 1 right). */
export const SIGN_ENVELOPES = [
  { id: "env-tp031", title: "Treatment plan TP-031, Seán Murphy", doc: "plan-acceptance", status: "draft", editedAgo: 2 * H,
    message: "Seán, here is the plan Dr Kavanagh went through with you, with the €950 fee and the finance option. Sign where marked once you're happy to go ahead. Aoife, Demo Dental Practice",
    signers: [
      { name: "Dr Sinéad Kavanagh", email: "sinead@practice.example", party: 0, state: "waiting" },
      { name: "Seán Murphy", email: "sean.murphy@example.ie", party: 1, state: "waiting" }
    ] },
  { id: "env-lab", title: "Ardmore lab services agreement 2027", doc: "lab", status: "waiting", sentAgo: D + 4 * H,
    message: "David, the 2027 agreement with the same collection days. Signed on our side. Thanks, Cormac",
    signers: [
      { name: "Cormac Dineen", email: "cormac@ardmorelab.example", party: 0, state: "signed", viewedAgo: D + 3 * H, signedAgo: D + 3 * H },
      { name: "Dr David O'Malley", email: "david@practice.example", party: 1, me: true, state: "waiting" }
    ] },
  { id: "env-associate", title: "Associate dentist agreement", doc: "associate", status: "draft", editedAgo: 5 * D, signers: [] },
  { id: "env-policy", title: "Deposit policy sign-off", doc: "deposit-policy", status: "signed", sentAgo: 10 * D,
    message: "David, the deposit policy we agreed this morning. Aoife",
    signers: [
      { name: "Aoife Malone", email: "aoife@practice.example", party: 0, state: "signed", signedAgo: 10 * D - 5 },
      { name: "Dr David O'Malley", email: "david@practice.example", party: 1, me: true, state: "signed", viewedAgo: 10 * D - 40, signedAgo: 10 * D - 45 }
    ] },
  { id: "env-meabh", title: "Méabh Tobin contract variation", doc: "variation", status: "signed", sentAgo: 16 * D,
    message: "Méabh, your updated contract for the four-day week from December. David",
    signers: [
      { name: "Dr David O'Malley", email: "david@practice.example", party: 0, me: true, state: "signed", signedAgo: 16 * D - 10 },
      { name: "Méabh Tobin", email: "meabh@practice.example", party: 1, state: "signed", viewedAgo: 15 * D + 6 * H, signedAgo: 15 * D }
    ] },
  { id: "env-tp028", title: "Consent and fee agreement, TP-028", doc: "consent-028", status: "signed", sentAgo: 21 * D,
    message: "Ann Marie, the plan and fee Dr O'Malley went through with you. Sign where marked when you're ready. Aoife",
    signers: [
      { name: "Dr David O'Malley", email: "david@practice.example", party: 0, me: true, state: "signed", signedAgo: 21 * D - 10 },
      { name: "Ann Marie Reilly", email: "ann.marie.reilly@example.ie", party: 1, state: "signed", viewedAgo: 21 * D - 60, signedAgo: 21 * D - 2 * H }
    ] },
  { id: "env-waste", title: "Clinical waste collection agreement", doc: "waste", status: "signed", sentAgo: 30 * D,
    message: "Dr O'Malley, the collection agreement as discussed. Ronan",
    signers: [
      { name: "Ronan Kiely", email: "ronan@carraigwaste.example", party: 0, state: "signed", viewedAgo: 30 * D - 30, signedAgo: 30 * D - H },
      { name: "Dr David O'Malley", email: "david@practice.example", party: 1, me: true, state: "signed", signedAgo: 29 * D }
    ] }
];
