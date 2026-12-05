import { randomUUID } from "node:crypto";

import { currentRound } from "./engine";
import { SITE_NAME, TERMS_VERSION, type SponsorBid } from "./contracts";
import { sponsorSlots } from "./slots";
import type { SponsorStore } from "./store";

/**
 * 미리보기용 예시 입찰.
 *
 * - SPONSOR_DEMO=1 이고 저장소가 메모리일 때만 한 번 채운다. 운영(Vercel)에서는 이 값을 두지 않는다.
 * - 화면 확인용이며, 실제 입찰 접수는 저장소가 연결(durable)돼야만 열린다.
 */

const seeded = Symbol.for("funding365.sponsor.preview-seeded");

function demoBid(slotId: string, month: string, amountKrw: number, businessName: string, createdAt: string, bidderKey: string): SponsorBid {
  return {
    amountKrw,
    bidderKey,
    businessName,
    createdAt,
    email: "preview@example.com",
    id: randomUUID(),
    industry: "마케팅 대행",
    landingUrl: "https://example.com/",
    managerName: "미리보기",
    month,
    phone: "010-0000-0000",
    screening: { matchedKeywords: [], reason: null, result: "PASS" },
    site: SITE_NAME,
    slotId,
    status: "ACTIVE",
    termsVersion: TERMS_VERSION,
  };
}

export async function seedPreviewData(store: SponsorStore, now: Date = new Date()): Promise<void> {
  if (process.env.SPONSOR_DEMO !== "1" || store.durable) return;
  const holder = globalThis as typeof globalThis & { [seeded]?: boolean };
  if (holder[seeded]) return;
  holder[seeded] = true;

  const round = currentRound(now);
  const startedAt = new Date(now.getTime() - 3 * 86_400_000).toISOString();
  const later = new Date(now.getTime() - 2 * 86_400_000).toISOString();
  const latest = new Date(now.getTime() - 6 * 3_600_000).toISOString();
  const home = sponsorSlots[0];
  const news = sponsorSlots[1];
  if (!home || !news) return;
  await store.insertBid(demoBid(home.id, round.month, 120_000, "가나다 마케팅", startedAt, randomUUID()));
  await store.insertBid(demoBid(home.id, round.month, 150_000, "라마바 컴퍼니", later, randomUUID()));
  await store.insertBid(demoBid(home.id, round.month, 175_000, "사아자 스튜디오", latest, randomUUID()));
  await store.insertBid(demoBid(news.id, round.month, 160_000, "카타파 테크", later, randomUUID()));
}
