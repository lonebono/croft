// Server-only: imported by Server Components and Server Actions, never by
// client components. The server client is per-request (it reads the
// session cookie), so each function creates its own instead of sharing a
// module-level one.
import { manilaDayNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import {
  Bean,
  NewBean,
  CoffeeLog,
  NewCoffeeLog,
  BeanAggregate,
  CoffeeOfTheDay,
  CupSuggestions,
  Tag,
  CoffeeLogFilters,
} from "./types";
import {
  CoffeeLogNotFoundError,
  CoffeeLogReadError,
  CoffeeLogWriteError,
  BeanDeletedError,
  BeanExistsError,
  BeanInUseError,
  BeanNotFoundError,
  BeanReadError,
  BeanWriteError,
} from "./errors";

const BEANS = "beans";
const LOGS = "coffee_logs";
const TAGS = "tags";
const LOG_TAGS = "coffee_log_tags";

// Postgres error code for a primary key or unique constraint conflict
const UNIQUE_VIOLATION = "23505";

const FOREIGN_KEY_VIOLATION = "23503";
// Postgres 18 reports `on delete restrict` with its own code, earlier versions
// with the general one
const REFERENCED_CODES = [FOREIGN_KEY_VIOLATION, "23001"];

// ---------- beans ----------

export const getOrCreateBean = async (bean: NewBean): Promise<Bean> => {
  const supabase = await createClient();
  const { data: existing, error: findError } = await supabase
    .from(BEANS)
    .select("*")
    .eq("name", bean.name)
    .eq("roaster", bean.roaster)
    .eq("roast_profile", bean.roastProfile)
    .maybeSingle();

  if (findError) throw new BeanWriteError(findError.message);
  if (existing) return mapBeanRow(existing);

  const { data, error } = await supabase
    .from(BEANS)
    .insert({
      name: bean.name,
      roaster: bean.roaster,
      origin_type: bean.originType,
      roast_profile: bean.roastProfile,
    })
    .select("*")
    .single();

  if (error) throw new BeanWriteError(error.message);
  return mapBeanRow(data);
};

// null when no bean has this id, so the page can show its not-found UI
export const getBean = async (id: string): Promise<Bean | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(BEANS)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new BeanReadError(error.message);
  return data ? mapBeanRow(data) : null;
};

// Changes the bean for every brew that uses it: brews store only its id.
// The unique constraint decides clashes, so there is no check beforehand
// that another write could slip past.
export const updateBean = async (id: string, bean: NewBean): Promise<Bean> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(BEANS)
    .update({
      name: bean.name,
      roaster: bean.roaster,
      origin_type: bean.originType,
      roast_profile: bean.roastProfile,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error?.code === UNIQUE_VIOLATION) throw new BeanExistsError();
  if (error) throw new BeanWriteError(error.message);
  if (!data) throw new BeanNotFoundError(id);
  return mapBeanRow(data);
};

// The foreign key refuses a bean that has brews, so there is no count check
// beforehand that a brew logged in another tab could slip past.
// A bean that is already gone is not an error: the result is the same.
export const deleteBean = async (id: string): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase.from(BEANS).delete().eq("id", id);

  if (error && REFERENCED_CODES.includes(error.code))
    throw new BeanInUseError();
  if (error) throw new BeanWriteError(error.message);
};

export const getAllBeans = async (): Promise<Bean[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from(BEANS).select("*").order("name");
  if (error) throw new BeanReadError(error.message);
  return (data ?? []).map(mapBeanRow);
};

export const getAllTags = async (): Promise<Tag[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from(TAGS).select("*").order("name");
  if (error) throw new CoffeeLogReadError(error.message);
  return data ?? [];
};

export const getBeanAggregate = async (
  beanId: string,
): Promise<BeanAggregate | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bean_aggregates")
    .select("*")
    .eq("bean_id", beanId)
    .maybeSingle();

  if (error) throw new BeanReadError(error.message);
  return data ? mapAggregateRow(data) : null;
};

// Every bean's averages in one query. Beans with no brews have no row.
export const getAllBeanAggregates = async (): Promise<BeanAggregate[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("bean_aggregates").select("*");
  if (error) throw new BeanReadError(error.message);
  return (data ?? []).map(mapAggregateRow);
};

