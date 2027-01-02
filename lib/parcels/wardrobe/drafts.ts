// type-only import: erased at build time, so zod stays out of the bundle
import type { ClothingItemInput } from "./schemas";
import {
  CHOICES,
  COLOURS,
  DETAILS,
  type ClothingItem,
  type ClothingType,
  type Detail,
} from "./types";

// What the form holds while it is being filled in
export type ClothingDraft = {
  name: string;
  brand: string;
  type: ClothingType;
  kind: string | null;
  colour: string | null;
} & Record<Detail, string | null>;

const EMPTY: ClothingDraft = {
  name: "",
  brand: "",
  type: "top",
  kind: null,
  colour: null,
  pattern: null,
  sleeve: null,
  length: null,
  fit: null,
  material: null,
  size: null,
};

export const toDraft = (item?: ClothingItem): ClothingDraft => {
  if (!item) return EMPTY;
  const { name, brand, type, kind, colour } = item;
  const { pattern, sleeve, length, fit, material, size } = item;
  return {
    name,
    brand: brand ?? "",
    type,
    kind,
    colour,
    pattern,
    sleeve,
    length,
    fit,
    material,
    size,
  };
};

// Keeps what the new type also has (a cotton top can become a cotton layer)
// and clears the rest, which the form would no longer show
export const changeType = (
  draft: ClothingDraft,
  type: ClothingType,
): ClothingDraft => {
  const choices = CHOICES[type];
  const next: ClothingDraft = { ...draft, type };
  if (next.kind && !choices.kind.includes(next.kind)) next.kind = null;
  for (const detail of DETAILS) {
    const value = next[detail];
    if (value && !choices[detail]?.includes(value)) next[detail] = null;
  }
  return next;
};

// null while something required is missing, so the form can't be saved yet
export const toInput = (
  id: string,
  draft: ClothingDraft,
): ClothingItemInput | null => {
  const colour = COLOURS.find((c) => c === draft.colour);
  if (!draft.kind || !colour) return null;
  return { ...draft, id, kind: draft.kind, colour };
};
