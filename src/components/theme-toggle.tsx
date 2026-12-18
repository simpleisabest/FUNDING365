"use client";

import { Moon, Sun } from "lucide-react";

/**
 * 라이트/다크 토글.
 *
 * 사이트의 기본은 라이트다. OS 다크 모드여도 자동으로 바뀌지 않고,
 * 사용자가 이 버튼으로 켠 경우에만 .dark 가 붙는다(저장됨).
 * 아이콘은 CSS(`dark:` 변형)로 바꾸고 상태는 DOM 클래스에서 읽는다.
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
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-fg"
    >
      <Moon aria-hidden className="size-[18px] dark:hidden" strokeWidth={2} />
      <Sun aria-hidden className="hidden size-[18px] dark:block" strokeWidth={2} />
    </button>
  );
}
