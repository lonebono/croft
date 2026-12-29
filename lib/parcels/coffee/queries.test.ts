import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BeanDeletedError,
  BeanExistsError,
  BeanInUseError,
  BeanNotFoundError,
  BeanWriteError,
  CoffeeLogNotFoundError,
  CoffeeLogReadError,
  CoffeeLogWriteError,
} from "./errors";
import {
  deleteBean,
  deleteCoffeeLog,
  getBean,
  getCoffeeOfTheDay,
  getCoffeeLog,
  getCupSuggestions,
  getRecentCoffeeLogs,
  saveCoffeeLog,
  updateBean,
  updateCoffeeLog,
} from "./queries";
import type { BrewLog, CupLog } from "./types";

// ---------- in-memory Supabase ----------
// Covers only the calls the functions under test make. It checks our sequencing, not
// Postgres itself: RLS and real constraints still need a real save.

type Row = Record<string, unknown>;
type Result = {
  data: unknown;
  count?: number;
  error: { code: string; message: string } | null;
};

// The columns the check constraint requires of every brew
const brewColumns = {
  kind: "brew",
  bean_id: "bean-1",
  brew_method: "espresso",
  dose_g: 18,
  output_g: 36,
};

const { db, failing } = vi.hoisted(() => ({
  db: {} as Record<string, Record<string, unknown>[]>,
  failing: new Set<string>(),
}));

const UNIQUE_KEYS: Record<string, string[]> = {
  coffee_logs: ["id"],
  beans: ["name", "roaster", "roast_profile"],
  tags: ["name"],
  coffee_log_tags: ["coffee_log_id", "tag_id"],
};

class FakeQuery {
  private op = "select";
  private rows: Row[] = [];
  private ignoreDuplicates = false;
  private filters: ((row: Row) => boolean)[] = [];
  private isSingle = false;
  private orderBy: string | null = null;
  private ascending = true;
  private firstRow = 0;
  private maxRows = Infinity;
  private isCount = false;

  constructor(private table: string) {}

  select(_columns?: string, options?: { head?: boolean }) {
    this.isCount = options?.head ?? false;
    return this;
  }
  insert(rows: Row | Row[]) {
    this.op = "insert";
    this.rows = [rows].flat();
    return this;
  }
  upsert(rows: Row[], options: { ignoreDuplicates: boolean }) {
    this.insert(rows);
    this.op = "upsert";
    this.ignoreDuplicates = options.ignoreDuplicates;
    return this;
  }
  update(values: Row) {
    this.op = "update";
    this.rows = [values];
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }
  in(column: string, values: unknown[]) {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }
  not(column: string, _operator: "in", list: string) {
    const values = list.slice(1, -1).split(",");
    this.filters.push((row) => !values.includes(row[column] as string));
    return this;
  }
  single() {
    this.isSingle = true;
    return this;
  }
  maybeSingle() {
    return this.single();
  }
  order(column: string, options?: { ascending: boolean }) {
    this.orderBy = column;
    this.ascending = options?.ascending ?? true;
    return this;
  }
  limit(count: number) {
    this.maxRows = count;
    return this;
  }
  range(from: number, to: number) {
    this.firstRow = from;
    return this.limit(to - from + 1);
  }

  // `await` calls this, like it does on a real Supabase query
  then(resolve: (value: Result) => void) {
    resolve(this.run());
  }

