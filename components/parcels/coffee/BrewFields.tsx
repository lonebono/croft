import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import type { BrewDraft } from "@/lib/parcels/coffee/drafts";
import { BREW_METHODS, type Bean } from "@/lib/parcels/coffee/types";
import { BeanCombobox } from "./BeanCombobox";
import { BeanFields } from "./BeanFields";
import { NumberStepper } from "./NumberStepper";

type BrewFieldsProps = {
  value: BrewDraft;
  onChange: (change: Partial<BrewDraft>) => void;
  beans: Bean[];
};

export const BrewFields = ({ value, onChange, beans }: BrewFieldsProps) => {
  const { bean } = value;
  // The picker keeps its own text, so it needs the name again when the form
  // switches from cup back to brew
  const beanName =
    bean?.kind === "existing"
      ? beans.find((b) => b.id === bean.id)?.name
      : bean?.name;

  return (
    <>
      <div className="border-t border-[var(--divider)] pt-4">
        <BeanCombobox
          beans={beans}
          initialQuery={beanName}
          onSelect={(picked) =>
            onChange({
              bean: picked ? { kind: "existing", id: picked.id } : null,
            })
          }
          onCreateNew={(draft) => onChange({ bean: { kind: "new", ...draft } })}
        />

        {/* the kind check narrows `bean`, so roaster etc. type-check below */}
        {bean?.kind === "new" && (
          <div className="mt-3 space-y-3 border-l-2 border-[var(--accent)] pl-3">
            <BeanFields
              value={bean}
              onChange={(change) => onChange({ bean: { ...bean, ...change } })}
            />
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-[var(--divider)] pt-4">
        <ChoiceGroup
          options={BREW_METHODS}
          value={value.brewMethod}
          onChange={(brewMethod) => onChange({ brewMethod })}
        />
        <NumberStepper
          placeholder="brew time (s, optional)"
          value={value.brewTimeSeconds}
          onChange={(brewTimeSeconds) => onChange({ brewTimeSeconds })}
          step={5}
        />
        <NumberStepper
          placeholder="dose (g)"
          value={value.doseG}
          onChange={(doseG) => onChange({ doseG })}
          step={0.5}
        />
        <NumberStepper
          placeholder="output (g)"
          value={value.outputG}
          onChange={(outputG) => onChange({ outputG })}
          step={0.5}
        />
      </div>
    </>
  );
};
