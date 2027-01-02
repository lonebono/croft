import { beforeEach, describe, expect, it, vi } from "vitest";
import { StylistError } from "./errors";
import { refillIdeas } from "./ideas";
import { askForOutfits } from "./stylist";
import { makeItem } from "./test-clothes";

// ---------- in-memory Supabase ----------
// Only what the outfit queries use. Real constraints and RLS still need a real
// save.

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  failingOp: "",
  now: "",
}));

class FakeQuery {
  private op = "select";
  private rows: Row[] = [];
  private before = "";
  constructor(private table: string) {}

  select() {
    return this;
  }
  order() {
    return this;
  }
  insert(rows: Row[]) {
    this.op = "insert";
    this.rows = rows.map((row) => ({ ...row, created_at: state.now }));
    return this;
  }
  delete() {
    this.op = "delete";
    return this;
  }
  lt(_column: string, value: string) {
    this.before = value;
    return this;
  }
  then(resolve: (value: unknown) => void) {
    if (state.failingOp === this.op)
      return resolve({ data: null, error: { message: "fetch failed" } });
    const rows = state.tables[this.table];
    if (this.op === "insert") rows.push(...this.rows);
    if (this.op === "delete")
      state.tables[this.table] = rows.filter(
        (row) => String(row.created_at) >= this.before,
      );
    resolve({ data: this.op === "insert" ? this.rows : rows, error: null });
  }
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from: (table: string) => new FakeQuery(table) }),
}));
vi.mock("./stylist", () => ({ askForOutfits: vi.fn() }));

// ---------- tests ----------

const done = { ok: true, error: null };
const itemIds = ["top", "bottom", "shoes"];
const row = (vibe: string, created_at: string) => ({
  id: vibe,
  vibe,
  scene: "s",
  item_ids: itemIds,
  batch_id: vibe,
  created_at,
});
const vibes = () => state.tables.outfits.map((outfit) => outfit.vibe);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  state.now = new Date().toISOString();
  state.failingOp = "";
  state.tables = {
    clothing_items: (["top", "bottom", "shoes"] as const).map((type) => ({
      ...makeItem(type, type),
      away_since: null,
    })),
    outfits: [row("old", "2020-01-01T00:00:00.000Z")],
  };
  vi.mocked(askForOutfits)
    .mockReset()
    .mockResolvedValue([{ vibe: "new", scene: "s", itemIds }]);
});

describe("refillIdeas", () => {
  it("replaces the old batch", async () => {
    expect(await refillIdeas(false)).toEqual(done);
    expect(vibes()).toEqual(["new"]);
  });

  it("keeps a batch another browser saved a moment later", async () => {
    state.tables.outfits.push(row("theirs", "2999-01-01T00:00:00.000Z"));
    await refillIdeas(false);
    expect(vibes()).toEqual(["theirs", "new"]);
  });

  it("keeps the old batch when the stylist fails", async () => {
    vi.mocked(askForOutfits).mockRejectedValue(new StylistError("too long"));
    expect(await refillIdeas(false)).toEqual({ ok: false, error: "too long" });
    expect(vibes()).toEqual(["old"]);
  });

  it("keeps the old batch when saving fails", async () => {
    state.failingOp = "insert";
    expect(await refillIdeas(false)).toMatchObject({ ok: false });
    expect(vibes()).toEqual(["old"]);
  });

  it("counts as done when only the cleanup fails", async () => {
    state.failingOp = "delete";
    expect(await refillIdeas(false)).toEqual(done);
    expect(vibes()).toEqual(["old", "new"]);
  });

  it("skips an automatic refill that is no longer needed", async () => {
    state.tables.outfits = [row("fresh", state.now)];
    expect(await refillIdeas(true)).toEqual(done);
    expect(askForOutfits).not.toHaveBeenCalled();

    await refillIdeas(false);
    expect(askForOutfits).toHaveBeenCalledOnce();
  });

  it("refills automatically when the batch is old", async () => {
    await refillIdeas(true);
    expect(vibes()).toEqual(["new"]);
  });
});
