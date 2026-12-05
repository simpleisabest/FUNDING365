import { describe, expect, it } from "vitest";

import {
  addMonths,
  auctionRoundForMonth,
  buildBoard,
  currentRound,
  minimumBidKrw,
  monthOf,
  myBidView,
  rankBids,
  screenAdvertiser,
  settleAuction,
  validateBidInput,
} from "@/lib/sponsor/engine";
import type { SponsorBid, SponsorSlot } from "@/lib/sponsor/contracts";
import { findSponsorSlot, sponsorSlots } from "@/lib/sponsor/slots";
import { SITE_NAME } from "@/lib/sponsor/contracts";

const slot: SponsorSlot = {
  id: "home-top",
  site: SITE_NAME,
  name: "홈 상단 스폰서",
  placement: "홈 히어로 아래",
  description: "테스트 슬롯",
  reservePriceKrw: 100_000,
  estimatedMonthlyViews: 1_000,
  houseAd: { affiliate: false, body: "자체 안내", href: "/sponsor", label: "자체 광고", serviceName: "BIZAITO", title: "자체 안내" },
  enabled: true,
};

let sequence = 0;
function bid(overrides: Partial<SponsorBid> = {}): SponsorBid {
  sequence += 1;
  return {
    amountKrw: 110_000,
    bidderKey: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
    businessName: "테스트 상호",
    createdAt: `2026-12-01T00:00:${String(sequence).padStart(2, "0")}Z`,
    email: "advertiser@example.com",
    id: `bid-${String(sequence).padStart(4, "0")}`,
    industry: "마케팅 대행",
    landingUrl: "https://example.com/",
    managerName: "담당자",
    month: "2027-01",
    phone: "010-0000-0000",
    screening: { matchedKeywords: [], reason: null, result: "PASS" },
    site: SITE_NAME,
    slotId: slot.id,
    status: "ACTIVE",
    termsVersion: "funding365-sponsor-terms-2026-12-05",
    ...overrides,
  };
}

