import type { Program } from "@/lib/types";
import { formatDate, getDeadlineInfo } from "@/lib/dates";

/**
 * 알림 발송 채널 계약과 메시지 내용 생성.
 *
 * G1 MVP에서는 실제 발송을 켜지 않는다. 발송 어댑터(솔라피/알리고)만 준비해 두고,
 * 카카오 알림톡 템플릿 심사와 발신프로필(pfId) 연결이 끝난 뒤 운영 스위치를 켠다.
 * 어떤 채널이든 "왜 보냈는지"(reasons)와 원문 링크를 반드시 포함한다.
 */

export interface NotificationMessage {
  to: string;
  programId: string;
  variables: Record<string, string>;
  /** SMS 대체 발송용 평문 */
  text: string;
}

export interface SendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export interface NotificationChannel {
  name: "solapi" | "aligo" | "dry-run";
  isConfigured(env?: Record<string, string | undefined>): boolean;
  send(message: NotificationMessage): Promise<SendResult>;
}

export const APP_NAME = "지원금365";

/** 알림톡 변수는 템플릿에 등록한 키와 정확히 일치해야 한다. */
export function buildTemplateVariables(program: Program, reasons: string[]): Record<string, string> {
  const deadline = getDeadlineInfo(program);
  return {
    "#{서비스명}": APP_NAME,
    "#{공고명}": program.title,
    "#{기관명}": program.organization,
    "#{지역}": program.regions.join("·"),
    "#{마감}": program.applyEnd ? `${formatDate(program.applyEnd)} (${deadline.label})` : "상시",
    "#{이유}": reasons.slice(0, 2).join(", "),
    "#{링크}": program.sourceUrl,
  };
}

export function buildNotificationText(program: Program, reasons: string[]): string {
  const deadline = getDeadlineInfo(program);
  const lines = [
    `[${APP_NAME}] 조건에 맞는 새 지원사업이 올라왔어요.`,
    `· ${program.title}`,
    `· ${program.organization} | ${program.applyEnd ? `${formatDate(program.applyEnd)} 마감 (${deadline.label})` : "상시 접수"}`,
    reasons.length > 0 ? `· 선정 이유: ${reasons.slice(0, 2).join(", ")}` : "",
    program.sourceUrl,
    "무료수신거부: 알림 설정에서 해지",
  ];
  return lines.filter(Boolean).join("\n").slice(0, 900);
}

export function buildMessage(
  program: Program,
  to: string,
  reasons: string[],
): NotificationMessage {
  return {
    to,
    programId: program.id,
    variables: buildTemplateVariables(program, reasons),
    text: buildNotificationText(program, reasons),
  };
}
