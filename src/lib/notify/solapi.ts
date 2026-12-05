import { createHmac } from "node:crypto";
import type {
  NotificationChannel,
  NotificationMessage,
  SendResult,
} from "@/lib/notify/channel";

/**
 * 솔라피(Solapi) 카카오 알림톡 어댑터.
 *
 * 사전 준비(대표님 계정 작업):
 *  1. solapi.com 가입 후 발신프로필(카카오 채널) 연결 → pfId 발급
 *  2. 알림톡 템플릿 등록·심사 → templateId 발급
 *  3. API Key / API Secret 발급
 *  4. 환경변수: SOLAPI_API_KEY, SOLAPI_API_SECRET, SOLAPI_PF_ID, SOLAPI_TEMPLATE_ID,
 *     SOLAPI_SENDER (사전 등록된 발신번호)
 *
 * 서명 방식: Authorization: HMAC-SHA256 apiKey=…, date=…, salt=…, signature=HMAC(secret, date+salt)
 * 실제 발송은 템플릿 심사 후에만 가능하며, 이 코드는 발송을 호출하지 않는다(라이브러리만 제공).
 */

export interface SolapiConfig {
  apiKey: string;
  apiSecret: string;
  pfId: string;
  templateId: string;
  sender: string;
  endpoint?: string;
}

export function readSolapiConfig(
  env: Record<string, string | undefined> = process.env,
): SolapiConfig | null {
  const apiKey = env.SOLAPI_API_KEY?.trim();
  const apiSecret = env.SOLAPI_API_SECRET?.trim();
  const pfId = env.SOLAPI_PF_ID?.trim();
  const templateId = env.SOLAPI_TEMPLATE_ID?.trim();
  const sender = env.SOLAPI_SENDER?.trim();
  if (!apiKey || !apiSecret || !pfId || !templateId || !sender) return null;
  return {
    apiKey,
    apiSecret,
    pfId,
    templateId,
    sender,
    endpoint: env.SOLAPI_ENDPOINT?.trim() || "https://api.solapi.com/messages/v4/send",
  };
}

export function buildSolapiAuthHeader(
  config: Pick<SolapiConfig, "apiKey" | "apiSecret">,
  date = new Date().toISOString(),
  salt = Math.random().toString(36).slice(2),
): string {
  const signature = createHmac("sha256", config.apiSecret).update(date + salt).digest("hex");
  return `HMAC-SHA256 apiKey=${config.apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
}

export function buildSolapiBody(
  config: SolapiConfig,
  message: NotificationMessage,
): Record<string, unknown> {
  return {
    message: {
      to: message.to,
      from: config.sender,
      text: message.text,
      kakaoOptions: {
        pfId: config.pfId,
        templateId: config.templateId,
        variables: message.variables,
        // 알림톡 실패 시 문자 대체 발송은 요금이 발생하므로 기본 비활성.
        disableSms: true,
      },
    },
  };
}

export class SolapiChannel implements NotificationChannel {
  readonly name = "solapi" as const;

  constructor(private readonly config: SolapiConfig | null = readSolapiConfig()) {}

  isConfigured(): boolean {
    return this.config !== null;
  }

  async send(message: NotificationMessage): Promise<SendResult> {
    if (!this.config) return { ok: false, error: "solapi_not_configured" };

    try {
      const response = await fetch(this.config.endpoint ?? "", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: buildSolapiAuthHeader(this.config),
        },
        body: JSON.stringify(buildSolapiBody(this.config, message)),
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });

      if (!response.ok) {
        return { ok: false, error: `solapi_http_${response.status}` };
      }

      const payload = (await response.json()) as { messageId?: string; groupId?: string };
      return { ok: true, messageId: payload.messageId ?? payload.groupId };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "solapi_unknown" };
    }
  }
}
