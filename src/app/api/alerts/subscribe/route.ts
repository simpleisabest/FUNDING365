import { NextResponse } from "next/server";
import {
  alertSubscriptionSchema,
  NOTIFICATION_CONSENT_VERSION,
  PRIVACY_VERSION,
  toFieldErrors,
} from "@/lib/alerts/schema";
import { buildAlertRecord, getAlertRepository } from "@/lib/alerts/repository";
import { maskPhone } from "@/lib/phone";
import { rateLimit } from "@/lib/rate-limit";
import { getProgramCollection } from "@/lib/programs/store";
import { matchPrograms } from "@/lib/matching";
import { buildProgramHref } from "@/lib/url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4_096;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/**
 * 비회원 맞춤 알림 등록.
 * 받는 것: 지역·대상(+선택 항목)·휴대폰 번호·두 가지 동의.
 * 하지 않는 것: 회원가입, 비밀번호, 이메일 수집, 즉시 발송.
 */
export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(`alerts:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });

  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "rate_limited",
          message: "신청이 너무 많아요. 잠시 후 다시 시도해 주세요.",
        },
      },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { ok: false, error: { code: "payload_too_large", message: "요청이 너무 큽니다." } },
      { status: 413 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "invalid_json", message: "요청 형식을 확인해 주세요." } },
      { status: 400 },
    );
  }

  const parsed = alertSubscriptionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "invalid_input",
          message: "입력값을 확인해 주세요.",
          fields: toFieldErrors(parsed.error),
        },
      },
      { status: 400 },
    );
  }

  const record = buildAlertRecord(parsed.data);

  let saved: { duplicate: boolean; id: string };
  try {
    const repository = await getAlertRepository();
    saved = await repository.save(record);
  } catch (error) {
    // 개인정보가 로그에 남지 않도록 오류 종류만 남긴다.
    console.error("[funding365] 알림 저장 실패:", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "storage_unavailable",
          message:
            "지금은 알림 신청을 저장할 수 없어요. 잠시 후 다시 시도하시거나 이메일(support@fund.bizaito.com)로 문의해 주세요.",
        },
      },
      { status: 503 },
    );
  }

  const collection = await getProgramCollection();
  const matched = matchPrograms(
    {
      region: record.region,
      targets: record.targets,
      categories: record.categories,
      industry: record.industry,
      ageBand: record.ageBand,
    },
    collection.programs,
  );

  const previewUrl = buildProgramHref({
    region: record.region === "전국" ? undefined : record.region,
    target: record.targets[0],
  });

  return NextResponse.json(
    {
      ok: true,
      id: saved.id,
      duplicate: saved.duplicate,
      maskedPhone: maskPhone(record.phone),
      matched: matched.length,
      previewUrl,
      matchedPreview: matched.slice(0, 3).map((item) => ({
        id: item.program.id,
        title: item.program.title,
        score: item.score,
        reasons: item.reasons.map((reason) => reason.label),
      })),
      consents: {
        privacyVersion: PRIVACY_VERSION,
        notificationVersion: NOTIFICATION_CONSENT_VERSION,
        agreedAt: record.consent.agreedAt,
      },
    },
    { status: saved.duplicate ? 200 : 201 },
  );
}

export function GET() {
  return NextResponse.json(
    { ok: false, error: { code: "method_not_allowed", message: "POST로 신청해 주세요." } },
    { status: 405, headers: { allow: "POST" } },
  );
}
