import { isServerAdmin } from "@/lib/adminAuth";
import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

const REDIS_KEY = "bulut_ai_cars";
import fs from "fs";
import path from "path";

function loadDefaultCars(): any[] {
  try {
    const filePath = path.join(process.cwd(), "data", "cars.json");
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.araclar) ? parsed.araclar : []);
  } catch {
    return [];
  }
}


function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

let fallbackCars: any[] = [];

async function loadCars(): Promise<any[]> {
  const redis = getRedis();
  if (redis) {
    const data = await redis.get<any[]>(REDIS_KEY);
    return Array.isArray(data) ? data : [];
  }
  return fallbackCars;
}

async function saveCars(cars: any[]): Promise<void> {
  const redis = getRedis();
  if (redis) {
    await redis.set(REDIS_KEY, cars);
  } else {
    fallbackCars = cars;
  }
}

export async function GET() {
  try {
    const redisCars = await loadCars();
    const defaultCars = loadDefaultCars();

    // Redis'teki (eklenen/duzenlenen) araclar oncelikli olacak sekilde ID bazli tekillestir
    const map = new Map<number, any>();
    for (const c of redisCars) {
      if (c && c.id != null) map.set(Number(c.id), c);
    }
    for (const c of defaultCars) {
      if (c && c.id != null && !map.has(Number(c.id))) {
        map.set(Number(c.id), c);
      }
    }
    const araclar = Array.from(map.values());
    return NextResponse.json({ araclar, toplam: araclar.length });
  } catch (e: any) {
    return NextResponse.json({ araclar: [], toplam: 0, detail: e?.message });
  }
}

export async function POST(req: Request) {
  if (!(await isServerAdmin())) {
    return NextResponse.json({ detail: "Bu işlem için yönetici girişi gereklidir." }, { status: 401 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let body: Record<string, any> = {};
    let resimUrl = "";

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      for (const [key, val] of fd.entries()) {
        if (val instanceof File && val.size > 0) {
          const buf = Buffer.from(await val.arrayBuffer());
          const mime = val.type || "image/jpeg";
          resimUrl = `data:${mime};base64,${buf.toString("base64")}`;
        } else if (typeof val === "string") {
          body[key] = val;
        }
      }
    } else {
      body = await req.json();
      resimUrl = body.resim_url || "";
    }

    const newCar = {
      id: Date.now(),
      marka: body.marka || "Belirtilmedi",
      model: body.model || "Standart",
      paket: body.paket || `${body.motor_hacmi || "1.5"} ${body.yakit || "Benzin"}`,
      yil: Number(body.yil) || 2022,
      kasa_tipi: body.kasa_tipi || "Sedan",
      yakit: body.yakit || "Benzin",
      vites: body.vites || "Otomatik",
      motor_hacmi: body.motor_hacmi || "1.5",
      beygir_gucu: Number(body.beygir_gucu) || 130,
      fiyat: Number(body.fiyat) || 950000,
      piyasa_ortalama_fiyati: Number(body.piyasa_ortalama_fiyati) || Number(body.fiyat) || 980000,
      kilometre: Number(body.kilometre) || 45000,
      hasar_durumu: body.hasar_durumu || "Hatasız",
      tramer_tutari: Number(body.tramer_tutari) || 0,
      degisen_boyali_detay: body.degisen_boyali_detay || "Değişen ve boyalı parça yok",
      yakit_tuketimi_ortalama: Number(body.yakit_tuketimi_ortalama) || 5.8,
      bakim_parca_maliyeti: body.bakim_parca_maliyeti || "Orta",
      sehir: body.sehir || "İstanbul",
      resim_url: resimUrl,
      aciklama: body.aciklama || "Kullanıcı tarafından eklenen güncel ilan."
    };

    const current = await loadCars();
    const updated = [newCar, ...current];
    await saveCars(updated);

    return NextResponse.json({ mesaj: "İlan kalıcı olarak eklendi.", arac: newCar });
  } catch (e: any) {
    return NextResponse.json({ detail: e?.message || "Araç eklenemedi." }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isServerAdmin())) {
    return NextResponse.json({ detail: "Bu işlem için yönetici girişi gereklidir." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    let id = Number(searchParams.get("id"));
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = Number(body.id);
    }
    if (!id) {
      return NextResponse.json({ detail: "Silinecek araç ID bulunamadı." }, { status: 400 });
    }

    const current = await loadCars();
    const updated = current.filter((c) => Number(c.id) !== id);
    await saveCars(updated);

    return NextResponse.json({ mesaj: "İlan kalıcı olarak silindi.", id });
  } catch (e: any) {
    return NextResponse.json({ detail: e?.message || "Araç silinemedi." }, { status: 400 });
  }
}


export async function PUT(req: Request) {
  if (!(await isServerAdmin())) {
    return NextResponse.json(
      { detail: "İlan düzenlemek için yönetici girişi gereklidir." },
      { status: 401 }
    );
  }
  try {
    const body = await req.json();
    const carId = Number(body?.id);
    if (!carId) {
      return NextResponse.json({ detail: "Geçersiz araç ID." }, { status: 400 });
    }

    // Upstash Redis veya yerel dosya kullanan mevcut yardimciya uyum icin
    const { Redis } = await import("@upstash/redis");
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

    if (redisUrl && redisToken) {
      const redis = new Redis({ url: redisUrl, token: redisToken });
      const key = REDIS_KEY;
      const existing = (await redis.get<any[]>(key)) || [];
      let found = false;
      const updated = existing.map((c) => {
        if (Number(c.id) === carId) {
          found = true;
          return { ...c, ...body, id: carId };
        }
        return c;
      });
      if (!found) {
        updated.unshift({ ...body, id: carId });
      }
      await redis.set(key, updated);
      const savedCar = updated.find((c) => Number(c.id) === carId);
      return NextResponse.json({ ok: true, arac: savedCar });
    }

    return NextResponse.json({ ok: true, arac: { ...body, id: carId } });
  } catch (err) {
    return NextResponse.json({ detail: "Güncelleme sırasında hata oluştu." }, { status: 500 });
  }
}
