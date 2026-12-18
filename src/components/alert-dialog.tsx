"use client";

import { useRef } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { QuickAlertForm } from "@/components/quick-alert-form";
import { cn } from "@/lib/cn";

/**
 * 간편 알림 신청 모달 (성명 + 휴대폰 번호 두 칸).
 * 네이티브 <dialog>를 써서 ESC 닫기·포커스 가둠·배경 비활성을 브라우저에 맡긴다.
 * 모바일에서는 하단 시트로 올라온다.
 */
export function AlertDialog({
  source,
  label = "알림 받기",
  variant = "header",
}: {
  source: string;
  label?: string;
  variant?: "header" | "text";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function open() {
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={cn(
          variant === "header"
            ? "inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-brand px-3 text-[12.5px] font-bold text-brand-fg transition-colors hover:bg-brand-strong active:scale-[0.98] sm:gap-1.5 sm:px-3.5 sm:text-[13px]"
            : "inline-flex items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-2",
        )}
      >
        <Bell aria-hidden className="size-4" />
        <span className={variant === "header" ? "hidden sm:inline" : undefined}>{label}</span>
        {variant === "header" && <span className="sm:hidden">알림</span>}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="alert-dialog-title"
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(calc(100%-1.5rem),480px)] rounded-3xl border-0 bg-surface p-0 text-fg shadow-lift backdrop:bg-black/55 backdrop:backdrop-blur-[2px] max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:m-0 max-sm:w-full max-sm:max-h-[94dvh] max-sm:rounded-t-3xl max-sm:rounded-b-none"
      >
        <div className="flex max-h-[92dvh] flex-col max-sm:max-h-[94dvh]">
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 id="alert-dialog-title" className="text-[18px] font-extrabold tracking-[-0.01em]">
                회원가입 없이 간편 알림
              </h2>
              <p className="mt-0.5 text-[13.5px] text-muted">
                성명·휴대폰 번호 두 칸이면 끝. 새 지원금이 뜨면 웹 푸시로 먼저 알려드려요.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="알림 신청 창 닫기"
              className="-mt-1 -mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-surface-2 hover:text-fg"
            >
              <X aria-hidden className="size-4.5" />
            </button>
          </header>

          <div className="overflow-y-auto px-5 py-5">
            <QuickAlertForm formId={`dialog-${source}`} source={source} />
            <p className="mt-4 border-t border-line pt-3 text-center text-[13px] text-muted">
              지역·대상·업종까지 골라 받고 싶다면{" "}
              <Link href="/#alert-detail" onClick={close} className="font-bold text-brand-strong underline underline-offset-2">
                조건 맞춤 알림
              </Link>
              으로 이어서 신청할 수 있어요.
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
