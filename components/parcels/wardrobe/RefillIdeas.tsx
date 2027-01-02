"use client";

import { useEffect } from "react";
import { requestIdeas } from "@/lib/parcels/wardrobe/request-ideas";
import { refreshPage } from "@/lib/refresh/actions";

const LAST_TRY = "wardrobe-ideas-last-try";
const HOUR_MS = 60 * 60 * 1000;

// Gets new outfit ideas in the background, then refreshes the page. Draws
// nothing. Render it only when ideas are needed; the server checks again.
// At most one try an hour in each browser, so a stylist that keeps failing
// isn't asked on every visit.
export const RefillIdeas = () => {
  useEffect(() => {
    const refill = async () => {
      const lastTry = Number(localStorage.getItem(LAST_TRY));
      if (Date.now() - lastTry < HOUR_MS) return;
      localStorage.setItem(LAST_TRY, String(Date.now()));

      // a failure is logged on the server; the tile keeps what it shows
      const result = await requestIdeas(true);
      if (!result.ok) return;
      try {
        await refreshPage();
      } catch (err) {
        console.error(err);
      }
    };

    void refill();
  }, []);

  return null;
};
