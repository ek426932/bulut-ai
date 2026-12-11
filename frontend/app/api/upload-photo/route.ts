import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({
      message: "Görsel güncellendi",
      url: body.imageUrl || body.url || ""
    });
  } catch {
    return NextResponse.json({ message: "Görsel işlendi" });
  }
}
