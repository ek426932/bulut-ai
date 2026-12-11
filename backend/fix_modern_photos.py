import json
import ssl
import urllib.request
import urllib.parse
from pathlib import Path

ssl._create_default_https_context = ssl._create_unverified_context

# Her marka/model için modern (2015-2025) dış görünüm arama sorguları
MODERN_QUERIES = {
    ("Fiat", "Egea"): "Fiat Tipo sedan 2016 front",
    ("Fiat", "Egea Cross"): "Fiat Tipo Cross front",
    ("Renault", "Megane"): "Renault Megane IV sedan front",
    ("Renault", "Clio"): "Renault Clio V front",
    ("Renault", "Symbol"): "Renault Symbol III front",
    ("Renault", "Austral"): "Renault Austral front",
    ("Toyota", "Corolla"): "2019 Toyota Corolla sedan front",
    ("Toyota", "C-HR"): "Toyota C-HR front",
    ("Toyota", "Yaris"): "2020 Toyota Yaris front",
    ("Volkswagen", "Passat"): "VW Passat B8 front",
    ("Volkswagen", "Golf"): "2020 Volkswagen Golf front",
    ("Volkswagen", "Polo"): "VW Polo VI front",
    ("Volkswagen", "Tiguan"): "VW Tiguan II front",
    ("Honda", "Civic"): "2018 Honda Civic sedan front",
    ("Honda", "HR-V"): "2022 Honda HR-V front",
    ("Hyundai", "i20"): "2021 Hyundai i20 front",
    ("Hyundai", "i10"): "2020 Hyundai i10 front",
    ("Hyundai", "Tucson"): "2021 Hyundai Tucson front",
    ("Hyundai", "Bayon"): "Hyundai Bayon front",
    ("Dacia", "Duster"): "Dacia Duster II front",
    ("Dacia", "Sandero Stepway"): "Dacia Sandero Stepway III front",
    ("Peugeot", "3008"): "Peugeot 3008 II front",
    ("Peugeot", "2008"): "2020 Peugeot 2008 front",
    ("Peugeot", "208"): "2020 Peugeot 208 front",
    ("Chery", "Omoda 5"): "Chery Omoda 5",
    ("Chery", "Tiggo 7 Pro"): "Chery Tiggo 7 Pro",
    ("Skoda", "Octavia"): "2020 Skoda Octavia front",
    ("Skoda", "Superb"): "Skoda Superb III front",
    ("Skoda", "Kamiq"): "2020 Skoda Kamiq front",
    ("Ford", "Focus"): "2019 Ford Focus sedan front",
    ("Ford", "Puma"): "2020 Ford Puma front",
    ("Togg", "T10X"): "Togg T10X",
    ("Tesla", "Model Y"): "Tesla Model Y front",
    ("Opel", "Astra"): "Opel Astra K front",
    ("Opel", "Corsa"): "Opel Corsa F front",
    ("Opel", "Mokka"): "Opel Mokka B front",
    ("Nissan", "Qashqai"): "2021 Nissan Qashqai front",
    ("BMW", "320i ED"): "BMW F30 320d front",
    ("BMW", "520i"): "BMW G30 front",
    ("Mercedes-Benz", "C 200 d"): "Mercedes-Benz W205 front",
    ("Mercedes-Benz", "A 180 d"): "Mercedes-Benz W177 front",
    ("Audi", "A4 Sedan"): "Audi A4 B9 front",
    ("Audi", "A3 Sportback"): "2020 Audi A3 Sportback front",
    ("Volvo", "XC40"): "2018 Volvo XC40 front",
    ("Seat", "Leon"): "2020 SEAT Leon front",
}

BAD_KEYWORDS = ["interior", "cockpit", "dashboard", "engine", "rear", "back", "logo", "emblem", "badge", "wheel", "seat", "197", "198", "199", "2001", "2002", "2003", "2004", "2005", "2006", "2007", "2008", "2009"]

OUT_DIR = Path(__file__).parent.parent / "frontend" / "public" / "cars"
OUT_DIR.mkdir(parents=True, exist_ok=True)
HEADERS = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AutoMindStudentApp/2.0"}

def search_and_download_modern(query: str, save_path: Path) -> bool:
    try:
        api_url = (
            "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
            f"&gsrsearch=filetype:bitmap+{urllib.parse.quote(query)}"
            "&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size&iiurlwidth=800&format=json"
        )
        req = urllib.request.Request(api_url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        pages = data.get("query", {}).get("pages", {})
        # En alakalı sıraya göre tara (index değerine göre)
        sorted_pages = sorted(pages.values(), key=lambda x: x.get("index", 999))

        for page in sorted_pages:
            title = page.get("title", "").lower()
            if any(bad in title for bad in BAD_KEYWORDS):
                continue
            ii_list = page.get("imageinfo", [])
            if not ii_list:
                continue
            ii = ii_list[0]
            w = ii.get("width", 0)
            h = ii.get("height", 0)
            thumb_url = ii.get("thumburl") or ii.get("url")
            if thumb_url and w >= 600 and w > h:
                img_req = urllib.request.Request(thumb_url, headers=HEADERS)
                with urllib.request.urlopen(img_req, timeout=15) as img_resp:
                    raw = img_resp.read()
                    if len(raw) > 15000:
                        save_path.write_bytes(raw)
                        return True
    except Exception as e:
        print(f"Hata ({query}): {e}")
    return False

downloaded_map = {}
for (marka, model), query in MODERN_QUERIES.items():
    safe_name = f"{marka}_{model}".lower().replace(" ", "_").replace("-", "_") + ".jpg"
    target_file = OUT_DIR / safe_name
    ok = search_and_download_modern(query, target_file)
    if ok:
        downloaded_map[(marka, model)] = f"/cars/{safe_name}"
        print(f"[GÜNCELLENDİ] {marka} {model} -> /cars/{safe_name}")
    elif target_file.exists() and target_file.stat().st_size > 15000:
        downloaded_map[(marka, model)] = f"/cars/{safe_name}"
        print(f"[KORUNDU] {marka} {model}")
    else:
        print(f"[BULUNAMADI] {marka} {model}")

cars_path = Path(__file__).parent / "cars.json"
with open(cars_path, "r", encoding="utf-8") as f:
    cars = json.load(f)

for car in cars:
    key = (car["marka"], car["model"])
    car["resim_url"] = downloaded_map.get(key, "")

with open(cars_path, "w", encoding="utf-8") as f:
    json.dump(cars, f, ensure_ascii=False, indent=2)

print(f"\nToplam {len(downloaded_map)}/{len(MODERN_QUERIES)} model modern dış çekim fotoğraflarıyla güncellendi!")
