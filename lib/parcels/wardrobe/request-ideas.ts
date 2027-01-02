import type { SaveResult } from "@/lib/last-change/types";

// Called by client components. Not a Server Action: see the route.
export const requestIdeas = async (
  isAutomatic = false,
): Promise<SaveResult> => {
  try {
    const response = await fetch(
      `/wardrobe/ideas${isAutomatic ? "?auto=1" : ""}`,
      { method: "POST" },
    );
    // signed out: proxy.ts answers with the login page, which isn't JSON
    return await response.json();
  } catch (err) {
    console.error(err);
    return { ok: false, error: "couldn't get new ideas. try again." };
  }
};
