import {
  Droplet,
  Flower,
  Hourglass,
  Leaf,
  Weight,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { METRICS, type MetricScores } from "@/lib/parcels/coffee/types";
import { formatPair } from "./formatPair";

type BrewRadarProps = {
  scores: MetricScores<number | null>;
  // null when the bean has no brews yet
  average: MetricScores<number> | null;
  // icons take less room than words, for the dashboard tile
  labels?: "words" | "icons";
};

const METRIC_ICONS: MetricScores<LucideIcon> = {
  acidity: Droplet,
  sweetness: Leaf,
  body: Weight,
  aroma: Wind,
  fragrance: Flower,
  aftertaste: Hourglass,
};

const MAX = 5;
const LEVELS = [1, 2, 3, 4, 5];
// wide enough for "aftertaste", the longest label
const WIDTH = 296;
const HEIGHT = 204;
const CENTER = { x: WIDTH / 2, y: 102 };
const RADIUS = 76;
const LABEL_GAP = 12;
const ICON_SIZE = 20;
const ICON_GAP = 18;

const VIEW_BOXES = {
  words: `0 0 ${WIDTH} ${HEIGHT}`,
  // the same drawing, cropped to where the icons end
  icons: "58 -1 180 205",
};

// First axis points straight up, the rest follow clockwise
const angleOf = (index: number) =>
  -Math.PI / 2 + (index * 2 * Math.PI) / METRICS.length;

const pointAt = (index: number, distance: number) => ({
  x: CENTER.x + Math.cos(angleOf(index)) * distance,
  y: CENTER.y + Math.sin(angleOf(index)) * distance,
});

// A cleared score sits at the center until it is set
const toPoints = (valueOf: (index: number) => number | null) =>
  METRICS.map((_, index) => {
    const { x, y } = pointAt(index, ((valueOf(index) ?? 0) / MAX) * RADIUS);
    // rounded: the server and the browser can differ in the last decimals
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");

const labelPlacement = (index: number) => {
  const { x, y } = pointAt(index, RADIUS + LABEL_GAP);
  const side = Math.round(Math.cos(angleOf(index)) * 100);
  if (side === 0) {
    const isTop = y < CENTER.y;
    return { x, y: isTop ? y : y + 8, anchor: "middle" } as const;
  }
  return { x, y: y + 4, anchor: side > 0 ? "start" : "end" } as const;
};

export const BrewRadar = ({
  scores,
  average,
  labels = "words",
}: BrewRadarProps) => (
  <svg
    viewBox={VIEW_BOXES[labels]}
    // icons: any spare room goes above and to the left, for a corner spot
    preserveAspectRatio={labels === "icons" ? "xMaxYMax" : undefined}
    role="img"
    aria-label={METRICS.map(
      (metric) => `${metric} ${formatPair(scores[metric], average?.[metric])}`,
    ).join(", ")}
    className={labels === "icons" ? "block h-full w-full" : "block w-full"}
  >
    {LEVELS.map((level) => (
      <polygon
        key={level}
        points={toPoints(() => level)}
        fill="none"
        stroke="var(--divider)"
      />
    ))}
    {METRICS.map((metric, index) => {
      const end = pointAt(index, RADIUS);
      return (
        <line
          key={metric}
          x1={CENTER.x}
          y1={CENTER.y}
          x2={end.x.toFixed(2)}
          y2={end.y.toFixed(2)}
          stroke="var(--divider)"
        />
      );
    })}

    {average && (
      <polygon
        data-testid="average-shape"
        points={toPoints((index) => average[METRICS[index]])}
        fill="var(--text-muted)"
        fillOpacity={0.35}
        stroke="var(--text-primary)"
        strokeWidth={1}
      />
    )}
    {/* last, so its line stays pure copper where the two shapes match: a light
        line over it blends into a color that is neither */}
    <polygon
      data-testid="brew-shape"
      points={toPoints((index) => scores[METRICS[index]])}
      fill="var(--highlight)"
      fillOpacity={0.25}
      stroke="var(--highlight)"
      strokeWidth={1.5}
    />

    {METRICS.map((metric, index) => {
      if (labels === "icons") {
        const Icon = METRIC_ICONS[metric];
        const { x, y } = pointAt(index, RADIUS + ICON_GAP);
        return (
          <Icon
            key={metric}
            x={(x - ICON_SIZE / 2).toFixed(2)}
            y={(y - ICON_SIZE / 2).toFixed(2)}
            size={ICON_SIZE}
            strokeWidth={1.5}
            color="var(--text-muted)"
          />
        );
      }

      const { x, y, anchor } = labelPlacement(index);
      return (
        <text
          key={metric}
          x={x.toFixed(2)}
          y={y.toFixed(2)}
          textAnchor={anchor}
          fontSize={11}
          fill="var(--text-muted)"
        >
          {metric}
        </text>
      );
    })}
  </svg>
);
