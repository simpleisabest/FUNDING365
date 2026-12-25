import type { Metadata } from "next";
import Link from "next/link";

import { AeoGuide } from "@/components/aeo-guide";
import { formatKstDateTime, formatKrw, monthLabel, phaseLabel } from "@/lib/sponsor/engine";
import { getSponsorOverview } from "@/lib/sponsor/service";
import { SITE_CONTACT_EMAIL } from "@/lib/sponsor/contracts";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

const pageDescription =
  "지원금365의 1개월 스폰서 광고 자리를 최고가 입찰로 배정합니다. 월 최저 입찰가와 현재 1위 금액, 내 순위, 마감 시간을 확인하고 입찰하세요.";

export const metadata: Metadata = {
  title: "월간 스폰서 입찰",
  description: pageDescription,
  alternates: { canonical: "/sponsor" },
  openGraph: {
    title: "월간 스폰서 입찰 · 지원금365",
    description: pageDescription,
    url: `${siteConfig.url.replace(/\/$/, "")}/sponsor`,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: "월간 스폰서 입찰 · 지원금365",
    description: pageDescription,
    images: ["/icon-512.png"],
  },
};

const SPONSOR_FAQS = [
  {
    q: "스폰서 입찰은 어떻게 진행되나요?",
    a: "매달 20일 23:59에 입찰이 마감되고, 가장 높은 금액을 낸 광고주가 1위가 됩니다. 1위 광고주는 25일 23:59까지 결제하고 운영자 검수를 거쳐 다음 달 1일부터 1개월간 해당 자리에 노출됩니다.",
  },
  {
    q: "입찰 금액이 같으면 누가 앞서나요?",
    a: "같은 금액이면 먼저 접수된 입찰이 앞섭니다. 순위는 금액이 높은 순서로 정하고, 다른 광고주의 상호와 연락처는 공개하지 않으며 현재 1위 금액과 참여 광고주 수, 내 순위만 보여 드립니다.",
  },
  {
    q: "어떤 업종은 광고할 수 없나요?",
    a: "사행성·도박, 불법 리딩·유사투자자문, 성인·유흥, 마약·총기 등 불법 상품, 다단계·피라미드, 원금·수익 보장 문구는 게재할 수 없습니다. 지원금 신청 대행이나 선정을 약속하는 광고도 게재할 수 없습니다.",
  },
  {
    q: "1위 광고주가 결제하지 않으면 어떻게 되나요?",
    a: "25일 23:59까지 결제가 확인되지 않거나 검수에서 게재가 거절되면 다음 순위 광고주에게 같은 조건으로 자리가 넘어갑니다. 자리별 금액과 순위는 입찰 현황 화면에서 확인할 수 있습니다.",
  },
  {
    q: "게재가 중단되면 결제 금액은 어떻게 되나요?",
    a: "운영 사정으로 지면이 바뀌면 같은 슬롯의 동등 이상 위치로 대체하고, 게재가 불가능해진 경우에는 결제한 금액을 전액 환불합니다. 게재 기간은 다음 달 1일부터 1개월이며 광고임을 화면에 표시합니다.",
  },
  {
    q: "광고 문의는 어디로 하나요?",
    a: "지원금365를 운영하는 비자이토(BIZAITO)의 support@fund.bizaito.com 으로 문의하시면 확인해 드립니다. 입찰에 입력한 사업자명과 연락처는 입찰 관리와 결제 목적으로만 사용합니다.",
  },
];

const SPONSOR_TABLE = {
  caption: "월간 스폰서 입찰 일정과 규칙 한눈에 보기",
  head: ["단계", "날짜와 시각", "내용"],
  rows: [
    ["입찰", "매달 20일 23:59 마감", "자리별 월 최저 입찰가 이상으로 금액을 제시합니다"],
    ["결제", "25일 23:59까지", "1위 광고주가 결제하고, 기한 안에 결제가 없으면 다음 순위로 넘어갑니다"],
    ["검수", "결제 확인 뒤", "운영자가 업종과 광고 문구를 확인합니다"],
    ["게재", "다음 달 1일부터 1개월", "해당 자리에 노출하고 광고임을 화면에 표시합니다"],
    ["배정", "슬롯별 1곳", "가장 높은 금액의 광고주 1곳에 1개월간 배정합니다"],
  ],
};

