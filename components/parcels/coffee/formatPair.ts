// For screen readers: the charts print no numbers, as the shapes show them.
// "4 / 3.6" is this brew, then the bean's average; "-" is a cleared score.
export const formatPair = (
  score: number | null,
  average: number | undefined,
): string => {
  const own = score ?? "-";
  return average === undefined ? `${own}` : `${own} / ${average.toFixed(1)}`;
};
