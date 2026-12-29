const DAY_MS = 24 * 60 * 60 * 1000;
// Manila is UTC+8 all year, no daylight saving
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

// Counts days, going up by one at midnight in Manila
export const manilaDayNumber = (date: Date): number =>
  Math.floor((date.getTime() + MANILA_OFFSET_MS) / DAY_MS);

// Days are "2026-12-27" strings, which also sort and compare as text

export const manilaDay = (date: Date): string =>
  new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);

export const shiftDay = (day: string, days: number): string =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

// The same Manila clock time on another day. A cup keeps the time it was
// logged at, which decides its place among that day's logs.
export const moveToDay = (time: Date, day: string): Date => {
  const daysApart = Math.round(
    (Date.parse(day) - Date.parse(manilaDay(time))) / DAY_MS,
  );
  return new Date(time.getTime() + daysApart * DAY_MS);
};

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

// "sun, dec 27", with the year if it isn't today's. Not toLocaleString: this
// also runs in the browser, which could format it differently from the server.
export const describeDay = (day: string, today: string): string => {
  const date = new Date(day);
  const text = `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
  const year = day.slice(0, 4);
  return year === today.slice(0, 4) ? text : `${text}, ${year}`;
};

// Pesos. The format is not final (SPEC: Deferred decisions), so every price
// goes through here. Our font has no peso sign.
export const formatPrice = (price: number): string =>
  `P${Number.isInteger(price) ? price : price.toFixed(2)}`;

// Up to `max` tags for a history row, plus how many were left out. The log id
// (a random uuid) decides where the pick starts, so it varies between brews
// but never changes for the same brew, unlike Math.random on every render.
export const pickTags = (
  logId: string,
  names: string[],
  max: number,
): { shown: string[]; hiddenCount: number } => {
  const sorted = [...names].sort();
  if (sorted.length <= max) return { shown: sorted, hiddenCount: 0 };

  const start = parseInt(logId.slice(0, 8), 16) % sorted.length;
  const shown = Array.from(
    { length: max },
    (_, i) => sorted[(start + i) % sorted.length],
  );
  return { shown: shown.sort(), hiddenCount: sorted.length - max };
};
