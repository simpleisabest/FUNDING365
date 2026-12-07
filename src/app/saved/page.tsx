import type { Metadata } from "next";
import { getProgramCollection } from "@/lib/programs/store";
import { SavedList } from "@/components/saved-list";

export const metadata: Metadata = {
  title: "저장한 지원사업",
  description: "별표로 저장한 지원사업을 다시 확인하세요. 저장 목록은 내 브라우저에만 남습니다.",
  alternates: { canonical: "/saved" },
  robots: { index: false, follow: true },
};

export default async function SavedPage() {
  const collection = await getProgramCollection();

  return (
    <div className="pb-[84px] md:pb-8">
      <div className="container-page pt-5 md:pt-8">
        <h1 className="text-[24px] font-extrabold tracking-[-0.03em] text-fg md:text-[28px]">
          저장한 지원사업
        </h1>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
          로그인 없이 이 브라우저에만 저장됩니다. 마감이 지난 공고는 목록에서 빠집니다.
        </p>
        <SavedList programs={collection.programs} now={new Date()} />
      </div>
    </div>
  );
}
