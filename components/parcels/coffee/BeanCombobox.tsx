// components/parcels/coffee/BeanCombobox.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { Bean, BeanOriginType, RoastProfile } from "@/lib/parcels/coffee/types";

type BeanComboboxProps = {
  beans: Bean[];
  initialQuery?: string;
  onSelect: (bean: Bean | null) => void;
  onCreateNew: (draft: {
    name: string;
    roaster: string;
    originType: BeanOriginType;
    roastProfile: RoastProfile;
  }) => void;
};

export const BeanCombobox = ({
  beans,
  initialQuery = "",
  onSelect,
  onCreateNew,
}: BeanComboboxProps) => {
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const matches = beans.filter(
    (bean) =>
      bean.name.toLowerCase().includes(normalizedQuery) ||
      bean.roaster.toLowerCase().includes(normalizedQuery),
  );

  // Offered even when the name exists: the same bean can come from another
  // roaster or in another roast. An exact repeat reuses the existing row
  // (getOrCreateBean)
  const showCreateOption = normalizedQuery.length > 0;

  const handleSelect = (bean: Bean) => {
    setQuery(bean.name);
    setIsOpen(false);
    onSelect(bean);
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          onSelect(null);
        }}
        onFocus={() => setIsOpen(true)}
        placeholder="bean name"
        className="w-full border-0 border-b border-[var(--divider)] bg-transparent py-1 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
      />

      {isOpen && (query.length > 0 || matches.length > 0) && (
        <div className="absolute z-10 mt-1 w-full border border-[var(--divider)] bg-[var(--bg-base)]">
          {matches.map((bean) => (
            <button
              key={bean.id}
              type="button"
              onClick={() => handleSelect(bean)}
              className="block w-full px-2 py-1 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--divider)]"
            >
              {bean.name} · {bean.roaster} · {bean.roastProfile}
            </button>
          ))}

          {showCreateOption && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onCreateNew({
                  name: query.trim(),
                  roaster: "",
                  originType: "single-origin",
                  roastProfile: "medium",
                });
              }}
              className="block w-full border-t border-[var(--divider)] px-2 py-1 text-left text-sm text-[var(--highlight)]"
            >
              + create &quot;{query.trim()}&quot;
            </button>
          )}
        </div>
      )}
    </div>
  );
};
