"use client";

/**
 * BlogInteractiveDock — 블로그 글 상세(/blog/[slug])에 바로 심는 무의존 경량 인터랙티브 도크
 * (2026-12-19, 98차).
 *
 * 구성 3종 (필요한 것만 넘기면 해당 블록만 그려진다):
 *   1) 자가진단 체크리스트(5~8문항) — 체크할 때마다 점수·결과 문구가 그 자리에서 바뀐다.
 *   2) 즉석 계산기 — number/range/select 입력을 움직이면 compute()가 결과를 즉시 다시 계산한다.
 *   3) 다음 도구 추천 바 — 같은 사이트 안의 다음 계산기·진단·1분 미니게임으로 이어 주는 링크 카드.
 *
 * 의존성: react 만 사용(외부 라이브러리·아이콘 패키지 없음). 스타일은 이 파일 안에 들어 있다.
 * SSR 안전: 첫 렌더는 기본값으로 그리고, 저장된 체크/입력값은 useEffect에서 localStorage에서 읽는다.
 * 개인정보: 입력한 숫자·체크 상태는 서버로 보내지 않고 이 브라우저(localStorage)에만 남는다.
 *
 * 사용 예 (서버 컴포넌트 page.tsx 안에서):
 *   import { BlogInteractiveDock } from "@/components/blog/BlogInteractiveDock";
 *
 *   <BlogInteractiveDock
 *     slug={post.slug}
 *     lang="ko"
 *     accent="var(--brand)"
 *     checklist={{
 *       title: "사인 전 자가진단 — 내 계약서에 이런 조항이 있나요?",
 *       intro: "해당되는 항목을 눌러 체크해 보세요. 점수와 결과가 바로 바뀝니다.",
 *       items: ["자동 갱신 조항이 있다", ...],   // 5~8개 권장
 *       mode: "risk",
 *     }}
 *     calculator={{
 *       title: "내 조건으로 바로 계산",
 *       intro: "숫자를 움직이면 결과가 즉시 바뀝니다.",
 *       fields: [
 *         { key: "amount", label: "청구 금액", kind: "range", min: 100, max: 5000, step: 50, defaultValue: 1200, unit: "만원" },
 *         { key: "rate", label: "할증률", kind: "number", defaultValue: 10, unit: "%" },
 *         { key: "kind", label: "계약 유형", kind: "select", defaultValue: "lease",
 *           options: [{ value: "lease", label: "임대차" }, { value: "work", label: "도급" }] },
 *       ],
 *       compute: (v) => {
 *         const total = Number(v.amount) * (1 + Number(v.rate) / 100);
 *         return {
 *           primary: { label: "예상 총액", value: `${Math.round(total).toLocaleString()}만원` },
 *           secondary: [{ label: "할증분", value: `${Math.round(total - Number(v.amount)).toLocaleString()}만원` }],
 *           band: { tone: total > 3000 ? "high" : "good", label: total > 3000 ? "주의 구간" : "안전 구간" },
 *           note: "참고용 추정치입니다.",
 *         };
 *       },
 *       cta: { href: "/", label: "계약서 10초 무료 점검", note: "PDF를 올리면 신호등 결과" },
 *     }}
 *     nextTools={[
 *       { href: "/quote/", label: "견적서 만들기", note: "부가세 자동 계산 · A4 인쇄" },
 *       { href: "/guide/", label: "60초 계약서 가이드", note: "먼저 볼 다섯 조항" },
 *     ]}
 *     game={{ href: "https://challenzia.com/play?daily=1", label: "1분 두뇌 미니게임", note: "기분 전환 한 판" }}
 *   />
 *
 * 테마: 색은 CSS 변수로 덮어쓸 수 있다.
 *   --bid-accent(강조), --bid-bg(카드 배경), --bid-surface(바깥 배경), --bid-ink(본문),
 *   --bid-muted(보조 글자), --bid-line(선), --bid-good, --bid-watch, --bid-high
 */

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";

/* ------------------------------------------------------------------ types */

export type DockLang = "ko" | "en";

