"use client";

import { useState } from "react";
import { TextField } from "./TextField";

type SuggestFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
};

const MAX_SHOWN = 6;

// Free text, with earlier values to pick from
export const SuggestField = ({
  label,
  value,
  onChange,
  suggestions,
}: SuggestFieldProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const query = value.trim().toLowerCase();
  const matches = suggestions
    .filter((s) => s.toLowerCase().includes(query) && s !== value)
    .slice(0, MAX_SHOWN);

  return (
    <div
      className="relative"
      onFocus={() => setIsOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);
      }}
    >
      <TextField
        label={label}
        value={value}
        onChange={(text) => {
          onChange(text);
          setIsOpen(true);
        }}
      />

      {isOpen && matches.length > 0 && (
        <div
          // keeps the focus in the field: Safari doesn't focus a clicked
          // button, so the blur would close the list before the click lands
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-10 mt-1 w-full border border-[var(--divider)] bg-[var(--bg-base)]"
        >
          {matches.map((match) => (
            <button
              key={match}
              type="button"
              onClick={() => {
                onChange(match);
                setIsOpen(false);
              }}
              className="block w-full px-2 py-1 text-left text-sm break-words text-[var(--text-primary)] hover:bg-[var(--divider)]"
            >
              {match}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
