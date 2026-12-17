import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Database, Radio, ShieldCheck } from "lucide-react";
import { getProgramCollection } from "@/lib/programs/store";
import { SampleNotice } from "@/components/sample-notice";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "서비스 안내",
  description:
    "지원금365가 어떤 데이터를 어디서 가져오고, 어떻게 알림을 보내는지 투명하게 안내합니다.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const collection = await getProgramCollection();

  return (
    <div className="container-page max-w-3xl pt-10 pb-4 md:pt-14">
      <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.03em] md:text-[34px]">
        지원금365는 이렇게 동작합니다
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        흩어진 정부·지자체 지원사업 공고를 모아, 내 조건에 맞는 것만 빠르게 찾을 수 있게
        만든 무료 포털입니다. 신청을 대행하거나 결과를 보장하지 않습니다.
      </p>

      <section aria-labelledby="principle" className="mt-10">
        <h2 id="principle" className="text-[20px] font-extrabold tracking-[-0.02em]">
          3가지 원칙
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: <ShieldCheck className="size-4" />,
              title: "회원가입 없음",
              body: "검색과 열람에는 계정이 필요 없습니다. 알림도 휴대폰 번호만 받습니다.",
            },
            {
              icon: <Radio className="size-4" />,
              title: "출처 표시",
              body: "모든 공고에 출처 기관과 공식 원문 링크를 붙입니다. 원문이 기준입니다.",
            },
            {
              icon: <Database className="size-4" />,
              title: "과장 없음",
              body: "‘확정 지급’, ‘100% 선정’ 같은 표현을 쓰지 않습니다. 심사는 기관이 합니다.",
            },
          ].map((item) => (
            <li key={item.title} className="card-toss p-4">
              <span className="inline-grid size-8 place-items-center rounded-xl bg-brand-soft text-brand">
                {item.icon}
              </span>
              <p className="mt-2.5 text-[14px] font-bold">{item.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sources" id="sources" className="mt-12 scroll-mt-24">
        <h2 id="sources-title" className="text-[20px] font-extrabold tracking-[-0.02em]">
          데이터 출처와 수집 상태
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          지원금365는 중소벤처기업부 <strong className="text-fg">기업마당</strong>에 공개된
          지원사업 공고 목록·상세를 하루 한 번 자동으로 읽어 정리합니다(인증키·유료 API 없이
          동작하는 0원 레이더). 수집은 마감된 공고를 제외하고, 모든 공고에 공식 원문 링크를
          함께 표시합니다. 각 기관의 이용약관과 공공데이터 활용 조건을 따르며, 원문을 복제하지
          않고 제목·기관·기간·링크와 짧은 요약만 담습니다.
        </p>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          같은 방식(0원 공개 데이터)으로 국세청·대통령실·중소벤처기업부·대한민국 정책브리핑·서울특별시·기업마당의
          공개 소식을 모으는{" "}
          <Link href="/news" className="font-bold text-brand-strong hover:underline">
            정부·국세청·공공기관 실시간 소식
          </Link>
          도 함께 운영합니다. 원문을 통째로 옮기지 않고 제목·출처·날짜·원문 링크와 짧은 요약만 담습니다.
        </p>

        <div className="mt-4">
          <SampleNotice origin={collection.origin} sources={collection.sources} />
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-surface-2 text-[12px] text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">출처</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">연동 상태</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">수집 건수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {collection.sources.map((source) => (
                <tr key={source.id}>
                  <td className="px-4 py-3 font-medium">{source.label}</td>
                  <td className="px-4 py-3 text-muted">
                    {source.itemCount > 0 ? (
                      <span className="text-positive">수집 중</span>
                    ) : source.configured ? (
                      "키 설정됨"
                    ) : (
                      "미연동"
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted tabular-nums">{source.itemCount}건</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="sample" aria-labelledby="sample-title" className="mt-12 scroll-mt-24">
        <h2 id="sample-title" className="text-[20px] font-extrabold tracking-[-0.02em]">
          샘플 데이터 안내
        </h2>
        <div className="mt-3 flex flex-col gap-3 text-[14px] leading-relaxed text-muted">
          <p>
            지금 화면의 공고는 기업마당에서 수집한 <strong className="text-fg">실제 공고</strong>
            입니다. 수집이 한 번도 성공하지 못한 경우에만 화면을 확인하기 위한
            <strong className="text-fg"> 샘플 공고</strong>가 대신 표시되고, 카드와 상세
            페이지에 항상 ‘예시’ 표시가 붙습니다. 샘플은 실제 공고·마감일과 무관합니다.
          </p>
          <p>
            샘플 상세 페이지는 검색엔진에 노출되지 않도록
            <code className="mx-1 rounded bg-surface-2 px-1 py-0.5 text-[12px]">noindex</code>
            처리되어 있고, 수집 데이터가 1건이라도 들어오면 목록에서 사라집니다.
          </p>
        </div>
      </section>

      <section aria-labelledby="alerts" className="mt-12">
        <h2 id="alerts" className="text-[20px] font-extrabold tracking-[-0.02em]">
          맞춤 알림은 이렇게 저장됩니다
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-[14px] leading-relaxed text-muted">
          <li>· 저장 항목: 휴대폰 번호, 지역, 대상, 관심 분야(선택), 업종 키워드(선택), 연령대(선택), 동의 시각</li>
          <li>· 저장 목적: 새 공고 매칭과 알림 발송. 마케팅 목적으로 판매·제공하지 않습니다.</li>
          <li>· 보유 기간: 등록일로부터 1년 또는 삭제 요청 시까지</li>
          <li>· 삭제 요청: {siteConfig.company.email} 로 번호와 함께 알려 주시면 즉시 처리합니다.</li>
        </ul>
      </section>

      <section aria-labelledby="next" className="mt-12 rounded-2xl bg-surface-2/60 p-5">
        <h2 id="next" className="text-[16px] font-bold">
          지원금을 찾았다면, 다음 단계
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          사업계획서와 자격 요건 정리에서 막힌다면 비자이토 채널에서 역설계 창업·AI 기업진단
          상담을 받아보세요.
        </p>
        <a
          href={siteConfig.company.kakaoChannel}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-semibold text-brand hover:underline"
        >
          비자이토 카카오톡 채널
          <ArrowRight aria-hidden className="size-4" />
        </a>
      </section>

      <p className="mt-10 text-[13px] text-muted">
        문의: {siteConfig.company.email} · {siteConfig.company.phone}
        <br />
        <Link href="/privacy" className="underline underline-offset-2 hover:text-fg">
          개인정보처리방침
        </Link>
        {" · "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-fg">
          이용약관
        </Link>
      </p>
    </div>
  );
}
