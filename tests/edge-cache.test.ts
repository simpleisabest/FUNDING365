import { describe, expect, it } from "vitest";
import { cacheKeyFor, isCacheableRequest, isStorableResponse } from "@/lib/edge-cache";

const PUBLIC_PATHS = [/^\/$/, /^\/programs\/[^/]+\/?$/, /^\/about\/?$/, /^\/privacy\/?$/, /^\/terms\/?$/];
const isPublicPath = (pathname: string) => PUBLIC_PATHS.some((pattern) => pattern.test(pathname));

const get = (path: string) => new Request(`https://fund.bizaito.com${path}`);

describe("엣지 캐시 판정", () => {
  it("공개 페이지는 캐시 대상이다", () => {
    for (const path of ["/", "/programs/abc-123", "/about", "/privacy", "/terms", "/?category=자금·융자"]) {
      expect(isCacheableRequest(get(path), isPublicPath), path).toBe(true);
    }
  });

  it("입찰·어드민·API·저장목록은 캐시하지 않는다", () => {
    for (const path of ["/sponsor", "/sponsor/home-banner", "/sponsor-admin", "/api/programs", "/saved", "/programs"]) {
      expect(isCacheableRequest(get(path), isPublicPath), path).toBe(false);
    }
  });

  it("RSC 프리페치·인증 요청·비GET은 캐시하지 않는다", () => {
    expect(isCacheableRequest(new Request("https://fund.bizaito.com/", { headers: { rsc: "1" } }), isPublicPath)).toBe(false);
    expect(isCacheableRequest(get("/?_rsc=abc"), isPublicPath)).toBe(false);
    expect(
      isCacheableRequest(new Request("https://fund.bizaito.com/", { headers: { authorization: "Bearer x" } }), isPublicPath),
    ).toBe(false);
    expect(isCacheableRequest(new Request("https://fund.bizaito.com/", { method: "POST" }), isPublicPath)).toBe(false);
  });

  it("캐시 키는 쿼리를 포함하고 가상 호스트만 쓴다", () => {
    const url = new URL(cacheKeyFor(get("/?category=자금·융자&page=2"), "https://funding365.edge-cache.invalid").url);
    expect(url.origin).toBe("https://funding365.edge-cache.invalid");
    expect(url.pathname).toBe("/");
    expect(url.searchParams.get("category")).toBe("자금·융자");
    expect(url.searchParams.get("page")).toBe("2");
  });

  it("Set-Cookie가 붙은 응답과 HTML이 아닌 응답은 저장하지 않는다", () => {
    const html = { "content-type": "text/html; charset=utf-8" };
    expect(isStorableResponse(new Response("<html></html>", { status: 200, headers: html }))).toBe(true);
    expect(
      isStorableResponse(
        new Response("<html></html>", { status: 200, headers: { ...html, "set-cookie": "f365=1; Path=/" } }),
      ),
    ).toBe(false);
    expect(isStorableResponse(new Response("{}", { status: 200, headers: { "content-type": "application/json" } }))).toBe(false);
    expect(isStorableResponse(new Response("<html></html>", { status: 503, headers: html }))).toBe(false);
  });
});
