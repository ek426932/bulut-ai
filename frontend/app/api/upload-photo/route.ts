import { isServerAdmin } from "@/lib/adminAuth";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!(await isServerAdmin())) {
    return NextResponse.json({ detail: "Fotoğraf yüklemek veya değiştirmek için yönetici girişi gereklidir." }, { status: 401 });
  }

  try {
    const fd = await req.formData();
    let file: File | null = null;
    fd.forEach((val) => {
      if (val instanceof File && val.size > 0) {
        file = val;
      }
    });

    if (!file) {
      return NextResponse.json({ detail: "Lütfen geçerli bir görsel seçin." }, { status: 400 });
    }

    const f = file as File;
    const arrayBuffer = await f.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = f.type || "image/jpeg";
    const resimUrl = `data:${mimeType};base64,${base64}`;

    return NextResponse.json({
      mesaj: "Araç görseli başarıyla yüklendi.",
      resim_url: resimUrl
    });
  } catch (e: any) {
    return NextResponse.json({ detail: e?.message || "Fotoğraf işlenemedi." }, { status: 400 });
  }
}
