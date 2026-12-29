// What the log form holds while it is being filled in, and how that becomes
// what the save action takes. No React and no zod, so both are easy to test and
// neither pulls the other in.
import type { NewLogInput } from "./schemas";
import { SCORES, type BrewLog, type CupLog, type Scores } from "./types";

type BrewInput = Extract<NewLogInput, { kind: "brew" }>;
type CupInput = Extract<NewLogInput, { kind: "cup" }>;

// Number fields stay text: "" is empty, and "1." is on its way to "1.5"
export type BrewDraft = {
  // existing bean (id only) or a new-bean draft; null until one is picked
  bean: BrewInput["bean"] | null;
  brewMethod: BrewInput["brewMethod"];
  brewTimeSeconds: string;
  doseG: string;
  outputG: string;
};

export type CupDraft = {
  shop: string;
  drink: string;
  price: string;
  day: string;
};

export const toBrewDraft = (log?: BrewLog): BrewDraft => ({
  bean: log ? { kind: "existing", id: log.beanId } : null,
  brewMethod: log?.brewMethod ?? "espresso",
  brewTimeSeconds: log?.brewTimeSeconds?.toString() ?? "",
  doseG: log?.doseG.toString() ?? "",
  outputG: log?.outputG.toString() ?? "",
});

export const toCupDraft = (day: string, log?: CupLog): CupDraft => ({
  shop: log?.shop ?? "",
  drink: log?.drink ?? "",
  price: log?.price?.toString() ?? "",
  day,
});

// null while something is missing, which keeps the save button off. UX only:
// the server re-checks everything in newLogSchema.
export const toBrewInput = ({
  bean,
  brewMethod,
  brewTimeSeconds,
  doseG,
  outputG,
}: BrewDraft) => {
  const hasValidBean =
    bean?.kind === "existing" || (bean?.name.trim() && bean.roaster.trim());
  if (!bean || !hasValidBean) return null;
  if (!(Number(doseG) > 0) || !(Number(outputG) > 0)) return null;

  return {
    kind: "brew" as const,
    bean,
    brewMethod,
    brewTimeSeconds: brewTimeSeconds ? Number(brewTimeSeconds) : null,
    doseG: Number(doseG),
    outputG: Number(outputG),
  };
};

export const toCupInput = ({ shop, drink, price, day }: CupDraft) => {
  if (!shop.trim() || !drink.trim()) return null;
  // also refuses text that isn't a number
  if (!(Number(price) >= 0)) return null;

  return {
    kind: "cup" as const,
    shop,
    drink,
    price: price.trim() ? Number(price) : null,
    day,
  } satisfies Partial<CupInput>;
};

export const NO_SCORES: Scores<null> = {
  rating: null,
  acidity: null,
  sweetness: null,
  body: null,
  aroma: null,
  fragrance: null,
  aftertaste: null,
};

export const isScored = (
  scores: Scores<number | null>,
): scores is Scores<number> => SCORES.every((name) => scores[name] !== null);
