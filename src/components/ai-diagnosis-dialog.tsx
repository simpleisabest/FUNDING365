"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * 3문항 AI 맞춤 진단(시안).
 *
 * 실제 AI 추론 대신, 답변을 검색 조건으로 바꿔 결과 화면으로 보낸다.
 * 개인정보(이름·연락처·생년월일)는 받지 않는다.
 */
const QUESTIONS = [
  {
    title: "지금 어떤 상황이신가요?",
    hint: "지원 대상이 달라집니다.",
    options: [
      { label: "예비창업자", patch: { target: "예비창업자" } },
      { label: "소상공인", patch: { target: "소상공인" } },
      { label: "중소기업", patch: { target: "중소기업" } },
      { label: "개인·일반 국민", patch: { target: "개인" } },
    ],
  },
  {
    title: "어느 지역에 계신가요?",
    hint: "전국 공고도 함께 보여 드립니다.",
    options: [
      { label: "서울", patch: { region: "서울" } },
      { label: "경기·인천", patch: { region: "인천" } },
      { label: "부산·경남", patch: { region: "부산" } },
      { label: "그 외 지역", patch: { region: null } },
    ],
  },
  {
    title: "어떤 지원이 필요하신가요?",
    hint: "관심 분야를 고르면 결과가 좁혀집니다.",
    options: [
      { label: "창업·사업화", patch: { category: "사업화·창업" } },
      { label: "자금·융자", patch: { category: "자금·융자" } },
      { label: "수출·판로", patch: { category: "수출·판로" } },
      { label: "교육·컨설팅", patch: { category: "인력·교육" } },
    ],
  },
] as const;

type Patch = Record<string, string | null>;

export function AiDiagnosisDialog({ className }: { className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Patch>({});
  const router = useRouter();

  function open() {
    setStep(0);
    setAnswers({});
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  function choose(patch: Patch) {
    const merged = { ...answers, ...patch };
    if (step < QUESTIONS.length - 1) {
      setAnswers(merged);
      setStep(step + 1);
      return;
    }
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    close();
    router.push(params.toString() ? `/?${params.toString()}#programs` : "/#programs");
  }

  const question = QUESTIONS[step]!;

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={cn(
          "inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-brand px-5 text-[15px] font-bold text-brand-fg transition-colors hover:bg-brand-strong active:scale-[0.99]",
          className,
        )}
      >
        <Sparkles aria-hidden className="size-4" />
        무료 진단 시작하기
        <ArrowRight aria-hidden className="size-4" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="ai-diagnosis-title"
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[min(calc(100%-1.5rem),480px)] rounded-3xl border-0 bg-surface p-0 text-fg shadow-lift backdrop:bg-black/55 backdrop:backdrop-blur-[2px] max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:m-0 max-sm:w-full max-sm:rounded-b-none"
      >
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold text-brand-strong">
                {step + 1} / {QUESTIONS.length}
              </p>
              <h2
                id="ai-diagnosis-title"
                className="mt-1 text-[20px] leading-[1.35] font-extrabold text-fg"
              >
                {question.title}
              </h2>
              <p className="mt-1 text-[13px] text-muted">{question.hint}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="진단 창 닫기"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-subtle hover:bg-surface-2 hover:text-fg"
            >
              <X aria-hidden className="size-4.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {question.options.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => choose(option.patch as Patch)}
                className="flex h-13 min-h-12 items-center justify-between rounded-2xl bg-surface-2 px-4 text-left text-[15px] font-semibold text-fg transition-colors hover:bg-brand-soft hover:text-brand-strong active:scale-[0.99]"
              >
                {option.label}
                <ArrowRight aria-hidden className="size-4 text-subtle" />
              </button>
            ))}
          </div>

          <p className="text-[12px] leading-relaxed text-subtle">
            이름·연락처·생년월일은 받지 않습니다. 답변은 지금 화면의 검색 조건으로만 쓰입니다.
          </p>
        </div>
      </dialog>
    </>
  );
}
