import type { Enums } from "@/lib/supabase/database.types";

// Enums come from the DB so a new brew method or roast only needs a migration
export type RoastProfile = Enums<"roast_profile">;
export type BeanOriginType = Enums<"bean_origin_type">;
export type BrewMethod = Enums<"brew_method">;
export type CoffeeKind = Enums<"coffee_kind">;

// Runtime lists of the enum values, in display order. Plain arrays (no zod)
// so client components can import them without pulling zod into the bundle.
export const COFFEE_KINDS = [
  "brew",
  "cup",
] as const satisfies readonly CoffeeKind[];
export const BREW_METHODS = [
  "espresso",
  "pourover",
  "aeropress",
  "french-press",
  "cold-brew",
  "moka-pot",
] as const satisfies readonly BrewMethod[];
export const ORIGIN_TYPES = [
  "single-origin",
  "blend",
] as const satisfies readonly BeanOriginType[];
export const ROAST_PROFILES = [
  "light",
  "medium",
  "medium-dark",
  "dark",
] as const satisfies readonly RoastProfile[];

// The intensity metrics, in form order. Rating is not one: it is a verdict on
// the brew, so it never joins these on a chart.
export const METRICS = [
  "acidity",
  "sweetness",
  "body",
  "aroma",
  "fragrance",
  "aftertaste",
] as const satisfies readonly (keyof CoffeeLog)[];
export type MetricScores<T> = Record<(typeof METRICS)[number], T>;

// Everything the form asks a 1-5 for
export const SCORES = ["rating", ...METRICS] as const;
export type Scores<T> = Record<(typeof SCORES)[number], T>;

// `satisfies` only rejects values that aren't in the enum. These make tsc
// fail the other way too: a new DB enum value missing from its list.
// AssertNever only accepts `never`, so any value left over by Exclude is a
// type error naming the missing value. Exported only so lint sees it used.
type AssertNever<T extends never> = T;
export type EnumListsComplete = [
  AssertNever<Exclude<CoffeeKind, (typeof COFFEE_KINDS)[number]>>,
  AssertNever<Exclude<BrewMethod, (typeof BREW_METHODS)[number]>>,
  AssertNever<Exclude<BeanOriginType, (typeof ORIGIN_TYPES)[number]>>,
  AssertNever<Exclude<RoastProfile, (typeof ROAST_PROFILES)[number]>>,
];

export type Bean = {
  id: string;
  name: string;
  roaster: string;
  originType: BeanOriginType;
  roastProfile: RoastProfile;
  createdAt: string;
};

export type NewBean = Omit<Bean, "id" | "createdAt">;

// What a brew and a café cup have in common
type LogBase = {
  id: string;
  // for a cup: the day it was bought plus the time it was logged, so only the
  // day means anything
  brewedAt: string;
  rating: number;
  acidity: number;
  sweetness: number;
  body: number;
  aroma: number;
  fragrance: number;
  aftertaste: number;
  tagIds: string[];
};

export type BrewLog = LogBase & {
  kind: "brew";
  beanId: string;
  brewMethod: BrewMethod;
  brewTimeSeconds: number | null;
  doseG: number;
  outputG: number;
  ratio: number;
};

export type CupLog = LogBase & {
  kind: "cup";
  shop: string;
  drink: string;
  // pesos
  price: number | null;
};

// Checking `log.kind` narrows the type, so a cup's dose can't be read by
// mistake. The database has the same rule (coffee_logs_kind_fields_check).
export type CoffeeLog = BrewLog | CupLog;

// id is included: the form generates it so a retry targets the same row
type NewLog<T extends LogBase> = Omit<T, "ratio" | "brewedAt" | "tagIds"> & {
  brewedAt?: string;
  tagIds?: string[];
};
export type NewCoffeeLog = NewLog<BrewLog> | NewLog<CupLog>;

// The dashboard tile's log, with its bean's details if it is a brew
export type CoffeeOfTheDay =
  { log: BrewLog; bean: Bean } | { log: CupLog; bean: null };

// Earlier shops and drinks, offered while typing a new cup
export type CupSuggestions = { shops: string[]; drinks: string[] };

export type BeanAggregate = {
  beanId: string;
  brewCount: number;
  rating: number;
  acidity: number;
  sweetness: number;
  body: number;
  aroma: number;
  fragrance: number;
  aftertaste: number;
};

export type Tag = {
  id: string;
  name: string;
};

export type CoffeeLogFilters = {
  brewMethod?: BrewMethod;
  ratingMin?: number;
  acidityMin?: number;
  sweetnessMin?: number;
  bodyMin?: number;
  aromaMin?: number;
  fragranceMin?: number;
  aftertasteMin?: number;
  tagIds?: string[];
  search?: string;
};
