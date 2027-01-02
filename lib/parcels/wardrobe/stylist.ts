// Server-only, and the only file that knows who the stylist is: Google's free
// Gemini tier, through the Interactions API.
// https://ai.google.dev/gemini-api/docs/interactions-overview
//
// Google may use what is sent to improve its products, so only numbered
// descriptions go out: no names, sizes, ids or city (SPEC: Wardrobe).
import { z } from "zod";
import { StylistError } from "./errors";
import { hasRequiredTypes, isHome, isWearable, MAX_PIECES } from "./outfits";
import type { ClothingItem, NewOutfit } from "./types";

const ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/interactions";
// Both free. The first has better taste but is often overloaded (503); the
// second then answers instead. Each has its own daily limit.
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"] as const;
// for one model; a busy one refuses at once, so two rarely add up
const TIMEOUT_MS = 45_000;
const IDEAS = 10;

const PROMPT = `You are a stylist with a strong sense of mood. Below is a numbered list of clothes. Suggest ${IDEAS} different outfits for a hot, humid city, each with its own vibe.

Rules for each outfit:
- pieces: numbers from the list only. Exactly one bottom and one pair of shoes, and at least one top. A layer, headwear and accessories are optional: at most one layer, one headwear, and ${MAX_PIECES} pieces in total
- vibe: 2 to 4 words, lowercase
- scene: one sentence under 20 words, lowercase, describing a moment this outfit belongs to. Never name a real place, person or brand
- No dashes as punctuation

Use as much of the list as you can across the outfits.

Clothes:
`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    outfits: {
      type: "array",
      minItems: 1,
      maxItems: IDEAS,
      items: {
        type: "object",
        properties: {
          vibe: { type: "string" },
          scene: { type: "string" },
          pieces: { type: "array", items: { type: "integer" } },
        },
        required: ["vibe", "scene", "pieces"],
      },
    },
  },
  required: ["outfits"],
};

// Only the parts we read
const replySchema = z.object({
  status: z.literal("completed"),
  steps: z.array(
    z.object({
      type: z.string(),
      content: z
        .array(z.object({ type: z.string(), text: z.string().optional() }))
        .optional(),
    }),
  ),
});

// Croft's text is lowercase and has no em dashes, whatever the model does
const line = (max: number) =>
  z
    .string()
    .transform((text) =>
      text
        .replace(/\s*[\u2013\u2014]\s*/g, ", ")
        .trim()
        .toLowerCase(),
    )
    .pipe(z.string().min(1).max(max));

const ideaSchema = z.object({
  vibe: line(60),
  scene: line(240),
  pieces: z.array(z.int()),
});
// Each outfit is checked on its own, so one bad one doesn't cost the rest
const ideasSchema = z.object({ outfits: z.array(z.unknown()) });

const describe = (item: ClothingItem): string =>
  [
    item.type,
    item.kind,
    item.colour,
    item.pattern,
    item.sleeve && item.sleeve !== "sleeveless"
      ? `${item.sleeve} sleeve`
      : item.sleeve,
    item.length && `${item.length} length`,
    item.fit && `${item.fit} fit`,
    item.material,
    item.brand,
  ]
    .filter(Boolean)
    .join(", ");

const isBusy = (status: number): boolean => status === 429 || status >= 500;

const send = async (
  input: string,
  [model, ...others]: readonly string[] = MODELS,
): Promise<unknown> => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new StylistError("outfit ideas need a GEMINI_API_KEY");

  let response: Response;
  let body: string;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        model,
        input,
        // on by default, which keeps the request on Google's side for a day
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // in here because the timeout also covers reading the reply
    body = await response.text();
  } catch (err) {
    throw new StylistError(
      err instanceof Error && err.name === "TimeoutError"
        ? "the stylist took too long. try again."
        : "couldn't reach the stylist. try again.",
      err,
    );
  }

  if (isBusy(response.status) && others.length > 0) {
    console.warn(`${model} answered ${response.status}, trying ${others[0]}`);
    return send(input, others);
  }
  if (response.status === 429)
    throw new StylistError(
      "the free limit for ideas is used up. try again later.",
      body,
    );
  if (!response.ok)
    throw new StylistError(
      `the stylist isn't available (${response.status}). try again later.`,
      body,
    );
  return parseJson(body);
};

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw unreadable(err);
  }
};

const unreadable = (cause: unknown) =>
  new StylistError("the stylist's answer couldn't be read. try again.", cause);

// Never returns an outfit that can't be worn: the model is asked nicely, but
// every piece it names is checked here.
export const askForOutfits = async (
  items: ClothingItem[],
): Promise<NewOutfit[]> => {
  // here as well as in the caller's hands: laundry must never be sent
  const home = items.filter(isHome);
  if (!hasRequiredTypes(home))
    throw new StylistError(
      "new ideas need at least a top, a bottom and shoes at home",
    );

  const list = home.map((item, i) => `${i + 1}. ${describe(item)}`).join("\n");
  const reply = replySchema.safeParse(await send(PROMPT + list));
  if (!reply.success) throw unreadable(reply.error);

  const text = reply.data.steps
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => part.text ?? "")
    .join("");
  const ideas = ideasSchema.safeParse(parseJson(text));
  if (!ideas.success) throw unreadable(ideas.error);

  const outfits = ideas.data.outfits.slice(0, IDEAS).flatMap((raw) => {
    const idea = ideaSchema.safeParse(raw);
    if (!idea.success) return [];

    const numbers = [...new Set(idea.data.pieces)];
    const pieces = numbers.flatMap((number) => home[number - 1] ?? []);
    // fewer pieces than numbers: it made one up
    if (pieces.length !== numbers.length || !isWearable(pieces)) return [];

    const { vibe, scene } = idea.data;
    return [{ vibe, scene, itemIds: pieces.map((piece) => piece.id) }];
  });
  if (outfits.length === 0)
    throw new StylistError("none of the new ideas could be worn. try again.");
  return outfits;
};
