import type { Program } from "@/lib/types";
import { fetchGenericPrograms, type AliasMap } from "@/lib/sources/generic";
import {
  requireEnv,
  type FetchContext,
  type SourceAdapter,
  type SourceEnv,
} from "@/lib/sources/types";

/**
 * 보조금24(정부24) 어댑터.
 *
 * 보조금24는 개인별 맞춤 보조금 안내가 중심이라, 공고 목록 API는
 * 공공데이터포털 활용신청 후 제공되는 엔드포인트를 BOJO24_API_URL 로 주입한다.
 * 서비스키가 없으면 수집을 건너뛰고, 화면은 시드/다른 출처 데이터로 동작한다.
 */

const ALIASES: AliasMap = {
  id: ["svcId", "servId", "pblancId", "id"],
  title: ["svcNm", "servNm", "pblancNm", "title"],
  summary: ["svcPurps", "servDgst", "bsnsSumryCn", "summary"],
  organization: ["jurMnofNm", "jurInsttNm", "organization"],
  startDate: ["aplyBgnDe", "reqstBeginDe", "svcBgnDe"],
  endDate: ["aplyEndDe", "reqstEndDe", "svcEndDe"],
  url: ["svcUrl", "servUrl", "pblancUrl", "url"],
  postedAt: ["regDt", "creatPnttm", "postedAt"],
  views: ["inqCnt", "views"],
  target: ["sprtTrgtNm", "trgtNm", "servTarget"],
  region: ["areaNm", "suptReginNm", "region"],
};

export const bojo24Adapter: SourceAdapter = {
  id: "bojo24",
  label: "보조금24",
  configurationHint:
    "BOJO24_API_URL 과 BOJO24_API_KEY 를 설정하면 보조금24 목록을 수집합니다.",
  isConfigured(env: SourceEnv) {
    return Boolean(env.BOJO24_API_URL?.trim() && env.BOJO24_API_KEY?.trim());
  },
  async fetchPrograms(env: SourceEnv, context: FetchContext): Promise<Program[]> {
    requireEnv(env, "BOJO24_API_KEY", "bojo24");
    return fetchGenericPrograms({
      source: "bojo24",
      env,
      urlKey: "BOJO24_API_URL",
      keyKey: "BOJO24_API_KEY",
      keyParam: env.BOJO24_KEY_PARAM?.trim() || "serviceKey",
      aliases: ALIASES,
      context,
    });
  },
};
