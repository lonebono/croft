import { DashboardGrid } from "@/components/layout/DashboardGrid";
import { DashboardTile } from "@/components/layout/DashboardTile";
import { RefreshOnReturn } from "@/components/layout/RefreshOnReturn";
import { CoffeeTile } from "@/components/parcels/coffee/CoffeeTile";
import { RefillIdeas } from "@/components/parcels/wardrobe/RefillIdeas";
import { WardrobeTile } from "@/components/parcels/wardrobe/WardrobeTile";
import { AppError } from "@/lib/errors";
import { getCoffeeOfTheDay } from "@/lib/parcels/coffee/queries";
import { describeToday } from "@/lib/parcels/wardrobe/outfits";
import { getClothingItems, getOutfits } from "@/lib/parcels/wardrobe/queries";

// A failed read costs only its own tile, not the whole dashboard. Anything
// that isn't an AppError is a bug (or Next's own signal) and still throws.
const load = async <T,>(read: () => Promise<T>): Promise<T | "unavailable"> => {
  try {
    return await read();
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    console.error(err);
    return "unavailable";
  }
};

const getTodaysOutfit = async () => {
  const [items, outfits] = await Promise.all([
    getClothingItems(),
    getOutfits(),
  ]);
  return describeToday(outfits, items, new Date());
};

export const HomePage = async () => {
  const [coffee, wardrobe] = await Promise.all([
    load(getCoffeeOfTheDay),
    load(getTodaysOutfit),
  ]);

  return (
    <>
      <RefreshOnReturn />
      {wardrobe !== "unavailable" && wardrobe.needsIdeas && <RefillIdeas />}
      <DashboardGrid
        finance={<DashboardTile title="Finance" />}
        calendar={<DashboardTile title="Calendar" />}
        wardrobe={<WardrobeTile today={wardrobe} />}
        coffee={<CoffeeTile coffee={coffee} />}
      />
    </>
  );
};

export default HomePage;
