// components/layout/DashboardGrid.tsx
type DashboardGridProps = {
  finance: React.ReactNode;
  calendar: React.ReactNode;
  wardrobe: React.ReactNode;
  coffee: React.ReactNode;
};

// Phones: calendar, finance, then wardrobe beside coffee. The last row is as
// tall as its content and the first two share the rest of the screen.
// From md: finance top-left, calendar down the right, the pair bottom-left.
// basis-0 and min-h-0 size the grid from the window, not from its content, so
// a short window shrinks the emptier rows first instead of scrolling.
export const DashboardGrid = ({
  finance,
  calendar,
  wardrobe,
  coffee,
}: DashboardGridProps) => {
  return (
    <div className="grid min-h-0 grow basis-0 grid-cols-1 grid-rows-[1fr_1fr_auto] gap-px bg-[var(--divider)] md:grid-cols-2 md:grid-rows-[1fr_1fr]">
      <div className="bg-[var(--bg-base)] md:col-start-2 md:row-span-2 md:row-start-1">
        {calendar}
      </div>
      <div className="bg-[var(--bg-base)] md:col-start-1 md:row-start-1">
        {finance}
      </div>
      <div className="grid grid-cols-2 gap-px bg-[var(--divider)] md:col-start-1 md:row-start-2">
        <div className="bg-[var(--bg-base)]">{wardrobe}</div>
        <div className="bg-[var(--bg-base)]">{coffee}</div>
      </div>
    </div>
  );
};
