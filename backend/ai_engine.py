import json
import os
import re
import time
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Yoğunluk (503) anında sırayla denenecek model zinciri
FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
]

def generate_with_fallback(prompt_content: str, system_instruction: str) -> dict:
    last_error = None
    for model_name in FALLBACK_MODELS:
        for attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt_content,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        response_mime_type="application/json",
                        temperature=0.3,
                    ),
                )
                return json.loads(response.text)
            except Exception as e:
                last_error = e
                err_str = str(e)
                if "503" in err_str or "429" in err_str or "UNAVAILABLE" in err_str:
                    time.sleep(0.8)
                    continue
                break
    raise RuntimeError(f"Tüm yapay zeka modelleri şu an meşgul: {last_error}")

def extract_budget_from_prompt(prompt: str):
    text = prompt.lower().replace(".", "").replace(",", ".")
    m_milyon = re.search(r"(\d+(?:\.\d+)?)\s*milyon", text)
    if m_milyon:
        return int(float(m_milyon.group(1)) * 1_000_000)

    m_bin = re.search(r"(\d+(?:\.\d+)?)\s*bin", text)
    if m_bin:
        return int(float(m_bin.group(1)) * 1_000)

    m_num = re.search(r"\b(\d{6,7})\b", text)
    if m_num:
        return int(m_num.group(1))

    return None

def prefilter_cars(user_prompt: str, cars_data: list, limit: int = 40) -> list:
    p = user_prompt.lower()
    candidates = cars_data

    if "suv" in p or "jeep" in p or "cip" in p:
        filtered = [c for c in candidates if c["kasa_tipi"] == "SUV"]
        if len(filtered) >= 10:
            candidates = filtered
    elif "sedan" in p:
        filtered = [c for c in candidates if c["kasa_tipi"] == "Sedan"]
        if len(filtered) >= 10:
            candidates = filtered
    elif "hatchback" in p or "hb" in p:
        filtered = [c for c in candidates if c["kasa_tipi"] == "Hatchback"]
        if len(filtered) >= 10:
            candidates = filtered

    if "elektrik" in p:
        filtered = [c for c in candidates if c["yakit"] == "Elektrik"]
        if filtered:
            candidates = filtered
    elif "hibrit" in p or "hybrid" in p:
        filtered = [c for c in candidates if c["yakit"] == "Hibrit"]
        if filtered:
            candidates = filtered
    elif "dizel" in p:
        filtered = [c for c in candidates if c["yakit"] == "Dizel"]
        if len(filtered) >= 8:
            candidates = filtered

    budget = extract_budget_from_prompt(user_prompt)
    if budget:
        min_b = int(budget * 0.72)
        max_b = int(budget * 1.12)
        in_budget = [c for c in candidates if min_b <= c["fiyat"] <= max_b]
        if len(in_budget) >= 8:
            candidates = in_budget

    hatasiz = sorted([c for c in candidates if c["hasar_durumu"] == "Hatasız"], key=lambda x: x["kilometre"])[:15]
    boyali = sorted([c for c in candidates if c["hasar_durumu"] in ("Boyalı", "Değişenli")], key=lambda x: x["kilometre"])[:15]
    agir = sorted([c for c in candidates if c["hasar_durumu"] == "Ağır Hasar Kayıtlı"], key=lambda x: x["kilometre"])[:10]

    combined = hatasiz + boyali + agir
    if len(combined) < 10:
        combined = candidates[:limit]

    compact_list = []
    for c in combined[:limit]:
        compact_list.append({
            "id": c["id"],
            "arac": f"{c['yil']} {c['marka']} {c['model']} {c['paket']}",
            "kasa": c["kasa_tipi"],
            "yakit_vites": f"{c['yakit']} / {c['vites']}",
            "fiyat": c["fiyat"],
            "piyasa_ort": c["piyasa_ortalama_fiyati"],
            "km": c["kilometre"],
            "hasar": c["hasar_durumu"],
            "tramer": c["tramer_tutari"],
            "detay": c["degisen_boyali_detay"],
            "tuketim": c["yakit_tuketimi_ortalama"],
            "kronik": c["kronik_sorunlar"],
            "ikinci_el_hizi": c["ikinci_el_hizi"],
            "bakim": c["bakim_parca_maliyeti"]
        })
    return compact_list

def build_local_analyze_fallback(filtered_cars: list) -> dict:
    scored = []
    for c in filtered_cars:
        score = 80
        if c["hasar"] == "Hatasız":
            score += 10
        elif c["hasar"] == "Ağır Hasar Kayıtlı":
            score -= 8
        if c["fiyat"] < c["piyasa_ort"]:
            score += 5
        if c["km"] < 80000:
            score += 4
        scored.append((min(98, max(60, score)), c))

    scored.sort(key=lambda x: x[0], reverse=True)
    top6 = scored[:6]

    recs = []
    for idx, (sc, c) in enumerate(top6):
        etiket = "En Mantıklı Seçenek" if idx == 0 else ("Fiyat Avantajlı" if c["fiyat"] < c["piyasa_ort"] else "Güçlü Alternatif")
        recs.append({
            "arac_id": c["id"],
            "mantik_puani": sc,
            "etiket": etiket,
            "ai_notu": f"{c['hasar']} durumu ve {c['km']:,} km değeriyle piyasa ortalamasına ({c['piyasa_ort']:,} TL) göre dengeli bir seçenektir."
        })

    best = top6[0][1] if top6 else None
    ozet = (
        f"Kriterlerinize göre öne çıkan en mantıklı seçenek {best['arac']}. "
        f"{best['fiyat']:,} TL satış fiyatı, {best['hasar'].lower()} ekspertiz durumu ve {best['ikinci_el_hizi'].lower()} ikinci el satış hızıyla bütçenizi koruyor."
        if best else "Seçilen kriterlere uygun araçlar listelendi."
    )
    return {"ozet_yorum": ozet, "onerilen_araclar": recs}

