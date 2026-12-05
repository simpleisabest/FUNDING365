/**
 * 재방문 추적 픽셀 — 공통 계약.
 *
 * 원칙(법적 리스크 제로 · 코스트 제로)
 * - 이름·전화·이메일·IP·주소 같은 개인 식별 정보는 받지도 보내지도 않는다.
 * - 설정 값이 없거나 형식이 틀리면 조용히 꺼진 채로 남는다(오류·재시도 없음).
 * - 외부 광고 픽셀은 동의 전에는 개인 식별 쿠키를 쓰지 않는다.
 *   Meta: fbq('consent','revoke') · GA4: Consent Mode 기본값 denied
 */

export const pixelEvents = ["page_view", "cta_click", "lead", "revisit"] as const;
export type PixelEventName = (typeof pixelEvents)[number];

export type PixelConsent = Readonly<{
  /** 자사 익명 방문 집계·재방문 세기 */
  analytics: boolean;
  /** 외부 광고 픽셀(Meta)의 개인 식별 쿠키·리타게팅 */
  advertising: boolean;
  /** 재방문 알림·마케팅 메시지 발송 대상 */
  marketing: boolean;
}>;

/** 동의 UI가 없어도 안전한 기본값: 자사 익명 분석만 켠다. */
export const defaultPixelConsent: PixelConsent = Object.freeze({
  analytics: true,
  advertising: false,
  marketing: false,
});

/** 해석할 수 없는 동의 값은 전부 거부로 본다(Fail-Closed). */
export const deniedPixelConsent: PixelConsent = Object.freeze({
  analytics: false,
  advertising: false,
  marketing: false,
});

export const PIXEL_CONSENT_STORAGE_KEY = "px_consent";
export const PIXEL_VISITOR_STORAGE_KEY = "px_vid";
export const PIXEL_VISITOR_PATTERN = /^pxv_[a-z0-9]{16,48}$/;

export type PixelConfig = Readonly<{
  metaPixelId: string | null;
  gaMeasurementId: string | null;
  endpoint: string | null;
}>;

const META_PATTERN = /^\d{10,20}$/;
const GA_PATTERN = /^G-[A-Z0-9]{4,20}$/i;

/** NEXT_PUBLIC_* 값을 검증해 픽셀 설정으로 바꾼다. 잘못된 값은 null 로 조용히 무시한다. */
export function parsePixelConfig(
  raw: Readonly<{
    metaPixelId?: string;
    gaMeasurementId?: string;
    gaMeasurementIdLegacy?: string;
    endpoint?: string;
  }>,
): PixelConfig {
  const meta = (raw.metaPixelId ?? "").trim();
  const ga = (raw.gaMeasurementId ?? "").trim() || (raw.gaMeasurementIdLegacy ?? "").trim();
  return Object.freeze({
    metaPixelId: META_PATTERN.test(meta) ? meta : null,
    gaMeasurementId: GA_PATTERN.test(ga) ? ga : null,
    endpoint: normalizePixelEndpoint(raw.endpoint),
  });
}

/** 같은 출처 경로 또는 https URL 만 허용한다. 그 밖의 값은 비활성. */
export function normalizePixelEndpoint(value: string | undefined): string | null {
  const raw = (value ?? "").trim();
  if (raw.length === 0 || raw.length > 300) return null;
  if (raw.startsWith("//")) return null;
  if (raw.startsWith("/")) return raw;
  if (!raw.startsWith("https://")) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const EVENT_ALIASES: Readonly<Record<string, PixelEventName>> = Object.freeze({
  PageView: "page_view",
  pageView: "page_view",
  pageview: "page_view",
  Lead: "lead",
  generate_lead: "lead",
  CompleteRegistration: "lead",
  ctaClick: "cta_click",
  ViewContent: "cta_click",
  revisit_return: "revisit",
});

export function normalizePixelEvent(value: unknown): PixelEventName | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length === 0 || name.length > 64) return null;
  if ((pixelEvents as readonly string[]).includes(name)) return name as PixelEventName;
  return EVENT_ALIASES[name] ?? null;
}

/** 쿼리·해시·제어문자를 지우고 경로만 남긴다. URL 에 섞인 값도 저장하지 않는다. */
export function normalizePixelPath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const [pathPart = "/"] = value.split(/[?#]/);
  const cleaned = pathPart.replace(/[\u0000-\u001F\u007F]/g, "").slice(0, 200);
  return cleaned.startsWith("/") ? cleaned : "/";
}

export const pixelMetadataKeys = [
  "surface",
  "position",
  "locale",
  "source",
  "medium",
  "variant",
  "step",
  "tool",
  "kind",
] as const;

/** 허용된 짧은 메타데이터만 남긴다. 이메일·전화·이름 키는 어떤 형태로도 통과시키지 않는다. */
export function sanitizePixelMetadata(value: unknown): Record<string, string | number | boolean> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const output: Record<string, string | number | boolean> = {};
  for (const key of pixelMetadataKeys) {
    const item = input[key];
    if (typeof item === "boolean") output[key] = item;
    else if (typeof item === "number" && Number.isFinite(item)) output[key] = item;
    else if (typeof item === "string" && item.trim().length > 0) output[key] = item.trim().slice(0, 80);
  }
  return output;
}

export function parsePixelConsent(value: unknown): PixelConsent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return deniedPixelConsent;
  const record = value as Record<string, unknown>;
  return Object.freeze({
    analytics: record.analytics === true,
    advertising: record.advertising === true,
    marketing: record.marketing === true,
  });
}

export function serializePixelConsent(state: PixelConsent): string {
  return JSON.stringify({
    analytics: state.analytics === true,
    advertising: state.advertising === true,
    marketing: state.marketing === true,
  });
}

/** 재방문을 이어 세기 위한 불투명 ID. 개인 식별 정보가 아니며 형식이 맞을 때만 만든다. */
export function createVisitorId(randomId?: () => string): string | null {
  const source =
    randomId?.() ??
    (typeof globalThis.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : "");
  const compact = source.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 40);
  return compact.length >= 16 ? `pxv_${compact}` : null;
}
