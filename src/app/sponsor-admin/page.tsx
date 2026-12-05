import type { Metadata } from "next";
import { cookies } from "next/headers";

import { SponsorAdminConsole } from "@/components/sponsor/sponsor-admin-console";
import { adminTokenConfigured, SPONSOR_ADMIN_COOKIE, verifyAdminCookie } from "@/lib/sponsor/admin-auth";
import { getAdminData } from "@/lib/sponsor/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "스폰서 입찰 관리",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ error?: string }> };

const inputClass = "min-h-11 rounded-md border border-line bg-surface px-3 text-[14px] text-fg";

export default async function SponsorAdminPage({ searchParams }: Props) {
  const { error } = await searchParams;

  if (!adminTokenConfigured()) {
    return (
      <main className="container-page pt-16 pb-20">
        <section className="mx-auto max-w-xl rounded-lg border border-line bg-surface p-6 shadow-card">
          <h1 className="text-[19px] font-bold text-fg">관리자 화면이 닫혀 있습니다</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Vercel 환경변수에 <code className="rounded bg-surface-2 px-1">SPONSOR_ADMIN_TOKEN</code>(16자 이상 임의
            문자열)을 등록하면 이 화면이 열립니다. 값이 없으면 누구도 관리자 기능을 쓸 수 없도록 기본으로 잠가 두었습니다.
          </p>
        </section>
      </main>
    );
  }

  const cookieStore = await cookies();
  const allowed = verifyAdminCookie(cookieStore.get(SPONSOR_ADMIN_COOKIE)?.value);

  if (!allowed) {
    return (
      <main className="container-page pt-16 pb-20">
        <section className="mx-auto max-w-md rounded-lg border border-line bg-surface p-6 shadow-card">
          <h1 className="text-[19px] font-bold text-fg">스폰서 입찰 관리</h1>
          <p className="mt-2 text-[13px] text-muted">운영자 토큰을 입력해 주세요.</p>
          {error ? <p className="mt-2 text-[12px] font-semibold text-danger">토큰이 맞지 않습니다.</p> : null}
          <form action="/api/admin/sponsor/login" className="mt-4 grid gap-3" method="post">
            <label className="grid gap-1 text-[13px] font-semibold text-fg">
              운영자 토큰
              <input autoComplete="current-password" className={inputClass} name="token" required type="password" />
            </label>
            <button className="inline-flex h-11 items-center justify-center rounded-md bg-brand px-4 text-[14px] font-semibold text-brand-fg" type="submit">
              열기
            </button>
          </form>
        </section>
      </main>
    );
  }

  let data: Awaited<ReturnType<typeof getAdminData>> | null = null;
  try {
    data = await getAdminData();
  } catch {
    data = null;
  }

  if (!data) {
    return (
      <main className="container-page pt-16 pb-20">
        <section className="mx-auto max-w-xl rounded-lg border border-line bg-surface p-6 shadow-card">
          <h1 className="text-[19px] font-bold text-fg">입찰 데이터를 읽지 못했습니다</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            저장소 연결(DATABASE_URL)과 db/sponsor.sql 적용 상태를 확인해 주세요.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="container-page pt-6 pb-16 md:pt-8">
      <SponsorAdminConsole emailConfigured={data.emailConfigured} groups={data.groups} round={data.round} storage={data.storage} />
    </main>
  );
}
