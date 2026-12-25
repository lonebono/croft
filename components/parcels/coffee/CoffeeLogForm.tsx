// components/parcels/coffee/CoffeeLogForm.tsx
"use client";

import { useRouter } from "next/navigation";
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
  const router = useRouter();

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
        setError("couldn't confirm the save. try again, it won't log twice.");
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "failed to log brew");
        return;
      }

      setLogId(crypto.randomUUID());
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

      // Here rather than redirect() in the action: redirect works by throwing,
      // which the action's catch and the one above are in the way of
      router.push("/coffee");
    });
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-6 py-8 md:px-0">
      <h1 className="font-serif text-lg text-[var(--text-primary)]">
        New brew
      </h1>

      <div className="border-t border-[var(--divider)] pt-4">
        {/* logId changes after a save, so the key clears the typed text */}
        <BeanCombobox
          key={logId}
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
              placeholder="roaster"
              value={bean.roaster}
              onChange={(e) => setBean({ ...bean, roaster: e.target.value })}
              className="w-full border-0 border-b border-[var(--divider)] bg-transparent py-1 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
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
          placeholder="brew time (s, optional)"
          value={brewTimeSeconds}
          onChange={setBrewTimeSeconds}
          step={5}
        />
        <NumberStepper
          placeholder="dose (g)"
          value={doseG}
          onChange={setDoseG}
          step={0.5}
        />
        <NumberStepper
          placeholder="output (g)"
          value={outputG}
          onChange={setOutputG}
          step={0.5}
        />
      </div>

      <div className="border-t border-[var(--divider)] pt-4">
        <TickRow label="rating" value={rating} onChange={setRating} />
        <TickRow label="acidity" value={acidity} onChange={setAcidity} />
        <TickRow label="sweetness" value={sweetness} onChange={setSweetness} />
        <TickRow label="body" value={body} onChange={setBody} />
        <TickRow label="aroma" value={aroma} onChange={setAroma} />
        <TickRow label="fragrance" value={fragrance} onChange={setFragrance} />
        <TickRow
          label="aftertaste"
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
        className="w-full border border-[var(--divider)] py-2 text-sm text-[var(--text-primary)] disabled:opacity-40 enabled:hover:border-[var(--accent)]"
      >
        log brew
      </button>
    </div>
  );
};
