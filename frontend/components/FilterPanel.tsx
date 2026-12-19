"use client";
import React from "react";

export interface FilterState {
  search: string;
  minPrice: string;
  maxPrice: string;
  minYear: string;
  maxYear: string;
  minKm: string;
  maxKm: string;
  yakit: string;
  vites: string;
  kasa_tipi: string;
  hasar_durumu: string;
  sortBy: string;
}

export const INITIAL_FILTERS: FilterState = {
  search: "",
  minPrice: "",
  maxPrice: "",
  minYear: "",
  maxYear: "",
  minKm: "",
  maxKm: "",
  yakit: "Tümü",
  vites: "Tümü",
  kasa_tipi: "Tümü",
  hasar_durumu: "Tümü",
  sortBy: "default",
};

interface Props {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  resultCount: number;
  isOpen: boolean;
  onToggle: () => void;
}

export default function FilterPanel({
  filters,
  onChange,
  onReset,
  resultCount,
  isOpen,
  onToggle,
}: Props) {
  const update = (key: keyof FilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const activeCount = [
    filters.search,
    filters.minPrice,
    filters.maxPrice,
    filters.minYear,
    filters.maxYear,
    filters.minKm,
    filters.maxKm,
    filters.yakit !== "Tümü" ? filters.yakit : "",
    filters.vites !== "Tümü" ? filters.vites : "",
    filters.kasa_tipi !== "Tümü" ? filters.kasa_tipi : "",
    filters.hasar_durumu !== "Tümü" ? filters.hasar_durumu : "",
  ].filter(Boolean).length;

  return (
    <div className="mb-5 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-sm font-semibold text-white hover:text-blue-400 transition cursor-pointer"
        >
          <span>Detaylı Filtrele (Sahibinden Tarzı)</span>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 text-[11px] rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/40">
              {activeCount} aktif
            </span>
          )}
          <span className="text-slate-400 text-xs">{isOpen ? "▲" : "▼"}</span>
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-400">
            <strong className="text-white">{resultCount}</strong> ilan listeleniyor
          </span>
          <select
            value={filters.sortBy}
            onChange={(e) => update("sortBy", e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200"
          >
            <option value="default">Sıralama: Varsayılan</option>
            <option value="price_asc">Fiyat: Ucuzdan Pahalıya</option>
            <option value="price_desc">Fiyat: Pahalıdan Ucuza</option>
            <option value="year_desc">Yıl: Yeniden Eskiye</option>
            <option value="km_asc">KM: Düşükten Yükseğe</option>
          </select>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500 hover:text-white transition cursor-pointer"
            >
              Temizle
            </button>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="col-span-2">
            <label className="text-slate-400 block mb-1">Marka / Model / Şehir Ara</label>
            <input
              type="text"
              placeholder="Örn: Honda Civic, Megane, İstanbul..."
              value={filters.search}
              onChange={(e) => update("search", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Yakıt Tipi</label>
            <select
              value={filters.yakit}
              onChange={(e) => update("yakit", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            >
              <option value="Tümü">Tümü</option>
              <option value="Benzin">Benzin</option>
              <option value="Dizel">Dizel</option>
              <option value="Benzin & LPG">Benzin & LPG</option>
              <option value="LPG">LPG</option>
              <option value="Hibrit">Hibrit</option>
              <option value="Elektrik">Elektrik</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Vites</label>
            <select
              value={filters.vites}
              onChange={(e) => update("vites", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            >
              <option value="Tümü">Tümü</option>
              <option value="Otomatik">Otomatik</option>
              <option value="Manuel">Manuel</option>
              <option value="Yarı Otomatik">Yarı Otomatik</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Min Fiyat (TL)</label>
            <input
              type="number"
              placeholder="Örn: 500000"
              value={filters.minPrice}
              onChange={(e) => update("minPrice", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Max Fiyat (TL)</label>
            <input
              type="number"
              placeholder="Örn: 1500000"
              value={filters.maxPrice}
              onChange={(e) => update("maxPrice", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Min Yıl</label>
            <input
              type="number"
              placeholder="Örn: 2015"
              value={filters.minYear}
              onChange={(e) => update("minYear", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Max Yıl</label>
            <input
              type="number"
              placeholder="Örn: 2025"
              value={filters.maxYear}
              onChange={(e) => update("maxYear", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Min KM</label>
            <input
              type="number"
              placeholder="Örn: 0"
              value={filters.minKm}
              onChange={(e) => update("minKm", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Max KM</label>
            <input
              type="number"
              placeholder="Örn: 150000"
              value={filters.maxKm}
              onChange={(e) => update("maxKm", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Kasa Tipi</label>
            <select
              value={filters.kasa_tipi}
              onChange={(e) => update("kasa_tipi", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            >
              <option value="Tümü">Tümü</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Hatchback">Hatchback</option>
              <option value="Station Wagon">Station Wagon</option>
              <option value="Coupe">Coupe</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Hasar Durumu</label>
            <select
              value={filters.hasar_durumu}
              onChange={(e) => update("hasar_durumu", e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
            >
              <option value="Tümü">Tümü</option>
              <option value="Hatasız">Hatasız</option>
              <option value="Boyalı">Boyalı</option>
              <option value="Lokal Boyalı">Lokal Boyalı</option>
              <option value="Değişenli">Değişenli</option>
              <option value="Ağır Hasar Kayıtlı">Ağır Hasar Kayıtlı</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
