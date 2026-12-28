import { createClient } from "@/lib/supabase/server";
import { LastChangeReadError, LastChangeWriteError } from "./errors";

// One row, whose id is always true (see the migration)
const LAST_CHANGE = "last_change";

export const getLastChange = async (): Promise<string> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(LAST_CHANGE)
    .select("changed_at")
    .single();

  if (error) throw new LastChangeReadError(error.message);
  return data.changed_at;
};

// Every save action calls this after its own write succeeds, whatever the
// parcel. Never throws: the data is already saved by then, so a failure here
// must not look like a failed save. The header just keeps the older date.
export const recordChange = async (): Promise<void> => {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from(LAST_CHANGE)
      .update({ changed_at: new Date().toISOString() })
      .eq("id", true)
      .select("id")
      .maybeSingle();

    if (error) throw new LastChangeWriteError(error.message);
    // RLS refuses an update by matching no rows, without an error
    if (!data) throw new LastChangeWriteError("no row updated");
  } catch (err) {
    console.error(err);
  }
};
