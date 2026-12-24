import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("environment defaults", () => {
  it("falls back when a variable is set but empty", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("API_URL", "");
    const env = await import("./env");
    expect(env.siteUrl).toBe("http://localhost:3000");
    expect(env.apiUrl).toBe("http://localhost:8080/api/v1");
  });
});
