import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calculator,
  CreditCard,
  Landmark,
  Lock,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import { CardMixSimulator, CreditChecklist, DebtSimulator, NewStartCheck } from "@/components/credit/credit-tools";
import { OG_IMAGES, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "신용점수 올리기 · 금융회복 자가진단 — 통신비·건보료 가점부터 부채상환·새출발기금까지",
  description:
    "통신비·건강보험료·국민연금 납부 내역으로 오르는 신용점수, 체크카드·신용카드 비율, 부채상환 계획, 새출발기금 대상 여부를 회원가입 없이 3분 만에 확인하세요. 신용조회·개인정보 저장·대부중개 없는 계산·체크리스트 도구입니다.",
  keywords: [
    "신용점수 올리기",
    "비금융정보 가점",
    "통신비 납부 신용점수",
    "건강보험료 신용점수",
    "체크카드 신용점수",
    "새출발기금 자격",
    "신용회복위원회 채무조정",
    "부채상환 계산기",
  ],
  alternates: { canonical: "/credit" },
  openGraph: {
    title: "신용점수, 어디서 막히나",
    description: "통신비·건보료 가점 · 카드 비율 · 새출발기금 — 3분 무료 자가진단",
    url: `${siteConfig.url}/credit`,
    images: [OG_IMAGES.credit],
  },
  twitter: {
    card: "summary_large_image",
    title: "신용점수, 어디서 막히나",
    description: "통신비·건보료 가점 · 카드 비율 · 새출발기금 — 3분 무료 자가진단",
    images: [OG_IMAGES.credit.url],
  },
};

const TRUST = [
  {
    icon: Lock,
    title: "개인정보 저장 0건",
    body: "입력한 금액은 브라우저 화면 안에서만 계산되고, 서버로 보내거나 저장하지 않습니다.",
  },
  {
    icon: ShieldCheck,
    title: "신용조회 0회",
    body: "신용평가사에 조회를 요청하지 않습니다. 신용점수에 아무 영향이 없습니다.",
  },
  {
    icon: BadgeCheck,
    title: "대부중개 아님",
    body: "대출 상품을 소개하거나 연결하지 않습니다. 공개된 제도와 공식 기준만 계산합니다.",
  },
];

const NONFINANCIAL = [
  {
    title: "통신비",
    detail: "이동통신·인터넷·TV 요금을 6개월 이상 밀리지 않고 낸 기록",
    where: "통신사 납부확인서",
  },
  {
    title: "건강보험료",
    detail: "직장·지역가입자 건강보험료 납부확인서와 자격득실확인서",
    where: "국민건강보험공단",
  },
  {
    title: "국민연금",
    detail: "연금산정용 가입내역확인서로 보험료 납부 이력을 증명",
    where: "국민연금공단",
  },
  {
    title: "소득·자산",
    detail: "국세청 소득금액증명원, 마이데이터로 연결한 금융자산",
    where: "국세청 홈택스",
  },
];

const CCRS = [
  {
    stage: "연체 전 ~ 30일",
    name: "신속 채무조정",
    body: "상환유예 6개월, 이자율 조정, 상환기간 최장 10년 연장, 연체이자 감면. 특례 시 원금 감면 0~15%.",
  },
  {
    stage: "31 ~ 89일",
    name: "프리워크아웃(이자율 조정)",
    body: "이자율 30~70% 인하, 상환기간 최장 10년 연장, 연체이자 감면. 특례 시 원금 감면 0~30%.",
  },
  {
    stage: "90일 이상",
    name: "개인워크아웃",
    body: "연체이자·이자 감면, 원금 감면 0~90%, 상환기간 최장 8년. 추심이 중단됩니다.",
  },
];

