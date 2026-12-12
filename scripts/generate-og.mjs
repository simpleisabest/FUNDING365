import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/**
 * 지원금365 공유 카드(OG 이미지) 1200×630 생성.
 *
 * 2026-12-12 대표님 지시: 카카오톡 미리보기에서 작은 글씨나 빈 여백 없이
 * ① 큼직한 한글 후크 카피, ② 서비스별 전용 아이콘/일러스트가 보이게 만든다.
 *
 * - 글꼴: 서버에 설치된 Noto Sans CJK KR(Regular)만 있어 굵기는 stroke로 보강한다.
 * - 카카오 썸네일은 작게 보이므로 한 장에 큰 글씨 2줄 + 한 줄 설명만 둔다.
 *
 * 실행: npm run og
 */

const root = fileURLToPath(new URL("../", import.meta.url));
const publicDirectory = path.join(root, "public");
const outDirectory = path.join(publicDirectory, "og");

const W = 1200;
const H = 630;
const NAVY = "#0F172A";
const BLUE = "#1B64DA";
const MUTED = "#4E5968";
const SOFT = "#E8F3FF";

const logo = (await readFile(path.join(publicDirectory, "brand-logo.png"))).toString("base64");

const font = (size, weight = 400) =>
  `font-family="Noto Sans CJK KR, sans-serif" font-size="${size}" font-weight="${weight}"`;

/** 큰 글씨는 Regular 글꼴에 stroke를 겹쳐 굵게 만든다. */
const heavy = (size, fill = NAVY, stroke = 0) =>
  `${font(size, 900)} fill="${fill}" stroke="${fill}" stroke-width="${stroke}" paint-order="stroke" stroke-linejoin="round"`;

function shell(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#ffffff"/>
  ${inner}
</svg>`;
}

function badge(x, y, text, fill = NAVY) {
  const width = text.length * 15 + 40;
  return `<g>
    <rect x="${x}" y="${y}" width="${width}" height="46" rx="23" fill="${fill}"/>
    <text x="${x + width / 2}" y="${y + 31}" text-anchor="middle" ${heavy(20, "#ffffff", 0)} letter-spacing="0.5">${text}</text>
  </g>`;
}

/** 왼쪽 글 영역: 배지 → 후크 2줄 → 설명 1줄 → 주소 */
function copyBlock({ badgeText, hook, sub, url }) {
  const hookSize = hook.some((line) => line.length >= 8) ? 82 : 92;
  const startY = 196;
  return `${badge(72, 66, badgeText)}
  <text x="70" y="${startY}" ${heavy(hookSize, NAVY, 9)} letter-spacing="-2">${hook[0]}</text>
  <text x="70" y="${startY + hookSize * 1.12}" ${heavy(hookSize, NAVY, 9)} letter-spacing="-2">${hook[1]}</text>
  <rect x="72" y="${startY + hookSize * 1.12 + 42}" width="86" height="8" rx="4" fill="${BLUE}"/>
  <text x="72" y="${startY + hookSize * 1.12 + 112}" ${font(28, 500)} fill="${MUTED}">${sub}</text>
  <text x="72" y="${H - 52}" ${font(24, 500)} fill="#8B95A1">${url}</text>`;
}

/* ── 1. 루트(홈) — 공식 로고 + 몰라서 못 받는 지원금 0원 ── */
const homeSvg = shell(`
  <rect x="792" y="0" width="408" height="${H}" fill="${SOFT}"/>
  <circle cx="996" cy="315" r="196" fill="#ffffff"/>
  <image x="856" y="175" width="280" height="280" xlink:href="data:image/png;base64,${logo}"/>
  <text x="996" y="556" text-anchor="middle" ${heavy(34, BLUE, 4)}>지원금365</text>
  ${copyBlock({
    badgeText: "회원가입 없음",
    hook: ["몰라서 못 받는", "지원금 0원"],
    sub: "내 자격에 맞는 지원사업, 3분이면 찾습니다",
    url: "fund.bizaito.com",
  })}
`);

/* ── 2. 신용·금융회복 — 신용카드 + 상승 화살표 ── */
const creditSvg = shell(`
  <rect x="792" y="0" width="408" height="${H}" fill="${SOFT}"/>
  <g transform="translate(892 226) rotate(-8)">
    <rect x="0" y="0" width="228" height="150" rx="24" fill="${NAVY}"/>
    <rect x="24" y="30" width="52" height="38" rx="8" fill="#F0C074"/>
    <rect x="24" y="96" width="120" height="12" rx="6" fill="#5A6B85"/>
  </g>
  <path d="M816 470 L920 366 L988 432 L1074 300" fill="none" stroke="${BLUE}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M1014 296 L1080 288 L1088 354" fill="none" stroke="${BLUE}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="996" y="566" text-anchor="middle" ${heavy(34, BLUE, 4)}>무료 자가진단</text>
  ${copyBlock({
    badgeText: "AI 자가진단",
    hook: ["신용점수,", "어디서 막히나"],
    sub: "통신비·건보료 가점 · 카드 비율 · 새출발기금",
    url: "fund.bizaito.com/credit",
  })}
`);

/* ── 3. 시니어 — 기초연금 액수 카드 + 하트 ── */
const seniorSvg = shell(`
  <rect x="792" y="0" width="408" height="${H}" fill="${SOFT}"/>
  <rect x="828" y="150" width="336" height="204" rx="30" fill="${NAVY}"/>
  <text x="996" y="208" text-anchor="middle" ${font(22, 600)} fill="#9DB4D4">2026년 월 최대 (단독가구)</text>
  <text x="996" y="288" text-anchor="middle" ${heavy(60, "#ffffff", 4)}>349,700</text>
  <text x="996" y="330" text-anchor="middle" ${font(22, 600)} fill="#C4D6EE">원 · 매월 25일 지급</text>
  <rect x="846" y="416" width="132" height="58" rx="29" fill="#ffffff" stroke="#BFD8F7" stroke-width="3"/>
  <text x="912" y="453" text-anchor="middle" ${heavy(22, NAVY, 1)}>장기요양</text>
  <rect x="1014" y="416" width="132" height="58" rx="29" fill="#ffffff" stroke="#BFD8F7" stroke-width="3"/>
  <text x="1080" y="453" text-anchor="middle" ${heavy(22, NAVY, 1)}>간병비</text>
  <text x="996" y="566" text-anchor="middle" ${heavy(34, BLUE, 4)}>지금 바로 계산</text>
  ${copyBlock({
    badgeText: "2026년 기준",
    hook: ["부모님 기초연금,", "받을 수 있을까?"],
    sub: "자격 계산부터 한 달 간병비까지",
    url: "fund.bizaito.com/senior-care",
  })}
`);

await mkdir(outDirectory, { recursive: true });

const jobs = [
  ["fund-home.png", homeSvg],
  ["fund-credit.png", creditSvg],
  ["fund-senior-care.png", seniorSvg],
];

for (const [name, svg] of jobs) {
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  await sharp(png).toFile(path.join(outDirectory, name));
  console.log(`✓ public/og/${name} (${(png.length / 1024).toFixed(0)}KB)`);
}
