"use client";
import React from "react";

export type PartStatus = "orijinal" | "boyali" | "lokal" | "degisen";

export interface DamageMap {
  [partKey: string]: PartStatus;
}

export const CAR_PARTS: { key: string; label: string }[] = [
  { key: "kaput", label: "Kaput" },
  { key: "tavan", label: "Tavan" },
  { key: "bagaj", label: "Bagaj" },
  { key: "sol_on_camurluk", label: "Sol Ön Çamurluk" },
  { key: "sol_on_kapi", label: "Sol Ön Kapı" },
  { key: "sol_arka_kapi", label: "Sol Arka Kapı" },
  { key: "sol_arka_camurluk", label: "Sol Arka Çamurluk" },
  { key: "sag_on_camurluk", label: "Sağ Ön Çamurluk" },
  { key: "sag_on_kapi", label: "Sağ Ön Kapı" },
  { key: "sag_arka_kapi", label: "Sağ Arka Kapı" },
  { key: "sag_arka_camurluk", label: "Sağ Arka Çamurluk" },
];

const STATUS_CYCLE: PartStatus[] = ["orijinal", "boyali", "lokal", "degisen"];

const STATUS_COLORS: Record<PartStatus, { fill: string; stroke: string; text: string; label: string }> = {
  orijinal: { fill: "#1e293b", stroke: "#475569", text: "text-slate-300", label: "Orijinal" },
  boyali: { fill: "#3b82f6", stroke: "#60a5fa", text: "text-blue-400", label: "Boyalı" },
  lokal: { fill: "#f59e0b", stroke: "#fbbf24", text: "text-amber-400", label: "Lokal Boyalı" },
  degisen: { fill: "#ef4444", stroke: "#f87171", text: "text-red-400", label: "Değişen" },
};

export function summarizeDamageMap(damageMap: DamageMap): string {
  const groups: Record<Exclude<PartStatus, "orijinal">, string[]> = {
    boyali: [],
    lokal: [],
    degisen: [],
  };

  for (const part of CAR_PARTS) {
    const st = damageMap[part.key] || "orijinal";
    if (st !== "orijinal") {
      groups[st].push(part.label);
    }
  }

  const partsText: string[] = [];
  if (groups.degisen.length > 0) partsText.push(`Değişen: ${groups.degisen.join(", ")}`);
  if (groups.boyali.length > 0) partsText.push(`Boyalı: ${groups.boyali.join(", ")}`);
  if (groups.lokal.length > 0) partsText.push(`Lokal Boyalı: ${groups.lokal.join(", ")}`);

  return partsText.length > 0 ? partsText.join(" | ") : "Değişen ve boyalı parça yok";
}

export function parseDamageTextToMap(text?: string): DamageMap {
  const map: DamageMap = {};
  if (!text) return map;
  const lower = text.toLowerCase();

  for (const part of CAR_PARTS) {
    const pl = part.label.toLowerCase();
    if (lower.includes(pl)) {
      if (lower.includes("değişen") && lower.indexOf(pl) > lower.indexOf("değişen")) {
        map[part.key] = "degisen";
      } else if (lower.includes("lokal") && lower.indexOf(pl) > lower.indexOf("lokal")) {
        map[part.key] = "lokal";
      } else {
        map[part.key] = "boyali";
      }
    }
  }
  return map;
}

interface Props {
  value: DamageMap;
  onChange?: (next: DamageMap) => void;
  readOnly?: boolean;
}

