// components/parcels/coffee/CoffeeLogForm.tsx
"use client";

import { useState, useTransition } from "react";
import { TickRow } from "./TickRow";
import { BeanCombobox } from "./BeanCombobox";
import { TagInput } from "./TagInput";
import { ChoiceGroup } from "./ChoiceGroup";
import { NumberStepper } from "./NumberStepper";
import {
  Bean,
  BrewMethod,
  Tag,
  BREW_METHODS,
  ORIGIN_TYPES,
  ROAST_PROFILES,
} from "@/lib/parcels/coffee/types";
// type-only import: erased at build time, so zod stays out of the bundle
import type { NewBrewInput } from "@/lib/parcels/coffee/schemas";
import { logBrew, type LogBrewResult } from "@/lib/parcels/coffee/actions";

type CoffeeLogFormProps = {
  beans: Bean[];
  tags: Tag[];
};

export const CoffeeLogForm = ({ beans, tags }: CoffeeLogFormProps) => {
  // The log's primary key. Kept until a save succeeds, so retrying after a
  // failure updates the same row instead of adding a second brew
  const [logId, setLogId] = useState(() => crypto.randomUUID());

  // existing bean (id only) or a new-bean draft; null until one is picked
  const [bean, setBean] = useState<NewBrewInput["bean"] | null>(null);

  const [brewMethod, setBrewMethod] = useState<BrewMethod>("espresso");
  const [brewTimeSeconds, setBrewTimeSeconds] = useState("");
  const [doseG, setDoseG] = useState("");
  const [outputG, setOutputG] = useState("");

  const [rating, setRating] = useState<number | null>(null);
  const [acidity, setAcidity] = useState<number | null>(null);
  const [sweetness, setSweetness] = useState<number | null>(null);
  const [body, setBody] = useState<number | null>(null);
  const [aroma, setAroma] = useState<number | null>(null);
  const [fragrance, setFragrance] = useState<number | null>(null);
  const [aftertaste, setAftertaste] = useState<number | null>(null);

  const [tagNames, setTagNames] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  // isPending stays true until the async transition (the action call) settles
  const [isPending, startTransition] = useTransition();

  const metrics = [
    rating,
    acidity,
    sweetness,
    body,
    aroma,
    fragrance,
    aftertaste,
  ];

  // UX only: the server re-checks everything in newBrewSchema
  const hasValidBean =
    bean?.kind === "existing" ||
    (bean?.kind === "new" &&
      bean.name.trim().length > 0 &&
      bean.roaster.trim().length > 0);

  const doseValue = Number(doseG);
  const outputValue = Number(outputG);
  const hasValidMeasurements =
    doseG.trim().length > 0 &&
    outputG.trim().length > 0 &&
    doseValue > 0 &&
    outputValue > 0;

  const canSubmit =
    hasValidBean &&
    hasValidMeasurements &&
    metrics.every((m) => m !== null) &&
    !isPending;

  const handleSubmit = () => {
    setError(null);
    if (!canSubmit || !bean) return;

    // One plain object, serialized by React into a single POST to the action
    const payload: NewBrewInput = {
      id: logId,
      bean,
      brewMethod,
      brewTimeSeconds: brewTimeSeconds ? Number(brewTimeSeconds) : null,
      doseG: Number(doseG),
      outputG: Number(outputG),
      rating: rating!,
      acidity: acidity!,
      sweetness: sweetness!,
      body: body!,
      aroma: aroma!,
      fragrance: fragrance!,
      aftertaste: aftertaste!,
      tagNames,
    };

    startTransition(async () => {
      let result: LogBrewResult;
      try {
        result = await logBrew(payload);
      } catch {
        // Connection dropped or the server crashed. Uncaught, this would hit
        // the error boundary and unmount the form with everything typed in it
        setError("Couldn't confirm the save. Try again, it won't log twice.");
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "Failed to log brew");
        return;
      }

      setLogId(crypto.randomUUID());
      // beans/tags props refresh on their own: the action's revalidatePath
      // re-renders the page on the server and streams new props down
      setBean(null);
      setBrewTimeSeconds("");
      setDoseG("");
      setOutputG("");
      setRating(null);
      setAcidity(null);
      setSweetness(null);
      setBody(null);
      setAroma(null);
      setFragrance(null);
      setAftertaste(null);
      setTagNames([]);
    });
  };

  return (
    <div className="mx-auto max-w-md space-y-4 py-8">
      <h1 className="font-serif text-lg text-[var(--text-base)]">New Brew</h1>

      <div className="border-t border-[var(--divider)] pt-4">
        <BeanCombobox
          beans={beans}
          onSelect={(picked) =>
            setBean(picked ? { kind: "existing", id: picked.id } : null)
          }
          onCreateNew={(draft) => setBean({ kind: "new", ...draft })}
        />

        {/* the kind check narrows `bean`, so roaster etc. type-check below */}
        {bean?.kind === "new" && (
          <div className="mt-3 space-y-3 border-l-2 border-[var(--accent)] pl-3">
            <input
              type="text"
              placeholder="Roaster"
              value={bean.roaster}
              onChange={(e) => setBean({ ...bean, roaster: e.target.value })}
              className="w-full border-0 border-b border-[var(--divider)] bg-transparent py-1 text-sm text-[var(--text-base)] outline-none focus:border-[var(--accent)]"
            />

            <ChoiceGroup
              options={ORIGIN_TYPES}
              value={bean.originType}
              onChange={(originType) => setBean({ ...bean, originType })}
            />

            <ChoiceGroup
              options={ROAST_PROFILES}
              value={bean.roastProfile}
              onChange={(roastProfile) => setBean({ ...bean, roastProfile })}
            />
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-[var(--divider)] pt-4">
        <ChoiceGroup
          options={BREW_METHODS}
          value={brewMethod}
          onChange={setBrewMethod}
        />

        <NumberStepper
          placeholder="Brew time (s, optional)"
          value={brewTimeSeconds}
          onChange={setBrewTimeSeconds}
          step={5}
        />
        <NumberStepper
          placeholder="Dose (g)"
          value={doseG}
          onChange={setDoseG}
          step={0.5}
        />
        <NumberStepper
          placeholder="Output (g)"
          value={outputG}
          onChange={setOutputG}
          step={0.5}
        />
      </div>

      <div className="border-t border-[var(--divider)] pt-4">
        <TickRow label="Rating" value={rating} onChange={setRating} />
        <TickRow label="Acidity" value={acidity} onChange={setAcidity} />
        <TickRow label="Sweetness" value={sweetness} onChange={setSweetness} />
        <TickRow label="Body" value={body} onChange={setBody} />
        <TickRow label="Aroma" value={aroma} onChange={setAroma} />
        <TickRow label="Fragrance" value={fragrance} onChange={setFragrance} />
        <TickRow
          label="Aftertaste"
          value={aftertaste}
          onChange={setAftertaste}
        />
      </div>

      <div className="border-t border-[var(--divider)] pt-4">
        <TagInput tags={tagNames} onChange={setTagNames} existingTags={tags} />
      </div>

      {error && <p className="text-sm text-[var(--highlight)]">{error}</p>}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="w-full border border-[var(--divider)] py-2 text-sm text-[var(--text-base)] disabled:opacity-40 enabled:hover:border-[var(--accent)]"
      >
        Log brew
      </button>
    </div>
  );
};
