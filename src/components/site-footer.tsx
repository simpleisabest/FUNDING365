import Link from "next/link";
import { MessageCircle, Mail, Phone } from "lucide-react";
import { legalFooter, siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-bg md:mt-24">
      <div className="container-page flex flex-col gap-8 py-10 md:py-12">
        <div className="flex flex-col gap-6 md:flex-row md:justify-between">
          <div className="max-w-md">
            <p className="text-[17px] font-extrabold tracking-[-0.02em]">
              지원금365<span className="text-accent">.</span>
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              흩어진 지원사업 공고를 한 곳에서 찾아보세요. 회원가입도, 결제도 없습니다.
              신청과 선정은 각 기관의 공고와 심사 기준을 따릅니다.
            </p>
          </div>

          <div className="flex flex-col gap-3 text-[13.5px]">
            <span className="text-[12px] font-bold tracking-[0.04em] text-muted">상담·문의</span>
            <a
              href={siteConfig.company.kakaoChannel}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-fg hover:text-brand"
            >
              <MessageCircle aria-hidden className="size-4 text-accent-strong" />
              비자이토 카카오톡 채널
            </a>
            <a
              href={siteConfig.company.phoneHref}
              className="inline-flex items-center gap-2 text-fg hover:text-brand"
            >
              <Phone aria-hidden className="size-4 text-accent-strong" />
              {siteConfig.company.phone}
            </a>
            <a
              href={`mailto:${siteConfig.company.email}`}
              className="inline-flex items-center gap-2 text-fg hover:text-brand"
            >
              <Mail aria-hidden className="size-4 text-accent-strong" />
              {siteConfig.company.email}
            </a>
          </div>
        </div>

        <nav
          aria-label="정책 문서"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted"
        >
          <Link href="/about" className="hover:text-fg">
            서비스 안내
          </Link>
          <Link href="/terms" className="font-medium hover:text-fg">
            이용약관
          </Link>
          <Link href="/privacy" className="font-semibold text-fg hover:text-brand">
            개인정보처리방침
          </Link>
          <Link href="/about#sources" className="hover:text-fg">
            데이터 출처
          </Link>
        </nav>

        <div className="border-t border-line pt-6">
          <p className="text-[12px] leading-relaxed text-muted">{legalFooter}</p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            지원금365는 지원사업 정보를 정리해 보여 주는 서비스이며, 정부나 공공기관의 공식
            사이트가 아닙니다. 표시된 내용은 공식 원문과 다를 수 있으므로 신청 전 반드시 해당
            기관의 공고문을 확인하세요. 지원금 수령이나 선정을 보장하지 않습니다.
          </p>
          <p className="mt-3 text-[12px] text-muted">
            © {new Date().getFullYear()} {siteConfig.company.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
