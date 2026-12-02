"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import Header from "@/components/layout/header";
import MapCanvas from "@/components/map/MapCanvas";
import RoutePlannerPanel from "@/components/map/RoutePlannerPanel";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import { useRoutePlanner } from "@/hooks/useRoutePlanner";
import type { KostListing } from "@/types";
import type {
  CampusLandmarkOption,
  MapPoi,
  PoiCategory,
} from "@/types/map";
import { formatRupiah } from "@/utils/formatRupiah";
import { formatKostAddress } from "@/utils/formatKostAddress";
import { sortKostListings } from "@/utils/kostHelpers";

function isMapPoi(value: unknown): value is MapPoi {
  if (typeof value !== "object" || value === null) return false;
  const poi = value as Record<string, unknown>;
  return (
    typeof poi.id === "string" &&
    typeof poi.name === "string" &&
    typeof poi.lat === "number" &&
    Number.isFinite(poi.lat) &&
    typeof poi.lng === "number" &&
    Number.isFinite(poi.lng) &&
    POI_CATEGORY_CONFIG.some((category) => category.category === poi.category)
  );
}

export default function PetaClient({
  kostData,
  landmarks,
}: {
  kostData: KostListing[];
  landmarks: CampusLandmarkOption[];
}) {
  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [hoveredId, setHoveredId] = useState<string>();
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [visiblePoiCategories, setVisiblePoiCategories] = useState<PoiCategory[]>(
    () => POI_CATEGORY_CONFIG.map(({ category }) => category)
  );
  const [pois, setPois] = useState<MapPoi[]>([]);
  const [poiError, setPoiError] = useState(false);
  const [poiLoading, setPoiLoading] = useState(true);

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
      return matchesSearch && matchesTier;
    });
    return sortKostListings(list, "Prioritas Verified");
  }, [search, onlyVerified, kostData]);

  const selectedKost = kostData.find((kost) => kost.id === selectedId) ?? null;
  const planner = useRoutePlanner(
    selectedKost ? selectedKost.coordinates : null,
    landmarks
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/poi", { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("Data tempat sekitar belum tersedia.");
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("pois" in payload) ||
          !Array.isArray(payload.pois) ||
          !payload.pois.every(isMapPoi)
        ) {
          throw new Error("Data tempat sekitar belum tersedia.");
        }
        return payload.pois;
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setPois(result);
        setPoiError(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setPois([]);
        setPoiError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPoiLoading(false);
      });

    return () => controller.abort();
  }, []);

  function togglePoiCategory(category: PoiCategory) {
    setVisiblePoiCategories((current) =>
      current.includes(category)
        ? current.filter((value) => value !== category)
        : [...current, category]
    );
  }

  const searchField = (
    <div className="flex flex-col gap-2.5">
      <label className="flex min-h-11 items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-xs focus-within:ring-2 focus-within:ring-[#047857]">
        <Search size={17} className="shrink-0 text-[#64748B]" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari nama kost, area, atau fakultas..."
          aria-label="Cari kost"
          className="w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#64748B]"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOnlyVerified(false)}
          aria-pressed={!onlyVerified}
          className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors ${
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
          className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors ${
            onlyVerified
              ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
              : "border-[#E2E8F0] bg-white text-[#475569]"
          }`}
        >
          <ShieldCheck size={13} />
          Verified Saja
        </button>
      </div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible">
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
      {(poiError || poiLoading) && (
        <p role="status" className="text-[11px] text-[#64748B]">
          {poiError
            ? "Data tempat sekitar belum tersedia."
            : "Memuat tempat sekitar..."}
        </p>
      )}
    </div>
  );

  return (
    <main className="bg-[#F8FAFC]">
      <Header />
      <div className="relative h-[calc(100dvh-64px-64px)] min-h-[500px] overflow-hidden md:h-[calc(100dvh-64px)] lg:grid lg:grid-cols-[420px_1fr]">
        <div className="absolute inset-0 z-0 lg:static lg:col-start-2 lg:row-start-1">
          <MapCanvas
            kosts={filteredKost}
            selectedId={selectedId}
            highlightedId={hoveredId}
            onSelect={setSelectedId}
            routePositions={planner.route?.positions}
            destination={planner.selectedLandmark}
            pois={pois}
            visiblePoiCategories={visiblePoiCategories}
            userLocation={planner.userLocation}
          />
        </div>

        <div className="absolute inset-x-3 top-3 z-20 lg:hidden">
          {searchField}
        </div>

        <aside
          className={`absolute inset-x-0 bottom-0 z-20 overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-white shadow-lg lg:static lg:col-start-1 lg:row-start-1 lg:flex lg:max-h-none lg:flex-col lg:rounded-none lg:border-0 lg:border-r lg:border-[#E2E8F0] lg:shadow-none ${
            sheetExpanded ? "max-h-[72%]" : "max-h-[42%]"
          }`}
        >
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
            <div className="mt-4">{searchField}</div>
          </div>

          <div className="relative flex items-center justify-between border-b border-[#E2E8F0] px-4 pb-3 pt-10 lg:hidden">
            <button
              type="button"
              onClick={() => setSheetExpanded((expanded) => !expanded)}
              aria-expanded={sheetExpanded}
              aria-label={
                sheetExpanded ? "Perkecil daftar kost" : "Perbesar daftar kost"
              }
              className="absolute left-1/2 top-0 flex h-11 w-14 -translate-x-1/2 items-start justify-center pt-2.5"
            >
              <span className="h-1 w-10 rounded-full bg-slate-300" />
            </button>
            <p className="text-sm font-bold tabular-nums text-[#0F172A]">
              {filteredKost.length} kost di peta
            </p>
            <MapPin size={16} className="text-[#047857]" />
          </div>

          <div
            className={`divide-y divide-[#E2E8F0] overflow-y-auto lg:max-h-none lg:flex-1 ${
              sheetExpanded ? "max-h-[calc(65vh-76px)]" : "max-h-[calc(38vh-76px)]"
            }`}
          >
            {selectedKost && (
              <div className="p-3">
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
                    onClick={() => setSelectedId(kost.id)}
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
              <p className="px-5 py-10 text-center text-sm text-[#64748B]">
                Tidak ada kost yang cocok dengan pencarian.
              </p>
            )}
          </div>
          <p className="hidden border-t border-[#E2E8F0] px-5 py-3 text-xs text-[#64748B] lg:block">
            Peta © OpenStreetMap contributors · Pin hijau menandakan kost KlikKost Verified.
          </p>
        </aside>
      </div>
    </main>
  );
}
