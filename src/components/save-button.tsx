"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { toggleSaved, useSavedIds } from "@/lib/saved";

/** 지원사업 저장(별표). 서버 없이 브라우저에만 남는다. */
export function SaveButton({ programId, className }: { programId: string; className?: string }) {
  const savedIds = useSavedIds();
  const saved = savedIds.includes(programId);

  return (
    <button
      type="button"
      onClick={() => toggleSaved(programId)}
      aria-pressed={saved}
      aria-label={saved ? "저장한 지원사업에서 빼기" : "지원사업 저장하기"}
      className={cn(
        "inline-grid size-10 shrink-0 place-items-center rounded-full transition-colors",
        saved ? "text-brand" : "text-subtle hover:bg-surface-2 hover:text-fg",
        className,
      )}
    >
      <Star aria-hidden className="size-5" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
