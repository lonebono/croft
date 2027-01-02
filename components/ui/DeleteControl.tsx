"use client";

import { useState } from "react";

type DeleteControlProps = {
  label: string;
  question: string;
  disabled: boolean;
  onDelete: () => void;
};

export const DeleteControl = ({
  label,
  question,
  disabled,
  onDelete,
}: DeleteControlProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const [wasKept, setWasKept] = useState(false);

  // autoFocus below: the clicked button is replaced, so without it keyboard
  // focus would fall back to the top of the page
  if (!isAsking) {
    return (
      <div className="border-t border-[var(--divider)] pt-4">
        <button
          type="button"
          autoFocus={wasKept}
          onClick={() => setIsAsking(true)}
          disabled={disabled}
          className="w-full py-2 text-sm text-[var(--text-muted)] disabled:opacity-40 enabled:hover:text-[var(--highlight)]"
        >
          {label}
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-[var(--divider)] pt-4">
      {/* takes the first button's place, so a double click hits only text */}
      <p className="py-2 text-center text-sm text-[var(--text-primary)]">
        {question}
      </p>
      <button
        type="button"
        autoFocus
        onClick={() => {
          setIsAsking(false);
          setWasKept(true);
        }}
        disabled={disabled}
        className="w-full py-2 text-sm text-[var(--text-muted)] disabled:opacity-40 enabled:hover:text-[var(--accent)]"
      >
        keep
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={disabled}
        className="w-full border border-[var(--divider)] py-2 text-sm text-[var(--highlight)] disabled:opacity-40 enabled:hover:border-[var(--highlight)]"
      >
        delete
      </button>
    </div>
  );
};
