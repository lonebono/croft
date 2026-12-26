"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/errors";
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
    // drops the deleted bean from the open form's picker; typed values stay
    if (err instanceof BeanDeletedError) revalidatePath("/coffee/new");
    // Expected failures (DB rejected the write, network) become form errors;
    // anything else is a bug and goes to the error boundary
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  // The dashboard's pick depends on how many brews there are
  revalidatePath("/");
  // The list shows the new brew; the form offers its new bean and tags
  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  // every brew page: each shows its bean's average
  revalidatePath("/coffee/[id]", "page");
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
    if (err instanceof BeanDeletedError) revalidatePath(`/coffee/${log.id}`);
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  revalidatePath("/");
  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  revalidatePath("/coffee/[id]", "page");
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

  revalidatePath("/");
  revalidatePath("/coffee");
  revalidatePath("/coffee/new");
  // every brew page and bean page: a brew page shows its bean's name
  revalidatePath("/coffee/[id]", "page");
  revalidatePath("/coffee/beans/[id]", "page");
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

  revalidatePath("/");
  revalidatePath("/coffee");
  // the bean's average on its other brews' pages, and its brew count
  revalidatePath("/coffee/[id]", "page");
  revalidatePath("/coffee/beans/[id]", "page");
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

  // not the dashboard: the bean on it has a brew, so it is never this one
  revalidatePath("/coffee");
  // both brew forms offer the bean in their picker
  revalidatePath("/coffee/new");
  revalidatePath("/coffee/[id]", "page");
  redirect("/coffee", RedirectType.replace);
};
