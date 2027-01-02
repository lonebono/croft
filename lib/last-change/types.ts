// What every save action returns, whatever the parcel. Expected failures come
// back as `error`; unexpected ones throw.
export type SaveResult = { ok: boolean; error: string | null };
export type DeleteResult = SaveResult;
