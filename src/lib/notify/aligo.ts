import type {
  NotificationChannel,
  NotificationMessage,
  SendResult,
} from "@/lib/notify/channel";

/**
 * 알리고(Aligo) 카카오 알림톡/SMS 어댑터.
 *
 * 환경변수: ALIGO_API_KEY, ALIGO_USER_ID, ALIGO_SENDER, ALIGO_SENDERKEY,
 *           ALIGO_TPL_CODE (알림톡 템플릿 코드)
 * 알리고는 폼 인코딩 방식이라 요청 본문 생성 함수를 분리해 두었다(테스트 가능).
 */

export interface AligoConfig {
  apiKey: string;
  userId: string;
  sender: string;
  senderKey: string;
  templateCode: string;
  endpoint?: string;
}

export function readAligoConfig(
  env: Record<string, string | undefined> = process.env,
): AligoConfig | null {
  const apiKey = env.ALIGO_API_KEY?.trim();
  const userId = env.ALIGO_USER_ID?.trim();
  const sender = env.ALIGO_SENDER?.trim();
  const senderKey = env.ALIGO_SENDERKEY?.trim();
  const templateCode = env.ALIGO_TPL_CODE?.trim();
  if (!apiKey || !userId || !sender || !senderKey || !templateCode) return null;
  return {
    apiKey,
    userId,
    sender,
    senderKey,
    templateCode,
    endpoint: env.ALIGO_ENDPOINT?.trim() || "https://apis.aligo.in/send/",
  };
}

export function buildAligoForm(config: AligoConfig, message: NotificationMessage): URLSearchParams {
  const form = new URLSearchParams({
    key: config.apiKey,
    user_id: config.userId,
    sender: config.sender,
    receiver: message.to.replace(/-/g, ""),
    msg: message.text,
    msg_type: "ATA",
    kakao_yes: "Y",
    senderkey: config.senderKey,
    tpl_code: config.templateCode,
    // 알림톡 본문 변수는 msg 안에 치환된 형태로 넣는다.
    subject: "",
  });
  return form;
}

export class AligoChannel implements NotificationChannel {
  readonly name = "aligo" as const;

  constructor(private readonly config: AligoConfig | null = readAligoConfig()) {}

  isConfigured(): boolean {
    return this.config !== null;
  }

  async send(message: NotificationMessage): Promise<SendResult> {
    if (!this.config) return { ok: false, error: "aligo_not_configured" };

    try {
      const response = await fetch(this.config.endpoint ?? "", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
        body: buildAligoForm(this.config, message),
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });

      const payload = (await response.json()) as {
        result_code?: string | number;
        message?: string;
        msg_id?: string | number;
      };

      if (String(payload.result_code) !== "1") {
        return { ok: false, error: `aligo_${payload.result_code ?? "unknown"}` };
      }
      return { ok: true, messageId: payload.msg_id !== undefined ? String(payload.msg_id) : undefined };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "aligo_unknown" };
    }
  }
}
