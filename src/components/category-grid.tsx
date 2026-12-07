import Link from "next/link";
import { LayoutGrid, Rocket, Wallet, Heart, GraduationCap, Sprout } from "lucide-react";
import type { ProgramQuery } from "@/lib/types";
import { buildProgramHref } from "@/lib/url";
import { cn } from "@/lib/cn";

/**
 * 홈 카테고리 타일. 프로토타입의 3×2 격자(데스크톱 6열)를 그대로 쓰되,
 * 실제 데이터 모델(분야·대상·검색어)에 맞춰 필터를 건다.
 */
const TILES = [
  {
    key: "all",
    label: "전체",
    icon: LayoutGrid,
    patch: { category: null, target: null, q: null },
    isActive: (query: ProgramQuery) => !query.category && !query.target && !query.q,
  },
  {
    key: "startup",
    label: "창업",
    icon: Rocket,
    patch: { category: "사업화·창업", target: null, q: null },
    isActive: (query: ProgramQuery) => query.category === "사업화·창업",
  },
  {
    key: "funding",
    label: "자금",
    icon: Wallet,
    patch: { category: "자금·융자", target: null, q: null },
    isActive: (query: ProgramQuery) => query.category === "자금·융자",
  },
  {
    key: "life",
    label: "생활",
    icon: Heart,
    patch: { category: null, target: "개인", q: null },
    isActive: (query: ProgramQuery) => query.target === "개인",
  },
  {
    key: "youth",
    label: "청년",
    icon: GraduationCap,
    patch: { category: null, target: null, q: "청년" },
    isActive: (query: ProgramQuery) => query.q === "청년",
  },
  {
    key: "farm",
    label: "농어업",
    icon: Sprout,
    patch: { category: null, target: null, q: "농업" },
    isActive: (query: ProgramQuery) => query.q === "농업",
  },
] as const;

export function CategoryGrid({ query }: { query: ProgramQuery }) {
  return (
    <div className="grid grid-cols-3 gap-2 md:grid-cols-6" role="group" aria-label="분야 바로가기">
      {TILES.map((tile) => {
        const active = tile.isActive(query);
        const Icon = tile.icon;
        return (
          <Link
            key={tile.key}
            href={`${buildProgramHref(query, tile.patch)}#programs`}
            aria-current={active ? "true" : undefined}
            className={cn(
              "group flex flex-col items-center gap-2 rounded-2xl px-2 py-3.5 transition-colors",
              active ? "bg-brand-soft" : "hover:bg-surface-2",
            )}
          >
            <span
              className={cn(
                "grid size-11 place-items-center rounded-2xl transition-transform group-active:scale-95",
                active ? "bg-brand text-brand-fg" : "bg-surface-2 text-brand",
              )}
            >
              <Icon aria-hidden className="size-5" />
            </span>
            <span
              className={cn(
                "text-[13px] font-semibold",
                active ? "text-brand-strong" : "text-fg",
              )}
            >
              {tile.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
