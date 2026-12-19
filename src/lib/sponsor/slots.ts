import { SITE_NAME, type SponsorSlot } from "./contracts";
import { siteConfig } from "@/lib/site";

/**
 * 지원금365가 실제로 파는 1개월 스폰서 자리.
 *
 * - 기본 최저 입찰가(reservePriceKrw)는 "이 금액 아래로는 팔지 않는다"는 바닥값이다.
 *   운영 중에는 관리자 화면에서 슬롯별로 바꿀 수 있고, 바꾼 값은 DB(sponsor_slot_settings)에 남는다.
 * - 유효 입찰이 없는 달에는 houseAd가 그 자리를 채운다. 빈칸으로 두지 않는다.
 * - 슬롯을 늘리거나 줄일 때는 이 배열만 고치면 화면·API·정산이 함께 따라온다.
 */
export const sponsorSlots: readonly SponsorSlot[] = [
  {
    id: "home-top",
    site: SITE_NAME,
    name: "홈 상단 스폰서",
    placement: "지원금365 홈 검색 결과 상단",
    description:
      "지원금·지원사업을 찾는 소상공인·예비창업자가 결과보다 먼저 지나가는 자리입니다. 1개월 단독 노출.",
    reservePriceKrw: 100_000,
    estimatedMonthlyViews: 25_000,
    houseAd: {
      serviceName: "비자이토 상담",
      label: "비자이토 자체 안내",
      title: "지원사업만으로 부족하다면 · 역설계 창업 · AI 기업진단",
      body: "사업계획서와 자격 요건에서 막힐 때, 비자이토 상담 이메일로 다음 수순을 함께 정리합니다. 상담은 별도 계약이며 지원금 선정·지급을 보장하지 않습니다.",
      href: `mailto:${siteConfig.company.email}`,
      affiliate: false,
    },
    enabled: true,
  },
  {
    id: "program-top",
    site: SITE_NAME,
    name: "지원사업 상세 상단 스폰서",
    placement: "지원금365 지원사업 상세 페이지 상단",
    description:
      "공고를 열어 자격·마감을 확인하는 신청 직전 사용자가 보는 자리입니다. 1개월 단독 노출.",
    reservePriceKrw: 80_000,
    estimatedMonthlyViews: 15_000,
    houseAd: {
      serviceName: "비자이토 자동화",
      label: "비자이토 자체 안내",
      title: "신청 서류 준비를 자동화하고 싶다면 · 비자이토 자동화 컨설팅",
      body: "공고 확인 뒤 사업계획서·증빙 준비를 줄이는 자동화 도구와 컨설팅을 안내합니다. 세무·노무·행정 대행은 해당 자격을 갖춘 전문가와 별도 계약하며, 지원금365는 신청을 대행하지 않습니다.",
      href: `mailto:${siteConfig.company.email}`,
      affiliate: false,
    },
    enabled: true,
  },
] as const;

export function findSponsorSlot(slotId: string): SponsorSlot | null {
  return sponsorSlots.find((slot) => slot.id === slotId && slot.enabled) ?? null;
}

export function isSponsorSlotId(value: string): boolean {
  return sponsorSlots.some((slot) => slot.id === value);
}
