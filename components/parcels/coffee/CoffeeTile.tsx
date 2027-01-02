// components/parcels/coffee/CoffeeTile.tsx
import Link from "next/link";
import { Target } from "lucide-react";
import {
  DashboardTile,
  TILE_LINK_CLASS,
  TILE_PADDING,
} from "@/components/layout/DashboardTile";
import { Dot } from "@/components/ui/Dot";
import { formatDateTime, formatDay } from "@/lib/format";
import { formatPrice } from "@/lib/parcels/coffee/format";
import type { CoffeeLog, CoffeeOfTheDay } from "@/lib/parcels/coffee/types";
import { BrewRadar } from "./BrewRadar";

type CoffeeTileProps = {
  // null when nothing is logged, "unavailable" when reading failed
  coffee: CoffeeOfTheDay | null | "unavailable";
};

export const CoffeeTile = ({ coffee }: CoffeeTileProps) => (
  <DashboardTile title="Coffee" href="/coffee">
    {coffee === null || coffee === "unavailable" ? (
      <p className={`text-xs text-[var(--text-muted)] ${TILE_PADDING}`}>
        {coffee === null ? "nothing logged yet" : "couldn't load this"}
      </p>
    ) : (
      <LogLink {...describe(coffee)} />
    )}
  </DashboardTile>
);

type LogLinkProps = {
  log: CoffeeLog;
  name: string;
  // above the radar on narrow tiles, where there is room for longer text
  about: React.ReactNode;
  // beside the radar, so short lines only
  measures: React.ReactNode;
};

const describe = (coffee: CoffeeOfTheDay): LogLinkProps => {
  if (coffee.bean === null) {
    const { log } = coffee;
    return {
      log,
      name: log.shop,
      about: (
        <>
          <p className="line-clamp-2 break-words">{log.drink}</p>
          <p>{formatDay(log.brewedAt)}</p>
        </>
      ),
      measures: log.price !== null && <p>{formatPrice(log.price)}</p>,
    };
  }

  const { log, bean } = coffee;
  return {
    log,
    name: bean.name,
    about: (
      <>
        <p>
          <span className="whitespace-nowrap lg:block">
            {bean.roastProfile}
          </span>
          <span className="lg:hidden">
            <Dot />
          </span>
          <span className="whitespace-nowrap lg:block lg:pt-1">
            {bean.originType}
          </span>
        </p>
        <p>{formatDateTime(log.brewedAt)}</p>
      </>
    ),
    measures: (
      <>
        {/* narrower spaces around the slash, like Dot */}
        <p className="[word-spacing:-0.3em]">
          {log.doseG}g / {log.outputG}g
        </p>
        <p>1:{log.ratio.toFixed(1)}</p>
      </>
    ),
  };
};

const LogLink = ({ log, name, about, measures }: LogLinkProps) => (
  <Link
    href={`/coffee/${log.id}`}
    className={`flex flex-1 flex-col text-xs text-[var(--text-muted)] ${TILE_LINK_CLASS}`}
  >
    <div className="flex items-baseline justify-between gap-2">
      <span className="line-clamp-3 min-w-0 text-sm break-words text-[var(--text-primary)] [@media(max-height:400px)]:line-clamp-2">
        {name}
      </span>
      <span className="flex shrink-0 items-baseline gap-1 text-sm text-[var(--highlight)]">
        {/* centered on its own, so the number sets the baseline */}
        <Target size={14} strokeWidth={1.5} className="self-center" />
        <span className="sr-only">rating</span>
        {log.rating}
      </span>
    </div>
    {/* The radar stays in the bottom right corner. Narrow tiles have room for
        only the short lines beside it, wide ones (lg) for all of them.
        Its smallest height and the two-line name above keep a sideways phone
        (667x375) from scrolling. */}
    <div className="mt-1 grid flex-1 grid-cols-[minmax(0,1fr)_5rem] grid-rows-[auto_1fr] gap-x-1 gap-y-1 lg:gap-x-2 lg:grid-cols-[minmax(6.5rem,1fr)_minmax(0,11rem)]">
      <div className="col-span-2 space-y-1 lg:col-span-1">{about}</div>
      <div className="space-y-1">{measures}</div>
      {/* absolute, so the drawing's own size never makes the tile taller */}
      <div className="relative col-start-2 row-start-2 h-[clamp(3.25rem,14dvh,5.75rem)] self-end lg:row-span-2 lg:row-start-1 lg:h-full lg:max-h-52">
        <div className="absolute inset-0">
          <BrewRadar scores={log} average={null} labels="icons" />
        </div>
      </div>
    </div>
  </Link>
);
