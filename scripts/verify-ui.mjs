import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

/**
 * 화면 검증 스크립트.
 *
 * - 라이트/다크(OS 다크 모드 에뮬레이션) 모두에서 제목·본문 대비를 계산한다.
 * - 모바일 390×844, 데스크톱 1440×900 스크린샷을 남긴다.
 * - 가로 스크롤이 생기는지 확인한다.
 * - favicon·앱 아이콘·manifest가 HTTP 200으로 로드되는지 확인한다.
 *
 * 실행: node scripts/verify-ui.mjs [baseURL]
 */

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const outDir = path.join(process.cwd(), "docs", "screenshots");
await mkdir(outDir, { recursive: true });

const executablePath =
  process.env.CHROME_PATH ??
  "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const results = [];
const assets = ["/favicon.ico", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/brand-logo.png", "/manifest.webmanifest"];

for (const scheme of ["light", "dark"]) {
  for (const device of [
    { name: "mobile", width: 390, height: 844, scale: 2 },
    { name: "desktop", width: 1440, height: 900, scale: 1 },
  ]) {
    const context = await browser.newContext({
      colorScheme: scheme,
      viewport: { width: device.width, height: device.height },
      deviceScaleFactor: device.scale,
      locale: "ko-KR",
    });
    const page = await context.newPage();
    await page.goto(base + "/", { waitUntil: "networkidle" });

    const report = await page.evaluate(() => {
      function rgb(value) {
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const [r, g, b] = match[1].split(",").map((part) => Number.parseFloat(part.trim()));
        return [r, g, b];
      }
      function luminance([r, g, b]) {
        const channel = (value) => {
          const v = value / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      }
      function backgroundOf(element) {
        let node = element;
        while (node) {
          const color = rgb(getComputedStyle(node).backgroundColor);
          if (color && getComputedStyle(node).backgroundColor !== "rgba(0, 0, 0, 0)") return color;
          node = node.parentElement;
        }
        return [255, 255, 255];
      }
      function ratio(foreground, background) {
        const [hi, lo] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
        return (hi + 0.05) / (lo + 0.05);
      }

      const samples = [...document.querySelectorAll("h1, h2, h3, p, span, a, li")].filter(
        (element) => (element.textContent ?? "").trim().length > 1 && element.offsetParent !== null,
      );
      let minimum = { ratio: Infinity, text: "", color: "", background: "" };
      for (const element of samples) {
        const style = getComputedStyle(element);
        const color = rgb(style.color);
        if (!color) continue;
        const background = backgroundOf(element);
        const value = ratio(color, background);
        if (value < minimum.ratio) {
          minimum = {
            ratio: Number(value.toFixed(2)),
            text: (element.textContent ?? "").trim().slice(0, 40),
            color: style.color,
            background: `rgb(${background.join(", ")})`,
          };
        }
      }

      return {
        theme: document.documentElement.dataset.theme,
        darkClass: document.documentElement.classList.contains("dark"),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        heading: getComputedStyle(document.querySelector("h1")).color,
        minimum,
        cards: [...document.querySelectorAll(".card-toss")].slice(0, 3).map((card) => {
          const style = getComputedStyle(card);
          return { background: style.backgroundColor, color: style.color };
        }),
      };
    });

    const file = path.join(outDir, `home-${device.name}-${scheme}.png`);
    await page.screenshot({ path: file, fullPage: false });
    const full = path.join(outDir, `home-${device.name}-${scheme}-full.png`);
    await page.screenshot({ path: full, fullPage: true });

    results.push({ scheme, device: device.name, file, full, ...report });
    await context.close();
  }
}

// 다크 토글을 직접 켠 상태도 검증한다(OS 설정과 무관).
for (const device of [
  { name: "mobile", width: 390, height: 844, scale: 2 },
  { name: "desktop", width: 1440, height: 900, scale: 1 },
]) {
  const context = await browser.newContext({
    colorScheme: "light",
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.scale,
    locale: "ko-KR",
  });
  const page = await context.newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "다크 모드와 라이트 모드 전환" }).click();
  await page.waitForTimeout(300);

  const report = await page.evaluate(() => {
    function rgb(value) {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const [r, g, b] = match[1].split(",").map((part) => Number.parseFloat(part.trim()));
      return [r, g, b];
    }
    function luminance([r, g, b]) {
      const channel = (value) => {
        const v = value / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    }
    function backgroundOf(element) {
      let node = element;
      while (node) {
        const style = getComputedStyle(node);
        const color = rgb(style.backgroundColor);
        if (color && style.backgroundColor !== "rgba(0, 0, 0, 0)") return color;
        node = node.parentElement;
      }
      return [255, 255, 255];
    }
    function ratio(foreground, background) {
      const [hi, lo] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    }
    const samples = [...document.querySelectorAll("h1, h2, h3, p, span, a, li")].filter(
      (element) => (element.textContent ?? "").trim().length > 1 && element.offsetParent !== null,
    );
    let minimum = { ratio: Infinity, text: "", color: "", background: "" };
    for (const element of samples) {
      const style = getComputedStyle(element);
      const color = rgb(style.color);
      if (!color) continue;
      const background = backgroundOf(element);
      const value = ratio(color, background);
      if (value < minimum.ratio) {
        minimum = {
          ratio: Number(value.toFixed(2)),
          text: (element.textContent ?? "").trim().slice(0, 40),
          color: style.color,
          background: `rgb(${background.join(", ")})`,
        };
      }
    }
    return {
      theme: document.documentElement.dataset.theme,
      darkClass: document.documentElement.classList.contains("dark"),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      heading: getComputedStyle(document.querySelector("h1")).color,
      body: getComputedStyle(document.body).backgroundColor,
      minimum,
    };
  });

  const file = path.join(outDir, `home-${device.name}-dark-toggle.png`);
  await page.screenshot({ path: file, fullPage: false });
  results.push({ scheme: "dark-toggle", device: device.name, file, ...report });
  await context.close();
}

// 자산 응답 코드
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "domcontentloaded" });
const assetResults = [];
for (const asset of assets) {
  const response = await page.request.get(base + asset);
  assetResults.push({ asset, status: response.status(), type: response.headers()["content-type"] });
}
const iconLinks = await page.evaluate(() =>
  [...document.querySelectorAll('link[rel*="icon"], link[rel="manifest"], link[rel="apple-touch-icon"]')].map(
    (link) => ({ rel: link.getAttribute("rel"), href: link.getAttribute("href") }),
  ),
);
await context.close();

await browser.close();

await writeFile(
  path.join(outDir, "report.json"),
  JSON.stringify({ base, results, assetResults, iconLinks }, null, 2),
);

console.log(JSON.stringify({ results, assetResults, iconLinks }, null, 2));