// ---------- tags ----------

const getOrCreateTagIds = async (tagNames: string[]): Promise<string[]> => {
  if (!tagNames.length) return [];

  const supabase = await createClient();
  const { data: existing, error: findError } = await supabase
    .from(TAGS)
    .select("*")
    .in("name", tagNames);

  if (findError) throw new CoffeeLogWriteError(findError.message);

  const existingNames = new Set((existing ?? []).map((t) => t.name));
  const toCreate = tagNames.filter((name) => !existingNames.has(name));

  let created: Tag[] = [];
  if (toCreate.length) {
    const { data, error } = await supabase
      .from(TAGS)
      .insert(toCreate.map((name) => ({ name })))
      .select("*");
    if (error) throw new CoffeeLogWriteError(error.message);
    created = data ?? [];
  }

  return [...(existing ?? []), ...created].map((t) => t.id);
};

// ---------- coffee logs ----------

// One log per Manila day, brew or cup, or null when there are none. Going by
// id mixes old and new logs (ids are random), and counting on by one each day
// shows every log before any repeats.
export const getCoffeeOfTheDay = async (
  now = new Date(),
): Promise<CoffeeOfTheDay | null> => {
  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from(LOGS)
    .select("*", { count: "exact", head: true });

  if (countError) throw new CoffeeLogReadError(countError.message);
  if (!count) return null;

  const index = manilaDayNumber(now) % count;
  const { data, error } = await supabase
    .from(LOGS)
    .select("*, coffee_log_tags(tag_id), beans(*)")
    .order("id")
    .range(index, index)
    .maybeSingle();

  if (error) throw new CoffeeLogReadError(error.message);
  if (!data) return null;

  const log = mapLogRow(data);
  if (log.kind === "cup") return { log, bean: null };
  // The foreign key guarantees a brew's bean exists
  if (!data.beans) throw new CoffeeLogReadError(`brew ${log.id} has no bean`);
  return { log, bean: mapBeanRow(data.beans) };
};

// Newest first. Asks for one row more than `limit`: if it comes back, there
// are older brews, without needing a separate count query.
// Not a limit on getFilteredCoffeeLogs: its tag filter runs after the fetch,
// so a limited fetch could drop matching brews.
export const getRecentCoffeeLogs = async (
  limit: number,
): Promise<{ logs: CoffeeLog[]; hasMore: boolean }> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(LOGS)
    .select("*, coffee_log_tags(tag_id)")
    .order("brewed_at", { ascending: false })
    .limit(limit + 1);

  if (error) throw new CoffeeLogReadError(error.message);

  const logs = (data ?? []).map(mapLogRow);
  return { logs: logs.slice(0, limit), hasMore: logs.length > limit };
};

// null when no brew has this id, so the page can show its not-found UI
export const getCoffeeLog = async (id: string): Promise<CoffeeLog | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(LOGS)
    .select("*, coffee_log_tags(tag_id)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new CoffeeLogReadError(error.message);
  return data ? mapLogRow(data) : null;
};

// Most recent first, each once
export const getCupSuggestions = async (): Promise<CupSuggestions> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(LOGS)
    .select("shop, drink")
    .eq("kind", "cup")
    .order("brewed_at", { ascending: false });

  if (error) throw new CoffeeLogReadError(error.message);

  const rows = data ?? [];
  return {
    shops: [...new Set(rows.flatMap((row) => row.shop ?? []))],
    drinks: [...new Set(rows.flatMap((row) => row.drink ?? []))],
  };
};

