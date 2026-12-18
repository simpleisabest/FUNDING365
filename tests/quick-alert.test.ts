import { describe, expect, it } from "vitest";
import { createMemoryKv } from "@/lib/alerts/kv";
import {
  QUICK_ALERT_PREFIX,
  buildQuickAlertRecord,
  countQuickAlerts,
  quickAlertKey,
  quickAlertSchema,
  readQuickAlert,
  saveQuickAlert,
} from "@/lib/alerts/quick";

const VALID = { name: "홍길동", phone: "010-1234-5678", consent: true, source: "home-quick" };

describe("간편 알림 신청(성명 + 휴대폰)", () => {
  it("두 칸과 동의 1개면 통과한다", () => {
    const parsed = quickAlertSchema.safeParse(VALID);
    expect(parsed.success).toBe(true);
  });

  it("성명·휴대폰·동의가 없으면 거부한다", () => {
    const noName = quickAlertSchema.safeParse({ ...VALID, name: "김" });
    expect(noName.success).toBe(false);
    const badPhone = quickAlertSchema.safeParse({ ...VALID, phone: "02-123-4567" });
    expect(badPhone.success).toBe(false);
    const noConsent = quickAlertSchema.safeParse({ ...VALID, consent: false });
    expect(noConsent.success).toBe(false);
  });

  it("레코드 키에는 전화번호 원문이 들어가지 않는다", () => {
    const record = buildQuickAlertRecord(quickAlertSchema.parse(VALID), {
      now: new Date("2026-12-18T09:00:00+09:00"),
    });
    expect(record.phone).toBe("01012345678");
    expect(record.name).toBe("홍길동");
    const key = quickAlertKey(record.phoneHash);
    expect(key.startsWith(QUICK_ALERT_PREFIX)).toBe(true);
    expect(key).not.toContain("01012345678");
    expect(key).toMatch(/^lead:[0-9a-f]{32}$/);
  });

  it("같은 번호로 다시 신청하면 새 줄 대신 이름·시각만 갱신한다", async () => {
    const kv = createMemoryKv();
    const input = quickAlertSchema.parse(VALID);
    const first = await saveQuickAlert(kv, input, { now: new Date("2026-12-18T09:00:00+09:00") });
    expect(first.duplicate).toBe(false);
    expect(await countQuickAlerts(kv)).toBe(1);

    const second = await saveQuickAlert(
      kv,
      quickAlertSchema.parse({ ...VALID, name: "홍길순" }),
      { now: new Date("2026-12-18T10:00:00+09:00") },
    );
    expect(second.duplicate).toBe(true);
    expect(second.record.id).toBe(first.record.id);
    expect(second.record.name).toBe("홍길순");
    expect(second.record.createdAt).toBe("2026-12-18T00:00:00.000Z");
    expect(second.record.updatedAt).toBe("2026-12-18T01:00:00.000Z");
    expect(await countQuickAlerts(kv)).toBe(1);

    const stored = await readQuickAlert(kv, first.key);
    expect(stored?.name).toBe("홍길순");
  });

  it("서로 다른 번호는 다른 키에 저장된다", async () => {
    const kv = createMemoryKv();
    await saveQuickAlert(kv, quickAlertSchema.parse(VALID));
    await saveQuickAlert(kv, quickAlertSchema.parse({ ...VALID, phone: "010-9999-0001" }));
    expect(await countQuickAlerts(kv)).toBe(2);
  });
});
