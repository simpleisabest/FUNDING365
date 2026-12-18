import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/** 여러 화면의 모바일 헤더 한 줄 여부만 확인한다. 실행: node scripts/probe-pages.mjs [baseURL] */
const base = process.argv[2] ?? "https://fund.bizaito.com";
const outDir = path.resolve("docs/screenshots/after-1218");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: "ko-KR",
  colorScheme: "light",
});
const page = await context.newPage();
const out = [];
for (const p of ["/", "/match", "/blog", "/news", "/saved", "/programs"]) {
  await page.goto(base + p, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const r = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b2: Math.round(b.bottom), h: Math.round(b.height) };
    };
    const header = document.querySelector("header");
    const row = header?.firstElementChild;
    const logo = row?.querySelector("a");
    const actions = row?.querySelector(".ml-auto");
    return {
      headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
      logo: r(logo),
      actions: r(actions),
      overlap: logo && actions ? Math.round(logo.getBoundingClientRect().right - actions.getBoundingClientRect().left) : null,
      rowOverflow: row ? row.scrollWidth - row.clientWidth : null,
      docScrollW: document.documentElement.scrollWidth,
    };
  });
  out.push({ path: p, ...m });
  await page.screenshot({ path: path.join(outDir, `page${p.replace(/\//g, "_") || "_home"}-header.png`), clip: { x: 0, y: 0, width: 390, height: 340 } });
}
await browser.close();
console.log(JSON.stringify(out, null, 1));
