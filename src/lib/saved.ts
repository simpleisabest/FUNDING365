"use client";

import { useSyncExternalStore } from "react";

/**
 * 저장(별표) 목록은 브라우저에만 둔다. 서버·계정과 무관하다.
 *
 * React 상태 대신 외부 저장소(localStorage)를 useSyncExternalStore로 구독해,
 * 여러 카드·탭·페이지가 같은 값을 즉시 공유하고 SSR 하이드레이션도 안전하다.
 */
const STORAGE_KEY = "f365-saved";
const CHANGE_EVENT = "f365-saved-change";

function parse(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function snapshot(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function useSavedIds(): string[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return parse(raw);
}

export function toggleSaved(programId: string) {
  const current = parse(snapshot());
  const next = current.includes(programId)
    ? current.filter((id) => id !== programId)
    : [...current, programId];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // 저장이 막힌 브라우저에서는 아무 일도 하지 않는다.
  }
}
