/* Seed data for Work › Calendar. Re-skin per client like data.js.
   Dental practice demo: the week of Monday 30 November 2026. Synthetic people and events.
   Days are relative, so the demo always opens on a full week:
   - series: repeat on ISO weekdays (1 = Monday ... 7 = Sunday)
   - events: day = days from this week's Monday (negative = earlier weeks)
   - tasks: due = days from today */

/* "me" is the owner. The other keys are the practice team (and the accountant), also used by the brief. */
export const CAL_PEOPLE = {
  me:     {name:"Dr David O'Malley", initials:"DO", tint:"var(--accent)"},
  sinead: {name:"Sinéad Kavanagh", initials:"SK", tint:"#9fd6f0"},
  orla:   {name:"Orla Brennan", initials:"OB", tint:"#a8e0c0"},
  ciara:  {name:"Ciara Doyle", initials:"CD", tint:"#e2a08c"},
  meabh:  {name:"Méabh Tobin", initials:"MT", tint:"#c8b4f0"},
  aoife:  {name:"Aoife Malone", initials:"AM", tint:"#f0c48a"},
  emma:   {name:"Emma Fitzgerald", initials:"EF", tint:"#e6c78a"},
  brian:  {name:"Brian Hegarty", initials:"BH", tint:"#9fb4ff"}
};

/* kind: meeting | call | routine (an agent runs it) | focus (time blocked for work) */
export const CAL_SERIES = [
  {id:"s-recall", title:"Draft recall reminders", kind:"routine", days:[1,2,3,4,5], start:"07:00", end:"07:15",
   agent:"Recall & Retention", note:"Drafts reminders for patients whose recall has fallen due, from the interval the clinician set, and holds anyone it shouldn't message. Nothing is sent without a person."},
  {id:"s-deposits", title:"Check deposit links", kind:"routine", days:[1,2,3,4,5], start:"08:00", end:"08:15",
   agent:"Front Desk & Booking", note:"Checks every €20 deposit link for the coming week and lists the unpaid ones for reception."},
  {id:"s-review", title:"Weekly practice review", kind:"routine", days:[1], start:"08:30", end:"08:45",
   agent:"Practice Performance", note:"Chair time, missed appointments, enquiries and SOP adherence for last week, with one suggested fix for anything off target."},
  {id:"s-huddle", title:"Morning huddle", kind:"meeting", days:[1,2,3,4,5], start:"08:45", end:"09:00",
   who:["me","sinead","orla","ciara","meabh","aoife","emma"], place:"Staff room"},
  {id:"s-clinic", title:"Clinical session, Surgery 2", kind:"focus", days:[1,2,3,4,5], start:"14:00", end:"16:00",
   who:["me","meabh"], place:"Surgery 2"},
  {id:"s-lab", title:"Lab collection", kind:"meeting", days:[2,4], start:"11:00", end:"11:15",
   who:["emma"], place:"Reception"},
  {id:"s-close", title:"Daily close", kind:"routine", days:[1,2,3,4,5], start:"18:30", end:"18:45",
   agent:"Finance & Close", note:"Matches the day's card terminal, payment links, cash and patient finance against the ledger, and explains any gap before morning."}
];

export const CAL_EVENTS = [
  {day:-5, title:"Discovery: systems and data", kind:"meeting", start:"14:00", end:"15:30", who:["me","aoife"], place:"Practice office"},
  {day:-4, title:"EXC-014 review with Aoife", kind:"call", start:"11:15", end:"11:45", who:["me","aoife"], meet:true},
  {day:-3, title:"Deposit policy sign-off", kind:"meeting", start:"12:00", end:"12:30", who:["me","aoife","emma"], place:"Practice office"},
  {day:0, title:"SOP-003 v1.3 with Aoife", kind:"meeting", start:"11:30", end:"12:00", who:["me","aoife"], place:"Practice office"},
  {day:0, title:"Seán Murphy, plan consult (TP-031)", kind:"meeting", start:"12:15", end:"13:00", who:["sinead","ciara"], place:"Surgery 1"},
  {day:1, title:"Missed appointments: 48-hour calls", kind:"meeting", start:"10:00", end:"10:30", who:["me","aoife","emma"], place:"Practice office"},
  {day:2, title:"Accountant check-in, Hegarty & Co", kind:"call", start:"10:00", end:"10:45", who:["me","aoife","brian"], meet:true},
  {day:3, title:"SOP-003 v1.3 team training", kind:"meeting", start:"13:00", end:"13:45", who:["me","sinead","orla","ciara","meabh","aoife","emma"], place:"Staff room"},
  {day:4, title:"Coincidental: online booking and API access", kind:"call", start:"11:00", end:"11:45", who:["me","aoife"], meet:true},
  {day:4, title:"November export to Brian", kind:"focus", start:"16:00", end:"16:30", who:["aoife"], place:"Practice office"},
  {day:7, title:"Monthly practice meeting", kind:"meeting", start:"13:00", end:"13:45", who:["me","sinead","orla","aoife"], place:"Staff room"},
  {day:8, title:"Associate dentist interview", kind:"meeting", start:"10:00", end:"11:00", who:["me","sinead"], place:"Practice office"},
  {day:11, title:"Christmas opening hours sign-off", kind:"call", start:"11:00", end:"11:30", who:["me","aoife"], meet:true}
];

/* All-day checklists on the given weekdays. The first one is already ticked on past days. */
export const CAL_CHECKLISTS = [
  {title:"Surgery opening checks", days:[1,2,3,4,5]},
  {title:"Deposit links checked", days:[1,2,3,4,5]},
  {title:"Cash book updated", days:[1,3,5]}
];

/* Up next. leverage: 1 to 5, how much finishing it moves the business. mins: how long it takes. */
export const CAL_TASKS = [
  {title:"Post receipt CASH-050 to Friday's ledger", due:0, leverage:5, priority:"High", mins:5},
  {title:"Approve SOP-003 v1.3, new patient exams", due:0, leverage:5, priority:"High", mins:15},
  {title:"Offer the 14:15 to Róisín Gallagher", due:0, leverage:4, priority:"High", mins:5},
  {title:"Approve 8 recall reminders", due:0, leverage:4, priority:"High", mins:10},
  {title:"Chase 3 unpaid deposit links (TSK-209)", due:0, leverage:4, priority:"High", mins:20},
  {title:"Decide on 48-hour confirmation calls", due:1, leverage:4, priority:"Medium", mins:20},
  {title:"Review EXC-015, out-of-date medical history forms", due:1, leverage:3, priority:"Medium", mins:20},
  {title:"Reply to Laoise Kenny about whitening", due:0, leverage:2, priority:"Low", mins:5},
  {title:"Prepare questions for the Coincidental call (TSK-210)", due:2, leverage:4, priority:"Medium", mins:30},
  {title:"Send TP-031 acceptance to Seán Murphy", due:1, leverage:3, priority:"Medium", mins:10},
  {title:"Sign the lab services agreement", due:2, leverage:3, priority:"Medium", mins:10},
  {title:"Check the November export with Aoife", due:2, leverage:3, priority:"Medium", mins:30},
  {title:"Finish the associate contract terms", due:6, leverage:2, priority:"Low", mins:45}
];
