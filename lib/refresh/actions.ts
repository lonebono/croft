"use server";

import { refresh } from "next/cache";

// Sends the open page back with fresh data. Takes and returns nothing, so
// there is no input to validate.
export const refreshPage = async (): Promise<void> => {
  refresh();
};
