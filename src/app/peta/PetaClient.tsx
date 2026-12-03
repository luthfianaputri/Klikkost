"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import Header from "@/components/layout/header";
import MapCanvas from "@/components/map/MapCanvas";
import RoutePlannerPanel from "@/components/map/RoutePlannerPanel";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import { UNNES_MAP_CENTER } from "@/constants/map";
import {
  NEARBY_POI_RADIUS_METERS,
  useNearbyPois,
} from "@/hooks/useNearbyPois";
import { useRoutePlanner } from "@/hooks/useRoutePlanner";
import type { KostGenderType, KostListing } from "@/types";
import type { CampusLandmarkOption, PoiCategory } from "@/types/map";
import { formatKostAddress } from "@/utils/formatKostAddress";
import { formatRupiah } from "@/utils/formatRupiah";
import { sortKostListings } from "@/utils/kostHelpers";

type GenderFilter = "Semua" | KostGenderType;
type SortOption =
  | "Prioritas Verified"
  | "Harga Termurah"
  | "Harga Tertinggi"
  | "Jarak Terdekat";

const MAX_RENT_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Semua harga", value: null },
  { label: "≤ Rp 750rb", value: 750_000 },
  { label: "≤ Rp 1 jt", value: 1_000_000 },
  { label: "≤ Rp 1,5 jt", value: 1_500_000 },
];

const MAX_DISTANCE_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Semua jarak", value: null },
  { label: "≤ 500 m", value: 500 },
  { label: "≤ 1 km", value: 1_000 },
  { label: "≤ 1,5 km", value: 1_500 },
];

function parseNumericValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.,-]/g, "").replace(/,/g, ".");
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    const digitsOnly = Number(value.replace(/\D/g, ""));
    return Number.isFinite(digitsOnly) && digitsOnly >= 0 ? digitsOnly : null;
  }
  return null;
}

function getMonthlyRentValue(kost: KostListing): number {
  const rawKost = kost as unknown as Record<string, unknown>;
  const pricing = (rawKost.pricing ?? {}) as Record<string, unknown>;

  const candidates = [
    pricing.monthlyRent,
    pricing.monthly_rent,
    pricing.rent,
    pricing.price,
    pricing.amount,
    rawKost.monthlyRent,
    rawKost.monthly_rent,
    rawKost.price,
  ];

  for (const candidate of candidates) {
    const parsed = parseNumericValue(candidate);
    if (parsed !== null && parsed > 0) {
      return parsed < 5000 ? parsed * 1000 : parsed;
    }
  }

  return 0;
}

function getDistanceToUnnesMeters(kost: KostListing): number {
  const rawKost = kost as unknown as Record<string, unknown>;
  const candidates = [
    rawKost.distanceMeters,
    rawKost.distance_meters,
    rawKost.distanceToUnnes,
    rawKost.distance_to_unnes,
    rawKost.distance,
  ];

  for (const candidate of candidates) {
    const parsed = parseNumericValue(candidate);
    if (parsed !== null && parsed > 0) {
      return parsed < 50 ? Math.round(parsed * 1000) : Math.round(parsed);
    }
  }

  const lat = parseNumericValue(kost.coordinates?.lat);
  const lng = parseNumericValue(kost.coordinates?.lng);
  if (lat !== null && lng !== null && (lat !== 0 || lng !== 0)) {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const earthRadiusMeters = 6371_000;
    const dLat = toRad(UNNES_MAP_CENTER.lat - lat);
    const dLng = toRad(UNNES_MAP_CENTER.lng - lng);
    const haversineA =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) *
        Math.cos(toRad(UNNES_MAP_CENTER.lat)) *
        Math.sin(dLng / 2) ** 2;
    return Math.round(
      2 *
        earthRadiusMeters *
        Math.atan2(Math.sqrt(haversineA), Math.sqrt(1 - haversineA))
    );
  }

  return 0;
}

