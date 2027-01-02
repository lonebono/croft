import type { Enums } from "@/lib/supabase/database.types";

export type ClothingType = Enums<"clothing_type">;

// Plain arrays (no zod), so client components can import them without pulling
// zod into the bundle. In display order.
export const CLOTHING_TYPES = [
  "top",
  "bottom",
  "shoes",
  "layer",
  "headwear",
  "accessory",
] as const satisfies readonly ClothingType[];

// `satisfies` only rejects values that aren't in the enum. This makes tsc fail
// the other way too: a new DB enum value missing from the list.
type AssertNever<T extends never> = T;
export type TypeListComplete = AssertNever<
  Exclude<ClothingType, (typeof CLOTHING_TYPES)[number]>
>;

// Each needs a --cloth-* color in globals.css
export const COLOURS = [
  "white",
  "cream",
  "beige",
  "khaki",
  "tan",
  "brown",
  "light grey",
  "grey",
  "charcoal",
  "black",
  "navy",
  "blue",
  "light blue",
  "teal",
  "green",
  "olive",
  "sage",
  "yellow",
  "orange",
  "red",
  "burgundy",
  "pink",
  "purple",
  "lavender",
] as const;

// The optional attributes, in form order
export const DETAILS = [
  "pattern",
  "sleeve",
  "length",
  "fit",
  "material",
  "size",
] as const;
export type Detail = (typeof DETAILS)[number];

const PATTERNS = [
  "solid",
  "striped",
  "pinstriped",
  "checked",
  "plaid",
  "graphic",
  "logo",
  "floral",
  "camo",
  "tie-dye",
  "colour block",
  "textured",
];
const LETTER_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const LAYER_FITS = [
  "slim",
  "regular",
  "relaxed",
  "boxy",
  "oversized",
  "cropped",
];

type Choices = { kind: readonly string[] } & Partial<
  Record<Detail, readonly string[]>
>;

// What can be picked for each type. A detail that is missing here doesn't
// exist for that type: shoes have no fit. Used by the form and the schema.
// Removing a choice makes saved pieces that use it fail to save until it is
// changed on them.
export const CHOICES: Record<ClothingType, Choices> = {
  top: {
    kind: [
      "t-shirt",
      "long sleeve",
      "polo",
      "button-up",
      "camp collar",
      "henley",
      "tank",
      "jersey",
      "sweater",
      "sweatshirt",
      "turtleneck",
    ],
    pattern: PATTERNS,
    sleeve: ["sleeveless", "short", "3/4", "long"],
    fit: ["fitted", ...LAYER_FITS],
    material: [
      "cotton",
      "linen",
      "polyester",
      "nylon",
      "wool",
      "cashmere",
      "silk",
      "rayon",
      "jersey",
      "pique",
      "knit",
      "flannel",
      "blend",
    ],
    size: LETTER_SIZES,
  },
  bottom: {
    kind: [
      "jeans",
      "trousers",
      "chinos",
      "cargos",
      "joggers",
      "sweatpants",
      "shorts",
      "track pants",
      "skirt",
    ],
    pattern: PATTERNS,
    length: ["short", "knee", "cropped", "full"],
    fit: [
      "skinny",
      "slim",
      "straight",
      "tapered",
      "relaxed",
      "wide",
      "baggy",
      "bootcut",
    ],
    material: [
      "denim",
      "cotton",
      "twill",
      "linen",
      "wool",
      "corduroy",
      "polyester",
      "nylon",
      "fleece",
      "leather",
      "blend",
    ],
    size: ["26", "28", "30", "31", "32", "33", "34", "36", "38", "40"],
  },
  shoes: {
    kind: [
      "sneakers",
      "running",
      "loafers",
      "derbies",
      "oxfords",
      "boots",
      "boat shoes",
      "sandals",
      "slides",
    ],
    pattern: PATTERNS,
    material: [
      "leather",
      "suede",
      "canvas",
      "mesh",
      "knit",
      "rubber",
      "synthetic",
    ],
    size: [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41",
      "42",
      "43",
      "44",
      "45",
      "46",
      "47",
    ],
  },
  layer: {
    kind: [
      "jacket",
      "denim jacket",
      "bomber",
      "windbreaker",
      "overshirt",
      "hoodie",
      "cardigan",
      "blazer",
      "vest",
      "coat",
    ],
    pattern: PATTERNS,
    fit: LAYER_FITS,
    material: [
      "cotton",
      "denim",
      "leather",
      "suede",
      "nylon",
      "polyester",
      "wool",
      "linen",
      "corduroy",
      "fleece",
      "knit",
      "blend",
    ],
    size: LETTER_SIZES,
  },
  headwear: {
    kind: ["cap", "snapback", "bucket hat", "beanie", "visor"],
    pattern: PATTERNS,
    material: ["cotton", "wool", "nylon", "polyester", "denim", "straw"],
  },
  accessory: {
    kind: [
      "belt",
      "watch",
      "bag",
      "scarf",
      "tie",
      "socks",
      "necklace",
      "bracelet",
      "ring",
      "sunglasses",
    ],
    pattern: PATTERNS,
    material: [
      "leather",
      "canvas",
      "metal",
      "nylon",
      "wool",
      "silk",
      "cotton",
      "plastic",
    ],
  },
};

export type ClothingItem = {
  id: string;
  name: string;
  brand: string | null;
  type: ClothingType;
  kind: string;
  colour: string;
  // when it went to the laundry, null while it is home
  awaySince: string | null;
} & Record<Detail, string | null>;

// id is included: the form generates it so a retry targets the same row
export type NewClothingItem = Omit<ClothingItem, "awaySince">;

// An idea from the stylist, as saved. The pieces may since have been deleted
// or sent to the laundry: see findOutfitOfTheDay().
export type Outfit = {
  id: string;
  vibe: string;
  scene: string;
  itemIds: string[];
  createdAt: string;
};
export type NewOutfit = Pick<Outfit, "vibe" | "scene" | "itemIds">;

// Every piece exists and is home, in head to toe order
export type OutfitOfTheDay = Pick<Outfit, "vibe" | "scene"> & {
  pieces: ClothingItem[];
};

export type TodaysOutfit = {
  // null when no saved idea can be worn right now
  outfit: OutfitOfTheDay | null;
  hasIdeas: boolean;
  // old or used up, and there are clothes to make new ones from
  needsIdeas: boolean;
};
