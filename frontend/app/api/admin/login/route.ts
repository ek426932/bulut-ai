import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createAdminToken } from "@/lib/adminAuth";

export async function POST(req: Request) {
  try {
    const { password } = await req.json();
    const correctPassword = process.env.ADMIN_PASSWORD || "bulut2026";
    if (password && password === correctPassword) {
      const res = NextResponse.json({ ok: true });
      res.cookies.set(ADMIN_COOKIE_NAME, createAdminToken(), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 gun
      });
      return res;
    }
    return NextResponse.json({ ok: false, detail: "Şifre hatalı." }, { status: 401 });
  } catch {
    return NextResponse.json({ ok: false, detail: "Geçersiz istek." }, { status: 400 });
  }
}
