#!/usr/bin/env node
/**
 * 실행 스모크 테스트.
 * `next build`가 끝난 뒤 `next start`로 서버를 띄워 주요 화면과 API가
 * 실제로 응답하는지 확인한다. 외부 데이터·API 키 없이(샘플 모드) 동작해야 한다.
 *
 *   npm run build && npm run smoke
 */
import { spawn } from "node:child_process";

const PORT = Number(process.env.PORT ?? 3100);
const BASE = `http://127.0.0.1:${PORT}`;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    console.log(`  ✓ ${name}`);
  } else {
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
    failures.push(name);
  }
}

async function waitForServer(timeoutMs = 60_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/api/health`);
      if (response.ok) return true;
    } catch {
      // 아직 뜨지 않음
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

const server = spawn("node_modules/.bin/next", ["start", "--port", String(PORT)], {
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
});

let serverLog = "";
server.stdout.on("data", (chunk) => {
  serverLog += chunk.toString();
});
server.stderr.on("data", (chunk) => {
  serverLog += chunk.toString();
});

function shutdown(code) {
  server.kill("SIGTERM");
  setTimeout(() => process.exit(code), 300);
}

try {
  console.log(`\n▶ next start :${PORT}`);
  const ready = await waitForServer();
  if (!ready) {
    console.error(serverLog);
    throw new Error("서버가 60초 안에 시작되지 않았습니다.");
  }

  console.log("\n[페이지]");
  const home = await fetch(`${BASE}/`);
  const homeHtml = await home.text();
  check("홈 200", home.status === 200, String(home.status));
  check("홈에 제목", homeHtml.includes("내 조건에 맞는 지원금"));
  check("홈에 샘플 안내", homeHtml.includes("샘플"));
  check("홈에 알림 폼", homeHtml.includes("무료로 알림 받기"));
  check("홈에 법적 푸터", homeHtml.includes("496-11-03655"));

  const filtered = await fetch(`${BASE}/?region=${encodeURIComponent("서울")}&target=${encodeURIComponent("소상공인")}`);
  const filteredHtml = await filtered.text();
  check("필터 URL 200", filtered.status === 200);
  check("필터 결과 렌더", filteredHtml.includes("선택한 조건의 지원사업"));

  for (const path of ["/about", "/terms", "/privacy", "/robots.txt", "/sitemap.xml", "/icon.svg"]) {
    const response = await fetch(`${BASE}${path}`);
    check(`${path} 200`, response.status === 200, String(response.status));
  }

  const terms = await (await fetch(`${BASE}/terms`)).text();
  check("약관에 사업자 정보", terms.includes("496-11-03655") && terms.includes("제2026-서울강서-3402호"));

  const privacy = await (await fetch(`${BASE}/privacy`)).text();
  check("개인정보처리방침에 보유기간", privacy.includes("1년"));

  console.log("\n[공고 상세]");
  const api = await fetch(`${BASE}/api/programs?limit=1`);
  const apiJson = await api.json();
  check("공고 API 200", api.status === 200);
  check("공고 API 샘플 표시", apiJson.origin === "sample");
  const firstId = apiJson.items?.[0]?.id;
  check("공고 1건 이상", Boolean(firstId));
  if (firstId) {
    const detail = await fetch(`${BASE}/programs/${firstId}`);
    const detailHtml = await detail.text();
    check("상세 200", detail.status === 200, String(detail.status));
    check("상세에 원문 링크", detailHtml.includes("공식 공고 원문 보기"));
    check("상세에 noindex", detailHtml.includes("noindex"));
  }
  const missing = await fetch(`${BASE}/programs/does-not-exist`);
  check("없는 공고 404", missing.status === 404, String(missing.status));

  console.log("\n[알림 API]");
  const badPayload = await fetch(`${BASE}/api/alerts/subscribe`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ region: "서울", targets: [], phone: "02-123-4567" }),
  });
  const badJson = await badPayload.json();
  check("동의·번호 없으면 400", badPayload.status === 400, String(badPayload.status));
  check("오류에 필드 정보", Array.isArray(badJson.error?.fields) && badJson.error.fields.length > 0);

  const suffix = String(Date.now()).slice(-8);
  const testPhone = `010-9${suffix.slice(0, 3)}-${suffix.slice(3, 7)}`;
  const goodBody = {
    region: "서울",
    targets: ["소상공인"],
    categories: ["자금·융자"],
    industry: "카페",
    phone: testPhone,
    consentPrivacy: true,
    consentNotification: true,
    source: "smoke-test",
  };

  const goodPayload = await fetch(`${BASE}/api/alerts/subscribe`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.1" },
    body: JSON.stringify(goodBody),
  });
  const goodJson = await goodPayload.json();
  check("정상 신청 201", goodPayload.status === 201, String(goodPayload.status));
  check("신청 성공 응답", goodJson.ok === true && typeof goodJson.matched === "number");
  check("번호 마스킹", String(goodJson.maskedPhone ?? "").includes("****"), goodJson.maskedPhone);

  const duplicate = await fetch(`${BASE}/api/alerts/subscribe`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.2" },
    body: JSON.stringify(goodBody),
  });
  const duplicateJson = await duplicate.json();
  check("같은 조건 재신청은 중복 처리", duplicate.status === 200 && duplicateJson.duplicate === true);

  const one = await (await fetch(`${BASE}/api/alerts/subscribe`, { method: "GET" })).json();
  check("GET 알림 API 405 안내", one.ok === false);

  console.log("\n[수집 스케줄러]");
  const cron = await fetch(`${BASE}/api/cron/collect`);
  check("CRON_SECRET 없으면 503", cron.status === 503, String(cron.status));
  const cronJson = await cron.json();
  check("수집 미실행 사유 안내", String(cronJson.error?.code ?? "").includes("cron_secret"));

  const health = await (await fetch(`${BASE}/api/health`)).json();
  check("health: DB 미설정", health.database === false);
  check("health: 출처 미설정", health.sources.every((source) => source.configured === false));
} catch (error) {
  console.error(`\n스모크 테스트 실패: ${error.message}`);
  failures.push("fatal");
} finally {
  console.log(
    failures.length === 0
      ? "\n✅ 스모크 테스트 통과\n"
      : `\n❌ 실패 ${failures.length}건: ${failures.join(", ")}\n`,
  );
  shutdown(failures.length === 0 ? 0 : 1);
}
