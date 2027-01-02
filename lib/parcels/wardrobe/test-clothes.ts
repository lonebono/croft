// Shared by the outfit tests only
import type { ClothingItem, ClothingType, Outfit } from "./types";

export const makeItem = (
  id: string,
  type: ClothingType,
  changes: Partial<ClothingItem> = {},
): ClothingItem => ({
  id,
  name: `My ${id}`,
  brand: null,
  type,
  kind: "polo",
  colour: "cream",
  pattern: null,
  sleeve: null,
  length: null,
  fit: null,
  material: null,
  size: null,
  awaySince: null,
  ...changes,
});

export const AWAY = { awaySince: "2027-01-01T00:00:00Z" };

export const makeOutfit = (
  id: string,
  itemIds: string[],
  changes: Partial<Outfit> = {},
): Outfit => ({
  id,
  vibe: `vibe ${id}`,
  scene: "a slow morning",
  itemIds,
  createdAt: "2027-01-02T00:00:00Z",
  ...changes,
});
