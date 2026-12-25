import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

export const metadata: Metadata = {
  title: "블로그 이미지 출처와 라이선스",
  description:
    "지원금365 블로그에 사용한 사진의 출처·저작자·라이선스와 직접 만든 도표를 정리했습니다.",
  alternates: { canonical: "/blog/credits" },
  robots: { index: true, follow: true },
};

interface Credit {
  file: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
}

const CREDITS: Credit[] = [
  {
    file: "/blog/photos/desk-work.jpg",
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Woman_sits_at_desk_working_on_laptop_in_home_office.jpg",
  },
  {
    file: "/blog/photos/desk-coffee.jpg",
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Woman_enjoying_coffee_while_working_on_laptop_in_cozy_indoor_space_during_daytime.jpg",
  },
  {
    file: "/blog/photos/market.jpg",
    author: "Visviva (퍼블릭 도메인 기증)",
    license: "Public domain",
    licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    source: "https://commons.wikimedia.org/wiki/File:Changnyeong_market_outside.jpg",
  },
  {
    file: "/blog/photos/street.jpg",
    author: "lumoplank",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    source: "https://commons.wikimedia.org/wiki/File:Hongdae,_Seoul-_Part_II_-_Hongdae2237.jpg",
  },
  {
    file: "/blog/photos/gov.jpg",
    author: "Seoul Institute",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    source: "https://commons.wikimedia.org/wiki/File:Government_Complex_Seoul_Main_Building.jpg",
  },
  {
    file: "/blog/2026-12-26/founder-equity-20-cover.jpg",
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Business_professional_engages_in_note-taking_during_a_meeting_at_a_modern_office_desk.jpg",
  },
  {
    file: "/blog/photos/handshake.jpg",
    author: "EU2016 SK",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    source: "https://commons.wikimedia.org/wiki/File:HANDSHAKE_2016-07-18_(28351919246).jpg",
  },
];

const CHARTS = [
  "/blog/charts/apply-steps.svg",
  "/blog/charts/score-weights.svg",
  "/blog/charts/document-checklist.svg",
  "/blog/charts/deadline-timeline.svg",
  "/blog/charts/vat-calendar.svg",
  "/blog/charts/refund-claim-flow.svg",
  "/blog/charts/policy-fund-types.svg",
  "/blog/charts/loan-total-cost.svg",
  "/blog/charts/four-insurance-split.svg",
  "/blog/charts/employment-flow.svg",
  "/blog/charts/pension-timing.svg",
  "/blog/charts/benefits-by-age.svg",
];

export default function BlogCreditsPage() {
  return (
    <div className="pb-[84px] md:pb-4">
      <div className="container-page pt-3 md:pt-6">
        <article className="card-toss p-5 md:p-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-strong hover:underline"
          >
            <ArrowLeft aria-hidden className="size-3.5" />
            블로그로
          </Link>

          <h1 className="mt-3 text-[24px] leading-[1.35] font-extrabold tracking-[-0.03em] text-fg md:text-[28px]">
            블로그 이미지 출처와 라이선스
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            블로그의 실사 사진은 모두 무료로 상업적 이용이 가능한 위키미디어 공용(CC0·퍼블릭
            도메인·CC BY) 자료입니다. 아래에 파일·저작자·라이선스·원본 주소를 적었습니다. 도표는
            지원금365가 직접 만들었습니다.
          </p>

          <section aria-labelledby="photos-title" className="mt-6">
            <h2 id="photos-title" className="text-[17px] font-extrabold text-fg">
              실사 사진
            </h2>
            <ul className="mt-3 flex flex-col divide-y divide-line">
              {CREDITS.map((credit) => (
                <li key={credit.file} className="flex flex-col gap-1 py-3">
                  <code className="text-[12.5px] font-semibold text-fg">{credit.file}</code>
                  <span className="text-[13px] text-muted">
                    {credit.author} ·{" "}
                    <a
                      href={credit.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-fg"
                    >
                      {credit.license}
                    </a>
                  </span>
                  <a
                    href={credit.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 break-all text-[12.5px] text-brand-strong hover:underline"
                  >
                    원본 보기
                    <ExternalLink aria-hidden className="size-3" />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="charts-title" className="mt-6">
            <h2 id="charts-title" className="text-[17px] font-extrabold text-fg">
              직접 만든 도표
            </h2>
            <p className="mt-1.5 text-[13px] text-muted">
              아래 도표는 지원금365가 자체 제작했습니다. 무료로 열람할 수 있습니다.
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {CHARTS.map((chart) => (
                <li
                  key={chart}
                  className="rounded-full bg-surface-2 px-3 py-1 text-[12px] font-semibold text-muted"
                >
                  {chart.replace("/blog/charts/", "")}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="family-title" className="mt-6">
            <h2 id="family-title" className="text-[17px] font-extrabold text-fg">
              패밀리 로고·화면
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              CHALLENZIA·BIZAITO 로고는 각 사이트가 실제로 사용하는 공식 로고 파일을 바탕으로 배경을
              제거한 투명 PNG이고, 화면 이미지는 각 사이트를 직접 캡처한 것입니다. 상표와 화면에 대한
              권리는 각 서비스에 있습니다.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
