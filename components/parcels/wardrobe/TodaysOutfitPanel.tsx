"use client";

import { useState } from "react";
import { describeEmpty } from "@/lib/parcels/wardrobe/format";
import { requestIdeas } from "@/lib/parcels/wardrobe/request-ideas";
import type { TodaysOutfit } from "@/lib/parcels/wardrobe/types";
import { refreshPage } from "@/lib/refresh/actions";
import { OutfitPieces } from "./OutfitPieces";

type TodaysOutfitPanelProps = {
  // "unavailable" when reading failed
  today: TodaysOutfit | "unavailable";
};

export const TodaysOutfitPanel = ({ today }: TodaysOutfitPanelProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setError(null);
    setIsAsking(true);
    const result = await requestIdeas();
    setIsAsking(false);
    if (!result.ok) {
      setError(result.error ?? "something went wrong");
      return;
    }
    try {
      await refreshPage();
    } catch {
      setError("new ideas are saved. reload to see them.");
    }
  };

  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base">Today&apos;s outfit</h2>
        <button
          type="button"
          onClick={ask}
          disabled={isAsking}
          className="text-xs text-[var(--text-muted)] enabled:hover:text-[var(--accent)]"
        >
          {isAsking ? "asking..." : "new ideas"}
        </button>
      </div>

      <div className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
        {today === "unavailable" ? (
          <p>couldn&apos;t load this</p>
        ) : today.outfit ? (
          <>
            <p className="text-sm break-words text-[var(--highlight)]">
              {today.outfit.vibe}
            </p>
            <p className="mt-1 break-words">{today.outfit.scene}</p>
            <OutfitPieces
              pieces={today.outfit.pieces}
              className="mt-3 space-y-1"
            />
          </>
        ) : (
          <p>{describeEmpty(today)}</p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-[var(--highlight)]">
            {error}
          </p>
        )}
      </div>
    </section>
  );
};
