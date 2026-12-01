"use client";

import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowUpRight,
  Droplets,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Scale,
  ShieldCheck,
  Star,
  Wifi,
} from "lucide-react";

import type { KostListing } from "@/types";
import { formatRupiah, isOlderThan30Days } from "@/utils/formatRupiah";
import { formatKostAddress } from "@/utils/formatKostAddress";
import {
  getDefaultKostInquiryMessage,
  getKostWhatsappUrl,
  getPricingSummaryLine,
} from "@/utils/kostHelpers";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";
import { useCompareStore } from "@/store/compareStore";
import Badge from "@/components/ui/badge";

interface KostCardProps {
  kost: KostListing;
}

export default function KostCard({ kost }: KostCardProps) {
  const { savedIds, toggleSaved } = useSavedStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const addContact = useContactStore((state) => state.addContact);

  const isSaved = savedIds.includes(kost.id);
  const isCompared = compareIds.includes(kost.id);
  const isVerified = kost.verificationTier === "VERIFIED";
  const isFull = kost.availableRooms === 0;
  const stale = kost.updatedAt ? isOlderThan30Days(kost.updatedAt) : false;

  function openWhatsApp() {
    const message = getDefaultKostInquiryMessage(kost);
    addContact({
      kostId: kost.id,
      status: "WA_SENT",
      pesan: message,
      waktu: new Date().toISOString(),
    });
    window.open(
      getKostWhatsappUrl(kost, message),
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-white transition-colors ${
        isVerified
          ? "border-emerald-200/90 hover:border-[#047857]/50"
          : "border-[#E2E8F0] hover:border-slate-300"
      }`}
    >
      {/* MEDIA */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        {kost.photos[0] ? (
          <Image
            src={kost.photos[0].url}
            alt={kost.photos[0].caption || `Foto ${kost.name}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#64748B]">
            Foto belum tersedia
          </div>
        )}

        {/* Top Left: Gender & Availability */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="gender">{kost.genderType}</Badge>
          {isFull ? (
            <Badge variant="danger">Penuh</Badge>
          ) : kost.availableRooms <= 3 ? (
            <Badge variant="warning" className="tabular-nums">
              Sisa {kost.availableRooms} kamar
            </Badge>
          ) : null}
        </div>

        {/* Top Right: Compare & Save (44x44 tap targets) */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(kost.id)}
            aria-label={
              isCompared
                ? `Keluarkan ${kost.name} dari perbandingan`
                : `Bandingkan ${kost.name}`
            }
            aria-pressed={isCompared}
            title={isCompared ? "Masuk perbandingan" : "Bandingkan kost"}
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
              isCompared
                ? "border-[#047857] bg-[#047857] text-white"
                : "border-white/80 bg-white/95 text-[#475569] hover:text-[#047857]"
            }`}
          >
            <Scale size={18} strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => toggleSaved(kost.id)}
            aria-label={
              isSaved
                ? `Hapus ${kost.name} dari tersimpan`
                : `Simpan ${kost.name}`
            }
            aria-pressed={isSaved}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/95 text-[#475569] transition-colors hover:text-rose-600"
          >
            <Heart
              size={18}
              strokeWidth={1.9}
              fill={isSaved ? "#E11D48" : "none"}
              color={isSaved ? "#E11D48" : "currentColor"}
            />
          </button>
        </div>

        {/* Bottom Left: Tier Verification Badge */}
        <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5">
          {isVerified ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#047857]">
                <ShieldCheck size={13} strokeWidth={2.2} />
                KlikKost Verified
              </span>
              {kost.inspectionReport?.documentation.hasVideoWalkthrough && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  <Play size={11} className="fill-white" />
                  Video 30d
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
              Listing Reguler · Info Pemilik
            </span>
          )}
        </div>

        {/* Bottom Right: Distance */}
        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-xs">
          <MapPin size={12} className="text-emerald-300" />
          {kost.distanceMeters} m
        </div>
      </div>

      {/* BODY */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/kost/${kost.slug}`}
              className="block truncate font-heading text-base font-bold text-[#0F172A] hover:text-[#047857]"
            >
              {kost.name}
            </Link>
            <p className="mt-1 truncate text-xs text-[#64748B]">
              {formatKostAddress(kost.address)}
            </p>
          </div>

          <div className="shrink-0 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#0F172A]">
            {kost.rating !== undefined ? (
              <span className="inline-flex items-center gap-1">
                <Star
                  size={13}
                  className="fill-[#D97706] text-[#D97706]"
                  strokeWidth={1.5}
                />
                {kost.rating.toFixed(1)}
                {kost.reviewCount ? (
                  <span className="text-[#64748B]">({kost.reviewCount})</span>
                ) : null}
              </span>
            ) : kost.isNew ? (
              <span className="text-[#047857]">Baru</span>
            ) : (
              <span className="text-[#64748B]">Belum ada ulasan</span>
            )}
          </div>
        </div>

        {/* Faculties & Room Size */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#475569]">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[#0F172A]">
            Dekat {kost.nearestFaculties.slice(0, 3).join(", ")}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 tabular-nums">
            {kost.roomSize}
          </span>
        </div>

        {/* Tier-specific Highlights (Strict Data Integrity) */}
        {isVerified && kost.inspectionReport ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
              <ShieldCheck size={12} />
              Sanitasi: {kost.inspectionReport.sanitation.status}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#0F172A]">
              <Wifi size={12} className="text-[#047857]" />
              {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#475569]">
              <Droplets size={12} className="text-[#047857]" />
              {kost.inspectionReport.utilities.waterQuality.split(",")[0]}
            </span>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {kost.roomFacilities.slice(0, 3).map((facility) => (
                <span
                  key={facility}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#475569]"
                >
                  {facility}
                </span>
              ))}
            </div>
            <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-4 text-amber-800">
              <AlertTriangle size={13} className="mt-0.5 shrink-0 text-[#D97706]" />
              Belum inspeksi fisik KlikKost — cek lokasi langsung sebelum bayar.
            </p>
          </div>
        )}

        {/* Pricing summary + Updated freshness */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[#475569]">
            {getPricingSummaryLine(kost)}
          </span>
          <span className={stale ? "font-medium text-[#D97706]" : "text-[#64748B]"}>
            {kost.updatedAtLabel}
          </span>
        </div>

        {/* FOOTER */}
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-[#E2E8F0] pt-4">
          <div className="min-w-0">
            <p className="font-heading text-lg font-extrabold tabular-nums text-[#0F172A]">
              {formatRupiah(kost.pricing.monthlyRent)}
              <span className="ml-1 text-xs font-normal text-[#64748B]">/bln</span>
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
              {isVerified && !kost.pricing.hasHiddenFees
                ? "Biaya transparan terverifikasi"
                : kost.pricing.deposit !== null
                ? `Deposit ${formatRupiah(kost.pricing.deposit)}`
                : "Konfirmasi detail biaya ke pemilik"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/kost/${kost.slug}`}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
              aria-label={`Lihat detail ${kost.name}`}
            >
              Detail
              <ArrowUpRight size={14} />
            </Link>
            <button
              type="button"
              onClick={openWhatsApp}
              disabled={!kost.ownerWhatsapp}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#15803D] disabled:opacity-50"
            >
              <MessageCircle size={15} />
              Chat WA
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
