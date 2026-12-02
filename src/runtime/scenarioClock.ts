/* The demo's clock. The dental scenario opens on Monday 30 November 2026 at 09:40 (Europe/Dublin)
   and runs on in real time from there, so the brief, the calendar, the top bar and the practice
   pages all agree on the day whatever the real date is. Change SCENARIO to move the whole demo. */

const SCENARIO = new Date(2026, 10, 30, 9, 40).getTime();
const SHIFT = SCENARIO - Date.now();

/** Milliseconds since the epoch, on the scenario's clock. */
export const scenarioNow = () => Date.now() + SHIFT;
/** The scenario's current moment as a Date. */
export const scenarioDate = () => new Date(scenarioNow());
