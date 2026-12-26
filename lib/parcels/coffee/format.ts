// Fixed timezone: Server Components format on the server, which runs in UTC
// on Vercel, so without this a morning brew would show the day before
const TIME_ZONE = "Asia/Manila";

const yearInManila = (date: Date): string =>
  date.toLocaleString("en-US", { timeZone: TIME_ZONE, year: "numeric" });

// "dec 23, 08:14", or "dec 23, 2025, 08:14" for a brew from another year
export const formatBrewedAt = (brewedAt: string, now = new Date()): string => {
  const date = new Date(brewedAt);
  const isThisYear = yearInManila(date) === yearInManila(now);

  return date
    .toLocaleString("en-US", {
      timeZone: TIME_ZONE,
      month: "short",
      day: "numeric",
      year: isThisYear ? undefined : "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
    .toLowerCase();
};

const DAY_MS = 24 * 60 * 60 * 1000;
// Manila is UTC+8 all year, no daylight saving
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

// Counts days, going up by one at midnight in Manila
export const manilaDayNumber = (date: Date): number =>
  Math.floor((date.getTime() + MANILA_OFFSET_MS) / DAY_MS);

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
