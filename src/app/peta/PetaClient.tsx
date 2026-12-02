"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import Header from "@/components/layout/header";
import MapCanvas from "@/components/map/MapCanvas";
import RoutePlannerPanel from "@/components/map/RoutePlannerPanel";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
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

export default function PetaClient({
  kostData,
  landmarks,
  initialSelectedId,
}: {
  kostData: KostListing[];
  landmarks: CampusLandmarkOption[];
  initialSelectedId?: string;
}) {
  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>("Semua");
  const [maxRent, setMaxRent] = useState<number | null>(null);
  const [maxDistance, setMaxDistance] = useState<number | null>(null);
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
    const list = kostData.filter((kost) => {
      const matchesSearch =
        !keyword ||
        kost.name.toLowerCase().includes(keyword) ||
        kost.address.toLowerCase().includes(keyword) ||
        kost.area.toLowerCase().includes(keyword) ||
        kost.nearestFaculties.some((faculty) =>
          faculty.toLowerCase().includes(keyword)
        );
      const matchesTier =
        !onlyVerified || kost.verificationTier === "VERIFIED";
      const matchesGender =
        genderFilter === "Semua" || kost.genderType === genderFilter;
      const matchesRent =
        maxRent === null || kost.pricing.monthlyRent <= maxRent;
      const matchesDistance =
        maxDistance === null || kost.distanceMeters <= maxDistance;

      return (
        matchesSearch &&
        matchesTier &&
        matchesGender &&
        matchesRent &&
        matchesDistance
      );
    });
    return sortKostListings(list, "Prioritas Verified");
  }, [genderFilter, kostData, maxDistance, maxRent, onlyVerified, search]);

  const selectedKost =
    kostData.find((kost) => kost.id === selectedId) ?? null;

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
    landmarks
  );

  const { nearbyPois, poiLoading, poiError, retryPois } = useNearbyPois(
    selectedKost ? selectedKost.coordinates : null,
    NEARBY_POI_RADIUS_METERS
  );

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
            className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
              !onlyVerified
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-[#E2E8F0] bg-white text-[#475569]"
            }`}
          >
            Semua ({kostData.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyVerified(true)}
            aria-pressed={onlyVerified}
            className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
              onlyVerified
                ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                : "border-[#E2E8F0] bg-white text-[#475569]"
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
                className={`min-h-8 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                  genderFilter === gender
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8F0] bg-white text-[#475569]"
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
            value={maxRent ?? ""}
            onChange={(event) =>
              setMaxRent(event.target.value ? Number(event.target.value) : null)
            }
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#0F172A] outline-none focus:border-[#047857]"
          >
            {MAX_RENT_OPTIONS.map((option) => (
              <option key={option.label} value={option.value ?? ""}>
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
            value={maxDistance ?? ""}
            onChange={(event) =>
              setMaxDistance(
                event.target.value ? Number(event.target.value) : null
              )
            }
            className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#0F172A] outline-none focus:border-[#047857]"
          >
            {MAX_DISTANCE_OPTIONS.map((option) => (
              <option key={option.label} value={option.value ?? ""}>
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
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                  enabled
                    ? "border-[#E2E8F0] bg-white text-[#0F172A]"
                    : "border-[#E2E8F0] bg-slate-100 text-[#94A3B8]"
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
    <main className="bg-[#F8FAFC]">
      <Header />
      <div className="relative h-[calc(100dvh-64px-64px)] min-h-[500px] overflow-hidden md:h-[calc(100dvh-64px)] lg:grid lg:grid-cols-[420px_1fr]">
        <div className="absolute inset-0 z-0 lg:static lg:col-start-2 lg:row-start-1">
          <MapCanvas
            kosts={mapKosts}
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
            <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white/95 px-3 shadow-md backdrop-blur-xs focus-within:ring-2 focus-within:ring-[#047857]">
              <Search size={16} className="shrink-0 text-[#64748B]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari kost, area, fakultas..."
                aria-label="Cari kost"
                className="w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#64748B]"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-md backdrop-blur-xs ${
                filtersOpen || activeFilterCount > 0
                  ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                  : "border-[#E2E8F0] bg-white/95 text-[#0F172A]"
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
            <div className="mt-2 max-h-[60dvh] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl">
              {filterPanelContent}
              <div className="mt-4 flex justify-end border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="inline-flex min-h-9 items-center rounded-xl bg-[#047857] px-4 text-xs font-bold text-white"
                >
                  Tampilkan {filteredKost.length} kost
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR (DESKTOP) / BOTTOM SHEET (MOBILE) */}
        <aside
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-white shadow-lg lg:static lg:col-start-1 lg:row-start-1 lg:max-h-none lg:rounded-none lg:border-0 lg:border-r lg:border-[#E2E8F0] lg:shadow-none ${
            sheetExpanded ? "max-h-[72%]" : "max-h-[40%]"
          }`}
        >
          {/* DESKTOP HEADER */}
          <div className="hidden border-b border-[#E2E8F0] p-5 lg:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Peta Direktori UNNES
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold text-[#0F172A]">
              Jelajahi Kost di Peta
            </h1>
            <p className="mt-1 text-xs tabular-nums text-[#64748B]">
              {filteredKost.length} kost ditampilkan · Verified diprioritaskan
            </p>
            <div className="mt-3 flex items-center gap-2">
              <label className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 shadow-xs focus-within:ring-2 focus-within:ring-[#047857]">
                <Search size={16} className="shrink-0 text-[#64748B]" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama kost, area, atau fakultas..."
                  aria-label="Cari kost"
                  className="w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#64748B]"
                />
              </label>
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-label={`Filter kost${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ""}`}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#047857]"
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
              <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                {filterPanelContent}
              </div>
            )}
          </div>

          {/* MOBILE SHEET HANDLE */}
          <div className="relative flex shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4 pb-2.5 pt-8 lg:hidden">
            <button
              type="button"
              onClick={() => setSheetExpanded((expanded) => !expanded)}
              aria-expanded={sheetExpanded}
              aria-label={
                sheetExpanded ? "Perkecil daftar kost" : "Perbesar daftar kost"
              }
              className="absolute left-1/2 top-0 flex h-9 w-16 -translate-x-1/2 items-start justify-center pt-2"
            >
              <span className="h-1 w-10 rounded-full bg-slate-300" />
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
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#475569]"
                >
                  <X size={13} /> Tutup
                </button>
              ) : (
                <MapPin size={16} className="text-[#047857]" />
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-[#E2E8F0] overflow-y-auto">
            {selectedKost && (
              <div className="space-y-3 bg-[#F8FAFC] p-3">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#047857]">
                      Kost dipilih: {selectedKost.name}
                    </p>
                    <p className="text-[11px] text-[#065F46]">
                      {poiLoading
                        ? "Mencari tempat sekitar..."
                        : poiError
                          ? "Tempat sekitar gagal dimuat."
                          : `${nearbyPois.length} tempat sekitar dalam radius ${NEARBY_POI_RADIUS_METERS} m`}
                      {isSelectedFilteredOut && " · Di luar filter aktif"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {poiError && (
                      <button
                        type="button"
                        onClick={retryPois}
                        aria-label="Muat ulang tempat sekitar"
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-amber-800 shadow-xs"
                      >
                        <RefreshCw size={11} /> Muat ulang
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearSelection}
                      aria-label="Batalkan pilihan kost"
                      className="hidden min-h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-[#475569] shadow-xs hover:text-[#0F172A] lg:inline-flex"
                    >
                      <X size={13} /> Tutup
                    </button>
                  </div>
                </div>

                <RoutePlannerPanel
                  kostName={selectedKost.name}
                  landmarks={landmarks}
                  planner={planner}
                />
              </div>
            )}

            {filteredKost.map((kost) => {
              const isVerified = kost.verificationTier === "VERIFIED";
              return (
                <article
                  key={kost.id}
                  onMouseEnter={() => setHoveredId(kost.id)}
                  onMouseLeave={() => setHoveredId(undefined)}
                  className={`flex items-center gap-3 p-4 transition-colors ${
                    selectedId === kost.id || hoveredId === kost.id
                      ? "bg-[#ECFDF5]/70"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectKost(kost.id)}
                    aria-pressed={selectedId === kost.id}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    {kost.photos[0] ? (
                      <Image
                        src={kost.photos[0].url}
                        alt={kost.name}
                        width={80}
                        height={64}
                        unoptimized
                        loading="lazy"
                        className="h-16 w-20 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="h-16 w-20 shrink-0 rounded-xl bg-slate-100" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                            <ShieldCheck size={11} />
                            Verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                            Reguler
                          </span>
                        )}
                        <span className="text-[10px] font-medium text-[#64748B]">
                          {kost.genderType}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-heading text-sm font-bold text-[#0F172A]">
                        {kost.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-[#64748B]">
                        {kost.distanceMeters} m · {formatKostAddress(kost.address)}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-xs">
                        {kost.rating !== undefined && (
                          <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-[#0F172A]">
                            <Star
                              size={12}
                              className="fill-[#D97706] text-[#D97706]"
                            />
                            {kost.rating.toFixed(1)}
                          </span>
                        )}
                        <span className="font-heading font-bold tabular-nums text-[#0F172A]">
                          {formatRupiah(kost.pricing.monthlyRent)}/bln
                        </span>
                      </div>
                    </div>
                  </button>
                  <Link
                    href={`/kost/${kost.slug}`}
                    aria-label={`Lihat detail ${kost.name}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:border-[#047857] hover:text-[#047857]"
                  >
                    <ArrowUpRight size={17} />
                  </Link>
                </article>
              );
            })}
            {filteredKost.length === 0 && (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-[#64748B]">
                  Tidak ada kost yang cocok dengan filter saat ini.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#047857]"
                  >
                    <RotateCcw size={13} /> Reset Filter
                  </button>
                )}
              </div>
            )}
          </div>
          <p className="hidden border-t border-[#E2E8F0] px-5 py-3 text-xs text-[#64748B] lg:block">
            Peta © OpenStreetMap contributors
          </p>
        </aside>
      </div>
    </main>
  );
}
