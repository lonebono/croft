"use server";

import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { getOrCreateBean, saveCoffeeLog } from "./queries";
import { newBrewSchema, type NewBrewInput } from "./schemas";

export type LogBrewResult = { ok: boolean; error: string | null };

// The `input` type checks the form at compile time only. A Server Action is a
// public POST endpoint, so anything can arrive here: safeParse is the real gate.
export const logBrew = async (input: NewBrewInput): Promise<LogBrewResult> => {
  const parsed = newBrewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { bean, tagNames, ...log } = parsed.data;

  try {
    const beanId =
      bean.kind === "existing"
        ? bean.id
        : (
            await getOrCreateBean({
              name: bean.name,
              roaster: bean.roaster,
              originType: bean.originType,
              roastProfile: bean.roastProfile,
            })
          ).id;

    await saveCoffeeLog({ ...log, beanId }, tagNames);
  } catch (err) {
    // Expected failures (DB rejected the write, network) become form errors;
    // anything else is a bug and goes to the error boundary
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  // The list shows the new brew; the form offers its new bean and tags
  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  return { ok: true, error: null };
};
