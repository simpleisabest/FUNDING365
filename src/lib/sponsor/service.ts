import { randomUUID } from "node:crypto";

import {
  addMonths,
  auctionRoundForMonth,
  buildBoard,
  currentRound,
  minimumBidKrw,
  monthOf,
  myBidView,
  rankBids,
  settleAuction,
  validateBidInput,
  type AuctionRound,
  type BidFieldError,
  type MyBidView,
  type SponsorBoard,
} from "./engine";
import { SITE_NAME, TERMS_VERSION, type SponsorAward, type SponsorBid, type SponsorSlot } from "./contracts";
import { dispatchNotification, outbidDraft, sponsorEmailConfigured } from "./notify";
import { getSponsorStore, MemorySponsorStore, resolveSlotSettings, sponsorStorageMode, type SponsorStore } from "./store";
import { findSponsorSlot } from "./slots";
import { seedPreviewData } from "./preview";

/**
 * 화면·API·정산이 함께 쓰는 입찰 서비스 계층.
 * store(저장) + engine(규칙) + notify(알림)를 조합하고, 바깥에는 필요한 값만 내보낸다.
 */

export type SponsorError = Readonly<{
  ok: false;
  status: number;
  code: string;
  message: string;
  errors?: readonly BidFieldError[];
}>;

export type SlotView = Readonly<{
  slot: SponsorSlot;
  board: SponsorBoard;
}>;

function withReserve(slot: SponsorSlot, reservePriceKrw: number): SponsorSlot {
  return { ...slot, reservePriceKrw };
}

async function slotContext(slotId: string) {
  const store = await getSponsorStore();
  const settings = await resolveSlotSettings(store);
  const entry = settings.get(slotId);
  const configured = findSponsorSlot(slotId);
  if (!entry || !configured) return null;
  return { store, slot: withReserve(configured, entry.setting.reservePriceKrw), enabled: entry.setting.enabled, settings };
}

export async function getSponsorOverview(now: Date = new Date()): Promise<{
  round: AuctionRound;
  slots: readonly SlotView[];
  durable: boolean;
  storage: ReturnType<typeof sponsorStorageMode>;
  emailConfigured: boolean;
}> {
  const store = await getSponsorStore();
  await seedPreviewData(store, now);
  const round = currentRound(now);
  let settings: Awaited<ReturnType<typeof resolveSlotSettings>>;
  let bids: readonly SponsorBid[] = [];
  let awards: readonly SponsorAward[] = [];
  let available = true;
  try {
    settings = await resolveSlotSettings(store);
    [bids, awards] = await Promise.all([store.listBids({ month: round.month }), store.listAwards({ month: round.month })]);
  } catch {
    // 표가 아직 적용되지 않았거나 연결이 끊겨도 페이지는 열려야 한다. 입찰 접수만 닫는다.
    available = false;
    settings = await resolveSlotSettings(new MemorySponsorStore());
  }
  const slots = [...settings.values()]
    .filter(({ setting }) => setting.enabled)
    .map(({ slot, setting }) => {
      const configured = withReserve(slot, setting.reservePriceKrw);
      const award = awards.find((entry) => entry.slotId === slot.id) ?? null;
      return { board: buildBoard({ award, bids, now, round, slot: configured }), slot: configured };
    });
  return { durable: store.durable && available, emailConfigured: sponsorEmailConfigured(), round, slots, storage: sponsorStorageMode() };
}

export async function getSlotView(
  slotId: string,
  bidderKey: string | null,
  now: Date = new Date(),
): Promise<{ view: SlotView; my: MyBidView; round: AuctionRound; durable: boolean; serverNow: string } | null> {
  const context = await slotContext(slotId);
  if (!context || !context.enabled) return null;
  await seedPreviewData(context.store, now);
  const round = currentRound(now);
  let bids: readonly SponsorBid[] = [];
  let award: SponsorAward | null = null;
  let available = true;
  try {
    [bids, award] = await Promise.all([context.store.listBids({ slotId, month: round.month }), context.store.getAward(slotId, round.month)]);
  } catch {
    available = false;
  }
  return {
    durable: context.store.durable && available,
    my: myBidView({ bidderKey, bids, round, slot: context.slot }),
    serverNow: now.toISOString(),
    round,
    view: { board: buildBoard({ award, bids, now, round, slot: context.slot }), slot: context.slot },
  };
}

export type PlaceBidResult =
  | { ok: true; bid: SponsorBid; board: SponsorBoard; my: MyBidView; durable: boolean }
  | SponsorError;