  private run(): Result {
    if (failing.has(`${this.table}.${this.op}`))
      return { data: null, error: { code: "", message: "fetch failed" } };

    const matches = (row: Row) => this.filters.every((f) => f(row));
    let result: Row[];

    const hasMissingBean =
      this.table === "coffee_logs" &&
      this.rows.some(
        (row) => row.bean_id && !db.beans.some((b) => b.id === row.bean_id),
      );
    if (hasMissingBean)
      return { data: null, error: { code: "23503", message: "no bean" } };

    if (this.op === "insert" || this.op === "upsert") {
      result = [];
      for (const row of this.rows) {
        const isDuplicate = db[this.table].some((existing) =>
          UNIQUE_KEYS[this.table].every((key) => existing[key] === row[key]),
        );
        if (isDuplicate && this.ignoreDuplicates) continue;
        if (isDuplicate)
          return { data: null, error: { code: "23505", message: "duplicate" } };
        const saved = { id: `${this.table}-${db[this.table].length}`, ...row };
        db[this.table].push(saved);
        result.push(saved);
      }
    } else if (this.op === "update") {
      result = db[this.table].filter(matches);
      for (const row of result) {
        const updated = { ...row, ...this.rows[0] };
        const clashes = db[this.table].some(
          (other) =>
            other !== row &&
            UNIQUE_KEYS[this.table].every((key) => other[key] === updated[key]),
        );
        if (clashes)
          return { data: null, error: { code: "23505", message: "duplicate" } };
        Object.assign(row, updated);
      }
    } else if (this.op === "delete") {
      result = db[this.table].filter(matches);
      const isReferenced =
        this.table === "beans" &&
        result.some((bean) =>
          db.coffee_logs.some((log) => log.bean_id === bean.id),
        );
      if (isReferenced)
        return { data: null, error: { code: "23503", message: "referenced" } };
      db[this.table] = db[this.table].filter((row) => !matches(row));
    } else {
      result = db[this.table].filter(matches);
      const column = this.orderBy;
      if (column)
        result.sort((a, b) =>
          this.ascending
            ? String(a[column]).localeCompare(String(b[column]))
            : String(b[column]).localeCompare(String(a[column])),
        );
      if (this.isCount)
        return { data: null, count: result.length, error: null };
      result = result.slice(this.firstRow, this.firstRow + this.maxRows);
    }

    return { data: this.isSingle ? (result[0] ?? null) : result, error: null };
  }
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: (table: string) => new FakeQuery(table) }),
}));

// ---------- tests ----------

const log: Omit<BrewLog, "ratio" | "brewedAt" | "tagIds"> = {
  kind: "brew",
  id: "log-1",
  beanId: "bean-1",
  brewMethod: "pourover",
  brewTimeSeconds: 180,
  doseG: 15,
  outputG: 250,
  rating: 3,
  acidity: 3,
  sweetness: 4,
  body: 2,
  aroma: 5,
  fragrance: 4,
  aftertaste: 3,
};

const cup: Omit<CupLog, "tagIds"> = {
  kind: "cup",
  id: "log-2",
  brewedAt: "2026-12-27T10:00:00Z",
  shop: "Corner Cafe",
  drink: "spanish latte",
  price: 180,
  rating: 5,
  acidity: 2,
  sweetness: 5,
  body: 4,
  aroma: 4,
  fragrance: 3,
  aftertaste: 4,
};

const linkedTagNames = () =>
  db.coffee_log_tags.map(
    (link) => db.tags.find((tag) => tag.id === link.tag_id)?.name,
  );

describe("getRecentCoffeeLogs", () => {
  beforeEach(() => {
    failing.clear();
    const row = (id: string, day: string) => ({
      ...brewColumns,
      id,
      brewed_at: `2026-12-${day}T00:00:00Z`,
      ratio: 2,
    });
    Object.assign(db, {
      coffee_logs: [row("old", "01"), row("new", "03"), row("mid", "02")],
    });
  });

  it("returns the newest brews and says there are more", async () => {
    const { logs, hasMore } = await getRecentCoffeeLogs(2);
    expect(logs.map((l) => l.id)).toEqual(["new", "mid"]);
    expect(hasMore).toBe(true);
  });

  it("says there are no more when the limit fits exactly", async () => {
    const { logs, hasMore } = await getRecentCoffeeLogs(3);
    expect(logs).toHaveLength(3);
    expect(hasMore).toBe(false);
  });
});

