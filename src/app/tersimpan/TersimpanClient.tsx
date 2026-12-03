"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Heart, Scale, Trash2 } from "lucide-react";
import Header from "@/components/layout/header";
import KostCard from "@/components/kost/KostCard";
import { CompareBar, ComparisonMatrix } from "@/components/kost/CompareDrawer";
import type { KostListing } from "@/types";
import { useSavedStore } from "@/store/savedStore";
import { useSavedHydrated } from "@/store/usePersistedHydration";
import { sortKostListings } from "@/utils/kostHelpers";

export default function TersimpanClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const hydrated = useSavedHydrated();
  const savedIds = useSavedStore((state) => state.savedIds);
  const clearSaved = useSavedStore((state) => state.clearSaved);

  const savedKost = useMemo(
    () =>
      sortKostListings(
        kostData.filter((kost) => savedIds.includes(kost.id)),
        "Prioritas Verified"
      ),
    [kostData, savedIds]
  );

  const recommendations = useMemo(
    () => sortKostListings(kostData, "Prioritas Verified").slice(0, 3),
    [kostData]
  );

  function confirmClearSaved() {
    if (window.confirm("Hapus semua kost dari daftar tersimpan?")) {
      clearSaved();
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] pb-32 md:pb-14">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Daftar Pilihanmu
            </p>
            <h1 className="mt-1 font-heading text-3xl font-bold text-[#0F172A]">
              Kost Tersimpan
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {hydrated
                ? `${savedKost.length} kost tersimpan di perangkat ini (tanpa perlu login).`
                : "Memuat daftar kost tersimpan..."}
            </p>
          </div>

          {hydrated && savedIds.length > 0 && (
            <button
              type="button"
              onClick={confirmClearSaved}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#475569] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 size={16} />
              Hapus Semua
            </button>
          )}
        </div>

        {!hydrated ? (
          <div
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Memuat kost tersimpan"
          >
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
              >
                <div className="aspect-[16/10] animate-pulse bg-slate-100" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : savedKost.length > 0 ? (
          <div className="space-y-10">
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedKost.map((kost) => (
                <KostCard key={kost.id} kost={kost} />
              ))}
            </div>

            {savedKost.length >= 2 && (
              <section>
                <div className="mb-4 flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                    <Scale size={18} />
                  </span>
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                      Perbandingan Kost Tersimpan
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Bandingkan status verifikasi, biaya, jarak, dan hasil uji 4 pilar secara langsung
                    </p>
                  </div>
                </div>
                <ComparisonMatrix items={savedKost.slice(0, 3)} />
              </section>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857]">
              <Heart size={25} />
            </span>
            <h2 className="mt-4 font-heading text-xl font-bold text-[#0F172A]">
              {savedIds.length > 0
                ? "Kost tersimpan tidak tersedia"
                : "Belum ada kost tersimpan"}
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              {savedIds.length > 0
                ? "Data kost yang pernah kamu simpan sudah tidak ditemukan."
                : "Tekan ikon hati pada kartu kost untuk menyimpannya di perangkat ini."}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold !text-white transition-colors hover:bg-[#065F46]"
            >
              Jelajahi Kost
            </Link>
          </div>
        )}

        {savedKost.length === 0 && (
          <section className="mt-12">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                Pilihan Teratas
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#0F172A]">
                Rekomendasi Kost Dekat UNNES
              </h2>
            </div>
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((kost) => (
                <KostCard key={kost.id} kost={kost} />
              ))}
            </div>
          </section>
        )}
      </div>

      <CompareBar kostData={kostData} />
    </main>
  );
}