export type DockChecklist = {
  /** 체크리스트 제목. 생략하면 기본 문구. */
  title?: string;
  /** 제목 아래 한두 줄 안내. */
  intro?: string;
  /** 5~8문항 권장. 각 문항은 15~40자 안팎의 한 문장. */
  items: string[];
  /** ready: 체크 = 준비 완료 / risk: 체크 = 위험 신호 발견 (기본 ready) */
  mode?: "ready" | "risk";
};

export type DockFieldOption = { value: string; label: string };

export type DockCalcField = {
  key: string;
  label: string;
  /** number: 숫자 입력칸 / range: 슬라이더 / select: 선택 */
  kind: "number" | "range" | "select";
  unit?: string;
  hint?: string;
  defaultValue: number | string;
  /** number·range 공통 */
  min?: number;
  max?: number;
  step?: number;
  /** select 전용 */
  options?: DockFieldOption[];
};

export type DockCalcBand = {
  label: string;
  tone?: "good" | "watch" | "high";
  note?: string;
};

export type DockCalcResult = {
  primary: { label: string; value: string };
  secondary?: { label: string; value: string }[];
  band?: DockCalcBand;
  note?: string;
};

export type DockCalcValues = Record<string, string>;

export type DockCalculator = {
  title: string;
  intro?: string;
  fields: DockCalcField[];
  /** 입력값(문자열)을 받아 결과를 반환한다. 숫자는 Number(v) 또는 parseFloat로 읽는다. */
  compute: (values: DockCalcValues) => DockCalcResult;
  /** 계산기 아래 연결할 "전체 계산기 페이지" 등 내부 링크. */
  cta?: { href: string; label: string; note?: string };
};

export type DockNextTool = {
  href: string;
  label: string;
  note?: string;
  /** 앞에 붙일 짧은 이모지/기호 (선택). */
  icon?: string;
  /** 카드 오른쪽 위 작은 배지 (예: "무료", "1분"). */
  badge?: string;
};

export type DockWidgetCta = { href: string; label: string };

export type BlogInteractiveDockProps = {
  /** 글 slug. localStorage 키에 쓰인다. */
  slug: string;
  /** 기본 문구 언어 (기본 "ko"). */
  lang?: DockLang;
  /** 강조색 (CSS color). 기본 "#2563eb". 보통 사이트 브랜드 CSS 변수를 넘긴다. */
  accent?: string;
  /** 자가진단 체크리스트 (없으면 생략). */
  checklist?: DockChecklist;
  /** 즉석 계산기 (없으면 생략). */
  calculator?: DockCalculator;
  /** 글 끝 다음 도구 추천 바 2~4개 (없으면 생략). */
  nextTools?: DockNextTool[];
  /** 자가진단 결과 바로 아래 대표 전환 CTA 버튼 (선택, 2026-12-19) */
  cta?: DockWidgetCta;
  /** 선택: 1분 미니게임 등 별도 강조 카드 1개. nextTools와 함께 그려진다. */
  game?: DockNextTool;
  /** 섹션 사이에 끼워 넣을 위치: above = 체크리스트 위에 계산기, below = 체크리스트 아래에 계산기. */
  order?: "check-first" | "calc-first";
  /** 바깥 여백 등 덧붙일 스타일. */
  style?: CSSProperties;
  className?: string;
};

