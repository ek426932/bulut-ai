import json
import time
from pathlib import Path
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from ai_engine import analyze_user_query, compare_selected_cars

app = FastAPI(title="Sesli & AI Destekli Araç Karşılaştırma API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CARS_FILE = Path(__file__).parent / "cars.json"
PUBLIC_CARS_DIR = Path(__file__).parent.parent / "frontend" / "public" / "cars"
PUBLIC_CARS_DIR.mkdir(parents=True, exist_ok=True)

def load_cars():
    with open(CARS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)

def save_cars(cars):
    with open(CARS_FILE, "w", encoding="utf-8") as f:
        json.dump(cars, f, ensure_ascii=False, indent=2)

class AnalyzeRequest(BaseModel):
    prompt: str

@app.get("/")
def root():
    return {"durum": "Aktif", "mesaj": "Sesli Araç Karşılaştırma AI Backend çalışıyor."}

@app.get("/api/cars")
def get_all_cars():
    cars = load_cars()
    return {"toplam": len(cars), "araclar": cars}

@app.post("/api/upload-photo")
async def upload_car_photo(
    marka: str = Form(...),
    model: str = Form(...),
    file: UploadFile = File(...)
):
    ext = Path(file.filename).suffix.lower() or ".jpg"
    if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
        raise HTTPException(status_code=400, detail="Sadece JPG, PNG veya WEBP yükleyebilirsiniz.")

    safe_name = f"custom_{marka}_{model}_{int(time.time())}{ext}".lower().replace(" ", "_").replace("-", "_")
    target_path = PUBLIC_CARS_DIR / safe_name

    content = await file.read()
    target_path.write_bytes(content)

    new_url = f"/cars/{safe_name}"
    cars = load_cars()
    updated_count = 0
    for c in cars:
        if c["marka"].lower() == marka.lower() and c["model"].lower() == model.lower():
            c["resim_url"] = new_url
            updated_count += 1

    save_cars(cars)
    return {
        "mesaj": f"{marka} {model} modeline ait {updated_count} aracın fotoğrafı güncellendi.",
        "resim_url": new_url,
        "guncellenen_sayisi": updated_count
    }

@app.post("/api/cars")
async def add_new_car(
    marka: str = Form(...),
    model: str = Form(...),
    paket: str = Form(...),
    yil: int = Form(...),
    kasa_tipi: str = Form("Sedan"),
    yakit: str = Form("Benzin"),
    vites: str = Form("Otomatik"),
    motor_hacmi: str = Form("1.5"),
    beygir_gucu: int = Form(120),
    fiyat: int = Form(...),
    piyasa_ortalama_fiyati: int = Form(...),
    kilometre: int = Form(...),
    hasar_durumu: str = Form("Hatasız"),
    tramer_tutari: int = Form(0),
    degisen_boyali_detay: str = Form("Boya ve değişen yok."),
    yakit_tuketimi_ortalama: float = Form(6.0),
    kronik_sorunlar: str = Form("Bilinen kronik sorunu yoktur."),
    ikinci_el_hizi: str = Form("Hızlı"),
    bakim_parca_maliyeti: str = Form("Orta"),
    file: UploadFile = File(None)
):
    cars = load_cars()
    new_id = max([c["id"] for c in cars], default=0) + 1

    resim_url = ""
    if file and file.filename:
        ext = Path(file.filename).suffix.lower() or ".jpg"
        safe_name = f"car_{new_id}_{int(time.time())}{ext}"
        (PUBLIC_CARS_DIR / safe_name).write_bytes(await file.read())
        resim_url = f"/cars/{safe_name}"

    parts = [
        "Motor Kaputu", "Tavan", "Bagaj Kapağı",
        "Sol Ön Çamurluk", "Sol Ön Kapı", "Sol Arka Kapı", "Sol Arka Çamurluk",
        "Sağ Ön Çamurluk", "Sağ Ön Kapı", "Sağ Arka Kapı", "Sağ Arka Çamurluk"
    ]
    parcalar = {p: "Orijinal" for p in parts}

    new_car = {
        "id": new_id,
        "marka": marka,
        "model": model,
        "paket": paket,
        "yil": yil,
        "kasa_tipi": kasa_tipi,
        "yakit": yakit,
        "vites": vites,
        "motor_hacmi": motor_hacmi,
        "beygir_gucu": beygir_gucu,
        "fiyat": fiyat,
        "piyasa_ortalama_fiyati": piyasa_ortalama_fiyati,
        "kilometre": kilometre,
        "hasar_durumu": hasar_durumu,
        "tramer_tutari": tramer_tutari,
        "degisen_boyali_detay": degisen_boyali_detay,
        "yakit_tuketimi_ortalama": yakit_tuketimi_ortalama,
        "kronik_sorunlar": kronik_sorunlar,
        "ikinci_el_hizi": ikinci_el_hizi,
        "bakim_parca_maliyeti": bakim_parca_maliyeti,
        "resim_url": resim_url,
        "ekspertiz": {
            "rapor_ozeti": f"Kullanıcı tarafından eklenen güncel ekspertiz kaydı ({hasar_durumu}).",
            "sase_podye": "Orijinal / İşlemsiz" if hasar_durumu != "Ağır Hasar Kayıtlı" else "Kontrol Edildi",
            "airbag": "Orijinal",
            "parcalar": parcalar
        }
    }

    cars.insert(0, new_car)
    save_cars(cars)
    return {"mesaj": "Yeni araç başarıyla eklendi.", "arac": new_car}

@app.post("/api/analyze")
def analyze_cars(request: AnalyzeRequest):
    if not request.prompt or not request.prompt.strip():
        raise HTTPException(status_code=400, detail="Lütfen bir soru veya kriter belirtin.")

    cars = load_cars()
    try:
        ai_result = analyze_user_query(request.prompt, cars)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Yapay zeka analizi sırasında hata oluştu: {str(e)}")

    cars_by_id = {car["id"]: car for car in cars}
    enriched_recommendations = []

    for item in ai_result.get("onerilen_araclar", []):
        car_id = item.get("arac_id")
        if car_id in cars_by_id:
            car_detail = cars_by_id[car_id].copy()
            car_detail["mantik_puani"] = item.get("mantik_puani", 80)
            car_detail["etiket"] = item.get("etiket", "Önerilen")
            car_detail["ai_notu"] = item.get("ai_notu", "")
            enriched_recommendations.append(car_detail)

    return {
        "ozet_yorum": ai_result.get("ozet_yorum", ""),
        "onerilen_araclar": enriched_recommendations
    }


class CompareRequest(BaseModel):
    car_ids: list[int]
    annual_km: int = 15000

@app.post("/api/compare-ai")
def compare_cars_endpoint(request: CompareRequest):
    if len(request.car_ids) < 2:
        raise HTTPException(status_code=400, detail="Karşılaştırma için en az 2 araç seçmelisiniz.")
    cars = load_cars()
    selected = [c for c in cars if c["id"] in request.car_ids]
    if len(selected) < 2:
        raise HTTPException(status_code=404, detail="Seçilen araçlar bulunamadı.")
    try:
        return compare_selected_cars(selected, request.annual_km)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Karşılaştırma analizi hatası: {str(e)}")
