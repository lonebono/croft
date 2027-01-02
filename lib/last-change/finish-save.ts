import { revalidatePath } from "next/cache";
import { recordChange } from "./queries";

// Every successful save action ends here, whatever the parcel, before any
// redirect(). The date sits in the layout, which doesn't re-render on
// navigation, so the layout has to be refreshed; that covers every page under
// it too.
// Not a "use server" file: its exports would be public endpoints.
export const finishSave = async (): Promise<void> => {
  await recordChange();
  revalidatePath("/", "layout");
};
