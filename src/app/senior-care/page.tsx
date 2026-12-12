import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardList,
  HeartHandshake,
  Hospital,
  MessageCircle,
  Phone,
  ShieldCheck,
  Stethoscope,
  Tablet,
} from "lucide-react";
import { BasicPensionCalc, CareCostCalc, CareGradeCheck } from "@/components/senior/senior-tools";
import { OG_IMAGES, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "기초연금 자격 · 장기요양등급 · 간병비 모의계산기 (2026년 기준)",
  description:
    "2026년 기초연금 선정기준액 247만 원, 최대 월 349,700원. 소득인정액을 넣으면 예상 금액을 바로 계산합니다. 장기요양등급 신청 자격과 요양원·방문요양·병원 간병 한 달 본인부담까지 회원가입 없이 확인하세요.",
  keywords: [
    "기초연금 자격",
    "기초연금 계산기",
    "2026 기초연금 선정기준액",
    "장기요양등급 신청",
    "장기요양 인정점수",
    "간병비 계산기",
    "요양원 비용",
    "방문요양 본인부담",
  ],
  alternates: { canonical: "/senior-care" },
  openGraph: {
    title: "부모님 기초연금, 받을 수 있을까?",
    description: "2026년 월 최대 349,700원 — 자격 계산부터 한 달 간병비까지",
    url: `${siteConfig.url}/senior-care`,
    images: [OG_IMAGES.seniorCare],
  },
  twitter: {
    card: "summary_large_image",
    title: "부모님 기초연금, 받을 수 있을까?",
    description: "2026년 월 최대 349,700원 — 자격 계산부터 한 달 간병비까지",
    images: [OG_IMAGES.seniorCare.url],
  },
};

const FAQ = [
  {
    q: "기초연금은 자녀 소득이 높으면 못 받나요?",
    a: "아닙니다. 기초연금은 신청자와 배우자의 소득·재산만 봅니다. 자녀 소득은 원칙적으로 반영하지 않습니다. 다만 1촌 이내 직계비속 소유 주택에 무료로 살고 있고 그 주택의 시가표준액이 6억 원 이상이면 무료임차소득으로 일부 반영됩니다.",
  },
  {
    q: "국민연금을 받으면 기초연금이 깎이나요?",
    a: "국민연금 월 급여액(부양가족연금 제외)이 2026년 기준 52만 4,550원 이하면 깎이지 않습니다. 이를 넘으면 A급여(소득재분배급여)에 따라 최대 50%까지 줄어들 수 있고, 최소 17만 4,850원은 남습니다. 정확한 금액은 국민연금공단(1355)에서 A급여액을 확인해야 알 수 있습니다.",
  },
  {
    q: "부부가 둘 다 받으면 얼마인가요?",
    a: "2026년 기준 각각 20% 감액되어 1인당 279,760원, 합계 559,520원입니다. 소득인정액이 선정기준액(부부 395만 2,000원)에 가까우면 소득역전방지 감액이 추가로 적용될 수 있습니다.",
  },
  {
    q: "언제 신청해야 하나요?",
    a: "만 65세 생일이 속한 달의 1개월 전부터 신청할 수 있습니다. 2026년에는 1961년생이 대상입니다. 신청한 달부터 소급해 지급되므로, 생일이 지났는데 아직 신청하지 않았다면 지금이라도 주민센터나 복지로에서 신청하세요.",
  },
  {
    q: "장기요양등급을 받으면 무엇을 할 수 있나요?",
    a: "방문요양(요양보호사가 집으로 방문), 방문목욕, 주야간보호, 단기보호, 복지용구, 요양원 입소를 이용할 수 있습니다. 비용의 85~80%를 보험이 부담하고 본인은 재가 15%, 시설 20%를 냅니다.",
  },
  {
    q: "등급 판정은 얼마나 걸리나요?",
    a: "신청 후 공단이 방문조사를 하고, 의사소견서와 함께 등급판정위원회 심의를 거칩니다. 보통 30일 안팎이 걸립니다. 의사소견서 발급 비용은 본인이 부담합니다.",
  },
  {
    q: "요양병원 간병비도 건강보험이 되나요?",
    a: "2026년 12월 현재는 아직 적용되지 않아 전액 본인 부담입니다. 정부는 2027년 시범 적용을 추진하고 있고, 본인부담률 20~30% 안(장기입원 시 최대 70%)이 논의 중입니다. 확정된 내용이 아니므로 입원 전 병원 원무과에 확인하세요.",
  },
  {
    q: "간병비를 줄이는 가장 빠른 방법은 무엇인가요?",
    a: "장기요양등급을 먼저 확인하는 것입니다. 등급이 나오면 요양원 본인부담이 월 49~56만 원 수준으로 내려가고, 재가 방문요양은 월 20만 원 안팎에서 시작할 수 있습니다. 등급이 어렵다면 간호·간병통합서비스 병실을 쓰는 것이 하루 2~3만 원으로 가장 저렴합니다.",
  },
];

