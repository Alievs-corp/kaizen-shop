"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { User } from "@/lib/api/types";
import { request } from "@/lib/backend";

type State = { user: User | null | undefined; afterSignIn: (() => void) | null };

const unknown: State = { user: undefined, afterSignIn: null };
const listeners = new Set<() => void>();
const knownListeners = new Set<(user: User | null) => void>();
const personListeners = new Set<() => void>();

let state = unknown;
let loading = false;

function change(next: Partial<State>) {
  const before = state.user;
  state = { ...state, ...next };
  if (before !== undefined && before?.id !== state.user?.id) for (const listener of personListeners) listener();
  if (state.user !== undefined && (before === undefined || before?.id !== state.user?.id)) {
    for (const listener of knownListeners) listener(state.user);
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function onPersonChange(listener: () => void) {
  personListeners.add(listener);
  return () => personListeners.delete(listener);
}

export function onPersonKnown(listener: (user: User | null) => void) {
  knownListeners.add(listener);
  return () => knownListeners.delete(listener);
}

async function load() {
  if (loading || state.user !== undefined) return;
  loading = true;
  const user = await request<User | null>("/api/session").catch(() => null);
  loading = false;
  if (state.user === undefined) change({ user });
}

function useSessionState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => unknown,
  );
}

export function useSession() {
  const { user } = useSessionState();
  useEffect(() => void load(), []);
  return user;
}

export function currentUser() {
  return state.user ?? null;
}

export function knownUser() {
  return state.user;
}

export function useSignInRequest() {
  return useSessionState().afterSignIn;
}

export function askToSignIn(afterSignIn: () => void) {
  change({ user: null, afterSignIn });
}

export function updateUser(user: User) {
  change({ user });
}

export async function reloadUser() {
  const user = await request<User | null>("/api/session").catch(() => null);
  if (user && user.id === state.user?.id) change({ user });
}

export async function signOut() {
  await request<null>("/api/session", { method: "DELETE" });
  endSession();
}

export function endSession() {
  change({ user: null });
}

export function cancelSignIn() {
  if (state.afterSignIn) change({ afterSignIn: null });
}

export function completeSignIn(user: User) {
  const { afterSignIn } = state;
  change({ user, afterSignIn: null });
  afterSignIn?.();
}
