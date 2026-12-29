// app/(app)/coffee/page.tsx
import Link from "next/link";
import { RefreshOnReturn } from "@/components/layout/RefreshOnReturn";
import { BeanList } from "@/components/parcels/coffee/BeanList";
import { CoffeeHistory } from "@/components/parcels/coffee/CoffeeHistory";
import {
  getAllBeanAggregates,
  getAllBeans,
  getAllTags,
  getRecentCoffeeLogs,
} from "@/lib/parcels/coffee/queries";

const HISTORY_LIMIT = 20;

export default async function CoffeePage() {
  const [{ logs, hasMore }, beans, aggregates, tags] = await Promise.all([
    getRecentCoffeeLogs(HISTORY_LIMIT),
    getAllBeans(),
    getAllBeanAggregates(),
    getAllTags(),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <RefreshOnReturn />
      <div className="mb-8 flex items-baseline justify-between">
        <h1 className="text-lg">Coffee</h1>
        <Link
          href="/coffee/new"
          className="border border-[var(--divider)] px-3 py-1 text-sm text-[var(--accent)] hover:border-[var(--accent)] hover:bg-[var(--bg-raised)]"
        >
          log brew
        </Link>
      </div>

      {/* history first in the markup, so it is also first on phones */}
      <div className="grid grid-cols-1 gap-10 md:grid-cols-[2fr_1fr]">
        <CoffeeHistory
          logs={logs}
          hasMore={hasMore}
          beans={beans}
          tags={tags}
        />
        <BeanList beans={beans} aggregates={aggregates} />
      </div>
    </main>
  );
}
