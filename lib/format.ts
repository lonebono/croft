// Fixed timezone: Server Components format on the server, which runs in UTC
// on Vercel, so without this a morning brew would show the day before
const TIME_ZONE = "Asia/Manila";

export const DAY_MS = 24 * 60 * 60 * 1000;
// Manila is UTC+8 all year, no daylight saving
export const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

// Counts days, going up by one at midnight in Manila
export const manilaDayNumber = (date: Date): number =>
  Math.floor((date.getTime() + MANILA_OFFSET_MS) / DAY_MS);

const yearInManila = (date: Date): string =>
  date.toLocaleString("en-US", { timeZone: TIME_ZONE, year: "numeric" });

const format = (
  value: string,
  now: Date,
  time: Intl.DateTimeFormatOptions,
): string => {
  const date = new Date(value);
  const isThisYear = yearInManila(date) === yearInManila(now);

  return date
    .toLocaleString("en-US", {
      timeZone: TIME_ZONE,
      month: "short",
      day: "numeric",
      year: isThisYear ? undefined : "numeric",
      ...time,
    })
    .toLowerCase();
};

// "dec 23, 08:14", or "dec 23, 2025, 08:14" for a date in another year
export const formatDateTime = (value: string, now = new Date()): string =>
  format(value, now, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

// "dec 23", or "dec 23, 2025" for a date in another year
export const formatDay = (value: string, now = new Date()): string =>
  format(value, now, {});