export default function PetaClient({
  kostData,
  landmarks,
  initialSelectedId,
}: {
  kostData: KostListing[];
  landmarks: CampusLandmarkOption[];
  initialSelectedId?: string;
}) {
  const safeKostData = Array.isArray(kostData) ? kostData : [];
  const safeLandmarks = Array.isArray(landmarks) ? landmarks : [];

  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>("Semua");
  const [maxRent, setMaxRent] = useState<number | null>(null);
  const [maxDistance, setMaxDistance] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("Prioritas Verified");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialSelectedId
  );
  const [hoveredId, setHoveredId] = useState<string>();
  const [sheetExpanded, setSheetExpanded] = useState(
    Boolean(initialSelectedId)
  );
  const [visiblePoiCategories, setVisiblePoiCategories] = useState<PoiCategory[]>(
    () => POI_CATEGORY_CONFIG.map(({ category }) => category)
  );

  const filteredKost = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = safeKostData.filter((kost) => {
      const faculties = Array.isArray(kost.nearestFaculties)
        ? kost.nearestFaculties
        : [];
      const matchesSearch =
        !keyword ||
        (kost.name ?? "").toLowerCase().includes(keyword) ||
        (kost.address ?? "").toLowerCase().includes(keyword) ||
        (kost.area ?? "").toLowerCase().includes(keyword) ||
        faculties.some((faculty) =>
          (faculty ?? "").toLowerCase().includes(keyword)
        );
      const matchesTier =
        !onlyVerified || kost.verificationTier === "VERIFIED";
      const matchesGender =
        genderFilter === "Semua" || kost.genderType === genderFilter;

      const rent = getMonthlyRentValue(kost);
      const matchesRent = maxRent === null || (rent > 0 && rent <= maxRent);

      const distanceMeters = getDistanceToUnnesMeters(kost);
      const matchesDistance =
        maxDistance === null || distanceMeters <= maxDistance;

      return (
        matchesSearch &&
        matchesTier &&
        matchesGender &&
        matchesRent &&
        matchesDistance
      );
    });

    if (sortBy === "Harga Termurah") {
      return [...list].sort(
        (a, b) => getMonthlyRentValue(a) - getMonthlyRentValue(b)
      );
    }
    if (sortBy === "Harga Tertinggi") {
      return [...list].sort(
        (a, b) => getMonthlyRentValue(b) - getMonthlyRentValue(a)
      );
    }
    if (sortBy === "Jarak Terdekat") {
      return [...list].sort(
        (a, b) => getDistanceToUnnesMeters(a) - getDistanceToUnnesMeters(b)
      );
    }

    return sortKostListings(list, "Prioritas Verified");
  }, [
    genderFilter,
    maxDistance,
    maxRent,
    onlyVerified,
    safeKostData,
    search,
    sortBy,
  ]);

  const selectedKost =
    safeKostData.find((kost) => kost.id === selectedId) ?? null;

  const isSelectedFilteredOut = Boolean(
    selectedKost && !filteredKost.some((kost) => kost.id === selectedKost.id)
  );

  const mapKosts = useMemo(() => {
    if (!selectedKost || !isSelectedFilteredOut) {
      return filteredKost;
    }
    return [selectedKost, ...filteredKost];
  }, [filteredKost, isSelectedFilteredOut, selectedKost]);

  const planner = useRoutePlanner(
    selectedKost ? selectedKost.coordinates : null,
    safeLandmarks
  );

  const { nearbyPois, poiLoading, poiError, retryPois } = useNearbyPois(
    selectedKost ? selectedKost.coordinates : null,
    NEARBY_POI_RADIUS_METERS,
    selectedKost?.slug
  );
  const hasApproximatePois = nearbyPois.some((poi) => poi.isApproximate);

  const activeFilterCount =
    (onlyVerified ? 1 : 0) +
    (genderFilter !== "Semua" ? 1 : 0) +
    (maxRent !== null ? 1 : 0) +
    (maxDistance !== null ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setOnlyVerified(false);
    setGenderFilter("Semua");
    setMaxRent(null);
    setMaxDistance(null);
  }

  function togglePoiCategory(category: PoiCategory) {
    setVisiblePoiCategories((current) =>
      current.includes(category)
        ? current.filter((value) => value !== category)
        : [...current, category]
    );
  }

  function handleSelectKost(id: string) {
    setSelectedId(id);
  }

  function handleClearSelection() {
    setSelectedId(undefined);
  }

  const filterPanelContent = (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyVerified(false)}
            aria-pressed={!onlyVerified}
            className={`min-h-8 rounded-full border px-3.5 text-xs font-semibold transition-all ${
              !onlyVerified
                ? "border-[#0F172A] bg-[#0F172A] text-white shadow-xs"
                : "border-slate-300/80 bg-slate-100/75 text-[#475569] ring-1 ring-inset ring-white/80 backdrop-blur-md hover:bg-white/85"
            }`}
          >
            Semua ({safeKostData.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyVerified(true)}
            aria-pressed={onlyVerified}
            className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3.5 text-xs font-semibold transition-all ${
              onlyVerified
                ? "border-[#047857]/60 bg-[#ECFDF5] text-[#047857] shadow-xs"
                : "border-slate-300/80 bg-slate-100/75 text-[#475569] ring-1 ring-inset ring-white/80 backdrop-blur-md hover:bg-white/85"
            }`}
          >
            <ShieldCheck size={13} />
            Verified Saja
          </button>
        </div>
        {(activeFilterCount > 0 || search) && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}
      </div>

      <div>
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
          Tipe Kost
        </p>
        <div className="flex flex-wrap gap-1.5">
          {(["Semua", "Putra", "Putri", "Campur"] as GenderFilter[]).map(
            (gender) => (
              <button
                key={gender}
                type="button"
                onClick={() => setGenderFilter(gender)}
                aria-pressed={genderFilter === gender}
                className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-all ${
                  genderFilter === gender
                    ? "border-[#047857]/60 bg-[#ECFDF5] text-[#047857] shadow-xs"
                    : "border-slate-300/80 bg-slate-100/75 text-[#475569] ring-1 ring-inset ring-white/80 backdrop-blur-md hover:bg-white/85"
                }`}
              >
                {gender}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Harga maksimal
          </span>
          <select
            value={maxRent === null ? "" : String(maxRent)}
            onChange={(event) => {
              const rawValue = event.target.value;
              setMaxRent(rawValue === "" ? null : Number(rawValue));
            }}
            className="h-9 w-full rounded-full border border-slate-300/80 bg-slate-100/75 px-3 text-xs font-medium text-[#0F172A] ring-1 ring-inset ring-white/80 backdrop-blur-md outline-none focus:border-[#047857]"
          >
            {MAX_RENT_OPTIONS.map((option) => (
              <option
                key={option.label}
                value={option.value === null ? "" : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Jarak ke UNNES
          </span>
          <select
            value={maxDistance === null ? "" : String(maxDistance)}
            onChange={(event) => {
              const rawValue = event.target.value;
              setMaxDistance(rawValue === "" ? null : Number(rawValue));
            }}
            className="h-9 w-full rounded-full border border-slate-300/80 bg-slate-100/75 px-3 text-xs font-medium text-[#0F172A] ring-1 ring-inset ring-white/80 backdrop-blur-md outline-none focus:border-[#047857]"
          >
            {MAX_DISTANCE_OPTIONS.map((option) => (
              <option
                key={option.label}
                value={option.value === null ? "" : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Tempat Sekitar (radius {NEARBY_POI_RADIUS_METERS} m)
          </p>
          {!selectedKost && (
            <span className="text-[11px] text-[#64748B]">
              Pilih kost untuk melihat
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {POI_CATEGORY_CONFIG.map(({ category, label, color, icon: Icon }) => {
            const enabled = visiblePoiCategories.includes(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => togglePoiCategory(category)}
                aria-pressed={enabled}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold backdrop-blur-md transition-all ${
                  enabled
                    ? "border-slate-300/85 bg-slate-100/80 text-[#0F172A] ring-1 ring-inset ring-white/80"
                    : "border-slate-200/70 bg-white/45 text-[#94A3B8]"
                }`}
              >
                <Icon size={13} color={enabled ? color : "currentColor"} />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const routeViewportKey = selectedKost
    ? `${selectedKost.id}:${planner.destinationId}:${planner.originMode}:${planner.mode}`
    : undefined;

  return (
    <main className="bg-gradient-to-br from-[#ECFDF5]/80 via-slate-100/85 to-[#D1FAE5]/70">
      <Header />
      <div className="relative h-[calc(100dvh-64px-64px)] min-h-[500px] overflow-hidden md:h-[calc(100dvh-64px)] lg:grid lg:grid-cols-[minmax(520px,1.15fr)_1fr]">
        <div className="absolute inset-0 z-0 lg:static lg:col-start-2 lg:row-start-1">
          <MapCanvas
            kosts={selectedKost ? [selectedKost] : mapKosts}
            selectedId={selectedId}
            highlightedId={hoveredId}
            onSelect={handleSelectKost}
            routePositions={planner.route?.positions}
            isFallbackRoute={planner.route?.isFallback}
            routeMode={planner.mode}
            routeViewportKey={routeViewportKey}
            destination={planner.selectedLandmark}
            pois={nearbyPois}
            visiblePoiCategories={visiblePoiCategories}
            poiRadiusMeters={NEARBY_POI_RADIUS_METERS}
            userLocation={planner.userLocation}
            legendPlacement="below-filters"
          />
        </div>

        {/* COMPACT MOBILE SEARCH & FILTER TRIGGER */}
        <div className="absolute inset-x-3 top-3 z-20 lg:hidden">
          <div className="flex items-center gap-2">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-300/85 bg-slate-100/80 px-3.5 ring-1 ring-inset ring-white/85 shadow-md backdrop-blur-xl transition-all focus-within:border-[#047857] focus-within:bg-white/90 focus-within:ring-2 focus-within:ring-[#047857]/20">
              <Search size={16} className="shrink-0 text-[#475569]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama kost, area, atau fak..."
                aria-label="Cari kost"
                className="w-full min-w-0 appearance-none !border-0 bg-transparent text-sm text-[#0F172A] !outline-none !ring-0 placeholder:text-[#64748B] focus:!outline-none focus-visible:!outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-md backdrop-blur-xl transition-all ${
                filtersOpen || activeFilterCount > 0
                  ? "border-[#047857]/60 bg-[#ECFDF5]/90 text-[#047857]"
                  : "border-slate-300/85 bg-slate-100/80 text-[#0F172A] ring-1 ring-inset ring-white/85 hover:bg-white/90"
              }`}
            >
              <SlidersHorizontal size={15} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#047857] px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {filtersOpen && (
            <div className="mt-2 max-h-[60dvh] overflow-y-auto rounded-[24px] border border-slate-300/80 bg-slate-100/85 p-4 ring-1 ring-inset ring-white/85 shadow-xl backdrop-blur-xl">
              {filterPanelContent}
              <div className="mt-4 flex justify-end border-t border-slate-200/80 pt-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="inline-flex min-h-9 items-center rounded-full bg-[#047857] px-4 text-xs font-bold text-white shadow-sm"
                >
                  Tampilkan {filteredKost.length} kost
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR / CATALOG GRID (DESKTOP) / BOTTOM SHEET (MOBILE) */}
        <aside
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-[28px] border border-slate-300/75 bg-gradient-to-b from-slate-100/75 via-white/65 to-[#ECFDF5]/60 shadow-xl backdrop-blur-xl lg:static lg:col-start-1 lg:row-start-1 lg:max-h-none lg:rounded-none lg:border-0 lg:border-r lg:border-slate-300/75 lg:shadow-none ${
            sheetExpanded ? "max-h-[72%]" : "max-h-[40%]"
          }`}
        >
          {/* DESKTOP HEADER */}
          <div className="hidden border-b border-slate-200/85 bg-slate-100/70 px-5 py-4 backdrop-blur-xl lg:block">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                  Peta Direktori UNNES
                </p>
                <h1 className="mt-0.5 font-heading text-xl font-bold text-[#0F172A]">
                  Jelajahi Kost di Peta
                </h1>
                <p className="mt-0.5 text-xs tabular-nums text-[#64748B]">
                  {filteredKost.length} kost ditampilkan · Verified
                  diprioritaskan
                </p>
              </div>

              <label className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <span>Urutkan:</span>
                <select
                  value={sortBy}
                  onChange={(event) =>
                    setSortBy(event.target.value as SortOption)
                  }
                  className="rounded-full border border-slate-300/85 bg-slate-100/85 px-3.5 py-1 font-semibold text-[#0F172A] shadow-2xs backdrop-blur-md transition-all outline-none focus:border-[#047857] focus:bg-white/95 focus:ring-2 focus:ring-[#047857]/25"
                >
                  <option value="Prioritas Verified">Verified</option>
                  <option value="Harga Termurah">Termurah</option>
                  <option value="Harga Tertinggi">Termahal</option>
                  <option value="Jarak Terdekat">Terdekat</option>
                </select>
              </label>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <label className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-300/85 bg-slate-100/80 px-3.5 ring-1 ring-inset ring-white/85 shadow-xs backdrop-blur-md transition-all focus-within:border-[#047857] focus-within:bg-white/90 focus-within:ring-2 focus-within:ring-[#047857]/20">
                <Search size={15} className="shrink-0 text-[#475569]" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama kost, area, atau fak..."
                  aria-label="Cari kost"
                  className="w-full min-w-0 appearance-none !border-0 bg-transparent text-xs text-[#0F172A] !outline-none !ring-0 placeholder:text-[#64748B] focus:!outline-none focus-visible:!outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold backdrop-blur-md transition-all ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-[#047857]/60 bg-[#ECFDF5] text-[#047857] shadow-xs"
                    : "border-slate-300/85 bg-slate-100/80 text-[#334155] ring-1 ring-inset ring-white/85 hover:border-[#047857]/50 hover:bg-white/90"
                }`}
              >
                <SlidersHorizontal size={14} />
                Filter
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#047857] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
            {filtersOpen && (
              <div className="mt-3 rounded-[22px] border border-slate-300/80 bg-slate-100/75 p-3.5 ring-1 ring-inset ring-white/80 backdrop-blur-md">
                {filterPanelContent}
              </div>
            )}
          </div>

          {/* MOBILE SHEET HANDLE */}
          <div className="relative flex shrink-0 items-center justify-between border-b border-slate-200/85 bg-slate-100/75 px-4 pb-2.5 pt-8 backdrop-blur-xl lg:hidden">
            <button
              type="button"
              onClick={() => setSheetExpanded((expanded) => !expanded)}
              aria-expanded={sheetExpanded}
              aria-label={
                sheetExpanded ? "Perkecil daftar kost" : "Perbesar daftar kost"
              }
              className="absolute left-1/2 top-0 flex h-9 w-16 -translate-x-1/2 items-start justify-center pt-2"
            >
              <span className="h-1 w-10 rounded-full bg-slate-400/80" />
            </button>
            <p className="text-sm font-bold tabular-nums text-[#0F172A]">
              {selectedKost
                ? selectedKost.name
                : `${filteredKost.length} kost di peta`}
            </p>
            <div className="flex items-center gap-2">
              {selectedKost ? (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  aria-label="Batalkan pilihan kost"
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-slate-300/85 bg-slate-100/80 px-3 text-xs font-semibold text-[#475569] ring-1 ring-inset ring-white/80 backdrop-blur-md"
                >
                  <X size={13} /> Tutup
                </button>
              ) : (
                <MapPin size={16} className="text-[#047857]" />
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {selectedKost && (
              <div className="mb-4 space-y-3 rounded-[24px] border border-slate-300/80 bg-slate-100/75 p-3.5 ring-1 ring-inset ring-white/85 shadow-sm backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2 rounded-full border border-[#047857]/35 bg-[#ECFDF5]/90 px-3.5 py-2 backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#047857]">
                      Kost dipilih: {selectedKost.name}
                    </p>
                    <p className="text-[11px] text-[#065F46]">
                      {poiLoading
                        ? "Mencari tempat sekitar..."
                        : poiError
                          ? hasApproximatePois
                            ? "Data asli gagal dimuat; lokasi contoh ditampilkan."
                            : "Tempat sekitar gagal dimuat."
                          : `${nearbyPois.length} tempat sekitar dalam radius ${NEARBY_POI_RADIUS_METERS} m${hasApproximatePois ? " · termasuk lokasi contoh" : ""}`}
                      {isSelectedFilteredOut && " · Di luar filter aktif"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {poiError && (
                      <button
                        type="button"
                        onClick={retryPois}
                        aria-label="Muat ulang tempat sekitar"
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-slate-300/80 bg-white/85 px-3 text-[11px] font-semibold text-amber-800 backdrop-blur-md"
                      >
                        <RefreshCw size={11} /> Muat ulang
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      aria-label="Batalkan pilihan kost"
                      className="hidden min-h-8 items-center gap-1 rounded-full border border-slate-300/80 bg-white/85 px-3 text-xs font-semibold text-[#475569] backdrop-blur-md hover:text-[#0F172A] lg:inline-flex"
                    >
                      <X size={13} /> Tutup
                    </button>
                  </div>
                </div>

                <RoutePlannerPanel
                  kostName={selectedKost.name}
                  landmarks={safeLandmarks}
                  planner={planner}
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredKost.map((kost) => {
                const isVerified = kost.verificationTier === "VERIFIED";
                const isActive = selectedId === kost.id || hoveredId === kost.id;
                const photos = Array.isArray(kost.photos) ? kost.photos : [];
                const facilities = Array.isArray(
                  (kost as { facilities?: unknown }).facilities
                )
                  ? ((kost as { facilities?: string[] }).facilities ?? [])
                  : [];
                const faculties = Array.isArray(kost.nearestFaculties)
                  ? kost.nearestFaculties
                  : [];
                const photoCount = photos.length || 1;
                const topFacility = facilities[0] ?? "Fasilitas lengkap";
                const topFaculty = faculties[0] ?? kost.area ?? "UNNES";
                const kostTitle = kost.name ?? "Kost";
                const distanceMeters = getDistanceToUnnesMeters(kost);
                const monthlyRent = getMonthlyRentValue(kost);

                return (
                  <article
                    key={kost.id}
                    onMouseEnter={() => setHoveredId(kost.id)}
                    onMouseLeave={() => setHoveredId(undefined)}
                    onClick={() => handleSelectKost(kost.id)}
                    className={`group flex cursor-pointer flex-col overflow-hidden rounded-[28px] border bg-white/75 p-2 ring-1 ring-inset ring-white/85 shadow-sm backdrop-blur-xl transition-all ${
                      isActive
                        ? "border-[#047857] bg-white/90 ring-2 ring-[#047857]/25"
                        : "border-slate-300/80 hover:border-[#047857]/55 hover:bg-white/85 hover:shadow-md"
                    }`}
                  >
                    {/* FOTO MEMBULAT + PILL JUMLAH FOTO + PILL IDENTITAS GLASS */}
                    <div className="relative h-40 w-full overflow-hidden rounded-[22px] bg-slate-200/70">
                      {photos[0]?.url ? (
                        <Image
                          src={photos[0].url}
                          alt={kostTitle}
                          width={360}
                          height={200}
                          unoptimized
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="h-full w-full bg-slate-200/70" />
                      )}

                      <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/75 bg-[#0F172A]/60 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-md">
                        <Building2 size={11} />
                        {photoCount}
                      </span>

                      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2 rounded-full border border-slate-200/90 bg-slate-100/80 px-2.5 py-1.5 ring-1 ring-inset ring-white/90 shadow-sm backdrop-blur-xl">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#047857]/35 bg-[#ECFDF5] text-xs font-bold text-[#047857]">
                          {kostTitle.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 pr-1">
                          <p className="flex items-center gap-1 truncate text-xs font-bold text-[#0F172A]">
                            <span className="truncate">{kostTitle}</span>
                            {isVerified && (
                              <ShieldCheck
                                size={12}
                                className="shrink-0 text-[#047857]"
                              />
                            )}
                          </p>
                          <p className="truncate text-[11px] text-[#475569]">
                            Dekat {topFaculty}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* DETAIL KARTU */}
                    <div className="flex flex-1 flex-col justify-between px-2.5 pb-2 pt-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs backdrop-blur-md ${
                              isVerified
                                ? "border-[#047857]/40 bg-[#ECFDF5]/90 text-[#047857]"
                                : "border-slate-300/85 bg-slate-100/85 text-[#334155]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isVerified ? "bg-[#047857]" : "bg-[#64748B]"
                              }`}
                            />
                            {isVerified
                              ? `Verified · ${kost.genderType ?? "Kost"}`
                              : `Reguler · ${kost.genderType ?? "Kost"}`}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {kost.rating !== undefined && (
                              <span className="inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums text-[#0F172A]">
                                <Star
                                  size={12}
                                  className="fill-[#D97706] text-[#D97706]"
                                />
                                {kost.rating.toFixed(1)}
                              </span>
                            )}
                            <Link
                              href={`/kost/${kost.slug}`}
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`Lihat detail ${kostTitle}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/85 bg-slate-100/85 text-[#334155] ring-1 ring-inset ring-white/85 shadow-2xs backdrop-blur-md transition-all hover:border-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857]"
                            >
                              <ArrowUpRight size={14} />
                            </Link>
                          </div>
                        </div>

                        <p className="mt-2 font-heading text-lg font-bold tabular-nums text-[#0F172A]">
                          {formatRupiah(monthlyRent)}
                          <span className="ml-1 text-xs font-normal text-[#64748B]">
                            /bln
                          </span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#475569]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <MapPin size={12} className="text-[#047857]" />
                            {distanceMeters} m
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} className="text-[#64748B]" />
                            {kost.genderType ?? "Campur"}
                          </span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <Sparkles size={12} className="text-[#64748B]" />
                            <span className="truncate">{topFacility}</span>
                          </span>
                        </div>
                      </div>

                      <p className="mt-2 truncate text-[11px] text-[#64748B]">
                        {formatKostAddress(kost.address ?? "")}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredKost.length === 0 && (
              <div className="rounded-[28px] border border-slate-300/80 bg-slate-100/80 px-5 py-10 text-center ring-1 ring-inset ring-white/85 shadow-sm backdrop-blur-xl">
                <p className="text-sm text-[#64748B]">
                  Tidak ada kost yang cocok dengan filter saat ini.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-300/85 bg-white/80 px-3.5 text-xs font-semibold text-[#047857] backdrop-blur-md"
                  >
                    <RotateCcw size={13} /> Reset Filter
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="hidden border-t border-slate-200/85 bg-slate-100/75 px-5 py-2.5 text-xs text-[#64748B] backdrop-blur-xl lg:block">
            Peta © OpenStreetMap contributors
          </p>
        </aside>
      </div>
    </main>
  );
}