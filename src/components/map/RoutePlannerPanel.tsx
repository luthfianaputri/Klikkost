"use client";

import {
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Square,
} from "lucide-react";
import type { CampusLandmarkOption } from "@/types/map";
import type { useRoutePlanner } from "@/hooks/useRoutePlanner";

type RoutePlannerState = ReturnType<typeof useRoutePlanner>;

function formatDistance(meters: number) {
  return meters >= 1_000
    ? `${(meters / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`
    : `${Math.round(meters).toLocaleString("id-ID")} m`;
}

function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `± ${minutes} menit`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `± ${hours} jam ${remainingMinutes} menit` : `± ${hours} jam`;
}

export default function RoutePlannerPanel({
  kostName,
  landmarks,
  planner,
}: {
  kostName: string;
  landmarks: CampusLandmarkOption[];
  planner: RoutePlannerState;
}) {
  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
          <Navigation size={16} />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-bold text-[#0F172A]">Rute ke kampus</h2>
          <p className="truncate text-xs text-[#64748B]">
            Dari {planner.originMode === "location" ? "lokasi saya" : kostName}
          </p>
        </div>
      </div>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-xs font-semibold text-[#475569]">Tujuan kampus</span>
        <select
          value={planner.destinationId}
          onChange={(event) => planner.setDestinationId(event.target.value)}
          disabled={!landmarks.length}
          className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none focus:border-[#047857] disabled:bg-slate-50"
        >
          {!landmarks.length && <option value="">Tujuan kampus belum tersedia</option>}
          {landmarks.map((landmark) => (
            <option key={landmark.id} value={landmark.id}>{landmark.name}</option>
          ))}
        </select>
      </label>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => planner.setMode("foot")}
          aria-pressed={planner.mode === "foot"}
          className={`min-h-10 rounded-lg border px-2 text-xs font-semibold ${
            planner.mode === "foot"
              ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
              : "border-[#E2E8F0] bg-white text-[#475569]"
          }`}
        >
          Jalan kaki
        </button>
        <button
          type="button"
          onClick={() => planner.setMode("motor")}
          aria-pressed={planner.mode === "motor"}
          className={`min-h-10 rounded-lg border px-2 text-xs font-semibold ${
            planner.mode === "motor"
              ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
              : "border-[#E2E8F0] bg-white text-[#475569]"
          }`}
        >
          Motor
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {planner.originMode === "kost" ? (
          <button
            type="button"
            onClick={() => planner.setOriginMode("location")}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#475569] hover:border-[#047857] hover:text-[#047857]"
          >
            <LocateFixed size={14} /> Dari lokasi saya
          </button>
        ) : (
          <span className="inline-flex min-h-10 items-center gap-1.5 px-2 text-xs font-semibold text-[#1D4ED8]">
            <LocateFixed size={14} /> Dari lokasi saya
          </span>
        )}
        {planner.originMode === "location" && (
          <button
            type="button"
            onClick={() => planner.setOriginMode("kost")}
            aria-label="Berhenti menggunakan lokasi saya"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#64748B] hover:bg-slate-50"
          >
            <Square size={12} /> Berhenti
          </button>
        )}
      </div>

      {planner.originMode === "location" && !planner.userLocation && !planner.locationError && (
        <p role="status" className="mt-3 text-xs text-[#64748B]">Mencari lokasi GPS...</p>
      )}
      {planner.locationError && (
        <div role="status" className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <span>{planner.locationError}</span>
          <button
            type="button"
            onClick={planner.retryLocation}
            aria-label="Coba cari lokasi lagi"
            className="inline-flex min-h-8 shrink-0 items-center gap-1 font-semibold underline"
          >
            <RefreshCw size={12} /> Coba lagi
          </button>
        </div>
      )}

      {planner.routeStatus === "loading" && (
        <p role="status" className="mt-3 text-xs text-[#64748B]">Menghitung rute mengikuti jalan...</p>
      )}
      {planner.routeStatus === "ready" && planner.route && (
        <div
          className={`mt-3 rounded-lg px-3 py-2 ${
            planner.route.isFallback ? "bg-amber-50" : "bg-[#ECFDF5]"
          }`}
        >
          <div className="flex items-center justify-between">
            <p
              className={`text-xs font-semibold tabular-nums ${
                planner.route.isFallback ? "text-amber-900" : "text-[#047857]"
              }`}
            >
              {formatDistance(planner.route.distanceMeters)}
            </p>
            <p
              className={`text-xs font-semibold tabular-nums ${
                planner.route.isFallback ? "text-amber-900" : "text-[#047857]"
              }`}
            >
              {formatDuration(planner.route.durationSeconds)}
            </p>
          </div>
          {planner.route.isFallback && (
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-amber-800">
              <span>Estimasi jarak (layanan rute jalan sedang sibuk).</span>
              <button
                type="button"
                onClick={planner.retryRoute}
                aria-label="Coba hitung ulang rute"
                className="inline-flex min-h-8 shrink-0 items-center gap-1 font-semibold underline"
              >
                <RefreshCw size={11} /> Coba lagi
              </button>
            </div>
          )}
        </div>
      )}
      {planner.routeError && !planner.route && (
        <div role="status" className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
          <span>{planner.routeError}</span>
          <button
            type="button"
            onClick={planner.retryRoute}
            aria-label="Coba hitung ulang rute"
            className="inline-flex min-h-8 shrink-0 items-center gap-1 font-semibold underline"
          >
            <RefreshCw size={12} /> Coba lagi
          </button>
        </div>
      )}

      {planner.googleMapsUrl && (
        <a
          href={planner.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#047857] hover:text-[#065F46]"
        >
          <MapPin size={14} /> Buka navigasi di Google Maps <ExternalLink size={12} />
        </a>
      )}
    </section>
  );
}
