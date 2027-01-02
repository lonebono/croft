import { DashboardGrid } from "@/components/layout/DashboardGrid";
import { DashboardTile } from "@/components/layout/DashboardTile";
import { RefreshOnReturn } from "@/components/layout/RefreshOnReturn";
import { CoffeeTile } from "@/components/parcels/coffee/CoffeeTile";
import { AppError } from "@/lib/errors";
import { getCoffeeOfTheDay } from "@/lib/parcels/coffee/queries";

// A failed read costs only its own tile, not the whole dashboard. Anything
// that isn't an AppError is a bug (or Next's own signal) and still throws.
const loadCoffee = async () => {
  try {
    return await getCoffeeOfTheDay();
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    console.error(err);
    return "unavailable" as const;
  }
};

export const HomePage = async () => {
  const coffee = await loadCoffee();

  return (
    <>
      <RefreshOnReturn />
      <DashboardGrid
        finance={<DashboardTile title="Finance" />}
        calendar={<DashboardTile title="Calendar" />}
        wardrobe={<DashboardTile title="Wardrobe" href="/wardrobe" />}
        coffee={<CoffeeTile coffee={coffee} />}
      />
    </>
  );
};

export default HomePage;