const flow = [
  { step: "01", title: "입찰", body: "자리별 월 최저 입찰가 이상으로 금액을 제시합니다. 사업자명·연락처·랜딩 주소가 필요합니다." },
  { step: "02", title: "마감", body: "매달 20일 23:59에 마감합니다. 가장 높은 금액이 1위가 되고, 같은 금액이면 먼저 넣은 입찰이 앞섭니다." },
  { step: "03", title: "검수·결제", body: "1위 광고주는 25일까지 결제하고, 운영자가 업종·광고 문구를 검수합니다. 미결제 시 다음 순위로 넘어갑니다." },
  { step: "04", title: "게재", body: "다음 달 1일부터 1개월간 해당 자리에 노출됩니다. 광고임을 화면에 표시합니다." },
] as const;

const SPONSOR_HOWTO = {
  name: "월간 스폰서 자리 입찰 4단계",
  description:
    "지원금365 월간 스폰서 자리에 광고를 싣는 순서입니다. 자리별 월 최저 입찰가 이상으로 금액을 제시하고, 마감 뒤 1위 광고주가 결제하고 검수를 거쳐 다음 달 1일부터 게재됩니다.",
  steps: flow.map((item) => ({ name: item.title, text: item.body })),
};

const terms = [
  "이 절차는 경매가 아닙니다. 지원금365를 운영하는 비자이토가 제공하는 B2B 광고 지면의 1개월 배정 절차이며, 입찰은 게재를 희망하는 의사 표시입니다. 계약은 운영자가 업종·광고 문구를 검수하고 결제를 확인한 때 성립합니다.",
  "가격은 자리별 월 최저 입찰가 이상에서 광고주가 제시한 금액으로 정해지고, 부가가치세는 별도입니다. 표시된 금액은 1개월 게재 기준입니다.",
  "순위는 금액이 높은 순서로 정하고, 같은 금액이면 먼저 접수된 입찰이 앞섭니다. 다른 광고주의 상호·연락처는 공개하지 않으며, 현재 1위 금액·참여 수·내 순위만 공개합니다.",
  "마감·결제: 매달 20일 23:59에 마감하고 1위 광고주는 25일 23:59까지 결제합니다. 기한 안에 결제가 확인되지 않거나 검수에서 게재가 거절되면 다음 순위 광고주에게 같은 조건으로 자리가 넘어갑니다.",
  "게재는 다음 달 1일부터 1개월간이며, 광고임을 알 수 있도록 표시합니다. 운영 사정으로 지면이 바뀌면 같은 슬롯의 동등 이상 위치로 대체하며, 게재가 불가능해진 경우 결제 금액을 전액 환불합니다.",
  "게재할 수 없는 업종: 사행성·도박, 불법 리딩·유사투자자문, 성인·유흥, 마약·총기 등 불법 상품, 다단계·피라미드, 원금·수익 보장 문구. 금융·대출·의료 등 규제 업종은 표시광고 기준을 확인한 뒤 게재합니다. 지원금 신청 대행이나 선정을 약속하는 광고는 게재할 수 없습니다.",
  "개인정보: 입찰에 입력한 사업자명·담당자 이름·연락처·이메일·랜딩 주소는 입찰 관리, 순위 안내, 결제·세금계산서 발행 목적으로만 사용하고 게재 확정 전에는 외부에 공개하지 않습니다. 보관 기간은 입찰일로부터 1년이며, 요청 시 지체 없이 파기합니다.",
  `문의·이의: ${siteConfig.company.name} · ${SITE_CONTACT_EMAIL}. 순위·마감에 이의가 있으면 마감 후 3일 안에 알려 주세요. 운영 기록(입찰 시각·금액)을 기준으로 확인해 드립니다.`,
];

