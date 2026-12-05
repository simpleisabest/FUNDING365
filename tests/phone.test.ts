import { describe, expect, it } from "vitest";
import { normalizePhone, formatPhone, maskPhone, isValidMobile } from "@/lib/phone";
import { hashPhone } from "@/lib/phone-hash";

describe("휴대폰 번호 정규화", () => {
  it("하이픈·공백·국가번호를 흡수한다", () => {
    expect(normalizePhone("010-1234-5678")).toBe("01012345678");
    expect(normalizePhone("010 1234 5678")).toBe("01012345678");
    expect(normalizePhone("+82 10-1234-5678")).toBe("01012345678");
    expect(normalizePhone("821012345678")).toBe("01012345678");
  });

  it("구형 번호 형식도 허용한다", () => {
    expect(normalizePhone("011-123-4567")).toBe("0111234567");
  });

  it("휴대폰이 아닌 번호는 거부한다", () => {
    expect(normalizePhone("02-123-4567")).toBeNull();
    expect(normalizePhone("010-1234")).toBeNull();
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("abc")).toBeNull();
    expect(isValidMobile("010-1234-5678")).toBe(true);
    expect(isValidMobile("010-1234-567")).toBe(false);
  });

  it("표시용 포맷과 가림 처리", () => {
    expect(formatPhone("01012345678")).toBe("010-1234-5678");
    expect(formatPhone("0111234567")).toBe("011-123-4567");
    expect(maskPhone("010-1234-5678")).toBe("010-****-5678");
  });

  it("해시는 salt에 따라 달라지고 같은 입력에는 안정적이다", () => {
    const a = hashPhone("010-1234-5678", "salt-a");
    const b = hashPhone("01012345678", "salt-a");
    const c = hashPhone("010-1234-5678", "salt-b");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });
});
