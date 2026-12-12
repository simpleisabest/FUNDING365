import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

/**
 * 라이브 모바일 실화면 QA (390×844, iPhone 12/13/14 크기).
 * - 두 페이지가 열리는지, 가로 스크롤이 생기는지
 * - 계산기가 실제로 숫자를 바꾸는지
 * - 공유 버튼이 루트 URL QR을 띄우는지
 * - 개발자 용어(스토어 ID·UUID·포트원·PWA 등)가 노출되지 않는지
 */
const BASE = "https://fund.bizaito.com";
const OUT = "/workspace/FUNDING365/.qa-1212";
await mkdir(OUT, { recursive: true });

const BANNED = ["포트원", "Store ID", "UUID", "PWA", "퍼널", "API", "localhost", "undefined", "NaN", "Error"];

const browser = await chromium.launch();
const results = [];
const fail = (msg) => {
  results.push(`FAIL ${msg}`);
  console.log(`FAIL ${msg}`);
};
const pass = (msg) => {
  results.push(`PASS ${msg}`);
  console.log(`PASS ${msg}`);
};

async function newPage() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => fail(`페이지 오류: ${error.message}`));
  return { context, page };
}

/* ─────────────── /credit ─────────────── */
{
  const { context, page } = await newPage();
  const response = await page.goto(`${BASE}/credit`, { waitUntil: "networkidle" });
  if (response?.status() !== 200) fail(`/credit HTTP ${response?.status()}`);

  const h1 = (await page.locator("h1").first().innerText()).replace(/\s+/g, " ");
  h1.includes("신용점수") ? pass(`h1: ${h1}`) : fail(`h1 이상: ${h1}`);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  overflow <= 1 ? pass("가로 스크롤 없음") : fail(`가로 넘침 ${overflow}px`);

  // 체크리스트 상호작용
  const boxes = page.locator('main input[type="checkbox"]');
  const boxCount = await boxes.count();
  boxCount >= 8 ? pass(`체크 항목 ${boxCount}개`) : fail(`체크 항목 부족 ${boxCount}`);
  await boxes.nth(4).check();
  await boxes.nth(5).check();
  const listResult = await page.locator('main [role="status"]').first().innerText();
  listResult.includes("손볼 항목") ? pass(`체크 결과: ${listResult.split("\n")[0]}`) : fail(`체크 결과 이상: ${listResult.slice(0, 40)}`);

  // 카드 비율 계산기
  await page.getByLabel("한 달 신용카드 사용액").fill("1800000");
  const cardResult = await page.locator('main [role="status"]').nth(1).innerText();
  cardResult.includes("%") ? pass(`카드 진단 반응: ${cardResult.split("\n")[0]}`) : fail("카드 진단 반응 없음");
  cardResult.includes("개선 필요") ? pass("한도 90% → 개선 필요 판정") : fail(`판정 이상: ${cardResult.slice(0, 60)}`);

  // 부채 시뮬레이터 (추가 상환 문구)
  const debt = await page.locator('text=매달 100,000원을 더 갚으면').count();
  debt > 0 ? pass("추가 상환 효과 문구") : fail("추가 상환 효과 문구 없음");

  // 새출발기금 판정
  const newstart = await page.locator("text=매입형").count();
  newstart > 0 ? pass("새출발기금 판정 노출") : fail("새출발기금 판정 없음");

  // 공유 버튼 → 루트 QR
  await page.locator('header button[aria-label="공유 · QR 코드"]').click();
  await page.waitForTimeout(600);
  const dialog = page.locator('[role="dialog"][aria-label="공유와 QR 코드"]');
  (await dialog.count()) > 0 ? pass("공유 창 열림") : fail("공유 창 안 열림");
  const shareUrl = await dialog.locator("p.break-all").innerText();
  shareUrl.trim() === "https://fund.bizaito.com/" ? pass(`공유 주소: ${shareUrl.trim()}`) : fail(`공유 주소 이상: ${shareUrl.trim()}`);
  const qrPath = await dialog.locator("svg path").first().getAttribute("d");
  (qrPath?.length ?? 0) > 2000 ? pass(`QR 경로 ${qrPath?.length}자 (모듈 다수)`) : fail(`QR 렌더 이상 ${qrPath?.length}`);
  await page.screenshot({ path: `${OUT}/credit-share.png` });
  await dialog.locator('button[aria-label="닫기"]').click();

  const body = await page.locator("body").innerText();
  const banned = BANNED.filter((word) => body.includes(word));
  banned.length === 0 ? pass("개발자 용어 0건") : fail(`개발자 용어 노출: ${banned.join(", ")}`);

  await page.screenshot({ path: `${OUT}/credit-full.png`, fullPage: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/credit-top.png` });
  await context.close();
}

/* ─────────────── /senior-care ─────────────── */
{
  const { context, page } = await newPage();
  const response = await page.goto(`${BASE}/senior-care`, { waitUntil: "networkidle" });
  if (response?.status() !== 200) fail(`/senior-care HTTP ${response?.status()}`);

  const h1 = (await page.locator("h1").first().innerText()).replace(/\s+/g, " ");
  h1.includes("부모님") ? pass(`h1: ${h1}`) : fail(`h1 이상: ${h1}`);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  overflow <= 1 ? pass("가로 스크롤 없음") : fail(`가로 넘침 ${overflow}px`);

  // 기초연금 계산기: 기본값(대도시·단독·일반재산 3억·금융 5천만·기타소득 40만) → 소득인정액 88만 3,333원
  const pension = await page.locator('main [role="status"]').first().innerText();
  pension.includes("1,050,000") ? pass("소득인정액 1,050,000원 계산(기본값)") : fail(`소득인정액 이상: ${pension.slice(0, 90)}`);
  pension.includes("349,700") ? pass("예상 기초연금 349,700원") : fail(`금액 이상: ${pension.slice(0, 80)}`);

  // 부부가구로 바꾸면 279,760원
  await page.locator('button:has-text("부부가구")').first().click();
  await page.waitForTimeout(300);
  const couple = await page.locator('main [role="status"]').first().innerText();
  couple.includes("279,760") ? pass("부부감액 279,760원") : fail(`부부 계산 이상: ${couple.slice(0, 80)}`);
  await page.locator('button:has-text("단독가구")').first().click();

  // 장기요양 체크
  const boxes = page.locator('main input[type="checkbox"]');
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await boxes.nth(2).check();
  await boxes.nth(3).check();
  await boxes.nth(4).check();
  await boxes.nth(5).check();
  const care = await page.locator('main [role="status"]').nth(1).innerText();
  care.includes("신청") ? pass(`등급 체크 결과: ${care.split("\n")[0]}`) : fail(`등급 체크 이상: ${care.slice(0, 60)}`);

  // 간병비 계산기: 요양원 3등급 30일 → 489,240원
  const cost = await page.locator('main [role="status"]').nth(2).innerText();
  cost.includes("489,240") ? pass("요양원 본인부담 489,240원") : fail(`간병비 계산 이상: ${cost.slice(0, 90)}`);

  await page.locator('button:has-text("병원 간병")').first().click();
  await page.waitForTimeout(300);
  const hospital = await page.locator('main [role="status"]').nth(2).innerText();
  hospital.includes("3,600,000") ? pass("개인간병 30일 360만~450만 원") : fail(`병원 간병 이상: ${hospital.slice(0, 90)}`);

  const body = await page.locator("body").innerText();
  const banned = BANNED.filter((word) => body.includes(word));
  banned.length === 0 ? pass("개발자 용어 0건") : fail(`개발자 용어 노출: ${banned.join(", ")}`);

  await page.screenshot({ path: `${OUT}/senior-full.png`, fullPage: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/senior-top.png` });
  await context.close();
}

/* ─────────────── 홈/기타 ─────────────── */
{
  const { context, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  overflow <= 1 ? pass("홈 가로 스크롤 없음") : fail(`홈 가로 넘침 ${overflow}px`);
  const diag = await page.locator("text=신용점수·금융회복 자가진단").count();
  diag > 0 ? pass("홈 자가진단 카드 노출") : fail("홈 자가진단 카드 없음");
  const share = await page.locator('header button[aria-label="공유 · QR 코드"]').count();
  share > 0 ? pass("홈 헤더 공유 버튼") : fail("홈 공유 버튼 없음");
  await page.screenshot({ path: `${OUT}/home-top.png` });
  await context.close();
}

await browser.close();
const failures = results.filter((line) => line.startsWith("FAIL"));
console.log(`\n결과: ${results.length - failures.length}/${results.length} 통과`);
if (failures.length) {
  console.log(failures.join("\n"));
  process.exit(1);
}
