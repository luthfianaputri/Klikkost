"use client";

import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import MapCanvas from "@/components/map/MapCanvas";
import RoutePlannerPanel from "@/components/map/RoutePlannerPanel";
import { useRoutePlanner } from "@/hooks/useRoutePlanner";
import type { KostListing } from "@/types";
import type { CampusLandmarkOption } from "@/types/map";
import { formatRupiah } from "@/utils/formatRupiah";

export default function RuteClient({
  kost,
  landmarks,
}: {
  kost: KostListing | null;
  landmarks: CampusLandmarkOption[];
}) {
  if (!kost) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8">
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
            Kost tidak ditemukan
          </h1>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold !text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  return <RuteContent kost={kost} landmarks={landmarks} />;
}

function RuteContent({
  kost,
  landmarks,
}: {
  kost: KostListing;
  landmarks: CampusLandmarkOption[];
}) {
  const planner = useRoutePlanner(kost.coordinates, landmarks);

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] px-4 py-8 text-[#475569] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href={`/kost/${kost.slug}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#475569] hover:bg-white hover:text-[#0F172A]"
        >
          <ArrowLeft size={17} /> Kembali ke detail kost
        </Link>

        <div className="mb-6 mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-end sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Rute jalan dari kost ke kampus
            </p>
            <h1 className="mt-1 font-heading text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
              {kost.name}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#475569]">
              <MapPin size={15} className="shrink-0 text-[#047857]" />
              {kost.address}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-medium text-[#64748B]">Harga sewa mulai</p>
            <p className="mt-1 font-heading text-xl font-extrabold tabular-nums text-[#047857]">
              {formatRupiah(kost.pricing.monthlyRent)}/bln
            </p>
          </div>
        </div>

        <div className="mb-5 grid gap-5 lg:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)]">
          <RoutePlannerPanel
            kostName={kost.name}
            landmarks={landmarks}
            planner={planner}
          />
          <div className="flex min-h-24 flex-col justify-center rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <p className="font-heading font-bold text-[#0F172A]">
              Rute mengikuti jalan
            </p>
            <p className="mt-1 text-sm leading-6 text-[#475569]">
              Garis dan estimasi dihitung dari layanan routing yang dikonfigurasi.
              Jika layanan tidak tersedia, gunakan tautan alternatif Google Maps.
            </p>
          </div>
        </div>

        <div className="h-[55vh] min-h-[360px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <MapCanvas
            kosts={[kost]}
            selectedId={kost.id}
            routePositions={planner.route?.positions}
            isFallbackRoute={planner.route?.isFallback}
            routeMode={planner.mode}
            routeViewportKey={`${kost.id}:${planner.destinationId}:${planner.originMode}:${planner.mode}`}
            destination={planner.selectedLandmark}
            userLocation={planner.userLocation}
          />
        </div>
      </div>
    </main>
  );
}
