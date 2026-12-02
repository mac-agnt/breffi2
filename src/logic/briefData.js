/* Seed data for Home › Brief, the owner's morning brief. Re-skin per client like data.js.
   The shape is fixed (CLAUDE.md, "Brief"): change the words, never the sections.

   Dental practice demo: Dr David O'Malley's brief for Monday 30 November 2026, 09:40.
   Every record named here is synthetic and matches the practice seed in logic/dental/seed.ts.

   Text tokens keep the demo reading as this morning, whatever day it is opened:
     {today}   this weekday, e.g. "Tuesday"
     {in:N}    the weekday N days from today, e.g. {in:2} on a Tuesday is "Thursday"
     {owner}   the owner's first name (the Home greeting name)
   Sources are keys of BRIEF_SOURCES. Every line names one. */

/* Every tool the brief read this morning and when it last synced. A source may carry `failed`,
   the reason it did not come through; the demo has none, so the rail reads "Every tool came through".
   Coincidental is the practice's system of record: its import here is simulated and read-only. */
export const BRIEF_SOURCES = {
  coin:       {name:"Coincidental (simulated import)", abbr:"CO", tint:"#6ad0f0", synced:"07:00"},
  phone:      {name:"Phone and voicemail", abbr:"PH", tint:"#e6c78a", synced:"09:31"},
  email:      {name:"Practice email", abbr:"EM", tint:"#f07a9d", synced:"09:30"},
  whatsapp:   {name:"WhatsApp", abbr:"WA", tint:"#5fe0a8", synced:"09:30"},
  paper:      {name:"Paper forms and receipts", abbr:"PA", tint:"#c8b4f0", synced:"07:00"},
  card:       {name:"Card terminal", abbr:"CT", tint:"#9fb4ff", synced:"09:39"},
  links:      {name:"Payment links", abbr:"LK", tint:"#f0994b", synced:"09:39"},
  sheets:     {name:"Google Sheets cash book", abbr:"GS", tint:"#a8e0c0", synced:"07:00"},
  accountant: {name:"Accountant export", abbr:"AX", tint:"#f0c48a", synced:"07:00"},
  pulse:      {name:"Pulse", abbr:"PU", tint:"var(--accent)", synced:"09:40"}
};

