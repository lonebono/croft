"use client";

import { Fragment } from "react";
import { Dot } from "@/components/ui/Dot";
import { describeLaundry } from "@/lib/parcels/wardrobe/format";
import {
  CLOTHING_TYPES,
  type ClothingItem,
  type ClothingType,
} from "@/lib/parcels/wardrobe/types";
import { ColourBox } from "./ColourBox";

const GROUP_TITLES: Record<ClothingType, string> = {
  top: "tops",
  bottom: "bottoms",
  shoes: "shoes",
  layer: "layers",
  headwear: "headwear",
  accessory: "accessories",
};

type ClothingListProps = {
  items: ClothingItem[];
  // manilaDayNumber, from the server
  today: number;
  // null when a click opens a piece instead of selecting it
  selected: ReadonlySet<string> | null;
  onPick: (id: string) => void;
};

export const ClothingList = ({
  items,
  today,
  selected,
  onPick,
}: ClothingListProps) => {
  if (items.length === 0)
    return (
      <p className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
        no clothes yet
      </p>
    );

  return (
    <div className="space-y-6">
      {CLOTHING_TYPES.map((type) => {
        const group = items.filter((item) => item.type === type);
        if (group.length === 0) return null;

        return (
          <section key={type}>
            {/* ! because globals.css gives every h3 the title font */}
            <h3 className="mb-2 font-mono! text-xs text-[var(--accent)]">
              {GROUP_TITLES[type]}
            </h3>
            <ul>
              {group.map((item) => (
                <li key={item.id}>
                  <ClothingRow
                    item={item}
                    today={today}
                    isSelected={selected?.has(item.id)}
                    onClick={() => onPick(item.id)}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

type ClothingRowProps = {
  item: ClothingItem;
  today: number;
  // undefined when not selecting
  isSelected: boolean | undefined;
  onClick: () => void;
};

const ClothingRow = ({
  item,
  today,
  isSelected,
  onClick,
}: ClothingRowProps) => {
  const facts = [item.brand, item.size, item.fit, item.material].filter(
    (fact) => fact !== null,
  );

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      className={`block w-full border-t py-3 text-left text-xs text-[var(--text-muted)] hover:border-[var(--accent)] hover:bg-[var(--bg-raised)] ${
        isSelected
          ? "border-[var(--accent)] bg-[var(--bg-raised)]"
          : "border-[var(--divider)]"
      }`}
    >
      <span className="flex items-baseline justify-between gap-4">
        <span
          className={`min-w-0 text-sm break-words ${
            isSelected ? "text-[var(--accent)]" : "text-[var(--text-primary)]"
          }`}
        >
          {item.name}
        </span>
        <span className="shrink-0">
          <ColourBox colour={item.colour} />
          {item.colour}
        </span>
      </span>
      {facts.length > 0 && (
        <span className="mt-1 block">
          {facts.map((fact, i) => (
            <Fragment key={i}>
              {i > 0 && <Dot />}
              {fact}
            </Fragment>
          ))}
        </span>
      )}
      {item.awaySince && (
        <span className="mt-1 block text-[var(--highlight)]">
          {describeLaundry(item.awaySince, today)}
        </span>
      )}
    </button>
  );
};
