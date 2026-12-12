"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * 자가진단 화면 공통 조각 (소비자용 흰 바탕 · 큰 글씨 · 입체 버튼).
 * 2026-12-12 대표님 디자인 지시: 100% 순백, 17~18px 본문, 회색 박스 남발 금지, AI 표기는 남색.
 */

export function MoneyField({
  label,
  value,
  onChange,
  placeholder = "0",
  unit = "원",
  hint,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  unit?: string;
  hint?: string;
}) {
  const id = useId();
  // 숫자는 세 자리마다 쉼표를 넣어 크게 보여 준다(50·60대 사용자 가독성).
  const display = value === "" ? "" : Number(value).toLocaleString("ko-KR");
  return (
    <label htmlFor={id} className="block">
      <span className="text-[15.5px] font-bold text-[#191F28]">{label}</span>
      <span className="mt-1.5 flex items-center gap-2 rounded-2xl border-2 border-[#E5E8EB] bg-white px-4 py-3 focus-within:border-[#1B64DA]">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={display}
          placeholder={placeholder}
          onChange={(event) => {
            const digits = event.target.value.replace(/[^0-9]/g, "").slice(0, 12);
            onChange(digits);
          }}
          className="w-full min-w-0 bg-transparent text-[19px] font-extrabold tracking-[-0.02em] text-[#0F172A] tabular-nums outline-none placeholder:font-semibold placeholder:text-[#B0B8C1]"
        />
        <span className="shrink-0 text-[15px] font-bold text-[#6B7684]">{unit}</span>
      </span>
      {hint ? <span className="mt-1 block text-[13px] leading-relaxed text-[#6B7684]">{hint}</span> : null}
    </label>
  );
}

export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  hint?: string;
}) {
  return (
    <div>
      {label ? <p className="text-[15.5px] font-bold text-[#191F28]">{label}</p> : null}
      <div className={cn("flex flex-wrap gap-2", label ? "mt-2" : "")} role="group" aria-label={label}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "h-12 rounded-2xl border-2 px-4 text-[15.5px] font-extrabold transition-colors",
                active
                  ? "border-[#1B64DA] bg-[#E8F3FF] text-[#0F3F92]"
                  : "border-[#E5E8EB] bg-white text-[#4E5968] hover:border-[#C9D2DC]",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hint ? <p className="mt-2 text-[13px] leading-relaxed text-[#6B7684]">{hint}</p> : null}
    </div>
  );
}

export function CheckRow({
  checked,
  onToggle,
  label,
  hint,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3.5 transition-colors",
        checked ? "border-[#0F172A] bg-[#F4F7FB]" : "border-[#EDF0F3] bg-white hover:border-[#D8DEE6]",
      )}
    >
      <input type="checkbox" checked={checked} onChange={onToggle} className="mt-0.5 size-5 shrink-0 accent-[#1B64DA]" />
      <span>
        <span className="block text-[16.5px] font-bold leading-snug text-[#191F28]">{label}</span>
        {hint ? <span className="mt-0.5 block text-[13.5px] leading-relaxed text-[#6B7684]">{hint}</span> : null}
      </span>
    </label>
  );
}

export function ResultPanel({
  children,
  tone = "navy",
}: {
  children: ReactNode;
  tone?: "navy" | "blue" | "warn";
}) {
  const styles =
    tone === "blue"
      ? "border-[#BAD4F7] bg-[#F3F8FF]"
      : tone === "warn"
        ? "border-[#F3D9B0] bg-[#FFF9F0]"
        : "border-[#DDE4EC] bg-[#F7F9FC]";
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("rounded-[22px] border-2 p-5", styles)}
      style={{ boxShadow: "inset 0 1px 0 #fff" }}
    >
      {children}
    </div>
  );
}

export function StatLine({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#E7ECF2] py-2 last:border-0">
      <span className="text-[14.5px] font-semibold text-[#4E5968]">{label}</span>
      <span
        className={cn(
          "shrink-0 text-right tabular-nums",
          strong ? "text-[21px] font-black text-[#0F172A]" : "text-[16px] font-extrabold text-[#191F28]",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Meter({ ratio, label }: { ratio: number; label?: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
  const color = percent > 70 ? "#D02B39" : percent > 30 ? "#A85C00" : "#1B64DA";
  return (
    <div>
      <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#EDF0F3]" role="img" aria-label={label ?? `${percent}%`}>
        <div className="h-full rounded-full" style={{ width: `${percent}%`, background: color }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[12.5px] font-bold text-[#6B7684]">
        <span>0%</span>
        <span>{percent}%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

/** 입체 버튼 — 누르면 실제로 내려앉는다. */
export function SolidButton({
  children,
  onClick,
  href,
  tone = "blue",
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "blue" | "navy" | "soft";
  className?: string;
}) {
  const base =
    "inline-flex min-h-[56px] items-center justify-center gap-2 rounded-[18px] px-6 text-[17px] font-extrabold tracking-[-0.01em] transition-[transform,box-shadow] active:translate-y-[3px]";
  const styles =
    tone === "navy"
      ? "bg-[#0F172A] text-white shadow-[0_5px_0_#050A14] active:shadow-[0_2px_0_#050A14]"
      : tone === "soft"
        ? "border-2 border-[#DDE4EC] bg-white text-[#191F28] shadow-[0_4px_0_#E5E8EB] active:shadow-[0_2px_0_#E5E8EB]"
        : "bg-[#1B64DA] text-white shadow-[0_5px_0_#123F8B] active:shadow-[0_2px_0_#123F8B]";

  if (href) {
    return (
      <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener noreferrer" : undefined} className={cn(base, styles, className)}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cn(base, styles, className)}>
      {children}
    </button>
  );
}
