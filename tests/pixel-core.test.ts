import { describe, expect, it } from "vitest";
import {
  PIXEL_VISITOR_PATTERN,
  createVisitorId,
  deniedPixelConsent,
  normalizePixelEndpoint,
  normalizePixelEvent,
  normalizePixelPath,
  parsePixelConfig,
  parsePixelConsent,
  sanitizePixelMetadata,
} from "../src/lib/pixel/core";

describe("pixel config", () => {
  it("turns empty or malformed settings into a silent off state", () => {
    const empty = parsePixelConfig({});
    expect(empty.metaPixelId).toBeNull();
    expect(empty.gaMeasurementId).toBeNull();
    expect(empty.endpoint).toBeNull();
    expect(parsePixelConfig({ metaPixelId: "abc", gaMeasurementId: "UA-123", endpoint: "http://insecure.example" }))
      .toMatchObject({ metaPixelId: null, gaMeasurementId: null, endpoint: null });
  });

  it("accepts only well-formed Meta/GA identifiers and https or same-origin endpoints", () => {
    const config = parsePixelConfig({
      metaPixelId: "123456789012345",
      gaMeasurementId: "G-ABC123XYZ",
      endpoint: "https://collect.example.com/pixel",
    });
    expect(config.metaPixelId).toBe("123456789012345");
    expect(config.gaMeasurementId).toBe("G-ABC123XYZ");
    expect(config.endpoint).toBe("https://collect.example.com/pixel");
    expect(normalizePixelEndpoint("/api/pixel/event")).toBe("/api/pixel/event");
    expect(normalizePixelEndpoint("//evil.example/pixel")).toBeNull();
    expect(normalizePixelEndpoint("javascript:alert(1)")).toBeNull();
  });

  it("keeps the legacy GA measurement variable working", () => {
    expect(parsePixelConfig({ gaMeasurementIdLegacy: "G-LEGACY123" }).gaMeasurementId).toBe("G-LEGACY123");
  });
});

describe("pixel events", () => {
  it("normalizes known events and aliases, rejects anything else", () => {
    expect(normalizePixelEvent("page_view")).toBe("page_view");
    expect(normalizePixelEvent("PageView")).toBe("page_view");
    expect(normalizePixelEvent("Lead")).toBe("lead");
    expect(normalizePixelEvent("cta_click")).toBe("cta_click");
    expect(normalizePixelEvent("")).toBeNull();
    expect(normalizePixelEvent("purchase")).toBeNull();
    expect(normalizePixelEvent(null)).toBeNull();
  });

  it("stores paths only, dropping queries, hashes and control characters", () => {
    expect(normalizePixelPath("/consultation?email=a@b.c#top")).toBe("/consultation");
    expect(normalizePixelPath("/blog/\u0000post")).toBe("/blog/post");
    expect(normalizePixelPath("https://evil.example/x")).toBe("/");
    expect(normalizePixelPath(undefined)).toBe("/");
  });

  it("never passes personal identifiers through metadata", () => {
    const metadata = sanitizePixelMetadata({
      surface: "hero",
      position: "  상담 신청  ",
      email: "someone@example.com",
      phone: "010-1234-5678",
      name: "홍길동",
      unexpected: "x".repeat(200),
      step: 2,
    });
    expect(metadata).toEqual({ surface: "hero", position: "상담 신청", step: 2 });
    expect(JSON.stringify(metadata)).not.toContain("@");
  });
});

describe("pixel consent", () => {
  it("treats missing or corrupted consent as fully denied", () => {
    expect(parsePixelConsent(undefined)).toEqual(deniedPixelConsent);
    expect(parsePixelConsent("analytics=true")).toEqual(deniedPixelConsent);
    expect(parsePixelConsent({ analytics: "yes", advertising: 1 })).toEqual(deniedPixelConsent);
  });

  it("keeps only explicit true grants", () => {
    expect(parsePixelConsent({ analytics: true, advertising: false, marketing: true })).toEqual({
      analytics: true,
      advertising: false,
      marketing: true,
    });
  });

  it("creates opaque visitor ids that match the server pattern", () => {
    const id = createVisitorId(() => "12345678-1234-1234-1234-123456789012");
    expect(id).not.toBeNull();
    expect(PIXEL_VISITOR_PATTERN.test(id ?? "")).toBe(true);
    expect(createVisitorId(() => "short")).toBeNull();
  });
});
