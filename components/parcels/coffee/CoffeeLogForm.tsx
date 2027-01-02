// components/parcels/coffee/CoffeeLogForm.tsx
"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { DeleteControl } from "@/components/ui/DeleteControl";
import type { DeleteResult, SaveResult } from "@/lib/last-change/types";
import {
  deleteCoffee,
  logCoffee,
  updateCoffee,
} from "@/lib/parcels/coffee/actions";
import {
  isScored,
  NO_SCORES,
  toBrewDraft,
  toBrewInput,
  toCupDraft,
  toCupInput,
} from "@/lib/parcels/coffee/drafts";
// type-only import: erased at build time, so zod stays out of the bundle
import type { NewLogInput } from "@/lib/parcels/coffee/schemas";
import {
  COFFEE_KINDS,
  SCORES,
  type Bean,
  type BeanAggregate,
  type BrewLog,
  type CoffeeKind,
  type CupLog,
  type CupSuggestions,
  type Scores,
  type Tag,
} from "@/lib/parcels/coffee/types";
import { BrewComparison } from "./BrewComparison";
import { BrewFields } from "./BrewFields";
import { CupFields } from "./CupFields";
import { ScoreCharts } from "./ScoreCharts";
import { TagInput } from "./TagInput";
import { TickRow } from "./TickRow";

// A saved log, with what the form shows but the log itself doesn't hold
export type EditableLog = {
  // already formatted by the server: the browser could format it differently
  dateText: string;
  tagNames: string[];
} & (
  | {
      kind: "brew";
      log: BrewLog;
      // every bean's average, so the chart can follow a change of bean
      aggregates: BeanAggregate[];
    }
  | { kind: "cup"; log: CupLog; day: string }
);

type CoffeeLogFormProps = {
  beans: Bean[];
  tags: Tag[];
  suggestions: CupSuggestions;
  // in Manila, like "2026-12-27"
  today: string;
  // set to edit this log instead of adding a new one
  saved?: EditableLog;
};

export const CoffeeLogForm = ({
  beans,
  tags,
  suggestions,
  today,
  saved,
}: CoffeeLogFormProps) => {
  const router = useRouter();

  // The log's primary key. Kept until a save succeeds, so retrying after a
  // failure updates the same row instead of adding a second one
  const [logId, setLogId] = useState(
    () => saved?.log.id ?? crypto.randomUUID(),
  );

  // Fixed once saved: the database refuses a log that changes kind
  const [kind, setKind] = useState<CoffeeKind>(saved?.kind ?? "brew");
  // One draft per kind, so switching back and forth loses nothing
  const [brew, setBrew] = useState(() =>
    toBrewDraft(saved?.kind === "brew" ? saved.log : undefined),
  );
  const [cup, setCup] = useState(() =>
    saved?.kind === "cup"
      ? toCupDraft(saved.day, saved.log)
      : toCupDraft(today),
  );

  const [scores, setScores] = useState<Scores<number | null>>(
    saved?.log ?? NO_SCORES,
  );
  const [tagNames, setTagNames] = useState<string[]>(saved?.tagNames ?? []);
  const [error, setError] = useState<string | null>(null);
  // isPending stays true until the async transition (the action call) settles
  const [isPending, startTransition] = useTransition();

  const details = kind === "brew" ? toBrewInput(brew) : toCupInput(cup);
  const canSubmit = details !== null && isScored(scores) && !isPending;

  const handleSubmit = () => {
    setError(null);
    if (!details || !isScored(scores) || isPending) return;

    // One plain object, serialized by React into a single POST to the action
    const payload: NewLogInput = {
      ...details,
      id: logId,
      rating: scores.rating,
      acidity: scores.acidity,
      sweetness: scores.sweetness,
      body: scores.body,
      aroma: scores.aroma,
      fragrance: scores.fragrance,
      aftertaste: scores.aftertaste,
      tagNames,
    };

    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await (saved ? updateCoffee(payload) : logCoffee(payload));
      } catch {
        // Connection dropped or the server crashed. Uncaught, this would hit
        // the error boundary and unmount the form with everything typed in it
        setError(
          saved
            ? "couldn't confirm the save. try again."
            : "couldn't confirm the save. try again, it won't log twice.",
        );
        return;
      }
      if (!result.ok) {
        setError(result.error ?? `failed to save ${kind}`);
        return;
      }

      // No reset when editing: the fields would flash empty before the history opens
      if (saved) {
        router.push("/coffee");
        return;
      }

      // The kind stays: changing it would make the form jump before it closes
      setLogId(crypto.randomUUID());
      setBrew(toBrewDraft());
      setCup(toCupDraft(today));
      setScores(NO_SCORES);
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
        result = await deleteCoffee(logId);
      } catch (err) {
        // A successful delete redirects, which arrives here as an error that
        // Next has to handle itself
        unstable_rethrow(err);
        setError("couldn't confirm the delete. try again.");
        return;
      }
      setError(result.error ?? `failed to delete ${kind}`);
    });
  };

  const beanId = brew.bean?.kind === "existing" ? brew.bean.id : null;

  return (
    <div
      className={`mx-auto grid w-full max-w-md grid-cols-1 gap-4 px-4 py-8 md:px-0 ${
        saved
          ? "lg:max-w-none lg:grid-cols-[28rem_24rem] lg:grid-rows-[auto_1fr] lg:justify-center lg:gap-x-16"
          : ""
      }`}
    >
      <div>
        <h1 className="text-lg text-[var(--text-primary)]">
          {saved ? `Edit ${kind}` : "New log"}
        </h1>
        {saved && (
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {saved.dateText}
          </p>
        )}
      </div>

      {/* between title and fields on phones, in the second column on desktop */}
      {saved && (
        <div className="border-t border-[var(--divider)] pt-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-t-0 lg:pt-0">
          {saved.kind === "brew" ? (
            <BrewComparison
              scores={scores}
              rating={scores.rating}
              aggregate={saved.aggregates.find((a) => a.beanId === beanId)}
            />
          ) : (
            <ScoreCharts
              scores={scores}
              rating={scores.rating}
              average={null}
              legend="this cup"
            />
          )}
        </div>
      )}

      <div className="space-y-4">
        {!saved && (
          <div className="border-t border-[var(--divider)] pt-4">
            <ChoiceGroup
              fill
              options={COFFEE_KINDS}
              value={kind}
              onChange={(picked) => {
                setKind(picked);
                setError(null);
              }}
            />
          </div>
        )}

        {kind === "brew" ? (
          <BrewFields
            // changes after a save, which clears the bean picker's own text
            key={logId}
            value={brew}
            onChange={(change) => setBrew((now) => ({ ...now, ...change }))}
            beans={beans}
          />
        ) : (
          <CupFields
            value={cup}
            onChange={(change) => setCup((now) => ({ ...now, ...change }))}
            suggestions={suggestions}
            today={today}
          />
        )}

        <div className="border-t border-[var(--divider)] pt-4">
          {SCORES.map((name) => (
            <TickRow
              key={name}
              label={name}
              value={scores[name]}
              onChange={(value) =>
                setScores((now) => ({ ...now, [name]: value }))
              }
            />
          ))}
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
          {saved ? "save changes" : `log ${kind}`}
        </button>

        <Link
          href="/coffee"
          className="block w-full py-2 text-center text-sm text-[var(--text-muted)] hover:text-[var(--accent)]"
        >
          cancel
        </Link>

        {saved && (
          <DeleteControl
            label={`delete ${kind}`}
            question={`delete this ${kind} for good?`}
            disabled={isPending}
            onDelete={handleDelete}
          />
        )}
      </div>
    </div>
  );
};
