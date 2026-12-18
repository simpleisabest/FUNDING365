import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/**
 * 헤더 정렬 점검 — 한 번 로드한 뒤 폭만 바꿔가며 헤더 한 줄 유지·넘침·줄바꿈을 잰다.
 * 실행: node scripts/probe-header.mjs [baseURL] [outDir]
 */
const base = process.argv[2] ?? "https://fund.bizaito.com";
const outDir = path.resolve(process.argv[3] ?? "docs/screenshots/live-1218");
await mkdir(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ??
  "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: "ko-KR",
  colorScheme: "light",
});
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(2000);

function measure() {
  return page.evaluate(() => {
    const r = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return {
        left: Math.round(b.left),
        right: Math.round(b.right),
        top: Math.round(b.top),
        bottom: Math.round(b.bottom),
        w: Math.round(b.width),
        h: Math.round(b.height),
      };
    };
    const header = document.querySelector("header");
    const row = header?.firstElementChild;
    const logo = row?.querySelector("a");
    const actions = row?.querySelector(".ml-auto");
    const hero = document.querySelector("section[aria-labelledby='hero-title']");
    const h1 = hero?.querySelector("h1");
    return {
      docScrollW: document.documentElement.scrollWidth,
      docClientW: document.documentElement.clientWidth,
      header: r(header),
      row: r(row),
      logo: r(logo),
      logoText: r(logo?.querySelector("span")),
      actions: r(actions),
      buttons: actions
        ? Array.from(actions.querySelectorAll("button")).map((b) => ({
            t: (b.textContent ?? "").trim().slice(0, 8),
            ...r(b),
          }))
        : [],
      hero: r(hero),
      heroH1: r(h1),
      heroImgs: hero ? Array.from(hero.querySelectorAll("img")).map((i) => i.getAttribute("src")) : [],
      rowOverflow: row ? row.scrollWidth - row.clientWidth : null,
    };
  });
}

const out = [];
for (const width of [320, 360, 375, 390, 414, 430]) {
  await page.setViewportSize({ width, height: 844 });
  await page.waitForTimeout(300);
  out.push({ width, ...(await measure()) });
  await page.screenshot({
    path: path.join(outDir, `header-${width}.png`),
    clip: { x: 0, y: 0, width, height: 300 },
  });
}

await browser.close();
console.log(JSON.stringify(out, null, 1));