export default async function SponsorPage() {
  const overview = await getSponsorOverview();

  return (
    <main className="pb-16">
      <section className="border-b border-line bg-surface/40">
        <div className="container-page pt-8 pb-7 md:pt-12 md:pb-9">
          <p className="text-[12px] font-bold tracking-[0.04em] text-accent-strong">SPONSOR BIDDING</p>
          <h1 className="mt-2 max-w-2xl text-[30px] leading-[1.28] font-extrabold tracking-[-0.03em] text-fg sm:text-[38px]">
            월간 스폰서 자리, 최고가 입찰로
          </h1>
          <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-muted">
            광고 자리 가격은 회사가 정하지 않습니다. 자리별 <strong className="font-semibold text-fg">월 최저 입찰가</strong>만
            정해 두고, 광고주가 제시한 금액 가운데 가장 높은 곳에 1개월간 배정합니다. 업체명은 공개하지 않고 금액과
            순위만 보여 드립니다.
          </p>
          <p className="mt-2 text-[13px] text-muted">
            {monthLabel(overview.round.month)} 게재분 입찰 마감 · {formatKstDateTime(overview.round.closesAt)}
          </p>

          {!overview.durable ? (
            <p className="mt-5 rounded-2xl bg-warning/14 p-3.5 text-[13px] leading-relaxed text-warning">
              지금은 입찰 저장소가 연결되기 전의 미리보기입니다. 화면과 규칙은 그대로 동작하지만 실제 입찰 접수는
              저장소 연결 후에 열립니다. 광고 문의는 {SITE_CONTACT_EMAIL} 로 보내 주세요.
            </p>
          ) : null}
        </div>
      </section>

      <section className="container-page mt-8 md:mt-10">
        <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-fg">입찰 가능한 자리</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {overview.slots.map(({ slot, board }) => (
            <li className="flex flex-col card-toss p-5 shadow-card" key={slot.id}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[16px] font-bold text-fg">{slot.name}</h3>
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-brand">
                  {phaseLabel(board.phase)}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-muted">{slot.placement}</p>
              <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">{slot.description}</p>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
                <div>
                  <dt className="text-[11.5px] text-muted">월 최저 입찰가</dt>
                  <dd className="font-bold text-fg">{formatKrw(slot.reservePriceKrw)}</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted">현재 1위</dt>
                  <dd className="font-bold text-fg">
                    {board.highestBidKrw === null ? "입찰 없음" : formatKrw(board.highestBidKrw)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted">참여 광고주</dt>
                  <dd className="font-semibold text-fg">{board.bidderCount}곳</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted">마감</dt>
                  <dd className="font-semibold text-fg">{formatKstDateTime(board.closesAt)}</dd>
                </div>
              </dl>
              <Link
                className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-brand px-4 text-[13.5px] font-semibold text-brand-fg hover:opacity-90"
                href={`/sponsor/${slot.id}`}
              >
                {board.highestBidKrw === null ? `${formatKrw(slot.reservePriceKrw)}부터 입찰하기` : "현황 보고 입찰하기"}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-10 md:mt-12">
        <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-fg">진행 순서</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {flow.map((item) => (
            <li className="card-toss p-4" key={item.step}>
              <p className="text-[11px] font-bold tracking-[0.04em] text-accent-strong">{item.step}</p>
              <p className="mt-1.5 text-[14.5px] font-bold text-fg">{item.title}</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page mt-10 md:mt-12" id="terms">
        <div className="card-toss p-6 shadow-card">
          <h2 className="text-[18px] font-bold text-fg">월간 스폰서 슬롯 배정 약관 · 고지</h2>
          <p className="mt-1 text-[11.5px] text-muted">고지 버전 funding365-sponsor-terms-2026-12-05 · 시행 2026-12-05</p>
          <ol className="mt-4 grid list-decimal gap-2.5 pl-5 text-[12.5px] leading-relaxed text-muted">
            {terms.map((term) => (
              <li key={term.slice(0, 24)}>{term}</li>
            ))}
          </ol>
        </div>
      </section>
      <div className="container-page mt-10 md:mt-12">
        <AeoGuide
          id="sponsor-faq"
          title="월간 스폰서 입찰 자주 묻는 질문"
          lead="입찰 일정과 결제·검수·게재 규칙을 자주 묻는 질문으로 정리했습니다."
          faqs={SPONSOR_FAQS}
          table={SPONSOR_TABLE}
          links={[
            { href: "/match", label: "내 조건 맞는 지원사업 찾기" },
            { href: "/news", label: "정부·국세청 실시간 소식" },
            { href: "/about", label: "지원금365 서비스 안내" },
            { href: "/blog", label: "지원사업 가이드 블로그" },
          ]}
          howto={SPONSOR_HOWTO}
          pageUrl={`${siteConfig.url.replace(/\/$/, "")}/sponsor`}
          className="card-toss p-6 shadow-card"
        />
      </div>
    </main>
  );
}
