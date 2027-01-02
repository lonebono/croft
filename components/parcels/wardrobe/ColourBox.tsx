type ColourBoxProps = { colour: string };

// Always beside the colour's name, so screen readers skip it. The border makes
// black and charcoal visible on the dark background.
export const ColourBox = ({ colour }: ColourBoxProps) => (
  <span
    aria-hidden
    className="mr-1.5 inline-block h-2.5 w-2.5 border border-[var(--text-muted)]/50"
    // "light blue" is --cloth-light-blue
    style={{ backgroundColor: `var(--cloth-${colour.replaceAll(" ", "-")})` }}
  />
);
