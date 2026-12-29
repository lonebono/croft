// components/parcels/coffee/ChoiceGroup.tsx
"use client";

type ChoiceGroupProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  // the options share the full width equally
  fill?: boolean;
};

export const ChoiceGroup = <T extends string>({
  options,
  value,
  onChange,
  fill = false,
}: ChoiceGroupProps<T>) => {
  return (
    <div
      className={
        fill ? "grid auto-cols-fr grid-flow-col gap-2" : "flex flex-wrap gap-2"
      }
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={option === value}
          className={`border px-2 py-1 text-xs ${
            option === value
              ? "border-[var(--accent)] text-[var(--accent)]"
              : "border-[var(--divider)] text-[var(--text-muted)]"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
};
