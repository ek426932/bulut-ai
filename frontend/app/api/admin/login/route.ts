import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { password } = await req.json();
    const correctPassword = process.env.ADMIN_PASSWORD || "bulut2026";
    if (password && password === correctPassword) {
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: false, detail: "Şifre hatalı." }, { status: 401 });
  } catch {
    return NextResponse.json({ ok: false, detail: "Geçersiz istek." }, { status: 400 });
  }
}
