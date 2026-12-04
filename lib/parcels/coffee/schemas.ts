// Server-only: imported by actions.ts. Client components use the plain enum
// arrays in types.ts instead, so zod never ships to the browser.
import { z } from "zod";
import { BREW_METHODS, ORIGIN_TYPES, ROAST_PROFILES } from "./types";

const metric = (label: string) =>
  z
    .number()
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be 1-5`)
    .max(5, `${label} must be 1-5`);

// numeric(5,2) in coffee_logs: anything above 999.99 would be rejected by Postgres
const grams = (label: string) =>
  z
    .number()
    .positive(`${label} must be more than 0`)
    .max(999.99, `${label} must be under 1000 g`);

// Discriminated union on `kind`: checking `bean.kind === "new"` narrows the
// type, so TypeScript knows name/roaster exist in that branch
const beanSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("existing"), id: z.uuid("invalid bean") }),
  z.object({
    kind: z.literal("new"),
    name: z.string().trim().min(1, "bean name is required").max(120),
    roaster: z.string().trim().min(1, "roaster is required").max(120),
    originType: z.enum(ORIGIN_TYPES),
    roastProfile: z.enum(ROAST_PROFILES),
  }),
]);

export const newBrewSchema = z.object({
  bean: beanSchema,
  brewMethod: z.enum(BREW_METHODS),
  // a day covers cold brew
  brewTimeSeconds: z
    .number()
    .int("brew time must be whole seconds")
    .min(0)
    .max(86_400, "brew time must be under a day")
    .nullable(),
  doseG: grams("dose"),
  outputG: grams("output"),
  rating: metric("rating"),
  acidity: metric("acidity"),
  sweetness: metric("sweetness"),
  body: metric("body"),
  aroma: metric("aroma"),
  fragrance: metric("fragrance"),
  aftertaste: metric("aftertaste"),
  tagNames: z
    .array(z.string().trim().min(1).max(40, "tags must be under 40 characters"))
    .max(20, "at most 20 tags")
    .transform((names) => [...new Set(names)]),
});

// z.input is what the form sends (before trim/dedupe); z.output is what the
// action works with after parsing. They differ only where transforms run.
export type NewBrewInput = z.input<typeof newBrewSchema>;
export type NewBrew = z.output<typeof newBrewSchema>;