describe("getCoffeeOfTheDay", () => {
  const bean = { id: "bean-1", name: "Kenya AA" };
  const brewOn = async (date: string) =>
    (await getCoffeeOfTheDay(new Date(date)))?.log.id;

  beforeEach(() => {
    failing.clear();
    Object.assign(db, {
      coffee_logs: ["b", "c", "a"].map((id) => ({
        ...brewColumns,
        id,
        ratio: 2,
        beans: bean,
      })),
    });
  });

  it("returns the brew with its bean", async () => {
    expect(await getCoffeeOfTheDay()).toMatchObject({
      bean,
      log: { ratio: 2 },
    });
  });

  it("can land on a cup, which has no bean", async () => {
    db.coffee_logs = [
      { id: "cup", kind: "cup", shop: "Corner Cafe", drink: "latte" },
    ];
    expect(await getCoffeeOfTheDay()).toMatchObject({
      bean: null,
      log: { kind: "cup", shop: "Corner Cafe", drink: "latte" },
    });
  });

  it("keeps one brew all day and changes at midnight in Manila", async () => {
    const start = await brewOn("2026-12-25T16:00:00Z");
    expect(await brewOn("2026-12-26T15:59:59Z")).toBe(start);
    expect(await brewOn("2026-12-26T16:00:00Z")).not.toBe(start);
  });

  it("shows every brew before repeating one", async () => {
    const days = ["26", "27", "28"].map((day) => `2026-12-${day}T04:00:00Z`);
    const shown = await Promise.all(days.map(brewOn));
    expect(shown.sort()).toEqual(["a", "b", "c"]);
  });

  it("returns null when there are no brews", async () => {
    db.coffee_logs = [];
    expect(await getCoffeeOfTheDay()).toBeNull();
  });

  it("throws a read error when the database can't be reached", async () => {
    failing.add("coffee_logs.select");
    await expect(getCoffeeOfTheDay()).rejects.toThrow(CoffeeLogReadError);
  });
});

describe("getCupSuggestions", () => {
  it("lists each shop and drink once, latest first, without brews", async () => {
    failing.clear();
    const row = (day: string, shop: string, drink: string) => ({
      id: day,
      kind: "cup",
      brewed_at: `2026-12-${day}`,
      shop,
      drink,
    });
    Object.assign(db, {
      coffee_logs: [
        row("01", "Corner Cafe", "latte"),
        row("03", "Station Coffee", "latte"),
        row("02", "Corner Cafe", "flat white"),
        { ...brewColumns, id: "brew", brewed_at: "2026-12-04" },
      ],
    });
    expect(await getCupSuggestions()).toEqual({
      shops: ["Station Coffee", "Corner Cafe"],
      drinks: ["latte", "flat white"],
    });
  });
});

