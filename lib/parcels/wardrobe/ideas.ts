// Server-only: called by the /wardrobe/ideas route
import { AppError } from "@/lib/errors";
import type { SaveResult } from "@/lib/last-change/types";
import { describeToday } from "./outfits";
import { getClothingItems, getOutfits, replaceOutfits } from "./queries";
import { askForOutfits } from "./stylist";

// Doesn't end in finishSave(): ideas aren't my data, so the header date stays.
// An automatic refill checks again whether it is needed, because the page that
// asked for it may be hours old.
export const refillIdeas = async (
  isAutomatic: boolean,
): Promise<SaveResult> => {
  try {
    const items = await getClothingItems();
    if (isAutomatic) {
      const today = describeToday(await getOutfits(), items, new Date());
      if (!today.needsIdeas) return { ok: true, error: null };
    }
    await replaceOutfits(await askForOutfits(items));
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    console.error(err);
    return { ok: false, error: err.message };
  }
  return { ok: true, error: null };
};
