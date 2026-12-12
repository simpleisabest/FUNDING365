import Link from "next/link";
import { MessageCircle, Mail, Phone } from "lucide-react";
import { legalFooter, siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-line bg-surface md:mt-16">
      <div className="container-page flex flex-col gap-7 py-8 md:py-10">
        <div className="flex flex-col gap-6 md:flex-row md:justify-between">
          <div className="max-w-md">
            <p className="text-[17px] font-extrabold tracking-[-0.03em] text-fg">
              지원금<span className="text-brand-strong">365</span>
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              흩어진 지원사업 공고를 한 곳에서 찾아보세요. 회원가입도, 결제도 없습니다. 신청과
              선정은 각 기관의 공고와 심사 기준을 따릅니다.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 text-[13px]">
            <span className="text-[11.5px] font-bold tracking-[0.06em] text-subtle">상담·문의</span>
            <a
              href={siteConfig.company.kakaoChannel}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-fg hover:text-brand-strong"
            >
              <MessageCircle aria-hidden className="size-4 text-brand" />
              비자이토 카카오톡 채널
            </a>
            <a
              href={siteConfig.company.phoneHref}
              className="inline-flex items-center gap-2 text-fg hover:text-brand-strong"
            >
              <Phone aria-hidden className="size-4 text-brand" />
              {siteConfig.company.phone}
            </a>
            <a
              href={`mailto:${siteConfig.company.email}`}
              className="inline-flex items-center gap-2 text-fg hover:text-brand-strong"
            >
              <Mail aria-hidden className="size-4 text-brand" />
              {siteConfig.company.email}
            </a>
          </div>
        </div>

        <nav
          aria-label="정책 문서"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted"
        >
          <Link href="/about" className="hover:text-fg">
            서비스 안내
          </Link>
          <Link href="/credit" className="hover:text-fg">
            신용·금융 자가진단
          </Link>
          <Link href="/senior-care" className="hover:text-fg">
            기초연금·간병비 계산
          </Link>
          <Link href="/terms" className="font-medium hover:text-fg">
            이용약관
          </Link>
          <Link href="/privacy" className="font-bold text-fg hover:text-brand-strong">
            개인정보처리방침
          </Link>
          <Link href="/about#sources" className="hover:text-fg">
            데이터 출처
          </Link>
        </nav>

        <div className="border-t border-line pt-5">
          <p className="text-[11.5px] leading-relaxed text-subtle">{legalFooter}</p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-subtle">
            지원금365는 지원사업 정보를 정리해 보여 주는 민간 서비스이며, 정부나 공공기관의 공식
            사이트가 아닙니다. 표시된 내용은 공식 원문과 다를 수 있으므로 신청 전 반드시 해당
            기관의 공고문을 확인하세요. 지원금 수령이나 선정을 보장하지 않습니다.
          </p>
          <p className="mt-3 text-[11.5px] text-subtle">
            © {new Date().getFullYear()} {siteConfig.company.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
