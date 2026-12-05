import { createHash } from "node:crypto";

/**
 * 휴대폰 번호는 알림 발송에 반드시 필요하므로 원문을 저장하되,
 * 중복 판별·통계에는 원문 대신 salt가 섞인 해시를 쓴다.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (digits.length === 0) return null;

  let local = digits;
  if (local.startsWith("82")) {
    local = `0${local.slice(2)}`;
  } else if (local.startsWith("10") && local.length === 10) {
    local = `0${local}`;
  }

  if (!/^01[016789]\d{7,8}$/.test(local)) return null;
  // 010은 11자리만 유효하다(010-1234-567 같은 10자리 오입력 방지).
  if (local.startsWith("010") && local.length !== 11) return null;
  return local;
}

export function isValidMobile(input: string): boolean {
  return normalizePhone(input) !== null;
}

export function formatPhone(phone: string): string {
  const normalized = normalizePhone(phone) ?? phone.replace(/\D/g, "");
  if (normalized.length === 11) {
    return `${normalized.slice(0, 3)}-${normalized.slice(3, 7)}-${normalized.slice(7)}`;
  }
  if (normalized.length === 10) {
    return `${normalized.slice(0, 3)}-${normalized.slice(3, 6)}-${normalized.slice(6)}`;
  }
  return normalized;
}

/** 결과 화면에 보여 줄 가림 처리: 010-****-5678 */
export function maskPhone(phone: string): string {
  const normalized = normalizePhone(phone);
  if (!normalized) return "***";
  const formatted = formatPhone(normalized);
  const parts = formatted.split("-");
  if (parts.length !== 3) return formatted;
  return `${parts[0]}-****-${parts[2]}`;
}

export function hashPhone(phone: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${normalizePhone(phone) ?? phone}`).digest("hex");
}
