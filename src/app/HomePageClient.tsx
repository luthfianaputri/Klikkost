"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from "lucide-react";
import Header from "@/components/layout/header";
import KostCard from "@/components/kost/KostCard";
import FilterModal from "@/components/kost/FilterModal";
import { CompareBar } from "@/components/kost/CompareDrawer";
import HeroCarousel from "@/components/home/HeroCarousel";
import type { KostListing } from "@/types";
import { useFilterStore } from "@/store/filterStore";
import { sortKostListings } from "@/utils/kostHelpers";

const quickCategories = [
  "Semua",
  "KlikKost Verified",
  "Dekat FMIPA",
  "Dekat FT",
  "<500m Kampus",
  "Biaya All-In",
  "Kamar Tersedia",
  "Rating 4.8+",
];

export default function HomePageClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const {
    search,
    setSearch,
    quick,
    setQuick,
    tipe,
    setSingleTipe,
    fasilitas,
    fakultas,
    minHarga,
    maxHarga,
    setMinHarga,
    setMaxHarga,
    verified,
    onlyAvailable,
    sort,
    setSort,
    reset,
  } = useFilterStore();

  const filteredKost = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    const result = kostData.filter((kost) => {
      const matchesSearch =
        !keyword ||
        kost.name.toLowerCase().includes(keyword) ||
        kost.address.toLowerCase().includes(keyword) ||
        kost.area.toLowerCase().includes(keyword) ||
        kost.nearestFaculties.some((fac) => fac.toLowerCase().includes(keyword)) ||
        kost.roomFacilities.some((fac) => fac.toLowerCase().includes(keyword)) ||
        kost.sharedFacilities.some((fac) => fac.toLowerCase().includes(keyword));

      const matchesTipe = tipe.length === 0 || tipe.includes(kost.genderType);

      const matchesFakultas =
        fakultas === "Semua" || kost.nearestFaculties.includes(fakultas);

      const allFacilities = [...kost.roomFacilities, ...kost.sharedFacilities];
      const matchesFasilitas = fasilitas.every((facility) =>
        allFacilities.includes(facility)
      );

      const matchesHarga =
        kost.pricing.monthlyRent >= minHarga &&
        kost.pricing.monthlyRent <= maxHarga;

      const matchesTier =
        verified === "Semua" || kost.verificationTier === verified;

      const matchesAvail = !onlyAvailable || kost.availableRooms > 0;

      const matchesQuick =
        quick === "Semua" ||
        (quick === "KlikKost Verified" &&
          kost.verificationTier === "VERIFIED") ||
        (quick === "Dekat FMIPA" &&
          (kost.nearestFaculties.includes("FMIPA") ||
            kost.distanceMeters < 600)) ||
        (quick === "Dekat FT" && kost.nearestFaculties.includes("FT")) ||
        (quick === "<500m Kampus" && kost.distanceMeters < 500) ||
        (quick === "Biaya All-In" && kost.pricing.isAllIn) ||
        (quick === "Kamar Tersedia" && kost.availableRooms > 0) ||
        (quick === "Rating 4.8+" && (kost.rating ?? 0) >= 4.8);

      return (
        matchesSearch &&
        matchesTipe &&
        matchesFakultas &&
        matchesFasilitas &&
        matchesHarga &&
        matchesTier &&
        matchesAvail &&
        matchesQuick
      );
    });

    return sortKostListings(result, sort);
  }, [
    kostData,
    search,
    tipe,
    fakultas,
    fasilitas,
    minHarga,
    maxHarga,
    verified,
    onlyAvailable,
    quick,
    sort,
  ]);

  const verifiedListings = useMemo(
    () => filteredKost.filter((k) => k.verificationTier === "VERIFIED"),
    [filteredKost]
  );
  const regularListings = useMemo(
    () => filteredKost.filter((k) => k.verificationTier === "REGULAR"),
    [filteredKost]
  );
  const heroSlides = useMemo(
    () =>
      sortKostListings(kostData, "Prioritas Verified")
        .filter((kost) => kost.photos[0]?.url)
        .slice(0, 3),
    [kostData]
  );

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] pb-32 md:pb-14">
      <Header />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* HERO */}
        <section className="pb-6 pt-8 sm:pb-8 sm:pt-10">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:gap-10">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A]">
                <span className="h-2 w-2 rounded-full bg-[#047857]" />
                Direktori Kost Hyper-Local UNNES · Sekaran, Banaran & Patemon
              </span>
              <h1 className="mt-4 font-heading text-3xl font-extrabold leading-tight text-[#0F172A] sm:text-5xl">
                Cari kost sekitar UNNES dengan info jelas & transparan
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#475569] sm:text-base">
                Tanpa perlu unduh aplikasi atau login. Bandingkan{" "}
                <strong className="font-semibold text-[#0F172A]">
                  Listing Reguler
                </strong>{" "}
                langsung dari pemilik dan kost{" "}
                <strong className="font-semibold text-[#047857]">
                  KlikKost Verified
                </strong>{" "}
                yang sudah diaudit fisik 4 pilar oleh tim kami.
              </p>
            </div>
            <HeroCarousel slides={heroSlides} />
          </div>

          {/* TRANSPARENCY TIER LEGEND */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:max-w-4xl">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-[#ECFDF5]/80 p-3.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#047857]" />
              <div>
                <p className="text-xs font-bold text-[#047857]">
                  KlikKost Verified · Prioritas Urutan Atas
                </p>
                <p className="mt-0.5 text-xs leading-5 text-[#475569]">
                  Dicek fisik langsung: sanitasi, speedtest WiFi, aliran air, legalitas pengelola, & foto tanpa wide-angle.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3.5">
              <Store size={18} className="mt-0.5 shrink-0 text-[#475569]" />
              <div>
                <p className="text-xs font-bold text-[#0F172A]">
                  Listing Reguler · Info Pemilik Kost
                </p>
                <p className="mt-0.5 text-xs leading-5 text-[#475569]">
                  Info harga, fasilitas & foto diinput pemilik kost tanpa inspeksi fisik tim KlikKost.
                </p>
              </div>
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-2">
            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_150px_185px_140px]">
              <label className="flex min-h-12 items-center gap-3 rounded-xl px-3 focus-within:ring-2 focus-within:ring-[#047857]">
                <Search size={18} className="shrink-0 text-[#64748B]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  type="search"
                  placeholder="Cari nama kost, gang, fakultas (FMIPA, FT)..."
                  aria-label="Cari nama kost, gang, atau fakultas"
                  className="w-full bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#64748B]"
                />
              </label>

              <label className="flex min-h-12 items-center border-t border-[#E2E8F0] px-3 md:border-l md:border-t-0">
                <span className="sr-only">Tipe kost</span>
                <select
                  value={tipe[0] ?? "Semua"}
                  onChange={(e) => setSingleTipe(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-[#0F172A] outline-none"
                >
                  <option value="Semua">Semua tipe</option>
                  <option value="Putra">Putra</option>
                  <option value="Putri">Putri</option>
                  <option value="Campur">Campur</option>
                </select>
              </label>

              <label className="flex min-h-12 items-center border-t border-[#E2E8F0] px-3 md:border-l md:border-t-0">
                <span className="sr-only">Rentang harga</span>
                <select
                  value={
                    maxHarga === 550000
                      ? "550000"
                      : maxHarga === 750000
                      ? "750000"
                      : maxHarga === 1000000
                      ? "1000000"
                      : "2000000"
                  }
                  onChange={(e) => {
                    setMinHarga(0);
                    setMaxHarga(Number(e.target.value));
                  }}
                  className="w-full bg-transparent text-sm font-medium tabular-nums text-[#0F172A] outline-none"
                >
                  <option value="2000000">Semua harga</option>
                  <option value="550000">≤ Rp 550 ribu</option>
                  <option value="750000">≤ Rp 750 ribu</option>
                  <option value="1000000">≤ Rp 1 juta</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("daftar-kost")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
              >
                Cari Kost
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* QUICK CHIPS */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {quickCategories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={quick === category}
                onClick={() => setQuick(category)}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors sm:text-sm ${
                  quick === category
                    ? "border-[#047857] bg-[#047857] text-white"
                    : "border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]"
                }`}
              >
                {category}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#047857] hover:text-[#047857] sm:text-sm"
            >
              <SlidersHorizontal size={15} />
              Filter Lengkap
            </button>
          </div>
        </section>

        {/* CATALOG */}
        <section id="daftar-kost" className="scroll-mt-20 pb-12 pt-2">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
                Katalog Kost Sekitar UNNES
              </h2>
              <p className="mt-1 text-xs tabular-nums text-[#64748B] sm:text-sm">
                Menampilkan {filteredKost.length} kost ({verifiedListings.length}{" "}
                KlikKost Verified · {regularListings.length} Listing Reguler)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-[#64748B]">
                Urutkan:
              </label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="min-h-11 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#047857] sm:text-sm"
              >
                <option value="Prioritas Verified">Prioritas Verified</option>
                <option value="Harga Terendah">Harga Terendah</option>
                <option value="Harga Tertinggi">Harga Tertinggi</option>
                <option value="Jarak Terdekat">Jarak Terdekat</option>
                <option value="Rating Tertinggi">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {filteredKost.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center">
              <Search size={30} className="mx-auto text-[#64748B]" />
              <h3 className="mt-4 font-heading text-lg font-bold text-[#0F172A]">
                Kost tidak ditemukan
              </h3>
              <p className="mt-1.5 text-sm text-[#475569]">
                Coba ubah kata kunci pencarian atau reset filter pilihanmu.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ECFDF5] px-5 text-sm font-semibold text-[#047857] hover:bg-emerald-100"
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {verifiedListings.length > 0 && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
                        <ShieldCheck size={14} />
                        KlikKost Verified ({verifiedListings.length})
                      </span>
                      <span className="text-xs text-[#64748B]">
                        Diprioritaskan di urutan atas · Lulus inspeksi fisik 4 pilar
                      </span>
                    </div>
                  </div>
                  <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {verifiedListings.map((kost) => (
                      <KostCard key={kost.id} kost={kost} />
                    ))}
                  </div>
                </div>
              )}

              {regularListings.length > 0 && (
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-bold text-[#0F172A]">
                        <Store size={14} className="text-[#475569]" />
                        Listing Reguler ({regularListings.length})
                      </span>
                      <span className="text-xs text-[#64748B]">
                        Data langsung dari pemilik · Pastikan cek fisik saat survei
                      </span>
                    </div>
                  </div>
                  <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {regularListings.map((kost) => (
                      <KostCard key={kost.id} kost={kost} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

      </div>

      <FilterModal
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        resultCount={filteredKost.length}
      />

      <CompareBar kostData={kostData} />
    </main>
  );
}
