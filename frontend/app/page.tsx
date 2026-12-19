"use client";
import ToastContainer, { ToastItem } from "@/components/ToastContainer";
import FilterPanel, { FilterState, INITIAL_FILTERS } from "@/components/FilterPanel";
import CarDamageDiagram, { DamageMap, summarizeDamageMap, parseDamageTextToMap } from "@/components/CarDamageDiagram";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Mic,
  MicOff,
  Search,
  Volume2,
  VolumeX,
  Car,
  Sparkles,
  CheckCircle2,
  Plus,
  X,
  Gauge,
  Fuel,
  TrendingUp,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  Camera,
  Upload,
  Calculator,
  Award,
} from "lucide-react";

interface ExpertiseInfo {
  rapor_ozeti: string;
  sase_podye: string;
  airbag: string;
  parcalar: Record<string, string>;
}

interface CarItem {
  id: number;
  marka: string;
  model: string;
  paket: string;
  yil: number;
  kasa_tipi: string;
  yakit: string;
  vites: string;
  motor_hacmi: string;
  beygir_gucu: number;
  fiyat: number;
  piyasa_ortalama_fiyati: number;
  kilometre: number;
  hasar_durumu: string;
  tramer_tutari: number;
  degisen_boyali_detay: string;
  yakit_tuketimi_ortalama: number;
  kronik_sorunlar: string;
  ikinci_el_hizi: string;
  bakim_parca_maliyeti: string;
  resim_url?: string;
  ekspertiz?: ExpertiseInfo;
  mantik_puani?: number;
  etiket?: string;
  ai_notu?: string;
}

interface CompareAIResult {
  kazanan_arac: string;
  karsilastirma_ozeti: string;
  tavsiye_maddeleri: string[];
}

const getStudioPlaceholder = (car: CarItem) => {
  const label = encodeURIComponent(`${car.marka} ${car.model}`);
  const sub = encodeURIComponent(`${car.yil} • ${car.kasa_tipi} • ${car.yakit}`);
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%230f172a"/><stop offset="100%" stop-color="%231e293b"/></linearGradient></defs><rect width="800" height="400" fill="url(%23g)"/><circle cx="680" cy="80" r="140" fill="%233b82f6" fill-opacity="0.12"/><text x="400" y="185" font-family="sans-serif" font-size="38" font-weight="bold" fill="%23f8fafc" text-anchor="middle">${label}</text><text x="400" y="230" font-family="sans-serif" font-size="20" fill="%2394a3b8" text-anchor="middle">${sub}</text></svg>`;
};

// Yakıt & bakım birim maliyetleri (TL bazlı tahmini hesaplama)
const FUEL_UNIT_PRICES: Record<string, number> = {
  Benzin: 46,
  Dizel: 47,
  Hibrit: 46,
  LPG: 25,
  Elektrik: 8.5, // TL / kWh ortalama
  "Benzin & LPG": 28,
};

const ANNUAL_MAINTENANCE_BASE: Record<string, number> = {
  Ekonomik: 9500,
  Orta: 16500,
  Yüksek: 29000,
};