/**
 * 입찰 접수.
 * - 저장소가 영구 저장이 아니면(미리보기) 접수하지 않는다. 광고주의 입찰이 사라지는 것이 가장 큰 사고다.
 * - 마감 시각은 서버 시각으로만 판단한다.
 */
export async function placeBid(input: {
  slotId: string;
  body: Record<string, unknown>;
  bidderKey: string | null;
  now?: Date;
  ipHash?: string | null;
}): Promise<PlaceBidResult> {
  const now = input.now ?? new Date();
  const context = await slotContext(input.slotId);
  if (!context || !context.enabled) return { ok: false, status: 404, code: "SLOT_NOT_FOUND", message: "없는 광고 자리입니다." };

  if (!context.store.durable) {
    return {
      ok: false,
      status: 503,
      code: "STORAGE_NOT_CONFIGURED",
      message: "입찰 저장소가 아직 연결되지 않았습니다. 광고 문의는 support@fund.bizaito.com 으로 보내 주세요.",
    };
  }

  const round = currentRound(now);
  const nowMs = now.getTime();
  if (nowMs < Date.parse(round.opensAt)) return { ok: false, status: 409, code: "NOT_OPEN", message: "아직 입찰이 시작되지 않았습니다." };
  if (nowMs > Date.parse(round.closesAt)) return { ok: false, status: 409, code: "CLOSED", message: "이번 회차 입찰이 마감되었습니다." };

  let bids: readonly SponsorBid[];
  try {
    bids = await context.store.listBids({ slotId: input.slotId, month: round.month });
  } catch {
    return {
      ok: false,
      status: 503,
      code: "STORAGE_NOT_CONFIGURED",
      message: "입찰 저장소가 아직 연결되지 않았습니다. 광고 문의는 support@fund.bizaito.com 으로 보내 주세요.",
    };
  }
  const ranked = rankBids(bids, context.slot.reservePriceKrw);
  const validation = validateBidInput(
    {
      amountKrw: typeof input.body.amountKrw === "string" ? Number(input.body.amountKrw) : input.body.amountKrw,
      businessName: input.body.businessName,
      email: input.body.email,
      industry: input.body.industry,
      landingUrl: input.body.landingUrl,
      managerName: input.body.managerName,
      phone: input.body.phone,
      termsAccepted: input.body.termsAccepted,
    },
    { minimumBidKrw: minimumBidKrw(context.slot.reservePriceKrw, ranked), slot: context.slot },
  );
  if (!validation.ok) return { ok: false, status: 422, code: "INVALID_BID", message: "입력한 내용을 다시 확인해 주세요.", errors: validation.errors };

  const bidderKey = input.bidderKey && /^[0-9a-f-]{36}$/i.test(input.bidderKey) ? input.bidderKey : randomUUID();
  const previousLeader = ranked[0]?.bid ?? null;
  const bid: SponsorBid = {
    ...validation.value,
    bidderKey,
    createdAt: now.toISOString(),
    id: randomUUID(),
    month: round.month,
    site: context.slot.site,
    status: "ACTIVE",
    termsVersion: TERMS_VERSION,
  };
  void input.ipHash; // 개인정보 최소화: IP 원문은 저장하지 않는다. 필요하면 해시만 별도 저장한다.
  try {
    await context.store.insertBid(bid);
  } catch {
    return {
      ok: false,
      status: 503,
      code: "STORAGE_ERROR",
      message: "입찰을 저장하지 못했습니다. 잠시 후 다시 시도하시고, 계속되면 support@fund.bizaito.com 으로 알려 주세요.",
    };
  }

  const nextBids = await context.store.listBids({ slotId: input.slotId, month: round.month });
  const nextRanked = rankBids(nextBids, context.slot.reservePriceKrw);
  const top = nextRanked[0];
  if (previousLeader && top?.bid.id === bid.id && previousLeader.bidderKey !== bidderKey) {
    await dispatchNotification(context.store, {
      ...outbidDraft({
        closesLabel: round.closesAt,
        month: round.month,
        monthLabel: `${round.month.slice(0, 4)}년 ${Number(round.month.slice(5, 7))}월`,
        previousBid: previousLeader,
        slotId: input.slotId,
        slotName: context.slot.name,
        topAmountKrw: bid.amountKrw,
      }),
    });
  }

  return {
    board: buildBoard({ award: await context.store.getAward(input.slotId, round.month), bids: nextBids, now, round, slot: context.slot }),
    bid,
    durable: true,
    my: myBidView({ bidderKey, bids: nextBids, round, slot: context.slot }),
    ok: true,
  };
}

