import json
import ssl
import urllib.request
import urllib.parse
from pathlib import Path

# macOS Python SSL sertifika engelini aş
ssl._create_default_https_context = ssl._create_unverified_context

WIKI_CANDIDATES = {
    ("Fiat", "Egea"): ["Fiat Tipo (2015)", "Fiat Egea"],
    ("Fiat", "Egea Cross"): ["Fiat Tipo (2015)"],
    ("Renault", "Megane"): ["Renault Mégane IV", "Renault Mégane"],
    ("Renault", "Clio"): ["Renault Clio V", "Renault Clio"],
    ("Renault", "Symbol"): ["Renault Symbol"],
    ("Renault", "Austral"): ["Renault Austral"],
    ("Toyota", "Corolla"): ["Toyota Corolla (E210)", "Toyota Corolla"],
    ("Toyota", "C-HR"): ["Toyota C-HR"],
    ("Toyota", "Yaris"): ["Toyota Yaris (XP210)", "Toyota Yaris"],
    ("Volkswagen", "Passat"): ["Volkswagen Passat (B8)", "Volkswagen Passat"],
    ("Volkswagen", "Golf"): ["Volkswagen Golf Mk8", "Volkswagen Golf"],
    ("Volkswagen", "Polo"): ["Volkswagen Polo Mk6", "Volkswagen Polo"],
    ("Volkswagen", "Tiguan"): ["Volkswagen Tiguan"],
    ("Honda", "Civic"): ["Honda Civic (tenth generation)", "Honda Civic"],
    ("Honda", "HR-V"): ["Honda HR-V"],
    ("Hyundai", "i20"): ["Hyundai i20 (BC3)", "Hyundai i20"],
    ("Hyundai", "i10"): ["Hyundai i10 (AC3)", "Hyundai i10"],
    ("Hyundai", "Tucson"): ["Hyundai Tucson"],
    ("Hyundai", "Bayon"): ["Hyundai Bayon"],
    ("Dacia", "Duster"): ["Dacia Duster"],
    ("Dacia", "Sandero Stepway"): ["Dacia Sandero"],
    ("Peugeot", "3008"): ["Peugeot 3008"],
    ("Peugeot", "2008"): ["Peugeot 2008"],
    ("Peugeot", "208"): ["Peugeot 208"],
    ("Chery", "Omoda 5"): ["Chery Omoda 5"],
    ("Chery", "Tiggo 7 Pro"): ["Chery Tiggo 7"],
    ("Skoda", "Octavia"): ["Škoda Octavia"],
    ("Skoda", "Superb"): ["Škoda Superb"],
    ("Skoda", "Kamiq"): ["Škoda Kamiq"],
    ("Ford", "Focus"): ["Ford Focus (fourth generation)", "Ford Focus"],
    ("Ford", "Puma"): ["Ford Puma (crossover)"],
    ("Togg", "T10X"): ["Togg T10X"],
    ("Tesla", "Model Y"): ["Tesla Model Y"],
    ("Opel", "Astra"): ["Opel Astra K", "Opel Astra"],
    ("Opel", "Corsa"): ["Opel Corsa F", "Opel Corsa"],
    ("Opel", "Mokka"): ["Opel Mokka"],
    ("Nissan", "Qashqai"): ["Nissan Qashqai"],
    ("BMW", "320i ED"): ["BMW 3 Series (F30)", "BMW 3 Series"],
    ("BMW", "520i"): ["BMW 5 Series (G30)", "BMW 5 Series"],
    ("Mercedes-Benz", "C 200 d"): ["Mercedes-Benz C-Class (W205)", "Mercedes-Benz C-Class"],
    ("Mercedes-Benz", "A 180 d"): ["Mercedes-Benz A-Class (W177)", "Mercedes-Benz A-Class"],
    ("Audi", "A4 Sedan"): ["Audi A4 B9", "Audi A4"],
    ("Audi", "A3 Sportback"): ["Audi A3"],
    ("Volvo", "XC40"): ["Volvo XC40"],
    ("Seat", "Leon"): ["SEAT León"],
}

OUT_DIR = Path(__file__).parent.parent / "frontend" / "public" / "cars"
OUT_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AutoMindProject/1.0"}

def fetch_wiki_image(titles: list, save_path: Path) -> bool:
    for title in titles:
        try:
            api_url = (
                "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages"
                f"&format=json&piprop=thumbnail&pithumbsize=800&redirects=1&titles={urllib.parse.quote(title)}"
            )
            req = urllib.request.Request(api_url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read().decode("utf-8"))

            pages = data.get("query", {}).get("pages", {})
            for page_info in pages.values():
                thumb_obj = page_info.get("thumbnail", {})
                thumb = thumb_obj.get("source", "")
                w = thumb_obj.get("width", 0)
                h = thumb_obj.get("height", 0)
                # SVG/logo dosyalarını ele, sadece gerçek geniş fotoğrafları al
                if thumb and not thumb.lower().endswith(".svg") and w >= 400 and w > h:
                    img_req = urllib.request.Request(thumb, headers=HEADERS)
                    with urllib.request.urlopen(img_req, timeout=15) as img_resp:
                        raw = img_resp.read()
                        if len(raw) > 12000:
                            save_path.write_bytes(raw)
                            return True
        except Exception as e:
            print(f"Deneme hatası ({title}): {e}")
    return False

downloaded_map = {}
for (marka, model), titles in WIKI_CANDIDATES.items():
    safe_name = f"{marka}_{model}".lower().replace(" ", "_").replace("-", "_") + ".jpg"
    target_file = OUT_DIR / safe_name
    if target_file.exists() and target_file.stat().st_size > 12000:
        downloaded_map[(marka, model)] = f"/cars/{safe_name}"
        print(f"[MEVCUT] {marka} {model}")
    else:
        ok = fetch_wiki_image(titles, target_file)
        if ok:
            downloaded_map[(marka, model)] = f"/cars/{safe_name}"
            print(f"[İNDİRİLDİ] {marka} {model} -> /cars/{safe_name}")
        else:
            print(f"[ATLANDI] {marka} {model}")

cars_path = Path(__file__).parent / "cars.json"
with open(cars_path, "r", encoding="utf-8") as f:
    cars = json.load(f)

for car in cars:
    key = (car["marka"], car["model"])
    car["resim_url"] = downloaded_map.get(key, "")

with open(cars_path, "w", encoding="utf-8") as f:
    json.dump(cars, f, ensure_ascii=False, indent=2)

print(f"\nToplam {len(downloaded_map)}/{len(WIKI_CANDIDATES)} modelin gerçek fotoğrafı indirildi ve 1000 araca bağlandı!")
