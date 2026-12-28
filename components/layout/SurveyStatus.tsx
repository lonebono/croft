import { AppError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { getLastChange } from "@/lib/last-change/queries";

// A failed read costs only the date, not the page. Anything that isn't an
// AppError is a bug (or Next's own signal) and still throws.
const loadStatus = async (): Promise<string> => {
  try {
    return `surveyed ${formatDateTime(await getLastChange())}`;
  } catch (err) {
    if (!(err instanceof AppError)) throw err;
    console.error(err);
    return "survey unavailable";
  }
};

// When any data in Croft was last added, edited or deleted
export const SurveyStatus = async () => {
  const status = await loadStatus();

  return (
    <span className="font-mono text-xs text-[var(--status-surveyed)]">
      {status}
      <span className="hidden md:inline"> |</span>
    </span>
  );
};
