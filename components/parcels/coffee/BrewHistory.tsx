// components/parcels/coffee/BrewHistory.tsx
import { formatBrewedAt, pickTags } from "@/lib/parcels/coffee/format";
import type { Bean, CoffeeLog, Tag } from "@/lib/parcels/coffee/types";

const MAX_TAGS = 3;

type BrewHistoryProps = {
  logs: CoffeeLog[];
  hasMore: boolean;
  beans: Bean[];
  tags: Tag[];
};

export const BrewHistory = ({
  logs,
  hasMore,
  beans,
  tags,
}: BrewHistoryProps) => {
  // logs carry ids only
  const beanNames = new Map(beans.map((bean) => [bean.id, bean.name]));
  const tagNames = new Map(tags.map((tag) => [tag.id, tag.name]));

  return (
    <section>
      <h2 className="mb-3 text-base">History</h2>

      {logs.length === 0 ? (
        <p className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
          no brews yet
        </p>
      ) : (
        <ul>
          {logs.map((log) => {
            const { shown, hiddenCount } = pickTags(
              log.id,
              log.tagIds.flatMap((id) => tagNames.get(id) ?? []),
              MAX_TAGS,
            );

            return (
              <li
                key={log.id}
                className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]"
              >
                <div className="flex justify-between gap-4 text-sm">
                  <span className="min-w-0 break-words text-[var(--text-primary)]">
                    {beanNames.get(log.beanId) ?? "unknown bean"}
                  </span>
                  <span className="text-[var(--highlight)]">
                    {log.rating}/5
                  </span>
                </div>
                <p className="mt-1">
                  {formatBrewedAt(log.brewedAt)} · {log.brewMethod} ·{" "}
                  {log.doseG}g / {log.outputG}g · 1:{log.ratio.toFixed(1)}
                </p>
                {shown.length > 0 && (
                  <p className="mt-1 flex gap-2 text-[var(--accent)]">
                    <span className="truncate">{shown.join(", ")}</span>
                    {hiddenCount > 0 && <span>+{hiddenCount}</span>}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && (
        <p className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
          showing the latest {logs.length}
        </p>
      )}
    </section>
  );
};
