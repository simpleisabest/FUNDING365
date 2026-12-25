import Link from "next/link";

/**
 * 2026-12-26 — 지원금365 정적 허브 페이지(/blog · /sponsor · /news · /privacy · /terms)의
 * GEO·AEO 최소 보강 블록.
 *
 *  · 질문형 H3 제목 + 바로 아래 40자 이상 직답 / 비교표 1개 / 안쪽 링크 3개 이상.
 *  · FAQPage · HowTo 구조화 데이터(JSON-LD)를 같은 데이터에서 만든다.
 *  · 기존 화면·문구는 건드리지 않고 페이지 맨 아래에 덧붙이기만 한다.
 *  · 블로그 대표 글 본문과 같은 문장을 쓰지 않고, 각 페이지의 실제 내용만 그대로 옮긴다.
 */

export interface AeoFaq {
  q: string;
  a: string;
}

export interface AeoTable {
  caption: string;
  head: string[];
  rows: string[][];
}

export interface AeoLink {
  href: string;
  label: string;
}

export interface AeoHowTo {
  name: string;
  description: string;
  steps: { name: string; text: string }[];
}

export interface AeoGuideProps {
  /** 섹션 제목 id */
  id: string;
  /** h2 제목 (질문형이 아닌 안내 제목) */
  title: string;
  /** 섹션 한 줄 안내 */
  lead: string;
  faqs: AeoFaq[];
  table: AeoTable;
  links: AeoLink[];
  howto: AeoHowTo;
  /** JSON-LD 의 기준 주소 (예: https://fund.bizaito.com/sponsor) */
  pageUrl: string;
  className?: string;
}

export function AeoGuide({ id, title, lead, faqs, table, links, howto, pageUrl, className }: AeoGuideProps) {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      "@id": `${pageUrl}#howto`,
      name: howto.name,
      description: howto.description,
      step: howto.steps.map((step) => ({
        "@type": "HowToStep",
        name: step.name,
        text: step.text,
      })),
    },
  ];

  return (
    <section
      aria-labelledby={id}
      className={className ?? "card-toss mt-3 p-5 md:p-6"}
    >
      <h2 id={id} className="text-[17px] leading-snug font-extrabold text-fg md:text-[19px]">
        {title}
      </h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{lead}</p>

      <div className="mt-4 flex flex-col gap-4">
        {faqs.map((faq) => (
          <div key={faq.q}>
            <h3 className="text-[15px] leading-snug font-bold text-fg">{faq.q}</h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.8] text-muted">{faq.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left text-[12.5px] leading-relaxed">
          <caption className="border-b border-line px-3 py-2 text-left text-[12px] font-bold text-subtle">
            {table.caption}
          </caption>
          <thead>
            <tr>
              {table.head.map((cell) => (
                <th key={cell} scope="col" className="whitespace-nowrap px-3 py-2 font-bold text-fg">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.join("|")} className="border-t border-line">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cell}
                    className={
                      cellIndex === 0
                        ? "px-3 py-2 align-top font-semibold text-fg"
                        : "px-3 py-2 align-top text-muted"
                    }
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex h-9 items-center rounded-full bg-surface-2 px-3.5 text-[12.5px] font-bold text-fg hover:bg-surface-3"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>

      <script
        type="application/ld+json"
        // 고정 문구(실제 페이지 내용)만 직렬화한다.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </section>
  );
}
