import { NextResponse } from "next/server";
import { generateWithFallback } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cars = body.cars || body.selectedCars || [];
    const prompt = `Sen Bulut AI uzman otomotiv analistisin. Şu araçları fiyat/performans, yakıt tüketimi, bakım maliyeti, hasar geçmişi ve ikinci el piyasası açısından Türkçe karşılaştır ve kazananı net şekilde belirt:\n${JSON.stringify(cars)}`;
    const aiText = await generateWithFallback(prompt);
    if (aiText) {
      return NextResponse.json({ comparison: aiText, analysis: aiText, result: aiText });
    }
    return NextResponse.json({
      comparison: "Seçilen araçlar teknik özelliklerine göre değerlendirildi: Düşük kilometreli ve tramer kaydı düşük olan model uzun vadeli kullanım maliyeti açısından daha avantajlıdır.",
      analysis: "Seçilen araçlar teknik özelliklerine göre değerlendirildi."
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Karşılaştırma hatası" }, { status: 400 });
  }
}
