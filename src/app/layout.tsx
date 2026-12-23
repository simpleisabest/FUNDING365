import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav } from "@/components/bottom-nav";
import { PixelTracker } from "@/components/pixel/pixel-tracker";
import { TopBanner } from "@/components/top-banner";
import { siteConfig } from "@/lib/site";

/**
 * 2026-12-20 대표님 긴급 지시 — 2027-01-01 00:00 공개 전까지 돌피니 위젯 스크립트 비노출.
 * 2027-01-01 00:00 정시에 이 값만 true로 바꾸면 위젯이 그대로 다시 켜진다.
 */
const SHOW_DOLPHINY_SCRIPT = false;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [
    "지원금",
    "지원사업",
    "정부지원금",
    "소상공인 지원금",
    "예비창업자 지원",
    "창업 지원사업",
    "기업마당",
    "K-Startup",
    "보조금24",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [{ rel: "mask-icon", url: "/icon-512.png" }],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: siteConfig.name,
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: ["/icon-512.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  // OS 다크 모드와 무관하게 사이트는 라이트가 기본이다. 토글로만 다크가 된다.
  themeColor: "#f2f4f6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * 첫 페인트 전에 테마를 확정해 다크 모드 깜빡임(FOUC)을 막는다.
 *
 * OS의 prefers-color-scheme 은 보지 않는다. 예전에는 OS 다크 모드면
 * 자동으로 .dark 를 붙였는데, 라이트 카드(#FFFFFF)와 흰 글씨가 겹쳐
 * 글자가 보이지 않는 사고가 있었다. 이제 다크는 사용자가 토글을 눌러
 * 저장한 경우(localStorage 'f365-theme' === 'dark')에만 켠다.
 */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      name: siteConfig.name,
      alternateName: siteConfig.nameEn,
      url: siteConfig.url,
      description: siteConfig.description,
      inLanguage: "ko-KR",
      publisher: { "@id": `${siteConfig.url}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${siteConfig.url}/?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${siteConfig.url}/#organization`,
      name: siteConfig.company.name,
      url: siteConfig.url,
      email: siteConfig.company.email,
    },
    {
      "@type": "Service",
      "@id": `${siteConfig.url}/#service`,
      name: "지원금365 — 정부 지원금·지원사업 통합 검색",
      serviceType: "정부·지자체·공공기관 지원사업 공고 통합 검색과 간편 알림",
      description: siteConfig.description,
      url: siteConfig.url,
      provider: { "@id": `${siteConfig.url}/#organization` },
      areaServed: { "@type": "Country", name: "대한민국" },
    },
  ],
};

const themeScript = `
(function(){
  try {
    var stored = localStorage.getItem('f365-theme');
    var dark = stored === 'dark';
    var root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = dark ? 'dark' : 'light';
  } catch (error) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 비자이토 통계 허브 — 방문·이탈 집계(stats.bizaito.com). 쿠키·개인정보 없음. */}
        <script async src="https://stats.bizaito.com/t.js" data-site="fund" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-dvh bg-bg text-fg antialiased">
        <TopBanner />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg"
        >
          본문으로 건너뛰기
        </a>
        <SiteHeader />
        <main id="main" className="min-h-[60vh]">
          {children}
        </main>
        <SiteFooter />
        <BottomNav />
        <PixelTracker />
      {SHOW_DOLPHINY_SCRIPT && (<script src="https://autoaction.site/dolphiny.js" data-site="fund.bizaito.com" data-theme="auto" defer />)}</body>
    </html>
  );
}
