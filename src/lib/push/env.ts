import { readEnv } from "@/lib/cf-env";
import { readVapidConfig, type VapidConfig } from "@/lib/push/webpush";

/** Workers 환경(vars·시크릿)에서 VAPID 설정을 읽는다. 없으면 null. */
export async function getVapidConfig(): Promise<VapidConfig | null> {
  const [publicKey, privateKey, subject] = await Promise.all([
    readEnv("VAPID_PUBLIC_KEY"),
    readEnv("VAPID_PRIVATE_KEY"),
    readEnv("VAPID_SUBJECT"),
  ]);
  return readVapidConfig({
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    VAPID_SUBJECT: subject,
  });
}

export async function getBroadcastSecret(): Promise<string | undefined> {
  return readEnv("PUSH_BROADCAST_SECRET");
}
