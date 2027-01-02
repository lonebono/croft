import { beforeEach, describe, expect, it, vi } from "vitest";
import { finishSave } from "@/lib/last-change/finish-save";
import {
  addItem,
  bringBack,
  deleteItem,
  editItem,
  sendToLaundry,
} from "./actions";
import type { ClothingItemInput } from "./schemas";

// ---------- in-memory Supabase ----------
// Only the calls our queries make. It checks our sequencing, not Postgres:
// RLS and real constraints still need a real save.

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  isFailing: false,
}));

class FakeQuery {
  private op = "select";
  private values: Row = {};
  private filters: ((row: Row) => boolean)[] = [];
  private isSingle = false;

  insert(values: Row) {
    this.op = "insert";
    this.values = values;
    return this;
  }
  update(values: Row) {
    this.op = "update";
    this.values = values;
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  select() {
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }
  is(column: string, value: null) {
    return this.eq(column, value);
  }
  in(column: string, values: unknown[]) {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }
  maybeSingle() {
    this.isSingle = true;
    return this;
  }

  // `await` calls this, like it does on a real Supabase query
  then(resolve: (value: unknown) => void) {
    if (state.isFailing)
      return resolve({ data: null, error: { message: "fetch failed" } });
    if (this.op === "insert") {
      if (state.rows.some((row) => row.id === this.values.id))
        return resolve({ data: null, error: { code: "23505", message: "" } });
      state.rows.push({ away_since: null, ...this.values });
      return resolve({ data: null, error: null });
    }
    const matches = state.rows.filter((row) =>
      this.filters.every((f) => f(row)),
    );
    if (this.op === "update")
      for (const row of matches) Object.assign(row, this.values);
    if (this.op === "delete")
      state.rows = state.rows.filter((row) => !matches.includes(row));
    resolve({
      data: this.isSingle ? (matches[0] ?? null) : matches,
      error: null,
    });
  }
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: () => new FakeQuery() }),
}));
vi.mock("@/lib/last-change/finish-save", () => ({ finishSave: vi.fn() }));

// ---------- tests ----------

const id = "3f2b8c1e-7d4a-4e6b-9c0d-1a2b3c4d5e6f";
const otherId = "4a3c9d2f-8e5b-4f7c-8d1e-2b3c4d5e6f70";
const polo: ClothingItemInput = {
  id,
  name: "Knit polo",
  brand: "",
  type: "top",
  kind: "polo",
  colour: "cream",
  pattern: null,
  sleeve: null,
  length: null,
  fit: null,
  material: null,
  size: null,
};
const done = { ok: true, error: null };

beforeEach(() => {
  state.rows = [];
  state.isFailing = false;
  vi.mocked(finishSave).mockReset();
});

describe("adding and editing", () => {
  it("adds one piece even when the same save is retried", async () => {
    expect(await addItem(polo)).toEqual(done);
    expect(await addItem({ ...polo, name: "Polo" })).toEqual(done);
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0]).toMatchObject({ id, name: "Polo", brand: null });
  });

  it("never brings back a piece deleted in another tab", async () => {
    expect(await editItem(polo)).toEqual({
      ok: false,
      error: "this item was deleted",
    });
    expect(state.rows).toEqual([]);
  });

  it("keeps a piece in the laundry when it is edited", async () => {
    state.rows = [{ id, away_since: "2027-01-01T00:00:00Z" }];
    await editItem(polo);
    expect(state.rows[0]).toMatchObject({
      name: "Knit polo",
      away_since: "2027-01-01T00:00:00Z",
    });
  });

  it("refuses invalid input before touching the database", async () => {
    expect(await addItem({ ...polo, fit: "bootcut" })).toMatchObject({
      ok: false,
    });
    expect(state.rows).toEqual([]);
  });
});

describe("laundry", () => {
  it("keeps the first date when a piece is sent again", async () => {
    state.rows = [
      { id, away_since: "2027-01-01T00:00:00Z" },
      { id: otherId, away_since: null },
    ];
    expect(await sendToLaundry([id, otherId])).toEqual(done);
    expect(state.rows[0].away_since).toBe("2027-01-01T00:00:00Z");
    expect(state.rows[1].away_since).not.toBeNull();
  });

  it("brings back only the chosen pieces", async () => {
    state.rows = [
      { id, away_since: "2027-01-01T00:00:00Z" },
      { id: otherId, away_since: "2027-01-01T00:00:00Z" },
    ];
    expect(await bringBack([id])).toEqual(done);
    expect(state.rows.map((row) => row.away_since)).toEqual([
      null,
      "2027-01-01T00:00:00Z",
    ]);
  });
});

it("counts deleting a piece that is already gone as success", async () => {
  state.rows = [{ id }];
  expect(await deleteItem(id)).toEqual(done);
  expect(await deleteItem(id)).toEqual(done);
  expect(state.rows).toEqual([]);
});

describe.each([
  ["addItem", () => addItem(polo)],
  ["editItem", () => editItem(polo)],
  ["deleteItem", () => deleteItem(id)],
  ["sendToLaundry", () => sendToLaundry([id])],
  ["bringBack", () => bringBack([id])],
])("%s", (_name, run) => {
  beforeEach(() => {
    state.rows = [{ id, away_since: null }];
  });

  it("moves the last change date after a save", async () => {
    expect(await run()).toEqual(done);
    expect(finishSave).toHaveBeenCalledOnce();
  });

  it("reports a failed write and leaves the date alone", async () => {
    state.isFailing = true;
    expect(await run()).toEqual({
      ok: false,
      error: "failed to save clothes: fetch failed",
    });
    expect(finishSave).not.toHaveBeenCalled();
  });
});
