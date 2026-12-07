import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * Cloudflare Workers 배포 설정 (fund.bizaito.com).
 * 빌드: npm run cf:build  → .open-next/worker.js + .open-next/assets
 * 배포: npm run cf:deploy (Cloudflare 계정 인증 필요)
 */
export default defineCloudflareConfig({});