const FAQ = [
  {
    q: "신용점수를 조회하면 점수가 떨어지나요?",
    a: "아니요. 본인이 확인하는 조회는 신용점수에 반영되지 않습니다. 2011년 제도가 바뀐 뒤 조회 이력은 평가에 쓰이지 않습니다. NICE지키미(credit.co.kr)와 올크레딧(allcredit.co.kr)에서 무료로 볼 수 있습니다.",
  },
  {
    q: "통신비만 내도 신용점수가 오르나요?",
    a: "납부 기록을 제출하면 가점 요인이 되지만, 오르는 폭은 개인마다 다릅니다. 서민금융진흥원 컨설턴트가 제시한 범위는 3~40점이고, 공식적으로 확정된 점수는 없습니다. 최근 6개월 이상 성실 납부 기록이 있을 때 유리하고, 가점은 보통 6~12개월 유지됩니다.",
  },
  {
    q: "체크카드를 많이 쓰면 신용점수에 좋나요?",
    a: "카드 이용 형태는 신용평가에서 큰 비중(NICE 27.5%, KCB 38%)을 차지합니다. 한도에 붙어 쓰지 않고 결제일에 전액 납부하며 체크카드·현금 비중을 30% 이상으로 유지하는 습관이 안정적입니다. 다만 점수가 몇 점 오른다고 단정할 수는 없습니다.",
  },
  {
    q: "연체 기록은 언제 사라지나요?",
    a: "10만 원 이상 5영업일 이상 연체는 신용평가사에 기록되고, 갚은 뒤에도 1년간 남습니다. 5년 안에 같은 일이 두 번 이상이면 3년으로 늘어납니다. 반대로 5년 내 신용도판단정보·공공정보 이력이 없고 3년 내 단기연체가 1건(30일 미만 또는 30만 원 미만)이면 기록을 쓰지 않습니다.",
  },
  {
    q: "새출발기금과 개인회생 중 무엇을 골라야 하나요?",
    a: "새출발기금은 2020년 4월~2025년 6월에 사업한 개인사업자·법인소상공인을 위한 제도이고, 개인회생은 법원 절차입니다. 두 제도는 함께 쓸 수 없습니다. 신용회복위원회 채무조정이나 개인회생을 이용 중이면 새출발기금 신청이 막히므로, 먼저 상담(1660-1378 또는 1375)으로 내 채무가 어느 쪽에 맞는지 확인하세요.",
  },
  {
    q: "여기서 대출을 받을 수 있나요?",
    a: "아니요. 지원금365는 대부중개업이 아니고, 대출 상품을 소개하거나 연결하지 않습니다. 이 화면은 계산기와 체크리스트만 제공합니다. 제도 상담은 신용회복위원회(1600-5500), 서민금융진흥원(1397), 새출발기금 상담센터(1660-1378)에서 받으세요.",
  },
  {
    q: "왜 금액을 입력해도 결과가 저장되지 않나요?",
    a: "개인정보를 수집하지 않는 것이 이 도구의 원칙이기 때문입니다. 입력값은 화면을 닫으면 사라지고, 어떤 서버에도 남지 않습니다. 그래서 나중에 이어서 볼 수 없지만, 대신 유출될 개인정보도 없습니다.",
  },
];

