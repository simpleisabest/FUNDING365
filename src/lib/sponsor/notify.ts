import { randomUUID } from "node:crypto";

import { SITE_NAME, type SponsorNotification, type SponsorNotificationKind } from "./contracts";
import type { SponsorStore } from "./store";

/**
 * 입찰 알림 메일.
 *
 * - 발송 수단은 Resend 하나만 쓴다. 키가 없으면 보내지 않고 DB에 queued 로 남긴다.
 *   (키가 없는데 보낸 것처럼 기록하지 않는다. 관리자 화면에서 queued 목록을 그대로 보낸다.)
 * - 메일에는 금액·순위·기한만 담는다. 다른 광고주 정보는 절대 넣지 않는다.
 */

export type NotificationDraft = Readonly<{
  kind: SponsorNotificationKind;
  bidId: string;
  slotId: string;
  month: string;
  to: string;
  subject: string;
  body: string;
}>;

function senderAddress(): string | null {
  return process.env.SPONSOR_EMAIL_FROM?.trim() || process.env.RECOVERY_EMAIL_FROM?.trim() || null;
}

export function sponsorEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && senderAddress());
}

async function sendViaResend(to: string, subject: string, body: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = senderAddress();
  if (!apiKey || !from) return false;
  const html = `<div style="font-family:sans-serif;line-height:1.7;white-space:pre-wrap">${body
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")}</div>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      body: JSON.stringify({ from, html, subject, to: [to] }),
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      method: "POST",
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** 알림을 기록하고, 가능하면 바로 보낸다. 실패해도 입찰 자체는 유지된다. */
export async function dispatchNotification(store: SponsorStore, draft: NotificationDraft): Promise<void> {
  const createdAt = new Date().toISOString();
  const queued: SponsorNotification = {
    ...draft,
    createdAt,
    delivery: "queued",
    id: randomUUID(),
    sentAt: null,
  };
  await store.insertNotification(queued);
  if (!sponsorEmailConfigured()) return;
  const sent = await sendViaResend(draft.to, draft.subject, draft.body);
  await store.updateNotification(queued.id, sent ? { delivery: "send", sentAt: new Date().toISOString() } : { delivery: "failed", sentAt: null });
}

/** 1위가 바뀌었을 때 밀려난 입찰자에게 보내는 안내. */
export function outbidDraft(input: {
  previousBid: { id: string; email: string; managerName: string; amountKrw: number };
  slotId: string;
  slotName: string;
  month: string;
  monthLabel: string;
  topAmountKrw: number;
  closesLabel: string;
}): NotificationDraft {
  return {
    bidId: input.previousBid.id,
    body: [
      `${input.previousBid.managerName} 님, ${input.monthLabel} ${input.slotName} 입찰에서 다른 광고주가 더 높은 금액을 제시했습니다.`,
      `내 입찰가: ${input.previousBid.amountKrw.toLocaleString("ko-KR")}원`,
      `현재 1위: ${input.topAmountKrw.toLocaleString("ko-KR")}원`,
      `입찰 마감: ${input.closesLabel}`,
      "마감 전에 다시 입찰하면 순위를 되찾을 수 있습니다. 업체명은 공개되지 않고 금액·순위만 표시됩니다.",
    ].join("\n"),
    kind: "OUTBID",
    month: input.month,
    slotId: input.slotId,
    subject: `[${SITE_NAME}] ${input.monthLabel} ${input.slotName} 1위가 바뀌었습니다`,
    to: input.previousBid.email,
  };
}
