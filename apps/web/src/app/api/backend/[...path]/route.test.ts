import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";

import { POST } from "./route";

vi.mock("server-only", () => ({}));

const session = vi.hoisted(() => ({
  readTokens: vi.fn(),
  refreshSession: vi.fn(),
  clearSession: vi.fn(),
}));

vi.mock("@/lib/session", () => session);

const api = vi.fn<typeof fetch>();

function quote() {
  const request = new Request("http://shop.test/api/backend/cart/quote", {
    method: "POST",
    headers: { origin: "http://shop.test", host: "shop.test", "content-type": "application/json" },
    body: '{"items":[]}',
  });
  return POST(request, { params: Promise.resolve({ path: ["cart", "quote"] }) });
}

function sentTokens() {
  return api.mock.calls.map(([, init]) => new Headers(init?.headers).get("authorization"));
}

describe("backend proxy", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", api);
    api.mockImplementation(async () => new Response("{}", { status: 200 }));
    session.refreshSession.mockResolvedValue({ accessToken: "new" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("refreshes first when only the refresh token is left", async () => {
    session.readTokens.mockResolvedValue({ refreshToken: "refresh" });
    expect((await quote()).status).toBe(200);
    expect(sentTokens()).toEqual(["Bearer new"]);
  });

  it("sends a guest on without a refresh", async () => {
    session.readTokens.mockResolvedValue({});
    expect((await quote()).status).toBe(200);
    expect(sentTokens()).toEqual([null]);
    expect(session.refreshSession).not.toHaveBeenCalled();
  });

  it("uses a valid access token as it is", async () => {
    session.readTokens.mockResolvedValue({ accessToken: "old", refreshToken: "refresh" });
    await quote();
    expect(sentTokens()).toEqual(["Bearer old"]);
    expect(session.refreshSession).not.toHaveBeenCalled();
  });

  it("refreshes once after a 401 and repeats the same body", async () => {
    session.readTokens.mockResolvedValue({ accessToken: "old", refreshToken: "refresh" });
    api.mockResolvedValue(new Response("{}", { status: 401 }));
    expect((await quote()).status).toBe(401);
    expect(sentTokens()).toEqual(["Bearer old", "Bearer new"]);
    expect(session.refreshSession).toHaveBeenCalledTimes(1);
    const bodies = api.mock.calls.map(([, init]) => new TextDecoder().decode(init?.body as ArrayBuffer));
    expect(bodies).toEqual(['{"items":[]}', '{"items":[]}']);
  });

  it("clears a rejected session and goes on as a guest", async () => {
    session.readTokens.mockResolvedValue({ refreshToken: "refresh" });
    session.refreshSession.mockRejectedValue(new ApiError(401, "Expired", null));
    expect((await quote()).status).toBe(200);
    expect(sentTokens()).toEqual([null]);
    expect(session.clearSession).toHaveBeenCalledTimes(1);
  });

  it("keeps the session when the refresh is unavailable", async () => {
    session.readTokens.mockResolvedValue({ refreshToken: "refresh" });
    session.refreshSession.mockRejectedValue(new Error("offline"));
    expect((await quote()).status).toBe(502);
    expect(api).not.toHaveBeenCalled();
    expect(session.clearSession).not.toHaveBeenCalled();
  });

  it("answers 502 without a refresh when the API cannot be reached", async () => {
    session.readTokens.mockResolvedValue({ accessToken: "old", refreshToken: "refresh" });
    api.mockRejectedValue(new Error("offline"));
    expect((await quote()).status).toBe(502);
    expect(session.refreshSession).not.toHaveBeenCalled();
  });
});
