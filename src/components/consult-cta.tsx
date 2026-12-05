import { ArrowUpRight, MessageCircle, Phone, Sparkles } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/cn";

/**
 * 역설계 창업 · AI 기업진단 상담 CTA.
 * 지원금을 찾은 다음 단계(사업계획서·기업진단)를 비자이토 채널로 연결한다.
 */
export function ConsultCta({ variant = "card" }: { variant?: "card" | "banner" }) {
  if (variant === "banner") {
    return (
      <section
        aria-label="창업 상담 안내"
        className="container-page mt-12 md:mt-16"
      >
        <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface-2/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand text-brand-fg">
              <Sparkles aria-hidden className="size-5" />
            </span>
            <div>
              <p className="text-[15px] font-bold">지원사업만으로 부족하다면</p>
              <p className="mt-0.5 text-[13px] text-muted">
                역설계 창업 진단과 AI 기업진단으로 다음 수순을 함께 정리합니다.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={siteConfig.company.kakaoChat}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-brand-fg hover:opacity-90 sm:flex-none"
            >
              <MessageCircle aria-hidden className="size-4" />
              카톡 상담
            </a>
            <a
              href={siteConfig.company.phoneHref}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-4 text-[13px] font-semibold text-fg hover:border-line-strong sm:flex-none"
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
      className={cn(
        "rounded-lg border border-line bg-surface p-5 shadow-card",
        "relative overflow-hidden",
      )}
    >
      <span aria-hidden className="absolute top-0 right-0 h-16 w-16 rounded-bl-full bg-accent/10" />
      <p className="text-[12px] font-bold tracking-[0.04em] text-accent-strong">BIZAITO</p>
      <p className="mt-1.5 text-[15px] font-bold leading-snug">
        역설계 창업 · AI 기업진단
        <br />
        무엇부터 할지 함께 정리합니다
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        지원금 공고를 봐도 사업계획서와 자격 요건에서 막히기 쉽습니다. 비자이토 카카오톡
        채널로 바로 물어보세요.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <a
          href={siteConfig.company.kakaoChat}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-[13px] font-semibold text-brand-fg hover:opacity-90"
        >
          <MessageCircle aria-hidden className="size-4" />
          카카오톡으로 상담하기
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
        <a
          href={siteConfig.company.phoneHref}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-line px-4 text-[13px] font-semibold text-fg hover:border-line-strong"
        >
          <Phone aria-hidden className="size-4" />
          {siteConfig.company.phone}
        </a>
      </div>
    </aside>
  );
}
