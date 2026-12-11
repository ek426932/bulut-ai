import json
import random
from pathlib import Path

random.seed(42)

IMAGES_BY_TYPE = {
    "Sedan": [
        "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1606152421802-db97b9c7a11b?auto=format&fit=crop&w=800&q=80",
    ],
    "Hatchback": [
        "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=800&q=80",
    ],
    "SUV": [
        "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1609521263047-f8f205293f24?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80",
    ],
}

TEMPLATES = [
    ("Fiat", "Egea", "1.4 Fire Urban", "Sedan", "Benzin", "Manuel", "1.4", 95, 760000, 6.4, "Çok Hızlı", "Ekonomik", "1.4 Fire motorlarda periyodik yağ seviyesi kontrolü önerilir."),
    ("Fiat", "Egea", "1.6 Multijet Lounge", "Sedan", "Dizel", "Otomatik", "1.6", 130, 960000, 4.9, "Çok Hızlı", "Ekonomik", "DCT şanzıman ve yüksek tork ile uzun yolda çok ekonomiktir."),
    ("Fiat", "Egea Cross", "1.4 Fire Street", "SUV", "Benzin", "Manuel", "1.4", 95, 830000, 6.6, "Çok Hızlı", "Ekonomik", "Yüksek yerden yapısı ve uygun parça maliyetiyle tercih edilir."),
    ("Renault", "Megane", "1.3 TCe Touch", "Sedan", "Benzin", "Otomatik", "1.3", 140, 1080000, 6.1, "Çok Hızlı", "Orta", "Termostat gövdesi 75 bin km civarında kontrol edilmelidir."),
    ("Renault", "Megane", "1.5 Blue dCi Icon", "Sedan", "Dizel", "Otomatik", "1.5", 115, 1180000, 4.6, "Çok Hızlı", "Orta", "AdBlue sistemi ve EDC kavraması ekspertizde test edilmelidir."),
    ("Renault", "Clio", "1.0 TCe Joy", "Hatchback", "Benzin", "Otomatik", "1.0", 90, 860000, 5.7, "Çok Hızlı", "Ekonomik", "Şehir içi X-Tronic şanzıman akıcıdır, bilinen büyük kroniği yoktur."),
    ("Renault", "Symbol", "1.5 dCi Joy", "Sedan", "Dizel", "Manuel", "1.5", 90, 590000, 4.2, "Çok Hızlı", "Ekonomik", "1.5 dCi motor en dayanıklı ve az yakan ünitelerden biridir."),
    ("Renault", "Austral", "1.3 TCe Mild Hybrid Techno", "SUV", "Hibrit", "Otomatik", "1.3", 160, 1780000, 6.2, "Hızlı", "Orta", "Yeni nesil kokpit ve düşük yakıt tüketimi sunar."),
    ("Toyota", "Corolla", "1.5 Dream Multidrive S", "Sedan", "Benzin", "Otomatik", "1.5", 123, 1060000, 6.0, "Çok Hızlı", "Ekonomik", "Sorunsuz atmosferik motor ve CVT şanzıman ile uzun ömürlüdür."),
    ("Toyota", "Corolla", "1.8 Hybrid Flame e-CVT", "Sedan", "Hibrit", "Otomatik", "1.8", 122, 1290000, 3.9, "Çok Hızlı", "Ekonomik", "Şehir içi yakıt tüketimi rakipsizdir, hibrit batarya kontrolü önerilir."),
    ("Toyota", "C-HR", "1.8 Hybrid Diamond", "SUV", "Hibrit", "Otomatik", "1.8", 122, 1340000, 4.1, "Çok Hızlı", "Ekonomik", "Arka görüş açısı dardır ancak mekanik sorunsuzluğu çok yüksektir."),
    ("Toyota", "Yaris", "1.5 Hybrid Dream", "Hatchback", "Hibrit", "Otomatik", "1.5", 116, 1090000, 3.8, "Hızlı", "Ekonomik", "Şehir içi kullanım için en ekonomik otomatik seçeneklerden biridir."),
    ("Volkswagen", "Passat", "1.6 TDI BlueMotion Comfortline", "Sedan", "Dizel", "Otomatik", "1.6", 120, 1120000, 4.9, "Çok Hızlı", "Yüksek", "Yüksek km'de DSG kavrama ve DPF partikül filtresi kontrol edilmelidir."),
    ("Volkswagen", "Passat", "1.5 TSI Business", "Sedan", "Benzin", "Otomatik", "1.5", 150, 1460000, 5.8, "Çok Hızlı", "Yüksek", "Sessiz kabin ve yüksek konfor sunar; DSG geçmişi sorgulanmalıdır."),
    ("Volkswagen", "Golf", "1.0 eTSI Life", "Hatchback", "Hibrit", "Otomatik", "1.0", 110, 1150000, 5.2, "Çok Hızlı", "Yüksek", "48V alternatör ve multimedya yazılım güncellemeleri kontrol edilmelidir."),
    ("Volkswagen", "Polo", "1.0 TSI Life", "Hatchback", "Benzin", "Otomatik", "1.0", 95, 970000, 5.4, "Çok Hızlı", "Orta", "İkinci eli çok hızlıdır, şehir içi performansı yeterlidir."),
    ("Volkswagen", "Tiguan", "1.5 TSI Life", "SUV", "Benzin", "Otomatik", "1.5", 150, 1740000, 6.7, "Çok Hızlı", "Yüksek", "Geniş aile kullanımı ve yüksek ikinci el değer koruması sağlar."),
    ("Honda", "Civic", "1.6 i-VTEC Eco Elegance", "Sedan", "LPG", "Otomatik", "1.6", 125, 1080000, 7.2, "Çok Hızlı", "Orta", "Fabrikasyon LPG uyumu ve motor dayanıklılığı ile bilinir."),
    ("Honda", "Civic", "1.5 VTEC Turbo Executive+", "Sedan", "Benzin", "Otomatik", "1.5", 182, 1390000, 6.5, "Çok Hızlı", "Orta", "Yüksek performans ve zengin güvenlik donanımı sunar."),
    ("Honda", "HR-V", "1.5 e:HEV Advance", "SUV", "Hibrit", "Otomatik", "1.5", 131, 1580000, 4.5, "Hızlı", "Orta", "Hibrit sistemi çok akıcıdır, iç mekan modülerliği geniştir."),
    ("Hyundai", "i20", "1.4 MPI Jump", "Hatchback", "Benzin", "Otomatik", "1.4", 100, 910000, 6.8, "Çok Hızlı", "Ekonomik", "6 ileri tork konvertörlü tam otomatik şanzımanı çok sağlamdır."),
    ("Hyundai", "i10", "1.0 MPI Jump", "Hatchback", "Benzin", "Otomatik", "1.0", 67, 710000, 5.3, "Çok Hızlı", "Ekonomik", "Park kolaylığı ve düşük bakım giderleriyle ilk araç için idealdir."),
    ("Hyundai", "Tucson", "1.6 T-GDI Comfort", "SUV", "Benzin", "Otomatik", "1.6", 180, 1540000, 7.6, "Çok Hızlı", "Orta", "Donanım ve tasarım açısından güçlüdür, şehir içi yakıtı ortalamanın biraz üzerindedir."),
    ("Hyundai", "Bayon", "1.4 MPI Style", "SUV", "Benzin", "Otomatik", "1.4", 100, 985000, 6.9, "Hızlı", "Ekonomik", "B-SUV sınıfında sorunsuz tam otomatik şanzıman avantajı sunar."),
    ("Dacia", "Duster", "1.3 TCe Prestige", "SUV", "Benzin", "Otomatik", "1.3", 150, 1010000, 6.7, "Hızlı", "Ekonomik", "Yüksek sürüş pozisyonu ve güçlü 1.3 turbo motoruyla öne çıkar."),
    ("Dacia", "Sandero Stepway", "1.0 TCe Prestige", "Hatchback", "Benzin", "Otomatik", "1.0", 90, 845000, 6.1, "Hızlı", "Ekonomik", "Yerden yüksek yapısıyla bozuk yollara dayanıklıdır."),
    ("Peugeot", "3008", "1.5 BlueHDi Active Prime", "SUV", "Dizel", "Otomatik", "1.5", 130, 1440000, 4.8, "Çok Hızlı", "Orta", "AdBlue deposu ve eksantrik zincir revizyonu kontrol edilmelidir."),
    ("Peugeot", "2008", "1.2 PureTech Allure", "SUV", "Benzin", "Otomatik", "1.2", 130, 1190000, 5.8, "Çok Hızlı", "Orta", "1.2 PureTech motorlarda triger kayışı durumu mutlaka kontrol edilmelidir."),
    ("Peugeot", "208", "1.2 PureTech Prime", "Hatchback", "Benzin", "Otomatik", "1.2", 100, 930000, 5.3, "Hızlı", "Orta", "EAT8 tam otomatik şanzıman geçişleri çok pürüzsüzdür."),
    ("Chery", "Omoda 5", "1.6 TGDI Comfort", "SUV", "Benzin", "Otomatik", "1.6", 183, 1380000, 8.1, "Hızlı", "Orta", "Zengin donanım ve güçlü motor sunar, şehir içi tüketimi biraz yüksektir."),
    ("Chery", "Tiggo 7 Pro", "1.6 TGDI Luxury", "SUV", "Benzin", "Otomatik", "1.6", 183, 1490000, 8.3, "Hızlı", "Orta", "Geniş iç hacim ve panoramik cam tavan donanımıyla dikkat çeker."),
    ("Skoda", "Octavia", "1.5 TSI e-TEC Elite", "Sedan", "Hibrit", "Otomatik", "1.5", 150, 1340000, 5.4, "Çok Hızlı", "Orta", "Devasa bagaj hacmi ve düşük tüketimiyle aileler için çok uygundur."),
    ("Skoda", "Superb", "1.5 TSI Prestige", "Sedan", "Benzin", "Otomatik", "1.5", 150, 1690000, 6.1, "Çok Hızlı", "Yüksek", "Arka diz mesafesi ve makam konforu ile sınıfının lideridir."),
    ("Skoda", "Kamiq", "1.0 TSI Elite", "SUV", "Benzin", "Otomatik", "1.0", 110, 1140000, 5.6, "Hızlı", "Orta", "Kompakt boyutlarına rağmen ferah bir kabin sunar."),
    ("Ford", "Focus", "1.5 TDCi Trend X", "Sedan", "Dizel", "Otomatik", "1.5", 120, 990000, 4.7, "Çok Hızlı", "Orta", "Yol tutuşu çok iyidir; 8 ileri otomatik şanzıman yağı kontrol edilmelidir."),
    ("Ford", "Puma", "1.0 EcoBoost Style", "SUV", "Hibrit", "Otomatik", "1.0", 125, 1130000, 5.5, "Hızlı", "Orta", "Dinamik sürüş karakteri ve MegaBox bagaj bölmesiyle pratiktir."),
    ("Togg", "T10X", "V2 RWD Uzun Menzil", "SUV", "Elektrik", "Otomatik", "Elektrik", 218, 1640000, 16.9, "Hızlı", "Ekonomik", "1.4+ yazılım sürümü ve batarya sağlık raporu kontrol edilmelidir."),
    ("Tesla", "Model Y", "Standart Menzil Arkadan İtiş", "SUV", "Elektrik", "Otomatik", "Elektrik", 299, 1920000, 15.7, "Çok Hızlı", "Ekonomik", "Periyodik bakım masrafı yok denecek kadar azdır, alt batarya koruması kontrol edilmeli."),
    ("Opel", "Astra", "1.6 CDTI Design", "Sedan", "Dizel", "Otomatik", "1.6", 136, 780000, 5.1, "Hızlı", "Orta", "Soğuk çalıştırmada triger zincir sesi dinlenmelidir."),
    ("Opel", "Corsa", "1.2 Turbo Edition", "Hatchback", "Benzin", "Otomatik", "1.2", 100, 915000, 5.4, "Çok Hızlı", "Orta", "EAT8 şanzıman uyumu ve düşük tüketimiyle şehir içinde pratiktir."),
    ("Opel", "Mokka", "1.2 Turbo Elegance", "SUV", "Benzin", "Otomatik", "1.2", 130, 1210000, 5.9, "Hızlı", "Orta", "Modern dijital kokpit ve sportif tasarıma sahiptir."),
    ("Nissan", "Qashqai", "1.3 DIG-T Skypack", "SUV", "Benzin", "Otomatik", "1.3", 158, 1320000, 6.3, "Çok Hızlı", "Orta", "Mercedes ortak üretimi 1.3 turbo motoru performanslı ve sağlamdır."),
    ("BMW", "320i ED", "Sport Line", "Sedan", "Benzin", "Otomatik", "1.6", 170, 1190000, 7.8, "Hızlı", "Yüksek", "N13 motorda soğutma hortumları, devirdaim ve yağ kaçakları mutlaka kontrol edilmeli."),
    ("BMW", "520i", "Executive M Sport", "Sedan", "Benzin", "Otomatik", "1.6", 170, 2150000, 7.9, "Hızlı", "Yüksek", "Üst düzey sürüş konforu sunar, yetkili servis bakım geçmişi önemlidir."),
    ("Mercedes-Benz", "C 200 d", "AMG", "Sedan", "Dizel", "Otomatik", "1.6", 136, 1890000, 5.3, "Hızlı", "Yüksek", "NOx sensörü ve AdBlue sistemi kontrol edilmelidir."),
    ("Mercedes-Benz", "A 180 d", "Style", "Hatchback", "Dizel", "Otomatik", "1.5", 116, 1240000, 4.5, "Hızlı", "Yüksek", "1.5 dizel motoru çok ekonomiktir, alt takım burçları kontrol edilmeli."),
    ("Audi", "A4 Sedan", "40 TDI Dynamic", "Sedan", "Dizel", "Otomatik", "2.0", 190, 2240000, 5.1, "Hızlı", "Yüksek", "2.0 TDI 190 HP motor uzun yolda çok dayanıklıdır."),
    ("Audi", "A3 Sportback", "35 TFSI Advanced", "Hatchback", "Hibrit", "Otomatik", "1.5", 150, 1590000, 5.6, "Çok Hızlı", "Yüksek", "Premium malzeme kalitesi ve yüksek ikinci el likiditesine sahiptir."),
    ("Volvo", "XC40", "T3 Inscription", "SUV", "Benzin", "Otomatik", "1.5", 163, 2020000, 7.1, "Hızlı", "Yüksek", "Güvenlik donanımları ve kasa sağlamlığı ile öne çıkar."),
    ("Seat", "Leon", "1.5 TSI FR", "Hatchback", "Benzin", "Otomatik", "1.5", 150, 1280000, 5.8, "Çok Hızlı", "Orta", "Sportif sürüş ve dinamik tasarıma sahiptir.")
]

