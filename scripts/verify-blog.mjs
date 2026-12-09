import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/**
 * 블로그 디렉토리 검증.
 *
 * - `/blog`와 5개 디렉토리, 대표 글 1편을 모바일 390×844에서 확인한다.
 * - 가로 스크롤, 필수 문구, canonical, JSON-LD(BreadcrumbList) 존재를 함께 본다.
 *
 * 실행: node scripts/verify-blog.mjs [baseURL]
 */

const base = (process.argv[2] ?? "http://127.0.0.1:3100").replace(/\/$/, "");
const outDir = path.join(process.cwd(), "docs", "screenshots", "blog");
await mkdir(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ??
  "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const pages = [
  { slug: "blog", path: "/blog", must: ["공고를 읽는 법부터", "정부지원금", "자격 매칭 레이더 열기"] },
  { slug: "subsidy", path: "/blog/subsidy", must: ["정부지원금", "다른 디렉토리"] },
  { slug: "tax", path: "/blog/tax", must: ["세금·절세", "부가세 신고 일정과 준비물"] },
  { slug: "finance", path: "/blog/finance", must: ["정책자금·대출", "소상공인 정책자금"] },
  { slug: "insurance", path: "/blog/insurance", must: ["4대보험·노무", "2026년 4대보험료"] },
  { slug: "pension", path: "/blog/pension", must: ["연금·노후", "국민연금 조기·연기"] },
  { slug: "post", path: "/blog/vat-filing-calendar", must: ["자주 묻는 질문", "함께 운영하는 서비스", "정책 기준은"] },
];

const results = [];

for (const target of pages) {
  const context = await browser.newContext({
    colorScheme: "light",
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  });
  const page = await context.newPage();
  const response = await page.goto(base + target.path, { waitUntil: "networkidle" });

  const report = await page.evaluate(() => {
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null;
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => node.textContent ?? "")
      .join(" ");
    return {
      title: document.title,
      canonical,
      hasBreadcrumb: ld.includes("BreadcrumbList"),
      hasCollection: ld.includes("CollectionPage") || ld.includes('"Blog"'),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      text: document.body.innerText.slice(0, 20000),
      footerVisible: document.body.innerText.includes("지원금365"),
    };
  });

  const missing = target.must.filter((text) => !report.text.includes(text));
  const screenshot = path.join(outDir, `${target.slug}-mobile.png`);
  await page.screenshot({ path: screenshot, fullPage: false });

  results.push({
    path: target.path,
    status: response?.status() ?? 0,
    title: report.title,
    canonical: report.canonical,
    breadcrumbJsonLd: report.hasBreadcrumb,
    collectionJsonLd: report.hasCollection,
    horizontalScroll: report.scrollWidth > report.innerWidth + 1,
    missing,
    screenshot: path.relative(process.cwd(), screenshot),
  });

  await context.close();
}

await browser.close();
await writeFile(
  path.join(outDir, "report.json"),
  JSON.stringify({ base, checkedAt: new Date().toISOString(), results }, null, 2),
);

const failed = results.filter(
  (row) => row.status !== 200 || row.missing.length > 0 || row.horizontalScroll || !row.breadcrumbJsonLd,
);
console.log(JSON.stringify({ base, failed: failed.length, results }, null, 2));
process.exit(failed.length === 0 ? 0 : 1);
