"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * 우측 상단 원형 공유 버튼.
 *
 * - 대표님 표준(2026-12-12): 모든 사이트 최상단 우측에 동그란 공유 버튼.
 * - 주소는 현재 하위 경로가 아니라 항상 서비스 루트(https://fund.bizaito.com/)로 보낸다.
 * - 휴대폰에서는 OS 공유 시트(navigator.share)를, 없으면 주소 복사로 떨어진다.
 */
export function ShareButton() {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function flash() {
    setDone(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1800);
  }

  async function share() {
    const url = "https://fund.bizaito.com/";
    const payload = {
      title: "숨은 환급금·지원금 [?][?][?]만 원 — 지원금365",
      text: "내 자격에 딱 맞는 정부 지원금, 회원가입 없이 30초 만에 확인하고 마감 전 알림 받으세요. (금액은 공고·자격에 따라 달라요)",
      url,
    };
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share(payload);
        return;
      } catch {
        // 사용자가 취소했거나 막힌 경우 복사로 대신한다.
      }
    }
    try {
      await navigator.clipboard.writeText(`${payload.title}\n${payload.text}\n${url}`);
      flash();
    } catch {
      window.prompt("아래 주소를 복사해 주세요.", url);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={share}
        aria-label="이 페이지 공유"
        title="공유"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-fg"
      >
        {done ? <Check aria-hidden className="size-[18px]" strokeWidth={2} /> : <Share2 aria-hidden className="size-[18px]" strokeWidth={2} />}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {done ? "주소와 소개 글이 복사되었습니다." : ""}
      </span>
      {done ? (
        <span className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-fg px-4 py-2 text-[13px] font-semibold text-bg shadow-lg">
          주소와 소개 글을 복사했습니다
        </span>
      ) : null}
    </>
  );
}