PARTS = [
    "Motor Kaputu",
    "Tavan",
    "Bagaj Kapağı",
    "Sol Ön Çamurluk",
    "Sol Ön Kapı",
    "Sol Arka Kapı",
    "Sol Arka Çamurluk",
    "Sağ Ön Çamurluk",
    "Sağ Ön Kapı",
    "Sağ Arka Kapı",
    "Sağ Arka Çamurluk"
]

def build_expertise(damage_status: str):
    parcalar = {p: "Orijinal" for p in PARTS}
    sase_podye = "Orijinal / İşlemsiz"
    airbag = "Orijinal"

    if damage_status == "Hatasız":
        tramer = 0
        detay = "Tüm kaporta aksamı orijinaldir. Boya, değişen ve tramer kaydı yoktur."
        rapor_ozeti = "Ekspertiz Puanı: 100/100 - Fabrikasyon kondisyonunda, mekanik ve kaporta kusursuz."
    elif damage_status == "Boyalı":
        painted = random.sample(["Sol Ön Kapı", "Sol Arka Kapı", "Sağ Ön Kapı", "Sağ Arka Kapı", "Sol Arka Çamurluk", "Sağ Ön Çamurluk", "Bagaj Kapağı"], k=random.choice([1, 2, 3]))
        for p in painted:
            parcalar[p] = random.choice(["Boyalı", "Lokal Boyalı"])
        tramer = random.randint(4500, 22000)
        detay = f"{', '.join(painted)} yüzeysel/lokal boyalı. Tavan, kaput, şaseler ve airbagler orijinal."
        rapor_ozeti = "Ekspertiz Puanı: 86/100 - Sürtme kaynaklı kozmetik boya mevcut, ana iskelet tamamen sağlam."
    elif damage_status == "Değişenli":
        changed = random.sample(["Sol Ön Çamurluk", "Sağ Ön Çamurluk", "Sol Ön Kapı", "Sağ Ön Kapı", "Bagaj Kapağı"], k=random.choice([1, 2]))
        painted = random.sample([p for p in PARTS if p not in changed and p != "Tavan"], k=random.choice([0, 1]))
        for p in changed:
            parcalar[p] = "Değişen"
        for p in painted:
            parcalar[p] = "Boyalı"
        tramer = random.randint(18000, 58000)
        detay = f"{', '.join(changed)} değişen" + (f", {', '.join(painted)} boyalı." if painted else ".") + " Şase, podye ve airbagler orijinal."
        rapor_ozeti = "Ekspertiz Puanı: 76/100 - Cıvatalı dış parça değişimi mevcut, yürüyen aksam ve şasi hatasız."
    else:  # Ağır Hasar Kayıtlı
        changed = random.sample(["Motor Kaputu", "Sol Ön Çamurluk", "Sağ Ön Çamurluk", "Sol Ön Kapı"], k=random.choice([2, 3]))
        painted = random.sample([p for p in PARTS if p not in changed and p != "Tavan"], k=2)
        for p in changed:
            parcalar[p] = "Değişen"
        for p in painted:
            parcalar[p] = "Boyalı"
        sase_podye = random.choice(["Sol Ön Şase Ucunda Düzeltme Mevcut", "Podye Ucunda Lokal İşlem Mevcut"])
        airbag = random.choice(["Sürücü Airbag Onarımlı", "Orijinal (Tampon/Far Hasarından Ağır Kayıt)"])
        tramer = random.randint(125000, 340000)
        detay = f"Ağır hasar kayıtlı. {', '.join(changed)} değişen, {', '.join(painted)} boyalı. {sase_podye}."
        rapor_ozeti = "Ekspertiz Puanı: 54/100 - Ağır hasar kaydı nedeniyle piyasa ortalamasının oldukça altında fiyatlanmıştır."

    return tramer, detay, {
        "rapor_ozeti": rapor_ozeti,
        "sase_podye": sase_podye,
        "airbag": airbag,
        "parcalar": parcalar
    }

