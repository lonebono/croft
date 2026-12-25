"use server";

import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import {
  getOrCreateBean,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import {
  newBrewSchema,
  updateBeanSchema,
  type NewBrew,
  type NewBrewInput,
  type UpdateBeanInput,
} from "./schemas";

export type LogBrewResult = { ok: boolean; error: string | null };
export type EditBeanResult = LogBrewResult;

// Not exported: every export of a "use server" file is a public endpoint
const resolveBeanId = async (bean: NewBrew["bean"]): Promise<string> => {
  if (bean.kind === "existing") return bean.id;
  const { id } = await getOrCreateBean({
    name: bean.name,
    roaster: bean.roaster,
    originType: bean.originType,
    roastProfile: bean.roastProfile,
  });
  return id;
};

// The `input` type checks the form at compile time only. A Server Action is a
// public POST endpoint, so anything can arrive here: safeParse is the real gate.
export const logBrew = async (input: NewBrewInput): Promise<LogBrewResult> => {
  const parsed = newBrewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { bean, tagNames, ...log } = parsed.data;

  try {
    const beanId = await resolveBeanId(bean);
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

// Same input as logBrew; here `id` is the brew being edited
export const updateBrew = async (
  input: NewBrewInput,
): Promise<LogBrewResult> => {
  const parsed = newBrewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { bean, tagNames, ...log } = parsed.data;

  try {
    const beanId = await resolveBeanId(bean);
    await updateCoffeeLog({ ...log, beanId }, tagNames);
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  revalidatePath(`/coffee/${log.id}`);
  return { ok: true, error: null };
};

export const editBean = async (
  input: UpdateBeanInput,
): Promise<EditBeanResult> => {
  const parsed = updateBeanSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { id, ...bean } = parsed.data;

  try {
    await updateBean(id, bean);
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  // every brew page and bean page: a brew page shows its bean's name
  revalidatePath("/coffee/[id]", "page");
  revalidatePath("/coffee/beans/[id]", "page");
  return { ok: true, error: null };
};
