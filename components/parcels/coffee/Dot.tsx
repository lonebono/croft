// components/parcels/coffee/Dot.tsx

// " · " between two facts in a row. A space in a monospace font is as wide as
// a letter, which is too loose here. word-spacing narrows it but keeps real
// spaces, so lines still wrap and screen readers still see separate words.
export const Dot = () => <span className="[word-spacing:-0.3em]">{" · "}</span>;
