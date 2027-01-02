import { SuggestField } from "@/components/ui/SuggestField";
import type { CupDraft } from "@/lib/parcels/coffee/drafts";
import type { CupSuggestions } from "@/lib/parcels/coffee/types";
import { DayStepper } from "./DayStepper";
import { NumberStepper } from "./NumberStepper";

type CupFieldsProps = {
  value: CupDraft;
  onChange: (change: Partial<CupDraft>) => void;
  suggestions: CupSuggestions;
  today: string;
};

export const CupFields = ({
  value,
  onChange,
  suggestions,
  today,
}: CupFieldsProps) => (
  <>
    <div className="space-y-3 border-t border-[var(--divider)] pt-4">
      <SuggestField
        label="shop"
        value={value.shop}
        onChange={(shop) => onChange({ shop })}
        suggestions={suggestions.shops}
      />
      <SuggestField
        label="drink"
        value={value.drink}
        // newLogSchema lowercases too; doing it here shows what will be saved
        onChange={(drink) => onChange({ drink: drink.toLowerCase() })}
        suggestions={suggestions.drinks}
      />
    </div>

    <div className="space-y-3 border-t border-[var(--divider)] pt-4">
      <NumberStepper
        placeholder="price (optional)"
        value={value.price}
        onChange={(price) => onChange({ price })}
        step={5}
      />
      <DayStepper
        value={value.day}
        today={today}
        onChange={(day) => onChange({ day })}
      />
    </div>
  </>
);
