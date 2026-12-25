// components/parcels/coffee/BeanList.tsx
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
              <li
                key={bean.id}
                className="border-t border-[var(--divider)] py-3 text-xs text-[var(--text-muted)]"
              >
                <div className="flex justify-between gap-4 text-sm">
                  <span className="min-w-0 break-words text-[var(--text-primary)]">
                    {bean.name}
                  </span>
                  {aggregate && (
                    <span className="text-[var(--highlight)]">
                      {aggregate.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <p className="mt-1">
                  {bean.roaster} · {bean.roastProfile}
                </p>
                <p className="mt-1">
                  {aggregate
                    ? `${aggregate.brewCount} ${aggregate.brewCount === 1 ? "brew" : "brews"}`
                    : "no brews yet"}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
