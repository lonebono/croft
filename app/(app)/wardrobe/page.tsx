// app/(app)/wardrobe/page.tsx
import { TodaysOutfitPanel } from "@/components/parcels/wardrobe/TodaysOutfitPanel";
import { Wardrobe } from "@/components/parcels/wardrobe/Wardrobe";
import { AppError } from "@/lib/errors";
import { manilaDayNumber } from "@/lib/format";
import { describeToday } from "@/lib/parcels/wardrobe/outfits";
import { getClothingItems, getOutfits } from "@/lib/parcels/wardrobe/queries";

// Outfits that can't be read cost only their panel, never the clothes
const loadOutfits = async () => {
  try {
    return await getOutfits();
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    console.error(err);
    return "unavailable" as const;
  }
};

export default async function WardrobePage() {
  const [items, outfits] = await Promise.all([
    getClothingItems(),
    loadOutfits(),
  ]);
  const now = new Date();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Wardrobe
        items={items}
        today={manilaDayNumber(now)}
        aside={
          <TodaysOutfitPanel
            today={
              outfits === "unavailable"
                ? outfits
                : describeToday(outfits, items, now)
            }
          />
        }
      />
    </main>
  );
}