export const getFilteredCoffeeLogs = async (
  filters: CoffeeLogFilters = {},
): Promise<CoffeeLog[]> => {
  const supabase = await createClient();
  let query = supabase.from(LOGS).select("*, coffee_log_tags(tag_id)");

  if (filters.brewMethod) query = query.eq("brew_method", filters.brewMethod);
  if (filters.ratingMin !== undefined)
    query = query.gte("rating", filters.ratingMin);
  if (filters.acidityMin !== undefined)
    query = query.gte("acidity", filters.acidityMin);
  if (filters.sweetnessMin !== undefined)
    query = query.gte("sweetness", filters.sweetnessMin);
  if (filters.bodyMin !== undefined) query = query.gte("body", filters.bodyMin);
  if (filters.aromaMin !== undefined)
    query = query.gte("aroma", filters.aromaMin);
  if (filters.fragranceMin !== undefined)
    query = query.gte("fragrance", filters.fragranceMin);
  if (filters.aftertasteMin !== undefined)
    query = query.gte("aftertaste", filters.aftertasteMin);

  const { data, error } = await query.order("brewed_at", { ascending: false });
  if (error) throw new CoffeeLogReadError(error.message);

  let logs = (data ?? []).map(mapLogRow);

  // tag filter applied post-fetch: join table makes this a subquery either way,
  // simpler to filter in-memory at this scale than build a nested .in() against coffee_log_tags
  if (filters.tagIds?.length) {
    logs = logs.filter((log) =>
      filters.tagIds!.every((id) => log.tagIds.includes(id)),
    );
  }

  return logs;
};

// Makes the log's tags exactly `tagIds`. Adds before removing, so a failure
// in between leaves an extra tag rather than a missing one.
const setLogTags = async (logId: string, tagIds: string[]): Promise<void> => {
  const supabase = await createClient();

  if (tagIds.length) {
    const { error } = await supabase.from(LOG_TAGS).upsert(
      tagIds.map((tagId) => ({ coffee_log_id: logId, tag_id: tagId })),
      { onConflict: "coffee_log_id,tag_id", ignoreDuplicates: true },
    );
    if (error) throw new CoffeeLogWriteError(error.message);
  }

  let removal = supabase.from(LOG_TAGS).delete().eq("coffee_log_id", logId);
  if (tagIds.length)
    removal = removal.not("tag_id", "in", `(${tagIds.join(",")})`);
  const { error } = await removal;
  if (error) throw new CoffeeLogWriteError(error.message);
};

// Several requests, not one transaction (see SPEC: brew insert safety).
// Safe to retry with the same log.id: the second call updates the first
// call's row instead of adding another.
export const saveCoffeeLog = async (
  log: NewCoffeeLog,
  tagNames: string[] = [],
): Promise<CoffeeLog> => {
  const supabase = await createClient();

  // Tags first: if this fails, the only leftovers are unused tags
  const tagIds = await getOrCreateTagIds(tagNames);

  const values = toLogValues(log);

  // Insert, then update on conflict, rather than one upsert: this way we know
  // whether this call created the row, which decides if cleanup may delete it
  const inserted = await supabase
    .from(LOGS)
    .insert({ id: log.id, ...values })
    .select("*")
    .single();
  const alreadyExists = inserted.error?.code === UNIQUE_VIOLATION;

  const { data, error } = alreadyExists
    ? await supabase
        .from(LOGS)
        .update(values)
        .eq("id", log.id)
        .select("*")
        .single()
    : inserted;
  // bean_id is the only foreign key on a log, and only brews have one
  if (error?.code === FOREIGN_KEY_VIOLATION) throw new BeanDeletedError();
  if (error) throw new CoffeeLogWriteError(error.message);

  try {
    await setLogTags(log.id, tagIds);
  } catch (err) {
    // Best effort, result ignored: if this fails too, a retry repairs the row.
    // Links go with the log (on delete cascade).
    if (!alreadyExists) await supabase.from(LOGS).delete().eq("id", log.id);
    throw err;
  }

  return { ...mapLogRow(data), tagIds };
};

// Edits an existing brew. Separate from saveCoffeeLog, which inserts when the
// id is missing: an edit must not bring back a brew deleted in another tab.
// If the tags fail after the row saved, a retry repairs them.
export const updateCoffeeLog = async (
  log: NewCoffeeLog,
  tagNames: string[] = [],
): Promise<CoffeeLog> => {
  const supabase = await createClient();
  const tagIds = await getOrCreateTagIds(tagNames);

  const { data, error } = await supabase
    .from(LOGS)
    .update(toLogValues(log))
    .eq("id", log.id)
    .select("*")
    .maybeSingle();
  if (error?.code === FOREIGN_KEY_VIOLATION) throw new BeanDeletedError();
  if (error) throw new CoffeeLogWriteError(error.message);
  if (!data) throw new CoffeeLogNotFoundError(log.id);

  await setLogTags(log.id, tagIds);
  return { ...mapLogRow(data), tagIds };
};

