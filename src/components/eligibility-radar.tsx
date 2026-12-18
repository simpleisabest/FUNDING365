"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  BUSINESS_STAGES,
  EMPLOYEE_BANDS,
  REVENUE_BANDS,
  matchByEligibility,
  type BusinessStage,
  type EligibilityProfile,
  type EmployeeBand,
  type RevenueBand,
} from "@/lib/eligibility";
import { REGIONS, TARGETS, type Program, type Region, type Target } from "@/lib/types";
import { formatShortDate } from "@/lib/dates";
import { cn } from "@/lib/cn";

/**
 * 자격 매칭 레이더 (브라우저 전용).
 *
 * - 동의 체크 전에는 아무것도 저장하지 않는다. 동의 후에도 localStorage에만 남는다.
 * - 조건을 고르면 서버 왕복 없이 즉시 점수·후보를 계산한다(0원).
 * - 공고 데이터에 없는 조건은 "공고문 확인"으로 표시하고 자격이 없다고 단정하지 않는다.
 */

const STORAGE_KEY = "f365-match-v1";
const CONSENT_VERSION = "2026-12-08";

interface StoredProfile {
  consentAt: string;
  consentVersion: string;
  profile: EligibilityProfile;
  stage: BusinessStage;
  revenue: RevenueBand;
  employee: EmployeeBand;
}

const DEFAULT_PROFILE: EligibilityProfile = {
  region: "서울",
  target: "소상공인",
  years: 3,
  revenueEok: 3,
  employees: 1,
  industry: "",
};

const DEFAULT_STAGE: BusinessStage = "3년 이내";
const DEFAULT_REVENUE: RevenueBand = "3억 이하";
const DEFAULT_EMPLOYEE: EmployeeBand = "1인";

function readStored(): StoredProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredProfile>;
    if (!parsed || parsed.consentVersion !== CONSENT_VERSION || !parsed.profile) return null;
    return parsed as StoredProfile;
  } catch {
    return null;
  }
}

function verdictLabel(verdict: "likely" | "check" | "out"): { text: string; tone: string } {
  if (verdict === "likely") return { text: "지원 가능성 높음", tone: "bg-positive/12 text-positive" };
  return { text: "조건 확인 필요", tone: "bg-warning/14 text-[#8a5600]" };
}

