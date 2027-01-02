// Server-only: imported by Server Components and Server Actions, never by
// client components. The server client is per-request, so each function creates
// its own.
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  ClothingNotFoundError,
  ClothingReadError,
  ClothingWriteError,
  OutfitReadError,
  OutfitWriteError,
} from "./errors";
import type { ClothingItem, NewClothingItem, NewOutfit, Outfit } from "./types";

const ITEMS = "clothing_items";
const OUTFITS = "outfits";

// Postgres error code for a primary key conflict
const UNIQUE_VIOLATION = "23505";

export const getClothingItems = async (): Promise<ClothingItem[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from(ITEMS).select("*").order("name");
  if (error) throw new ClothingReadError(error.message);
  return (data ?? []).map(mapItemRow);
};

// Safe to retry with the same id: the second call updates the first call's row
// instead of adding another
export const saveClothingItem = async (
  item: NewClothingItem,
): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase.from(ITEMS).insert(toRow(item));
  if (error?.code === UNIQUE_VIOLATION) return updateClothingItem(item);
  if (error) throw new ClothingWriteError(error.message);
};

// Only ever updates: an edit must not bring back a piece deleted in another tab
export const updateClothingItem = async (
  item: NewClothingItem,
): Promise<void> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(ITEMS)
    .update(toRow(item))
    .eq("id", item.id)
    .select("id")
    .maybeSingle();
  if (error) throw new ClothingWriteError(error.message);
  if (!data) throw new ClothingNotFoundError();
};

// Already gone is not an error, so a retry after a lost reply succeeds
export const deleteClothingItem = async (id: string): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase.from(ITEMS).delete().eq("id", id);
  if (error) throw new ClothingWriteError(error.message);
};

// Skips pieces that are already away, so a retry keeps their first date
export const markAway = async (ids: string[]): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase
    .from(ITEMS)
    .update({ away_since: new Date().toISOString() })
    .in("id", ids)
    .is("away_since", null);
  if (error) throw new ClothingWriteError(error.message);
};

export const markHome = async (ids: string[]): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase
    .from(ITEMS)
    .update({ away_since: null })
    .in("id", ids);
  if (error) throw new ClothingWriteError(error.message);
};

// ---------- outfits ----------

// By id, which is random: the order stays the same all day without following
// the order the stylist thought of them
export const getOutfits = async (): Promise<Outfit[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from(OUTFITS).select("*").order("id");
  if (error) throw new OutfitReadError(error.message);
  return (data ?? []).map(mapOutfitRow);
};

// Saves the new batch first, then removes older ones, so a failure in between
// leaves extra ideas, never none. Only older ones: when two browsers refill at
// the same moment, deleting everything else could remove both batches.
export const replaceOutfits = async (outfits: NewOutfit[]): Promise<void> => {
  const supabase = await createClient();
  const batchId = crypto.randomUUID();
  const { data, error } = await supabase
    .from(OUTFITS)
    .insert(
      outfits.map((outfit) => ({
        vibe: outfit.vibe,
        scene: outfit.scene,
        item_ids: outfit.itemIds,
        batch_id: batchId,
      })),
    )
    .select("created_at");
  if (error) throw new OutfitWriteError(error.message);

  // The same for the whole batch: one insert is one transaction
  const { error: cleanupError } = await supabase
    .from(OUTFITS)
    .delete()
    .lt("created_at", data[0].created_at);
  // The new ideas are saved, and the next refill cleans up again
  if (cleanupError) console.error(new OutfitWriteError(cleanupError.message));
};

// ---------- row mappers ----------

// away_since is left out: only the laundry functions change it
const toRow = (item: NewClothingItem) => ({
  id: item.id,
  name: item.name,
  brand: item.brand,
  type: item.type,
  kind: item.kind,
  colour: item.colour,
  pattern: item.pattern,
  sleeve: item.sleeve,
  length: item.length,
  fit: item.fit,
  material: item.material,
  size: item.size,
});

const mapItemRow = (row: Tables<"clothing_items">): ClothingItem => ({
  id: row.id,
  name: row.name,
  brand: row.brand,
  type: row.type,
  kind: row.kind,
  colour: row.colour,
  pattern: row.pattern,
  sleeve: row.sleeve,
  length: row.length,
  fit: row.fit,
  material: row.material,
  size: row.size,
  awaySince: row.away_since,
});

const mapOutfitRow = (row: Tables<"outfits">): Outfit => ({
  id: row.id,
  vibe: row.vibe,
  scene: row.scene,
  itemIds: row.item_ids,
  createdAt: row.created_at,
});
