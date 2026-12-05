import { NextResponse } from "next/server";

import { adminCookieValue, checkAdminToken, SPONSOR_ADMIN_COOKIE } from "@/lib/sponsor/admin-auth";

export const dynamic = "force-dynamic";

/** 관리자 콘솔 로그인. 성공하면 서명 쿠키를 심고 콘솔로 돌려보낸다. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = typeof form?.get("token") === "string" ? String(form.get("token")).trim() : "";
  if (!checkAdminToken(token)) {
    return NextResponse.redirect(new URL("/sponsor-admin?error=1", request.url), { status: 303 });
  }
  const response = NextResponse.redirect(new URL("/sponsor-admin", request.url), { status: 303 });
  response.cookies.set(SPONSOR_ADMIN_COOKIE, adminCookieValue(token), {
    httpOnly: true,
    maxAge: 60 * 60 * 8,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

/** 로그아웃. */
export async function DELETE(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SPONSOR_ADMIN_COOKIE, "", { httpOnly: true, maxAge: 0, path: "/" });
  void request;
  return response;
}
