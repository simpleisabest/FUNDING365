import { BellRing, Check } from "lucide-react";
import { AlertForm } from "@/components/alert-form";

const BENEFITS = [
  "회원가입·비밀번호 없이 휴대폰 번호만",
  "지역·대상·업종이 맞는 공고만 골라서",
  "새 공고가 올라오면 카카오톡으로 한 번에",
];

export function AlertSection() {
  return (
    <section
      id="alert"
      aria-labelledby="alert-title"
      className="scroll-mt-24 rounded-xl border border-line bg-surface-2/50 p-5 md:p-8"
    >
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-12">
        <div className="flex flex-col justify-center">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-[12px] font-bold text-accent-strong">
            <BellRing aria-hidden className="size-3.5" />
            무료 맞춤 알림
          </span>
          <h2
            id="alert-title"
            className="mt-3 text-[24px] leading-[1.35] font-extrabold tracking-[-0.02em] md:text-[30px] md:leading-[1.3]"
          >
            조건만 등록하면
            <br />
            새 공고는 저희가 찾아드려요
          </h2>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-muted">
            매일 공고를 들여다보지 않아도 됩니다. 한 번 등록해 두면 마감이 다가오는 공고와
            새로 올라온 공고 중 내 조건에 맞는 것만 골라 알려드립니다.
          </p>
          <ul className="mt-5 flex flex-col gap-2 text-[13.5px]">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <span className="mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full bg-positive/15 text-positive">
                  <Check aria-hidden className="size-3" strokeWidth={3} />
                </span>
                <span className="text-fg/90">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-surface p-5 shadow-card md:p-6">
          <AlertForm formId="section" source="home-section" />
        </div>
      </div>
    </section>
  );
}
