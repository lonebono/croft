// components/ui/ChoiceGroup.tsx
"use client";

type ChoiceGroupProps<T extends string> = {
  options: readonly T[];
  // null while nothing is picked
  value: T | null;
  onChange: (value: T) => void;
  // the options share the full width equally
  fill?: boolean;
  // names the group for screen readers, when a visible label sits beside it
  label?: string;
  // drawn before an option's text
  renderMarker?: (option: T) => React.ReactNode;
};

export const ChoiceGroup = <T extends string>({
  options,
  value,
  onChange,
  fill = false,
  label,
  renderMarker,
}: ChoiceGroupProps<T>) => {
  return (
    <div
      role={label ? "group" : undefined}
      aria-label={label}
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
          {renderMarker?.(option)}
          {option}
        </button>
      ))}
    </div>
  );
};
