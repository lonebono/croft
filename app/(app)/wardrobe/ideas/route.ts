import { refillIdeas } from "@/lib/parcels/wardrobe/ideas";

// POST /wardrobe/ideas: ask the stylist for a new batch. With ?auto=1, only if
// the saved one is old or used up.
//
// A route, not a Server Action like every other save: the answer can take half
// a minute, and a browser runs its actions one at a time, so sending a piece to
// the laundry would have to wait for it.
//
// proxy.ts gates it, and row level security refuses a signed-out read before
// anything is sent to the stylist. The session cookie is SameSite=Lax, so
// another site can't call it with my session.
export const POST = async (request: Request): Promise<Response> => {
  const isAutomatic = new URL(request.url).searchParams.get("auto") === "1";
  return Response.json(await refillIdeas(isAutomatic));
};