// Tag links go with the log (on delete cascade); the bean and tags stay.
// Already gone is not an error, so a retry after a lost reply succeeds.
export const deleteCoffeeLog = async (id: string): Promise<void> => {
  const supabase = await createClient();
  const { error } = await supabase.from(LOGS).delete().eq("id", id);
  if (error) throw new CoffeeLogWriteError(error.message);
};

// ---------- row mappers ----------

// Only the columns of the log's own kind. Changing a saved log's kind would
// leave the other kind's columns filled, which the database refuses.
const toKindValues = (log: NewCoffeeLog) =>
  log.kind === "brew"
    ? {
        kind: log.kind,
        bean_id: log.beanId,
        brew_method: log.brewMethod,
        brew_time_seconds: log.brewTimeSeconds,
        dose_g: log.doseG,
        output_g: log.outputG,
      }
    : {
        kind: log.kind,
        shop: log.shop,
        drink: log.drink,
        price: log.price,
      };

const toLogValues = (log: NewCoffeeLog) => ({
  ...toKindValues(log),
  rating: log.rating,
  acidity: log.acidity,
  sweetness: log.sweetness,
  body: log.body,
  aroma: log.aroma,
  fragrance: log.fragrance,
  aftertaste: log.aftertaste,
  ...(log.brewedAt ? { brewed_at: log.brewedAt } : {}),
});

const mapBeanRow = (row: Tables<"beans">): Bean => ({
  id: row.id,
  name: row.name,
  roaster: row.roaster,
  originType: row.origin_type,
  roastProfile: row.roast_profile,
  createdAt: row.created_at,
});

// coffee_log_tags is present only when the query embeds it
type LogRow = Tables<"coffee_logs"> & {
  coffee_log_tags?: Pick<Tables<"coffee_log_tags">, "tag_id">[];
};

// The generated types can't see the check constraint that keeps each kind
// complete, so the nulls are ruled out here
const mapLogRow = (row: LogRow): CoffeeLog => {
  const shared = {
    id: row.id,
    brewedAt: row.brewed_at,
    rating: row.rating,
    acidity: row.acidity,
    sweetness: row.sweetness,
    body: row.body,
    aroma: row.aroma,
    fragrance: row.fragrance,
    aftertaste: row.aftertaste,
    tagIds: (row.coffee_log_tags ?? []).map((t) => t.tag_id),
  };

  if (row.kind === "cup") {
    if (row.shop === null || row.drink === null)
      throw new CoffeeLogReadError(`cup ${row.id} is incomplete`);
    return {
      ...shared,
      kind: "cup",
      shop: row.shop,
      drink: row.drink,
      price: row.price,
    };
  }

  if (
    row.bean_id === null ||
    row.brew_method === null ||
    row.dose_g === null ||
    row.output_g === null
  )
    throw new CoffeeLogReadError(`brew ${row.id} is incomplete`);
  return {
    ...shared,
    kind: "brew",
    beanId: row.bean_id,
    brewMethod: row.brew_method,
    brewTimeSeconds: row.brew_time_seconds,
    doseG: row.dose_g,
    outputG: row.output_g,
    // generated column: always set by Postgres for a brew, but typed nullable
    ratio: row.ratio ?? row.output_g / row.dose_g,
  };
};

// View columns are all typed nullable; a row only exists for a bean with brews,
// so the fallbacks never fire in practice
const mapAggregateRow = (row: Tables<"bean_aggregates">): BeanAggregate => ({
  beanId: row.bean_id ?? "",
  brewCount: row.brew_count ?? 0,
  rating: row.rating ?? 0,
  acidity: row.acidity ?? 0,
  sweetness: row.sweetness ?? 0,
  body: row.body ?? 0,
  aroma: row.aroma ?? 0,
  fragrance: row.fragrance ?? 0,
  aftertaste: row.aftertaste ?? 0,
});
