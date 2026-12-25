export const maxFavourites = 100;

export type FavouriteList = { owner: string | null; ids: string[] };

export const noFavourites: FavouriteList = { owner: null, ids: [] };

const idPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function parseFavourites(text: string | null): FavouriteList {
  try {
    const value: unknown = JSON.parse(text ?? "null");
    if (typeof value !== "object" || value === null) return noFavourites;
    const { owner, ids } = value as Record<string, unknown>;
    if (!Array.isArray(ids)) return noFavourites;
    const known = ids.filter((id): id is string => typeof id === "string" && idPattern.test(id));
    return { owner: typeof owner === "string" ? owner : null, ids: [...new Set(known)].slice(0, maxFavourites) };
  } catch {
    return noFavourites;
  }
}

export function withFavourite(ids: readonly string[], id: string, wanted: boolean): string[] {
  const rest = ids.filter((item) => item !== id);
  if (!wanted) return rest;
  return ids.includes(id) ? [...ids] : [id, ...rest];
}

export function withPending(ids: readonly string[], pending: ReadonlyMap<string, boolean>): string[] {
  let next = [...ids];
  for (const [id, wanted] of pending) next = withFavourite(next, id, wanted);
  return next;
}
