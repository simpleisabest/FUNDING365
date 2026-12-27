import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Info,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import { getProgramCollection } from "@/lib/programs/store";
import { programMetaDescription } from "@/lib/programs/meta";
import { relatedPrograms } from "@/lib/filters";
import { formatDate, formatRange, getDeadlineInfo } from "@/lib/dates";
import { SOURCES } from "@/lib/types";
import { DeadlineBadge } from "@/components/deadline-badge";
import { SourceBadge } from "@/components/source-badge";
import { ProgramCard } from "@/components/program-card";
import { SaveButton } from "@/components/save-button";
import { ConsultCta } from "@/components/consult-cta";
import { SponsorBanner } from "@/components/sponsor/sponsor-banner";
import { AlertDialog } from "@/components/alert-dialog";
import { SectionHeading } from "@/components/section-heading";

interface ProgramPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: ProgramPageProps): Promise<Metadata> {
  const { id } = await params;
  const { programs } = await getProgramCollection();
  const program = programs.find((item) => item.id === id);
  if (!program) {
    return { title: "공고를 찾을 수 없습니다" };
  }

  const description = programMetaDescription(program);

  return {
    title: program.title,
    description,
    alternates: { canonical: `/programs/${program.id}` },
    robots:
      program.dataOrigin === "sample"
        ? { index: false, follow: true }
        : { index: true, follow: true },
    openGraph: {
      title: program.title,
      description,
      type: "article",
      url: `/programs/${program.id}`,
      images: [{ url: "/icon-512.png", width: 512, height: 512, alt: program.title }],
    },
  };
}

export default async function ProgramPage({ params, searchParams }: ProgramPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const collection = await getProgramCollection();
  const program = collection.programs.find((item) => item.id === id);

  if (!program) notFound();

  const now = new Date();
  const deadline = getDeadlineInfo(program, now);
  const related = relatedPrograms(program, collection.programs, 3);
  const fromParam = typeof query.from === "string" ? query.from : undefined;
  const backHref = fromParam && fromParam.startsWith("/") ? fromParam : "/";

  return (
    <div className="pb-[84px] md:pb-10">
      <div className="container-page pt-4 md:pt-7">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-[13px] font-semibold text-muted shadow-card transition-colors hover:text-fg"
        >
          <ArrowLeft aria-hidden className="size-4" />
          목록으로
        </Link>

        <SponsorBanner className="mt-3" slotId="program-top" />

        <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <article className="card-toss p-5 md:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 items-center rounded-full bg-surface-2 px-2.5 text-[11.5px] font-semibold text-muted">
                {program.category}
              </span>
              <DeadlineBadge program={program} now={now} />
              <SourceBadge program={program} />
            </div>

            <div className="mt-3 flex items-start justify-between gap-3">
              <h1 className="text-[23px] leading-[1.35] font-extrabold tracking-[-0.03em] text-fg md:text-[29px] md:leading-[1.3]">
                {program.title}
              </h1>
              <SaveButton programId={program.id} className="-mt-1 -mr-2" />
            </div>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{program.summary}</p>

            {program.highlights && program.highlights.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 rounded-2xl bg-brand-soft/60 p-4 text-[13.5px] leading-relaxed text-fg dark:bg-brand-soft/40">
                {program.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            {program.dataOrigin === "sample" && (
              <div className="mt-5 flex gap-2.5 rounded-2xl bg-warning/14 px-4 py-3">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
                <p className="text-[13px] leading-relaxed text-muted">
                  <strong className="font-bold text-warning">화면 확인용 샘플 공고입니다.</strong>{" "}
                  실제 공고나 마감일이 아니며, 신청·판단에 사용할 수 없습니다. 공공데이터 API가
                  연결되면 실제 공고로 대체됩니다.
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {program.applicationUrl ? (
                <>
                  <a
                    href={program.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex h-13 min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
                  >
                    신청 사이트 바로가기
                    <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                  <a
                    href={program.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex h-13 min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-surface-2 px-5 text-[15px] font-bold text-fg transition-colors hover:bg-surface-3"
                  >
                    공고 원문 보기
                    <ArrowUpRight aria-hidden className="size-4" />
                  </a>
                </>
              ) : (
                <a
                  href={program.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex h-13 min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong"
                >
                  공식 공고 원문 보기
                  <ArrowUpRight aria-hidden className="size-4" />
                </a>
              )}
              <AlertDialog source={`detail-${program.id}`} label="이런 공고 알림 받기" />
            </div>

            <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl bg-line sm:grid-cols-2">
              <FactRow
                icon={<CalendarClock />}
                label="접수 기간"
                value={formatRange(program.applyStart, program.applyEnd)}
              />
              <FactRow
                icon={<CalendarClock />}
                label="마감"
                value={
                  program.applyEnd
                    ? `${formatDate(program.applyEnd)} (${deadline.label})`
                    : "상시 접수"
                }
              />
              {program.applyNote ? (
                <FactRow icon={<CalendarClock />} label="마감 안내" value={program.applyNote} />
              ) : null}
              {program.usagePeriod ? (
                <FactRow icon={<CalendarClock />} label="사용 기한" value={program.usagePeriod} />
              ) : null}
              <FactRow icon={<Building2 />} label="주관 기관" value={program.organization} />
              <FactRow icon={<Users />} label="지원 대상" value={program.targets.join(" · ")} />
              <FactRow icon={<MapPin />} label="지역" value={program.regions.join(" · ")} />
              <FactRow
                icon={<Wallet />}
                label="지원 규모"
                value={program.supportAmount ?? "공고 원문 확인"}
              />
              {program.contact ? (
                <FactRow icon={<Building2 />} label="문의처" value={program.contact} />
              ) : null}
            </dl>

            <p className="mt-3 text-[12px] leading-relaxed text-subtle">
              신청·접수는 {SOURCES[program.source].label} 등 공식 원문에서만 가능합니다.
              지원금365는 신청을 대행하지 않으며, 선정이나 지급을 보장하지 않습니다.
            </p>

            <section aria-labelledby="check-before" className="mt-6 rounded-2xl bg-surface-2 p-4">
              <h2 id="check-before" className="text-[14.5px] font-bold text-fg">
                신청 전 확인할 것
              </h2>
              <ul className="mt-2.5 flex flex-col gap-2 text-[13px] text-muted">
                {[
                  "공고 원문의 신청 자격(업종·매출·연령·지역)을 먼저 확인하세요.",
                  "마감일 이후에는 접수할 수 없고, 예산 소진 시 조기 마감될 수 있습니다.",
                  "제출 서류와 평가 기준은 기관마다 다르니 원문 첨부파일을 확인하세요.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-positive" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </article>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-20">
            <ConsultCta />
            <div className="rounded-2xl bg-surface px-4 py-3.5 text-[12px] leading-relaxed text-muted shadow-card">
              <p className="font-bold text-fg">출처</p>
              <p className="mt-1">
                {SOURCES[program.source].label}
                {" · "}
                {program.dataOrigin === "live" ? "공공데이터 수집" : "샘플 데이터"}
              </p>
              <p className="mt-1">수집 시각 {formatDate(program.collectedAt)}</p>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-8">
            <SectionHeading id="related" title="함께 보면 좋은 공고" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProgramCard key={item.id} program={item} now={now} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function FactRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactElement;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 bg-surface px-4 py-3.5">
      <span className="mt-0.5 text-brand [&>svg]:size-4" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11.5px] font-semibold text-subtle">{label}</dt>
        <dd className="mt-0.5 text-[13.5px] font-semibold text-fg">{value}</dd>
      </div>
    </div>
  );
}
