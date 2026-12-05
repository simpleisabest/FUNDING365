import { beforeEach, describe, expect, it } from "vitest";
import { handlePixelEvent, resetPixelStoreForTest } from "../src/lib/pixel/server";

function eventRequest(body: unknown, init: RequestInit = {}): Request {
  return new Request("https://example.com/api/pixel/event", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://example.com", host: "example.com" },
    body: JSON.stringify(body),
    ...init,
  });
}

describe("POST /api/pixel/event", () => {
  beforeEach(() => resetPixelStoreForTest());

  it("records a first-party page view without identifying anyone", async () => {
    const response = await handlePixelEvent(eventRequest({ event: "page_view", path: "/consultation" }));
    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ ok: true, recorded: true, event: "page_view", identified: false, messagingEligible: false });
  });

  it("marks a returning visitor and derives one revisit event", async () => {
    const visitor = "pxv_0123456789abcdef0123456789abcdef";
    await handlePixelEvent(eventRequest({ event: "page_view", path: "/", visitor, returning: false }));
    const response = await handlePixelEvent(eventRequest({ event: "page_view", path: "/", visitor, returning: true }));
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.returning).toBe(true);
    expect(body.messagingEligible).toBe(false);
  });

  it("rejects unknown events, foreign origins, non-JSON and oversized bodies", async () => {
    expect((await handlePixelEvent(eventRequest({ event: "purchase" }))).status).toBe(400);
    expect(
      (await handlePixelEvent(eventRequest({ event: "page_view" }, { headers: { "content-type": "application/json", origin: "https://other.example", host: "example.com" } }))).status,
    ).toBe(403);
    expect(
      (await handlePixelEvent(eventRequest({ event: "page_view" }, { headers: { "content-type": "text/plain" } }))).status,
    ).toBe(415);
    const big = await handlePixelEvent(eventRequest({ event: "page_view", metadata: { surface: "x".repeat(4000) } }));
    expect([400, 413]).toContain(big.status);
  });

  it("answers a health check on GET with the fail-closed policy", async () => {
    const response = await handlePixelEvent(new Request("https://example.com/api/pixel/event"));
    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ ok: true, policy: "fail-closed" });
  });
});