const COST_TABLE = [
  {
    icon: Building2,
    name: "요양원(노인요양시설)",
    basis: "장기요양 시설급여 · 3~5등급 30일",
    amount: "월 48.9만 ~ 55.8만 원",
    note: "급여비용의 20% + 식사재료비 등 비급여",
  },
  {
    icon: HeartHandshake,
    name: "재가 방문요양",
    basis: "4등급 · 주 5회 180분",
    amount: "월 18.8만 원",
    note: "급여비용의 15%. 월 한도 초과분은 전액 부담",
  },
  {
    icon: Hospital,
    name: "병원 개인간병(1:1)",
    basis: "24시간 · 30일",
    amount: "월 360만 ~ 450만 원",
    note: "건강보험 미적용, 전액 본인 부담",
  },
  {
    icon: BedDouble,
    name: "간호·간병통합서비스",
    basis: "6인실 기준 · 30일",
    amount: "월 67만 원",
    note: "건강보험 적용된 본인부담 정액(하루 22,340원)",
  },
];

export default function SeniorCarePage() {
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
              AI 모의계산
            </span>
          </div>

          <h1 className="mt-5 text-[30px] leading-[1.24] font-black tracking-[-0.04em] text-[#0F172A] sm:text-[36px] md:text-[44px]">
            부모님 통장에 들어오는 돈,
            <br />
            놓치고 있지 않나요?
          </h1>
          <p className="mt-4 max-w-[34em] text-[17px] leading-[1.7] text-[#4E5968] md:text-[18px]">
            기초연금 자격부터 장기요양등급, 요양원·방문요양·병원 간병의 한 달 본인부담까지. 2026년 공식 기준으로
            숫자부터 확인하고 신청하세요.{" "}
            <strong className="font-extrabold text-[#191F28]">회원가입도, 개인정보 저장도 없습니다.</strong>
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <a
              href="#pension"
              className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-[18px] bg-[#1B64DA] px-6 text-[17.5px] font-extrabold text-white shadow-[0_5px_0_#123F8B] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#123F8B]"
            >
              <Calculator aria-hidden className="size-5" />
              기초연금 계산하기
            </a>
            <a
              href="#cost"
              className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-[18px] border-2 border-[#DDE4EC] bg-white px-6 text-[17px] font-extrabold text-[#191F28] shadow-[0_4px_0_#E9EDF2] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#E9EDF2]"
            >
              한 달 간병비 계산
            </a>
          </div>

          <dl className="mt-7 grid grid-cols-3 gap-2 rounded-[22px] border border-[#E7ECF2] bg-[#FAFBFD] px-3 py-4 text-center">
            {[
              { k: "기초연금 최대", v: "34만 9,700원" },
              { k: "선정기준액(단독)", v: "247만 원" },
              { k: "기준", v: "2026년" },
            ].map((item) => (
              <div key={item.k}>
                <dt className="text-[12px] font-bold text-[#6B7684]">{item.k}</dt>
                <dd className="mt-0.5 text-[15.5px] font-black tracking-[-0.03em] text-[#0F172A] tabular-nums sm:text-[18px]">
                  {item.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="container-page">
        {/* ── 2026 요약 ── */}
        <section className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-[22px] border border-[#E7ECF2] bg-white p-5 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.5)]">
            <p className="text-[11.5px] font-extrabold tracking-[0.12em] text-[#6B7684]">2026년 기초연금</p>
            <p className="mt-1 text-[19px] font-black tracking-[-0.03em] text-[#0F172A]">단독 최대 월 349,700원</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">
              부부가 모두 받으면 각 279,760원, 합계 559,520원입니다. 매월 25일에 지급됩니다.
            </p>
          </div>
          <div className="rounded-[22px] border border-[#E7ECF2] bg-white p-5 shadow-[0_16px_40px_-34px_rgba(15,23,42,0.5)]">
            <p className="text-[11.5px] font-extrabold tracking-[0.12em] text-[#6B7684]">장기요양 본인부담</p>
            <p className="mt-1 text-[19px] font-black tracking-[-0.03em] text-[#0F172A]">재가 15% · 시설 20%</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">
              등급을 받으면 월 한도 안에서 방문요양·주야간보호·요양원을 이용할 수 있습니다.
            </p>
          </div>
        </section>

        {/* ── 기초연금 계산기 ── */}
        <section id="pension" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 1</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            기초연금 자격·금액 계산기
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            기초연금은 <strong className="font-extrabold text-[#191F28]">소득인정액</strong>이 선정기준액 이하인지로
            판정합니다. 소득과 재산을 넣으면 소득인정액과 예상 금액을 2026년 기준으로 계산해 드립니다.
          </p>
          <div className="mt-5">
            <BasicPensionCalc />
          </div>

          <div className="mt-4 grid gap-2.5 md:grid-cols-3">
            {[
              {
                title: "① 국민연금 연계 감액",
                body: "국민연금 월액이 52만 4,550원을 넘으면 A급여에 따라 최대 50%까지 줄어듭니다(최소 17만 4,850원 보장).",
              },
              {
                title: "② 부부 감액 20%",
                body: "부부가 모두 수급자이면 각자의 기초연금에서 20%를 뺍니다(2026년 1인 279,760원).",
              },
              {
                title: "③ 소득역전방지 감액",
                body: "소득인정액과 기초연금을 더해 선정기준액을 넘으면 넘는 만큼 줄입니다. 최저 34,970원은 보장됩니다.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-[22px] border border-[#E7ECF2] bg-white p-5">
                <p className="text-[17px] font-extrabold text-[#0F172A]">{item.title}</p>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 신청 절차 ── */}
        <section className="mt-12">
          <h2 className="text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            신청은 이렇게 합니다
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            만 65세 생일이 속한 달의 1개월 전부터 신청할 수 있습니다. 2026년에는 1961년생이 대상입니다. 방문이
            어려우면 복지로에서 온라인으로 신청할 수 있습니다.
          </p>
          <div className="mt-5 grid gap-2.5">
            {[
              { icon: ClipboardList, title: "1. 서류 준비", body: "신분증, 본인 명의 통장 사본. 신청서·소득재산신고서·금융정보 제공동의서는 기관에 비치되어 있습니다." },
              { icon: Building2, title: "2. 신청", body: "주민등록 주소지의 읍면동 행정복지센터, 국민연금공단 지사, 또는 복지로(bokjiro.go.kr)에서 신청합니다." },
              { icon: Stethoscope, title: "3. 조사와 결정", body: "공적자료로 소득·재산을 확인하고, 결과에 따라 수급자로 결정됩니다. 결정 전에도 신청한 달부터 소급됩니다." },
              { icon: CheckCircle2, title: "4. 매월 25일 지급", body: "본인 명의 계좌로 매월 25일에 들어옵니다. 주소·계좌·가구원이 바뀌면 즉시 신고하세요." },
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
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#6B7684]">
            문의: 보건복지상담센터 129 · 국민연금공단 1355 · 복지로{" "}
            <a href="https://www.bokjiro.go.kr" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1B64DA] underline decoration-[#B9D3F5] underline-offset-2">
              bokjiro.go.kr
            </a>
          </p>
        </section>

        {/* ── 장기요양 ── */}
        <section id="care" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 2</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            장기요양등급 신청 자가 체크
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            65세 이상이거나, 65세 미만이라도 치매·뇌혈관질환 같은 노인성 질병이 있고 6개월 이상 혼자 일상생활을 하기
            어렵다면 신청할 수 있습니다. 소득 수준과는 상관없습니다.
          </p>
          <div className="mt-5">
            <CareGradeCheck />
          </div>

          <div className="mt-4 overflow-hidden rounded-[22px] border border-[#E7ECF2]">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">장기요양등급별 인정점수 기준</caption>
              <thead>
                <tr className="bg-[#F4F7FB] text-[13.5px] font-extrabold text-[#0F172A]">
                  <th scope="col" className="px-4 py-3">등급</th>
                  <th scope="col" className="px-4 py-3">상태</th>
                  <th scope="col" className="px-4 py-3 text-right">인정점수</th>
                </tr>
              </thead>
              <tbody className="text-[14.5px] text-[#4E5968]">
                {[
                  ["1등급", "전적으로 다른 사람의 도움이 필요", "95점 이상"],
                  ["2등급", "상당 부분 도움이 필요", "75~95점 미만"],
                  ["3등급", "부분적으로 도움이 필요", "60~75점 미만"],
                  ["4등급", "일정 부분 도움이 필요", "51~60점 미만"],
                  ["5등급", "치매 환자", "45~51점 미만"],
                  ["인지지원등급", "치매 환자", "45점 미만"],
                ].map(([grade, state, score]) => (
                  <tr key={grade} className="border-t border-[#EDF0F3]">
                    <th scope="row" className="px-4 py-3 font-extrabold text-[#191F28]">{grade}</th>
                    <td className="px-4 py-3">{state}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0F172A]">{score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#6B7684]">
            * 인정점수는 공단이 52개 항목을 방문조사하고 등급판정위원회가 심의해 정합니다. 위 표는 기준을 이해하기
            위한 요약입니다.
          </p>
        </section>

        {/* ── 간병비 계산기 ── */}
        <section id="cost" className="mt-12 scroll-mt-20">
          <p className="text-[13px] font-extrabold tracking-[0.14em] text-[#1B64DA]">STEP 3</p>
          <h2 className="mt-2 text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            한 달 간병비 모의계산
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            같은 돌봄이라도 요양원, 집으로 오는 방문요양, 병원 간병의 비용 구조가 완전히 다릅니다. 방식을 골라 한 달
            본인부담을 확인하세요.
          </p>
          <div className="mt-5">
            <CareCostCalc />
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {COST_TABLE.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.name} className="rounded-[22px] border border-[#E7ECF2] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 place-items-center rounded-xl bg-[#F0F5FF] text-[#1B64DA]">
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <p className="text-[16.5px] font-extrabold text-[#0F172A]">{row.name}</p>
                  </div>
                  <p className="mt-2 text-[13px] font-semibold text-[#6B7684]">{row.basis}</p>
                  <p className="mt-1 text-[20px] font-black tracking-[-0.03em] text-[#1B64DA] tabular-nums">{row.amount}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-[#4E5968]">{row.note}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 부모님 케어 준비물 ── */}
        <section className="mt-12 rounded-[26px] bg-[#F4F7FB] p-6 md:p-8">
          <h2 className="text-[23px] font-black tracking-[-0.035em] text-[#0F172A]">부모님 댁에 두면 좋은 서류</h2>
          <p className="mt-2 text-[16px] leading-relaxed text-[#4E5968]">
            갑자기 병원에 가야 할 때 이 네 가지가 없으면 처음부터 다시 준비해야 합니다. 한 폴더에 모아 두세요.
          </p>
          <ul className="mt-4 grid gap-2">
            {[
              "장기요양인정서(등급을 받았다면) — 급여 종류와 유효기간이 적혀 있습니다.",
              "복약 정보 — 처방약 이름·용량·복용 시간을 한 장으로 정리",
              "최근 진단서·의사소견서 — 등급 신청과 입원 때 다시 필요합니다.",
              "보험 증권 요약 — 실손·간병보험 가입 여부와 청구 창구",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3">
                <ShieldCheck aria-hidden className="mt-0.5 size-4.5 shrink-0 text-[#1B64DA]" />
                <span className="text-[15.5px] leading-relaxed text-[#191F28]">{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 시니어 프로그램 연결 ── */}
        <section className="mt-12">
          <h2 className="text-[25px] leading-[1.3] font-black tracking-[-0.035em] text-[#0F172A] sm:text-[30px]">
            돌봄과 함께, 하루의 즐거움도
          </h2>
          <p className="mt-2.5 max-w-[38em] text-[17px] leading-[1.7] text-[#4E5968]">
            비자이토가 운영하는 시니어 프로그램입니다. 요양원·주야간보호센터와 지자체에서 태블릿으로 바로 쓰실 수
            있습니다.
          </p>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <a
              href="https://play.bizaito.com/tablet"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-[22px] border-2 border-[#E1E8F1] bg-white p-5 transition-colors hover:border-[#1B64DA]"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-[#F0F5FF] text-[#1B64DA]">
                <Tablet aria-hidden className="size-5" />
              </span>
              <p className="mt-3 text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">챌린지아 시니어 태블릿</p>
              <p className="mt-1 text-[14.5px] leading-relaxed text-[#4E5968]">
                두뇌 게임·그림 맞추기로 하루를 채우는 어르신용 태블릿 화면. 기관 코드만 넣으면 바로 시작합니다.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[14.5px] font-extrabold text-[#1B64DA]">
                play.bizaito.com/tablet
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
            <a
              href="https://med.bizaito.com"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-[22px] border-2 border-[#E1E8F1] bg-white p-5 transition-colors hover:border-[#1B64DA]"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-[#F0F5FF] text-[#1B64DA]">
                <Stethoscope aria-hidden className="size-5" />
              </span>
              <p className="mt-3 text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">비자이토 메디 — 병원·요양시설 찾기</p>
              <p className="mt-1 text-[14.5px] leading-relaxed text-[#4E5968]">
                지역과 진료과목으로 병원·의원·요양시설을 찾고, 비급여 진료비를 확인하는 체크리스트를 함께 봅니다.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[14.5px] font-extrabold text-[#1B64DA]">
                med.bizaito.com
                <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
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
            href="/credit"
            className="group flex items-center justify-between gap-3 rounded-[22px] border border-[#E7ECF2] bg-white p-5 transition-colors hover:border-[#1B64DA]"
          >
            <span>
              <span className="block text-[12px] font-extrabold tracking-[0.1em] text-[#6B7684]">신용·금융</span>
              <span className="mt-1 block text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">신용점수·채무조정 자가진단</span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-[#1B64DA] transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/match"
            className="group flex items-center justify-between gap-3 rounded-[22px] border border-[#E7ECF2] bg-white p-5 transition-colors hover:border-[#1B64DA]"
          >
            <span>
              <span className="block text-[12px] font-extrabold tracking-[0.1em] text-[#6B7684]">지원사업</span>
              <span className="mt-1 block text-[18px] font-black tracking-[-0.03em] text-[#0F172A]">노인·돌봄 지원사업 찾기</span>
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-[#1B64DA] transition-transform group-hover:translate-x-0.5" />
          </Link>
        </section>

        {/* ── 출처·고지 ── */}
        <section className="mt-10 rounded-[22px] border border-[#E7ECF2] bg-[#FAFBFD] p-6">
          <h2 className="text-[17px] font-extrabold text-[#0F172A]">자료 출처와 기준일</h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#4E5968]">
            금액은 {judgedAt} 기준 공식 고시·공시로 확인했습니다. 제도와 수가는 매년 바뀌니 신청·계약 전에 공식
            원문을 확인하세요.
          </p>
          <ul className="mt-3 grid gap-1.5 text-[14px] leading-relaxed text-[#4E5968] sm:grid-cols-2">
            {[
              { label: "보건복지부 — 기초연금 제도 안내", href: "https://basicpension.mohw.go.kr" },
              { label: "복지로 — 기초연금 신청", href: "https://www.bokjiro.go.kr" },
              { label: "국민건강보험공단 — 장기요양 월 한도액·급여비용", href: "https://www.longtermcare.or.kr" },
              { label: "국민연금공단 — A급여액 조회(1355)", href: "https://www.nps.or.kr" },
              { label: "기초연금 고시(보건복지부고시 제2026-156호)", href: "https://www.law.go.kr" },
              { label: "노인장기요양보험법 시행령 제7조(등급판정기준)", href: "https://www.law.go.kr" },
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
              이 페이지는 정보 제공과 모의계산 도구이며, 수급·등급·보험금 지급을 보장하지 않습니다. 실제 판정과
              청구는 국민연금공단·국민건강보험공단·금융회사의 심사로 정해집니다. 의료·법률 자문이 아닙니다.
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
