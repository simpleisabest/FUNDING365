import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE = "https://fund.bizaito.com";
const OUT = "/workspace/FUNDING365/.qa-1212";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();

async function shot(url, selector, name) {
  await page.goto(url, { waitUntil: "networkidle" });
  const element = page.locator(selector).first();
  await element.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await element.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`✓ ${name}`);
}

await shot(`${BASE}/credit`, "#card", "credit-card-section");
await shot(`${BASE}/credit`, "#debt", "credit-debt-section");
await shot(`${BASE}/credit`, "#newstart", "credit-newstart-section");
await shot(`${BASE}/senior-care`, "#pension", "senior-pension-section");
await shot(`${BASE}/senior-care`, "#cost", "senior-cost-section");

await browser.close();
