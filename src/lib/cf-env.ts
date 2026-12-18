/**
 * Cloudflare Workers(OpenNext) 환경값 읽기.
 *
 * Next.js 라우트 핸들러에서 process.env 로도 vars·시크릿을 읽을 수 있지만,
 * KV 같은 **바인딩 객체**는 process.env 에 들어오지 않으므로
 * getCloudflareContext().env 에서 꺼내야 한다. (src/lib/d1/d1.ts 와 같은 방식)
 */

export async function getCfEnv(): Promise<Record<string, unknown> | null> {
  try {
    const mod = await import("@opennextjs/cloudflare" as string);
    const get = (mod as { getCloudflareContext?: (options?: unknown) => unknown })
      .getCloudflareContext;
    if (typeof get !== "function") return null;
    const ctx = await Promise.resolve(get({ async: true }));
    const env = (ctx as { env?: Record<string, unknown> } | null)?.env;
    return env ?? null;
  } catch {
    // Cloudflare 밖(로컬 Node 테스트·빌드)에서는 이 모듈이 없거나 컨텍스트가 없다.
    return null;
  }
}

/** 문자열 환경값 하나를 읽는다. process.env → Workers env 순서. */
export async function readEnv(name: string): Promise<string | undefined> {
  const fromProcess =
    typeof process !== "undefined" ? process.env?.[name] : undefined;
  if (typeof fromProcess === "string" && fromProcess.trim()) return fromProcess.trim();

  const env = await getCfEnv();
  const value = env?.[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
