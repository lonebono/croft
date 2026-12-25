import { formatPair } from "./formatPair";

type RatingGaugeProps = {
  rating: number | null;
  // null when the bean has no brews yet
  average: number | null;
};

const LEVELS = [1, 2, 3, 4, 5];
const AXIS_X = 22;
const BAR_WIDTH = 12;
const BOTTOM = 178;
const STEP = 38;

const yOf = (value: number) => BOTTOM - (value - 1) * STEP;

// Same height as BrewRadar's drawing, so the two line up side by side
export const RatingGauge = ({ rating, average }: RatingGaugeProps) => (
  <svg
    viewBox="0 0 56 204"
    role="img"
    aria-label={`rating ${formatPair(rating, average ?? undefined)}`}
    className="block w-full"
  >
    <text
      x={AXIS_X}
      y={14}
      textAnchor="middle"
      fontSize={11}
      fill="var(--text-muted)"
    >
      rating
    </text>

    <rect
      x={AXIS_X - BAR_WIDTH / 2}
      y={yOf(5)}
      width={BAR_WIDTH}
      height={yOf(1) - yOf(5)}
      fill="none"
      stroke="var(--divider)"
    />
    {LEVELS.map((level) => (
      <g key={level}>
        <line
          x1={AXIS_X - BAR_WIDTH / 2}
          y1={yOf(level)}
          x2={AXIS_X + BAR_WIDTH / 2}
          y2={yOf(level)}
          stroke="var(--divider)"
        />
        <text
          x={AXIS_X + 24}
          y={yOf(level) + 4}
          textAnchor="middle"
          fontSize={11}
          fill="var(--text-muted)"
        >
          {level}
        </text>
      </g>
    ))}

    {/* longer and underneath, so its ends show when the two are equal */}
    {average !== null && (
      <line
        data-testid="average-mark"
        x1={AXIS_X - 14}
        y1={yOf(average)}
        x2={AXIS_X + 14}
        y2={yOf(average)}
        stroke="var(--text-primary)"
        strokeWidth={1}
      />
    )}
    {rating !== null && (
      <line
        data-testid="brew-mark"
        x1={AXIS_X - 9}
        y1={yOf(rating)}
        x2={AXIS_X + 9}
        y2={yOf(rating)}
        stroke="var(--highlight)"
        strokeWidth={3}
      />
    )}
  </svg>
);
