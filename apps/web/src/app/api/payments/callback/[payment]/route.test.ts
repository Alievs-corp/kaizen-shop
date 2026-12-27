import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET, POST } from "./route";

const payment = "0b0e7a52-6a0c-4a37-9d6a-0f2f6f6b8a11";
const order = "5f0c6f0e-2f57-4d7a-8a53-3c0f5c1f9d22";

const context = (id: string) => ({ params: Promise.resolve({ payment: id }) });
const from = (method: string, body?: string) =>
  new Request(`http://0.0.0.0:3000/api/payments/callback/${payment}`, {
    method,
    body,
    headers: { origin: "https://pay.payriff.test" },
  });

function answer(status: number, data: unknown) {
  const fetched = vi.fn(async () => Response.json({ success: status < 300, message: "", data }, { status }));
  vi.stubGlobal("fetch", fetched);
  return fetched;
}

afterEach(() => vi.unstubAllGlobals());

describe("payment callback", () => {
  it("passes Payriff's request on without the order it claims", async () => {
    const fetched = answer(200, { orderId: order });
    const response = await POST(from("POST", '{"payload":{"paymentStatus":"APPROVED"}}'), context(payment));

    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain(order);
    expect(fetched).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`/payments/${payment}/callback$`)),
      expect.objectContaining({ method: "POST", body: undefined }),
    );
  });

  it("asks Payriff to try again while the payment cannot be checked", async () => {
    answer(503, null);
    expect((await POST(from("POST"), context(payment))).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect((await POST(from("POST"), context(payment))).status).toBe(502);
  });

  it("sends the shopper's browser to the result page on the public address", async () => {
    answer(200, { orderId: order });
    const response = await GET(from("GET"), context(payment));

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`http://localhost:3000/checkout/result?order=${order}`);
  });

  it("sends the buyer of a gift certificate to that certificate", async () => {
    answer(200, { orderId: null, certificateId: order });
    const response = await GET(from("GET"), context(payment));

    expect(response.headers.get("location")).toBe(`http://localhost:3000/checkout/result?certificate=${order}`);
  });

  it("still shows the result page when the payment cannot be checked", async () => {
    answer(503, null);
    const response = await GET(from("GET"), context(payment));

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost:3000/checkout/result");
  });

  it("refuses an address that is not a payment", async () => {
    const fetched = answer(200, { orderId: order });
    expect((await POST(from("POST"), context("../me"))).status).toBe(404);
    expect((await GET(from("GET"), context("x"))).headers.get("location")).toBe("http://localhost:3000/checkout/result");
    expect(fetched).not.toHaveBeenCalled();
  });
});
