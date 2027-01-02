// The layout the clothing card and its form share, so "edit" swaps each value
// for its options in the same place. Change spacing here, not in either one.

type ChildrenProps = { children: React.ReactNode };

export const Panel = ({ children }: ChildrenProps) => (
  <div className="space-y-4 px-5 py-6">{children}</div>
);

export const Section = ({ children }: ChildrenProps) => (
  <div className="space-y-3 border-t border-[var(--divider)] pt-4">
    {children}
  </div>
);

// Buttons sit closer together than attributes
export const ButtonSection = ({ children }: ChildrenProps) => (
  <div className="border-t border-[var(--divider)] pt-4">{children}</div>
);

type AttributeProps = ChildrenProps & { label: string };

export const Attribute = ({ label, children }: AttributeProps) => (
  <div className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-2">
    <span className="text-xs text-[var(--text-muted)]">{label}</span>
    <div className="min-w-0 text-sm break-words text-[var(--text-primary)]">
      {children}
    </div>
  </div>
);

export const MAIN_BUTTON_CLASS =
  "w-full border border-[var(--divider)] py-2 text-sm text-[var(--text-primary)] disabled:opacity-40 enabled:hover:border-[var(--accent)]";
export const QUIET_BUTTON_CLASS =
  "w-full py-2 text-sm text-[var(--text-muted)] disabled:opacity-40 enabled:hover:text-[var(--accent)]";
