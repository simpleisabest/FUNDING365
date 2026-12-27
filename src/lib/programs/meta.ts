import { formatRange } from "@/lib/dates";
import type { Program } from "@/lib/types";

/** 검색 결과에 제목과 함께 보여 줄 소개 문장의 길이 기준 (seo100point 감사 기준과 같다). */
export const META_DESCRIPTION_MIN = 50;
export const META_DESCRIPTION_MAX = 170;

type MetaProgram = Pick<Program, "title" | "summary" | "organization" | "targets" | "applyStart" | "applyEnd">;

/**
 * 공고 상세 페이지의 검색 소개 문장(meta description).
 *
 * 기업마당 상세 페이지에서 사업개요를 읽지 못한 공고는 `summary`가 제목과 같아
 * 50자에 못 미친다. 그럴 때는 기관·지원 대상·신청 기간을 붙여 한 문장으로 완성한다.
 */
export function programMetaDescription(program: MetaProgram): string {
  const clean = (program.summary || program.title).replace(/\s+/g, " ").trim();
  let text = clean;

  if (Array.from(clean).length < META_DESCRIPTION_MIN) {
    const facts: string[] = [];
    if (program.organization) facts.push(program.organization);
    if (program.targets?.length) facts.push(`지원 대상 ${program.targets.join("·")}`);
    facts.push(`신청 ${formatRange(program.applyStart, program.applyEnd)}`);
    text = `${clean} — ${facts.join(" · ")}. 지원금365에서 지원 내용과 신청 방법을 확인하세요.`;
  }

  const chars = Array.from(text);
  if (chars.length <= META_DESCRIPTION_MAX) return text;

  const head = chars.slice(0, META_DESCRIPTION_MAX + 1).join("");
  const sentenceEnd = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "), head.lastIndexOf("! "));
  if (sentenceEnd >= META_DESCRIPTION_MIN - 1) {
    return head.slice(0, Math.min(sentenceEnd + 1, META_DESCRIPTION_MAX)).trim();
  }
  return chars
    .slice(0, META_DESCRIPTION_MAX)
    .join("")
    .replace(/[\s,;:·\-–—]+$/, "");
}
