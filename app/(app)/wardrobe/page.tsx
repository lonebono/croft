// app/(app)/wardrobe/page.tsx
import { Wardrobe } from "@/components/parcels/wardrobe/Wardrobe";
import { manilaDayNumber } from "@/lib/format";
import { getClothingItems } from "@/lib/parcels/wardrobe/queries";

export default async function WardrobePage() {
  const items = await getClothingItems();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Wardrobe items={items} today={manilaDayNumber(new Date())} />
    </main>
  );
}