describe("스폰서 입찰 규칙", () => {
  it("회차 일정은 전월 1일 시작·20일 마감·25일 결제·당월 1일 게재이다", () => {
    const round = auctionRoundForMonth("2027-01");
    expect(round.opensAt).toBe("2026-12-01T00:00:00+09:00");
    expect(round.closesAt).toBe("2026-12-20T23:59:59+09:00");
    expect(round.paymentDueAt).toBe("2026-12-25T23:59:59+09:00");
    expect(round.publishAt).toBe("2027-01-01T00:00:00+09:00");
  });

  it("한국 시각 기준으로 이번 회차와 다음 회차를 고른다", () => {
    expect(currentRound(new Date("2026-12-05T03:00:00Z")).month).toBe("2027-01");
    expect(currentRound(new Date("2026-12-20T14:50:00Z")).month).toBe("2027-01");
    expect(currentRound(new Date("2026-12-20T15:10:00Z")).month).toBe("2027-02");
    expect(monthOf(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01");
    expect(addMonths("2026-12", 2)).toBe("2027-02");
  });

  it("사행성·불법 리딩·다단계는 막고, 금융·의료는 검수로 보낸다", () => {
    expect(screenAdvertiser({ businessName: "가나다", industry: "카지노", landingUrl: "https://a.com" }).result).toBe("BLOCK");
    expect(screenAdvertiser({ businessName: "리딩방", industry: "주식", landingUrl: "https://a.com" }).result).toBe("BLOCK");
    expect(screenAdvertiser({ businessName: "가나다", industry: "보험 설계", landingUrl: "https://a.com" }).result).toBe("REVIEW");
    expect(screenAdvertiser({ businessName: "가나다", industry: "마케팅 대행", landingUrl: "https://a.com" }).result).toBe("PASS");
  });

  it("입찰서는 최저가·1,000원 단위·공개 https 주소·약관 동의를 확인한다", () => {
    const base = {
      amountKrw: 100_000,
      businessName: "가나다 마케팅",
      email: "owner@example.com",
      industry: "마케팅 대행",
      landingUrl: "https://example.com/landing?a=1#section",
      managerName: "홍길동",
      phone: "010-1234-5678",
      termsAccepted: true,
    };
    const ok = validateBidInput(base, { minimumBidKrw: 100_000, slot });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.value.landingUrl).toBe("https://example.com/landing?a=1");

    const tooLow = validateBidInput({ ...base, amountKrw: 90_000 }, { minimumBidKrw: 100_000, slot });
    expect(tooLow.ok).toBe(false);
    const oddStep = validateBidInput({ ...base, amountKrw: 100_500 }, { minimumBidKrw: 100_000, slot });
    expect(oddStep.ok).toBe(false);
    const local = validateBidInput({ ...base, landingUrl: "http://localhost:3000" }, { minimumBidKrw: 100_000, slot });
    expect(local.ok).toBe(false);
    const noTerms = validateBidInput({ ...base, termsAccepted: false }, { minimumBidKrw: 100_000, slot });
    expect(noTerms.ok).toBe(false);
    const blocked = validateBidInput({ ...base, industry: "사설토토" }, { minimumBidKrw: 100_000, slot });
    expect(blocked.ok).toBe(false);
  });

  it("같은 입찰자는 가장 높은 금액 하나만 남고, 동액이면 먼저 넣은 쪽이 앞선다", () => {
    const first = bid({ amountKrw: 120_000, bidderKey: "a".repeat(8) });
    const raised = bid({ amountKrw: 150_000, bidderKey: "a".repeat(8) });
    const sameAmountLater = bid({ amountKrw: 150_000, bidderKey: "b".repeat(8) });
    const ranked = rankBids([first, raised, sameAmountLater], 100_000);
    expect(ranked).toHaveLength(2);
    expect(ranked[0]?.bid.id).toBe(raised.id);
    expect(ranked[1]?.bid.id).toBe(sameAmountLater.id);
    expect(minimumBidKrw(100_000, ranked)).toBe(160_000);
  });

  it("최저 입찰가 미만 입찰은 순위에 들지 않는다", () => {
    const low = bid({ amountKrw: 50_000 });
    expect(rankBids([low], 100_000)).toHaveLength(0);
  });

  it("공개 현황은 금액·순위만 내보내고 상호는 게재 확정 뒤에만 붙인다", () => {
    const round = auctionRoundForMonth("2027-01");
    const bids = [bid({ amountKrw: 150_000 }), bid({ amountKrw: 120_000 })];
    const open = buildBoard({ award: null, bids, now: new Date("2026-12-05T03:00:00Z"), round, slot });
    expect(open.phase).toBe("OPEN");
    expect(open.highestBidKrw).toBe(150_000);
    expect(open.bidderCount).toBe(2);
    expect(open.publishedSponsor).toBeNull();
    expect(JSON.stringify(open)).not.toContain("advertiser@example.com");
    expect(JSON.stringify(open)).not.toContain("010-0000-0000");
  });

  it("마감 뒤 1위를 확정하고, 미결제면 차순위로 승계한다", () => {
    const round = auctionRoundForMonth("2027-01");
    const winner = bid({ amountKrw: 150_000 });
    const runnerUp = bid({ amountKrw: 120_000 });
    const afterClose = new Date("2026-12-21T00:10:00Z");

    const first = settleAuction({ award: null, bids: [winner, runnerUp], now: afterClose, round, slot });
    expect(first.awardChanged).toBe(true);
    expect(first.award?.status).toBe("PENDING_PAYMENT");
    expect(first.award?.bidId).toBe(winner.id);
    expect(first.notices[0]?.to).toBe("advertiser@example.com");

    // 정산을 다시 돌려도 같은 수상 기록을 유지한다(멱등).
    const again = settleAuction({ award: first.award, bids: [winner, runnerUp], now: afterClose, round, slot });
    expect(again.awardChanged).toBe(false);

    // 결제 기한 경과 → 이탈, 그 다음 실행에서 차순위가 올라온다.
    const duePassed = new Date("2026-12-26T00:10:00Z");
    const forfeited = settleAuction({ award: first.award, bids: [winner, runnerUp], now: duePassed, round, slot });
    expect(forfeited.award?.status).toBe("FORFEITED");
    const successor = settleAuction({ award: forfeited.award, bids: [winner, runnerUp], now: duePassed, round, slot });
    expect(successor.award?.bidId).toBe(runnerUp.id);
    expect(successor.award?.rank).toBe(2);
    expect(successor.bidStatusChanges).toEqual([{ bidId: winner.id, status: "LOST" }]);
  });

  it("입찰이 없으면 자체 광고(HOUSE)로 채운다", () => {
    const round = auctionRoundForMonth("2027-01");
    const board = buildBoard({ award: null, bids: [], now: new Date("2026-12-21T00:10:00Z"), round, slot });
    expect(board.phase).toBe("HOUSE");
    expect(board.houseAd.title).toBe("자체 안내");
  });

  it("내 입찰 현황은 입찰자 키로만 찾고, 다른 광고주 정보는 담지 않는다", () => {
    const round = auctionRoundForMonth("2027-01");
    const mine = bid({ amountKrw: 120_000, bidderKey: "c".repeat(8) });
    const other = bid({ amountKrw: 150_000, bidderKey: "d".repeat(8) });
    const view = myBidView({ bidderKey: "c".repeat(8), bids: [mine, other], round, slot });
    expect(view).toMatchObject({ amountKrw: 120_000, hasBid: true, outbid: true, rank: 2 });
    expect(JSON.stringify(view)).not.toContain("테스트 상호");
  });
});

describe("지원금365 슬롯 정의", () => {
  it("홈·지원사업 상세 두 자리를 팔고, 모두 자체 광고를 갖는다", () => {
    expect(sponsorSlots.map((item) => item.id)).toEqual(["home-top", "program-top"]);
    for (const item of sponsorSlots) {
      expect(item.enabled).toBe(true);
      expect(item.reservePriceKrw).toBeGreaterThan(0);
      expect(item.houseAd.title.length).toBeGreaterThan(4);
      expect(/^https?:\/\//.test(item.houseAd.href)).toBe(true);
      expect(item.site).toBe(SITE_NAME);
    }
    expect(findSponsorSlot("home-top")?.name).toContain("홈 상단");
    expect(findSponsorSlot("program-top")?.name).toContain("지원사업 상세");
    expect(findSponsorSlot("없는-자리")).toBeNull();
  });

  it("자체 광고는 비제휴로 두고 지원금 보장 문구를 쓰지 않는다", () => {
    for (const item of sponsorSlots) {
      expect(item.houseAd.affiliate).toBe(false);
      const text = `${item.houseAd.title} ${item.houseAd.body}`;
      expect(text).not.toMatch(/100%|확정 지급|무조건|반드시 선정|선정 보장/);
    }
  });
});
