import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Vote } from "@/lib/api/types";

import { createVoteStore, type VoteStore } from "./votes";

type Call = { wanted: boolean; resolve: (vote: Vote) => void; reject: (error: Error) => void };

const known: Vote = { voted: false, voteCount: 4 };

describe("vote store", () => {
  let calls: Call[];
  let store: VoteStore;
  const failed = vi.fn();

  beforeEach(() => {
    calls = [];
    failed.mockReset();
    store = createVoteStore(
      (_, wanted) => new Promise<Vote>((resolve, reject) => calls.push({ wanted, resolve, reject })),
      failed,
    );
  });

  function call(index: number): Call {
    const found = calls[index];
    if (!found) throw new Error(`Request ${index} was not sent`);
    return found;
  }

  it("shows the vote before the server answers", () => {
    const listener = vi.fn();
    store.subscribe(listener);
    store.set("a", true, known);
    expect(store.read("a")).toEqual({ voted: true, voteCount: 5 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(calls.map(({ wanted }) => wanted)).toEqual([true]);
  });

  it("takes the count from the server once it answers", async () => {
    store.set("a", true, known);
    call(0).resolve({ voted: true, voteCount: 9 });
    await vi.waitFor(() => expect(store.read("a")).toEqual({ voted: true, voteCount: 9 }));
    expect(failed).not.toHaveBeenCalled();
  });

  it("returns to the previous vote when the request fails", async () => {
    const error = new Error("offline");
    store.set("a", true, known);
    call(0).reject(error);
    await vi.waitFor(() => expect(failed).toHaveBeenCalledWith("a", true, error));
    expect(store.read("a")).toEqual(known);
  });

  it("restores a withdrawn vote when the request fails", async () => {
    const voted: Vote = { voted: true, voteCount: 4 };
    store.set("a", false, voted);
    expect(store.read("a")).toEqual({ voted: false, voteCount: 3 });
    call(0).reject(new Error("offline"));
    await vi.waitFor(() => expect(store.read("a")).toEqual(voted));
  });

  it("can be voted again after a failure", async () => {
    store.set("a", true, known);
    call(0).reject(new Error("offline"));
    await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
    store.set("a", true, known);
    call(1).resolve({ voted: true, voteCount: 5 });
    await vi.waitFor(() => expect(store.read("a")).toEqual({ voted: true, voteCount: 5 }));
  });

  it("sends one request at a time and settles on the last wish", async () => {
    store.set("a", true, known);
    store.set("a", false, known);
    expect(store.read("a")).toEqual(known);
    expect(calls).toHaveLength(1);
    call(0).resolve({ voted: true, voteCount: 5 });
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(call(1).wanted).toBe(false);
    call(1).resolve({ voted: false, voteCount: 7 });
    await vi.waitFor(() => expect(store.read("a")).toEqual({ voted: false, voteCount: 7 }));
    expect(calls).toHaveLength(2);
  });

  it("sends the last wish even when an earlier request failed", async () => {
    store.set("a", true, known);
    store.set("a", false, known);
    call(0).reject(new Error("timeout"));
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    expect(call(1).wanted).toBe(false);
    call(1).resolve({ voted: false, voteCount: 7 });
    await vi.waitFor(() => expect(store.read("a")).toEqual({ voted: false, voteCount: 7 }));
    expect(failed).not.toHaveBeenCalled();
  });

  it("forgets settled votes and keeps the ones on their way", async () => {
    store.set("a", true, known);
    store.set("b", true, known);
    call(0).resolve({ voted: true, voteCount: 6 });
    await vi.waitFor(() => expect(store.read("a")).toEqual({ voted: true, voteCount: 6 }));
    store.forget();
    expect(store.read("a")).toBeNull();
    expect(store.read("b")).toEqual({ voted: true, voteCount: 5 });
  });
});
