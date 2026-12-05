import { createHash } from "node:crypto";
import { normalizePhone } from "@/lib/phone";

/**
 * 휴대폰 번호 해시. 중복 판별·통계에는 원문 대신 이 값을 쓴다.
 * salt는 환경변수(ALERT_HASH_SALT)로 주입하며, salt가 없으면 복원이 쉬워지므로
 * 운영 배포 시 반드시 설정한다.
 */
export function hashPhone(phone: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${normalizePhone(phone) ?? phone}`).digest("hex");
}
