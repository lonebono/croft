"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/errors";
import { recordChange } from "@/lib/last-change/queries";
import { BeanDeletedError } from "./errors";
import {
  deleteBean,
  deleteCoffeeLog,
  getOrCreateBean,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import {
  beanIdSchema,
  logIdSchema,
  newBrewSchema,
  updateBeanSchema,
  type NewBrew,
  type NewBrewInput,
  type UpdateBeanInput,
} from "./schemas";

export type LogBrewResult = { ok: boolean; error: string | null };
export type EditBeanResult = LogBrewResult;
export type DeleteResult = LogBrewResult;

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

// Every successful action ends here, before any redirect(). The date sits in
// the layout, which doesn't re-render on navigation, so the layout has to be
// refreshed; that covers every page under it too.
const finishSave = async (): Promise<void> => {
  await recordChange();
  revalidatePath("/", "layout");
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
    await saveCoffeeLog({ ...log, kind: "brew", beanId }, tagNames);
  } catch (err) {
    // drops the deleted bean from the open form's picker; typed values stay
    if (err instanceof BeanDeletedError) revalidatePath("/coffee/new");
    // Expected failures (DB rejected the write, network) become form errors;
    // anything else is a bug and goes to the error boundary
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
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
    await updateCoffeeLog({ ...log, kind: "brew", beanId }, tagNames);
  } catch (err) {
    if (err instanceof BeanDeletedError) revalidatePath(`/coffee/${log.id}`);
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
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

  await finishSave();
  return { ok: true, error: null };
};

// The deletes return only on failure. On success they redirect from here, not
// from the form: revalidating also refreshes the open page, whose row is gone,
// so it could show "not found" before the form navigates away. `replace` keeps
// the Back button from returning to the deleted page.
// redirect() throws, so it has to stay outside the try.
export const deleteBrew = async (id: string): Promise<DeleteResult> => {
  const parsed = logIdSchema.safeParse(id);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    await deleteCoffeeLog(parsed.data);
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
  redirect("/coffee", RedirectType.replace);
};

export const removeBean = async (id: string): Promise<DeleteResult> => {
  const parsed = beanIdSchema.safeParse(id);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    await deleteBean(parsed.data);
  } catch (err) {
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
  redirect("/coffee", RedirectType.replace);
};
