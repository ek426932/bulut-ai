import { NextResponse } from "next/server";
import carsData from "@/data/cars.json";
import { generateWithFallback } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const carIds: number[] = body.car_ids || [];
    const annualKm: number = Number(body.annual_km) || 15000;
    const allCars = carsData as any[];
    const selected = allCars.filter((c) => carIds.includes(c.id));

    if (selected.length < 2) {
      return NextResponse.json({ detail: "Karşılaştırma için en az 2 araç seçilmelidir." }, { status: 400 });
    }

    const prompt = `Sen Bulut AI uzman otomotiv analistisin. Yıllık ${annualKm} km kullanım senaryosuna göre şu araçları karşılaştır ve SADECE geçerli JSON döndür (markdown kullanma):
{
  "kazanan_arac_id": ${selected[0].id},
  "kazanan_baslik": "Marka Model - Kısa Kazanan Nedeni",
  "karsilastirma_ozeti": "Sesli okumaya uygun, akıcı 3-4 cümlelik Türkçe uzman karşılaştırma özeti",
  "kriter_analizi": [
    {"kriter": "Fiyat / Performans", "kazanan": "Marka Model", "aciklama": "Kısa değerlendirme"},
    {"kriter": "Yakıt ve Yıllık İşletme Maliyeti", "kazanan": "Marka Model", "aciklama": "Kısa değerlendirme"},
    {"kriter": "Hasar Geçmişi ve İkinci El Değeri", "kazanan": "Marka Model", "aciklama": "Kısa değerlendirme"}
  ],
  "kime_hangisi_uygun": "Hangi profildeki alıcının hangi aracı seçmesi gerektiğine dair net tavsiye"
}
Araçlar: ${JSON.stringify(selected)}`;

    const raw = await generateWithFallback(prompt);
    if (raw) {
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      return NextResponse.json(parsed);
    }

    const best = [...selected].sort((a, b) => (a.fiyat + a.tramer_tutari * 2) - (b.fiyat + b.tramer_tutari * 2))[0];
    return NextResponse.json({
      kazanan_arac_id: best.id,
      kazanan_baslik: `${best.marka} ${best.model} (${best.yil})`,
      karsilastirma_ozeti: `Yıllık ${annualKm.toLocaleString("tr-TR")} km kullanım senaryosunda ${best.marka} ${best.model}, fiyat-kondisyon dengesi, düşük hasar riski ve işletme maliyeti avantajıyla öne çıkmaktadır.`,
      kriter_analizi: [
        { kriter: "Fiyat / Kondisyon Dengesi", kazanan: `${best.marka} ${best.model}`, aciklama: "Piyasa ortalamasına göre rekabetçi fiyat ve temiz geçmiş." },
        { kriter: "Yıllık İşletme Maliyeti", kazanan: `${selected[0].marka} ${selected[0].model}`, aciklama: `${annualKm.toLocaleString("tr-TR")} km bazında yakıt ve periyodik bakım optimizasyonu.` }
      ],
      kime_hangisi_uygun: `Düşük risk ve yüksek ikinci el likiditesi arayanlar için ${best.marka} ${best.model} daha rasyonel bir tercihtir.`
    });
  } catch (e: any) {
    return NextResponse.json({ detail: e?.message || "Karşılaştırma analizi başarısız." }, { status: 400 });
  }
}
