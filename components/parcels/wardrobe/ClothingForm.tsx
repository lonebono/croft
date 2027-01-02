"use client";

import { useState, useTransition } from "react";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { SuggestField } from "@/components/ui/SuggestField";
import { TextField } from "@/components/ui/TextField";
import type { SaveResult } from "@/lib/last-change/types";
import { addItem, editItem } from "@/lib/parcels/wardrobe/actions";
import {
  changeType,
  toDraft,
  toInput,
  type ClothingDraft,
} from "@/lib/parcels/wardrobe/drafts";
import {
  CHOICES,
  CLOTHING_TYPES,
  COLOURS,
  DETAILS,
  type ClothingItem,
} from "@/lib/parcels/wardrobe/types";
import { ColourBox } from "./ColourBox";
import {
  Attribute,
  ButtonSection,
  MAIN_BUTTON_CLASS,
  Panel,
  QUIET_BUTTON_CLASS,
  Section,
} from "./Sections";

type ClothingFormProps = {
  // earlier brands, offered while typing
  brands: string[];
  // set to edit this piece instead of adding a new one
  saved?: ClothingItem;
  onSaved: () => void;
  onCancel: () => void;
};

export const ClothingForm = ({
  brands,
  saved,
  onSaved,
  onCancel,
}: ClothingFormProps) => {
  // The piece's primary key. Kept across retries, so a second try updates the
  // same row instead of adding another
  const [id] = useState(() => saved?.id ?? crypto.randomUUID());
  const [draft, setDraft] = useState(() => toDraft(saved));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const change = (changed: Partial<ClothingDraft>) =>
    setDraft((now) => ({ ...now, ...changed }));

  const choices = CHOICES[draft.type];
  const input = toInput(id, draft);

  const handleSubmit = () => {
    setError(null);
    if (!input || isPending) return;

    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await (saved ? editItem(input) : addItem(input));
      } catch {
        // Connection dropped or the server crashed. Uncaught, this would
        // unmount the form with everything in it
        setError(
          saved
            ? "couldn't confirm the save. try again."
            : "couldn't confirm the save. try again, it won't add it twice.",
        );
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "failed to save item");
        return;
      }
      // React forgets the transition after an await. Without a new one, the
      // card would show before the saved values arrive, with the old ones in it
      startTransition(onSaved);
    });
  };

  return (
    <Panel>
      <h2 className="text-lg">{saved ? "Edit item" : "New item"}</h2>

      <Section>
        <TextField
          label="name (optional)"
          value={draft.name}
          onChange={(name) => change({ name })}
        />
        <SuggestField
          label="brand (optional)"
          value={draft.brand}
          onChange={(brand) => change({ brand })}
          suggestions={brands}
        />
      </Section>

      <Section>
        <Attribute label="type">
          <ChoiceGroup
            label="type"
            options={CLOTHING_TYPES}
            value={draft.type}
            onChange={(type) => setDraft((now) => changeType(now, type))}
          />
        </Attribute>
        <Attribute label="kind">
          <ChoiceGroup
            label="kind"
            options={choices.kind}
            value={draft.kind}
            onChange={(kind) => change({ kind })}
          />
        </Attribute>
        <Attribute label="colour">
          <ChoiceGroup
            label="colour"
            options={COLOURS}
            value={COLOURS.find((c) => c === draft.colour) ?? null}
            onChange={(colour) => change({ colour })}
            renderMarker={(colour) => <ColourBox colour={colour} />}
          />
        </Attribute>
      </Section>

      <Section>
        {DETAILS.map((detail) => {
          const options = choices[detail];
          if (!options) return null;
          return (
            <Attribute key={detail} label={detail}>
              <ChoiceGroup
                label={detail}
                options={options}
                value={draft[detail]}
                // these are optional, so picking one again clears it
                onChange={(picked) =>
                  change({ [detail]: picked === draft[detail] ? null : picked })
                }
              />
            </Attribute>
          );
        })}
      </Section>

      {error && <p className="text-sm text-[var(--highlight)]">{error}</p>}

      <ButtonSection>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!input || isPending}
          className={MAIN_BUTTON_CLASS}
        >
          {saved ? "save changes" : "add item"}
        </button>
        <button type="button" onClick={onCancel} className={QUIET_BUTTON_CLASS}>
          cancel
        </button>
      </ButtonSection>
    </Panel>
  );
};
