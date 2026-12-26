import { afterEach, describe, expect, it, vi } from "vitest";

import type { User } from "@/lib/api/types";

import { completeSignIn, endSession, onPersonChange, updateUser } from "./session-store";

function person(id: string, name = "Aysel"): User {
  return { id, name, phone: "+994501112233", role: "CUSTOMER", locale: "az", permissions: [] };
}

describe("onPersonChange", () => {
  let stop = () => {};

  afterEach(() => stop());

  it("fires when someone signs out or another person signs in, not when the profile changes", () => {
    completeSignIn(person("a"));
    const listener = vi.fn();
    const remove = onPersonChange(listener);
    stop = () => void remove();

    updateUser(person("a", "Leyla"));
    expect(listener).not.toHaveBeenCalled();

    endSession();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ id: "a" }));

    completeSignIn(person("b"));
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(null);
  });
});
