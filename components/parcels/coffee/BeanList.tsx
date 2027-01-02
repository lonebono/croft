import Link from "next/link";
// components/parcels/coffee/BeanList.tsx
import { Dot } from "@/components/ui/Dot";
import type { Bean, BeanAggregate } from "@/lib/parcels/coffee/types";

type BeanListProps = {
  beans: Bean[];
  aggregates: BeanAggregate[];
};

export const BeanList = ({ beans, aggregates }: BeanListProps) => {
  const aggregateByBean = new Map(aggregates.map((a) => [a.beanId, a]));

  return (
    <section>
      <h2 className="mb-3 text-base">Beans</h2>

      {beans.length === 0 ? (
        <p className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]">
          no beans yet
        </p>
      ) : (
        <ul>
          {beans.map((bean) => {
            // undefined until the bean has a brew
            const aggregate = aggregateByBean.get(bean.id);

            return (
              <li key={bean.id}>
                <Link
                  href={`/coffee/beans/${bean.id}`}
                  className="block border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)] hover:border-[var(--accent)] hover:bg-[var(--bg-raised)]"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 break-words text-sm text-[var(--text-primary)]">
                      {bean.name}
                    </span>
                    <span className="shrink-0">
                      {aggregate ? (
                        <>
                          {aggregate.brewCount}{" "}
                          {aggregate.brewCount === 1 ? "brew" : "brews"}
                          <Dot />
                          <span className="text-[var(--highlight)]">
                            avg {aggregate.rating.toFixed(1)}
                          </span>
                        </>
                      ) : (
                        "no brews yet"
                      )}
                    </span>
                  </div>
                  <p className="mt-1">
                    {bean.roaster}
                    <Dot />
                    {bean.roastProfile}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
