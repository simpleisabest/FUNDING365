"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  Loader2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { isValidMobile } from "@/lib/phone";
import { cn } from "@/lib/cn";

/**
 * 간편 알림 신청 — **성명 + 휴대폰 번호 두 칸**.
 *
 * 대표님 지시(2026-12-18): "이름하고 전화번호만 남기면 웹 푸시 보낼 수 있잖아."
 *  - 입력: 성명, 휴대폰 번호 (2칸) + 동의 체크 1개
 *  - 신청 직후 이어서 "브라우저 알림(웹 푸시) 켜기" 버튼으로 푸시 구독까지 한 번에
 *  - 나이 든 이용자를 위해 라벨·입력 17px, 버튼 56px 이상
 */

interface QuickAlertFormProps {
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
      name: string;
      maskedPhone: string;
      leadKey: string;
      duplicate: boolean;
      webPushReady: boolean;
    };

type PushState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "subscribed" }
  | { kind: "denied" }
  | { kind: "unsupported" }
  | { kind: "ios-home" }
  | { kind: "not_ready" }
  | { kind: "error"; message: string };

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);
  return output;
}

function isIosStandalone(): { ios: boolean; standalone: boolean } {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua);
  const nav = navigator as Navigator & { standalone?: boolean };
  const standalone =
    nav.standalone === true ||
    (typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches);
  return { ios, standalone };
}

