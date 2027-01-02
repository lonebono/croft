"use server";

import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { finishSave } from "@/lib/last-change/finish-save";
import type { DeleteResult, SaveResult } from "@/lib/last-change/types";
import {
  deleteClothingItem,
  markAway,
  markHome,
  saveClothingItem,
  updateClothingItem,
} from "./queries";
import {
  clothingItemSchema,
  itemIdSchema,
  itemIdsSchema,
  type ClothingItemInput,
} from "./schemas";

// The steps every action here shares. Input types check the form at compile
// time only: an action is a public POST endpoint, so safeParse is the real gate.
// Not exported: every export of a "use server" file is a public endpoint.
const save = async <S extends z.ZodType>(
  schema: S,
  input: unknown,
  write: (parsed: z.output<S>) => Promise<void>,
): Promise<SaveResult> => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  try {
    await write(parsed.data);
  } catch (err) {
    // Expected failures become messages; anything else is a bug
    if (err instanceof AppError) return { ok: false, error: err.message };
    throw err;
  }

  await finishSave();
  return { ok: true, error: null };
};

export const addItem = async (input: ClothingItemInput): Promise<SaveResult> =>
  save(clothingItemSchema, input, saveClothingItem);

export const editItem = async (input: ClothingItemInput): Promise<SaveResult> =>
  save(clothingItemSchema, input, updateClothingItem);

export const deleteItem = async (id: string): Promise<DeleteResult> =>
  save(itemIdSchema, id, deleteClothingItem);

export const sendToLaundry = async (ids: string[]): Promise<SaveResult> =>
  save(itemIdsSchema, ids, markAway);

export const bringBack = async (ids: string[]): Promise<SaveResult> =>
  save(itemIdsSchema, ids, markHome);
