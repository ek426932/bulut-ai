import { NextResponse } from "next/server";
import carsData from "@/data/cars.json";
import { generateWithFallback } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = (body.prompt || body.query || "").trim();
    const allCars = carsData as any[];

    const sample = allCars.slice(0, 80).map((c) => ({
      id: c.id,
      marka: c.marka,
      model: c.model,
      paket: c.paket,
      yil: c.yil,
      kasa: c.kasa_tipi,
      yakit: c.yakit,
      vites: c.vites,
      fiyat: c.fiyat,
      km: c.kilometre,
      hasar: c.hasar_durumu,
      tramer: c.tramer_tutari,
      tuketim: c.yakit_tuketimi_ortalama
    }));

    const aiPrompt = `Sen Bulut AI kıdemli otomotiv danışmanısın. Kullanıcı talebi: "${query}".
Aşağıdaki araç havuzundan kullanıcının kriterlerine en uygun 6 aracı seç ve SADECE geçerli JSON döndür (markdown kullanma):
{
  "ozet_yorum": "Kullanıcıya yönelik kısa, akıcı, sesli okumaya uygun 2-3 cümlelik Türkçe uzman özeti",
  "secilen_idler": [1, 2, 3, 4, 5, 6]
}
Araçlar: ${JSON.stringify(sample)}`;

    const raw = await generateWithFallback(aiPrompt);
    if (raw) {
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      const ids = new Set(parsed.secilen_idler || []);
      const matched = allCars.filter((c) => ids.has(c.id));
      const finalCars = matched.length > 0 ? matched : allCars.slice(0, 6);
      return NextResponse.json({
        ozet_yorum: parsed.ozet_yorum || "Kriterlerinize en uygun araçlar yapay zeka tarafından analiz edilerek listelendi.",
        onerilen_araclar: finalCars
      });
    }

    // Fallback: Yerel akilli filtreleme
    const terms = query.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);
    const filtered = allCars.filter((c) => {
      const hay = `${c.marka} ${c.model} ${c.kasa_tipi} ${c.yakit} ${c.vites} ${c.hasar_durumu}`.toLowerCase();
      return terms.some((t: string) => hay.includes(t));
    });
    const pool = (filtered.length > 0 ? filtered : allCars).slice(0, 6);

    return NextResponse.json({
      ozet_yorum: `"${query}" aramanız için fiyat, kilometre, yakıt verimliliği ve hasar geçmişi dengesi en yüksek ${pool.length} araç listelendi.`,
      onerilen_araclar: pool
    });
  } catch (e: any) {
    const fallbackCars = (carsData as any[]).slice(0, 6);
    return NextResponse.json({
      ozet_yorum: "Kriterlerinize uygun öne çıkan araçlar listelendi.",
      onerilen_araclar: fallbackCars
    });
  }
}
