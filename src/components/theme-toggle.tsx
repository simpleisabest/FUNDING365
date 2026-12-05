"use client";

import { Moon, Sun } from "lucide-react";

/**
 * 라이트/다크 토글.
 * 아이콘은 CSS(`dark:` 변형)로 바꾸고, 상태는 DOM 클래스에서 직접 읽는다.
 * React 상태로 테마를 들고 있으면 첫 페인트 전에 확정된 값과 어긋나
 * 하이드레이션 불일치가 생기기 때문이다.
 */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    root.dataset.theme = next;
    root.style.colorScheme = next;
    try {
      localStorage.setItem("f365-theme", next);
    } catch {
      // 저장이 막힌 환경에서도 이번 화면에는 적용된다.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="다크 모드와 라이트 모드 전환"
      title="다크 모드 / 라이트 모드"
      className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-fg"
    >
      <Moon aria-hidden className="size-[18px] dark:hidden" strokeWidth={2} />
      <Sun aria-hidden className="hidden size-[18px] dark:block" strokeWidth={2} />
    </button>
  );
}
