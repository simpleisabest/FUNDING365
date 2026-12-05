"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { SponsorBoard, MyBidView } from "@/lib/sponsor/engine";
import { formatKrw, formatRemaining, monthLabel, phaseLabel } from "@/lib/sponsor/engine";
import type { SponsorSlot } from "@/lib/sponsor/contracts";

/**
 * 입찰 현황판 + 입찰서.
 *
 * - 현황은 30초마다 서버에서 다시 읽는다(websocket 없이 비용 0원).
 * - 남은 시간은 브라우저에서 1초마다 줄여 그린다. 처음 값은 서버 시각을 기준으로 받는다.
 * - 입찰자 키는 이 브라우저에만 저장한다(로그인 없이 "내 입찰"을 찾기 위한 무작위 값).
 */

type Props = {
  slot: SponsorSlot;
  initialBoard: SponsorBoard;
  initialMy: MyBidView;
  initialServerNow: string;
  durable: boolean;
};

type FieldError = { field: string; message: string };

const fieldList = [
  { id: "amountKrw", label: "입찰 금액(원, 부가세 별도)", type: "number", placeholder: "예: 150000", autoComplete: "off" },
  { id: "businessName", label: "사업자명(상호)", type: "text", placeholder: "예: 가나다 세무회계", autoComplete: "organization" },
  { id: "managerName", label: "담당자 이름", type: "text", placeholder: "예: 홍길동", autoComplete: "name" },
  { id: "phone", label: "연락처", type: "tel", placeholder: "010-0000-0000", autoComplete: "tel" },
  { id: "email", label: "알림 받을 이메일", type: "email", placeholder: "you@company.com", autoComplete: "email" },
  { id: "landingUrl", label: "랜딩 페이지 주소", type: "url", placeholder: "https://", autoComplete: "url" },
  { id: "industry", label: "업종", type: "text", placeholder: "예: 세무·회계 서비스", autoComplete: "off" },
] as const;

function storageKey(slotId: string) {
  return `funding365:sponsor-bidder:${slotId}`;
}

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const inputClass =
  "min-h-10 rounded-md border border-line bg-surface px-3 py-2 text-[14px] text-fg outline-none focus:border-focus";