def analyze_user_query(user_prompt: str, cars_data: list) -> dict:
    filtered_cars = prefilter_cars(user_prompt, cars_data, limit=40)

    system_instruction = """
    Sen Bulut AI adlı Türkiye ikinci el otomobil karar destek sisteminin uzman yapay zeka danışmanısın.
    1.000 araçlık veritabanından ön filtrelenmiş en güçlü aday araçlar ve kullanıcının isteği sana verilecek.
    
    Görevin:
    1. Kullanıcının bütçesine, kilometre tercihine ve hasar durumu beklentisine en mantıklı 6 aracı seçmek ve en mantıklıdan başlayarak sıralamak.
    2. Kullanıcıya doğrudan sesli okunabilecek (TTS uyumlu), samimi, net ve piyasa gerçeklerine dayanan 3-4 cümlelik bir uzman özeti yazmak.
    3. Her seçilen araç için kısa, çarpıcı bir "ai_notu" ve 1-100 arası "mantik_puani" üretmek.

    Yanıtını SADECE şu JSON formatında ver:
    {
      "ozet_yorum": "Kullanıcıya sesli ve yazılı sunulacak ana uzman analizi.",
      "onerilen_araclar": [
        {
          "arac_id": 1,
          "mantik_puani": 95,
          "etiket": "En Mantıklı Seçenek",
          "ai_notu": "Aracın bu bütçedeki avantajı ve ekspertiz/kronik dikkat noktası."
        }
      ]
    }
    """

    prompt_content = f"""
    Kullanıcı İsteği: "{user_prompt}"
    
    Aday Araçlar:
    {json.dumps(filtered_cars, ensure_ascii=False)}
    """

    try:
        return generate_with_fallback(prompt_content, system_instruction)
    except Exception:
        return build_local_analyze_fallback(filtered_cars)

def build_local_compare_fallback(selected_cars: list, annual_km: int) -> dict:
    def score_car(c):
        s = (c["piyasa_ortalama_fiyati"] - c["fiyat"]) / 10000
        if c["hasar_durumu"] == "Hatasız":
            s += 15
        elif c["hasar_durumu"] == "Ağır Hasar Kayıtlı":
            s -= 12
        s -= c["kilometre"] / 25000
        return s

    winner = max(selected_cars, key=score_car)
    winner_name = f"{winner['yil']} {winner['marka']} {winner['model']}"
    ozet = (
        f"Yıllık {annual_km:,} kilometre kullanım senaryosunda karşılaştırılan araçlar arasında en dengeli seçenek {winner_name} olarak öne çıkıyor. "
        f"{winner['fiyat']:,} TL fiyatı, {winner['hasar_durumu'].lower()} kaporta durumu ve {winner['ikinci_el_hizi'].lower()} ikinci el likiditesi ile toplam sahip olma maliyetinde avantaj sağlıyor."
    )
    maddeler = [
        f"{c['marka']} {c['model']} ({c['yil']}): {c['fiyat']:,} TL • {c['hasar_durumu']} • {c['yakit']}"
        for c in selected_cars
    ]
    return {
        "kazanan_arac": winner_name,
        "karsilastirma_ozeti": ozet,
        "tavsiye_maddeleri": maddeler
    }

def compare_selected_cars(selected_cars: list, annual_km: int = 15000) -> dict:
    system_instruction = """
    Sen Bulut AI uzman otomobil danışmanısın. Kullanıcının yan yana karşılaştırma tablosuna seçtiği 2 veya 3 aracı
    fiyat, piyasa ortalaması farkı, hasar/tramer, ekspertiz durumu, yıllık kilometreye göre yakıt/bakım maliyeti ve ikinci el likiditesi açısından kıyasla.

    Yanıtını SADECE şu JSON formatında ver:
    {
      "kazanan_arac": "Marka Model Yıl",
      "karsilastirma_ozeti": "Sesli okumaya uygun, akıcı, doğrudan hangi aracın hangi profildeki alıcı için daha mantıklı olduğunu açıklayan 4-5 cümlelik uzman değerlendirmesi.",
      "tavsiye_maddeleri": [
        "Kısa karar maddesi 1",
        "Kısa karar maddesi 2",
        "Kısa karar maddesi 3"
      ]
    }
    """

    compact_selected = [
        {
            "arac": f"{c['yil']} {c['marka']} {c['model']} {c['paket']}",
            "fiyat": c["fiyat"],
            "piyasa_ort": c["piyasa_ortalama_fiyati"],
            "km": c["kilometre"],
            "yakit": c["yakit"],
            "tuketim": c["yakit_tuketimi_ortalama"],
            "hasar": c["hasar_durumu"],
            "tramer": c["tramer_tutari"],
            "ikinci_el_hizi": c["ikinci_el_hizi"],
            "bakim": c["bakim_parca_maliyeti"],
            "kronik": c["kronik_sorunlar"],
        }
        for c in selected_cars
    ]

    prompt_content = f"""
    Kullanıcının Yıllık Ortalama Kullanımı: {annual_km} km/yıl
    Karşılaştırılan Araçlar:
    {json.dumps(compact_selected, ensure_ascii=False)}
    """

    try:
        return generate_with_fallback(prompt_content, system_instruction)
    except Exception:
        return build_local_compare_fallback(selected_cars, annual_km)
