import { describe, expect, it } from "vitest";

import { noFavourites, parseFavourites, withFavourite, withPending } from "./favourites";

const a = "11111111-1111-4111-8111-111111111111";
const b = "22222222-2222-4222-8222-222222222222";
const c = "33333333-3333-4333-8333-333333333333";

describe("favourites", () => {
  it("survives broken storage", () => {
    for (const text of [null, "", "{", "[]", "3", '{"ids":"x"}']) expect(parseFavourites(text)).toEqual(noFavourites);
    expect(parseFavourites(JSON.stringify({ owner: 5, ids: [a, "../admin", a, 7, b] }))).toEqual({
      owner: null,
      ids: [a, b],
    });
  });

  it("puts a new favourite first and keeps the place of an old one", () => {
    expect(withFavourite([a], b, true)).toEqual([b, a]);
    expect(withFavourite([a, b], b, true)).toEqual([a, b]);
    expect(withFavourite([a, b], a, false)).toEqual([b]);
  });

  it("keeps taps that the server has not confirmed yet", () => {
    const pending = new Map([
      [a, false],
      [c, true],
    ]);
    expect(withPending([a, b], pending)).toEqual([c, b]);
  });
});
