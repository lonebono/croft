const DAY_MS = 24 * 60 * 60 * 1000;
// Manila is UTC+8 all year, no daylight saving
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

// Counts days, going up by one at midnight in Manila
export const manilaDayNumber = (date: Date): number =>
  Math.floor((date.getTime() + MANILA_OFFSET_MS) / DAY_MS);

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
