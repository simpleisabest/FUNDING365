import { ArrowUpRight, MessageCircle, Phone, Sparkles } from "lucide-react";
import { DolpinyCallButton } from "@/components/dolphiny-call-button";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * 역설계 창업 · AI 기업진단 상담 CTA.
 * 지원금을 찾은 다음 단계(사업계획서·기업진단)를 비자이토 채널로 연결한다.
 */
export function ConsultCta({ variant = "card" }: { variant?: "card" | "banner" }) {
  if (variant === "banner") {
    return (
      <section aria-label="창업 상담 안내" className="mt-3">
        <div className="card-toss flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <Sparkles aria-hidden className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-bold text-fg">지원사업만으로 부족하다면</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                역설계 창업 진단과 AI 기업진단으로 다음 수순을 함께 정리합니다.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={`mailto:${siteConfig.company.email}`}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13.5px] font-bold text-brand-fg transition-colors hover:bg-brand-strong sm:flex-none"
            >
              <MessageCircle aria-hidden className="size-4" />
              이메일 상담
            </a>
            <a
              href={siteConfig.company.phoneHref}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[13.5px] font-bold text-fg transition-colors hover:bg-surface-3 sm:flex-none"
            >
              <Phone aria-hidden className="size-4" />
              전화
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <aside
      aria-label="창업 상담 안내"
      className={cn("card-toss relative overflow-hidden p-5", "relative")}
    >
      <span aria-hidden className="absolute top-0 right-0 h-16 w-16 rounded-bl-full bg-brand-soft" />
      <p className="text-[11.5px] font-extrabold tracking-[0.08em] text-brand-strong">BIZAITO</p>
      <p className="mt-1.5 text-[15px] font-bold leading-snug text-fg">
        역설계 창업 · AI 기업진단
        <br />
        무엇부터 할지 함께 정리합니다
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        지원금 공고를 봐도 사업계획서와 자격 요건에서 막히기 쉽습니다. 비자이토 상담
        이메일로 바로 물어보세요.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <a
          href={`mailto:${siteConfig.company.email}`}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13.5px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
        >
          <MessageCircle aria-hidden className="size-4" />
          이메일로 상담하기
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
        <a
          href={siteConfig.company.phoneHref}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-surface-2 px-4 text-[13.5px] font-bold text-fg transition-colors hover:bg-surface-3"
        >
          <Phone aria-hidden className="size-4" />
          {siteConfig.company.phone}
        </a>
        <DolpinyCallButton siteName="지원금365" className="justify-center" />
      </div>
    </aside>
  );
}