export const BRIEF = {
  compiledAt: "09:38",
  readMins: 5,
  /* calm | watch | act: the chip beside the date */
  status: "watch",
  headline: "Three things need you: Friday's €50 cash gap, the 14:15 that just came free and the new SOP-003 checklist.",

  /* Needs you: at most three, the decisions only the owner can make.
     kind: decision | deadline | overdue | risk.
     Actions: done = mark handled with that label, ask = put the question to Helios on Home,
     open = an Approvals id whose work viewer opens.
     sync ties an item to the rest of Pulse: inbox = an ITEMS key, approval = an Approvals id.
     Acting here runs the same practice action as Finance, Diary and Clinical ops.
     joined: one fact per tool about the same record. Make one item do this: it is the line that sells. */
  needs: [
    {id:"close", kind:"decision", title:"Post receipt CASH-050 so Friday balances",
     joined:[["paper","Cash receipt CASH-050: €50 from Sarah Quinn at 16:20, scanned at 18:02"],
             ["card","Card terminal €700, links €550 and patient finance €450 all match"],
             ["coin","Invoice INV-4791 still shows €50 owing for the same visit"],
             ["sheets","The cash book is €50 short for Friday 27 November"]],
     primary:{label:"Post CASH-050", done:"Posted, Friday balances"}, secondary:{label:"Ask", ask:"Why is Friday's close €50 out?"},
     sync:{inbox:"close", approval:"a-close"}},
    {id:"slot", kind:"deadline", title:"Offer today's 14:15 to Róisín Gallagher",
     why:"Kevin Lynch cancelled at 09:31, freeing 45 minutes with you in Surgery 2. Róisín rang at 09:12 for the earliest new patient exam after 2pm. It passes every booking rule, and a €20 deposit holds it.",
     sources:["phone","coin","pulse"],
     primary:{label:"Review the offer", done:"Offer opened in the diary"}, secondary:{label:"Ask", ask:"Who else could take today's 14:15?"},
     sync:{inbox:"slot"}},
    {id:"sop", kind:"decision", title:"Approve SOP-003 v1.3, new patient exams",
     why:"Recall review was skipped on 4 of 23 new patient visits, so 4 people left with no recall date (EXC-014). Aoife's draft makes it required before handoff and adds a checkout step to confirm the date. Waiting on you since Friday.",
     sources:["pulse"],
     primary:{label:"Approve v1.3", done:"v1.3 published"}, secondary:{label:"What changes", ask:"What changes in SOP-003 v1.3?"},
     sync:{inbox:"sop", approval:"a-sop"}}
  ],

  /* Everything else that happened, one area each, always in this order:
     inbox | messages | money | customers | operations. Reword titles and summaries; keep the ids.
     summary: the gist in one or two sentences. numbers: optional, what moved off its normal
     (tone up = good, down = bad; spark = recent shape, oldest first, 0 to 1).
     items: what happened, explained. Each has who (a person, company or system), at (when),
     tag [label, tone], title, text (what happened), note (why it matters, or what Pulse did),
     source, and at most one action. person = a key in calendarData.js CAL_PEOPLE for the avatar,
     otherwise initials + tint, otherwise the source's own badge.
     tone: ok | warn | bad | accent | neutral */
  areas: [
    {id:"inbox", title:"Inbox", tab:"Inbox", sources:["email"],
     summary:"14 emails since Friday evening. Four are worth your time and one needs a reply today. Pulse filed the rest.",
     footer:"10 others filed: 5 supplier and lab notices, 3 newsletters and 2 internal threads.",
     items:[
       {id:"e-laoise", who:"Laoise Kenny", org:"Website form", initials:"LK", tint:"#c8b4f0", at:"Sun 20:14", tag:["Needs reply","warn"],
        title:"Whitening: what it costs and how many visits",
        text:"Asked on the website form on Sunday night about whitening, the price and how many visits it takes.",
        note:"An administrative question, so Front Desk & Booking drafted a reply that offers a consultation first. It quotes no price before a dentist has seen her.",
        action:{label:"Ask", ask:"What did we draft for Laoise Kenny?"}, source:"email"},
       {id:"e-brian", who:"Brian Hegarty", org:"Hegarty & Co", person:"brian", at:"Fri 18:41", tag:["FYI","neutral"],
        title:"November export, once Friday balances",
        text:"Asks for the November ledger export this week and wants Friday's €50 explained before it goes.",
        note:"That is the CASH-050 decision at the top. The check-in with Brian is in the calendar this week.", source:"email"},
       {id:"e-coin", who:"Coincidental", org:"Vendor support", initials:"CI", tint:"#6ad0f0", at:"Fri 15:02", tag:["FYI","neutral"],
        title:"Call booked about online booking and API access",
        text:"Support confirmed Friday's call to go through the online booking module and what API access is possible.",
        note:"Aoife owns it (TSK-210). Until then the import in Pulse stays simulated and read-only.", source:"email"},
       {id:"e-lab", who:"Ardmore Dental Laboratory", org:"Lab", initials:"AL", tint:"#e6c78a", at:"07:48", tag:["FYI","neutral"],
        title:"Two cases ready for the next collection",
        text:"Both cases are finished and go out on the usual collection run.", source:"email"}
     ]},

    {id:"messages", title:"Messages and calls", tab:"Messages", sources:["phone","whatsapp"],
     summary:"A voicemail over the weekend, a new patient call this morning and a WhatsApp from the waitlist. The voicemail mentions pain, so a dentist has it.",
     items:[
       {id:"c-dermot", who:"Dermot Lyons", org:"Voicemail", initials:"DL", tint:"#e2a08c", at:"Fri 17:52", tag:["With a dentist","accent"],
        title:"Voicemail about pain and swelling",
        text:"Rang after closing on Friday about pain and swelling, lower left, since Thursday.",
        note:"Pulse doesn't assess symptoms or book emergencies. Front Desk & Booking passed it to reception and Dr Kavanagh to ring him back first.", source:"phone"},
       {id:"c-roisin", who:"Róisín Gallagher", org:"New patient", initials:"RG", tint:"#a8e0c0", at:"09:12", tag:["Waitlist","accent"],
        title:"Wants the earliest new patient check-up",
        text:"Found the practice on Google and rang for the earliest check-up with any dentist. She is free after 2pm today and prefers a text.",
        note:"Emma logged her as WL-07. She fits the 14:15 at the top of this brief.", source:"phone"},
       {id:"c-brid", who:"Bríd Maguire", org:"WhatsApp", initials:"BM", tint:"#9fd6f0", at:"Sat 10:05", tag:["FYI","neutral"],
        title:"Still hoping for an earlier hygiene visit",
        text:"Asked whether a morning hygiene slot has opened up.",
        note:"She is already on the waitlist as WL-04. Nothing has opened in Orla's mornings yet.", source:"whatsapp"}
     ]},

    {id:"money", title:"Money", tab:"Money", sources:["card","links","sheets","accountant"],
     summary:"Friday took €1,850 and the ledger shows €1,800. The €50 is one cash receipt that was never entered. Two card payments have come in this morning.",
     numbers:[
       {label:"Friday's takings", value:"€1,850", delta:"€50 not in the ledger", tone:"down", note:"all of it cash", source:"sheets",
        spark:[.52,.6,.48,.66,.58,.7,.62,.74,.8]},
       {label:"Paid this morning", value:"€125", delta:"2 payments", tone:"up", note:"both matched to invoices", source:"card",
        spark:[.2,.34,.3,.42,.38,.5,.46,.58,.66]}
     ],
     items:[
       {id:"m-close", who:"Friday's close", at:"Fri 18:00", tag:["€50 out","warn"],
        title:"€1,850 taken, €1,800 in the ledger",
        text:"Card €700, payment links €550 and patient finance €450 all match. Cash counted €150 against €100 in the ledger.",
        note:"Finance & Close traced the gap to receipt CASH-050. That is the decision at the top.", source:"sheets"},
       {id:"m-fiona", who:"Fiona Brady", at:"09:34", tag:["Paid","ok"],
        title:"Paid €60 against INV-4801",
        text:"Routine exam with Dr Kavanagh. Paid by card at checkout and cleared.", source:"card"},
       {id:"m-niamh", who:"Niamh Costello", at:"09:39", tag:["Paid","ok"],
        title:"Paid €65 against INV-4802",
        text:"Scale and polish with Orla. Her €20 deposit came off the bill, so €65 by card cleared it.", source:"card"},
       {id:"m-export", who:"Accountant export", at:"07:00", tag:["Waiting","neutral"],
        title:"November export ready once Friday balances",
        text:"Built from posted lines only, for Hegarty & Co. It goes when Aoife sends it.",
        note:"Post CASH-050 first so the export and the cash book agree.", source:"accountant"}
     ]},

    {id:"customers", title:"Patients and growth", tab:"Patients", sources:["coin","pulse"],
     summary:"18 recalls are due: 8 are drafted for one approval, 6 are held with a reason and 4 more fall due this week. Missed appointments are running above target.",
     numbers:[
       {label:"Missed appointments", value:"7.2%", delta:"target 5%", tone:"down", note:"21 of 292 in 90 days", source:"coin",
        spark:[.4,.44,.5,.46,.55,.58,.62,.66,.72]},
       {label:"Recalls ready", value:"8", delta:"6 held", tone:"up", note:"from each clinician's interval", source:"pulse",
        spark:[.3,.36,.4,.38,.5,.54,.6,.66,.76]}
     ],
     items:[
       {id:"p-recall", who:"Recall & Retention", at:"07:05", tag:["Approve","warn"],
        title:"8 recall reminders drafted",
        text:"Each uses the care preference on file and the interval the clinician set at the last exam. Marketing preferences are never used for recalls.",
        note:"6 are held: a letter, no preference, an under-16 with no guardian contact, a possible duplicate, an interval to confirm and one phone only.",
        action:{label:"Approve 8", done:"8 recalls approved"}, sync:{inbox:"recall", approval:"a-recall"}, source:"pulse"},
       {id:"p-missed", who:"Missed appointments", at:"07:00", tag:["Above target","warn"],
        title:"21 of the last 292 were no-shows",
        text:"17 of the 21 had no deposit and no reply to the reminder.",
        note:"Practice Performance suggests a call 48 hours ahead for unconfirmed bookings. Emma is chasing 3 unpaid deposit links for next week (TSK-209).",
        action:{label:"Ask", ask:"Why are missed appointments above target?"}, source:"coin"},
       {id:"p-sean", who:"Seán Murphy", at:"12:15", tag:["Plan","accent"],
        title:"Crown plan TP-031, €950",
        text:"In with Dr Kavanagh at 12:15 to go through the plan and the finance option. His consent form is due today.",
        note:"The acceptance form is ready in Signatures for after the appointment.", source:"coin"},
       {id:"p-review", who:"Niamh Costello", at:"09:42", tag:["Drafted","neutral"],
        title:"Google review request drafted",
        text:"She has marketing consent on file, so a short thank-you with the review link is ready for a person to send.",
        note:"Another request is held: no marketing preference recorded for that patient.", source:"pulse"},
       {id:"p-import", who:"Coincidental", at:"07:00", tag:["Simulated","neutral"],
        title:"Overnight import: 1,148 patients, 312 appointments",
        text:"Read-only and simulated in this demo. One possible duplicate turned up: two records for Liam Doherty.",
        note:"Pulse won't merge them. Reception checks with him first.", source:"coin"}
     ]},

    {id:"operations", title:"Diary and clinical ops", tab:"Diary", sources:["pulse","coin"],
     summary:"Chairs are 79.2% booked today, with one 45-minute gap at 14:15. One new SOP version waits on you and one exception is open.",
     numbers:[
       {label:"Chair time today", value:"79.2%", delta:"570 of 720 min", tone:"down", note:"before the 14:15 is refilled", source:"pulse",
        spark:[.62,.7,.8,.68,.58,.74,.86,.72,.66]},
       {label:"Open SOP exceptions", value:"2", delta:"1 has a task", tone:"down", note:"EXC-014 and EXC-015", source:"pulse",
        spark:[.2,.2,.3,.3,.4,.3,.4,.5,.5]}
     ],
     items:[
       {id:"o-diary", who:"Today's diary", at:"09:40", tag:["Two surgeries","neutral"],
        title:"Dr Kavanagh in Surgery 1, Orla then you in Surgery 2",
        text:"Dr Kavanagh works 9 to 1 and 2 to 4. Orla's hygiene list runs the morning, and your exams and treatment start at 2.",
        note:"Ann Marie Reilly's root canal is with you at 3 (TP-028).", source:"coin"},
       {id:"o-exc", who:"EXC-015", at:"Fri 12:05", tag:["Open","warn"],
        title:"Medical history forms out of date on two hygiene visits",
        text:"Two hygiene visits started with a form over 12 months old, so the SOP-002 step was missed.",
        note:"Aoife opened it on Friday. Reception can check forms at arrival from today.",
        action:{label:"Ask", ask:"What happened with EXC-015?"}, source:"pulse"},
       {id:"o-training", who:"SOP-003 training", at:"Thu 13:00", tag:["Booked","ok"],
        title:"Team training on v1.3, Thursday at 1",
        text:"Booked into Thursday's lunch for the whole team, so everyone knows the two new recall steps.", source:"pulse"},
       {id:"o-vendor", who:"Coincidental call", at:"Fri 11:00", tag:["Booked","ok"],
        title:"Online booking and API access, Friday at 11",
        text:"Aoife and you with the vendor. The questions are on TSK-210.", source:"email"}
     ]}
  ],

  /* who = a person key in calendarData.js (CAL_PEOPLE). state: in | free | out | stretched */
  team: {
    summary: "All 7 in today. Dr Kavanagh and Orla are fully booked this morning.",
    people: [
      {who:"emma", state:"stretched", note:"On reception alone until 10. Chasing 3 deposit links."},
      {who:"sinead", state:"in", note:"Ringing Dermot Lyons back between patients."},
      {who:"aoife", state:"in", note:"SOP-003 v1.3 is her draft. Free after 11."},
      {who:"orla", state:"in", note:"Hygiene list full until 1."}
    ]
  },

  /* Agents overnight: id = an agent in AGENT_DEFS (data.js), mins = work it saved */
  agents: [
    {id:"recall", did:"Drafted 8 recall reminders and held 6, each with its reason.", mins:45},
    {id:"finance", did:"Matched Friday's card, link and finance batches and traced the €50 to receipt CASH-050.", mins:35},
    {id:"booking", did:"Handed Friday's voicemail to Dr Kavanagh, drafted Laoise Kenny's reply and checked 3 unpaid deposit links.", mins:30},
    {id:"coo", did:"Wrote the weekly review: chairs at 79.2% today and missed appointments at 7.2% against 5%.", mins:25}
  ],

  clear: ["card batches", "payment links", "patient finance", "the overnight import", "every connection"],

  /* The voice note. Written for the ear: numbers the way people say them.
     target = a needs id, an area id, or headline | coming | agents | clear.
     {coming} is spoken from the calendar. Lines for needs already handled are skipped. */
  voice: {
    lang: ["en-IE", "en-GB", "en-AU", "en-US"],
    rate: 1,
    script: [
      {target:"headline", text:"Good morning {owner}. Here's your brief for {today}. Three things need you: Friday's fifty euro cash gap, the two fifteen that just came free, and the new checklist for new patient exams."},
      {target:"close", text:"First, Friday's close. The practice took one thousand, eight hundred and fifty, and the ledger shows eighteen hundred. Card, links and patient finance all match, so the gap is cash. Sarah Quinn paid fifty euro at twenty past four, the paper receipt was scanned, but it was never entered. Post it once and Friday balances."},
      {target:"slot", text:"Second, Kevin Lynch cancelled his two fifteen with you this morning. Róisín Gallagher rang at twelve minutes past nine looking for the earliest new patient check-up after two. She fits every rule, and a twenty euro deposit holds it. The offer is drafted and waiting."},
      {target:"sop", text:"Third, the new patient checklist. The recall review was skipped on four of the last twenty-three new patients. Aoife's version one point three makes it required and adds a checkout step to confirm the date. It's been waiting on you since Friday."},
      {target:"inbox", text:"Your inbox. Fourteen emails since Friday evening, and four matter. Laoise Kenny asked about whitening, and a reply offering a consultation is drafted. Brian Hegarty wants the November export once Friday balances. And the Coincidental call about online booking is confirmed for Friday."},
      {target:"messages", text:"On messages. Dermot Lyons left a voicemail on Friday about pain and swelling. That went straight to Dr Kavanagh to ring him back. Róisín Gallagher rang this morning, and Bríd Maguire is still hoping for an earlier hygiene slot."},
      {target:"money", text:"On money. Friday took eighteen fifty against eighteen hundred in the ledger, and the fifty is that one receipt. Two card payments came in this morning, sixty euro and sixty-five."},
      {target:"customers", text:"On patients. Eighteen recalls are due. Eight are drafted and ready for one approval, and six are held, each with a reason. Missed appointments are at seven point two percent against a target of five, and most of those had no deposit."},
      {target:"operations", text:"On the diary. The chairs are seventy-nine percent booked today, with one gap at two fifteen. One exception is open: two hygiene visits started with an old medical history form. And the team training on the new checklist is Thursday at one."},
      {target:"coming", text:"{coming}"},
      {target:"agents", text:"Overnight, the agents put in over two hours of work. Eight recalls drafted, Friday's gap traced to one receipt, the voicemail handed to a dentist, and the weekly review written."},
      {target:"clear", text:"Everything else checked out: card batches, payment links, patient finance and the overnight import. That's you sorted, {owner}."}
    ]
  }
};
