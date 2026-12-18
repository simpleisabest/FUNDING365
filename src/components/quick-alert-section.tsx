import { BellRing, Check, Zap } from "lucide-react";
import { QuickAlertForm } from "@/components/quick-alert-form";

const BENEFITS = [
  "성명·휴대폰 번호 두 칸이면 신청 끝 (회원가입 없음)",
  "새 지원금이 열리거나 마감이 임박하면 웹 푸시로 먼저 알림",
  "실제 공고 기준으로만 안내 — 금액은 공고와 자격에 따라 달라요",
];

/**
 * 첫 화면 간편 알림 섹션 (#alert).
 * - 대표님 지시(2026-12-18): 이름 + 전화번호만 남기면 웹 푸시를 보낼 수 있게.
 * - 사이트 곳곳의 '/#alert' 연결이 모두 이곳으로 온다.
 */
export function QuickAlertSection() {
  return (
    <section
      id="alert"
      aria-labelledby="quick-alert-title"
      className="card-toss scroll-mt-20 overflow-hidden p-5 ring-2 ring-brand/25 md:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-10">
        <div className="flex flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12.5px] font-bold text-brand-strong">
            <Zap aria-hidden className="size-3.5" />
            이름 + 전화번호, 두 칸이면 끝
          </span>
          <h2
            id="quick-alert-title"
            className="mt-3 text-[24px] leading-[1.3] font-extrabold tracking-[-0.035em] text-fg md:text-[30px]"
          >
            숨은 환급금·지원금
            <br />
            <span className="text-brand-strong">[?][?][?]만 원</span>,
            <br className="sm:hidden" /> 뜨는 순간 먼저 알려드려요.
          </h2>
          <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-muted md:text-[15.5px]">
            매번 검색하지 마세요. 새 지원금이 열리거나 마감이 임박하면 웹 푸시로 쏴 드립니다.
            신청은 <strong className="font-bold text-fg">성명과 휴대폰 번호</strong>만 남기면
            끝나요.
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-[14.5px]">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong">
                  <Check aria-hidden className="size-3" strokeWidth={3} />
                </span>
                <span className="text-fg/90">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
          <p className="mb-3 flex items-center gap-1.5 text-[14px] font-bold text-fg">
            <BellRing aria-hidden className="size-4 text-brand" />
            간편 알림 신청
          </p>
          <QuickAlertForm formId="quick-section" source="home-quick" />
        </div>
      </div>
    </section>
  );
}
