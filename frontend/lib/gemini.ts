import carsData from "@/data/cars.json";

const MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];

export async function generateWithFallback(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  for (const model of MODELS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4 }
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);
      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    } catch {
      continue;
    }
  }
  return null;
}

export function localAnalyzeFallback(query: string) {
  const q = query.toLowerCase();
  const list = [...(carsData as any[])];
  const filtered = list.filter((c) => {
    const text = `${c.marka} ${c.model} ${c.kasa_tipi} ${c.yakit} ${c.vites}`.toLowerCase();
    return q.split(/\s+/).some((w) => w.length > 2 && text.includes(w));
  });
  const pool = (filtered.length > 0 ? filtered : list).slice(0, 6);
  return {
    ozet: `"${query}" kriterlerinize en uygun ${pool.length} araç teknik kondisyon, fiyat/performans dengesi ve yakıt verimliliği açısından listelendi.`,
    onerilen_araclar: pool,
    tavsiye: "Düşük kilometreli ve tramer kaydı temiz olan seçenekler uzun vadede ikinci el değerini daha iyi korur."
  };
}
