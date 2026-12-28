// components/layout/Header.tsx
import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { SurveyStatus } from "./SurveyStatus";

// Phones: sign out sits beside Croft, so the coordinates and the date have the
// second row to themselves. From md it moves down to the end of that row.
// z-20: the bean picker and tag lists (z-10) slide under it when scrolling.
// If its height changes, update scroll-padding-top in globals.css.
export const Header = () => {
  return (
    <header className="sticky top-0 z-20 grid grid-cols-[auto_1fr] items-baseline gap-y-0.25 border-b border-[var(--divider)] bg-[var(--bg-base)] px-4 py-4 md:grid-cols-[auto_1fr_auto] [@media(max-height:400px)]:py-2">
      <Link
        href="/"
        className="wordmark leading-none w-fit text-2xl font-bold text-[var(--text-primary)]"
      >
        Croft
      </Link>
      <span className="col-start-1 row-start-2 leading-none font-mono text-xs text-[var(--text-muted)]">
        14.6°N 121.0°E
      </span>
      {/* a p around the small text: its taller line gives this row the same
          height with sign out in it (md) or not (phones) */}
      <p className="col-start-2 row-start-2 justify-self-end">
        {/* the page doesn't wait for the date; the space holds the row open */}
        <Suspense fallback={<span className="font-mono text-xs">&nbsp;</span>}>
          <SurveyStatus />
        </Suspense>
      </p>
      <form
        action={signOut}
        className="col-start-2 row-start-1 flex justify-self-end md:col-start-3 md:row-start-2 md:ml-0.5"
      >
        <button
          type="submit"
          className="font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
        >
          sign out
        </button>
      </form>
    </header>
  );
};
