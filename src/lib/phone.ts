/**
 * 휴대폰 번호 정규화·검증·표시. 브라우저(클라이언트 컴포넌트)에서도 쓰이므로
 * Node 전용 모듈(node:crypto)을 import하지 않는다. 해시는 phone-hash.ts에 있다.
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
  const [head, , tail] = formatPhone(normalized).split("-");
  return `${head}-****-${tail ?? ""}`;
}
