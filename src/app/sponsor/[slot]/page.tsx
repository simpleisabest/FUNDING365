import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SponsorLive } from "@/components/sponsor/sponsor-live";
import { findSponsorSlot } from "@/lib/sponsor/slots";
import { getSlotView } from "@/lib/sponsor/service";
import { OG_IMAGES } from "@/lib/site";

export const dynamic = "force-dynamic";

type SlotPageProps = { params: Promise<{ slot: string }> };

export async function generateMetadata({ params }: SlotPageProps): Promise<Metadata> {
  const { slot: slotId } = await params;
  const slot = findSponsorSlot(slotId);
  if (!slot) return { title: "스폰서 자리 안내" };
  const description = `${slot.name} · ${slot.placement}. 월 최저 입찰가 ${slot.reservePriceKrw.toLocaleString("ko-KR")}원부터, 1개월 단위 최고가 입찰로 배정합니다.`;
  return {
    title: `${slot.name} 입찰`,
    description,
    alternates: { canonical: `/sponsor/${slot.id}` },
    openGraph: { title: `${slot.name} 입찰`, description, images: [OG_IMAGES.home] },
  };
}

export default async function SponsorSlotPage({ params }: SlotPageProps) {
  const { slot: slotId } = await params;
  const result = await getSlotView(slotId, null);
  if (!result) notFound();

  return (
    <main className="container-page pt-6 pb-16 md:pt-8">
      <nav aria-label="위치" className="text-[12px] text-muted">
        <Link className="hover:text-fg" href="/sponsor">
          월간 스폰서 입찰
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-fg">{result.view.slot.name}</span>
      </nav>
      <h1 className="mt-2 text-[26px] leading-[1.3] font-extrabold tracking-[-0.02em] text-fg md:text-[32px]">
        {result.view.slot.name}
      </h1>
      <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-muted">
        {result.view.slot.placement} · {result.view.slot.description}
      </p>
      <p className="mt-1 text-[11.5px] text-muted">
        월 예상 노출 약 {result.view.slot.estimatedMonthlyViews.toLocaleString("ko-KR")}회(안내용 추정) · 1개월 계약 · 부가세
        별도
      </p>

      <div className="mt-5">
        <SponsorLive
          durable={result.durable}
          initialBoard={result.view.board}
          initialMy={result.my}
          initialServerNow={result.serverNow}
          slot={result.view.slot}
        />
      </div>

      <p className="mt-5 text-[12px] leading-relaxed text-muted">
        배정 규칙과 광고 고지는{" "}
        <Link className="font-semibold text-accent-strong underline" href="/sponsor#terms">
          월간 스폰서 슬롯 배정 약관
        </Link>
        에서 확인하실 수 있습니다. 이 절차는 경매가 아니라 1개월 광고 지면 배정 절차입니다.
      </p>
    </main>
  );
}
