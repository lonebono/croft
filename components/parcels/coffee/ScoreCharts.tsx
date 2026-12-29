import type { MetricScores } from "@/lib/parcels/coffee/types";
import { BrewRadar } from "./BrewRadar";
import { RatingGauge } from "./RatingGauge";

type ScoreChartsProps = {
  scores: MetricScores<number | null>;
  rating: number | null;
  average: (MetricScores<number> & { rating: number }) | null;
  // names the copper shape
  legend: string;
  // more legend, after it
  children?: React.ReactNode;
};

// Rating stays off the radar: the six axes measure intensity, not quality
export const ScoreCharts = ({
  scores,
  rating,
  average,
  legend,
  children,
}: ScoreChartsProps) => (
  <div>
    {/* the two drawings' widths, so both are drawn at one scale */}
    <div className="grid grid-cols-[296fr_56fr]">
      <BrewRadar scores={scores} average={average} />
      <RatingGauge rating={rating} average={average?.rating ?? null} />
    </div>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-4 bg-[var(--highlight)]" />
        {legend}
      </span>
      {children}
    </div>
  </div>
);
