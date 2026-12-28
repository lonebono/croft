import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { LastChangeReadError, LastChangeWriteError } from "./errors";
import { getLastChange, recordChange } from "./queries";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const result = vi.fn();
const query = {
  select: vi.fn(() => query),
  update: vi.fn(() => query),
  eq: vi.fn(() => query),
  single: result,
  maybeSingle: result,
};
const from = vi.fn(() => query);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createClient).mockResolvedValue({ from } as never);
});

describe("getLastChange", () => {
  it("returns the date", async () => {
    const changed_at = "2026-12-28T11:00:00+00:00";
    result.mockResolvedValue({ data: { changed_at }, error: null });

    expect(await getLastChange()).toBe(changed_at);
    expect(from).toHaveBeenCalledWith("last_change");
  });

  it("throws a read error when the read fails", async () => {
    result.mockResolvedValue({ data: null, error: { message: "offline" } });
    await expect(getLastChange()).rejects.toBeInstanceOf(LastChangeReadError);
  });
});

describe("recordChange", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-28T11:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets the one row to the current time", async () => {
    result.mockResolvedValue({ data: { id: true }, error: null });
    await recordChange();

    expect(query.update).toHaveBeenCalledExactlyOnceWith({
      changed_at: "2026-12-28T11:00:00.000Z",
    });
    expect(query.eq).toHaveBeenCalledWith("id", true);
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ["a database error", { data: null, error: { message: "offline" } }],
    ["no row updated (RLS)", { data: null, error: null }],
  ])("logs %s instead of throwing", async (_name, response) => {
    result.mockResolvedValue(response);
    await expect(recordChange()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.any(LastChangeWriteError),
    );
  });

  it("logs a client that can't be created instead of throwing", async () => {
    const missing = new AppError("no env", "MISSING_ENV");
    vi.mocked(createClient).mockRejectedValue(missing);
    await expect(recordChange()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledExactlyOnceWith(missing);
  });
});
