"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import {
  AGE_BANDS,
  CATEGORIES,
  REGIONS,
  TARGETS,
  type AgeBand,
  type Category,
  type Region,
  type Target,
} from "@/lib/types";
import { isValidMobile } from "@/lib/phone";
import { cn } from "@/lib/cn";

interface AlertFormProps {
  /** 페이지 안에서 폼이 두 번 렌더될 수 있어 id를 분리한다. */
  formId: string;
  source: string;
  onSuccess?: () => void;
}

type FormStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string; fields: Record<string, string> }
  | {
      kind: "success";
      matched: number;
      maskedPhone: string;
      previewUrl: string;
      duplicate: boolean;
    };

const AGE_OPTIONS: AgeBand[] = [...AGE_BANDS];

export function AlertForm({ formId, source, onSuccess }: AlertFormProps) {
  const baseId = useId();
  const [region, setRegion] = useState<Region>("전국");
  const [targets, setTargets] = useState<Target[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [ageBand, setAgeBand] = useState<AgeBand | "">("");
  const [industry, setIndustry] = useState("");
  const [phone, setPhone] = useState("");
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [consentNotification, setConsentNotification] = useState(false);
  const [status, setStatus] = useState<FormStatus>({ kind: "idle" });

  const fieldId = (name: string) => `${formId}-${baseId}-${name}`;

  function toggleTarget(target: Target) {
    setTargets((current) =>
      current.includes(target) ? current.filter((item) => item !== target) : [...current, target],
    );
  }

  function toggleCategory(category: Category) {
    setCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : current.length >= 3
          ? current
          : [...current, category],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields: Record<string, string> = {};

    if (targets.length === 0) fields.targets = "알림 받을 대상을 하나 이상 선택해 주세요.";
    if (!isValidMobile(phone)) fields.phone = "휴대폰 번호를 다시 확인해 주세요.";
    if (!consentPrivacy) fields.consentPrivacy = "개인정보 수집·이용에 동의해 주세요.";
    if (!consentNotification) fields.consentNotification = "알림 수신에 동의해 주세요.";

    if (Object.keys(fields).length > 0) {
      setStatus({ kind: "error", message: "입력하지 않은 항목이 있어요.", fields });
      return;
    }

    setStatus({ kind: "loading" });

    try {
      const response = await fetch("/api/alerts/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          region,
          targets,
          categories,
          ageBand: ageBand || undefined,
          industry: industry.trim() || undefined,
          phone,
          consentPrivacy: true,
          consentNotification: true,
          source,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        matched?: number;
        maskedPhone?: string;
        previewUrl?: string;
        duplicate?: boolean;
        error?: { message?: string; fields?: { field: string; message: string }[] };
      };

      if (!response.ok || !payload.ok) {
        const errorFields: Record<string, string> = {};
        for (const fieldError of payload.error?.fields ?? []) {
          errorFields[fieldError.field] = fieldError.message;
        }
        setStatus({
          kind: "error",
          message: payload.error?.message ?? "등록에 실패했어요. 잠시 후 다시 시도해 주세요.",
          fields: errorFields,
        });
        return;
      }

      setStatus({
        kind: "success",
        matched: payload.matched ?? 0,
        maskedPhone: payload.maskedPhone ?? "",
        previewUrl: payload.previewUrl ?? "/",
        duplicate: payload.duplicate ?? false,
      });
      onSuccess?.();
    } catch {
      setStatus({
        kind: "error",
        message: "네트워크 오류로 등록하지 못했어요. 잠시 후 다시 시도해 주세요.",
        fields: {},
      });
    }
  }

  if (status.kind === "success") {
    return (
      <div className="animate-rise flex flex-col items-start gap-4" role="status">
        <span className="grid size-11 place-items-center rounded-full bg-positive/12 text-positive">
          <Check aria-hidden className="size-5" strokeWidth={2.6} />
        </span>
        <div>
          <p className="text-lg font-bold">
            {status.duplicate ? "이미 등록된 조건이에요." : "알림 신청을 받았어요."}
          </p>
          <p className="mt-1 text-sm text-muted">
            {status.maskedPhone} 번호로, 지금 조건에 맞는 공고{" "}
            <strong className="text-fg tabular-nums">{status.matched}건</strong>을 찾았어요.
          </p>
          <p className="mt-1 text-sm font-bold text-brand-strong">
            숫은 환급금·지원금 [?][?][?]만 원 — 지금 확인하세요.
          </p>
        </div>
        <Link
          href={status.previewUrl}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-5 text-[14px] font-bold text-brand-fg hover:bg-brand-strong transition-colors hover:opacity-90"
        >
          지금 확인하기
          <ArrowRight aria-hidden className="size-4" />
        </Link>
        <p className="text-xs leading-relaxed text-muted">
          카카오 알림톡 발송은 채널 연동 준비 중입니다. 연동이 끝나면 새 공고를 순차적으로
          보내드립니다. 수신을 원치 않으시면 {""}
          <a className="underline underline-offset-2" href="mailto:simpleisabest@gmail.com">
            simpleisabest@gmail.com
          </a>
          으로 알려 주세요.
        </p>
      </div>
    );
  }

  const isLoading = status.kind === "loading";
  const errors = status.kind === "error" ? status.fields : {};

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {status.kind === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-danger/12 px-3.5 py-2.5 text-[13.5px] font-medium text-danger"
        >
          {status.message}
        </p>
      )}

      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-fg">
          알림 받을 대상 <span className="text-accent-strong">*</span>
        </legend>
        <div className="flex flex-wrap gap-2" aria-describedby={errors.targets ? fieldId("targets-error") : undefined}>
          {TARGETS.map((target) => {
            const selected = targets.includes(target);
            return (
              <button
                key={target}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleTarget(target)}
                className={cn(
                  "h-10 rounded-full border px-4 text-sm font-medium transition-colors",
                  selected
                    ? "border-brand bg-brand text-brand-fg"
                    : "border-line bg-surface text-fg hover:border-line-strong",
                )}
              >
                {target}
              </button>
            );
          })}
        </div>
        {errors.targets && (
          <p id={fieldId("targets-error")} className="mt-1.5 text-[13px] text-danger">
            {errors.targets}
          </p>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={fieldId("region")} className="mb-1.5 block text-[13px] font-semibold">
            지역
          </label>
          <select
            id={fieldId("region")}
            value={region}
            onChange={(event) => setRegion(event.target.value as Region)}
            className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 text-[14px] font-medium outline-none focus:border-brand"
          >
            {REGIONS.map((option) => (
              <option key={option} value={option}>
                {option === "전국" ? "전국 (지역 제한 없음)" : option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={fieldId("age")} className="mb-1.5 block text-[13px] font-semibold">
            연령대 <span className="font-normal text-muted">(선택)</span>
          </label>
          <select
            id={fieldId("age")}
            value={ageBand}
            onChange={(event) => setAgeBand(event.target.value as AgeBand | "")}
            className="h-12 w-full appearance-none rounded-xl border border-transparent bg-surface-2 px-4 text-[14px] font-medium outline-none focus:border-brand"
          >
            <option value="">선택 안 함</option>
            {AGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold">
          관심 분야 <span className="font-normal text-muted">(선택, 최대 3개)</span>
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => {
            const selected = categories.includes(category);
            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCategory(category)}
                className={cn(
                  "h-9 rounded-full border px-3 text-[13px] transition-colors",
                  selected
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-line bg-surface text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={fieldId("industry")} className="mb-1.5 block text-[13px] font-semibold">
          업종·키워드 <span className="font-normal text-muted">(선택)</span>
        </label>
        <input
          id={fieldId("industry")}
          type="text"
          value={industry}
          onChange={(event) => setIndustry(event.target.value)}
          maxLength={40}
          placeholder="예: 카페, 온라인 쇼핑몰, 제조"
          className="h-12 w-full rounded-xl border border-transparent bg-surface-2 px-4 text-[14px] outline-none placeholder:text-subtle focus:border-brand"
        />
      </div>

      <div>
        <label htmlFor={fieldId("phone")} className="mb-1.5 block text-[13px] font-semibold">
          휴대폰 번호 <span className="text-accent-strong">*</span>
        </label>
        <input
          id={fieldId("phone")}
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="010-0000-0000"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={errors.phone ? fieldId("phone-error") : fieldId("phone-help")}
          className={cn(
            "h-12 w-full rounded-xl border bg-surface-2 px-4 text-[14px] tabular-nums outline-none placeholder:text-subtle focus:border-brand",
            errors.phone ? "border-danger" : "border-transparent",
          )}
        />
        {errors.phone ? (
          <p id={fieldId("phone-error")} className="mt-1.5 text-[13px] text-danger">
            {errors.phone}
          </p>
        ) : (
          <p id={fieldId("phone-help")} className="mt-1.5 text-[13px] text-muted">
            알림 발송에만 사용하고, 가입·비밀번호는 받지 않아요.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2.5 rounded-xl bg-surface-2 p-3.5">
        <label className="flex items-start gap-2 text-[13px] leading-relaxed">
          <input
            type="checkbox"
            checked={consentPrivacy}
            onChange={(event) => setConsentPrivacy(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-brand"
          />
          <span>
            <strong className="font-semibold">[필수]</strong> 개인정보 수집·이용에 동의합니다.
            <Link
              href="/privacy"
              target="_blank"
              className="ml-1 underline decoration-line-strong underline-offset-2 hover:text-brand"
            >
              내용 보기
            </Link>
          </span>
        </label>
        {errors.consentPrivacy && (
          <p className="pl-6 text-[13px] text-danger">{errors.consentPrivacy}</p>
        )}

        <label className="flex items-start gap-2 text-[13px] leading-relaxed">
          <input
            type="checkbox"
            checked={consentNotification}
            onChange={(event) => setConsentNotification(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-brand"
          />
          <span>
            <strong className="font-semibold">[필수]</strong> 카카오톡·문자 알림 수신에
            동의합니다.
          </span>
        </label>
        {errors.consentNotification && (
          <p className="pl-6 text-[13px] text-danger">{errors.consentNotification}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex h-14 min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[15.5px] font-bold text-brand-fg transition-colors hover:bg-brand-strong disabled:opacity-70"
      >
        {isLoading ? (
          <>
            <Loader2 aria-hidden className="size-4 animate-spin" />
            등록 중…
          </>
        ) : (
          <>
            무료로 알림 받기
            <ArrowRight aria-hidden className="size-4" />
          </>
        )}
      </button>

      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
        <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        번호는 알림 발송 목적으로만 저장하며, 언제든 삭제를 요청할 수 있습니다. 현재 알림 발송은
        카카오톡 채널 연동 준비 중입니다.
      </p>
    </form>
  );
}
