import { manilaDayNumber } from "@/lib/format";
import type { TodaysOutfit } from "./types";

// For a piece saved without a name, like "cream polo"
export const defaultName = (colour: string, kind: string): string =>
  `${colour} ${kind}`;

// `today` is a manilaDayNumber from the server: the browser's clock could
// disagree and the text would change while the page loads
export const describeLaundry = (awaySince: string, today: number): string => {
  const days = today - manilaDayNumber(new Date(awaySince));
  if (days <= 0) return "in laundry, today";
  return `in laundry, ${days} ${days === 1 ? "day" : "days"}`;
};

// Why there is no outfit today
export const describeEmpty = ({ hasIdeas }: TodaysOutfit): string =>
  hasIdeas ? "nothing clean fits" : "no ideas yet";
