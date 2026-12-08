import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { BLOG_FAMILY } from "@/lib/blog/posts";

/**
 * 패밀리 추천 카드.
 *
 * - 로고는 각 사이트가 실제로 쓰는 공식 로고를 투명 PNG로 받아 쓴다(다시 그리지 않는다).
 * - 카드 안에 실제 화면(스크린샷)을 함께 넣어, 눌러 보기 전에 무엇인지 알 수 있게 한다.
 * - `ohmyrental`은 대표님 지시로 뺐다.
 */
export function FamilyCards({ compact = false }: { compact?: boolean }) {
  return (
    <section aria-labelledby="family-title" className="card-toss p-5 md:p-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-extrabold tracking-[0.12em] text-brand-strong">FAMILY</p>
          <h2 id="family-title" className="mt-1 text-[18px] font-extrabold text-fg md:text-[20px]">
            함께 쓰면 좋은 서비스
          </h2>
        </div>
        <span className="text-[12px] text-subtle">광고가 아닌 패밀리 안내</span>
      </div>

      <ul className={`mt-4 grid gap-3 ${compact ? "sm:grid-cols-2" : "md:grid-cols-2"}`}>
        {BLOG_FAMILY.map((family) => (
          <li key={family.name}>
            <a
              href={family.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-2">
                <Image
                  src={family.screenshot}
                  alt={family.screenshotAlt}
                  width={1200}
                  height={591}
                  unoptimized
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
                />
              </div>
              <div className="flex flex-1 items-start gap-3 p-3.5">
                <span className="grid size-11 shrink-0 place-items-center">
                  <Image
                    src={family.logo}
                    alt={`${family.name} 로고`}
                    width={family.logoWidth}
                    height={family.logoHeight}
                    unoptimized
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-[14.5px] font-extrabold text-fg">
                    {family.name}
                    <ArrowUpRight aria-hidden className="size-3.5 text-subtle" />
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">
                    {family.tagline}
                  </span>
                </span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
