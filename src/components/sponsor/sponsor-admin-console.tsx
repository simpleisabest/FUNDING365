"use client";

import { useState } from "react";

import type { AdminSlotGroup } from "@/lib/sponsor/service";
import type { AuctionRound } from "@/lib/sponsor/engine";
import { formatKstDateTime, formatKrw, monthLabel, phaseLabel } from "@/lib/sponsor/engine";

type Props = {
  groups: readonly AdminSlotGroup[];
  round: AuctionRound;
  storage: "postgres" | "memory";
  emailConfigured: boolean;
};

const button =
  "inline-flex h-9 items-center justify-center rounded-md border border-line bg-surface px-3 text-[12.5px] font-semibold text-fg disabled:opacity-55";
const buttonPrimary =
  "inline-flex h-9 items-center justify-center rounded-md bg-brand px-3 text-[12.5px] font-semibold text-brand-fg disabled:opacity-55";

export function SponsorAdminConsole({ groups, round, storage, emailConfigured }: Props) {
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function act(key: string, body: Record<string, unknown>) {
    setPending(key);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/sponsor", {
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? (response.ok ? "처리했습니다." : "처리하지 못했습니다."));
      if (response.ok) window.setTimeout(() => window.location.reload(), 600);
    } catch {
      setMessage("네트워크 오류로 처리하지 못했습니다.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-lg border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold tracking-[0.04em] text-accent-strong">SPONSOR ADMIN</p>
            <h1 className="mt-1 text-[22px] font-extrabold text-fg">월간 스폰서 입찰 관리</h1>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              저장소: {storage === "postgres" ? "Postgres(영구)" : "메모리(미리보기 · 재시작 시 사라짐)"} · 알림 메일:{" "}
              {emailConfigured ? "발송 가능" : "미설정(queued 기록)"} · 현재 회차 {monthLabel(round.month)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={button} disabled={pending !== null} onClick={() => act("settle", { action: "settle" })} type="button">
              마감 정산 실행
            </button>
            <button
              className={button}
              onClick={async () => {
                await fetch("/api/admin/sponsor/login", { method: "DELETE" });
                window.location.reload();
              }}
              type="button"
            >
              로그아웃
            </button>
          </div>
        </div>
        {message ? <p className="mt-3 rounded-md bg-surface-2 p-3 text-[12.5px] text-muted">{message}</p> : null}
      </section>

      {groups.length === 0 ? (
        <section className="rounded-lg border border-line bg-surface p-5 shadow-card">
          <p className="text-[13px] text-muted">
            아직 입찰 기록이 없습니다. 사이트의 /sponsor 화면에서 입찰이 들어오면 여기에 표시됩니다.
          </p>
        </section>
      ) : null}

      {groups.map((group) => {
        const key = `${group.slot.id}:${group.month}`;
        return (
          <section className="rounded-lg border border-line bg-surface p-5 shadow-card" key={key}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-fg">
                  {group.slot.name} · {monthLabel(group.month)}
                </h2>
                <p className="mt-1 text-[12px] text-muted">
                  {phaseLabel(group.board.phase)} · 최저 {formatKrw(group.slot.reservePriceKrw)} · 1위{" "}
                  {group.board.highestBidKrw === null ? "없음" : formatKrw(group.board.highestBidKrw)} · 참여{" "}
                  {group.board.bidderCount}곳 · 마감 {formatKstDateTime(group.board.closesAt)}
                </p>
              </div>
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = new FormData(event.currentTarget).get("reserve");
                  void act(`${key}:reserve`, {
                    action: "set_reserve",
                    enabled: true,
                    reservePriceKrw: Number(value),
                    slotId: group.slot.id,
                  });
                }}
              >
                <label className="text-[11px] font-semibold text-muted">
                  월 최저 입찰가
                  <input
                    className="mt-1 block h-9 w-28 rounded-md border border-line bg-surface px-2 text-[13px] text-fg"
                    defaultValue={group.slot.reservePriceKrw}
                    min={0}
                    name="reserve"
                    step={10000}
                    type="number"
                  />
                </label>
                <button className={button} disabled={pending !== null} type="submit">
                  저장
                </button>
              </form>
            </div>

            {group.award ? (
              <div className="mt-3 rounded-md border border-brand/25 bg-brand-soft/60 p-3">
                <p className="text-[13px] font-semibold text-fg">
                  현재 수상 기록: {group.award.rank}순위 · {group.award.status} · 결제 기한{" "}
                  {formatKstDateTime(group.award.paymentDueAt)}
                  {group.award.note ? ` · ${group.award.note}` : ""}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    className={button}
                    disabled={pending !== null}
                    onClick={() =>
                      act(`${key}:paid`, { action: "mark_paid", awardId: group.award?.id, month: group.month, slotId: group.slot.id })
                    }
                    type="button"
                  >
                    결제 확인
                  </button>
                  <button
                    className={buttonPrimary}
                    disabled={pending !== null}
                    onClick={() =>
                      act(`${key}:approve`, { action: "approve", awardId: group.award?.id, month: group.month, slotId: group.slot.id })
                    }
                    type="button"
                  >
                    검수 승인
                  </button>
                  <button
                    className={button}
                    disabled={pending !== null}
                    onClick={() => {
                      const note = window.prompt("거절 사유(광고주에게는 표시되지 않고 관리 기록에만 남습니다)") ?? undefined;
                      void act(`${key}:reject`, {
                        action: "reject",
                        awardId: group.award?.id,
                        month: group.month,
                        note,
                        slotId: group.slot.id,
                      });
                    }}
                    type="button"
                  >
                    검수 거절 · 차순위 승계
                  </button>
                </div>
              </div>
            ) : null}

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[12px]">
                <thead className="text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">입찰가</th>
                    <th className="py-2 pr-3 font-semibold">상호</th>
                    <th className="py-2 pr-3 font-semibold">담당자</th>
                    <th className="py-2 pr-3 font-semibold">연락처</th>
                    <th className="py-2 pr-3 font-semibold">이메일</th>
                    <th className="py-2 pr-3 font-semibold">업종</th>
                    <th className="py-2 pr-3 font-semibold">검수</th>
                    <th className="py-2 pr-3 font-semibold">상태</th>
                    <th className="py-2 font-semibold">접수</th>
                  </tr>
                </thead>
                <tbody>
                  {[...group.bids]
                    .sort((left, right) => right.amountKrw - left.amountKrw)
                    .map((bid) => (
                      <tr className="border-t border-line align-top" key={bid.id}>
                        <td className="py-2 pr-3 font-bold tabular-nums text-fg">{formatKrw(bid.amountKrw)}</td>
                        <td className="py-2 pr-3">{bid.businessName}</td>
                        <td className="py-2 pr-3">{bid.managerName}</td>
                        <td className="py-2 pr-3">{bid.phone}</td>
                        <td className="py-2 pr-3 break-all">{bid.email}</td>
                        <td className="py-2 pr-3">{bid.industry}</td>
                        <td className="py-2 pr-3">
                          <span
                            className={
                              bid.screening.result === "BLOCK"
                                ? "font-bold text-danger"
                                : bid.screening.result === "REVIEW"
                                  ? "font-bold text-warning"
                                  : ""
                            }
                          >
                            {bid.screening.result}
                          </span>
                        </td>
                        <td className="py-2 pr-3">{bid.status}</td>
                        <td className="py-2 text-muted">{formatKstDateTime(bid.createdAt)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <p className="text-[11px] leading-relaxed text-muted">
        이 화면은 검색엔진에 노출되지 않습니다. 링크를 아는 사람만 열 수 있지만, 실제 보호는 SPONSOR_ADMIN_TOKEN
        로그인 쿠키가 담당합니다.
      </p>
    </div>
  );
}
