// Fixed timezone: Server Components format on the server, which runs in UTC
// on Vercel, so without this a morning brew would show the day before
const TIME_ZONE = "Asia/Manila";

const yearInManila = (date: Date): string =>
  date.toLocaleString("en-US", { timeZone: TIME_ZONE, year: "numeric" });

// "dec 23, 08:14", or "dec 23, 2025, 08:14" for a date in another year
export const formatDateTime = (value: string, now = new Date()): string => {
  const date = new Date(value);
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
