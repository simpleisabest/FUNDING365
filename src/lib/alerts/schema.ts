import { z } from "zod";
import { AGE_BANDS, CATEGORIES, REGIONS, TARGETS } from "@/lib/types";
import { isValidMobile } from "@/lib/phone";

/**
 * 비회원 알림 등록 입력 검증.
 * 회원가입·비밀번호·이메일을 받지 않는다. 알림 발송에 꼭 필요한 것만 받는다.
 * 동의는 두 가지 모두 필수이며, 체크되지 않으면 서버가 저장을 거부한다.
 */

export const PRIVACY_VERSION = "2026-12-05";
export const NOTIFICATION_CONSENT_VERSION = "2026-12-05";

export const alertSubscriptionSchema = z.object({
  region: z.enum(REGIONS),
  targets: z
    .array(z.enum(TARGETS))
    .min(1, "알림 받을 대상을 하나 이상 선택해 주세요.")
    .max(TARGETS.length),
  categories: z.array(z.enum(CATEGORIES)).max(CATEGORIES.length).optional(),
  ageBand: z.enum(AGE_BANDS).optional(),
  industry: z
    .string()
    .trim()
    .max(40, "업종은 40자 이내로 입력해 주세요.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  phone: z
    .string()
    .trim()
    .refine((value) => isValidMobile(value), "휴대폰 번호를 다시 확인해 주세요."),
  consentPrivacy: z
    .boolean()
    .refine((value) => value === true, "개인정보 수집·이용에 동의해 주세요."),
  consentNotification: z
    .boolean()
    .refine((value) => value === true, "알림 수신에 동의해 주세요."),
  /** 유입 경로 추적 (예: home-hero, modal) */
  source: z.string().trim().max(40).optional(),
});

export type AlertSubscriptionInput = z.infer<typeof alertSubscriptionSchema>;

export interface FieldError {
  field: string;
  message: string;
}

/** zod 오류를 화면이 바로 쓸 수 있는 형태로 변환 */
export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "form",
    message: issue.message,
  }));
}
