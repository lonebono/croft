// @vitest-environment node
// Server code: jsdom's timeout error is not the one Node throws
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askForOutfits } from "./stylist";
import { AWAY, makeItem } from "./test-clothes";

const items = [
  makeItem("id-away", "top", { ...AWAY, kind: "henley" }),
  makeItem("id-top", "top", {
    size: "M",
    brand: "Uniqlo",
    sleeve: "short",
    fit: "relaxed",
  }),
  makeItem("id-bottom", "bottom", { kind: "jeans", colour: "navy" }),
  makeItem("id-shoes", "shoes", { kind: "loafers", colour: "brown" }),
];
// 1 = top, 2 = bottom, 3 = shoes: the piece in the laundry has no number
const good = {
  vibe: "Slow Sunday",
  scene: "coffee \u2014 then a walk",
  pieces: [1, 2, 3],
};

const fetchMock = vi.fn<typeof fetch>();
const replyWith = (text: string, status = "completed") =>
  fetchMock.mockResolvedValue(
    Response.json({
      status,
      steps: [
        { type: "thought" },
        { type: "model_output", content: [{ type: "text", text }] },
      ],
    }),
  );
const suggest = (...outfits: unknown[]) =>
  replyWith(JSON.stringify({ outfits }));
const sentBody = () => String(fetchMock.mock.calls[0][1]?.body);

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GEMINI_API_KEY", "test-key");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("what is sent", () => {
  it("numbers the clothes at home and leaves laundry out", async () => {
    suggest(good);
    await askForOutfits(items);
    const { input, store } = JSON.parse(sentBody());
    expect(input).toContain(
      "1. top, polo, cream, short sleeve, relaxed fit, Uniqlo\n2. bottom, jeans, navy\n3. shoes, loafers, brown",
    );
    expect(input).not.toContain("henley");
    expect(store).toBe(false);
  });

  it("never sends names, sizes, ids or the city", async () => {
    suggest(good);
    await askForOutfits(items);
    expect(sentBody()).not.toMatch(/My id|id-|, M\b|manila/i);
    expect(sentBody()).toContain("hot, humid city");
  });

  it("asks nothing when the clothes at home can't make an outfit", async () => {
    await expect(askForOutfits(items.slice(0, 3))).rejects.toThrow(
      "need at least a top, a bottom and shoes",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says so when the key is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(askForOutfits(items)).rejects.toThrow("GEMINI_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("what comes back", () => {
  it("turns numbers into ids, in lowercase and without em dashes", async () => {
    suggest({ ...good, pieces: [1, 2, 3, 3] });
    expect(await askForOutfits(items)).toEqual([
      {
        vibe: "slow sunday",
        scene: "coffee, then a walk",
        itemIds: ["id-top", "id-bottom", "id-shoes"],
      },
    ]);
  });

  it.each([
    ["an invented piece", { ...good, pieces: [1, 2, 3, 4] }],
    ["number 0", { ...good, pieces: [0, 1, 2, 3] }],
    ["no shoes", { ...good, pieces: [1, 2] }],
    ["an empty vibe", { ...good, vibe: " " }],
    ["the wrong shape", { pieces: "1, 2, 3" }],
  ])("drops an outfit with %s and keeps the rest", async (_name, bad) => {
    suggest(bad, good);
    expect(await askForOutfits(items)).toHaveLength(1);

    suggest(bad);
    await expect(askForOutfits(items)).rejects.toThrow(
      "none of the new ideas could be worn",
    );
  });

  it.each([
    ["an answer that isn't JSON", () => replyWith("sorry, no")],
    ["JSON without outfits", () => replyWith("{}")],
    ["an answer that was cut off", () => replyWith("{}", "incomplete")],
    [
      "a reply that isn't JSON",
      () => fetchMock.mockResolvedValue(new Response("<html>")),
    ],
  ])("explains %s", async (_name, reply) => {
    reply();
    await expect(askForOutfits(items)).rejects.toThrow("couldn't be read");
  });
});

describe("when the request fails", () => {
  it.each([
    ["a timeout", new DOMException("", "TimeoutError"), "took too long"],
    ["no connection", new TypeError("fetch failed"), "couldn't reach"],
  ])("explains %s", async (_name, error, message) => {
    fetchMock.mockRejectedValue(error);
    await expect(askForOutfits(items)).rejects.toThrow(message);
  });

  it.each([
    [429, "free limit for ideas is used up"],
    [503, "isn't available (503)"],
  ])("explains a %i from both models", async (status, message) => {
    fetchMock.mockImplementation(async () => new Response("{}", { status }));
    await expect(askForOutfits(items)).rejects.toThrow(message);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks the second model when the first is overloaded", async () => {
    suggest(good);
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 503 }));
    expect(await askForOutfits(items)).toHaveLength(1);
    const models = fetchMock.mock.calls.map(
      ([, init]) => JSON.parse(String(init?.body)).model,
    );
    expect(models).toEqual(["gemini-3.8-flash", "gemini-3.5-flash-lite"]);
  });

  it("doesn't ask the second model about a refused request", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 400 }));
    await expect(askForOutfits(items)).rejects.toThrow("(400)");
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
