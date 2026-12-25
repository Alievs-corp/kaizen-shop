import type { Vote } from "@/lib/api/types";

type Entry = { confirmed: Vote; wanted: boolean; sending: boolean; shown: Vote };

export type VoteStore = {
  subscribe: (listener: () => void) => () => void;
  read: (id: string) => Vote | null;
  set: (id: string, wanted: boolean, known: Vote) => void;
  forget: () => void;
};

function show({ confirmed, wanted }: Pick<Entry, "confirmed" | "wanted">): Vote {
  if (wanted === confirmed.voted) return confirmed;
  return { voted: wanted, voteCount: Math.max(0, confirmed.voteCount + (wanted ? 1 : -1)) };
}

export function createVoteStore(
  send: (id: string, wanted: boolean) => Promise<Vote>,
  onFailure: (id: string, wanted: boolean, error: unknown) => void,
): VoteStore {
  const entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();

  function update(entry: Entry) {
    entry.shown = show(entry);
    for (const listener of listeners) listener();
  }

  function settle(entry: Entry) {
    entry.wanted = entry.confirmed.voted;
    entry.sending = false;
    update(entry);
  }

  async function deliver(id: string, entry: Entry) {
    entry.sending = true;
    let target: boolean;
    do {
      target = entry.wanted;
      try {
        entry.confirmed = await send(id, target);
      } catch (error) {
        if (entry.wanted === target) {
          settle(entry);
          onFailure(id, target, error);
          return;
        }
      }
    } while (entry.wanted !== target);
    settle(entry);
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    read: (id) => entries.get(id)?.shown ?? null,
    set(id, wanted, known) {
      const entry = entries.get(id) ?? { confirmed: known, wanted: known.voted, sending: false, shown: known };
      entries.set(id, entry);
      entry.wanted = wanted;
      update(entry);
      if (!entry.sending && wanted !== entry.confirmed.voted) void deliver(id, entry);
    },
    forget() {
      for (const [id, entry] of entries) if (!entry.sending) entries.delete(id);
      for (const listener of listeners) listener();
    },
  };
}