export type SettlementRun = Readonly<{
  processed: number;
  awardsChanged: number;
  notices: number;
}>;

/**
 * 마감·미결제·게재 판정 작업. 하루에 한 번(또는 관리자 화면에서) 돌린다.
 * - 방금 마감된 회차와 최근 3개월을 훑는다.
 * - 승계는 다음 순위가 올라오는 것까지 한 실행에서 처리되도록 두 번 돈다.
 */
export async function runSettlement(now: Date = new Date()): Promise<SettlementRun> {
  const store = await getSponsorStore();
  const settings = await resolveSlotSettings(store);
  const months = [monthOf(now), addMonths(monthOf(now), 1), addMonths(monthOf(now), -1)];
  let processed = 0;
  let awardsChanged = 0;
  let notices = 0;

  for (let pass = 0; pass < 2; pass += 1) {
    for (const [slotId, { slot, setting }] of settings) {
      if (!setting.enabled) continue;
      const configured = withReserve(slot, setting.reservePriceKrw);
      for (const month of months) {
        const round = auctionRoundForMonth(month);
        if (now.getTime() < Date.parse(round.closesAt)) continue;
        processed += 1;
        const bids = await store.listBids({ slotId, month });
        if (bids.length === 0) continue;
        const award = await store.getAward(slotId, month);
        const result = settleAuction({ award, bids, now, round, slot: configured });
        if (result.awardChanged && result.award) {
          await store.saveAward(result.award);
          awardsChanged += 1;
        }
        for (const change of result.bidStatusChanges) await store.updateBidStatus(change.bidId, change.status);
        for (const notice of result.notices) {
          await dispatchNotification(store, { ...notice, month, slotId });
          notices += 1;
        }
      }
    }
  }

  return { awardsChanged, notices, processed };
}

export type AdminSlotGroup = Readonly<{
  slot: SponsorSlot;
  month: string;
  board: SponsorBoard;
  award: SponsorAward | null;
  bids: readonly SponsorBid[];
}>;

export async function getAdminData(now: Date = new Date()): Promise<{
  storage: ReturnType<typeof sponsorStorageMode>;
  emailConfigured: boolean;
  round: AuctionRound;
  groups: readonly AdminSlotGroup[];
}> {
  const store = await getSponsorStore();
  const settings = await resolveSlotSettings(store);
  const round = currentRound(now);
  const previousMonth = addMonths(round.month, -1);
  const groups: AdminSlotGroup[] = [];
  for (const [slotId, { slot, setting }] of settings) {
    const configured = withReserve(slot, setting.reservePriceKrw);
    for (const month of [round.month, previousMonth]) {
      const [bids, award] = await Promise.all([store.listBids({ slotId, month }), store.getAward(slotId, month)]);
      if (bids.length === 0 && !award) continue;
      groups.push({
        award,
        bids,
        board: buildBoard({ award, bids, now, round: auctionRoundForMonth(month), slot: configured }),
        month,
        slot: configured,
      });
    }
  }
  return { emailConfigured: sponsorEmailConfigured(), groups, round, storage: sponsorStorageMode() };
}

export type AdminAction =
  | { action: "set_reserve"; slotId: string; reservePriceKrw: number; enabled: boolean }
  | { action: "mark_paid"; slotId: string; month: string; awardId: string }
  | { action: "approve"; slotId: string; month: string; awardId: string }
  | { action: "reject"; slotId: string; month: string; awardId: string; note?: string }
  | { action: "settle" };

