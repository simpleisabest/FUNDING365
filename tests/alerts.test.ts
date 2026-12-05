import { describe, expect, it } from "vitest";
import {
  alertSubscriptionSchema,
  NOTIFICATION_CONSENT_VERSION,
  PRIVACY_VERSION,
  toFieldErrors,
} from "@/lib/alerts/schema";
import { buildAlertRecord, dedupeKey } from "@/lib/alerts/repository";
import { rateLimit } from "@/lib/rate-limit";

const valid = {
  region: "서울",
  targets: ["소상공인"],
  phone: "010-1234-5678",
  consentPrivacy: true,
  consentNotification: true,
};

describe("알림 신청 검증", () => {
  it("최소 입력이면 통과한다", () => {
    const parsed = alertSubscriptionSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.region).toBe("서울");
      expect(parsed.data.categories).toBeUndefined();
    }
  });

  it("동의가 없으면 거부한다", () => {
    const noPrivacy = alertSubscriptionSchema.safeParse({ ...valid, consentPrivacy: false });
    expect(noPrivacy.success).toBe(false);
    if (!noPrivacy.success) {
      expect(toFieldErrors(noPrivacy.error).map((error) => error.field)).toContain("consentPrivacy");
    }
    const noNotify = alertSubscriptionSchema.safeParse({ ...valid, consentNotification: false });
    expect(noNotify.success).toBe(false);
  });

  it("대상을 고르지 않으면 거부한다", () => {
    expect(alertSubscriptionSchema.safeParse({ ...valid, targets: [] }).success).toBe(false);
  });

  it("휴대폰 번호 형식을 검사한다", () => {
    const invalid = alertSubscriptionSchema.safeParse({ ...valid, phone: "02-123-4567" });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toContain("휴대폰");
    }
  });

  it("알 수 없는 지역·분야는 거부한다", () => {
    expect(alertSubscriptionSchema.safeParse({ ...valid, region: "서울시" }).success).toBe(false);
    expect(
      alertSubscriptionSchema.safeParse({ ...valid, categories: ["우주개발"] }).success,
    ).toBe(false);
  });

  it("업종은 40자까지만 허용하고 공백은 버린다", () => {
    expect(alertSubscriptionSchema.safeParse({ ...valid, industry: "가".repeat(41) }).success).toBe(
      false,
    );
    const parsed = alertSubscriptionSchema.safeParse({ ...valid, industry: "   " });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.industry).toBeUndefined();
  });
});

describe("알림 레코드", () => {
  const parsed = alertSubscriptionSchema.parse({
    ...valid,
    categories: ["자금·융자"],
    ageBand: "40대",
    industry: "카페",
  });

  it("번호를 정규화하고 동의 이력을 남긴다", () => {
    const record = buildAlertRecord(parsed, { now: new Date("2026-12-05T09:00:00+09:00") });
    expect(record.phone).toBe("01012345678");
    expect(record.consent.privacyVersion).toBe(PRIVACY_VERSION);
    expect(record.consent.notificationVersion).toBe(NOTIFICATION_CONSENT_VERSION);
    expect(record.consent.agreedAt).toBe("2026-12-05T00:00:00.000Z");
    expect(record.id).toMatch(/^al_[0-9a-f]{20}$/);
  });

  it("원문 번호는 남기지 않고 해시만 중복 키에 쓴다", () => {
    const record = buildAlertRecord(parsed);
    const key = dedupeKey(record);
    expect(key).toHaveLength(64);
    expect(key).not.toContain(record.phone);
    expect(dedupeKey({ ...record, targets: ["중소기업"] })).not.toBe(key);
    expect(dedupeKey({ ...record })).toBe(key);
  });
});

describe("요청 제한", () => {
  it("윈도우 안에서 횟수를 넘기면 막는다", () => {
    const now = 1_000_000;
    const options = { limit: 2, windowMs: 60_000 };
    expect(rateLimit("test-ip", options, now).allowed).toBe(true);
    expect(rateLimit("test-ip", options, now + 1).allowed).toBe(true);
    const blocked = rateLimit("test-ip", options, now + 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(rateLimit("test-ip", options, now + 60_001).allowed).toBe(true);
    expect(rateLimit("other-ip", options, now + 2).allowed).toBe(true);
  });
});