describe("saveCoffeeLog", () => {
  beforeEach(() => {
    failing.clear();
    Object.assign(db, {
      beans: [{ id: "bean-1" }, { id: "bean-2" }],
      coffee_logs: [],
      tags: [],
      coffee_log_tags: [],
    });
  });

  it("saves the log with its tags", async () => {
    await saveCoffeeLog(log, ["fruity", "floral"]);

    expect(db.coffee_logs).toHaveLength(1);
    expect(linkedTagNames()).toEqual(["fruity", "floral"]);
  });

  it("updates the same log on a second save, latest values and tags winning", async () => {
    await saveCoffeeLog(log, ["fruity", "floral"]);
    await saveCoffeeLog({ ...log, rating: 4 }, ["floral", "nutty"]);

    expect(db.coffee_logs).toHaveLength(1);
    expect(db.coffee_logs[0].rating).toBe(4);
    expect(linkedTagNames()).toEqual(["floral", "nutty"]);
  });

  it("saves a cup without any brew columns, once even when retried", async () => {
    await saveCoffeeLog(cup, ["nutty"]);
    await saveCoffeeLog({ ...cup, rating: 4 }, ["sweet"]);

    expect(db.coffee_logs).toHaveLength(1);
    expect(db.coffee_logs[0]).toMatchObject({
      kind: "cup",
      shop: "Corner Cafe",
      price: 180,
      rating: 4,
      brewed_at: "2026-12-27T10:00:00Z",
    });
    expect(db.coffee_logs[0]).not.toHaveProperty("bean_id");
    expect(linkedTagNames()).toEqual(["sweet"]);
  });

  it("clears the tags when the second save has none", async () => {
    await saveCoffeeLog(log, ["fruity"]);
    await saveCoffeeLog(log, []);

    expect(db.coffee_log_tags).toEqual([]);
  });

  it("says so when the picked bean was deleted", async () => {
    await expect(saveCoffeeLog({ ...log, beanId: "gone" })).rejects.toThrow(
      BeanDeletedError,
    );
    expect(db.coffee_logs).toEqual([]);
  });

  it("writes no log when creating tags fails", async () => {
    failing.add("tags.insert");

    await expect(saveCoffeeLog(log, ["fruity"])).rejects.toThrow(
      CoffeeLogWriteError,
    );
    expect(db.coffee_logs).toEqual([]);
  });

  it("removes the log it created when linking tags fails", async () => {
    failing.add("coffee_log_tags.upsert");

    await expect(saveCoffeeLog(log, ["fruity"])).rejects.toThrow(
      CoffeeLogWriteError,
    );
    expect(db.coffee_logs).toEqual([]);
  });

  it("keeps a log from an earlier save when a retry fails to link tags", async () => {
    await saveCoffeeLog(log, ["fruity"]);
    failing.add("coffee_log_tags.upsert");

    await expect(saveCoffeeLog(log, ["floral"])).rejects.toThrow(
      CoffeeLogWriteError,
    );
    expect(db.coffee_logs).toHaveLength(1);
  });

  it("repairs a partial log on retry when cleanup failed too", async () => {
    failing.add("coffee_log_tags.upsert").add("coffee_logs.delete");
    await expect(saveCoffeeLog(log, ["fruity"])).rejects.toThrow(
      CoffeeLogWriteError,
    );
    expect(db.coffee_logs).toHaveLength(1);
    expect(linkedTagNames()).toEqual([]);

    failing.clear();
    await saveCoffeeLog(log, ["fruity"]);

    expect(db.coffee_logs).toHaveLength(1);
    expect(linkedTagNames()).toEqual(["fruity"]);
  });
});

describe("updateCoffeeLog", () => {
  beforeEach(async () => {
    failing.clear();
    Object.assign(db, {
      beans: [{ id: "bean-1" }, { id: "bean-2" }],
      coffee_logs: [],
      tags: [],
      coffee_log_tags: [],
    });
    await saveCoffeeLog(log, ["fruity", "floral"]);
  });

  it("changes the values and the tags", async () => {
    await updateCoffeeLog({ ...log, beanId: "bean-2", rating: 5 }, [
      "floral",
      "nutty",
    ]);

    expect(db.coffee_logs).toHaveLength(1);
    expect(db.coffee_logs[0]).toMatchObject({ bean_id: "bean-2", rating: 5 });
    expect(linkedTagNames()).toEqual(["floral", "nutty"]);
  });

  it("says so when the picked bean was deleted, and keeps the brew", async () => {
    await expect(
      updateCoffeeLog({ ...log, beanId: "gone" }, ["fruity"]),
    ).rejects.toThrow(BeanDeletedError);
    expect(db.coffee_logs[0]).toMatchObject({ bean_id: "bean-1" });
    expect(linkedTagNames()).toEqual(["fruity", "floral"]);
  });

  it("does not bring back a deleted brew", async () => {
    db.coffee_logs = [];

    await expect(updateCoffeeLog(log, ["fruity"])).rejects.toThrow(
      CoffeeLogNotFoundError,
    );
    expect(db.coffee_logs).toEqual([]);
  });

  it("keeps the brew when linking tags fails, and a retry repairs it", async () => {
    failing.add("coffee_log_tags.upsert");
    await expect(updateCoffeeLog(log, ["nutty"])).rejects.toThrow(
      CoffeeLogWriteError,
    );
    expect(db.coffee_logs).toHaveLength(1);

    failing.clear();
    await updateCoffeeLog(log, ["nutty"]);
    expect(linkedTagNames()).toEqual(["nutty"]);
  });
});

