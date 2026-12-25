import type { BeanAggregate, MetricScores } from "@/lib/parcels/coffee/types";
import { BrewRadar } from "./BrewRadar";
import { RatingGauge } from "./RatingGauge";

type BrewComparisonProps = {
  scores: MetricScores<number | null>;
  rating: number | null;
  // undefined when the bean has no brews yet
  aggregate: BeanAggregate | undefined;
};

// Rating stays off the radar: the six axes measure intensity, not quality
export const BrewComparison = ({
  scores,
  rating,
  aggregate,
}: BrewComparisonProps) => (
  <div>
    {/* the two drawings' widths, so both are drawn at one scale */}
    <div className="grid grid-cols-[296fr_56fr]">
      <BrewRadar scores={scores} average={aggregate ?? null} />
      <RatingGauge rating={rating} average={aggregate?.rating ?? null} />
    </div>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-4 bg-[var(--highlight)]" />
        this brew
      </span>
      {aggregate ? (
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-4 border border-[var(--text-primary)] bg-[var(--text-muted)]/35" />
          bean average, {aggregate.brewCount}{" "}
          {aggregate.brewCount === 1 ? "brew" : "brews"}
        </span>
      ) : (
        <span>no bean average yet</span>
      )}
    </div>
  </div>
);
