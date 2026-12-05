import {
  PIXEL_CONSENT_STORAGE_KEY,
  PIXEL_VISITOR_PATTERN,
  PIXEL_VISITOR_STORAGE_KEY,
  createVisitorId,
  defaultPixelConsent,
  deniedPixelConsent,
  normalizePixelPath,
  parsePixelConfig,
  parsePixelConsent,
  sanitizePixelMetadata,
  serializePixelConsent,
  type PixelConfig,
  type PixelConsent,
  type PixelEventName,
} from "./core";

/**
 * 자체 재방문 픽셀 클라이언트.
 *
 * - 자사 이벤트는 first-party 수집 지점으로만 보낸다(외부 전송 없음).
 * - Meta Pixel 은 동의 전 `consent revoke`(개인 식별 쿠키 없음), GA4 는 Consent Mode 기본값 denied.
 * - 수집 지점·광고 ID 가 없으면 아무 것도 보내지 않고 조용히 꺼진다.
 */

/** 서버가 있는 사이트의 기본 수집 지점. 정적 사이트는 NEXT_PUBLIC_PIXEL_ENDPOINT 만 쓴다. */
const DEFAULT_ENDPOINT: string | null = "/api/pixel/event";

const META_SCRIPT_ID = "px-meta-pixel";
const GA_SCRIPT_ID = "px-ga4";
const CTA_HREF_PATTERN =
  /(consult|contact|signup|sign-up|join|start|order|inquiry|quote|demo|apply|subscribe|download|purchase|kakao|talk)/i;

type FbqFunction = ((...args: unknown[]) => void) & { queue?: unknown[][] };
type GtagFunction = (...args: unknown[]) => void;

type PixelWindow = Window & {
  fbq?: FbqFunction;
  gtag?: GtagFunction;
  dataLayer?: unknown[];
  __pixel?: PixelBridge;
};

export type PixelBridge = Readonly<{
  track: (event: PixelEventName, metadata?: Record<string, string | number | boolean>) => void;
  consent: () => PixelConsent;
  setConsent: (next: Partial<PixelConsent>) => PixelConsent;
}>;

let started = false;
let config: PixelConfig = parsePixelConfig({});
let consent: PixelConsent = defaultPixelConsent;
let lastPath = "/";
let visitorId: string | null = null;
let returning = false;

function pixelWindow(): PixelWindow | null {
  return typeof window === "undefined" ? null : (window as PixelWindow);
}

function currentPath(): string {
  const target = pixelWindow();
  if (!target) return "/";
  return normalizePixelPath(target.location.pathname);
}

function readStoredConsent(): PixelConsent {
  const target = pixelWindow();
  if (!target) return deniedPixelConsent;
  try {
    const raw = target.localStorage.getItem(PIXEL_CONSENT_STORAGE_KEY);
    if (!raw) return defaultPixelConsent;
    return parsePixelConsent(JSON.parse(raw) as unknown);
  } catch {
    return deniedPixelConsent;
  }
}