describe("getCoffeeLog", () => {
  it("returns the brew, or null when there is none", async () => {
    failing.clear();
    Object.assign(db, {
      beans: [{ id: "bean-1" }, { id: "bean-2" }],
      coffee_logs: [],
      tags: [],
      coffee_log_tags: [],
    });
    await saveCoffeeLog(log);

    expect(await getCoffeeLog("log-1")).toMatchObject({ id: "log-1" });
    expect(await getCoffeeLog("log-2")).toBeNull();
  });
});

describe("reading an incomplete row", () => {
  it.each([
    ["brew", { ...brewColumns, dose_g: null }],
    ["cup", { kind: "cup", shop: null, drink: "latte" }],
  ])("throws for a %s the database should have refused", async (_kind, row) => {
    failing.clear();
    Object.assign(db, { coffee_logs: [{ ...row, id: "log-1" }] });
    await expect(getCoffeeLog("log-1")).rejects.toThrow(/incomplete/);
  });
});

describe("updateBean", () => {
  const kenya = {
    name: "Kenya AA",
    roaster: "Yardstick",
    originType: "single-origin",
    roastProfile: "light",
  } as const;
  const row = (id: string, name: string) => ({
    id,
    name,
    roaster: "Yardstick",
    origin_type: "single-origin",
    roast_profile: "light",
  });

  beforeEach(() => {
    failing.clear();
    Object.assign(db, {
      beans: [row("bean-1", "Kenya AA"), row("bean-2", "Kenay AA")],
    });
  });

  it("changes only that bean", async () => {
    await updateBean("bean-2", { ...kenya, roastProfile: "dark" });

    expect(await getBean("bean-2")).toMatchObject({
      name: "Kenya AA",
      roastProfile: "dark",
    });
    expect(db.beans[0]).toEqual(row("bean-1", "Kenya AA"));
  });

  it("refuses details another bean already has", async () => {
    await expect(updateBean("bean-2", kenya)).rejects.toThrow(BeanExistsError);
    expect(db.beans[1]).toEqual(row("bean-2", "Kenay AA"));
  });

  it("does not clash with itself when nothing changed", async () => {
    await expect(updateBean("bean-1", kenya)).resolves.toMatchObject(kenya);
  });

  it("does not create a bean for an unknown id", async () => {
    await expect(
      updateBean("bean-3", { ...kenya, name: "New" }),
    ).rejects.toThrow(BeanNotFoundError);
    expect(db.beans).toHaveLength(2);
    expect(await getBean("bean-3")).toBeNull();
  });
});

describe("deleteCoffeeLog", () => {
  beforeEach(() => {
    failing.clear();
    Object.assign(db, { coffee_logs: [{ id: "log-1" }, { id: "log-2" }] });
  });

  it("deletes only that brew, and a second delete is fine", async () => {
    await deleteCoffeeLog("log-1");
    await deleteCoffeeLog("log-1");
    expect(db.coffee_logs).toEqual([{ id: "log-2" }]);
  });

  it("reports a failed delete", async () => {
    failing.add("coffee_logs.delete");
    await expect(deleteCoffeeLog("log-1")).rejects.toThrow(CoffeeLogWriteError);
    expect(db.coffee_logs).toHaveLength(2);
  });
});

describe("deleteBean", () => {
  beforeEach(() => {
    failing.clear();
    Object.assign(db, {
      beans: [{ id: "used" }, { id: "empty" }],
      coffee_logs: [{ id: "log-1", bean_id: "used" }],
    });
  });

  it("deletes a bean with no brews, and a second delete is fine", async () => {
    await deleteBean("empty");
    await deleteBean("empty");
    expect(db.beans).toEqual([{ id: "used" }]);
  });

  it("refuses a bean that has brews", async () => {
    await expect(deleteBean("used")).rejects.toThrow(BeanInUseError);
    expect(db.beans).toHaveLength(2);
  });

  it("reports a failed delete", async () => {
    failing.add("beans.delete");
    await expect(deleteBean("empty")).rejects.toThrow(BeanWriteError);
  });
});
