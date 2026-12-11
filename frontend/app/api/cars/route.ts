import { NextResponse } from "next/server";
import carsData from "@/data/cars.json";

let runtimeCars: any[] = [...(carsData as any[])];

export async function GET() {
  return NextResponse.json({ araclar: runtimeCars, toplam: runtimeCars.length });
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let body: Record<string, any> = {};

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      fd.forEach((val, key) => {
        if (typeof val === "string") body[key] = val;
      });
    } else {
      body = await req.json();
    }

    const newCar = {
      id: Date.now(),
      marka: body.marka || "Belirtilmedi",
      model: body.model || "Standart",
      paket: body.paket || "1.6 Standart",
      yil: Number(body.yil) || 2022,
      kasa_tipi: body.kasa_tipi || "Sedan",
      yakit: body.yakit || "Benzin",
      vites: body.vites || "Otomatik",
      motor_hacmi: body.motor_hacmi || "1.6",
      beygir_gucu: Number(body.beygir_gucu) || 130,
      fiyat: Number(body.fiyat) || 950000,
      piyasa_ortalama_fiyati: Number(body.piyasa_ortalama_fiyati) || Number(body.fiyat) || 980000,
      kilometre: Number(body.kilometre) || 45000,
      hasar_durumu: body.hasar_durumu || "Hatasız",
      tramer_tutari: Number(body.tramer_tutari) || 0,
      degisen_boyali_detay: body.degisen_boyali_detay || "Değişen ve boyalı parça bulunmamaktadır.",
      yakit_tuketimi_ortalama: Number(body.yakit_tuketimi_ortalama) || 5.8,
      bakim_parca_maliyeti: body.bakim_parca_maliyeti || "Orta",
      sehir: body.sehir || "İstanbul",
      gorsel_url: body.gorsel_url || "",
      aciklama: body.aciklama || "Kullanıcı tarafından eklenen güncel ilan."
    };

    runtimeCars = [newCar, ...runtimeCars];
    return NextResponse.json({ mesaj: "İlan başarıyla eklendi.", arac: newCar });
  } catch (e: any) {
    return NextResponse.json({ detail: e?.message || "Araç eklenemedi." }, { status: 400 });
  }
}
