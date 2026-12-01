"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import MapCanvas from "@/components/map/MapCanvas";
import type { KostListing } from "@/types";
import { formatRupiah } from "@/utils/formatRupiah";

const campusCoordinates = "-7.0505,110.393";

export default function RuteClient({ kost }: { kost: KostListing | null }) {
  if (!kost) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8">
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
            Kost tidak ditemukan
          </h1>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold text-white"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${campusCoordinates}&destination=${kost.coordinates.lat},${kost.coordinates.lng}&travelmode=walking`;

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
              Rute dari Universitas Negeri Semarang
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
            <p className="text-xs font-medium text-[#64748B]">
              Jarak ke Gerbang Utama UNNES
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold tabular-nums text-[#047857]">
              {kost.distanceMeters} m
            </p>
          </div>
        </div>

        <div className="h-[55vh] min-h-[360px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <MapCanvas kosts={[kost]} selectedId={kost.id} routeToSelected />
        </div>

        <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-heading font-bold text-[#0F172A]">
              Rute perkiraan pada peta
            </p>
            <p className="mt-1 text-sm text-[#475569]">
              Buka Google Maps untuk melihat petunjuk jalan kaki atau motor secara akurat.
            </p>
          </div>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[#047857] px-5 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
          >
            <ExternalLink size={16} />
            Buka di Google Maps
          </a>
        </div>

        <p className="mt-3 text-xs tabular-nums text-[#64748B]">
          Harga sewa: {formatRupiah(kost.pricing.monthlyRent)}/bln. Garis putus-putus pada peta hanya menunjukkan jarak udara/perkiraan.
        </p>
      </div>
    </main>
  );
}
