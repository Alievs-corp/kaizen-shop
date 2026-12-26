"use client";

import { useSyncExternalStore } from "react";

import { askToSignIn, onPersonChange } from "@/components/store/session-store";
import type { ProductRequest, User, Vote } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { createVoteStore } from "@/lib/votes";

export type VoteProblem = { id: string; key: "voteFailed" | "voteClosed" };

const listeners = new Set<() => void>();

let problem: VoteProblem | null = null;

function report(next: VoteProblem | null) {
  if (problem === next) return;
  problem = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const votes = createVoteStore(
  (id, wanted) =>
    request<Vote>(`/api/backend/wishlist/requests/${id}/vote`, { method: wanted ? "PUT" : "DELETE" }),
  (id, wanted, error) => {
    const known = votes.read(id);
    const status = statusOf(error);
    if (status === 401 && known) {
      votes.forget();
      askToSignIn(() => votes.set(id, wanted, known));
      return;
    }
    report({ id, key: status === 404 ? "voteClosed" : "voteFailed" });
  },
);

onPersonChange(() => votes.forget());

export function vote(item: ProductRequest, wanted: boolean, user: User | null | undefined) {
  report(null);
  const known = votes.read(item.id) ?? { voted: item.voted, voteCount: item.voteCount };
  if (user === null) askToSignIn(() => votes.set(item.id, wanted, known));
  else votes.set(item.id, wanted, known);
}

export function useVote(item: ProductRequest): Vote {
  return (
    useSyncExternalStore(
      votes.subscribe,
      () => votes.read(item.id),
      () => null,
    ) ?? item
  );
}

export function useVoteProblem(id: string): VoteProblem["key"] | null {
  return useSyncExternalStore(
    subscribe,
    () => (problem?.id === id ? problem.key : null),
    () => null,
  );
}
