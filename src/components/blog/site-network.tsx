import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { FamilyCards } from "@/components/blog/family-cards";

/**
 * 블로그 하단 CTA.
 *
 * - `지원금365` 안에서 다음 행동(자격 매칭)으로 이어지는 버튼을 먼저 둔다.
 * - 이어서 운영 중인 서비스 목록을 붙인다. 카드로 보여 주는 두 곳(CHALLENZIA·BIZAITO)은
 *   `FamilyCards`가 실제 화면과 로고로 보여 주고, 나머지는 이름·주소만 간단히 적는다.
 */

const OTHER_SITES = [
  { name: "니오라 전용몰", href: "https://neora.bizaito.com", domain: "neora.bizaito.com" },
  { name: "오마이렌탈", href: "https://rental.bizaito.com", domain: "rental.bizaito.com" },
  { name: "사주마스터", href: "https://sajumaster.club", domain: "sajumaster.club" },
  { name: "위너트레이딩X", href: "https://winnertradingx.com", domain: "winnertradingx.com" },
  { name: "디비톡", href: "https://www.dbtalk.biz", domain: "www.dbtalk.biz" },
  { name: "FIX-WORLD", href: "https://fixworld.app", domain: "fixworld.app" },
  { name: "INDEX_WORLD", href: "https://indexworld.app", domain: "indexworld.app" },
  { name: "NEOS-TOOLS", href: "https://neostools.com", domain: "neostools.com" },
  { name: "BACKLINK-SIGNAL", href: "https://backlinksignal.com", domain: "backlinksignal.com" },
  { name: "오토액션", href: "https://autoaction.site", domain: "autoaction.site" },
] as const;

export function SiteNetwork({ tone = "default" }: { tone?: "default" | "category" }) {
  return (
    <div className="flex flex-col gap-3">
      <section
        aria-labelledby="match-cta-title"
        className="rounded-3xl bg-hero px-5 py-6 text-hero-fg md:px-7 md:py-7"
      >
        <p className="text-[11.5px] font-extrabold tracking-[0.12em] text-brand-strong">
          지원금365
        </p>
        <h2
          id="match-cta-title"
          className="mt-1.5 text-[20px] leading-[1.35] font-extrabold tracking-[-0.02em] md:text-[23px]"
        >
          {tone === "category" ? "이 분야 지원사업, 내 조건으로 골라 보기" : "내 조건에 맞는 지원금 찾기"}
        </h2>
        <p className="mt-2 max-w-[30em] text-[13.5px] leading-relaxed text-hero-muted">
          지역·업력·매출·고용을 고르면 지금 신청 가능한 공고만 마감 순서로 남습니다. 회원가입도
          결제도 없습니다.
        </p>
        <Link
          href="/match"
          className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-4 text-[14px] font-bold text-brand-fg hover:bg-brand-strong"
        >
          자격 매칭 레이더 열기
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </section>

      <FamilyCards />

      <section aria-labelledby="salesman365-title" className="card-toss p-5 md:p-6">
        <p className="text-[11px] font-extrabold tracking-[0.14em] text-brand-strong">
          ONLINE SALESMAN 365
        </p>
        <h2 id="salesman365-title" className="mt-1 text-[16px] leading-[1.45] font-extrabold text-fg">
          온라인 세일즈맨 365 — 지점·사원별 전용몰 + 자동 블로그 영업 시스템
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-subtle">
          프랜차이즈·청소·에어컨·전국 지점·네트워크 사업자를 위한 구조입니다. 본사가 브랜드·상품·
          콘텐츠를 관리하고, 사원(지점)마다 자기 이름의 전용몰과 블로그가 자동으로 쌓입니다.
        </p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            { step: "1", title: "최초 구축비", body: "본사 몰·브랜드·자동 블로그 구조를 한 번 구축" },
            { step: "2", title: "사원별 개설비", body: "사원(지점)마다 전용몰·블로그·주소 개설" },
            { step: "3", title: "사원별 월 관리비", body: "콘텐츠·발행·운영을 매달 자동 관리" },
          ].map((item) => (
            <li key={item.step} className="rounded-xl bg-surface-2 px-3.5 py-3">
              <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-[11.5px] font-extrabold text-brand-strong">
                {item.step}
              </span>
              <p className="mt-1.5 text-[13px] font-bold text-fg">{item.title}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-subtle">{item.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[12.5px] leading-relaxed text-subtle">
          제작 문의 ·{" "}
          <a
            className="font-bold text-brand-strong hover:underline"
            href="mailto:support@fund.bizaito.com?subject=%5B%EC%98%A8%EB%9D%BC%EC%9D%B8%20%EC%84%B8%EC%9D%BC%EC%A6%88%EB%A7%A8%20365%5D%20%EC%A0%84%EC%9A%A9%EB%AA%B0%20%EC%A0%9C%EC%9E%91%20%EB%AC%B8%EC%9D%98"
          >
            support@fund.bizaito.com
          </a>
          {" "}·{" "}
          <a
            className="font-bold text-brand-strong hover:underline"
            href="https://www.bizaito.com/store"
            target="_blank"
            rel="noopener noreferrer"
          >
            비자이토 스토어
          </a>
          {" "}·{" "}
          <a
            className="font-bold text-brand-strong hover:underline"
            href="https://www.bizaito.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            bizaito.com
          </a>
        </p>
      </section>

      <section aria-labelledby="network-title" className="card-toss p-5 md:p-6">
        <h2 id="network-title" className="text-[15px] font-extrabold text-fg">
          함께 운영하는 서비스
        </h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-subtle">
          광고가 아닌 안내입니다. 같은 곳에서 만든 서비스입니다.
        </p>
        <ul className="mt-3 grid gap-x-4 gap-y-1 sm:grid-cols-2">
          {OTHER_SITES.map((site) => (
            <li key={site.name}>
              <a
                href={site.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 rounded-lg py-1.5 text-[13.5px] text-fg hover:text-brand-strong"
              >
                <span className="font-semibold">{site.name}</span>
                <span className="inline-flex items-center gap-1 text-[12px] text-subtle">
                  {site.domain}
                  <ArrowUpRight aria-hidden className="size-3.5" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