export default function CarDamageDiagram({ value, onChange, readOnly = false }: Props) {
  const handleToggle = (key: string) => {
    if (readOnly || !onChange) return;
    const current = value[key] || "orijinal";
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length];
    onChange({ ...value, [key]: next });
  };

  const getStyle = (key: string) => {
    const st = value[key] || "orijinal";
    return STATUS_COLORS[st];
  };

  return (
    <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px]">
        <span className="font-semibold text-slate-300">
          {readOnly ? "Kaporta / Ekspertiz Şeması" : "Parçalara tıklayarak durum seçin"}
        </span>
        <div className="flex items-center gap-3">
          {STATUS_CYCLE.map((st) => (
            <span key={st} className="flex items-center gap-1 text-slate-400">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm border"
                style={{ backgroundColor: STATUS_COLORS[st].fill, borderColor: STATUS_COLORS[st].stroke }}
              />
              {STATUS_COLORS[st].label}
            </span>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 380 200"
        className="w-full max-w-[420px] mx-auto select-none"
        role="img"
        aria-label="Araç kaporta ekspertiz şeması"
      >
        {/* Sol taraf (ust sira) */}
        <g onClick={() => handleToggle("sol_on_camurluk")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="35" y="18" width="75" height="34" rx="8" fill={getStyle("sol_on_camurluk").fill} stroke={getStyle("sol_on_camurluk").stroke} strokeWidth="2" />
          <text x="72" y="39" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sol Ön Çam.</text>
        </g>
        <g onClick={() => handleToggle("sol_on_kapi")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="114" y="18" width="74" height="34" rx="5" fill={getStyle("sol_on_kapi").fill} stroke={getStyle("sol_on_kapi").stroke} strokeWidth="2" />
          <text x="151" y="39" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sol Ön Kapı</text>
        </g>
        <g onClick={() => handleToggle("sol_arka_kapi")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="192" y="18" width="74" height="34" rx="5" fill={getStyle("sol_arka_kapi").fill} stroke={getStyle("sol_arka_kapi").stroke} strokeWidth="2" />
          <text x="229" y="39" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sol Arka Kapı</text>
        </g>
        <g onClick={() => handleToggle("sol_arka_camurluk")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="270" y="18" width="75" height="34" rx="8" fill={getStyle("sol_arka_camurluk").fill} stroke={getStyle("sol_arka_camurluk").stroke} strokeWidth="2" />
          <text x="307" y="39" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sol Arka Çam.</text>
        </g>

        {/* Orta govde: Kaput, Tavan, Bagaj */}
        <g onClick={() => handleToggle("kaput")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="25" y="62" width="98" height="76" rx="14" fill={getStyle("kaput").fill} stroke={getStyle("kaput").stroke} strokeWidth="2" />
          <text x="74" y="104" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">KAPUT</text>
        </g>
        <g onClick={() => handleToggle("tavan")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="129" y="62" width="122" height="76" rx="10" fill={getStyle("tavan").fill} stroke={getStyle("tavan").stroke} strokeWidth="2" />
          <text x="190" y="104" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">TAVAN</text>
        </g>
        <g onClick={() => handleToggle("bagaj")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="257" y="62" width="98" height="76" rx="14" fill={getStyle("bagaj").fill} stroke={getStyle("bagaj").stroke} strokeWidth="2" />
          <text x="306" y="104" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">BAGAJ</text>
        </g>

        {/* Sag taraf (alt sira) */}
        <g onClick={() => handleToggle("sag_on_camurluk")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="35" y="148" width="75" height="34" rx="8" fill={getStyle("sag_on_camurluk").fill} stroke={getStyle("sag_on_camurluk").stroke} strokeWidth="2" />
          <text x="72" y="169" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sağ Ön Çam.</text>
        </g>
        <g onClick={() => handleToggle("sag_on_kapi")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="114" y="148" width="74" height="34" rx="5" fill={getStyle("sag_on_kapi").fill} stroke={getStyle("sag_on_kapi").stroke} strokeWidth="2" />
          <text x="151" y="169" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sağ Ön Kapı</text>
        </g>
        <g onClick={() => handleToggle("sag_arka_kapi")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="192" y="148" width="74" height="34" rx="5" fill={getStyle("sag_arka_kapi").fill} stroke={getStyle("sag_arka_kapi").stroke} strokeWidth="2" />
          <text x="229" y="169" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sağ Arka Kapı</text>
        </g>
        <g onClick={() => handleToggle("sag_arka_camurluk")} className={readOnly ? "" : "cursor-pointer hover:opacity-85 transition"}>
          <rect x="270" y="148" width="75" height="34" rx="8" fill={getStyle("sag_arka_camurluk").fill} stroke={getStyle("sag_arka_camurluk").stroke} strokeWidth="2" />
          <text x="307" y="169" textAnchor="middle" fill="#e2e8f0" fontSize="9">Sağ Arka Çam.</text>
        </g>
      </svg>
    </div>
  );
}
