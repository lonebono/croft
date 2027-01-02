// The rules for outfits, without any database or network, so they are easy to
// test. Everything that decides what may be worn is here.
import { DAY_MS, manilaDayNumber } from "@/lib/format";
import type {
  ClothingItem,
  ClothingType,
  Outfit,
  OutfitOfTheDay,
  TodaysOutfit,
} from "./types";

const MAX_AGE_MS = 7 * DAY_MS;

const HEAD_TO_TOE: readonly ClothingType[] = [
  "headwear",
  "layer",
  "top",
  "accessory",
  "bottom",
  "shoes",
];

const REQUIRED: readonly ClothingType[] = ["top", "bottom", "shoes"];
// Two tops or accessories can be worn together, two of these can't
const ONE_AT_MOST: readonly ClothingType[] = [
  "bottom",
  "shoes",
  "layer",
  "headwear",
];
// What fits on the dashboard tile without scrolling
export const MAX_PIECES = 7;

const countType = (pieces: ClothingItem[], type: ClothingType): number =>
  pieces.filter((piece) => piece.type === type).length;

export const isHome = (item: ClothingItem): boolean => item.awaySince === null;

// Whether these clothes contain everything an outfit needs
export const hasRequiredTypes = (items: ClothingItem[]): boolean =>
  REQUIRED.every((type) => countType(items, type) > 0);

export const isWearable = (pieces: ClothingItem[]): boolean =>
  pieces.every(isHome) &&
  hasRequiredTypes(pieces) &&
  ONE_AT_MOST.every((type) => countType(pieces, type) <= 1) &&
  pieces.length <= MAX_PIECES;

// null when a piece was deleted, is in the laundry, or changed type since
const toWearable = (
  outfit: Outfit,
  itemsById: ReadonlyMap<string, ClothingItem>,
): OutfitOfTheDay | null => {
  const pieces = outfit.itemIds.flatMap((id) => itemsById.get(id) ?? []);
  if (pieces.length !== outfit.itemIds.length || !isWearable(pieces))
    return null;

  return {
    vibe: outfit.vibe,
    scene: outfit.scene,
    pieces: HEAD_TO_TOE.flatMap((type) =>
      pieces.filter((piece) => piece.type === type),
    ),
  };
};

// Starts at the day's own outfit and takes the first one that can be worn.
// Counting only the wearable ones would be shorter, but then sending any piece
// to the laundry could change today's outfit, even one it doesn't use.
export const findOutfitOfTheDay = (
  outfits: Outfit[],
  items: ClothingItem[],
  now: Date,
): OutfitOfTheDay | null => {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const start = manilaDayNumber(now);

  for (let i = 0; i < outfits.length; i++) {
    const outfit = outfits[(start + i) % outfits.length];
    const wearable = toWearable(outfit, itemsById);
    if (wearable) return wearable;
  }
  return null;
};

export const describeToday = (
  outfits: Outfit[],
  items: ClothingItem[],
  now: Date,
): TodaysOutfit => {
  const outfit = findOutfitOfTheDay(outfits, items, now);
  const newest = Math.max(
    ...outfits.map((saved) => new Date(saved.createdAt).getTime()),
  );
  // also true without any outfits: Math.max() is -Infinity
  const isOld = now.getTime() - newest > MAX_AGE_MS;

  return {
    outfit,
    hasIdeas: outfits.length > 0,
    needsIdeas:
      (outfit === null || isOld) && hasRequiredTypes(items.filter(isHome)),
  };
};
