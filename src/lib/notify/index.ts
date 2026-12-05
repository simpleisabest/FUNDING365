import { AligoChannel } from "@/lib/notify/aligo";
import { SolapiChannel } from "@/lib/notify/solapi";
import type { NotificationChannel } from "@/lib/notify/channel";

export * from "@/lib/notify/channel";

/**
 * 설정된 알림 채널을 고른다. 아무 것도 설정되지 않았으면 null.
 * G1에서는 이 함수를 호출하는 발송 잡을 켜지 않는다(운영 절차는 docs/operations.md).
 */
export function getNotificationChannel(
  env: Record<string, string | undefined> = process.env,
): NotificationChannel | null {
  const preferred = (env.NOTIFY_CHANNEL ?? "solapi").trim();

  if (preferred === "aligo") {
    const aligo = new AligoChannel();
    return aligo.isConfigured() ? aligo : null;
  }

  const solapi = new SolapiChannel();
  return solapi.isConfigured() ? solapi : null;
}
