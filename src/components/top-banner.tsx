"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * 전 사이트 통합 상단 배너 — BIZAITO 커맨드 센터가 정한 한 줄을 그린다.
 *
 * - 비자이토 공개 API(`/api/top-banner`)만 읽는다. 사이트별 설정은 없다.
 * - 문구·링크·색은 전부 응답에서 받는다. 이 파일에는 화면에 나갈 글자가 없다
 *   (다국어 사이트에서 한국어가 새지 않게 하려는 규칙).
 * - 닫으면 그 탭 세션 동안 다시 뜨지 않는다(sessionStorage).
 * - 클릭하면 새 탭으로 이동한다. 외부 유료 스폰서는 `rel="sponsored"`를 붙인다.
 * - 스타일은 인라인 CSS 한 벌로 끝낸다. 사이트마다 다른 Tailwind 설정에 기대지 않는다.
 * - 화면 언어는 <html lang>을 따른다. 한국어 페이지만 한국어, 나머지는 영어 문구.
 */

const ENDPOINT = "https://www.bizaito.com/api/top-banner";
const DISMISS_KEY = "bzt-top-banner-dismissed";

type Banner = {
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  href: string;
  bgColor?: string;
  textColor?: string;
  sponsorType?: "self" | "external";
};

type Labels = { close?: string; ad?: string; fallbackCta?: string };

const CSS = `
.bzt-banner{position:relative;z-index:60;width:100%;font-family:inherit;font-size:12px;line-height:1.4;letter-spacing:-.01em;text-align:start}
.bzt-banner__hit{position:absolute;inset:0;z-index:1;display:block;color:inherit;text-decoration:none}
.bzt-banner__sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.bzt-banner__hit:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
.bzt-banner__inner{position:relative;z-index:2;pointer-events:none;display:flex;align-items:center;gap:8px;min-height:40px;max-width:1680px;margin-inline:auto;padding-block:5px;padding-inline:12px 40px}
.bzt-banner__badge{flex:none;display:inline-flex;align-items:center;height:18px;padding-inline:6px;border-radius:5px;background:rgba(128,128,128,.22);background:color-mix(in srgb,currentColor 16%,transparent);font-size:10px;font-weight:800;letter-spacing:.06em}
.bzt-banner__text{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:0;flex:1 1 auto}
.bzt-banner__title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;font-size:12.5px}
.bzt-banner__sub{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;opacity:.82}
.bzt-banner__cta{flex:none;display:none;align-items:center;gap:4px;font-weight:700;font-size:12px;white-space:nowrap;opacity:.95}
.bzt-banner__close{position:absolute;inset-inline-end:5px;top:50%;transform:translateY(-50%);z-index:3;display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:999px;background:transparent;color:inherit;opacity:.62;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.bzt-banner__close:hover,.bzt-banner__close:focus-visible{opacity:1;background:rgba(128,128,128,.24);background:color-mix(in srgb,currentColor 18%,transparent);outline:none}
@media (min-width:768px){
.bzt-banner__inner{min-height:36px;gap:10px;padding-block:4px;padding-inline:16px 42px}
.bzt-banner__text{flex-direction:row;align-items:baseline;justify-content:flex-start;gap:6px}
.bzt-banner__title{font-size:13px}
.bzt-banner__sub{font-size:12px}
.bzt-banner__sub::before{content:"·";margin-inline-end:6px;opacity:.6}
.bzt-banner__cta{display:inline-flex}
}
`;

function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function TopBanner({ lang = "ko" }: { lang?: string } = {}) {
  const [banner, setBanner] = useState<Banner | null>(null);
  const [labels, setLabels] = useState<Labels>({});

  useEffect(() => {
    const controller = new AbortController();
    const documentLang = typeof document === "undefined" ? "" : document.documentElement.lang;
    const screenLang = (documentLang || lang).toLowerCase();
    const query = screenLang.startsWith("ko") ? "ko" : "en";
    fetch(`${ENDPOINT}?lang=${encodeURIComponent(query)}`, {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (!data || typeof data !== "object") return;
        const payload = data as { active?: Banner | null; labels?: Labels };
        const active = payload.active;
        if (!active || typeof active.title !== "string" || typeof active.href !== "string") return;
        const href = safeHttpUrl(active.href);
        if (!href) return;
        if (typeof active.id === "string" && active.id) {
          try {
            if (window.sessionStorage.getItem(DISMISS_KEY) === active.id) return;
          } catch {
            /* 저장소를 쓸 수 없는 브라우저는 그냥 보여 준다 */
          }
        }
        setLabels(payload.labels ?? {});
        setBanner({ ...active, href });
      })
      .catch(() => {
        /* 배너는 실패해도 사이트 기능에 영향이 없어야 한다 */
      });
    return () => controller.abort();
  }, [lang]);

  const dismiss = useCallback(() => {
    setBanner((current) => {
      if (current?.id) {
        try {
          window.sessionStorage.setItem(DISMISS_KEY, current.id);
        } catch {
          /* noop */
        }
      }
      return null;
    });
  }, []);

  if (!banner) return null;

  const isExternal = banner.sponsorType === "external";
  const badge = banner.badge || (isExternal ? (labels.ad ?? "") : "");
  const cta = banner.ctaLabel || labels.fallbackCta || "";
  const background = banner.bgColor || "#101B3C";
  const color = banner.textColor || "#FFFFFF";

  return (
    <aside className="bzt-banner" data-top-banner={banner.id} style={{ background, color }}>
      <a
        className="bzt-banner__hit"
        href={banner.href}
        target="_blank"
        rel={isExternal ? "noopener noreferrer sponsored nofollow" : "noopener noreferrer"}
      >
        <span className="bzt-banner__sr">{banner.title}</span>
      </a>
      <div className="bzt-banner__inner">
        {badge ? <span className="bzt-banner__badge">{badge}</span> : null}
        <span className="bzt-banner__text">
          <strong className="bzt-banner__title">{banner.title}</strong>
          {banner.subtitle ? <span className="bzt-banner__sub">{banner.subtitle}</span> : null}
        </span>
        {cta ? (
          <span className="bzt-banner__cta" aria-hidden="true">
            {cta}
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : null}
      </div>
      <button type="button" className="bzt-banner__close" onClick={dismiss} aria-label={labels.close}>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3.5 3.5l9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <style>{CSS}</style>
    </aside>
  );
}
