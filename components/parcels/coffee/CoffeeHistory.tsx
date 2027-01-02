// components/parcels/coffee/CoffeeHistory.tsx
import Link from "next/link";
import { Dot } from "@/components/ui/Dot";
import { formatDateTime, formatDay } from "@/lib/format";
import { formatPrice, pickTags } from "@/lib/parcels/coffee/format";
import type { Bean, CoffeeLog, Tag } from "@/lib/parcels/coffee/types";

const MAX_TAGS = 3;

type CoffeeHistoryProps = {
  logs: CoffeeLog[];
  hasMore: boolean;
  beans: Bean[];
  tags: Tag[];
};

export const CoffeeHistory = ({
  logs,
  hasMore,
  beans,
  tags,
}: CoffeeHistoryProps) => {
  // logs carry ids only
  const beanNames = new Map(beans.map((bean) => [bean.id, bean.name]));
  const tagNames = new Map(tags.map((tag) => [tag.id, tag.name]));

  return (
    <section>
      <h2 className="mb-3 text-base">History</h2>

      {logs.length === 0 ? (
        <p className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
          nothing logged yet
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
              <li key={log.id}>
                <Link
                  href={`/coffee/${log.id}`}
                  className="block border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)] hover:border-[var(--accent)] hover:bg-[var(--bg-raised)]"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 break-words text-sm text-[var(--text-primary)]">
                      {log.kind === "brew"
                        ? (beanNames.get(log.beanId) ?? "unknown bean")
                        : log.shop}
                    </span>
                    {/* a drink is free text, so it may wrap; a method never does */}
                    <span
                      className={
                        log.kind === "brew"
                          ? "shrink-0"
                          : "min-w-0 text-right break-words"
                      }
                    >
                      {log.kind === "brew" ? log.brewMethod : log.drink}
                      <Dot />
                      <span className="text-[var(--highlight)]">
                        {log.rating}/5
                      </span>
                    </span>
                  </div>
                  {log.kind === "brew" ? (
                    <p className="mt-1">
                      {formatDateTime(log.brewedAt)}
                      <Dot />
                      <span className="[word-spacing:-0.3em]">
                        {log.doseG}g / {log.outputG}g
                      </span>
                      <Dot />
                      1:{log.ratio.toFixed(1)}
                    </p>
                  ) : (
                    <p className="mt-1">
                      {formatDay(log.brewedAt)}
                      {log.price !== null && (
                        <>
                          <Dot />
                          {formatPrice(log.price)}
                        </>
                      )}
                    </p>
                  )}
                  {shown.length > 0 && (
                    <p className="mt-1 flex text-[var(--accent)]">
                      {/* separate spans: long tags get cut off, the count never */}
                      <span className="truncate">{shown.join(", ")}</span>
                      {hiddenCount > 0 && (
                        <span className="shrink-0">, +{hiddenCount}</span>
                      )}
                    </p>
                  )}
                </Link>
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