export function QuickAlertForm({ formId, source, onSuccess }: QuickAlertFormProps) {
  const baseId = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<FormStatus>({ kind: "idle" });
  const [push, setPush] = useState<PushState>({ kind: "idle" });

  const fieldId = (field: string) => `${formId}-${baseId}-${field}`;

  // 이미 이 브라우저에 웹 푸시 구독이 켜져 있으면 그대로 표시한다.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = registration ? await registration.pushManager.getSubscription() : null;
        if (active && subscription) setPush({ kind: "subscribed" });
      } catch {
        // 조회 실패는 무시(아직 구독 전과 같다)
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const enableWebPush = useCallback(
    async (leadKey: string, displayName: string) => {
      const { ios, standalone } = isIosStandalone();
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setPush({ kind: ios && !standalone ? "ios-home" : "unsupported" });
        return;
      }

      setPush({ kind: "loading" });
      try {
        const keyResponse = await fetch("/api/push/public-key", { cache: "no-store" });
        const keyPayload = (await keyResponse.json()) as { ok?: boolean; publicKey?: string };
        if (!keyResponse.ok || !keyPayload.ok || !keyPayload.publicKey) {
          setPush({ kind: "not_ready" });
          return;
        }

        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setPush({ kind: "denied" });
          return;
        }

        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        await navigator.serviceWorker.ready;

        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyPayload.publicKey),
          });
        }

        const response = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ subscription: subscription.toJSON(), leadKey, name: displayName }),
        });
        const result = (await response.json()) as { ok?: boolean; error?: { message?: string } };
        if (!response.ok || !result.ok) {
          setPush({ kind: "error", message: result.error?.message ?? "웹 푸시 등록에 실패했어요." });
          return;
        }
        setPush({ kind: "subscribed" });
      } catch (error) {
        const { ios, standalone } = isIosStandalone();
        if (ios && !standalone) {
          setPush({ kind: "ios-home" });
        } else {
          setPush({
            kind: "error",
            message: "이 브라우저 환경에서는 웹 푸시를 켤 수 없어요. 일반 창의 크롬·엣지·삼성 인터넷에서 다시 시도해 주세요.",
          });
        }
        console.warn("[funding365] 웹 푸시 구독 실패:", error instanceof Error ? error.name : "unknown");
      }
    },
    [],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields: Record<string, string> = {};
    if (name.trim().length < 2) fields.name = "성명을 입력해 주세요.";
    if (!isValidMobile(phone)) fields.phone = "휴대폰 번호를 다시 확인해 주세요.";
    if (!consent) fields.consent = "개인정보 수집·이용 및 알림 수신에 동의해 주세요.";
    if (Object.keys(fields).length > 0) {
      setStatus({ kind: "error", message: "입력하지 않은 항목이 있어요.", fields });
      return;
    }

    setStatus({ kind: "loading" });
    try {
      const response = await fetch("/api/alerts/quick", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, phone, consent: true, source }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        name?: string;
        maskedPhone?: string;
        leadKey?: string;
        duplicate?: boolean;
        webPushReady?: boolean;
        error?: { message?: string; fields?: Record<string, string> };
      };

      if (!response.ok || !payload.ok) {
        setStatus({
          kind: "error",
          message: payload.error?.message ?? "등록에 실패했어요. 잠시 후 다시 시도해 주세요.",
          fields: payload.error?.fields ?? {},
        });
        return;
      }

      setStatus({
        kind: "success",
        name: payload.name ?? name.trim(),
        maskedPhone: payload.maskedPhone ?? "",
        leadKey: payload.leadKey ?? "",
        duplicate: payload.duplicate ?? false,
        webPushReady: payload.webPushReady ?? false,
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
    const pushMessage =
      push.kind === "denied"
        ? "브라우저에서 알림이 차단되어 있어요. 주소창 옆 사이트 설정에서 '알림 허용'으로 바꿔 주세요."
        : push.kind === "ios-home"
          ? "아이폰·아이패드는 공유 버튼 → '홈 화면에 추가' 후 그 아이콘으로 열면 웹 푸시를 켤 수 있어요."
          : push.kind === "unsupported"
            ? "이 브라우저는 웹 푸시를 지원하지 않아요. 크롬·엣지·삼성 인터넷에서 열면 알림을 받을 수 있어요."
            : push.kind === "not_ready"
              ? "웹 푸시 설정을 준비하고 있어요. 지금은 신청하신 번호로 알림을 보내드릴게요."
              : push.kind === "error"
                ? push.message
                : null;

    return (
      <div className="animate-rise flex flex-col gap-4" role="status">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-positive/12 text-positive">
            <Check aria-hidden className="size-6" strokeWidth={2.8} />
          </span>
          <div>
            <p className="text-[19px] leading-snug font-extrabold text-fg">
              {status.name}님, {status.duplicate ? "이미 신청된 번호예요!" : "알림 신청 완료!"}
            </p>
            <p className="mt-0.5 text-[14px] text-muted">
              {status.maskedPhone} 번호로 새 지원금·마감 임박 소식을 보내드릴게요.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-brand-soft/70 p-4 dark:bg-brand-soft/40">
          {push.kind === "subscribed" ? (
            <p className="flex items-start gap-2 text-[15px] leading-relaxed font-bold text-brand-strong">
              <BellRing aria-hidden className="mt-0.5 size-5 shrink-0" />
              웹 푸시가 켜졌어요. 앱을 닫아도 새 지원금이 열리면 이 기기로 바로 알려드려요.
            </p>
          ) : (
            <>
              <p className="text-[15px] leading-relaxed font-bold text-fg">
                한 번 더 누르면 <span className="text-brand-strong">앱을 닫아도</span> 알림이 와요
              </p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                이 기기 브라우저에서 웹 푸시를 허용하면 새 지원금 오픈·마감 임박 소식을 바로 보내드려요.
                (무료 · 언제든 끌 수 있어요)
              </p>
              <button
                type="button"
                onClick={() => enableWebPush(status.leadKey, status.name)}
                disabled={push.kind === "loading"}
                className="mt-3 inline-flex h-13 min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[16px] font-extrabold text-brand-fg transition-colors hover:bg-brand-strong disabled:opacity-70"
              >
                {push.kind === "loading" ? (
                  <>
                    <Loader2 aria-hidden className="size-5 animate-spin" />
                    웹 푸시를 켜는 중…
                  </>
                ) : (
                  <>
                    <BellRing aria-hidden className="size-5" />
                    브라우저 알림(웹 푸시) 켜기
                  </>
                )}
              </button>
              {pushMessage ? (
                <p className="mt-2.5 flex items-start gap-1.5 text-[13px] leading-relaxed text-muted">
                  <Smartphone aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {pushMessage}
                </p>
              ) : null}
            </>
          )}
        </div>

        <Link
          href="/?sort=deadline#programs"
          className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-surface-2 px-5 text-[15px] font-bold text-fg transition-colors hover:bg-surface-3"
        >
          지금 열린 지원금 보기
          <ArrowRight aria-hidden className="size-4" />
        </Link>

        <p className="text-[12.5px] leading-relaxed text-muted">
          수신을 원치 않으시면 언제든{" "}
          <a className="underline underline-offset-2" href="mailto:support@fund.bizaito.com">
            support@fund.bizaito.com
          </a>
          으로 알려 주세요. 번호는 알림 발송 목적으로만 보관합니다.
        </p>
      </div>
    );
  }

  const isLoading = status.kind === "loading";
  const errors = status.kind === "error" ? status.fields : {};

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {status.kind === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-danger/12 px-3.5 py-2.5 text-[14px] font-medium text-danger"
        >
          {status.message}
        </p>
      )}

      <div>
        <label htmlFor={fieldId("name")} className="mb-1.5 block text-[15px] font-bold text-fg">
          성명
        </label>
        <input
          id={fieldId("name")}
          type="text"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={20}
          placeholder="성명 (예: 홍길동)"
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? fieldId("name-error") : undefined}
          className={cn(
            "h-14 w-full rounded-2xl border bg-surface-2 px-4 text-[17px] font-medium outline-none placeholder:text-subtle focus:border-brand",
            errors.name ? "border-danger" : "border-transparent",
          )}
        />
        {errors.name ? (
          <p id={fieldId("name-error")} className="mt-1.5 text-[13.5px] text-danger">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor={fieldId("phone")} className="mb-1.5 block text-[15px] font-bold text-fg">
          휴대폰 번호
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
          aria-describedby={errors.phone ? fieldId("phone-error") : undefined}
          className={cn(
            "h-14 w-full rounded-2xl border bg-surface-2 px-4 text-[17px] font-medium tabular-nums outline-none placeholder:text-subtle focus:border-brand",
            errors.phone ? "border-danger" : "border-transparent",
          )}
        />
        {errors.phone ? (
          <p id={fieldId("phone-error")} className="mt-1.5 text-[13.5px] text-danger">
            {errors.phone}
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl bg-surface-2 p-3.5">
        <label className="flex items-start gap-2.5 text-[14px] leading-relaxed">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-0.5 size-[18px] shrink-0 accent-brand"
          />
          <span>
            <strong className="font-bold">[필수]</strong> 개인정보(성명·휴대폰 번호) 수집·이용과 웹
            푸시·알림 수신에 동의합니다.
            <Link
              href="/privacy"
              target="_blank"
              className="ml-1 underline decoration-line-strong underline-offset-2 hover:text-brand"
            >
              내용 보기
            </Link>
          </span>
        </label>
        {errors.consent ? (
          <p className="mt-1.5 pl-7 text-[13.5px] text-danger">{errors.consent}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex h-14 min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[17px] font-extrabold text-brand-fg shadow-sm transition-colors hover:bg-brand-strong active:scale-[0.99] disabled:opacity-70"
      >
        {isLoading ? (
          <>
            <Loader2 aria-hidden className="size-5 animate-spin" />
            신청 중…
          </>
        ) : (
          <>
            무료로 알림 받기
            <ArrowRight aria-hidden className="size-5" />
          </>
        )}
      </button>

      <p className="flex items-start gap-1.5 text-[12.5px] leading-relaxed text-muted">
        <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
        회원가입·비밀번호 없이 두 칸이면 끝. 번호는 알림 발송 목적으로만 저장하며, 언제든 삭제를
        요청할 수 있어요. 카카오 알림톡 연동은 준비 중입니다.
      </p>
    </form>
  );
}
