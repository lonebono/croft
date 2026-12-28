"use client";

import { useEffect } from "react";
import { refreshPage } from "@/lib/refresh/actions";

// Returning to a tab can fire both events at once
const SAME_RETURN_MS = 1000;

// Refetches the page when I come back to it, so a change saved in another
// browser shows up. Draws nothing. Add it to pages that only show data, never
// to a form: if its row was deleted elsewhere, a refresh would replace the form
// with "not found" and lose what was typed.
//
// A Server Action, not router.refresh(): when that one can't reach the server
// it reloads the whole page, which on a dropped connection is a browser error.
// A failed action can be caught, so the page just stays as it was.
export const RefreshOnReturn = () => {
  useEffect(() => {
    let lastRefresh = -Infinity;

    const refresh = async () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const now = performance.now();
      if (now - lastRefresh < SAME_RETURN_MS) return;
      lastRefresh = now;
      try {
        await refreshPage();
      } catch (err) {
        console.error(err);
      }
    };

    // another tab, or the phone's browser reopened
    document.addEventListener("visibilitychange", refresh);
    // another window, while this one stayed visible
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return null;
};
