import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * 관리자 콘솔 인증.
 *
 * - 단일 운영자(대표님)만 쓰는 화면이라 계정 체계를 새로 만들지 않는다.
 * - 환경변수 SPONSOR_ADMIN_TOKEN(32자 이상 임의 문자열)을 정하면 그 값으로 로그인한다.
 *   정하지 않으면 관리자 화면 자체가 열리지 않는다(기본 닫힘).
 * - 브라우저에는 토큰 원문을 두지 않고, 토큰으로 만든 HMAC 서명만 httpOnly 쿠키에 담는다.
 */

export const SPONSOR_ADMIN_COOKIE = "f365_sponsor_admin";

const MESSAGE = "funding365-sponsor-admin-v1";

export function adminTokenConfigured(): boolean {
  return (process.env.SPONSOR_ADMIN_TOKEN?.trim().length ?? 0) >= 16;
}

export function adminCookieValue(token: string): string {
  return createHmac("sha256", token).update(MESSAGE).digest("hex");
}

export function verifyAdminCookie(value: string | undefined): boolean {
  const token = process.env.SPONSOR_ADMIN_TOKEN?.trim();
  if (!token || token.length < 16 || !value) return false;
  const expected = adminCookieValue(token);
  const given = Buffer.from(value, "utf8");
  const wanted = Buffer.from(expected, "utf8");
  if (given.length !== wanted.length) return false;
  return timingSafeEqual(given, wanted);
}

export function checkAdminToken(candidate: string): boolean {
  const token = process.env.SPONSOR_ADMIN_TOKEN?.trim();
  if (!token || token.length < 16) return false;
  const given = Buffer.from(candidate, "utf8");
  const wanted = Buffer.from(token, "utf8");
  if (given.length !== wanted.length) return false;
  return timingSafeEqual(given, wanted);
}
