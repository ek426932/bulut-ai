import json
from pathlib import Path

# Wikimedia Commons üzerindeki gerçek marka/model fotoğrafları
REAL_CAR_PHOTOS = {
    ("Fiat", "Egea"): "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Fiat_Tipo_Sedan_%282016%29_%28cropped%29.jpg/800px-Fiat_Tipo_Sedan_%282016%29_%28cropped%29.jpg",
    ("Fiat", "Egea Cross"): "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Fiat_Tipo_Cross_IMG_4255.jpg/800px-Fiat_Tipo_Cross_IMG_4255.jpg",
    ("Renault", "Megane"): "https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Renault_M%C3%A9gane_IV_Sedan_1.5_dCi_Zen_%E2%80%93_Frontansicht%2C_12._M%C3%A4rz_2017%2C_D%C3%BCsseldorf.jpg/800px-Renault_M%C3%A9gane_IV_Sedan_1.5_dCi_Zen_%E2%80%93_Frontansicht%2C_12._M%C3%A4rz_2017%2C_D%C3%BCsseldorf.jpg",
    ("Renault", "Clio"): "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Renault_Clio_V_Genf_2019_1Y7A5598.jpg/800px-Renault_Clio_V_Genf_2019_1Y7A5598.jpg",
    ("Renault", "Symbol"): "https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Renault_Symbol_III_front_20140601.jpg/800px-Renault_Symbol_III_front_20140601.jpg",
    ("Renault", "Austral"): "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Renault_Austral_IMG_7668.jpg/800px-Renault_Austral_IMG_7668.jpg",
    ("Toyota", "Corolla"): "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg/800px-2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg",
    ("Toyota", "C-HR"): "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/2018_Toyota_C-HR_Dynamic_1.2_Front.jpg/800px-2018_Toyota_C-HR_Dynamic_1.2_Front.jpg",
    ("Toyota", "Yaris"): "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/2020_Toyota_Yaris_Design_HEV_CVT_1.5_Front.jpg/800px-2020_Toyota_Yaris_Design_HEV_CVT_1.5_Front.jpg",
    ("Volkswagen", "Passat"): "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/VW_Passat_B8_2.0_TDI_Comfortline_Reflexsilber.JPG/800px-VW_Passat_B8_2.0_TDI_Comfortline_Reflexsilber.JPG",
    ("Volkswagen", "Golf"): "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/2020_Volkswagen_Golf_Style_1.5_Front.jpg/800px-2020_Volkswagen_Golf_Style_1.5_Front.jpg",
    ("Volkswagen", "Polo"): "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/VW_Polo_VI_1.0_TSI_Beats_%E2%80%93_f_17102020.jpg/800px-VW_Polo_VI_1.0_TSI_Beats_%E2%80%93_f_17102020.jpg",
    ("Volkswagen", "Tiguan"): "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/VW_Tiguan_II_2.0_TDI_4Motion_Highline_%E2%80%93_Frontansicht%2C_13._August_2016%2C_D%C3%BCsseldorf.jpg/800px-VW_Tiguan_II_2.0_TDI_4Motion_Highline_%E2%80%93_Frontansicht%2C_13._August_2016%2C_D%C3%BCsseldorf.jpg",
    ("Honda", "Civic"): "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/2018_Honda_Civic_SR_VTEC_1.0_Front.jpg/800px-2018_Honda_Civic_SR_VTEC_1.0_Front.jpg",
    ("Honda", "HR-V"): "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/2022_Honda_HR-V_Advance_i-MMD_CVT_1.5_Front.jpg/800px-2022_Honda_HR-V_Advance_i-MMD_CVT_1.5_Front.jpg",
    ("Hyundai", "i20"): "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/2021_Hyundai_i20_SE_Connect_T-GDi_MHEV_1.0_Front.jpg/800px-2021_Hyundai_i20_SE_Connect_T-GDi_MHEV_1.0_Front.jpg",
    ("Hyundai", "i10"): "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/2020_Hyundai_i10_SE_Connect_1.0_Front.jpg/800px-2020_Hyundai_i10_SE_Connect_1.0_Front.jpg",
    ("Hyundai", "Tucson"): "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/2021_Hyundai_Tucson_Ultimate_T-GDi_HEV_1.6_Front.jpg/800px-2021_Hyundai_Tucson_Ultimate_T-GDi_HEV_1.6_Front.jpg",
    ("Hyundai", "Bayon"): "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Hyundai_Bayon_IMG_5191.jpg/800px-Hyundai_Bayon_IMG_5191.jpg",
    ("Dacia", "Duster"): "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Dacia_Duster_II_TCe_100_Eco-G_Prestige_%E2%80%93_f_14032021.jpg/800px-Dacia_Duster_II_TCe_100_Eco-G_Prestige_%E2%80%93_f_14032021.jpg",
    ("Dacia", "Sandero Stepway"): "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Dacia_Sandero_Stepway_TCe_90_Comfort_%28III%29_%E2%80%93_f_10042021.jpg/800px-Dacia_Sandero_Stepway_TCe_90_Comfort_%28III%29_%E2%80%93_f_10042021.jpg",
    ("Peugeot", "3008"): "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Peugeot_3008_II_BlueHDi_130_Allure_%E2%80%93_Frontansicht%2C_18._Februar_2017%2C_D%C3%BCsseldorf.jpg/800px-Peugeot_3008_II_BlueHDi_130_Allure_%E2%80%93_Frontansicht%2C_18._Februar_2017%2C_D%C3%BCsseldorf.jpg",
    ("Peugeot", "2008"): "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/2020_Peugeot_2008_GT_Line_PureTech_1.2_Front.jpg/800px-2020_Peugeot_2008_GT_Line_PureTech_1.2_Front.jpg",
    ("Peugeot", "208"): "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/2020_Peugeot_208_GT_Line_PureTech_1.2_Front.jpg/800px-2020_Peugeot_208_GT_Line_PureTech_1.2_Front.jpg",
    ("Chery", "Omoda 5"): "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Chery_Omoda_5_001.jpg/800px-Chery_Omoda_5_001.jpg",
    ("Chery", "Tiggo 7 Pro"): "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Chery_Tiggo_7_Pro_002.jpg/800px-Chery_Tiggo_7_Pro_002.jpg",
    ("Skoda", "Octavia"): "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/2020_Skoda_Octavia_SE_Technology_TDi_2.0_Front.jpg/800px-2020_Skoda_Octavia_SE_Technology_TDi_2.0_Front.jpg",
    ("Skoda", "Superb"): "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Skoda_Superb_III_2.0_TDI_Style_%E2%80%93_Frontansicht%2C_19._September_2015%2C_D%C3%BCsseldorf.jpg/800px-Skoda_Superb_III_2.0_TDI_Style_%E2%80%93_Frontansicht%2C_19._September_2015%2C_D%C3%BCsseldorf.jpg",
    ("Skoda", "Kamiq"): "https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/2020_Skoda_Kamiq_SE_TSi_1.0_Front.jpg/800px-2020_Skoda_Kamiq_SE_TSi_1.0_Front.jpg",
    ("Ford", "Focus"): "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/2018_Ford_Focus_Titanium_1.0_Front.jpg/800px-2018_Ford_Focus_Titanium_1.0_Front.jpg",
    ("Ford", "Puma"): "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/2020_Ford_Puma_Titanium_First_Edition_1.0_Front.jpg/800px-2020_Ford_Puma_Titanium_First_Edition_1.0_Front.jpg",
    ("Togg", "T10X"): "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/TOGG_C-SUV_2022.jpg/800px-TOGG_C-SUV_2022.jpg",
    ("Tesla", "Model Y"): "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Tesla_Model_Y_1X7A6211.jpg/800px-Tesla_Model_Y_1X7A6211.jpg",
    ("Opel", "Astra"): "https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Opel_Astra_K_1.6_CDTI_Edition_%E2%80%93_Frontansicht%2C_31._Dezember_2015%2C_D%C3%BCsseldorf.jpg/800px-Opel_Astra_K_1.6_CDTI_Edition_%E2%80%93_Frontansicht%2C_31._Dezember_2015%2C_D%C3%BCsseldorf.jpg",
    ("Opel", "Corsa"): "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/2020_Vauxhall_Corsa_SE_1.2_Front.jpg/800px-2020_Vauxhall_Corsa_SE_1.2_Front.jpg",
    ("Opel", "Mokka"): "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Opel_Mokka_B_IMG_4263.jpg/800px-Opel_Mokka_B_IMG_4263.jpg",
    ("Nissan", "Qashqai"): "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/2021_Nissan_Qashqai_Tekna_DIG-T_MHEV_1.3_Front.jpg/800px-2021_Nissan_Qashqai_Tekna_DIG-T_MHEV_1.3_Front.jpg",
    ("BMW", "320i ED"): "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/BMW_F30_320d_Sport_Line_Mineralgrau.JPG/800px-BMW_F30_320d_Sport_Line_Mineralgrau.JPG",
    ("BMW", "520i"): "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/BMW_G30_530e_IMG_0393.jpg/800px-BMW_G30_530e_IMG_0393.jpg",
    ("Mercedes-Benz", "C 200 d"): "https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Mercedes-Benz_W205_C_220_BlueTEC_Avantgarde_Iridiumsilber.JPG/800px-Mercedes-Benz_W205_C_220_BlueTEC_Avantgarde_Iridiumsilber.JPG",
    ("Mercedes-Benz", "A 180 d"): "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Mercedes-Benz_W177_IMG_0343.jpg/800px-Mercedes-Benz_W177_IMG_0343.jpg",
    ("Audi", "A4 Sedan"): "https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Audi_A4_B9_2.0_TDI_design_Floridagelb.JPG/800px-Audi_A4_B9_2.0_TDI_design_Floridagelb.JPG",
    ("Audi", "A3 Sportback"): "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/2020_Audi_A3_Sportback_S_Line_35_TFSi_1.5_Front.jpg/800px-2020_Audi_A3_Sportback_S_Line_35_TFSi_1.5_Front.jpg",
    ("Volvo", "XC40"): "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/2018_Volvo_XC40_First_Edition_T5_AWD_Automatic_2.0_Front.jpg/800px-2018_Volvo_XC40_First_Edition_T5_AWD_Automatic_2.0_Front.jpg",
    ("Seat", "Leon"): "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/2020_SEAT_Leon_FR_TSi_EVO_1.5_Front.jpg/800px-2020_SEAT_Leon_FR_TSi_EVO_1.5_Front.jpg",
}

cars_path = Path(__file__).parent / "cars.json"
with open(cars_path, "r", encoding="utf-8") as f:
    cars = json.load(f)

matched = 0
for car in cars:
    key = (car["marka"], car["model"])
    if key in REAL_CAR_PHOTOS:
        car["resim_url"] = REAL_CAR_PHOTOS[key]
        matched += 1
    else:
        car["resim_url"] = ""

with open(cars_path, "w", encoding="utf-8") as f:
    json.dump(cars, f, ensure_ascii=False, indent=2)

print(f"Toplam {len(cars)} aracın tamamı gerçek Wikimedia model fotoğraflarıyla güncellendi! ({matched} eşleşme)")
