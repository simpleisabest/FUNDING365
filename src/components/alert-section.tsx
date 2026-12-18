import { BellRing, Check } from "lucide-react";
import { AlertForm } from "@/components/alert-form";

const BENEFITS = [
  "회원가입·비밀번호 없이 휴대폰 번호만",
  "지역·대상·업종이 맞는 공고만 골라서",
  "새 공고가 뜨면 카카오톡·푸시로 한 번에",
];

export function AlertSection() {
  return (
    <section
      id="alert-detail"
      aria-labelledby="alert-title"
      className="card-toss scroll-mt-20 overflow-hidden p-5 md:p-7"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-10">
        <div className="flex flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand-strong">
            <BellRing aria-hidden className="size-3.5" />
            조건 맞춤 알림
          </span>
          <h2
            id="alert-title"
            className="mt-3 text-[22px] leading-[1.34] font-extrabold tracking-[-0.03em] text-fg md:text-[27px]"
          >
            지역·대상·업종까지 고르면
            <br />
            내 자격에 딱 맞는 공고만
            <br className="sm:hidden" /> 골라 받아보세요.
          </h2>
          <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted md:text-[14px]">
            간편 알림(이름·전화번호)으로 시작했다면, 조건까지 고르면 내게 맞는 공고만 골라
            드립니다. 입력한 조건은 알림 매칭에만 씁니다.
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-[13.5px]">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <span className="mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-strong">
                  <Check aria-hidden className="size-3" strokeWidth={3} />
                </span>
                <span className="text-fg/90">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
          <AlertForm formId="section" source="home-section" />
        </div>
      </div>
    </section>
  );
}