export default function CreditPage() {
  const judgedAt = "2026년 12월 12일";

  return (
    <div className="bg-white pb-24 md:pb-8">
      {/* ── 히어로 ── */}
      <section className="border-b border-[#EDF0F3]">
        <div className="container-page pt-4 pb-9 md:pt-7 md:pb-12">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="inline-flex items-center gap-1 text-[13px] font-bold text-[#6B7684] hover:text-[#191F28]">
              <ArrowLeft aria-hidden className="size-3.5" />
              지원금365 홈
            </Link>
            <span className="rounded-full bg-[#0F172A] px-3 py-1.5 text-[12px] font-extrabold tracking-[0.02em] text-white">
              AI 자가진단
            </span>
          </div>

          <h1 className="mt-5 text-[30px] leading-[1.24] font-black tracking-[-0.04em] text-[#0F172A] sm:text-[36px] md:text-[44px]">
            신용점수와 빚,
            <br />
            어디서 막히는지
            <br className="sm:hidden" /> 3분이면 보입니다
          </h1>
          <p className="mt-4 max-w-[34em] text-[17px] leading-[1.7] text-[#4E5968] md:text-[18px]">
            통신비·건강보험료·국민연금 납부 내역으로 오르는 점수, 카드 사용 습관, 갚을 수 있는 상환 계획, 새출발기금
            대상 여부까지. <strong className="font-extrabold text-[#191F28]">회원가입 없이, 개인정보 저장 없이</strong>{" "}
            지금 상태를 숫자로 확인하세요.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <a
              href="#check"
              className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-[18px] bg-[#1B64DA] px-6 text-[17.5px] font-extrabold text-white shadow-[0_5px_0_#123F8B] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#123F8B]"
            >
              <Sparkles aria-hidden className="size-5" />
              지금 자가진단 시작
            </a>
            <a
              href="#newstart"
              className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-[18px] border-2 border-[#DDE4EC] bg-white px-6 text-[17px] font-extrabold text-[#191F28] shadow-[0_4px_0_#E9EDF2] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#E9EDF2]"
            >
              새출발기금 대상 확인
            </a>
          </div>

          <dl className="mt-7 grid grid-cols-3 gap-2 rounded-[22px] border border-[#E7ECF2] bg-[#FAFBFD] px-3 py-4 text-center">
            {[
              { k: "개인정보 저장", v: "0건" },
              { k: "신용조회", v: "0회" },
              { k: "이용료", v: "무료" },
            ].map((item) => (
              <div key={item.k}>
                <dt className="text-[12px] font-bold text-[#6B7684]">{item.k}</dt>
                <dd className="mt-0.5 text-[19px] font-black tracking-[-0.03em] text-[#0F172A]">{item.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="container-page">
        {/* ── 안전 고지 ── */}
        <section aria-label="이 도구의 원칙" className="mt-6 grid gap-2.5 sm:grid-cols-3">
          {TRUST.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-[22px] border border-[#E7ECF2] bg-white p-5 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.5)]">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#F0F5FF] text-[#1B64DA]">
                  <Icon aria-hidden className="size-5" />
                </span>
                <p className="mt-3 text-[17px] font-extrabold text-[#0F172A]">{item.title}</p>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">{item.body}</p>
              </div>
            );
          })}
        </section>

        {/* ── 1. 체크리스트 ── */}
        <section id="check" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 1</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            3분 신용 습관 체크
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            신용점수는 한 번에 오르지 않습니다. 지금 내가 하고 있는 것 중 무엇이 점수를 깎고, 무엇이 쌓고 있는지부터
            확인하세요. 해당되는 항목에 체크하면 지금 할 일 3가지를 정리해 드립니다.
          </p>
          <div className="mt-5">
            <CreditChecklist />
          </div>
        </section>

        {/* ── 2. 비금융정보 ── */}
        <section id="nonfinancial" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 2</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            통신비·건보료로 점수 올리는 법
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            대출 이력이 적어도 성실하게 낸 기록이 있으면 신용평가사에 제출할 수 있습니다. 이것을 비금융정보 가점이라고
            합니다. NICE와 KCB 두 곳에 각각 넣어야 두 점수에 모두 반영됩니다.
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {NONFINANCIAL.map((item) => (
              <div key={item.title} className="rounded-[22px] border border-[#E7ECF2] bg-white p-5">
                <p className="text-[11.5px] font-extrabold tracking-[0.1em] text-[#6B7684]">{item.where}</p>
                <p className="mt-1 text-[19px] font-black tracking-[-0.03em] text-[#0F172A]">{item.title}</p>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-[22px] bg-[#0F172A] p-6 text-white">
            <p className="text-[12px] font-extrabold tracking-[0.14em] text-[#8FA8C9]">한 번에 정리</p>
            <h3 className="mt-1.5 text-[21px] font-black tracking-[-0.03em]">제출은 이 순서로</h3>
            <ol className="mt-3 grid gap-2.5">
              {[
                "NICE지키미(credit.co.kr)와 올크레딧(allcredit.co.kr)에 각각 가입하고 본인인증을 합니다.",
                "‘신용점수 올리기’에서 건강보험료·국민연금 납부확인서, 소득금액증명원을 고릅니다.",
                "통신비는 통신사 납부확인서 또는 신용안심365 앱 연결로 제출합니다.",
                "반영 결과를 확인하고, 같은 달에 중복 제출하지 않습니다.",
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-[13px] font-black text-[#0F172A]">
                    {index + 1}
                  </span>
                  <span className="text-[15.5px] leading-relaxed text-[#DCE4F0]">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-4 grid gap-2 text-[13.5px] leading-relaxed text-[#B9C7DA] sm:grid-cols-2">
              <p>· 가점 폭: 3~40점(서민금융진흥원 상담 기준, 개인별 차이)</p>
              <p>· 유지 기간: 납부 1년 이상 12개월, 1년 미만 6개월</p>
              <p>· KCB 활용 범위: 등록 정보 최근 36개월</p>
              <p>· 제출 자료가 있다고 점수가 반드시 오르지는 않습니다</p>
            </div>
          </div>
        </section>

        {/* ── 3. 카드 비율 ── */}
        <section id="card" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 3</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            체크카드·신용카드 비율 진단
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            카드 이용 형태는 신용평가에서 큰 비중을 차지합니다(NICE 27.5%, KCB 38%). 한도에 붙어 쓰는지, 체크카드
            비중이 얼마인지 넣어 보세요.
          </p>
          <div className="mt-5">
            <CardMixSimulator />
          </div>
        </section>

        {/* ── 4. 부채 상환 ── */}
        <section id="debt" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 4</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            부채 상환 시뮬레이터
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            빚을 줄이는 가장 확실한 방법은 기간과 금리를 아는 것입니다. 잔액·금리·기간을 넣으면 매달 갚을 돈과 총
            이자가 나오고, 매달 조금 더 갚았을 때 얼마나 줄어드는지 함께 보여 드립니다.
          </p>
          <div className="mt-5">
            <DebtSimulator />
          </div>
        </section>

        {/* ── 5. 새출발기금 ── */}
        <section id="newstart" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 5</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            새출발기금, 내가 대상일까?
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            2020년 4월부터 2025년 6월 사이에 사업한 개인사업자·법인소상공인의 채무를 조정하는 제도입니다. 공개된 요건에
            내 조건을 대 보세요. <strong className="font-extrabold text-[#191F28]">신청 기간은 2026년 12월까지</strong>
            로 공지되어 있습니다.
          </p>
          <div className="mt-5">
            <NewStartCheck />
          </div>
        </section>

        {/* ── 6. 채무조정 3단계 ── */}
        <section id="ccrs" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 6</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            연체 기간별 채무조정 3단계
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            신용회복위원회는 연체 기간에 따라 다른 제도를 적용합니다. 갚을 수 없게 된 시점이 아니라, 아직 갚을 수 있는
            시점에 상담하는 것이 유리합니다.
          </p>
          <div className="mt-5 grid gap-2.5 md:grid-cols-3">
            {CCRS.map((item) => (
              <div key={item.name} className="rounded-[22px] border border-[#E7ECF2] bg-white p-5">
                <p className="text-[12.5px] font-extrabold text-[#1B64DA]">{item.stage}</p>
                <p className="mt-1 text-[19px] font-black tracking-[-0.03em] text-[#0F172A]">{item.name}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#4E5968]">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#6B7684]">
            * 원금 감면과 인하 폭은 채무·재산·소득 심사로 정해집니다. 같은 조건이라도 결과가 다를 수 있습니다.
          </p>
        </section>

        {/* ── 상담 창구 ── */}
        <section className="mt-12 rounded-[26px] bg-[#F4F7FB] p-6 md:p-8">
          <h2 className="text-[23px] font-black tracking-[-0.035em] text-[#0F172A]">혼자 판단하기 어려우면 여기로</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-[#4E5968]">
            모든 상담은 무료입니다. 지원금365는 상담을 대신하지 않고, 공식 창구를 정확히 알려 드립니다.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {[
              { name: "신용회복위원회", phone: "1600-5500", site: "https://www.ccrs.or.kr", note: "채무조정·개인워크아웃" },
              { name: "서민금융진흥원", phone: "1397", site: "https://www.kinfa.or.kr", note: "서민금융 종합 상담" },
              { name: "새출발기금 상담센터", phone: "1660-1378", site: "https://www.newstartfund.or.kr", note: "소상공인 채무조정" },
              { name: "국민연금공단", phone: "1355", site: "https://www.nps.or.kr", note: "A급여액 조회" },
            ].map((item) => (
              <a
                key={item.name}
                href={item.site}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E1E8F1] bg-white px-4 py-3.5 transition-colors hover:border-[#1B64DA]"
              >
                <span>
                  <span className="block text-[16px] font-extrabold text-[#0F172A]">{item.name}</span>
                  <span className="mt-0.5 block text-[13px] font-semibold text-[#6B7684]">{item.note}</span>
                </span>
                <span className="shrink-0 text-[15px] font-black text-[#1B64DA] tabular-nums">{item.phone}</span>
              </a>
            ))}
          </div>
        </section>

        {/* ── 금융회복 로드맵 ── */}
        <section className="mt-12">
          <h2 className="text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            빚이 있는 사람의 12개월 순서
          </h2>
          <div className="mt-4 grid gap-2.5">
            {[
              { icon: Calculator, title: "1개월 차 — 내 빚을 전부 적는다", body: "대출·카드·보증·세금을 금리와 함께 한 장에 적습니다. 금리가 높은 순서가 갚는 순서입니다." },
              { icon: Wallet, title: "2~3개월 차 — 새는 돈을 막는다", body: "현금서비스·리볼빙을 끊고, 카드 결제일을 월급일 뒤로 맞춥니다. 연체는 어떤 이유로도 생기지 않게 합니다." },
              { icon: Smartphone, title: "4개월 차 — 점수를 올리는 기록을 낸다", body: "통신비·건보료·국민연금 납부 내역을 NICE·KCB에 제출합니다. 두 곳 모두 해야 반영됩니다." },
              { icon: Landmark, title: "5~6개월 차 — 제도를 확인한다", body: "새출발기금·채무조정·서민금융 상담을 받아 내 채무에 맞는 절차를 고릅니다. 신청 기간이 정해진 제도도 있습니다." },
              { icon: CreditCard, title: "7~12개월 차 — 갚으면서 기록을 쌓는다", body: "성실 상환 1년이 지나면 공공정보가 해제되는 제도가 있습니다. 작은 금액이라도 정해진 날에 갚는 것이 핵심입니다." },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="flex items-start gap-4 rounded-[22px] border border-[#E7ECF2] bg-white p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#F0F5FF] text-[#1B64DA]">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div>
                    <p className="text-[17.5px] font-extrabold text-[#0F172A]">{step.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-[#4E5968]">{step.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="mt-12 scroll-mt-20">
          <h2 className="text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            자주 묻는 질문
          </h2>
          <div className="mt-4 divide-y divide-[#EDF0F3] border-y border-[#EDF0F3]">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                  <span className="text-[16.5px] font-extrabold leading-snug text-[#191F28]">{item.q}</span>
                  <span aria-hidden className="mt-0.5 shrink-0 text-[22px] leading-none font-black text-[#1B64DA] group-open:hidden">
                    +
                  </span>
                  <span aria-hidden className="mt-0.5 hidden shrink-0 text-[22px] leading-none font-black text-[#1B64DA] group-open:block">
                    −
                  </span>
                </summary>
                <p className="mt-2.5 max-w-[42em] text-[15.5px] leading-[1.75] text-[#4E5968]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ── 옆 페이지 ── */}
        <section className="mt-10 grid gap-2.5 sm:grid-cols-2">
          <Link
            href="/senior-care"
            className="group flex items-center justify-between gap-3 rounded-[22px] border border-[#E7ECF2] bg-white p-5 transition-colors hover:border-[#1B64DA]"
          >
            <span>
              <span className="block text-[12px] font-extrabold tracking-[0.1em] text-[#6B7684]">부모님·어르신</span>
              <span className="mt-1 block text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">기초연금·장기요양·간병비 계산</span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-[#1B64DA] transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/match"
            className="group flex items-center justify-between gap-3 rounded-[22px] border border-[#E7ECF2] bg-white p-5 transition-colors hover:border-[#1B64DA]"
          >
            <span>
              <span className="block text-[12px] font-extrabold tracking-[0.1em] text-[#6B7684]">사업·소상공인</span>
              <span className="mt-1 block text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">내 자격에 맞는 지원금 찾기</span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-[#1B64DA] transition-transform group-hover:translate-x-0.5" />
          </Link>
        </section>

        {/* ── 출처·고지 ── */}
        <section className="mt-10 rounded-[22px] border border-[#E7ECF2] bg-[#FAFBFD] p-6">
          <h2 className="text-[17px] font-extrabold text-[#0F172A]">자료 출처와 기준일</h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#4E5968]">
            이 페이지의 제도·금액은 {judgedAt} 기준 공개 자료로 확인했습니다. 제도는 바뀔 수 있으니 신청 전 공식 원문을
            확인하세요.
          </p>
          <ul className="mt-3 grid gap-1.5 text-[14px] leading-relaxed text-[#4E5968] sm:grid-cols-2">
            {[
              { label: "NICE지키미 — 신용점수 올리기", href: "https://www.credit.co.kr" },
              { label: "올크레딧 — 비금융정보 등록", href: "https://www.allcredit.co.kr" },
              { label: "신용회복위원회 — 채무조정", href: "https://www.ccrs.or.kr" },
              { label: "새출발기금 — 소상공인 채무조정", href: "https://www.newstartfund.or.kr" },
              { label: "금융위원회 — 신용평가체계 개편", href: "https://www.fsc.go.kr" },
              { label: "서민금융진흥원 — 서민금융 상담", href: "https://www.kinfa.or.kr" },
            ].map((item) => (
              <li key={item.label}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1B64DA] underline decoration-[#B9D3F5] underline-offset-2">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-[#E7ECF2] pt-4 text-[13px] leading-relaxed text-[#6B7684]">
            <p>
              지원금365는 지원사업·제도 정보를 정리해 보여 주는 민간 서비스이며, 금융회사·신용평가사·정부기관이
              아닙니다. 이 화면은 정보 제공과 계산 도구이며, 신용조회·개인정보 수집·대출 중개·투자 자문을 하지
              않습니다. 계산 결과는 모의 값이고, 실제 심사·지급·감면 여부는 해당 기관이 정합니다.
            </p>
            <p className="mt-2">
              상호: {siteConfig.company.name} · 대표 {siteConfig.company.ceo} · 사업자등록번호{" "}
              {siteConfig.company.businessNumber}
            </p>
          </div>
        </section>

        {/* ── 문의 ── */}
        <section className="mt-8 flex flex-col gap-2.5 sm:flex-row">
          <a
            href={siteConfig.company.kakaoChat}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-[18px] bg-[#FEE500] px-5 text-[16.5px] font-extrabold text-[#191600] shadow-[0_4px_0_#E0C900] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#E0C900]"
          >
            <MessageCircle aria-hidden className="size-5" />
            카카오톡 채널로 문의
          </a>
          <a
            href={siteConfig.company.phoneHref}
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-[18px] border-2 border-[#DDE4EC] bg-white px-5 text-[16.5px] font-extrabold text-[#191F28]"
          >
            <Phone aria-hidden className="size-5 text-[#1B64DA]" />
            {siteConfig.company.phone}
          </a>
        </section>
      </div>
    </div>
  );
}
