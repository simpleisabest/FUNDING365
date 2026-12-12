"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import qrcode from "qrcode-generator";
import { siteConfig } from "@/lib/site";

/**
 * 최상단 우측 원형 공유 버튼 — 2026-12-12 대표님 확정 공통 규칙.
 *
 * - 공유 주소는 항상 서비스 루트(https://fund.bizaito.com)다. 지금 보고 있는 하위 경로가 아니다.
 * - 복사 문구는 #·* 같은 마크다운 기호가 붙지 않는 순수 텍스트다.
 * - QR 코드를 함께 띄워 옆 사람이 바로 스캔해 들어올 수 있게 한다.
 * - PWA로 설치하면 주소창이 없어지므로 이 버튼이 유일한 공유 경로가 된다.
 */
const SHARE_URL = `${siteConfig.url.replace(/\/$/, "")}/`;
const SHARE_TEXT = `${siteConfig.name} — 몰라서 못 받는 지원금 0원, 내 자격에 맞는 지원금을 한눈에\n${SHARE_URL}`;

function legacyCopy(text: string) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } finally {
    document.body.removeChild(area);
  }
}

export function ShareButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const qr = useMemo(() => {
    const code = qrcode(0, "M");
    code.addData(SHARE_URL);
    code.make();
    return code.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: siteConfig.name, text: SHARE_TEXT, url: SHARE_URL });
        return;
      } catch {
        /* 취소했으면 QR·복사 창을 연다 */
      }
    }
    setCopied(false);
    setOpen(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(SHARE_TEXT);
    } catch {
      legacyCopy(SHARE_TEXT);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <>
      <button
        type="button"
        onClick={share}
        aria-label="공유 · QR 코드"
        aria-haspopup="dialog"
        className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-fg transition-colors hover:border-brand hover:text-brand-strong"
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8.1 10.9l7.8-4.2" />
          <path d="M8.1 13.1l7.8 4.2" />
          <circle cx="5.4" cy="12" r="2.6" fill="currentColor" stroke="none" />
          <circle cx="18.4" cy="5.6" r="2.6" fill="currentColor" stroke="none" />
          <circle cx="18.4" cy="18.4" r="2.6" fill="currentColor" stroke="none" />
        </svg>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0F172A]/60 p-4 sm:items-center"
              role="dialog"
              aria-modal="true"
              aria-label="공유와 QR 코드"
              onClick={() => setOpen(false)}
            >
              <div
                className="max-h-[calc(100dvh-32px)] w-full max-w-[420px] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11.5px] font-extrabold tracking-[0.18em] text-[#6B7684]">SHARE</p>
                    <h2 className="mt-1 text-[23px] font-black tracking-[-0.04em] text-[#0F172A]">지원금365 공유하기</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="닫기"
                    className="grid size-10 place-items-center rounded-full border border-[#E5E8EB] text-[#4E5968] hover:text-[#0F172A]"
                  >
                    ✕
                  </button>
                </div>

                <div
                  className="mx-auto mt-5 w-[210px] rounded-2xl border border-[#E5E8EB] bg-white p-3 [&_svg]:h-full [&_svg]:w-full"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: qr }}
                />
                <p className="mt-3 text-center text-[14px] font-semibold text-[#4E5968]">카메라로 스캔하면 바로 열립니다</p>

                <p className="mt-4 break-all rounded-xl bg-[#F2F4F6] px-3 py-2.5 text-center text-[13px] font-semibold text-[#4E5968]">
                  {SHARE_URL}
                </p>

                <div className="mt-4 grid gap-2">
                  <button
                    type="button"
                    onClick={copy}
                    className="inline-flex h-14 items-center justify-center rounded-[18px] bg-[#1B64DA] text-[17px] font-extrabold text-white shadow-[0_5px_0_#123F8B] transition-[transform,box-shadow] active:translate-y-[3px] active:shadow-[0_2px_0_#123F8B]"
                  >
                    {copied ? "복사되었습니다" : "링크와 소개 복사"}
                  </button>
                  <a
                    href={`https://story.kakao.com/share?url=${encodeURIComponent(SHARE_URL)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center rounded-[18px] bg-[#F2F4F6] text-[15px] font-bold text-[#191F28] hover:bg-[#E8EBEE]"
                  >
                    카카오스토리로 공유
                  </a>
                </div>
                <p className="mt-3 text-center text-[12px] leading-relaxed text-[#6B7684]">
                  복사 문구에는 #, * 같은 기호가 붙지 않습니다.
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
