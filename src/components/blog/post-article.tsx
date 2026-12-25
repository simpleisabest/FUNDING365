import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import type { BlogPost } from "@/lib/blog/posts";

/**
 * 글 본문 렌더러.
 * 데이터(posts.ts)와 화면이 1:1이라, 글을 추가할 때 컴포넌트를 고칠 일이 없다.
 */
export function PostArticle({
  post,
  dock,
  dockAfter,
}: {
  post: BlogPost;
  /** 본문 중간에 끼워 넣을 인터랙티브 자가진단 위젯(2026-12-19). */
  dock?: ReactNode;
  /** 위젯을 sectionIndex === dockAfter 섹션 바로 뒤에 끼워 넣는다. */
  dockAfter?: number;
}) {
  return (
    <article className="flex flex-col gap-5">
      {post.sections.map((section, index) => (
        <Fragment key={`${post.slug}-section-${index}`}>
        <section className="flex flex-col gap-3">
          {section.heading && (
            <h2 className="text-[19px] leading-[1.4] font-extrabold tracking-[-0.02em] text-fg md:text-[21px]">
              {section.heading}
            </h2>
          )}

          {section.paragraphs?.map((paragraph, paragraphIndex) => (
            <p
              key={`${post.slug}-p-${index}-${paragraphIndex}`}
              className="text-[15px] leading-[1.8] text-fg/90"
            >
              {paragraph}
            </p>
          ))}

          {section.table && (
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full border-collapse text-left text-[12.5px] leading-relaxed">
                {section.table.caption && (
                  <caption className="border-b border-line px-3 py-2 text-left text-[12px] font-bold text-subtle">
                    {section.table.caption}
                  </caption>
                )}
                <thead>
                  <tr className="bg-surface-2">
                    {section.table.head.map((cell) => (
                      <th key={cell} scope="col" className="px-2.5 py-2 font-bold text-fg">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.table.rows.map((row, rowIndex) => (
                    <tr key={`${post.slug}-tr-${index}-${rowIndex}`} className="border-t border-line">
                      {row.map((cell, cellIndex) => (
                        <td
                          key={`${post.slug}-td-${index}-${rowIndex}-${cellIndex}`}
                          className={cellIndex === 0 ? "px-2.5 py-2 align-top font-semibold text-fg" : "px-2.5 py-2 align-top text-muted"}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {section.bullets && (
            <ul className="flex flex-col gap-2 rounded-2xl bg-surface-2 px-4 py-3.5">
              {section.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2 text-[14px] leading-relaxed text-fg/90">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          {section.steps && (
            <ol className="flex flex-col gap-2">
              {section.steps.map((step, stepIndex) => (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-2xl border border-line px-4 py-3"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[12.5px] font-extrabold text-brand-strong">
                    {stepIndex + 1}
                  </span>
                  <span>
                    <span className="block text-[14px] font-bold text-fg">{step.title}</span>
                    <span className="mt-0.5 block text-[13.5px] leading-relaxed text-muted">
                      {step.body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}

          {section.image && (
            <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
              <Image
                src={section.image.src}
                alt={section.image.alt}
                width={section.image.width ?? 1200}
                height={section.image.height ?? 675}
                unoptimized
                className="h-auto w-full"
              />
              {section.image.caption && (
                <figcaption className="border-t border-line px-4 py-2.5 text-[12px] leading-relaxed text-subtle">
                  {section.image.caption}
                </figcaption>
              )}
            </figure>
          )}

          {section.callout && (
            <aside className="rounded-2xl bg-brand-soft px-4 py-3.5">
              <p className="flex items-center gap-1.5 text-[13.5px] font-extrabold text-brand-strong">
                <Info aria-hidden className="size-4" />
                {section.callout.title}
              </p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-fg/85">{section.callout.body}</p>
            </aside>
          )}
        </section>
        {dock && dockAfter === index ? dock : null}
        </Fragment>
      ))}

      {post.faq.length > 0 && (
        <section aria-labelledby="faq-title" className="flex flex-col gap-3">
          <h2
            id="faq-title"
            className="text-[19px] leading-[1.4] font-extrabold tracking-[-0.02em] text-fg md:text-[21px]"
          >
            자주 묻는 질문
          </h2>
          <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
            {post.faq.map((item) => (
              <details key={item.question} className="group px-4 py-3.5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-[14.5px] font-bold text-fg">
                  <span>Q. {item.question}</span>
                  <span className="mt-0.5 text-brand transition-transform group-open:rotate-45">＋</span>
                </summary>
                <p className="mt-2 text-[14px] leading-[1.75] text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {post.cta && (
        <aside className="flex flex-col gap-3 rounded-2xl bg-hero px-5 py-5 text-hero-fg">
          <h2 className="text-[17px] font-extrabold">{post.cta.title}</h2>
          <p className="text-[13.5px] leading-relaxed text-hero-muted">{post.cta.body}</p>
          <Link
            href={post.cta.href}
            className="inline-flex h-11 w-fit items-center gap-1.5 rounded-xl bg-brand px-4 text-[13.5px] font-bold text-brand-fg hover:bg-brand-strong"
          >
            {post.cta.label}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </aside>
      )}
    </article>
  );
}