export function EligibilityRadar({ programs }: { programs: Program[] }) {
  const [consent, setConsent] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [stage, setStage] = useState<BusinessStage>(DEFAULT_STAGE);
  const [revenue, setRevenue] = useState<RevenueBand>(DEFAULT_REVENUE);
  const [employee, setEmployee] = useState<EmployeeBand>(DEFAULT_EMPLOYEE);
  const [region, setRegion] = useState<Region>(DEFAULT_PROFILE.region);
  const [target, setTarget] = useState<Target>(DEFAULT_PROFILE.target);
  const [industry, setIndustry] = useState("");
  const [notify, setNotify] = useState<"idle" | "granted" | "denied" | "unsupported">("idle");
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 저장된 조건은 동의 기록이 있을 때만 복원한다.
  // (localStorage는 렌더 중에 읽을 수 없으므로 마운트 후 한 번 비동기로 복원한다.)
  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = readStored();
      if (stored) {
        setConsent(true);
        setStage(stored.stage);
        setRevenue(stored.revenue);
        setEmployee(stored.employee);
        setRegion(stored.profile.region);
        setTarget(stored.profile.target);
        setIndustry(stored.profile.industry);
        setSaved(true);
      }
      setHydrated(true);
      if ("Notification" in window) {
        setNotify(
          Notification.permission === "granted"
            ? "granted"
            : Notification.permission === "denied"
              ? "denied"
              : "idle",
        );
      } else {
        setNotify("unsupported");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const profile: EligibilityProfile = useMemo(
    () => ({
      region,
      target,
      years: BUSINESS_STAGES.find((item) => item.value === stage)?.years ?? null,
      revenueEok: REVENUE_BANDS.find((item) => item.value === revenue)?.eok ?? null,
      employees: EMPLOYEE_BANDS.find((item) => item.value === employee)?.count ?? null,
      industry,
    }),
    [region, target, stage, revenue, employee, industry],
  );

  const match = useMemo(() => matchByEligibility(profile, programs), [profile, programs]);

  // 동의한 뒤에만, 그리고 이 브라우저에만 저장한다.
  useEffect(() => {
    if (!hydrated || !consent) return;
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => {
      try {
        const payload: StoredProfile = {
          consentAt: new Date().toISOString(),
          consentVersion: CONSENT_VERSION,
          profile,
          stage,
          revenue,
          employee,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        setSaved(true);
      } catch {
        // 저장이 막힌 브라우저에서는 조건이 남지 않는다.
      }
    }, 400);
    return () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, [hydrated, consent, profile, stage, revenue, employee]);

  function clearStored() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 무시
    }
    setConsent(false);
    setSaved(false);
  }

  async function enableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotify("unsupported");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotify(permission === "granted" ? "granted" : permission === "denied" ? "denied" : "idle");
      if (permission === "granted") {
        new Notification("지원금365 알림을 켰어요", {
          body: "브라우저 알림이 켜졌습니다. 새 공고는 카카오 알림톡(무료)으로도 받을 수 있어요.",
          icon: "/icon-192.png",
        });
      }
    } catch {
      setNotify("denied");
    }
  }

  const topItems = match.items.slice(0, 12);

  return (
    <div className="flex flex-col gap-3">
      {/* ── 동의 게이트 ─────────────────────────────── */}
      <section className="card-toss p-5 md:p-6" aria-labelledby="consent-title">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
            <ShieldCheck aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 id="consent-title" className="text-[17px] font-extrabold text-fg">
              조건은 이 브라우저에만 저장됩니다
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              서버로 보내지 않고, 계정도 만들지 않습니다. 아래 항목에 동의하셔야 조건 저장과
              자격 계산을 진행합니다.
            </p>
          </div>
        </div>

        <dl className="mt-4 grid gap-2 rounded-2xl bg-surface-2 p-4 text-[12.5px] leading-relaxed text-muted sm:grid-cols-3">
          <div>
            <dt className="font-bold text-fg">수집 항목</dt>
            <dd className="mt-0.5">지역·사업자 유형·창업연차·연매출·상시근로자·업종</dd>
          </div>
          <div>
            <dt className="font-bold text-fg">이용 목적</dt>
            <dd className="mt-0.5">내 조건에 맞는 지원사업 자격 매칭·맞춤 알림 안내</dd>
          </div>
          <div>
            <dt className="font-bold text-fg">보유 기간</dt>
            <dd className="mt-0.5">브라우저 저장소에 보관, 직접 삭제할 때까지(최대 1년)</dd>
          </div>
        </dl>

        <label className="mt-4 flex items-start gap-2.5 text-[13.5px] leading-relaxed">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-brand"
          />
          <span>
            <strong className="font-semibold text-fg">[필수]</strong> 위 내용을 확인했고, 입력한 조건을
            이 브라우저에 저장하는 데 동의합니다.
            <Link
              href="/privacy"
              target="_blank"
              className="ml-1 underline decoration-line-strong underline-offset-2 hover:text-brand"
            >
              개인정보처리방침
            </Link>
          </span>
        </label>

        {consent && (
          <p className="mt-2 flex items-center gap-1.5 pl-6 text-[12px] text-positive">
            <Check aria-hidden className="size-3.5" />
            {saved ? "이 브라우저에 조건이 저장됐습니다." : "조건을 저장하고 있습니다…"}
          </p>
        )}
      </section>

      {/* ── 조건 입력 ───────────────────────────────── */}
      <section
        className={cn("card-toss p-5 md:p-6", !consent && "opacity-55")}
        aria-labelledby="profile-title"
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="profile-title" className="text-[17px] font-extrabold text-fg">
              내 조건 고르기
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              고르는 즉시 점수와 후보가 바뀝니다. 저장은 동의한 경우에만 됩니다.
            </p>
          </div>
        </div>

        <fieldset className="mt-5 min-w-0" disabled={!consent}>
          <legend className="mb-2 text-[13px] font-semibold text-fg">사업자 유형</legend>
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={target === option}
                onClick={() => setTarget(option)}
                className={cn(
                  "h-10 rounded-full border px-4 text-[13.5px] font-semibold transition-colors",
                  target === option
                    ? "border-brand bg-brand text-brand-fg"
                    : "border-line bg-surface text-fg hover:border-line-strong",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-fg">지역</span>
            <div className="relative">
              <select
              value={region}
              onChange={(event) => setRegion(event.target.value as Region)}
              disabled={!consent}
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 pr-10 text-[14px] font-medium outline-none focus:border-brand"
            >
              {REGIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "전국" ? "전국 (지역 제한 없음)" : option}
                </option>
              ))}
            </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-fg">창업연차</span>
            <div className="relative">
              <select
              value={stage}
              onChange={(event) => setStage(event.target.value as BusinessStage)}
              disabled={!consent}
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 pr-10 text-[14px] font-medium outline-none focus:border-brand"
            >
              {BUSINESS_STAGES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-fg">
              연매출 <span className="font-normal text-muted">(선택)</span>
            </span>
            <div className="relative">
              <select
              value={revenue}
              onChange={(event) => setRevenue(event.target.value as RevenueBand)}
              disabled={!consent}
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 pr-10 text-[14px] font-medium outline-none focus:border-brand"
            >
              {REVENUE_BANDS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value}
                </option>
              ))}
            </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-fg">
              상시근로자 <span className="font-normal text-muted">(선택)</span>
            </span>
            <div className="relative">
              <select
              value={employee}
              onChange={(event) => setEmployee(event.target.value as EmployeeBand)}
              disabled={!consent}
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 pr-10 text-[14px] font-medium outline-none focus:border-brand"
            >
              {EMPLOYEE_BANDS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.value}
                </option>
              ))}
            </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle" />
            </div>
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] font-semibold text-fg">
            업종·키워드 <span className="font-normal text-muted">(선택)</span>
          </span>
          <input
            type="text"
            value={industry}
            onChange={(event) => setIndustry(event.target.value)}
            maxLength={40}
            disabled={!consent}
            placeholder="예: 카페, 온라인 쇼핑몰, 스마트공장"
            className="h-12 w-full rounded-xl border border-transparent bg-surface-2 px-4 text-[14px] outline-none placeholder:text-subtle focus:border-brand"
          />
        </label>

        {consent && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={clearStored}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-[13px] font-semibold text-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              <Trash2 aria-hidden className="size-4" />
              저장한 조건 삭제
            </button>
            <button
              type="button"
              onClick={enableNotifications}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-surface-2 px-3.5 text-[13px] font-semibold text-fg transition-colors hover:bg-surface-3"
            >
              <BellRing aria-hidden className="size-4 text-brand" />
              {notify === "granted" ? "브라우저 알림 켜짐" : "브라우저 알림 켜기"}
            </button>
            <span className="text-[12px] text-muted">
              {notify === "denied"
                ? "브라우저에서 알림이 차단되어 있어요. 사이트 설정에서 허용해 주세요."
                : notify === "unsupported"
                  ? "이 브라우저는 웹 알림을 지원하지 않아요."
                  : "알림은 무료이며, 앱을 닫아도 오는 알림은 카카오 알림톡으로 준비 중이에요."}
            </span>
          </div>
        )}
      </section>

      {/* ── 결과 ───────────────────────────────────── */}
      <section className="card-toss p-5 md:p-6" aria-labelledby="result-title" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1 text-[11.5px] font-extrabold tracking-[0.12em] text-brand-strong">
              <Sparkles aria-hidden className="size-3.5" />
              자격 매칭 레이더
            </p>
            <h2 id="result-title" className="mt-1.5 text-[20px] font-extrabold text-fg md:text-[22px]">
              {consent
                ? `지원 가능성 높은 공고 ${match.likely}건`
                : "동의하면 결과가 바로 나옵니다"}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {consent
                ? `확인한 공고 ${match.evaluated.toLocaleString("ko-KR")}건 · 조건 확인 필요 ${match.check}건 · 지역 불일치 ${match.out}건`
                : "입력한 조건은 브라우저 밖으로 나가지 않습니다."}
            </p>
            {consent && topItems.length > 0 && (
              <p className="mt-1.5 text-[13.5px] leading-snug font-bold text-brand-strong">
                숨은 환급금·지원금 [?][?][?]만 원 — 아래 공고에서 내 몫을 확인하세요.
              </p>
            )}
          </div>
          <Link
            href="/?sort=deadline#programs"
            className="inline-flex items-center gap-0.5 text-[13px] font-bold text-brand-strong hover:underline"
          >
            전체 공고
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>

        {!consent ? (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-surface-2 px-4 py-3.5 text-[13px] leading-relaxed text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
            위 동의 항목을 체크하면 지역·창업연차·매출·고용 조건이 지금 수집된 공고와
            자동으로 비교됩니다. 점수는 참고용이며, 최종 자격은 공고문 원문으로 확인해 주세요.
          </p>
        ) : topItems.length === 0 ? (
          <p className="mt-5 rounded-2xl bg-surface-2 px-4 py-3.5 text-[13px] text-muted">
            지금 조건에 맞는 공고가 없어요. 지역을 넓히거나 업종 키워드를 지워 보세요.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col">
            {topItems.map((item) => {
              const badge = verdictLabel(item.verdict);
              return (
                <li key={item.program.id} className="border-b border-line py-4 last:border-b-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={cn(
                          "inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-bold",
                          badge.tone,
                        )}
                      >
                        {badge.text}
                      </span>
                      <h3 className="mt-1.5 text-[15px] leading-[1.45] font-bold tracking-[-0.02em] text-fg">
                        <Link href={`/programs/${item.program.id}`} className="hover:underline">
                          {item.program.title}
                        </Link>
                      </h3>
                      <p className="mt-0.5 text-[12.5px] text-muted">
                        {item.program.organization} · {item.program.regions.join("·")} · 마감{" "}
                        {formatShortDate(item.program.applyEnd)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[19px] leading-none font-extrabold text-brand-strong tabular-nums">
                        {item.score}
                        <span className="text-[12px] font-bold text-muted">점</span>
                      </p>
                      <p className="mt-1 text-[11px] text-subtle">자격 매칭 점수</p>
                    </div>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.max(6, item.score)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.reasons.slice(0, 4).map((reason) => (
                      <span
                        key={`${item.program.id}-${reason.code}`}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px]",
                          reason.state === "ok"
                            ? "bg-positive/12 text-positive"
                            : reason.state === "warn"
                              ? "bg-danger/10 text-danger"
                              : "bg-surface-2 text-muted",
                        )}
                      >
                        {reason.state === "ok" ? (
                          <Check aria-hidden className="size-3" strokeWidth={3} />
                        ) : (
                          <Info aria-hidden className="size-3" />
                        )}
                        {reason.label}
                      </span>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2 rounded-2xl bg-surface-2 px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
          <p className="flex items-start gap-1.5">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
            점수는 공고 제목·요약·해시태그에서 확인한 조건을 비교한 참고값입니다. 세부 자격(업종
            코드, 매출 기준, 지원 제외 업종 등)은 각 공고문 원문을 꼭 확인하세요.
          </p>
          <Link
            href="/#alert"
            className="inline-flex items-center gap-1 font-bold text-brand-strong hover:underline"
          >
            이름·전화번호만 남기고 웹 푸시로 받기(무료)
            <ChevronRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </section>

      {notify === "granted" && (
        <p className="flex items-center gap-1.5 px-1 text-[12px] text-positive">
          <Loader2 aria-hidden className="hidden" />
          이 브라우저에서 알림 권한이 허용되어 있습니다.
        </p>
      )}
    </div>
  );
}
