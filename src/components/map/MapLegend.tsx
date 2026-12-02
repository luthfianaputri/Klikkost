"use client";

import { MapPinned } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TravelMode } from "@/app/api/route/routeHelpers";
import type { PoiCategory } from "@/types/map";
import { POI_CATEGORY_CONFIG } from "./poiCategories";

interface MapLegendProps {
  hasRegularKosts: boolean;
  hasVerifiedKosts: boolean;
  hasClusters: boolean;
  hasDestination: boolean;
  hasRoute: boolean;
  hasFallbackRoute?: boolean;
  routeMode?: TravelMode;
  hasUserLocation: boolean;
  poiCategoriesInView: PoiCategory[];
  hasPoiSelection: boolean;
  hasSelectedKost: boolean;
  placement: "top" | "below-filters";
}

interface LegendEntry {
  label: string;
  color: string;
  borderColor?: string;
  icon?: LucideIcon;
  symbol?: "dot" | "line" | "dashed-line" | "pill";
  pillText?: string;
  pillClassName?: string;
}

export default function MapLegend({
  hasRegularKosts,
  hasVerifiedKosts,
  hasClusters,
  hasDestination,
  hasRoute,
  hasFallbackRoute = false,
  routeMode = "foot",
  hasUserLocation,
  poiCategoriesInView,
  hasPoiSelection,
  hasSelectedKost,
  placement,
}: MapLegendProps) {
  const entries: LegendEntry[] = [
    ...(hasRegularKosts
      ? [
          {
            label: "Kost reguler",
            color: "#0F172A",
            symbol: "pill" as const,
            pillText: "Rp",
            pillClassName: "border border-[#E2E8F0] bg-white text-[#0F172A]",
          },
        ]
      : []),
    ...(hasVerifiedKosts
      ? [
          {
            label: "Kost Verified",
            color: "#047857",
            symbol: "pill" as const,
            pillText: "✓ Rp",
            pillClassName:
              "border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
          },
        ]
      : []),
    ...(hasSelectedKost
      ? [
          {
            label: "Kost dipilih",
            color: "#0F172A",
            symbol: "pill" as const,
            pillText: "Rp",
            pillClassName:
              "border border-[#0F172A] bg-[#0F172A] text-white",
          },
        ]
      : []),
    ...(hasClusters
      ? [
          {
            label: "Kelompok kost (klik untuk zoom)",
            color: "#0F172A",
            symbol: "pill" as const,
            pillText: "2+",
            pillClassName:
              "border-2 border-[#047857] bg-[#0F172A] text-white",
          },
        ]
      : []),
    {
      label: "UNNES",
      color: "#D97706",
      borderColor: "#0F172A",
      symbol: "dot",
    },
    ...(hasDestination
      ? [
          {
            label: "Tujuan kampus",
            color: "#047857",
            borderColor: "#047857",
            symbol: "dot" as const,
          },
        ]
      : []),
    ...(hasRoute
      ? [
          hasFallbackRoute
            ? {
                label: "Estimasi rute",
                color: "#D97706",
                symbol: "dashed-line" as const,
              }
            : routeMode === "foot"
              ? {
                  label: "Rute jalan kaki",
                  color: "#047857",
                  symbol: "dashed-line" as const,
                }
              : {
                  label: "Rute motor",
                  color: "#047857",
                  symbol: "line" as const,
                },
        ]
      : []),
    ...(hasUserLocation
      ? [
          {
            label: "Lokasi saya",
            color: "#3B82F6",
            borderColor: "#1D4ED8",
            symbol: "dot" as const,
          },
        ]
      : []),
    ...(hasSelectedKost
      ? POI_CATEGORY_CONFIG.filter(({ category }) =>
          poiCategoriesInView.includes(category)
        ).map(({ label, color, icon }) => ({
          label,
          color,
          icon,
        }))
      : []),
  ];

  return (
    <details
      className={`pointer-events-auto absolute right-3 z-20 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#E2E8F0] bg-white/95 text-[#0F172A] shadow-md backdrop-blur-xs ${
        placement === "below-filters" ? "top-17 lg:top-3" : "top-3"
      }`}
    >
      <summary className="flex min-h-10 list-none cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-xs font-semibold">
        <span className="inline-flex items-center gap-2">
          <MapPinned size={15} className="text-[#047857]" aria-hidden="true" />
          Legenda peta
        </span>
        <span className="tabular-nums text-[#64748B]" aria-hidden="true">
          {entries.length}
        </span>
      </summary>
      <ul className="max-h-56 space-y-2 overflow-y-auto border-t border-[#E2E8F0] px-3 py-2.5 text-xs">
        {entries.map((entry) => {
          const Icon = entry.icon;
          return (
            <li
              key={entry.label}
              className="flex min-h-5 items-center gap-2.5 text-[#475569]"
            >
              <span
                className="flex w-8 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                {Icon ? (
                  <Icon size={15} color={entry.color} />
                ) : entry.symbol === "pill" ? (
                  <span
                    className={`inline-flex min-w-8 items-center justify-center rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none tabular-nums shadow-2xs ${entry.pillClassName ?? ""}`}
                  >
                    {entry.pillText}
                  </span>
                ) : entry.symbol === "dashed-line" ? (
                  <span
                    className="h-0 w-5 border-t-2 border-dashed"
                    style={{ borderColor: entry.color }}
                  />
                ) : entry.symbol === "line" ? (
                  <span
                    className="h-0.5 w-5 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                ) : (
                  <span
                    className="size-3 rounded-full border"
                    style={{
                      backgroundColor: entry.color,
                      borderColor: entry.borderColor ?? entry.color,
                    }}
                  />
                )}
              </span>
              {entry.label}
            </li>
          );
        })}
        {!hasSelectedKost && hasPoiSelection && (
          <li className="border-t border-[#E2E8F0] pt-2 text-[#64748B]">
            Pilih kost untuk melihat tempat sekitar terdekat.
          </li>
        )}
      </ul>
    </details>
  );
}
