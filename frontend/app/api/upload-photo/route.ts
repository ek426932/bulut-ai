import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    mesaj: "Araç görseli başarıyla güncellendi."
  });
}