export async function performAdminAction(input: AdminAction, now: Date = new Date()): Promise<{ ok: true; message: string } | SponsorError> {
  const store: SponsorStore = await getSponsorStore();

  if (input.action === "settle") {
    const result = await runSettlement(now);
    return { message: `정산 실행 완료 · 수상 기록 ${result.awardsChanged}건, 알림 ${result.notices}건`, ok: true };
  }

  if (input.action === "set_reserve") {
    if (!Number.isInteger(input.reservePriceKrw) || input.reservePriceKrw < 0) {
      return { code: "INVALID_RESERVE", message: "최저 입찰가는 0원 이상 정수여야 합니다.", ok: false, status: 422 };
    }
    if (!findSponsorSlot(input.slotId)) return { code: "SLOT_NOT_FOUND", message: "없는 슬롯입니다.", ok: false, status: 404 };
    await store.setSlotSetting(input.slotId, { enabled: input.enabled, reservePriceKrw: input.reservePriceKrw });
    return { message: "최저 입찰가를 저장했습니다.", ok: true };
  }

  const award = await store.getAward(input.slotId, input.month);
  if (!award || award.id !== input.awardId) {
    return { code: "AWARD_NOT_FOUND", message: "해당 회차의 수상 기록을 찾지 못했습니다.", ok: false, status: 404 };
  }
  const round = auctionRoundForMonth(input.month);
  const settings = await resolveSlotSettings(store);
  const configured = settings.get(input.slotId);
  if (!configured) return { code: "SLOT_NOT_FOUND", message: "없는 슬롯입니다.", ok: false, status: 404 };
  const slot = withReserve(configured.slot, configured.setting.reservePriceKrw);

  if (input.action === "mark_paid") {
    await store.saveAward({ ...award, note: award.note || "결제 확인", status: "PAID", updatedAt: now.toISOString() });
    return { message: "결제 확인으로 기록했습니다. 검수 승인 후 게재일 0시에 노출됩니다.", ok: true };
  }

  if (input.action === "approve") {
    if (award.status !== "PAID" && award.status !== "APPROVED") {
      return { code: "PAYMENT_REQUIRED", message: "결제 확인 후에 검수 승인이 가능합니다.", ok: false, status: 409 };
    }
    await store.saveAward({ ...award, note: award.note || "검수 승인", status: "APPROVED", updatedAt: now.toISOString() });
    await runSettlement(now);
    return { message: "검수 승인했습니다. 게재일이 지나면 자동으로 노출됩니다.", ok: true };
  }

  // reject: 게재 거절 → 다음 순위 승계
  await store.saveAward({ ...award, note: input.note?.slice(0, 300) || "관리자 검수 거절", status: "REJECTED", updatedAt: now.toISOString() });
  const bids = await store.listBids({ slotId: input.slotId, month: input.month });
  const winner = bids.find((bid) => bid.id === award.bidId);
  if (winner) await store.updateBidStatus(winner.id, "DISQUALIFIED");
  const settled = settleAuction({ award: { ...award, status: "REJECTED" }, bids, now, round, slot });
  if (settled.awardChanged && settled.award) await store.saveAward(settled.award);
  for (const change of settled.bidStatusChanges) await store.updateBidStatus(change.bidId, change.status);
  for (const notice of settled.notices) await dispatchNotification(store, { ...notice, month: input.month, slotId: input.slotId });
  return { message: "게재를 거절하고 다음 순위로 넘겼습니다.", ok: true };
}

export type SponsorBannerData = Readonly<{
  kind: "SPONSOR" | "HOUSE";
  label: string;
  title: string;
  body: string;
  href: string;
  affiliate: boolean;
  businessName: string | null;
  slotId: string;
}>;

/**
 * 사이트 지면에 실제로 거는 배너.
 * - 이번 달 게재가 확정(PUBLISHED)된 광고가 있으면 그 광고를 건다.
 * - 없으면 대표님 자체 서비스 배너로 채운다(공실 없음).
 * - DB를 읽지 못해도 화면이 깨지지 않도록 자체 배너를 돌려준다.
 */
export async function getActiveBanner(slotId: string, now: Date = new Date()): Promise<SponsorBannerData> {
  const configured = findSponsorSlot(slotId);
  const fallback = configured?.houseAd ?? {
    affiliate: false,
    body: "",
    href: "/sponsor",
    label: SITE_NAME,
    serviceName: SITE_NAME,
    title: "이 자리는 지원금365 스폰서 자리입니다",
  };
  const house = { affiliate: fallback.affiliate, body: fallback.body, businessName: null, href: fallback.href, kind: "HOUSE" as const, label: fallback.label, slotId, title: fallback.title };
  if (!configured) return house;
  try {
    const store = await getSponsorStore();
    const month = monthOf(now);
    const award = await store.getAward(slotId, month);
    if (!award || award.status !== "PUBLISHED") return house;
    const bid = await store.getBid(award.bidId);
    if (!bid) return house;
    return {
      affiliate: false,
      body: `${bid.industry} · ${bid.businessName}`,
      businessName: bid.businessName,
      href: bid.landingUrl,
      kind: "SPONSOR",
      label: "광고",
      slotId,
      title: bid.businessName,
    };
  } catch {
    return house;
  }
}