/** 외부 링크(다른 사이트)는 새 창으로 열고 referrer를 넘기지 않는다. 내부 링크는 그대로 이동. */
function linkAttrs(href: string): { target?: string; rel?: string } {
  if (/^https?:\/\//i.test(href)) return { target: "_blank", rel: "noopener noreferrer" };
  return {};
}

/* ----------------------------------------------------------------- copy */

const COPY = {
  ko: {
    checkKicker: "직접 체크해 보세요 · 글 안 즉석 자가진단",
    checkTitleDefault: "이 글 핵심 자가진단 체크리스트",
    checkIntroDefault: "해당되는 항목을 눌러 체크해 보세요. 체크할 때마다 점수와 결과가 바로 바뀝니다.",
    checkProgress: "확인",
    checkScoreUnit: "점",
    checkStart: "아직 체크한 항목이 없어요. 글을 읽으며 해당되는 항목을 눌러 보세요.",
    checkPartial: "{remain}개만 더 확인하면 완료돼요. 지금 {score}점이에요.",
    checkDone: "모두 확인했어요. 아래 도구로 바로 이어가 보세요.",
    checkDoneReady: "{count}개 모두 확인했어요. 아래 다음 도구로 이어가 보세요.",
    riskStart: "아직 체크한 항목이 없어요. 내 계약서·내 상황에 있는 항목을 눌러 체크해 보세요.",
    riskPartial: "위험 신호 {count}개 발견 — 아래 도구로 바로 확인해 보세요.",
    riskDone: "위험 신호 {total}개 모두 발견 — 사용 전에 반드시 확인·수정하세요.",
    reset: "체크 모두 지우기",
    calcKicker: "숫자를 움직여 보세요 · 글 안 즉석 계산기",
    calcLive: "실시간 계산",
    calcError: "입력값을 확인해 주세요. 숫자를 넣으면 다시 계산됩니다.",
    copyResult: "결과 복사",
    copied: "복사됨 ✓",
    calcCtaDefault: "전체 계산기 열기",
    nextKicker: "이어서 해볼 것",
    nextTitle: "다음 도구로 바로 이어가기",
    gameKicker: "1분 쉬어가기",
    open: "열기",
    storageNote: "입력값과 체크는 이 브라우저에만 저장됩니다. 서버로 보내지 않습니다.",
  },
  en: {
    checkKicker: "Try it here · Instant self-check",
    checkTitleDefault: "Quick self-check for this article",
    checkIntroDefault: "Tick each item that applies. Your score and result update as you go.",
    checkProgress: "checked",
    checkScoreUnit: "pts",
    checkStart: "Nothing ticked yet. Tick the items that apply to you as you read.",
    checkPartial: "{remain} to go — you are at {score}.",
    checkDone: "All checked. Continue to the next tool below.",
    checkDoneReady: "All {count} checked. Continue to the next tool below.",
    riskStart: "Nothing ticked yet. Tick the items that appear in your situation.",
    riskPartial: "{count} risk signals found — check the tool below.",
    riskDone: "All {total} risk signals found — review before you use it.",
    reset: "Clear all ticks",
    calcKicker: "Move the numbers · Instant calculator",
    calcLive: "Live",
    calcError: "Check your inputs. Enter valid numbers to recalculate.",
    copyResult: "Copy result",
    copied: "Copied ✓",
    calcCtaDefault: "Open the full calculator",
    nextKicker: "Keep going",
    nextTitle: "Next tools",
    gameKicker: "One-minute break",
    open: "Open",
    storageNote: "Ticks and inputs stay in this browser only. Nothing is sent to the server.",
  },
};

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

function defaultValues(fields: DockCalcField[]): DockCalcValues {
  const out: DockCalcValues = {};
  for (const f of fields) out[f.key] = String(f.defaultValue ?? "");
  return out;
}

/* ------------------------------------------------------------- component */

export function BlogInteractiveDock({
  slug,
  lang = "ko",
  accent,
  checklist,
  calculator,
  nextTools,
  game,
  cta,
  order = "check-first",
  style,
  className,
}: BlogInteractiveDockProps) {
  const copy = lang === "en" ? COPY.en : COPY.ko;
  const storageKey = `bid:v1:${slug}`;

  /* ---- state: checklist ---- */
  const checkItems = checklist?.items ?? [];
  const checkTotal = checkItems.length;
  const [checked, setChecked] = useState<boolean[]>(() => checkItems.map(() => false));
  const [checkHydrated, setCheckHydrated] = useState(false);

  /* ---- state: calculator ---- */
  const fields = calculator?.fields ?? [];
  const [values, setValues] = useState<DockCalcValues>(() => defaultValues(fields));
  const [calcHydrated, setCalcHydrated] = useState(false);

  /* ---- hydrate saved state (client only) ---- */
  useEffect(() => {
    let savedCheck: boolean[] | null = null;
    let savedCalc: DockCalcValues | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { checked?: unknown; values?: unknown };
        if (Array.isArray(parsed.checked) && parsed.checked.length === checkTotal) {
          savedCheck = parsed.checked.map(Boolean);
        }
        if (parsed.values && typeof parsed.values === "object") {
          const next: DockCalcValues = defaultValues(fields);
          for (const f of fields) {
            const v = (parsed.values as Record<string, unknown>)[f.key];
            if (typeof v === "string" || typeof v === "number") next[f.key] = String(v);
          }
          savedCalc = next;
        }
      }
    } catch {
      /* 저장소를 막은 브라우저에서도 그대로 동작한다 */
    }
    if (savedCheck) setChecked(savedCheck);
    if (savedCalc) setValues(savedCalc);
    setCheckHydrated(true);
    setCalcHydrated(true);
    // 최초 1회만 읽는다 (slug/필드 수가 바뀌면 다시 읽는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, checkTotal, fields.length]);

  /* ---- persist ---- */
  const persist = useCallback(
    (nextChecked: boolean[], nextValues: DockCalcValues) => {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ checked: nextChecked, values: nextValues }),
        );
      } catch {
        /* ignore */
      }
    },
    [storageKey],
  );

  function toggleCheck(index: number) {
    const next = checked.map((on, i) => (i === index ? !on : on));
    setChecked(next);
    persist(next, values);
  }

  function resetChecks() {
    const next = checkItems.map(() => false);
    setChecked(next);
    persist(next, values);
  }

  function setField(key: string, value: string) {
    const next = { ...values, [key]: value };
    setValues(next);
    persist(checked, next);
  }

  /* ---- checklist derived ---- */
  const count = checked.filter(Boolean).length;
  const remain = Math.max(0, checkTotal - count);
  const score = checkTotal > 0 ? Math.round((count / checkTotal) * 100) : 0;
  const mode = checklist?.mode ?? "ready";

  let checkResult: string;
  if (mode === "risk") {
    if (count === 0) checkResult = copy.riskStart;
    else if (count < checkTotal) checkResult = fill(copy.riskPartial, { count });
    else checkResult = fill(copy.riskDone, { total: checkTotal });
  } else if (count === 0) {
    checkResult = copy.checkStart;
  } else if (remain > 0) {
    checkResult = fill(copy.checkPartial, { remain, score });
  } else {
    checkResult = fill(copy.checkDoneReady, { count });
  }

  /* ---- calculator derived ---- */
  const calc = useMemo(() => {
    if (!calculator || fields.length === 0) return null;
    try {
      const result = calculator.compute(values);
      if (!result || !result.primary) return null;
      return result;
    } catch {
      return null;
    }
  }, [calculator, fields.length, values]);

  const calcValid = calc !== null;

  const [copied, setCopied] = useState(false);
  async function copyResult() {
    if (!calculator || !calc) return;
    const lines = [
      calculator.title,
      `${calc.primary.label}: ${calc.primary.value}`,
      ...(calc.secondary ?? []).map((s) => `${s.label}: ${s.value}`),
      ...(calc.band ? [`${calc.band.label}${calc.band.note ? ` — ${calc.band.note}` : ""}`] : []),
      ...(calc.note ? [calc.note] : []),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* 클립보드를 막은 브라우저에서는 조용히 넘어간다 */
    }
  }

  const hasChecklist = Boolean(checklist && checkTotal > 0);
  const hasCalc = Boolean(calculator && fields.length > 0);
  const hasNext = Boolean((nextTools && nextTools.length > 0) || game);
  if (!hasChecklist && !hasCalc && !hasNext) return null;

  const accentColor = accent ?? "var(--bid-accent, #2563eb)";

  const checkBlock = hasChecklist ? (
    <section className="bid-card" aria-label={copy.checkKicker}>
      <p className="bid-kicker" style={{ color: accentColor }}>
        {copy.checkKicker}
      </p>
      <h2 className="bid-h2">{checklist?.title ?? copy.checkTitleDefault}</h2>
      <p className="bid-intro">{checklist?.intro ?? copy.checkIntroDefault}</p>

      <fieldset className="bid-fieldset">
        <legend className="bid-sr">{checklist?.title ?? copy.checkTitleDefault}</legend>
        <ul className="bid-list">
          {checkItems.map((item, index) => {
            const on = checked[index];
            return (
              <li key={`${index}-${item.slice(0, 12)}`}>
                <label className="bid-check-label" data-on={on ? "1" : "0"} data-mode={mode}>
                  <input
                    type="checkbox"
                    className="bid-checkbox"
                    checked={on}
                    onChange={() => toggleCheck(index)}
                    aria-describedby={undefined}
                  />
                  <span className="bid-check-text">{item}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="bid-progress-wrap">
        <div className="bid-progress-head">
          <span>
            {count} / {checkTotal} {copy.checkProgress}
          </span>
          <span className="bid-score" data-mode={mode} data-ready={checkHydrated ? "1" : "0"}>
            {score}
            {copy.checkScoreUnit}
          </span>
        </div>
        <div
          className="bid-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-label={copy.checkProgress}
        >
          <div
            className="bid-progress-bar"
            data-mode={mode}
            style={{ width: `${score}%`, background: mode === "risk" ? "var(--bid-high, #dc3a3f)" : accentColor }}
          />
        </div>
        <p className="bid-result" aria-live="polite" data-testid="bid-checklist-result">
          {checkHydrated ? checkResult : "\u00a0"}
        </p>
        {count > 0 ? (
          <button type="button" className="bid-reset" onClick={resetChecks}>
            {copy.reset}
          </button>
        ) : null}
      </div>

      {/* 핵심 전환 CTA — 체크 전에도·완료 후에도 늘 누를 수 있다 */}
      {cta ? (
        <a href={cta.href} className="bid-wcta" data-testid="widget-cta" data-cta="widget" {...linkAttrs(cta.href)}>
          {cta.label}
        </a>
      ) : null}
    </section>
  ) : null;

  const calcBlock = hasCalc ? (
    <section className="bid-card" aria-label={copy.calcKicker}>
      <p className="bid-kicker" style={{ color: accentColor }}>
        {copy.calcKicker}
      </p>
      <h2 className="bid-h2">{calculator?.title}</h2>
      {calculator?.intro ? <p className="bid-intro">{calculator.intro}</p> : null}

      <div className="bid-calc-grid">
        <div className="bid-fields">
          {fields.map((field) => {
            const id = `bid-${slug}-${field.key}`;
            const raw = values[field.key] ?? String(field.defaultValue ?? "");
            const numeric = Number(raw);
            const shownNum = Number.isFinite(numeric) ? numeric : field.min ?? 0;
            if (field.kind === "select") {
              const opts = field.options ?? [];
              return (
                <div className="bid-field" key={field.key}>
                  <label className="bid-label" htmlFor={id}>
                    {field.label}
                  </label>
                  <select
                    id={id}
                    className="bid-input"
                    value={raw}
                    onChange={(e) => setField(field.key, e.target.value)}
                  >
                    {opts.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {field.hint ? <p className="bid-hint">{field.hint}</p> : null}
                </div>
              );
            }
            if (field.kind === "range") {
              const min = field.min ?? 0;
              const max = field.max ?? 100;
              const step = field.step ?? 1;
              return (
                <div className="bid-field" key={field.key}>
                  <div className="bid-label-row">
                    <label className="bid-label" htmlFor={id}>
                      {field.label}
                    </label>
                    <output className="bid-range-value" htmlFor={id}>
                      {raw}
                      {field.unit ? ` ${field.unit}` : ""}
                    </output>
                  </div>
                  <input
                    id={id}
                    className="bid-range"
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={String(Math.min(max, Math.max(min, shownNum)))}
                    onChange={(e) => setField(field.key, e.target.value)}
                    style={{ accentColor }}
                  />
                  {field.hint ? <p className="bid-hint">{field.hint}</p> : null}
                </div>
              );
            }
            return (
              <div className="bid-field" key={field.key}>
                <label className="bid-label" htmlFor={id}>
                  {field.label}
                </label>
                <div className="bid-input-wrap">
                  <input
                    id={id}
                    className="bid-input bid-input-num"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={raw}
                    onChange={(e) => setField(field.key, e.target.value.replace(/,/g, "").replace(/[^\d.\-]/g, ""))}
                  />
                  {field.unit ? <span className="bid-unit">{field.unit}</span> : null}
                </div>
                {field.hint ? <p className="bid-hint">{field.hint}</p> : null}
              </div>
            );
          })}
        </div>

        <div className="bid-result-panel" aria-live="polite">
          <div className="bid-live-row">
            <span className="bid-live-tag" style={{ color: accentColor }}>
              {copy.calcLive}
            </span>
            {calc ? (
              <button type="button" className="bid-copy" onClick={copyResult}>
                {copied ? copy.copied : copy.copyResult}
              </button>
            ) : null}
          </div>
          {calc ? (
            <>
              <p className="bid-primary-label">{calc.primary.label}</p>
              <p className="bid-primary-value" data-testid="bid-calc-primary">
                {calc.primary.value}
              </p>
              {calc.secondary && calc.secondary.length > 0 ? (
                <dl className="bid-secondary">
                  {calc.secondary.map((row) => (
                    <div className="bid-secondary-row" key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {calc.band ? (
                <p
                  className="bid-band"
                  data-tone={calc.band.tone ?? "good"}
                  style={
                    calc.band.tone === "high"
                      ? { background: "var(--bid-high-bg, #fdecec)", color: "var(--bid-high, #b42318)", borderColor: "var(--bid-high-line, #f5b5b5)" }
                      : calc.band.tone === "watch"
                        ? { background: "var(--bid-watch-bg, #fff6e0)", color: "var(--bid-watch, #8a5a00)", borderColor: "var(--bid-watch-line, #f2d595)" }
                        : { background: "var(--bid-good-bg, #e9f7ef)", color: "var(--bid-good, #1b6b3a)", borderColor: "var(--bid-good-line, #b9e3c9)" }
                  }
                >
                  <strong>{calc.band.label}</strong>
                  {calc.band.note ? <span> — {calc.band.note}</span> : null}
                </p>
              ) : null}
              {calc.note ? <p className="bid-note">{calc.note}</p> : null}
            </>
          ) : (
            <p className="bid-error" role="status">
              {copy.calcError}
            </p>
          )}
          {calculator?.cta ? (
            <a href={calculator.cta.href} className="bid-cta" style={{ background: accentColor }} {...linkAttrs(calculator.cta.href)}>
              <span>{calculator.cta.label || copy.calcCtaDefault}</span>
              {calculator.cta.note ? <small>{calculator.cta.note}</small> : null}
            </a>
          ) : null}
        </div>
      </div>
      {calcHydrated ? null : <p className="bid-sr">{copy.calcLive}</p>}
    </section>
  ) : null;

  const nextBlock = hasNext ? (
    <section className="bid-card bid-next-card" aria-label={copy.nextTitle}>
      <p className="bid-kicker" style={{ color: accentColor }}>
        {copy.nextKicker}
      </p>
      <h2 className="bid-h2">{copy.nextTitle}</h2>

      {game ? (
        <a
          href={game.href}
          className="bid-game"
          style={{ borderColor: accentColor }}
          data-bid-game="1"
          {...linkAttrs(game.href)}
        >
          <span className="bid-game-kicker">{copy.gameKicker}</span>
          <span className="bid-game-label">
            {game.icon ? <span aria-hidden="true">{game.icon} </span> : null}
            {game.label}
          </span>
          {game.note ? <span className="bid-game-note">{game.note}</span> : null}
          <span className="bid-open" style={{ color: accentColor }}>
            {game.badge ?? copy.open} →
          </span>
        </a>
      ) : null}

      {nextTools && nextTools.length > 0 ? (
        <div className="bid-next-grid">
          {nextTools.map((tool) => (
            <a key={tool.href + tool.label} href={tool.href} className="bid-next-link" {...linkAttrs(tool.href)}>
              <span className="bid-next-top">
                {tool.icon ? <span aria-hidden="true">{tool.icon} </span> : null}
                <span className="bid-next-label">{tool.label}</span>
                {tool.badge ? <span className="bid-next-badge">{tool.badge}</span> : null}
              </span>
              {tool.note ? <span className="bid-next-note">{tool.note}</span> : null}
              <span className="bid-open" style={{ color: accentColor }}>
                {copy.open} →
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </section>
  ) : null;

  return (
    <div className={`bid-dock${className ? ` ${className}` : ""}`} style={style} data-bid-slug={slug}>
      <style>{STYLES}</style>
      {order === "calc-first" ? (
        <>
          {calcBlock}
          {checkBlock}
          {nextBlock}
        </>
      ) : (
        <>
          {checkBlock}
          {calcBlock}
          {nextBlock}
        </>
      )}
      <p className="bid-storage-note">{copy.storageNote}</p>
    </div>
  );
}

export default BlogInteractiveDock;

/* ----------------------------------------------------------------- styles */

const STYLES = `
.bid-dock{--bid-accent:#2563eb;--bid-bg:#ffffff;--bid-surface:#f6f8fc;--bid-ink:#1b2432;--bid-muted:#5f6b7d;--bid-line:#dbe3ef;--bid-good:#1b6b3a;--bid-watch:#8a5a00;--bid-high:#b42318;display:grid;gap:14px;margin:28px 0;color:var(--bid-ink);font-style:normal;line-height:1.6;letter-spacing:-.01em}
.bid-dock *{box-sizing:border-box}
.bid-card{background:var(--bid-bg);border:1.5px solid var(--bid-line);border-radius:18px;padding:18px 16px}
@media(min-width:640px){.bid-card{padding:22px 22px}}
.bid-kicker{margin:0;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.bid-h2{margin:4px 0 0;font-size:19px;font-weight:800;line-height:1.35;letter-spacing:-.03em;color:var(--bid-ink)}
@media(min-width:640px){.bid-h2{font-size:21px}}
.bid-intro{margin:6px 0 0;font-size:15px;line-height:1.7;color:var(--bid-muted)}
.bid-fieldset{border:0;margin:14px 0 0;padding:0;min-width:0}
.bid-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;padding:0;margin:-1px}
.bid-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.bid-check-label{display:flex;align-items:flex-start;gap:10px;min-height:48px;padding:10px 12px;border:1.5px solid var(--bid-line);border-radius:12px;cursor:pointer;font-size:15.5px;font-weight:600;line-height:1.5;transition:background-color .15s,border-color .15s}
.bid-check-label:hover{background:var(--bid-surface)}
.bid-check-label[data-on="1"]{background:var(--bid-surface);border-color:var(--bid-accent)}
.bid-check-label[data-mode="risk"][data-on="1"]{background:var(--bid-high-bg,#fdecec);border-color:var(--bid-high,#b42318)}
.bid-checkbox{width:22px;height:22px;flex:none;margin:1px 0 0;cursor:pointer;accent-color:var(--bid-accent)}
.bid-check-label[data-mode="risk"] .bid-checkbox{accent-color:var(--bid-high,#b42318)}
.bid-check-text{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.bid-progress-wrap{margin-top:14px}
.bid-progress-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:800}
.bid-score{font-variant-numeric:tabular-nums;color:var(--bid-accent)}
.bid-score[data-mode="risk"]{color:var(--bid-high,#b42318)}
.bid-progress{height:10px;margin-top:6px;background:var(--bid-line);border-radius:999px;overflow:hidden}
.bid-progress-bar{height:100%;border-radius:999px;transition:width .18s ease}
.bid-result{margin:10px 0 0;font-size:15px;font-weight:700;line-height:1.55}
.bid-wcta{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;margin-top:14px;padding:13px 16px;border-radius:14px;background:var(--bid-accent);color:#fff;font-size:16px;font-weight:800;line-height:1.35;text-align:center;text-decoration:none;box-shadow:0 4px 0 0 rgba(11,42,110,.45);transition:transform .12s ease,box-shadow .12s ease}
.bid-wcta:active{transform:translateY(3px);box-shadow:0 1px 0 0 rgba(11,42,110,.45)}
.bid-reset{margin-top:6px;padding:4px 2px;border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--bid-muted);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.bid-calc-grid{display:grid;gap:16px;margin-top:14px}
@media(min-width:720px){.bid-calc-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);align-items:start}}
.bid-fields{display:grid;gap:12px}
.bid-field{display:grid;gap:5px}
.bid-label-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.bid-label{font-size:14px;font-weight:800;color:var(--bid-ink)}
.bid-range-value{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--bid-accent)}
.bid-input{width:100%;min-height:46px;padding:8px 12px;border:1.5px solid var(--bid-line);border-radius:10px;background:var(--bid-bg);color:var(--bid-ink);font:inherit;font-size:16px;font-weight:700}
.bid-input:focus-visible,.bid-range:focus-visible,.bid-checkbox:focus-visible,.bid-reset:focus-visible,.bid-copy:focus-visible,.bid-cta:focus-visible,.bid-next-link:focus-visible,.bid-game:focus-visible,.bid-wcta:focus-visible{outline:3px solid var(--bid-accent);outline-offset:2px}
.bid-input-wrap{position:relative}
.bid-input-num{padding-right:52px;font-variant-numeric:tabular-nums}
.bid-unit{position:absolute;top:0;right:12px;bottom:0;display:flex;align-items:center;font-size:13px;font-weight:700;color:var(--bid-muted);pointer-events:none}
.bid-range{width:100%;height:32px;margin:0;cursor:pointer;accent-color:var(--bid-accent)}
.bid-hint{margin:0;font-size:12.5px;color:var(--bid-muted)}
.bid-result-panel{background:var(--bid-surface);border:1.5px solid var(--bid-line);border-radius:14px;padding:14px}
.bid-live-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.bid-live-tag{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.bid-copy{border:1px solid var(--bid-line);background:var(--bid-bg);border-radius:8px;padding:4px 9px;font:inherit;font-size:12px;font-weight:700;color:var(--bid-muted);cursor:pointer}
.bid-primary-label{margin:8px 0 0;font-size:13px;font-weight:700;color:var(--bid-muted)}
.bid-primary-value{margin:2px 0 0;font-size:28px;font-weight:800;line-height:1.25;font-variant-numeric:tabular-nums;letter-spacing:-.03em}
@media(min-width:640px){.bid-primary-value{font-size:32px}}
.bid-secondary{margin:10px 0 0;padding:8px 0 0;border-top:1px dashed var(--bid-line);display:grid;gap:4px}
.bid-secondary-row{display:flex;justify-content:space-between;gap:10px;font-size:13.5px}
.bid-secondary-row dt{color:var(--bid-muted)}
.bid-secondary-row dd{margin:0;font-weight:800;font-variant-numeric:tabular-nums}
.bid-band{margin:10px 0 0;padding:8px 10px;border:1px solid transparent;border-radius:10px;font-size:13.5px;line-height:1.5}
.bid-note{margin:8px 0 0;font-size:12.5px;line-height:1.6;color:var(--bid-muted)}
.bid-error{margin:10px 0 0;font-size:14px;font-weight:700;color:var(--bid-high,#b42318)}
.bid-cta{display:flex;flex-direction:column;gap:2px;margin-top:12px;min-height:50px;padding:11px 14px;border-radius:12px;color:#fff;font-size:15.5px;font-weight:800;text-decoration:none;text-align:center}
.bid-cta small{font-size:12px;font-weight:600;opacity:.85}
.bid-next-grid{display:grid;gap:10px;margin-top:12px}
@media(min-width:640px){.bid-next-grid{grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}}
.bid-next-link{display:flex;flex-direction:column;gap:2px;min-height:56px;padding:12px 14px;border:1.5px solid var(--bid-line);border-radius:14px;background:var(--bid-bg);text-decoration:none;color:var(--bid-ink);transition:border-color .15s,transform .15s}
.bid-next-link:hover{border-color:var(--bid-accent);transform:translateY(-1px)}
.bid-next-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.bid-next-label{font-size:15.5px;font-weight:800}
.bid-next-badge{font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--bid-surface);color:var(--bid-muted)}
.bid-next-note{font-size:13px;color:var(--bid-muted);line-height:1.5}
.bid-open{margin-top:4px;font-size:13px;font-weight:800}
.bid-game{display:flex;flex-direction:column;gap:2px;margin-top:12px;min-height:64px;padding:14px;border:2px solid var(--bid-accent);border-radius:16px;background:var(--bid-surface);text-decoration:none;color:var(--bid-ink)}
.bid-game-kicker{font-size:11.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--bid-muted)}
.bid-game-label{font-size:17px;font-weight:800}
.bid-game-note{font-size:13px;color:var(--bid-muted)}
.bid-storage-note{margin:0;font-size:12px;line-height:1.5;color:var(--bid-muted);text-align:center}
@media(prefers-reduced-motion:reduce){.bid-dock *{transition:none!important}}
`;
