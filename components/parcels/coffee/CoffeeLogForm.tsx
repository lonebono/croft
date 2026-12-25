// components/parcels/coffee/CoffeeLogForm.tsx
"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { TickRow } from "./TickRow";
import { BeanCombobox } from "./BeanCombobox";
import { BeanFields } from "./BeanFields";
import { BrewComparison } from "./BrewComparison";
import { TagInput } from "./TagInput";
import { ChoiceGroup } from "./ChoiceGroup";
import { DeleteControl } from "./DeleteControl";
import { NumberStepper } from "./NumberStepper";
import {
  Bean,
  BeanAggregate,
  BrewMethod,
  CoffeeLog,
  Tag,
  BREW_METHODS,
} from "@/lib/parcels/coffee/types";
// type-only import: erased at build time, so zod stays out of the bundle
import type { NewBrewInput } from "@/lib/parcels/coffee/schemas";
import {
  deleteBrew,
  logBrew,
  updateBrew,
  type DeleteResult,
  type LogBrewResult,
} from "@/lib/parcels/coffee/actions";

// A saved brew with the names the form shows (the log itself has ids only)
export type EditableBrew = {
  log: CoffeeLog;
  beanName: string;
  // already formatted by the server: the browser could format it differently
  brewedAtText: string;
  tagNames: string[];
  // every bean's average, so the chart can follow a change of bean
  aggregates: BeanAggregate[];
};

type CoffeeLogFormProps = {
  beans: Bean[];
  tags: Tag[];
  // set to edit this brew instead of logging a new one
  brew?: EditableBrew;
};

export const CoffeeLogForm = ({ beans, tags, brew }: CoffeeLogFormProps) => {
  const router = useRouter();
  const log = brew?.log;

  // The log's primary key. Kept until a save succeeds, so retrying after a
  // failure updates the same row instead of adding a second brew
  const [logId, setLogId] = useState(() => log?.id ?? crypto.randomUUID());

  // existing bean (id only) or a new-bean draft; null until one is picked
  const [bean, setBean] = useState<NewBrewInput["bean"] | null>(
    log ? { kind: "existing", id: log.beanId } : null,
  );

  const [brewMethod, setBrewMethod] = useState<BrewMethod>(
    log?.brewMethod ?? "espresso",
  );
  const [brewTimeSeconds, setBrewTimeSeconds] = useState(
    log?.brewTimeSeconds?.toString() ?? "",
  );
  const [doseG, setDoseG] = useState(log?.doseG.toString() ?? "");
  const [outputG, setOutputG] = useState(log?.outputG.toString() ?? "");

  const [rating, setRating] = useState<number | null>(log?.rating ?? null);
  const [acidity, setAcidity] = useState<number | null>(log?.acidity ?? null);
  const [sweetness, setSweetness] = useState<number | null>(
    log?.sweetness ?? null,
  );
  const [body, setBody] = useState<number | null>(log?.body ?? null);
  const [aroma, setAroma] = useState<number | null>(log?.aroma ?? null);
  const [fragrance, setFragrance] = useState<number | null>(
    log?.fragrance ?? null,
  );
  const [aftertaste, setAftertaste] = useState<number | null>(
    log?.aftertaste ?? null,
  );

  const [tagNames, setTagNames] = useState<string[]>(brew?.tagNames ?? []);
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
        result = await (brew ? updateBrew(payload) : logBrew(payload));
      } catch {
        // Connection dropped or the server crashed. Uncaught, this would hit
        // the error boundary and unmount the form with everything typed in it
        setError(
          brew
            ? "couldn't confirm the save. try again."
            : "couldn't confirm the save. try again, it won't log twice.",
        );
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "failed to save brew");
        return;
      }

      // No reset when editing: the fields would flash empty before the history opens
      if (brew) {
        router.push("/coffee");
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

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      let result: DeleteResult;
      try {
        result = await deleteBrew(logId);
      } catch (err) {
        // A successful delete redirects, which arrives here as an error that
        // Next has to handle itself
        unstable_rethrow(err);
        setError("couldn't confirm the delete. try again.");
        return;
      }
      setError(result.error ?? "failed to delete brew");
    });
  };

  const aggregate =
    bean?.kind === "existing"
      ? brew?.aggregates.find((a) => a.beanId === bean.id)
      : undefined;

  return (
    <div
      className={`mx-auto grid max-w-md grid-cols-1 gap-4 px-6 py-8 md:px-0 ${
        brew
          ? "lg:max-w-none lg:grid-cols-[28rem_24rem] lg:grid-rows-[auto_1fr] lg:justify-center lg:gap-x-16"
          : ""
      }`}
    >
      <div>
        <h1 className="font-serif text-lg text-[var(--text-primary)]">
          {brew ? "Edit brew" : "New brew"}
        </h1>
        {brew && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {brew.brewedAtText}
          </p>
        )}
      </div>

      {/* between title and fields on phones, in the second column on desktop */}
      {brew && (
        <div className="border-t border-[var(--divider)] pt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-t-0 lg:pt-0">
          <BrewComparison
            scores={{
              acidity,
              sweetness,
              body,
              aroma,
              fragrance,
              aftertaste,
            }}
            rating={rating}
            aggregate={aggregate}
          />
        </div>
      )}

      <div className="space-y-4">
        <div className="border-t border-[var(--divider)] pt-4">
          {/* logId changes after a save, so the key clears the typed text */}
          <BeanCombobox
            key={logId}
            beans={beans}
            initialQuery={brew?.beanName}
            onSelect={(picked) =>
              setBean(picked ? { kind: "existing", id: picked.id } : null)
            }
            onCreateNew={(draft) => setBean({ kind: "new", ...draft })}
          />

          {/* the kind check narrows `bean`, so roaster etc. type-check below */}
          {bean?.kind === "new" && (
            <div className="mt-3 space-y-3 border-l-2 border-[var(--accent)] pl-3">
              <BeanFields
                value={bean}
                onChange={(change) => setBean({ ...bean, ...change })}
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
          <TickRow
            label="sweetness"
            value={sweetness}
            onChange={setSweetness}
          />
          <TickRow label="body" value={body} onChange={setBody} />
          <TickRow label="aroma" value={aroma} onChange={setAroma} />
          <TickRow
            label="fragrance"
            value={fragrance}
            onChange={setFragrance}
          />
          <TickRow
            label="aftertaste"
            value={aftertaste}
            onChange={setAftertaste}
          />
        </div>

        <div className="border-t border-[var(--divider)] pt-4">
          <TagInput
            tags={tagNames}
            onChange={setTagNames}
            existingTags={tags}
          />
        </div>

        {error && <p className="text-sm text-[var(--highlight)]">{error}</p>}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="w-full border border-[var(--divider)] py-2 text-sm text-[var(--text-primary)] disabled:opacity-40 enabled:hover:border-[var(--accent)]"
        >
          {brew ? "save changes" : "log brew"}
        </button>

        <Link
          href="/coffee"
          className="block w-full py-2 text-center text-sm text-[var(--text-muted)] hover:text-[var(--accent)]"
        >
          cancel
        </Link>

        {brew && (
          <DeleteControl
            label="delete brew"
            question="delete this brew for good?"
            disabled={isPending}
            onDelete={handleDelete}
          />
        )}
      </div>
    </div>
  );
};
