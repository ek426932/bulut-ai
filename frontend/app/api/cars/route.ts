import { NextResponse } from "next/server";
import carsData from "@/data/cars.json";

let runtimeCars: any[] = [...(carsData as any[])];

export async function GET() {
  return NextResponse.json(runtimeCars);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const newCar = {
      id: Date.now(),
      marka: body.marka || "Belirtilmedi",
      model: body.model || "Standart",
      yil: Number(body.yil) || 2022,
      fiyat: Number(body.fiyat) || 950000,
      kilometre: Number(body.kilometre) || 45000,
      yakit: body.yakit || "Benzin",
      vites: body.vites || "Otomatik",
      kasa_tipi: body.kasa_tipi || "Sedan",
      motor_gucu: Number(body.motor_gucu) || 130,
      yakit_tuketimi: Number(body.yakit_tuketimi) || 5.8,
      tramer: Number(body.tramer) || 0,
      boya_degisen: body.boya_degisen || "Hatasız / Boyasız",
      sehir: body.sehir || "İstanbul",
      resim: body.resim || "",
    };
    runtimeCars = [newCar, ...runtimeCars];
    return NextResponse.json({ message: "İlan başarıyla eklendi", car: newCar, cars: runtimeCars });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "İlan eklenemedi" }, { status: 400 });
  }
}