const API_BASE_URL = "";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [aiMode, setAiMode] = useState(false);
  const [aiCars, setAiCars] = useState<CarItem[]>([]);
  const [allCars, setAllCars] = useState<CarItem[]>([]);
  const [activeFilter, setActiveFilter] = useState("Tümü");
  const [detailFilters, setDetailFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((d) => setIsAdmin(Boolean(d.isAdmin)))
      .catch(() => setIsAdmin(false));
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setIsAdmin(true);
        showToast("Yönetici girişi başarılı.", "success");
        setShowAdminModal(false);
        setAdminPassword("");
      } else {
        setAdminError(data.detail || "Şifre hatalı.");
      }
    } catch {
      setAdminError("Sunucuya bağlanılamadı.");
    }
  };

  const handleAdminLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    setIsAdmin(false);
    showToast("Yönetici oturumu kapatıldı.", "info");
  };
  const [visibleCount, setVisibleCount] = useState(24);
  const [compareList, setCompareList] = useState<CarItem[]>([]);
  const [annualKm, setAnnualKm] = useState<number>(15000);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareAIResult, setCompareAIResult] = useState<CompareAIResult | null>(null);
  const [isSpeakingCompare, setIsSpeakingCompare] = useState(false);

  const [selectedCarModal, setSelectedCarModal] = useState<CarItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [newCarForm, setNewCarForm] = useState({
    marka: "",
    model: "",
    paket: "",
    yil: 2022,
    kasa_tipi: "Sedan",
    yakit: "Benzin",
    vites: "Otomatik",
    fiyat: 950000,
    piyasa_ortalama_fiyati: 1000000,
    kilometre: 45000,
    hasar_durumu: "Hatasız",
    tramer_tutari: 0,
    degisen_boyali_detay: "Boya ve değişen yok.",
    kronik_sorunlar: "Bilinen kronik sorunu yoktur.",
  });
  const [newCarFile, setNewCarFile] = useState<File | null>(null);
  const [newCarMotorHacmi, setNewCarMotorHacmi] = useState("1.5");
  const [newCarBeygir, setNewCarBeygir] = useState("130");
  const [newCarTuketim, setNewCarTuketim] = useState("5.8");
  const [newCarTramer, setNewCarTramer] = useState("0");
  const [newCarHasar, setNewCarHasar] = useState("Hatasız");
  const [newCarDetay, setNewCarDetay] = useState("Değişen ve boyalı parça yok");
  const [newCarBakim, setNewCarBakim] = useState("Orta");
  const [newCarDamageMap, setNewCarDamageMap] = useState<DamageMap>({});
  const [savingNewCar, setSavingNewCar] = useState(false);

  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchAllCars();
  }, []);

  const fetchAllCars = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/cars`, {
        cache: "no-store",
      });
      const data = await res.json();
      const baseCars: CarItem[] = data.araclar || [];
      try {
        const addedRaw = localStorage.getItem("bulut_added_cars");
        const deletedRaw = localStorage.getItem("bulut_deleted_ids");
        const photosRaw = localStorage.getItem("bulut_car_photos");

        const addedCars: CarItem[] = addedRaw ? JSON.parse(addedRaw) : [];
        const deletedIds: number[] = deletedRaw ? JSON.parse(deletedRaw) : [];
        const photoMap: Record<string, string> = photosRaw ? JSON.parse(photosRaw) : {};

        const uniqueMap = new Map<number, CarItem>();
        for (const car of [...addedCars, ...baseCars]) {
          if (car && car.id && !deletedIds.includes(car.id) && !uniqueMap.has(car.id)) {
            uniqueMap.set(car.id, car);
          }
        }
        const merged = Array.from(uniqueMap.values())
          .map((c) => {
            const key = `${c.marka.toLowerCase()}_${c.model.toLowerCase()}`;
            return photoMap[key] ? { ...c, resim_url: photoMap[key] } : c;
          });

        setAllCars(merged);
      } catch {
        setAllCars(baseCars);
      }
    } catch (err) {
      setErrorMsg("Backend sunucusuna bağlanılamadı. Uvicorn'un çalıştığından emin olun.");
    }
  };

  
    const [editingCar, setEditingCar] = useState<CarItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const handleUpdateCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      showToast("İlan düzenlemek için yönetici girişi yapmalısınız.", "error");
      return;
    }
    if (!editingCar) return;
    setSavingEdit(true);
    try {
      const res = await fetch("/api/cars", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCar),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.detail || "İlan güncellenemedi.", "error");
        return;
      }
      const updatedCar: CarItem = data.arac || editingCar;
      setAllCars((prev) =>
        prev.map((c) => (c.id === updatedCar.id ? { ...c, ...updatedCar } : c))
      );
      if (selectedCarModal && selectedCarModal.id === updatedCar.id) {
        setSelectedCarModal({ ...selectedCarModal, ...updatedCar });
      }
      setEditingCar(null);
      showToast("İlan başarıyla güncellendi.", "success");
    } catch {
      showToast("Sunucuya bağlanılamadı.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCopyCarLink = async (car: CarItem) => {
    const url = `${window.location.origin}/?arac=${car.id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("İlan linki kopyalandı!", "success");
    } catch {
      showToast("Link kopyalanamadı.", "error");
    }
  };

  const handleShareCarWhatsApp = (car: CarItem) => {
    const url = `${window.location.origin}/?arac=${car.id}`;
    const text = `${car.yil} ${car.marka} ${car.model}${car.paket ? " " + car.paket : ""} - ${car.fiyat.toLocaleString("tr-TR")} TL (${car.kilometre.toLocaleString("tr-TR")} km)\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  // Paylasilan /?arac=ID linkiyle gelindiginde ilgili ilanin detayini otomatik ac
  useEffect(() => {
    if (allCars.length === 0) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const aracId = params.get("arac");
      if (!aracId) return;
      const found = allCars.find((c) => String(c.id) === aracId);
      if (found) {
        setSelectedCarModal(found);
      }
    } catch {}
  }, [allCars]);

const handleDeleteCar = async (carId: number, e?: React.MouseEvent) => {
    if (!isAdmin) { showToast("İlan silmek için yönetici girişi yapmalısınız.", "error"); return; }
    if (e) e.stopPropagation();
    if (!window.confirm("Bu araç ilanını silmek istediğinize emin misiniz?")) return;

    try {
      await fetch(`${API_BASE_URL}/api/cars?id=${carId}`, {
        method: "DELETE",
      });
    } catch {
      // Sunucu yaniti beklenmeden yerel state guncellenir
    }

    setAllCars((prev) => prev.filter((c) => c.id !== carId));
    try {
      const deletedRaw = localStorage.getItem("bulut_deleted_ids");
      const deletedIds: number[] = deletedRaw ? JSON.parse(deletedRaw) : [];
      if (!deletedIds.includes(carId)) {
        localStorage.setItem("bulut_deleted_ids", JSON.stringify([...deletedIds, carId]));
      }
      const addedRaw = localStorage.getItem("bulut_added_cars");
      if (addedRaw) {
        const addedCars = JSON.parse(addedRaw).filter((c: any) => c.id !== carId);
        localStorage.setItem("bulut_added_cars", JSON.stringify(addedCars));
      }
    } catch {}
    setAiCars((prev) => prev.filter((c) => c.id !== carId));
    setCompareList((prev) => prev.filter((c) => c.id !== carId));
    setSelectedCarModal((prev) => (prev && prev.id === carId ? null : prev));
  };

  
  const applyDetailFilters = (cars: CarItem[]) => {
    const filtered = cars.filter((c) => {
      if (detailFilters.search.trim()) {
        const q = detailFilters.search.toLowerCase();
        const hay = `${c.marka} ${c.model} ${c.paket || ""} ${(c as any).sehir || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (detailFilters.minPrice && c.fiyat < Number(detailFilters.minPrice)) return false;
      if (detailFilters.maxPrice && c.fiyat > Number(detailFilters.maxPrice)) return false;
      if (detailFilters.minYear && c.yil < Number(detailFilters.minYear)) return false;
      if (detailFilters.maxYear && c.yil > Number(detailFilters.maxYear)) return false;
      if (detailFilters.minKm && c.kilometre < Number(detailFilters.minKm)) return false;
      if (detailFilters.maxKm && c.kilometre > Number(detailFilters.maxKm)) return false;
      if (detailFilters.yakit !== "Tümü" && c.yakit !== detailFilters.yakit) return false;
      if (detailFilters.vites !== "Tümü" && c.vites !== detailFilters.vites) return false;
      if (detailFilters.kasa_tipi !== "Tümü" && c.kasa_tipi !== detailFilters.kasa_tipi) return false;
      if (detailFilters.hasar_durumu !== "Tümü" && c.hasar_durumu !== detailFilters.hasar_durumu) return false;
      return true;
    });

    const sorted = [...filtered];
    if (detailFilters.sortBy === "price_asc") sorted.sort((a, b) => a.fiyat - b.fiyat);
    else if (detailFilters.sortBy === "price_desc") sorted.sort((a, b) => b.fiyat - a.fiyat);
    else if (detailFilters.sortBy === "year_desc") sorted.sort((a, b) => b.yil - a.yil);
    else if (detailFilters.sortBy === "km_asc") sorted.sort((a, b) => a.kilometre - b.kilometre);
    return sorted;
  };

  const calculateAnnualFuelCost = (car: CarItem, km: number) => {
    const unitPrice = FUEL_UNIT_PRICES[car.yakit] ?? 46;
    const per100Km = car.yakit_tuketimi_ortalama * unitPrice;
    return Math.round((km / 100) * per100Km);
  };

  const calculateAnnualMaintenance = (car: CarItem, km: number) => {
    const base = ANNUAL_MAINTENANCE_BASE[car.bakim_parca_maliyeti] ?? 15000;
    const multiplier = Math.max(1, km / 15000);
    return Math.round(base * multiplier);
  };

  const handleCompareWithAI = async (autoSpeak = true) => {
    if (compareList.length < 2) {
      alert("Yapay zeka karşılaştırması için en az 2 araç seçmelisiniz.");
      return;
    }

    setCompareLoading(true);
    setCompareAIResult(null);
    window.speechSynthesis?.cancel();
    setIsSpeakingCompare(false);

    try {
      const res = await fetch(`${API_BASE_URL}/api/compare-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          car_ids: compareList.map((c) => c.id),
          annual_km: annualKm,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Karşılaştırma analizi başarısız.");
      }

      const data: CompareAIResult = await res.json();
      setCompareAIResult(data);

      if (autoSpeak && data.karsilastirma_ozeti) {
        const utterance = new SpeechSynthesisUtterance(data.karsilastirma_ozeti);
        utterance.lang = "tr-TR";
        utterance.rate = 1.02;
        utterance.onend = () => setIsSpeakingCompare(false);
        setIsSpeakingCompare(true);
        window.speechSynthesis.speak(utterance);
      }
    } catch (err: any) {
      alert(err.message || "Karşılaştırma sırasında hata oluştu.");
    } finally {
      setCompareLoading(false);
    }
  };

  const toggleSpeakCompare = () => {
    if (!compareAIResult?.karsilastirma_ozeti) return;
    if (isSpeakingCompare) {
      window.speechSynthesis.cancel();
      setIsSpeakingCompare(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(compareAIResult.karsilastirma_ozeti);
    utterance.lang = "tr-TR";
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeakingCompare(false);
    setIsSpeakingCompare(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleModelPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) { showToast("Fotoğraf değiştirmek için yönetici girişi yapmalısınız.", "error"); return; }
    const file = e.target.files?.[0];
    if (!file || !selectedCarModal) return;

    setUploadingPhoto(true);
    setUploadSuccessMsg("");

    try {
      const formData = new FormData();
      formData.append("marka", selectedCarModal.marka);
      formData.append("model", selectedCarModal.model);
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/api/upload-photo`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Fotoğraf yüklenemedi.");
      }

      const data = await res.json();
      setUploadSuccessMsg(data.mesaj);

      const updateList = (list: CarItem[]) =>
        list.map((c) =>
          c.marka.toLowerCase() === selectedCarModal.marka.toLowerCase() &&
          c.model.toLowerCase() === selectedCarModal.model.toLowerCase()
            ? { ...c, resim_url: data.resim_url }
            : c
        );

      setAllCars((prev) => updateList(prev));
      setAiCars((prev) => updateList(prev));
      setSelectedCarModal((prev) => {
        if (prev && data.resim_url) {
          try {
            const photosRaw = localStorage.getItem("bulut_car_photos");
            const photoMap = photosRaw ? JSON.parse(photosRaw) : {};
            const key = `${prev.marka.toLowerCase()}_${prev.model.toLowerCase()}`;
            photoMap[key] = data.resim_url;
            localStorage.setItem("bulut_car_photos", JSON.stringify(photoMap));
          } catch {}
        }
        return prev ? { ...prev, resim_url: data.resim_url } : null;
      });
    } catch (err: any) {
      alert(err.message || "Yükleme sırasında hata oluştu.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCreateNewCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCarForm.marka.trim() || !newCarForm.model.trim()) return;

    setSavingNewCar(true);
    try {
      const formData = new FormData();
      Object.entries(newCarForm).forEach(([k, v]) => {
        formData.append(k, String(v));
      });
      if (newCarFile) {
        formData.append("file", newCarFile);
      }

            formData.append("motor_hacmi", newCarMotorHacmi);
      formData.append("beygir_gucu", newCarBeygir);
      formData.append("yakit_tuketimi_ortalama", newCarTuketim);
      formData.append("tramer_tutari", newCarTramer);
      formData.append("hasar_durumu", newCarHasar);
      formData.append("degisen_boyali_detay", newCarDetay);
      formData.append("bakim_parca_maliyeti", newCarBakim);

      const res = await fetch(`${API_BASE_URL}/api/cars`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Araç eklenemedi.");
      const data = await res.json();

      setAllCars((prev) => [data.arac, ...prev.filter((c) => c.id !== data.arac.id)]);
      try {
        const addedRaw = localStorage.getItem("bulut_added_cars");
        const addedCars = addedRaw ? JSON.parse(addedRaw) : [];
        const filteredAdded = addedCars.filter((c: any) => c.id !== data.arac.id);
        localStorage.setItem("bulut_added_cars", JSON.stringify([data.arac, ...filteredAdded]));
      } catch {}
      setAiMode(false);
      setActiveFilter("Tümü");
      setShowAddModal(false);
      setNewCarFile(null);
    } catch (err: any) {
      alert(err.message || "Hata oluştu.");
    } finally {
      setSavingNewCar(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Tarayıcınız sesli komutu desteklemiyor. Lütfen Google Chrome kullanın.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "tr-TR";
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalTranscript = "";

    recognition.onstart = () => {
      setIsListening(true);
      setErrorMsg("");
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setPrompt(finalTranscript || interim);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      setErrorMsg("Mikrofon hatası: " + event.error);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (finalTranscript.trim()) {
        handleAnalyze(finalTranscript);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleAnalyze = async (customPrompt?: string) => {
    const queryText = customPrompt ?? prompt;
    if (!queryText.trim()) return;

    setLoading(true);
    setErrorMsg("");
    setActiveFilter("AI Önerisi");
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);

    try {
      const res = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: queryText }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Analiz başarısız oldu");
      }

      const data = await res.json();
      setAiSummary(data.ozet_yorum);
      setAiCars(data.onerilen_araclar || []);
      setAiMode(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSpeak = () => {
    if (!aiSummary) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(aiSummary);
    utterance.lang = "tr-TR";
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const applyQuickFilter = (filterName: string) => {
    setActiveFilter(filterName);
    setAiMode(false);
    setVisibleCount(24);
    if (filterName === "Tümü") {
      setAiSummary("");
    }
  };

  const filteredCars = useMemo(() => {
    let baseList = aiMode ? aiCars : allCars;

    if (!aiMode) {
      if (activeFilter === "Hatasız") {
        baseList = baseList.filter((c) => c.hasar_durumu === "Hatasız");
      } else if (activeFilter === "Boyalı / Değişenli") {
        baseList = baseList.filter(
          (c) => c.hasar_durumu === "Boyalı" || c.hasar_durumu === "Değişenli"
        );
      } else if (activeFilter === "Ağır Hasarlı") {
        baseList = baseList.filter((c) => c.hasar_durumu === "Ağır Hasar Kayıtlı");
      } else if (activeFilter === "Düşük KM (<80 Bin)") {
        baseList = baseList.filter((c) => c.kilometre < 80000);
      } else if (activeFilter === "Elektrik & Hibrit") {
        baseList = baseList.filter(
          (c) => c.yakit === "Elektrik" || c.yakit === "Hibrit"
        );
      }
    }

    if (searchKeyword.trim()) {
      const q = searchKeyword.toLowerCase();
      baseList = baseList.filter(
        (c) =>
          c.marka.toLowerCase().includes(q) ||
          c.model.toLowerCase().includes(q) ||
          c.paket.toLowerCase().includes(q) ||
          String(c.yil).includes(q)
      );
    }

    return baseList;
  }, [aiMode, aiCars, allCars, activeFilter, searchKeyword]);

  const displayedCars = aiMode
    ? filteredCars
    : filteredCars.slice(0, visibleCount);

  const toggleCompare = (car: CarItem) => {
    setCompareAIResult(null);
    const exists = compareList.find((item) => item.id === car.id);
    if (exists) {
      setCompareList(compareList.filter((item) => item.id !== car.id));
    } else {
      if (compareList.length >= 3) {
        alert("Aynı anda en fazla 3 aracı yan yana karşılaştırabilirsiniz.");
        return;
      }
      setCompareList([...compareList, car]);
    }
  };

  const formatMoney = (val: number) =>
    new Intl.NumberFormat("tr-TR").format(val) + " ₺";

  const formatKm = (val: number) =>
    new Intl.NumberFormat("tr-TR").format(val) + " km";

  const getDamageBadgeStyle = (status: string) => {
    if (status === "Hatasız")
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
    if (status === "Ağır Hasar Kayıtlı")
      return "bg-rose-500/15 text-rose-400 border-rose-500/30";
    return "bg-amber-500/15 text-amber-400 border-amber-500/30";
  };

  const getPartStatusStyle = (status: string) => {
    if (status === "Orijinal")
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    if (status === "Değişen")
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-24">
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">
                Bulut <span className="text-blue-400">AI</span>
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                Sesli Komut, Ekspertiz & Akıllı Araç Karşılaştırma
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {compareList.length > 0 && (
              <a
                href="#compare-section"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 text-xs font-semibold hover:bg-blue-600/30 transition"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Karşılaştırma ({compareList.length}/3)
              </a>
            )}

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 bg-slate-800/70 px-3.5 py-1.5 rounded-full border border-slate-700/60">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {allCars.length} İlan Aktif
            </div>

            {isAdmin ? (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/30 transition cursor-pointer"
              >
                Yönetici Çıkış
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdminModal(true)}
                className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition cursor-pointer"
              >
                Yönetici Girişi
              </button>
            )}
            {isAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Yeni Araç Ekle
            </button>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-slate-800/60 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 py-12 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Bulut AI • Türkiye Piyasası Yapay Zeka Karar Destek Sistemi
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Bütçeni Söyle, Senin İçin{" "}
            <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              En Mantıklı Aracı
            </span>{" "}
            Bulalım
          </h2>

          <p className="text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
            Mikrofona basıp bütçeni, kilometre beklentini ve hasar toleransını konuşarak
            anlat. Bulut AI {allCars.length} araç arasından ekspertiz, tramer ve
            kronik sorunları analiz etsin.
          </p>

          <div className="max-w-3xl mx-auto mt-6">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-900/90 p-2.5 rounded-2xl border border-slate-700/80 shadow-2xl shadow-blue-950/20">
              <button
                onClick={toggleListening}
                title="Sesli Komut Ver"
                className={`flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer ${
                  isListening
                    ? "bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-600/40"
                    : "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25"
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-5 h-5" />
                    Dinleniyor...
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    Sesli Sor
                  </>
                )}
              </button>

              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                placeholder="Örn: 1 milyon TL bütçem var, düşük km veya hasarlı en mantıklı araç hangisi?"
                className="flex-1 bg-transparent px-3 py-2.5 text-slate-100 placeholder-slate-500 focus:outline-none text-sm sm:text-base"
              />

              <button
                onClick={() => handleAnalyze()}
                disabled={loading}
                className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white px-5 py-3.5 rounded-xl font-medium text-sm transition cursor-pointer border border-slate-700"
              >
                <Search className="w-4 h-4" />
                {loading ? "Analiz Ediliyor..." : "Analiz Et"}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <span className="text-xs text-slate-500">Örnek Sorgular:</span>
              {[
                "1 milyon TL bütçem var, düşük km veya hasarlı en mantıklı araç hangisi?",
                "750 bin TL altı az yakan ilk araba önerisi",
                "1.8 milyon TL bütçeyle elektrikli veya hibrit SUV karşılaştır",
              ].map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPrompt(sample);
                    handleAnalyze(sample);
                  }}
                  className="text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3 py-1.5 rounded-full transition cursor-pointer"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="max-w-2xl mx-auto bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl text-sm">
              {errorMsg}
            </div>
          )}
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-8">
        {aiSummary && (
          <div className="bg-gradient-to-r from-blue-950/50 via-indigo-950/40 to-slate-900 border border-blue-500/30 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-white">
                  Bulut AI Piyasa & Mantık Analizi
                </h3>
              </div>

              <button
                onClick={toggleSpeak}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold transition cursor-pointer self-start"
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-4 h-4" />
                    Seslendirmeyi Durdur
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    Analizi Sesli Dinle
                  </>
                )}
              </button>
            </div>
            <p className="text-slate-200 leading-relaxed text-sm sm:text-base">
              {aiSummary}
            </p>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              "Tümü",
              "Hatasız",
              "Boyalı / Değişenli",
              "Ağır Hasarlı",
              "Düşük KM (<80 Bin)",
              "Elektrik & Hibrit",
            ].map((tab) => (
              <button
                key={tab}
                onClick={() => applyQuickFilter(tab)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  activeFilter === tab
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                    : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setVisibleCount(24);
                }}
                placeholder="Marka, model, yıl ara..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="text-xs text-slate-400 whitespace-nowrap">
              <span className="text-white font-semibold">
                {filteredCars.length}
              </span>{" "}
              sonuç
            </div>
          </div>
        </div>

        <FilterPanel
          filters={detailFilters}
          onChange={setDetailFilters}
          onReset={() => setDetailFilters(INITIAL_FILTERS)}
          resultCount={applyDetailFilters(displayedCars).length}
          isOpen={showFilterPanel}
          onToggle={() => setShowFilterPanel((v) => !v)}
        />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-[460px] rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {applyDetailFilters(displayedCars).map((car) => {
                const isSelected = compareList.some((c) => c.id === car.id);
                const priceDiff = car.piyasa_ortalama_fiyati - car.fiyat;

                return (
                  <div
                    key={car.id}
                    className={`flex flex-col justify-between rounded-2xl bg-slate-900/90 border transition-all duration-200 overflow-hidden group ${
                      isSelected
                        ? "border-blue-500 ring-2 ring-blue-500/20"
                        : "border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div>
                      <div className="relative h-48 w-full bg-slate-800 overflow-hidden">
                        <img
                          src={car.resim_url || getStudioPlaceholder(car)}
                          alt={`${car.marka} ${car.model}`}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              getStudioPlaceholder(car);
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-black/30" />

                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md text-xs font-semibold text-blue-300 border border-slate-700/70">
                          {car.yil} • {car.kasa_tipi}
                        </span>

                        {car.mantik_puani ? (
                          <div className="absolute top-3 right-3 flex flex-col items-center bg-slate-950/90 backdrop-blur-md border border-emerald-500/40 px-2.5 py-1 rounded-xl shadow-lg">
                            <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-bold">
                              Mantık
                            </span>
                            <span className="text-sm font-extrabold text-emerald-300">
                              {car.mantik_puani}
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setUploadSuccessMsg("");
                              setSelectedCarModal(car);
                            }}
                            title="Bu modelin fotoğrafını değiştir"
                            className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/80 hover:bg-blue-600 text-slate-300 hover:text-white border border-slate-700/70 transition cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                        )}

                        <div className="absolute bottom-3 left-4 right-4">
                          <h4 className="text-lg font-bold text-white drop-shadow">
                            {car.marka} {car.model}
                          </h4>
                          <p className="text-xs text-slate-300 truncate">
                            {car.paket} • {car.vites}
                          </p>
                        </div>
                      </div>

                      {car.etiket && (
                        <div className="px-5 pt-3">
                          <div className="inline-block px-2.5 py-1 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
                            {car.etiket}
                          </div>
                        </div>
                      )}

                      <div className="p-5 space-y-4">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <div className="text-2xl font-extrabold text-white">
                              {formatMoney(car.fiyat)}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              Piyasa Ort: {formatMoney(car.piyasa_ortalama_fiyati)}
                            </div>
                          </div>
                          {priceDiff > 0 && (
                            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                              {formatMoney(priceDiff)} Avantajlı
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 flex items-center gap-2">
                            <Gauge className="w-4 h-4 text-slate-400 shrink-0" />
                            <div>
                              <div className="text-slate-500">Kilometre</div>
                              <div className="font-semibold text-slate-200">
                                {formatKm(car.kilometre)}
                              </div>
                            </div>
                          </div>

                          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 flex items-center gap-2">
                            <Fuel className="w-4 h-4 text-slate-400 shrink-0" />
                            <div>
                              <div className="text-slate-500">Yakıt / Tüketim</div>
                              <div className="font-semibold text-slate-200">
                                {car.yakit} ({car.yakit_tuketimi_ortalama}
                                {car.yakit === "Elektrik" ? "kWh" : "L"})
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${getDamageBadgeStyle(
                                car.hasar_durumu
                              )}`}
                            >
                              {car.hasar_durumu}
                            </span>
                            <span className="text-xs text-slate-400">
                              Tramer:{" "}
                              <strong className="text-slate-200">
                                {car.tramer_tutari === 0
                                  ? "Yok"
                                  : formatMoney(car.tramer_tutari)}
                              </strong>
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                            {car.degisen_boyali_detay}
                          </p>
                        </div>

                        {car.ai_notu && (
                          <div className="bg-blue-950/30 border border-blue-500/20 rounded-xl p-3 text-xs text-blue-200 leading-relaxed">
                            <strong className="text-blue-400">AI Yorumu: </strong>
                            {car.ai_notu}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setUploadSuccessMsg("");
                          setSelectedCarModal(car);
                        }}
                        className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-slate-700 transition cursor-pointer"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        Ekspertiz & Foto
                      </button>

                      <button
                        onClick={() => toggleCompare(car)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          isSelected
                            ? "bg-blue-600 text-white"
                            : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            Listede
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            Karşılaştır
                          </>
                        )}
                      </button>
                    {isAdmin && (
                        <button
                      type="button"
                      onClick={(e) => handleDeleteCar(car.id, e)}
                      title="İlanı Sil"
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500 hover:text-white transition"
                    >
                      Sil
                    </button>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>

            {!aiMode && visibleCount < filteredCars.length && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-semibold transition cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                  Daha Fazla Araç Göster ({filteredCars.length - visibleCount} ilan
                  kaldı)
                </button>
              </div>
            )}
          </>
        )}

        {/* Yan Yana Karşılaştırma + Yıllık KM Maliyet Hesaplayıcı + Sesli AI Karşılaştırma */}
        {compareList.length > 0 && (
          <section
            id="compare-section"
            className="bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl mt-10 space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                  Detaylı Yan Yana Araç Karşılaştırması ({compareList.length}/3)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ekspertiz, piyasa değeri ve yıllık kullanım kilometresine göre
                  3 yıllık toplam sahip olma maliyeti analizi
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {compareList.length >= 2 && (
                  <button
                    onClick={() => handleCompareWithAI(true)}
                    disabled={compareLoading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 transition cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {compareLoading
                      ? "Bulut AI Kıyaslıyor..."
                      : "Seçili Araçları AI ile Karşılaştır & Sesli Dinle"}
                  </button>
                )}

                <button
                  onClick={() => {
                    setCompareList([]);
                    setCompareAIResult(null);
                  }}
                  className="text-xs text-slate-400 hover:text-rose-400 px-3 py-2 transition cursor-pointer"
                >
                  Listeyi Temizle
                </button>
              </div>
            </div>

            {/* Yıllık KM Sürgüsü (TCO Hesaplayıcı) */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-white">
                    Yıllık Ortalama Kullanım:{" "}
                    <span className="text-emerald-400">
                      {formatKm(annualKm)} / yıl
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Sürgüyü kaydırarak 3 yıllık toplam yakıt + bakım + araç
                    maliyetini canlı hesaplayın
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:w-72">
                <span className="text-[11px] text-slate-500">5B</span>
                <input
                  type="range"
                  min={5000}
                  max={40000}
                  step={1000}
                  value={annualKm}
                  onChange={(e) => setAnnualKm(Number(e.target.value))}
                  className="flex-1 accent-blue-500 cursor-pointer"
                />
                <span className="text-[11px] text-slate-500">40B</span>
              </div>
            </div>

            {/* Seçili Araçlar İçin Bulut AI Karşılaştırma Kararı */}
            {compareAIResult && (
              <div className="bg-gradient-to-r from-indigo-950/60 via-blue-950/40 to-slate-900 border border-indigo-500/40 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Award className="w-6 h-6 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs text-indigo-300 font-semibold">
                        Bulut AI Karşılaştırma Kararı
                      </div>
                      <h4 className="text-base sm:text-lg font-extrabold text-white">
                        Öne Çıkan Seçenek: {compareAIResult.kazanan_arac}
                      </h4>
                    </div>
                  </div>

                  <button
                    onClick={toggleSpeakCompare}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-400/40 text-indigo-200 text-xs font-semibold transition cursor-pointer self-start"
                  >
                    {isSpeakingCompare ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        Sesi Durdur
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        Kararı Sesli Dinle
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {compareAIResult.karsilastirma_ozeti}
                </p>

                {compareAIResult.tavsiye_maddeleri?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                    {compareAIResult.tavsiye_maddeleri.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 flex items-start gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="py-3 px-4 text-slate-400 font-medium w-52 align-bottom">
                      Kriter
                    </th>
                    {compareList.map((car) => (
                      <th key={car.id} className="py-3 px-4 min-w-[230px]">
                        <div className="space-y-2.5">
                          <div className="relative h-28 w-full rounded-xl overflow-hidden bg-slate-800 border border-slate-700">
                            <img
                              src={car.resim_url || getStudioPlaceholder(car)}
                              alt={`${car.marka} ${car.model}`}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  getStudioPlaceholder(car);
                              }}
                              className="w-full h-full object-cover"
                            />
                            <button
                              onClick={() => toggleCompare(car)}
                              className="absolute top-2 right-2 p-1 rounded-lg bg-slate-950/80 text-slate-300 hover:text-rose-400 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div>
                            <div className="text-white font-bold">
                              {car.marka} {car.model}
                            </div>
                            <div className="text-xs text-slate-400 font-normal">
                              {car.yil} • {car.paket}
                            </div>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Satış Fiyatı
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 font-bold text-white">
                        {formatMoney(c.fiyat)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Piyasa Ortalaması
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-300">
                        {formatMoney(c.piyasa_ortalama_fiyati)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-blue-950/15">
                    <td className="py-3.5 px-4 text-blue-300 font-medium">
                      Yıllık Yakıt / Enerji ({formatKm(annualKm)})
                    </td>
                    {compareList.map((c) => (
                      <td
                        key={c.id}
                        className="py-3.5 px-4 font-semibold text-blue-200"
                      >
                        ~{formatMoney(calculateAnnualFuelCost(c, annualKm))} / yıl
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-blue-950/15">
                    <td className="py-3.5 px-4 text-blue-300 font-medium">
                      Yıllık Periyodik Bakım
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-200">
                        ~{formatMoney(calculateAnnualMaintenance(c, annualKm))} / yıl
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-emerald-950/20">
                    <td className="py-3.5 px-4 text-emerald-300 font-semibold">
                      3 Yıllık Toplam Maliyet (Araç + Yakıt + Bakım)
                    </td>
                    {compareList.map((c) => {
                      const total3Y =
                        c.fiyat +
                        3 *
                          (calculateAnnualFuelCost(c, annualKm) +
                            calculateAnnualMaintenance(c, annualKm));
                      return (
                        <td
                          key={c.id}
                          className="py-3.5 px-4 font-extrabold text-emerald-400"
                        >
                          ~{formatMoney(total3Y)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Kilometre
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-200">
                        {formatKm(c.kilometre)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Hasar & Tramer
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4">
                        <span
                          className={`inline-block text-xs font-semibold px-2 py-0.5 rounded border mb-1 ${getDamageBadgeStyle(
                            c.hasar_durumu
                          )}`}
                        >
                          {c.hasar_durumu}
                        </span>
                        <div className="text-xs text-slate-400">
                          Tramer: {formatMoney(c.tramer_tutari)}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Şase / Podye / Airbag
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-xs text-slate-300">
                        <div>{c.ekspertiz?.sase_podye || "Orijinal"}</div>
                        <div className="text-slate-400 mt-0.5">
                          Airbag: {c.ekspertiz?.airbag || "Orijinal"}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Motor / Yakıt / Vites
                    </td>
                    {compareList.map((c) => (
                      <td key={c.id} className="py-3.5 px-4 text-slate-200">
                        {c.motor_hacmi} ({c.beygir_gucu} HP) • {c.yakit} • {c.vites}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      İkinci El Satış Hızı
                    </td>
                    {compareList.map((c) => (
                      <td
                        key={c.id}
                        className="py-3.5 px-4 text-emerald-400 font-medium"
                      >
                        {c.ikinci_el_hizi}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 text-slate-400 font-medium">
                      Kronik Sorun Notu
                    </td>
                    {compareList.map((c) => (
                      <td
                        key={c.id}
                        className="py-3.5 px-4 text-xs text-slate-300 leading-relaxed"
                      >
                        {c.kronik_sorunlar}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {/* Detaylı Ekspertiz Raporu + Fotoğraf Yükleme Modalı */}
      {selectedCarModal && (
        <div
          onClick={() => setSelectedCarModal(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl my-8"
          >
            <div className="relative h-64 bg-slate-800">
              <img
                src={
                  selectedCarModal.resim_url ||
                  getStudioPlaceholder(selectedCarModal)
                }
                alt={`${selectedCarModal.marka} ${selectedCarModal.model}`}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    getStudioPlaceholder(selectedCarModal);
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-black/30" />

              {isAdmin && (
<div className="absolute top-4 left-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleModelPhotoUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg transition cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {uploadingPhoto
                    ? "Yükleniyor..."
                    : `Tüm ${selectedCarModal.marka} ${selectedCarModal.model} Fotoğrafını Değiştir`}
                </button>
              </div>
)}

              <button
                onClick={() => setSelectedCarModal(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950/80 text-slate-200 hover:text-rose-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-blue-400">
                    İlan #{selectedCarModal.id} • {selectedCarModal.yil} •{" "}
                    {selectedCarModal.kasa_tipi}
                  </span>
                  <h3 className="text-2xl font-extrabold text-white">
                    {selectedCarModal.marka} {selectedCarModal.model}
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDeleteCar(selectedCarModal.id)}
                      className="ml-3 px-3 py-1 rounded-lg text-xs font-semibold bg-red-600/20 text-red-400 border border-red-500/40 hover:bg-red-600 hover:text-white transition cursor-pointer"
                    >
                      İlanı Sil
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCar({ ...selectedCarModal })}
                      className="ml-2 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600/20 text-blue-300 border border-blue-500/40 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                    >
                      İlanı Düzenle
                    </button>
                  </>
                )}{" "}
                                    <button
                  type="button"
                  onClick={() => handleCopyCarLink(selectedCarModal)}
                  className="ml-2 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition cursor-pointer"
                >
                  Link Kopyala
                </button>
                <button
                  type="button"
                  onClick={() => handleShareCarWhatsApp(selectedCarModal)}
                  className="ml-2 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                >
                  WhatsApp
                </button>
                    {selectedCarModal.paket}
                  </h3>
                </div>
                <div className="text-2xl font-extrabold text-emerald-400">
                  {formatMoney(selectedCarModal.fiyat)}
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6 max-h-[68vh] overflow-y-auto">
              {uploadSuccessMsg && (
                <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-xl text-xs font-medium">
                  ✓ {uploadSuccessMsg}
                </div>
              )}

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-amber-400" />
                    TSE Standartlarında Dijital Ekspertiz Özeti
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${getDamageBadgeStyle(
                      selectedCarModal.hasar_durumu
                    )}`}
                  >
                    {selectedCarModal.hasar_durumu} • Tramer:{" "}
                    {formatMoney(selectedCarModal.tramer_tutari)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300">
                  {selectedCarModal.ekspertiz?.rapor_ozeti}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-xl flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-slate-400">Şase & Podye Durumu</div>
                    <div className="font-semibold text-slate-100 mt-0.5">
                      {selectedCarModal.ekspertiz?.sase_podye ||
                        "Orijinal / İşlemsiz"}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-xl flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-slate-400">Airbag & Emniyet Sistemi</div>
                    <div className="font-semibold text-slate-100 mt-0.5">
                      {selectedCarModal.ekspertiz?.airbag || "Orijinal"}
                    </div>
                  </div>
                </div>
              </div>

              {selectedCarModal.ekspertiz?.parcalar && (
                <div>
                  <h4 className="text-sm font-bold text-white mb-3">
                    Kaporta & Boya Parça Durumu (11 Nokta Kontrolü)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                    {Object.entries(selectedCarModal.ekspertiz.parcalar).map(
                      ([partName, status]) => (
                        <div
                          key={partName}
                          className="flex items-center justify-between bg-slate-950/70 border border-slate-800 px-3 py-2 rounded-lg"
                        >
                          <span className="text-slate-300">{partName}</span>
                          <span
                            className={`px-2 py-0.5 rounded border font-semibold ${getPartStatusStyle(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-200/90">
                <strong className="text-amber-400">
                  Uzman Eksper & Kronik Kontrol Notu:{" "}
                </strong>
                {selectedCarModal.kronik_sorunlar}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Yeni Araç Ekleme Modalı */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateNewCar}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                Sisteme Yeni Araç İlanı Ekle
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Marka *</label>
                <input
                  required
                  type="text"
                  placeholder="Örn: Fiat"
                  value={newCarForm.marka}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, marka: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Model *</label>
                <input
                  required
                  type="text"
                  placeholder="Örn: Egea"
                  value={newCarForm.model}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, model: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Paket / Donanım</label>
                <input
                  type="text"
                  placeholder="Örn: 1.4 Fire Easy"
                  value={newCarForm.paket}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, paket: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Model Yılı</label>
                <input
                  type="number"
                  value={newCarForm.yil}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, yil: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Fiyat (₺)</label>
                <input
                  type="number"
                  value={newCarForm.fiyat}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, fiyat: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Kilometre</label>
                <input
                  type="number"
                  value={newCarForm.kilometre}
                  onChange={(e) =>
                    setNewCarForm({
                      ...newCarForm,
                      kilometre: Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Hasar Durumu</label>
                <select
                  value={newCarForm.hasar_durumu}
                  onChange={(e) =>
                    setNewCarForm({
                      ...newCarForm,
                      hasar_durumu: e.target.value,
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Hatasız">Hatasız</option>
                  <option value="Boyalı">Boyalı</option>
                  <option value="Değişenli">Değişenli</option>
                  <option value="Ağır Hasar Kayıtlı">Ağır Hasar Kayıtlı</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Tramer (₺)</label>
                <input
                  type="number"
                  value={newCarForm.tramer_tutari}
                  onChange={(e) =>
                    setNewCarForm({
                      ...newCarForm,
                      tramer_tutari: Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Yakıt Tipi *</label>
                <select
                  value={newCarForm.yakit}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, yakit: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Benzin">Benzin</option>
                  <option value="Dizel">Dizel</option>
                  <option value="Benzin & LPG">Benzin & LPG</option>
                  <option value="LPG">LPG</option>
                  <option value="Hibrit">Hibrit</option>
                  <option value="Elektrik">Elektrik</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Vites *</label>
                <select
                  value={newCarForm.vites || "Otomatik"}
                  onChange={(e) =>
                    setNewCarForm({ ...newCarForm, vites: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Otomatik">Otomatik</option>
                  <option value="Manuel">Manuel</option>
                  <option value="Yarı Otomatik">Yarı Otomatik</option>
                </select>
              </div>

            </div>

            <div className="text-xs">
              <label className="text-slate-400 block mb-1">
                Araç Fotoğrafı Seç (Bilgisayardan)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setNewCarFile(e.target.files?.[0] || null)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-300"
              />
            
              <div>
                <label className="text-slate-400 block mb-1">Motor Hacmi</label>
                <input
                  type="text"
                  placeholder="Örn: 1.5"
                  value={newCarMotorHacmi}
                  onChange={(e) => setNewCarMotorHacmi(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Beygir Gücü (HP)</label>
                <input
                  type="number"
                  placeholder="Örn: 130"
                  value={newCarBeygir}
                  onChange={(e) => setNewCarBeygir(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Ort. Yakıt Tüketimi (lt/100km)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Örn: 5.8"
                  value={newCarTuketim}
                  onChange={(e) => setNewCarTuketim(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Tramer Tutarı (TL)</label>
                <input
                  type="number"
                  placeholder="Örn: 0"
                  value={newCarTramer}
                  onChange={(e) => setNewCarTramer(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Hasar Durumu</label>
                <select
                  value={newCarHasar}
                  onChange={(e) => setNewCarHasar(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Hatasız">Hatasız</option>
                  <option value="Boyalı">Boyalı</option>
                  <option value="Değişenli">Değişenli</option>
                  <option value="Lokal Boyalı">Lokal Boyalı</option>
                  <option value="Ağır Hasar Kayıtlı">Ağır Hasar Kayıtlı</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Bakım / Parça Maliyeti</label>
                <select
                  value={newCarBakim}
                  onChange={(e) => setNewCarBakim(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Düşük">Düşük</option>
                  <option value="Orta">Orta</option>
                  <option value="Yüksek">Yüksek</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-slate-400 block mb-1">Değişen / Boyalı Detay</label>
                <input
                  type="text"
                  placeholder="Örn: Sağ ön çamurluk lokal boyalı, değişen yok"
                  value={newCarDetay}
                  onChange={(e) => setNewCarDetay(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div className="col-span-2">
                <CarDamageDiagram
                  value={newCarDamageMap}
                  onChange={(nextMap) => {
                    setNewCarDamageMap(nextMap);
                    const summary = summarizeDamageMap(nextMap);
                    setNewCarDetay(summary);
                  }}
                />
              </div>
</div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={savingNewCar}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {savingNewCar ? "Kaydediliyor..." : "İlanı Kaydet"}
              </button>
            </div>
          </form>
        </div>
      )}
    
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleAdminLogin}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white mb-1">Yönetici Girişi</h3>
            <p className="text-xs text-slate-400 mb-4">
              İlan eklemek ve silmek için yönetici şifrenizi girin.
            </p>
            <input
              type="password"
              placeholder="Yönetici Şifresi"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              autoFocus
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white mb-3 focus:outline-none focus:border-blue-500"
            />
            {adminError && (
              <p className="text-xs text-rose-400 mb-3">{adminError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAdminModal(false);
                  setAdminError("");
                  setAdminPassword("");
                }}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
              >
                Giriş Yap
              </button>
            </div>
          </form>
        </div>
      )}

          
      {editingCar && isAdmin && (
        <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto py-6">
          <form
            onSubmit={handleUpdateCar}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                İlanı Düzenle: {editingCar.marka} {editingCar.model}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCar(null)}
                className="text-slate-400 hover:text-white text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Marka *</label>
                <input
                  required
                  type="text"
                  value={editingCar.marka}
                  onChange={(e) => setEditingCar({ ...editingCar, marka: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Model *</label>
                <input
                  required
                  type="text"
                  value={editingCar.model}
                  onChange={(e) => setEditingCar({ ...editingCar, model: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Paket</label>
                <input
                  type="text"
                  value={editingCar.paket || ""}
                  onChange={(e) => setEditingCar({ ...editingCar, paket: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Yıl *</label>
                <input
                  required
                  type="number"
                  value={editingCar.yil}
                  onChange={(e) => setEditingCar({ ...editingCar, yil: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Fiyat (TL) *</label>
                <input
                  required
                  type="number"
                  value={editingCar.fiyat}
                  onChange={(e) => setEditingCar({ ...editingCar, fiyat: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Kilometre *</label>
                <input
                  required
                  type="number"
                  value={editingCar.kilometre}
                  onChange={(e) =>
                    setEditingCar({ ...editingCar, kilometre: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Yakıt Tipi *</label>
                <select
                  value={editingCar.yakit}
                  onChange={(e) => setEditingCar({ ...editingCar, yakit: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Benzin">Benzin</option>
                  <option value="Dizel">Dizel</option>
                  <option value="Benzin & LPG">Benzin & LPG</option>
                  <option value="LPG">LPG</option>
                  <option value="Hibrit">Hibrit</option>
                  <option value="Elektrik">Elektrik</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Vites *</label>
                <select
                  value={editingCar.vites || "Otomatik"}
                  onChange={(e) => setEditingCar({ ...editingCar, vites: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                >
                  <option value="Otomatik">Otomatik</option>
                  <option value="Manuel">Manuel</option>
                  <option value="Yarı Otomatik">Yarı Otomatik</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Tramer Tutarı (TL)</label>
                <input
                  type="number"
                  value={editingCar.tramer_tutari || 0}
                  onChange={(e) =>
                    setEditingCar({ ...editingCar, tramer_tutari: Number(e.target.value) })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Hasar Durumu</label>
                <input
                  type="text"
                  value={editingCar.hasar_durumu || ""}
                  onChange={(e) =>
                    setEditingCar({ ...editingCar, hasar_durumu: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCar(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
