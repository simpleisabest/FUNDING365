import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/**
 * 라이브 화면 스크린샷 — 헤더·히어로 확인용.
 * 실행: node scripts/shot-live.mjs [baseURL] [outDir]
 * 390×844(모바일)와 1440×900(데스크톱) 라이트 화면을 남긴다.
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

const report = {};

for (const device of [
  { name: "mobile", width: 390, height: 844, scale: 2 },
  { name: "desktop", width: 1440, height: 900, scale: 1 },
]) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.scale,
    locale: "ko-KR",
    colorScheme: "light",
  });
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(2500);

  const info = await page.evaluate(() => {
    const header = document.querySelector("header");
    const hero = document.querySelector("section[aria-labelledby='hero-title']");
    const headerInner = header?.firstElementChild;
    const heroImgs = hero ? Array.from(hero.querySelectorAll("img")).map((img) => ({
      src: img.getAttribute("src"),
      w: Math.round(img.getBoundingClientRect().width),
      h: Math.round(img.getBoundingClientRect().height),
      top: Math.round(img.getBoundingClientRect().top),
      right: Math.round(img.getBoundingClientRect().right),
    })) : [];
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : null,
      headerRect: headerInner ? (() => {
        const r = headerInner.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      })() : null,
      headerItems: headerInner
        ? Array.from(headerInner.children).map((el) => {
            const r = el.getBoundingClientRect();
            return {
              tag: el.tagName,
              text: (el.textContent ?? "").trim().slice(0, 24),
              left: Math.round(r.left),
              right: Math.round(r.right),
              top: Math.round(r.top),
              bottom: Math.round(r.bottom),
              h: Math.round(r.height),
            };
          })
        : [],
      heroImgs,
    };
  });

  const shot = path.join(outDir, `home-${device.name}.png`);
  await page.screenshot({ path: shot, fullPage: false });
  await page.screenshot({ path: path.join(outDir, `home-${device.name}-full.png`), fullPage: true });
  report[device.name] = { ...info, shot };
  await context.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));