function injectScript(id: string, src: string): void {
  if (typeof document === "undefined" || document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function gaConsentState(state: PixelConsent): Record<string, string> {
  return {
    ad_storage: state.advertising ? "granted" : "denied",
    ad_user_data: state.advertising ? "granted" : "denied",
    ad_personalization: state.advertising ? "granted" : "denied",
    analytics_storage: state.analytics ? "granted" : "denied",
  };
}

function ensureMetaPixel(target: PixelWindow): void {
  if (!config.metaPixelId) return;
  if (typeof target.fbq !== "function") {
    const fbq = ((...args: unknown[]) => {
      fbq.queue?.push(args);
    }) as FbqFunction;
    fbq.queue = [];
    target.fbq = fbq;
    injectScript(META_SCRIPT_ID, "https://connect.facebook.net/en_US/fbevents.js");
  }
  const fbq = target.fbq;
  if (!fbq) return;
  fbq("consent", consent.advertising ? "grant" : "revoke");
  fbq("init", config.metaPixelId);
}

function ensureGa4(target: PixelWindow): void {
  if (!config.gaMeasurementId) return;
  target.dataLayer = target.dataLayer ?? [];
  if (typeof target.gtag !== "function") {
    target.gtag = (...args: unknown[]) => {
      target.dataLayer?.push(args);
    };
  }
  const gtag = target.gtag;
  if (!gtag) return;
  gtag("consent", "default", gaConsentState(consent));
  gtag("js", new Date());
  gtag("config", config.gaMeasurementId, { send_page_view: false, anonymize_ip: true });
  injectScript(
    GA_SCRIPT_ID,
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaMeasurementId)}`,
  );
}

function ensureExternalPixels(): void {
  const target = pixelWindow();
  if (!target) return;
  ensureMetaPixel(target);
  ensureGa4(target);
}

function applyExternalConsent(): void {
  const target = pixelWindow();
  if (!target) return;
  if (config.metaPixelId && typeof target.fbq === "function") {
    target.fbq("consent", consent.advertising ? "grant" : "revoke");
  }
  if (config.gaMeasurementId && typeof target.gtag === "function") {
    target.gtag("consent", "update", gaConsentState(consent));
  }
}

const metaEventNames: Record<PixelEventName, string> = {
  page_view: "PageView",
  cta_click: "ViewContent",
  lead: "Lead",
  revisit: "ViewContent",
};

const ga4EventNames: Record<PixelEventName, string> = {
  page_view: "page_view",
  cta_click: "select_content",
  lead: "generate_lead",
  revisit: "revisit",
};

function trackExternalPixel(event: PixelEventName, path: string): void {
  const target = pixelWindow();
  if (!target) return;
  if (config.metaPixelId && typeof target.fbq === "function" && event !== "revisit") {
    target.fbq("track", metaEventNames[event], { path });
  }
  if (config.gaMeasurementId && typeof target.gtag === "function") {
    target.gtag("event", ga4EventNames[event], { page_path: path });
  }
}

function sendToCollector(event: PixelEventName, path: string, metadata?: Record<string, string | number | boolean>): void {
  const target = pixelWindow();
  const endpoint = config.endpoint ?? DEFAULT_ENDPOINT;
  if (!target || !endpoint) return;
  const body = JSON.stringify({
    event,
    path,
    returning: event === "page_view" ? returning : undefined,
    visitor: consent.analytics ? visitorId : null,
    metadata: sanitizePixelMetadata(metadata),
  });
  try {
    if (event === "page_view" && typeof target.navigator.sendBeacon === "function") {
      const sent = target.navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
      if (sent) return;
    }
    void target
      .fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        cache: "no-store",
        credentials: "same-origin",
        keepalive: true,
      })
      .catch(() => undefined);
  } catch {
    // 수집 실패는 사용자 경험에 영향을 주지 않는다.
  }
}

export function trackPixel(
  event: PixelEventName,
  metadata?: Record<string, string | number | boolean>,
): void {
  if (typeof window === "undefined") return;
  const path = currentPath();
  trackExternalPixel(event, path);
  sendToCollector(event, path, metadata);
}

export function getPixelConsent(): PixelConsent {
  return consent;
}

/** 동의 화면(가입 체크박스·쿠키 배너)에서만 호출한다. 저장에 실패해도 현재 탭에는 적용된다. */
export function setPixelConsent(next: Partial<PixelConsent>): PixelConsent {
  consent = Object.freeze({
    analytics: next.analytics ?? consent.analytics,
    advertising: next.advertising ?? consent.advertising,
    marketing: next.marketing ?? consent.marketing,
  });
  const target = pixelWindow();
  if (target) {
    try {
      target.localStorage.setItem(PIXEL_CONSENT_STORAGE_KEY, serializePixelConsent(consent));
    } catch {
      // 저장이 막힌 브라우저에서는 현재 방문에만 적용한다.
    }
  }
  applyExternalConsent();
  return consent;
}

function readVisitor(): { id: string | null; returning: boolean } {
  const target = pixelWindow();
  if (!target || !consent.analytics) return { id: null, returning: false };
  try {
    const existing = target.localStorage.getItem(PIXEL_VISITOR_STORAGE_KEY);
    if (existing && PIXEL_VISITOR_PATTERN.test(existing)) return { id: existing, returning: true };
    const created = createVisitorId();
    if (!created) return { id: null, returning: false };
    target.localStorage.setItem(PIXEL_VISITOR_STORAGE_KEY, created);
    return { id: created, returning: false };
  } catch {
    return { id: null, returning: false };
  }
}

function onPathChange(): void {
  const path = currentPath();
  if (path === lastPath) return;
  lastPath = path;
  trackPixel("page_view", { surface: "route" });
}

type HistoryArgs = [data: unknown, unused: string, url?: string | URL | null];

function bindNavigation(target: PixelWindow): void {
  const history = target.history;
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  history.pushState = function pushState(...args: HistoryArgs) {
    push(...args);
    onPathChange();
  };
  history.replaceState = function replaceState(...args: HistoryArgs) {
    replace(...args);
    onPathChange();
  };
  target.addEventListener("popstate", onPathChange);
}

function onDocumentClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const trigger = target.closest("a[href], button, [data-pixel-cta]");
  if (!(trigger instanceof Element)) return;
  const explicit = trigger.getAttribute("data-pixel-cta");
  const href = trigger.getAttribute("href") ?? "";
  const isCta =
    explicit !== null || CTA_HREF_PATTERN.test(href) || /^(tel|mailto):/i.test(href);
  if (!isCta) return;
  trackPixel("cta_click", {
    surface: explicit ?? trigger.tagName.toLowerCase(),
    position: (trigger.textContent ?? "").trim(),
  });
}

function onDocumentSubmit(event: Event): void {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  const surface = form.getAttribute("data-pixel-lead") ?? form.id ?? form.getAttribute("name") ?? "form";
  trackPixel("lead", { surface, step: "submit" });
}

export function startPixelTracking(): void {
  const target = pixelWindow();
  if (started || !target) return;
  started = true;

  config = parsePixelConfig({
    metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID,
    gaMeasurementId: process.env.NEXT_PUBLIC_GA_ID,
    gaMeasurementIdLegacy: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    endpoint: process.env.NEXT_PUBLIC_PIXEL_ENDPOINT,
  });
  consent = readStoredConsent();
  const visitor = readVisitor();
  visitorId = visitor.id;
  returning = visitor.returning;
  lastPath = currentPath();

  ensureExternalPixels();
  trackPixel("page_view", { surface: "load" });
  bindNavigation(target);
  target.document.addEventListener("click", onDocumentClick, { capture: true, passive: true });
  target.document.addEventListener("submit", onDocumentSubmit, { capture: true, passive: true });

  target.__pixel = { track: trackPixel, consent: () => consent, setConsent: setPixelConsent };
}

/** 테스트·핫리로드용. 앱 코드에서는 호출하지 않는다. */
export function resetPixelTrackingForTest(): void {
  started = false;
  config = parsePixelConfig({});
  consent = deniedPixelConsent;
  lastPath = "/";
  visitorId = null;
  returning = false;
}
