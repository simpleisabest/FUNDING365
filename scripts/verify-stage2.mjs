import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/**
 * 2단계 화면 검증.
 * 모바일 390×844에서 라이트/다크 스크린샷을 남기고, 가로 스크롤·필수 요소(동의 체크,
 * 가족 카드, 해시태그 칩, 이미지)가 실제로 렌더되는지 확인한다.
 *
 * 실행: node scripts/verify-stage2.mjs [baseURL]
 */

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const outDir = path.join(process.cwd(), "docs", "screenshots", "stage2");
await mkdir(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ??
  "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const pages = [
  { slug: "home", path: "/" },
  { slug: "match", path: "/match" },
  { slug: "blog", path: "/blog" },
  { slug: "blog-post", path: "/blog/small-business-funding-checklist" },
];

const checks = {
  match: [
    "내 조건 고르기",
    "이 브라우저에만 저장됩니다",
    "자격 매칭 레이더",
    "몰라서 못 받는 지원금 0원",
  ],
  blog: ["공고를 읽는 법부터", "함께 쓰면 좋은 서비스", "이미지 출처"],
  "blog-post": ["자주 묻는 질문", "함께 쓰면 좋은 서비스", "#자격요건", "이미지 출처"],
  home: ["자격 확인", "지금 확인할 지원사업"],
};

const results = [];

for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({
    colorScheme: scheme,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  });

  if (scheme === "dark") {
    await context.addInitScript(() => {
      localStorage.setItem("f365-theme", "dark");
    });
  }

  for (const target of pages) {
    const page = await context.newPage();

    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    const response = await page.goto(base + target.path, { waitUntil: "networkidle" });
    // lazy 이미지가 실제로 로드되는지 보려면 eager로 바꾼 뒤 각 이미지를 화면에 올린다.
    await page.evaluate(() => {
      document.querySelectorAll('img[loading="lazy"]').forEach((img) => {
        img.loading = "eager";
      });
    });
    await page.evaluate(async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      for (const img of Array.from(document.images)) {
        img.scrollIntoView({ block: "center" });
        await sleep(150);
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1200);
    await page.evaluate(async () => {
      await Promise.race([
        Promise.all(
          Array.from(document.images)
            .filter((img) => !img.complete)
            .map(
              (img) =>
                new Promise((resolve) => {
                  img.addEventListener("load", resolve, { once: true });
                  img.addEventListener("error", resolve, { once: true });
                }),
            ),
        ),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
    });

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const images = Array.from(document.images).map((img) => ({
        src: img.currentSrc || img.src,
        ok: img.complete && img.naturalWidth > 0,
        width: img.naturalWidth,
      }));
      const text = document.body.innerText;
      return {
        horizontalScroll: doc.scrollWidth - doc.clientWidth,
        height: doc.scrollHeight,
        theme: doc.dataset.theme,
        images,
        text,
        hasJsonLd: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).length,
      };
    });

    const missing = (checks[target.slug] ?? []).filter((needle) => !metrics.text.includes(needle));
    const brokenImages = metrics.images.filter((image) => !image.ok);

    const file = path.join(outDir, `${target.slug}-${scheme}.png`);
    await page.screenshot({ path: file, fullPage: true });

    // 자격 매칭: 동의 전에는 저장하지 않고, 동의 후에 결과가 나오는지 확인한다.
    let consent = null;
    if (target.slug === "match") {
      const before = await page.evaluate(() => localStorage.getItem("f365-match-v1"));
      await page.getByRole("checkbox").first().check();
      await page.waitForTimeout(900);
      const after = await page.evaluate(() => ({
        stored: localStorage.getItem("f365-match-v1"),
        text: document.body.innerText,
        results: document.querySelectorAll('section[aria-labelledby="result-title"] li').length,
      }));
      consent = {
        before: before === null ? "없음" : before,
        stored: after.stored === null ? "없음" : "있음",
        results: after.results,
        hasScore: /자격 매칭 점수/.test(after.text),
        summary: (after.text.match(/지원 가능성 높은 공고 \d+건/) ?? [""])[0],
      };
      await page.screenshot({ path: path.join(outDir, `match-consented-${scheme}.png`), fullPage: true });
    }

    results.push({
      slug: target.slug,
      scheme,
      status: response?.status() ?? 0,
      horizontalScroll: metrics.horizontalScroll,
      height: metrics.height,
      theme: metrics.theme,
      jsonLd: metrics.hasJsonLd,
      missing,
      brokenImages: brokenImages.map((image) => image.src),
      errors: errors.slice(0, 4),
      screenshot: file,
      consent,
    });

    console.log(
      `  ${target.slug}/${scheme} status=${response?.status()} height=${metrics.height} ` +
        `missing=${missing.length} broken=${brokenImages.length} errors=${errors.length}`,
    );

    await page.close();
  }

  await context.close();
}

await browser.close();

let failed = false;
for (const result of results) {
  const problems = [];
  if (result.status !== 200) problems.push(`HTTP ${result.status}`);
  if (result.horizontalScroll > 1) problems.push(`가로 스크롤 ${result.horizontalScroll}px`);
  if (result.missing.length > 0) problems.push(`문구 없음: ${result.missing.join(", ")}`);
  if (result.brokenImages.length > 0) problems.push(`이미지 깨짐: ${result.brokenImages.join(", ")}`);
  if (result.errors.length > 0) problems.push(`콘솔 오류: ${result.errors.join(" | ")}`);
  if (problems.length > 0) failed = true;
  console.log(
    `${problems.length === 0 ? "OK  " : "FAIL"} ${result.slug}/${result.scheme} ` +
      `status=${result.status} theme=${result.theme} jsonLd=${result.jsonLd} ` +
      `height=${result.height} ${problems.join(" / ")}`,
  );
  if (result.consent) {
    const consent = result.consent;
    const ok = consent.before === "없음" && consent.stored === "있음" && consent.results > 0 && consent.hasScore;
    if (!ok) failed = true;
    console.log(
      `     동의 전 저장=${consent.before} · 동의 후 저장=${consent.stored} · ` +
        `결과 ${consent.results}건 · 점수 표시=${consent.hasScore} · ${consent.summary}`,
    );
  }
}

if (failed) process.exitCode = 1;
