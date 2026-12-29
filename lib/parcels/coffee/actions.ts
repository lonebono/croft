"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { AppError } from "@/lib/errors";
import { recordChange } from "@/lib/last-change/queries";
import { BeanDeletedError, CoffeeLogNotFoundError } from "./errors";
import { moveToDay } from "./format";
import {
  deleteBean,
  deleteCoffeeLog,
  getCoffeeLog,
  getOrCreateBean,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import {
  beanIdSchema,
  logIdSchema,
  newLogSchema,
  updateBeanSchema,
  type NewLog,
  type NewLogInput,
  type UpdateBeanInput,
} from "./schemas";
import type { NewCoffeeLog } from "./types";

export type SaveResult = { ok: boolean; error: string | null };
export type DeleteResult = SaveResult;

// Not exported: every export of a "use server" file is a public endpoint
const resolveBeanId = async (
  bean: Extract<NewLog, { kind: "brew" }>["bean"],
): Promise<string> => {
  if (bean.kind === "existing") return bean.id;
  const { id } = await getOrCreateBean({
    name: bean.name,
    roaster: bean.roaster,
    originType: bean.originType,
    roastProfile: bean.roastProfile,
  });
  return id;
};

// The one place where saving splits by kind. `loggedAt` gives a cup its time
// of day; a brew's date is set by the database.
const toCoffeeLog = async (
  entry: NewLog,
  loggedAt: () => Promise<Date>,
): Promise<NewCoffeeLog> => {
  if (entry.kind === "brew") {
    const { bean, ...log } = entry;
    return { ...log, beanId: await resolveBeanId(bean) };
  }
  const { day, ...log } = entry;
  return { ...log, brewedAt: moveToDay(await loggedAt(), day).toISOString() };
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
export const logCoffee = async (input: NewLogInput): Promise<SaveResult> => {
  const parsed = newLogSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    const log = await toCoffeeLog(parsed.data, async () => new Date());
    await saveCoffeeLog(log, parsed.data.tagNames);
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

// Same input as logCoffee; here `id` is the log being edited
export const updateCoffee = async (input: NewLogInput): Promise<SaveResult> => {
  const parsed = newLogSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  const { id, tagNames } = parsed.data;

  // Read from the database, not sent by the form: after a save whose reply got
  // lost, the form's idea of the saved day would be out of date
  const getLoggedAt = async (): Promise<Date> => {
    const saved = await getCoffeeLog(id);
    if (!saved) throw new CoffeeLogNotFoundError(id);
    return new Date(saved.brewedAt);
  };

  try {
    const log = await toCoffeeLog(parsed.data, getLoggedAt);
    await updateCoffeeLog(log, tagNames);
  } catch (err) {
    if (err instanceof BeanDeletedError) revalidatePath(`/coffee/${id}`);
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
  return { ok: true, error: null };
};

export const editBean = async (input: UpdateBeanInput): Promise<SaveResult> => {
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
export const deleteCoffee = async (id: string): Promise<DeleteResult> => {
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
