"use client";

import { DeleteControl } from "@/components/ui/DeleteControl";
import { describeLaundry } from "@/lib/parcels/wardrobe/format";
import { DETAILS, type ClothingItem } from "@/lib/parcels/wardrobe/types";
import { ColourBox } from "./ColourBox";
import {
  Attribute,
  ButtonSection,
  MAIN_BUTTON_CLASS,
  Panel,
  QUIET_BUTTON_CLASS,
  Section,
} from "./Sections";

type ClothingCardProps = {
  item: ClothingItem;
  // manilaDayNumber, from the server
  today: number;
  isPending: boolean;
  error: string | null;
  onEdit: () => void;
  onSend: () => void;
  onBringBack: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export const ClothingCard = ({
  item,
  today,
  isPending,
  error,
  onEdit,
  onSend,
  onBringBack,
  onDelete,
  onClose,
}: ClothingCardProps) => {
  const details = DETAILS.filter((detail) => item[detail] !== null);

  return (
    <Panel>
      <div>
        <h2 className="text-lg break-words">{item.name}</h2>
        {item.awaySince && (
          <p className="mt-1 text-xs text-[var(--highlight)]">
            {describeLaundry(item.awaySince, today)}
          </p>
        )}
      </div>

      {item.brand && (
        <Section>
          <Attribute label="brand">{item.brand}</Attribute>
        </Section>
      )}

      <Section>
        <Attribute label="type">{item.type}</Attribute>
        <Attribute label="kind">{item.kind}</Attribute>
        <Attribute label="colour">
          <ColourBox colour={item.colour} />
          {item.colour}
        </Attribute>
      </Section>

      {details.length > 0 && (
        <Section>
          {details.map((detail) => (
            <Attribute key={detail} label={detail}>
              {item[detail]}
            </Attribute>
          ))}
        </Section>
      )}

      {error && <p className="text-sm text-[var(--highlight)]">{error}</p>}

      <ButtonSection>
        <button
          type="button"
          onClick={onEdit}
          disabled={isPending}
          className={MAIN_BUTTON_CLASS}
        >
          edit
        </button>
        <button
          type="button"
          onClick={item.awaySince ? onBringBack : onSend}
          disabled={isPending}
          className={QUIET_BUTTON_CLASS}
        >
          {item.awaySince ? "bring back" : "send to laundry"}
        </button>
        <button type="button" onClick={onClose} className={QUIET_BUTTON_CLASS}>
          close
        </button>
      </ButtonSection>

      <DeleteControl
        label="delete item"
        question="delete this item for good?"
        disabled={isPending}
        onDelete={onDelete}
      />
    </Panel>
  );
};
