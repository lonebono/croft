// components/layout/DashboardTile.tsx
import Link from "next/link";

// For any link area inside a tile. The border is always there, only
// see-through, so nothing moves when it turns straw. The border and padding
// together equal TILE_PADDING.
export const TILE_LINK_CLASS =
  "border border-transparent px-[15px] py-[11px] outline-none hover:border-[var(--accent)] hover:bg-[var(--bg-raised)] focus-visible:border-[var(--accent)] focus-visible:bg-[var(--bg-raised)]";

// Less above and below than at the sides: the line height adds the rest, so
// text looks evenly spaced all round
export const TILE_PADDING = "px-4 py-3";

type DashboardTileProps = {
  title: string;
  // the parcel's page, once it has one
  href?: string;
  // brings its own padding, so a link in it can reach the tile's edge
  children?: React.ReactNode;
};

export const DashboardTile = ({
  title,
  href,
  children,
}: DashboardTileProps) => {
  const heading = <h2 className="text-base">{title}</h2>;

  return (
    <section className="flex h-full flex-col">
      {href ? (
        <Link href={href} className={`block ${TILE_LINK_CLASS}`}>
          {heading}
        </Link>
      ) : (
        <div className={TILE_PADDING}>{heading}</div>
      )}
      {children}
    </section>
  );
};
