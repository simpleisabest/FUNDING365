import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ProgramCard } from "@/components/program-card";
import { DeadlineBadge } from "@/components/deadline-badge";
import { SampleNotice } from "@/components/sample-notice";
import { createSeedPrograms } from "@/lib/programs/seed";
import { legalFooter, siteConfig } from "@/lib/site";

const NOW = new Date("2026-12-05T09:00:00+09:00");
const [PROGRAM] = createSeedPrograms(NOW);

describe("마크업 렌더링", () => {
  it("카드에 제목·마감·출처·공식 원문 링크가 모두 나온다", () => {
    const html = renderToStaticMarkup(
      <ProgramCard program={PROGRAM!} now={NOW} />,
    );

    expect(html).toContain(PROGRAM!.title);
    expect(html).toContain(PROGRAM!.organization);
    expect(html).toContain("샘플");
    expect(html).toContain("공식 원문");
    expect(html).toContain('href="https://');
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain(`/programs/${PROGRAM!.id}`);
  });

  it("마감 배지는 남은 일수를 보여 준다", () => {
    const html = renderToStaticMarkup(
      <DeadlineBadge program={{ applyStart: null, applyEnd: "2026-12-08" }} now={NOW} />,
    );
    expect(html).toContain("D-3");
    expect(html).toContain("마감까지 3일");
  });

  it("샘플 안내는 실제 공고가 아님을 명시한다", () => {
    const html = renderToStaticMarkup(<SampleNotice origin="sample" sources={[]} />);
    expect(html).toContain("샘플");
    expect(html).toContain("실제 공고");
  });

  it("푸터 법적 표기에 사업자 정보가 모두 들어 있다", () => {
    expect(legalFooter).toContain("비자이토(BIZAITO)");
    expect(legalFooter).toContain("대표 유광호");
    expect(legalFooter).toContain("496-11-03655");
    expect(legalFooter).toContain("제2026-서울강서-3402호");
    // 2026-12-20 대표님 지시(`[#132980]`·`[#132995]`) — 푸터 최하단 `[편지] support@도메인` 한 줄로 통일
    expect(siteConfig.supportEmail).toBe("support@fund.bizaito.com");
    expect(legalFooter).not.toContain("simpleisabest@gmail.com");
  });
});

describe("표현 안전성", () => {
  it("시드 문구에 확정·보장 표현이 없다", () => {
    for (const program of createSeedPrograms(NOW)) {
      const text = `${program.title} ${program.summary}`;
      expect(text).not.toMatch(/100%|확정 지급|무조건|반드시 선정/);
    }
  });
});
