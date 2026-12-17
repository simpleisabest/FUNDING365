import { describe, expect, it } from "vitest";
import snapshot from "@/data/gov-radar.json";
import {
  classify,
  cleanText,
  decodeEntities,
  normalizeTitle,
  parseKoreaList,
  parseNtsDetail,
  parseNtsList,
  parsePresident,
  parseRss,
  summarize,
  CATEGORIES,
} from "../scripts/gov-radar.mjs";

type GovItem = { title: string; summary?: string; url: string; sourceId: string; category: string; sourceLabel: string };

const data = snapshot as unknown as {
  fetchedAt: string;
  categories: string[];
  cta: { url: string; label: string; text: string };
  sources: { id: string; label: string; ok: boolean; itemCount: number }[];
  stats: { total: number; byCategory: Record<string, number> };
  items: GovItem[];
};

const ALLOWED_HOSTS = [
  "www.nts.go.kr",
  "nts.go.kr",
  "www.president.go.kr",
  "president.go.kr",
  "www.mss.go.kr",
  "mss.go.kr",
  "www.korea.kr",
  "korea.kr",
  "news.seoul.go.kr",
  "www.bizinfo.go.kr",
  "bizinfo.go.kr",
];

describe("정부·국세청 실시간 소식 스냅샷", () => {
  it("충분한 실데이터가 들어 있다", () => {
    expect(data.items.length).toBeGreaterThanOrEqual(30);
    expect(data.items.length).toBeLessThanOrEqual(200);
    expect(Number.isNaN(Date.parse(data.fetchedAt))).toBe(false);
  });

  it("모든 항목에 제목·출처·원문 링크·분류가 있고 분류는 정해진 값이다", () => {
    for (const item of data.items) {
      expect(item.title.length).toBeGreaterThan(1);
      expect(item.sourceLabel.length).toBeGreaterThan(0);
      expect(item.url).toMatch(/^https:\/\//);
      expect(CATEGORIES).toContain(item.category);
    }
    expect(new Set(data.items.map((item) => item.sourceId)).size).toBeGreaterThanOrEqual(4);
  });

  it("출처는 허용한 공식 기관 도메인만 쓴다 — 회원 사이트·영문 심사처 0건", () => {
    for (const item of data.items) {
      const host = new URL(item.url).hostname;
      expect(ALLOWED_HOSTS).toContain(host);
      // 회원(사업자) 사이트·영문 심사처는 절대 들어가지 않는다.
      expect(item.url).not.toMatch(/neora\.ceoportal\.net|calc24\.com|kit24\.com|calcpro\.com|payrollcalc|taxsavingkit|bestpickjournal|solarrebatecalc|pmicalc\.com/i);
    }
  });

  it("제목·요약·CTA에 마크다운 기호가 없다", () => {
    for (const item of data.items) {
      const text = `${item.title} ${item.summary ?? ""}`;
      expect(text).not.toMatch(/\*\*|##|\]\(|```/);
    }
    expect(data.cta.text).not.toMatch(/\*\*|##|\]\(/);
    expect(data.cta.label).not.toMatch(/\*\*|##|\]\(/);
  });

  it("CTA는 autoaction.site를 가리키고 경쟁사 실명·수익보장 문구가 없다", () => {
    expect(data.cta.url).toBe("https://autoaction.site");
    const copy = `${data.cta.label} ${data.cta.text}`;
    for (const banned of ["네이버", "카카오", "토스", "쿠팡", "당근", "구글", "메타"]) {
      expect(copy).not.toContain(banned);
    }
    for (const banned of ["수익 보장", "수익보장", "100% 수익", "월 100만", "부업", "고수익"]) {
      expect(copy).not.toContain(banned);
    }
  });

  it("카테고리 합계가 전체 건수와 맞는다", () => {
    const sum = Object.values(data.stats.byCategory).reduce((a, b) => a + b, 0);
    expect(sum).toBe(data.items.length);
    expect(data.stats.total).toBe(data.items.length);
  });
});

describe("정부 레이더 파서", () => {
  it("국세청 목록에서 제목·부서·날짜·번호를 뽑는다", () => {
    const html = `<table><tbody><tr>
      <td data-table="number">3327</td>
      <td data-table="subject" class="bbs_tit"><a href="javascript:;" data-id="1356780" title="연말정산 꼼꼼하게 챙기세요." class="nttInfoBtn">연말정산 꼼꼼하게 챙기세요.</a></td>
      <td data-table="write">원천세과</td>
      <td data-table="date">2026.12.16.</td>
    </tr></tbody></table>`;
    const rows = parseNtsList(html, "보도자료");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ nttSn: "1356780", title: "연말정산 꼼꼼하게 챙기세요.", department: "원천세과" });
    expect(rows[0]?.publishedAt).toBe("2026-12-16T00:00:00+09:00");
  });

  it("국세청 상세 본문은 머리말을 걷어 내고 짧게 줄인다", () => {
    const html = `<div class="bbsV_cont"><div>보도 시점 2026. 12. 16.(수) 12:00 배포 2026. 12. 16.(수) 10:00</div><p>□국세청은 연말정산을 앞두고 다양한 안내자료를 제공한다. 근로자는 꼼꼼히 확인하기 바란다.</p></div></div>`;
    const summary = parseNtsDetail(html);
    expect(summary.startsWith("국세청은")).toBe(true);
    expect(summary.length).toBeLessThanOrEqual(161);
  });

  it("정책브리핑 목록을 파싱한다", () => {
    const html = `<ul class="list_type"><li>
      <a href="/briefing/pressReleaseView.do?newsId=156794270">
        <span class="text"><strong>중기부, 소상공인 지원 확대</strong>
        <span class="lead">중소벤처기업부는 소상공인 지원을 확대한다. 세부 내용은 다음과 같다.</span>
        <span class="source"><span>2026.12.17</span><span>중소벤처기업부</span></span></span>
      </a></li></ul>`;
    const rows = parseKoreaList(html);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ newsId: "156794270", organization: "중소벤처기업부" });
    expect(rows[0]?.url).toBe("https://www.korea.kr/briefing/pressReleaseView.do?newsId=156794270");
  });

  it("대통령실 브리핑 JSON을 파싱한다", () => {
    const rows = parsePresident({
      data: { list: [{ BBS_CD: "abc123", SUBJECT: "대통령 브리핑", CONTENTS: "내용입니다.", WRITE_DT: "2026-12-17 11:53:00.0" }] },
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ sourceLabel: "대통령실", url: "https://www.president.go.kr/briefings/abc123" });
    expect(rows[0]?.publishedAt).toBe("2026-12-17T11:53:00+09:00");
  });

  it("서울시 RSS의 CDATA 설명을 읽는다", () => {
    const xml = `<rss><channel><item><title><![CDATA[서울시 소식]]></title><link>https://news.seoul.go.kr/gov/archives/1</link><pubDate>2026-12-17 10:57:41</pubDate><dc:creator><![CDATA[디지털도시국]]></dc:creator><description><![CDATA[서울시가 새 정책을 발표했습니다.]]></description></item></channel></rss>`;
    const rows = parseRss(xml, { sourceId: "seoul", sourceLabel: "서울특별시" });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.summary).toBe("서울시가 새 정책을 발표했습니다.");
    expect(rows[0]?.organization).toBe("디지털도시국");
  });

  it("텍스트 정리와 분류가 안전하다", () => {
    expect(decodeEntities("A &amp; B")).toBe("A & B");
    expect(cleanText("<b>## 제목</b> **강조** [링크](url)")).not.toMatch(/\*\*|##|\]\(/);
    expect(classify({ sourceId: "nts", title: "연말정산 안내", summary: "" })).toBe("세금·연말정산");
    expect(classify({ sourceId: "president", title: "브리핑", summary: "" })).toBe("대통령실");
    expect(classify({ sourceId: "seoul", title: "서울시", summary: "" })).toBe("지자체");
    expect(normalizeTitle("  [공고] 2027년 지원 사업! ")).toBe("공고2027년지원사업");
    expect(summarize("가".repeat(300), 50).length).toBeLessThanOrEqual(51);
  });
});