cars = []
for i in range(1, 1001):
    tpl = random.choice(TEMPLATES)
    marka, model, paket, kasa, yakit, vites, hacim, hp, base_price, tuketim, hiz, bakim, kronik = tpl

    if yakit == "Elektrik":
        yil = random.randint(2023, 2025)
    else:
        yil = random.randint(2014, 2024)

    age = 2026 - yil
    km = max(6000, int(age * random.randint(12000, 23000) + random.randint(-4000, 8000)))

    damage_status = random.choices(
        ["Hatasız", "Boyalı", "Değişenli", "Ağır Hasar Kayıtlı"],
        weights=[42, 32, 18, 8],
        k=1
    )[0]

    # Yıl, KM ve Hasar durumuna göre gerçekçi piyasa fiyatlandırması
    year_factor = 1 + (yil - 2021) * 0.055
    km_factor = 1 - (km - 70000) * 0.0000011
    piyasa_ort = int(round((base_price * year_factor * km_factor) / 5000) * 5000)
    piyasa_ort = max(420000, piyasa_ort)

    damage_discount = {
        "Hatasız": random.uniform(0.97, 1.02),
        "Boyalı": random.uniform(0.93, 0.98),
        "Değişenli": random.uniform(0.88, 0.94),
        "Ağır Hasar Kayıtlı": random.uniform(0.74, 0.84),
    }[damage_status]

    fiyat = int(round((piyasa_ort * damage_discount) / 5000) * 5000)
    tramer, detay, ekspertiz = build_expertise(damage_status)
    resim_url = random.choice(IMAGES_BY_TYPE[kasa])

    cars.append({
        "id": i,
        "marka": marka,
        "model": model,
        "paket": paket,
        "yil": yil,
        "kasa_tipi": kasa,
        "yakit": yakit,
        "vites": vites,
        "motor_hacmi": hacim,
        "beygir_gucu": hp,
        "fiyat": fiyat,
        "piyasa_ortalama_fiyati": piyasa_ort,
        "kilometre": km,
        "hasar_durumu": damage_status,
        "tramer_tutari": tramer,
        "degisen_boyali_detay": detay,
        "yakit_tuketimi_ortalama": tuketim,
        "kronik_sorunlar": kronik,
        "ikinci_el_hizi": hiz,
        "bakim_parca_maliyeti": bakim,
        "resim_url": resim_url,
        "ekspertiz": ekspertiz
    })

out_path = Path(__file__).parent / "cars.json"
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(cars, f, ensure_ascii=False, indent=2)

print(f"Başarıyla {len(cars)} adet fotoğraflı ve ekspertizli araç oluşturuldu!")