export function SponsorLive({ slot, initialBoard, initialMy, initialServerNow, durable }: Props) {
  const [board, setBoard] = useState(initialBoard);
  const [my, setMy] = useState(initialMy);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const offsetRef = useRef(0);
  const storedKey = useSyncExternalStore(
    subscribeStorage,
    () => window.localStorage.getItem(storageKey(slot.id)),
    () => null,
  );
  const bidderKey = submittedKey ?? storedKey;
  const [errors, setErrors] = useState<readonly FieldError[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    offsetRef.current = Date.parse(initialServerNow) - Date.now();
    const tick = () => setNowMs(Date.now() + offsetRef.current);
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [initialServerNow]);

  const refresh = useCallback(async () => {
    if (!durable) return;
    try {
      const query = new URLSearchParams({ slot: slot.id });
      const key = window.localStorage.getItem(storageKey(slot.id));
      if (key) query.set("bidder", key);
      const response = await fetch(`/api/sponsor/status?${query.toString()}`, { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { board: SponsorBoard; my: MyBidView; serverNow: string };
      setBoard(data.board);
      setMy(data.my);
      if (data.serverNow) offsetRef.current = Date.parse(data.serverNow) - Date.now();
    } catch {
      // 다음 주기에 다시 시도한다. 화면의 기존 값은 유지한다.
    }
  }, [durable, slot.id]);

  useEffect(() => {
    const kick = window.setTimeout(() => {
      void refresh();
    }, 50);
    const timer = window.setInterval(() => {
      void refresh();
    }, 30_000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const remainingMs = nowMs === 0 ? null : Date.parse(board.closesAt) - nowMs;
  const closed = remainingMs !== null && remainingMs <= 0;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!durable) {
      setNotice("지금은 입찰 저장소가 연결되기 전이라 접수할 수 없습니다. 아래 문의 메일로 연락 주세요.");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const body: Record<string, unknown> = {
      amountKrw: Number(data.get("amountKrw")),
      bidderKey: window.localStorage.getItem(storageKey(slot.id)) ?? undefined,
      businessName: String(data.get("businessName") ?? ""),
      email: String(data.get("email") ?? ""),
      industry: String(data.get("industry") ?? ""),
      landingUrl: String(data.get("landingUrl") ?? ""),
      managerName: String(data.get("managerName") ?? ""),
      phone: String(data.get("phone") ?? ""),
      slotId: slot.id,
      termsAccepted: data.get("termsAccepted") === "on",
    };

    setSubmitting(true);
    setErrors([]);
    setNotice(null);
    try {
      const response = await fetch("/api/sponsor/bids", {
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const result = (await response.json()) as {
        board?: SponsorBoard;
        my?: MyBidView;
        bid?: { bidderKey: string };
        message?: string;
        errors?: FieldError[];
      };
      if (!response.ok || !result.board || !result.my) {
        setErrors(result.errors ?? []);
        setNotice(result.message ?? "입찰을 접수하지 못했습니다.");
        return;
      }
      setBoard(result.board);
      setMy(result.my);
      if (result.bid?.bidderKey) {
        window.localStorage.setItem(storageKey(slot.id), result.bid.bidderKey);
        setSubmittedKey(result.bid.bidderKey);
      }
      setNotice("입찰을 접수했습니다. 추월되면 이메일로 알려 드립니다.");
      form.reset();
    } catch {
      setNotice("네트워크 오류로 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  const nextMinimum = Math.max(board.minimumBidKrw, board.reservePriceKrw);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr] lg:items-start">
      <section aria-label="입찰 현황" className="rounded-lg border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] font-bold tracking-[0.04em] text-accent-strong">{monthLabel(board.month)} 게재분</p>
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-brand">{phaseLabel(board.phase)}</span>
        </div>

        <dl className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface-2/60 p-4">
            <dt className="text-[12px] font-semibold text-muted">현재 1위 입찰가</dt>
            <dd className="mt-1 text-[24px] leading-tight font-extrabold tabular-nums text-fg">
              {board.highestBidKrw === null ? "입찰 없음" : formatKrw(board.highestBidKrw)}
            </dd>
            <p className="mt-1 text-[11.5px] text-muted">
              최저 입찰가 {formatKrw(board.reservePriceKrw)} · 다음 최소 {formatKrw(nextMinimum)}
            </p>
          </div>
          <div className="rounded-md border border-line bg-surface-2/60 p-4">
            <dt className="text-[12px] font-semibold text-muted">입찰 마감까지</dt>
            <dd aria-live="polite" className="mt-1 text-[24px] leading-tight font-extrabold tabular-nums text-fg">
              {remainingMs === null ? "—" : closed ? "마감" : formatRemaining(remainingMs)}
            </dd>
            <p className="mt-1 text-[11.5px] text-muted">참여 광고주 {board.bidderCount}곳 · 업체명 비공개</p>
          </div>
        </dl>

        <div className="mt-4 rounded-md border border-line p-4">
          <p className="text-[12px] font-semibold text-muted">내 입찰</p>
          {my.hasBid ? (
            <p className="mt-1 text-[14px] font-semibold text-fg">
              {formatKrw(my.amountKrw ?? 0)} · 현재 {my.rank}위{" "}
              {my.outbid ? (
                <span className="ml-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning">1위에 밀렸습니다</span>
              ) : (
                <span className="ml-1 rounded-full bg-positive/15 px-2 py-0.5 text-[11px] font-bold text-positive">1위</span>
              )}
            </p>
          ) : (
            <p className="mt-1 text-[13.5px] text-muted">
              아직 이 자리에 입찰하지 않았습니다. 최소 {formatKrw(nextMinimum)}부터 넣을 수 있습니다.
            </p>
          )}
          {bidderKey ? (
            <p className="mt-2 text-[11px] text-muted">내 입찰은 이 브라우저에만 연결되어 있습니다. 다른 기기에서는 보이지 않습니다.</p>
          ) : null}
        </div>

        {board.phase === "HOUSE" || board.highestBidKrw === null ? (
          <div className="mt-4 rounded-md border border-dashed border-line-strong bg-surface-2/50 p-4">
            <p className="text-[11px] font-bold tracking-[0.04em] text-muted">{board.houseAd.label}</p>
            <p className="mt-1 text-[14px] font-bold text-fg">{board.houseAd.title}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{board.houseAd.body}</p>
            <p className="mt-2 text-[11px] text-muted">
              유효 입찰이 없으면 이 자리는 운영사 자체 안내로 채워집니다.
              {board.houseAd.affiliate ? " 제휴(추천) 링크입니다." : ""}
            </p>
          </div>
        ) : null}

        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          금액과 순위만 공개합니다. 다른 광고주의 상호·연락처는 공개하지 않습니다. 마감 후 1위 광고주가 기한 안에
          결제하지 않으면 다음 순위 광고주에게 자리가 넘어갑니다.
        </p>
      </section>

      <section aria-label="입찰서" className="rounded-lg border border-line bg-surface p-5 shadow-card">
        <h2 className="text-[17px] font-bold text-fg">이 자리에 입찰하기</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          1개월 계약입니다. 입찰은 청약의 유인이며, 계약은 운영자의 업종 검수와 결제 확인 후에 성립합니다.
        </p>

        {!durable ? (
          <p className="mt-4 rounded-md border border-warning/30 bg-warning/10 p-3 text-[12.5px] leading-relaxed text-warning">
            지금은 미리보기 모드입니다. 입찰 저장소(Postgres)가 연결되면 이 화면에서 바로 접수됩니다. 그 전에는
            simpleisabest@gmail.com 으로 문의해 주세요.
          </p>
        ) : null}

        <form className="mt-4 grid gap-3" onSubmit={submit}>
          {fieldList.map((field) => (
            <label className="grid gap-1 text-[13.5px]" key={field.id}>
              <span className="font-semibold text-fg">{field.label}</span>
              <input
                autoComplete={field.autoComplete}
                className={inputClass}
                disabled={!durable || submitting || closed}
                min={field.id === "amountKrw" ? nextMinimum : undefined}
                name={field.id}
                placeholder={field.placeholder}
                required
                step={field.id === "amountKrw" ? 1000 : undefined}
                type={field.type}
              />
              {errors
                .filter((error) => error.field === field.id)
                .map((error) => (
                  <span className="text-[12px] text-danger" key={error.message}>
                    {error.message}
                  </span>
                ))}
            </label>
          ))}

          <label className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
            <input className="mt-0.5" disabled={!durable || submitting || closed} name="termsAccepted" required type="checkbox" />
            <span>
              <Link className="font-semibold text-accent-strong underline" href="/sponsor#terms">
                월간 스폰서 슬롯 배정 약관
              </Link>
              과 광고 표시(대가성) 고지에 동의합니다. 부가세는 별도입니다.
            </span>
          </label>

          <button
            className="inline-flex h-11 items-center justify-center rounded-md bg-brand px-4 text-[14px] font-semibold text-brand-fg disabled:opacity-55"
            disabled={!durable || submitting || closed}
            type="submit"
          >
            {submitting ? "접수 중…" : closed ? "이번 회차 마감" : `${formatKrw(nextMinimum)}부터 입찰`}
          </button>
        </form>

        {notice ? <p className="mt-3 rounded-md bg-surface-2 p-3 text-[12.5px] leading-relaxed text-muted">{notice}</p> : null}
        {errors.length > 0 && notice === null ? (
          <p className="mt-3 text-[12px] text-danger">입력한 내용을 확인해 주세요.</p>
        ) : null}
      </section>
    </div>
  );
}
