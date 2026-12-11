import { NextResponse } from "next/server";
import carsData from "@/data/cars.json";
import { generateWithFallback, localAnalyzeFallback } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = body.query || body.prompt || body.text || "";
    const cars = Array.isArray(body.cars) && body.cars.length > 0 ? body.cars : (carsData as any[]);

    const sample = cars.slice(0, 60).map((c: any) => ({
      id: c.id,
      marka: c.marka,
      model: c.model,
      yil: c.yil,
      fiyat: c.fiyat,
      km: c.kilometre,
      yakit: c.yakit,
      vites: c.vites,
      kasa: c.kasa_tipi,
      tramer: c.tramer,
      durum: c.boya_degisen
    }));

    const prompt = `Sen Bulut AI otomotiv danışmanısın. Kullanıcı talebi: "${query}".
Aşağıdaki araç listesinden en uygun 4-6 aracı seç ve SADECE geçerli JSON döndür (markdown kullanma):
{
  "ozet": "Kullanıcıya kısa, net Türkçe uzman değerlendirmesi",
  "secilen_idler": [1, 2, 3],
  "tavsiye": "Kısa satın alma tavsiyesi"
}
Araçlar: ${JSON.stringify(sample)}`;

    const raw = await generateWithFallback(prompt);
    if (raw) {
      const cleaned = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      const ids = new Set(parsed.secilen_idler || []);
      const matched = cars.filter((c: any) => ids.has(c.id));
      const finalCars = matched.length > 0 ? matched : cars.slice(0, 6);
      return NextResponse.json({
        ozet: parsed.ozet || "Kriterlerinize uygun araçlar analiz edildi.",
        onerilen_araclar: finalCars,
        cars: finalCars,
        tavsiye: parsed.tavsiye || ""
      });
    }

    const fb = localAnalyzeFallback(query);
    return NextResponse.json({ ...fb, cars: fb.onerilen_araclar });
  } catch {
    const fb = localAnalyzeFallback("");
    return NextResponse.json({ ...fb, cars: fb.onerilen_araclar });
  }
}
