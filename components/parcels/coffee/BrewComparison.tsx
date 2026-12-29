import type { BeanAggregate, MetricScores } from "@/lib/parcels/coffee/types";
import { ScoreCharts } from "./ScoreCharts";

type BrewComparisonProps = {
  scores: MetricScores<number | null>;
  rating: number | null;
  // undefined when the bean has no brews yet
  aggregate: BeanAggregate | undefined;
};

export const BrewComparison = ({
  scores,
  rating,
  aggregate,
}: BrewComparisonProps) => (
  <ScoreCharts
    scores={scores}
    rating={rating}
    average={aggregate ?? null}
    legend="this brew"
  >
    {aggregate ? (
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-4 border border-[var(--text-primary)] bg-[var(--text-muted)]/35" />
        bean average, {aggregate.brewCount}{" "}
        {aggregate.brewCount === 1 ? "brew" : "brews"}
      </span>
    ) : (
      <span>no bean average yet</span>
    )}
  </ScoreCharts>
);
