// components/parcels/wardrobe/WardrobeTile.tsx
import Link from "next/link";
import {
  DashboardTile,
  TILE_LINK_CLASS,
  TILE_PADDING,
} from "@/components/layout/DashboardTile";
import { describeEmpty } from "@/lib/parcels/wardrobe/format";
import type { TodaysOutfit } from "@/lib/parcels/wardrobe/types";
import { OutfitPieces } from "./OutfitPieces";

type WardrobeTileProps = {
  // "unavailable" when reading failed
  today: TodaysOutfit | "unavailable";
};

export const WardrobeTile = ({ today }: WardrobeTileProps) => (
  <DashboardTile title="Wardrobe" href="/wardrobe">
    {today === "unavailable" || !today.outfit ? (
      <p className={`text-xs text-[var(--text-muted)] ${TILE_PADDING}`}>
        {today === "unavailable" ? "couldn't load this" : describeEmpty(today)}
      </p>
    ) : (
      <Link
        href="/wardrobe"
        className={`block flex-1 text-xs text-[var(--text-muted)] ${TILE_LINK_CLASS}`}
      >
        <p className="line-clamp-2 text-sm break-words text-[var(--highlight)] [@media(max-height:400px)]:line-clamp-1">
          {today.outfit.vibe}
        </p>
        {/* two columns on a sideways phone, where seven lines don't fit */}
        <OutfitPieces
          pieces={today.outfit.pieces}
          className="mt-2 space-y-1 [@media(max-height:400px)]:mt-1 [@media(max-height:400px)]:columns-2 [@media(max-height:400px)]:gap-x-3 [@media(max-height:400px)]:space-y-0"
        />
      </Link>
    )}
  </DashboardTile>
);
