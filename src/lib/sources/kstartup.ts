import type { Program } from "@/lib/types";
import { fetchGenericPrograms, type AliasMap } from "@/lib/sources/generic";
import {
  requireEnv,
  type FetchContext,
  type SourceAdapter,
  type SourceEnv,
} from "@/lib/sources/types";

/**
 * K-Startup(창업지원사업 통합공고) 어댑터.
 *
 * 공공데이터포털에서 "창업지원사업 공고 조회" 서비스키를 발급받아
 * KSTARTUP_API_URL 과 KSTARTUP_API_KEY 를 설정하면 동작한다.
 * 엔드포인트와 필드명은 서비스키 발급 후 실제 응답으로 1회 검증이 필요하다.
 */

const ALIASES: AliasMap = {
  id: ["bizPbancSn", "pblancId", "bizId", "id", "sn"],
  title: ["bizPbancNm", "pblancNm", "bizNm", "title"],
  summary: ["bizSumry", "bsnsSumryCn", "pblancCn", "summary"],
  organization: ["pbancInstNm", "jrsdInsttNm", "operInstNm", "organization"],
  startDate: ["aplyBgnDe", "reqstBeginDe", "rcptBgnDe"],
  endDate: ["aplyEndDe", "reqstEndDe", "rcptEndDe"],
  url: ["bizPbancUrl", "pblancUrl", "detailUrl", "url"],
  postedAt: ["regDt", "creatPnttm", "postedAt"],
  views: ["inqCnt", "inqireCnt", "views"],
  target: ["sprtTrgtNm", "aplyTrgtNm", "trgtNm"],
  region: ["suptReginNm", "areaNm", "region"],
};

export const kstartupAdapter: SourceAdapter = {
  id: "kstartup",
  label: "K-Startup",
  configurationHint:
    "KSTARTUP_API_URL 과 KSTARTUP_API_KEY 를 설정하면 K-Startup 공고를 수집합니다.",
  isConfigured(env: SourceEnv) {
    return Boolean(env.KSTARTUP_API_URL?.trim() && env.KSTARTUP_API_KEY?.trim());
  },
  async fetchPrograms(env: SourceEnv, context: FetchContext): Promise<Program[]> {
    requireEnv(env, "KSTARTUP_API_KEY", "kstartup");
    return fetchGenericPrograms({
      source: "kstartup",
      env,
      urlKey: "KSTARTUP_API_URL",
      keyKey: "KSTARTUP_API_KEY",
      keyParam: env.KSTARTUP_KEY_PARAM?.trim() || "serviceKey",
      aliases: ALIASES,
      context,
    });
  },
};
