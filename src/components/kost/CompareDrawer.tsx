"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  MessageCircle,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { KostListing } from "@/types";
import { formatRupiah } from "@/utils/formatRupiah";
import {
  getDepositDisplayLabel,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";
import { MAX_COMPARE_ITEMS, useCompareStore } from "@/store/compareStore";
import Modal from "@/components/ui/Modal";

export function ComparisonMatrix({
  items,
  onRemove,
}: {
  items: KostListing[];
  onRemove?: (id: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <th className="w-44 p-4 text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Kriteria
            </th>
            {items.map((kost) => (
              <th key={kost.id} className="min-w-[200px] p-4 align-top">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {kost.photos[0] && (
                      <div className="relative mb-2.5 h-24 w-full overflow-hidden rounded-xl bg-slate-100">
                        <Image
                          src={kost.photos[0].url}
                          alt={kost.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )}
                    <Link
                      href={`/kost/${kost.slug}`}
                      className="block font-heading text-sm font-bold text-[#0F172A] hover:text-[#047857]"
                    >
                      {kost.name}
                    </Link>
                    <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                      {kost.genderType} · {kost.area}
                    </p>
                  </div>
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(kost.id)}
                      aria-label={`Hapus ${kost.name} dari perbandingan`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-200/70 hover:text-[#0F172A]"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] text-xs sm:text-sm">
          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">Status Verifikasi</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4">
                {kost.verificationTier === "VERIFIED" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#047857]">
                    <ShieldCheck size={13} /> KlikKost Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-[#D97706]">
                    <AlertTriangle size={13} /> Listing Reguler
                  </span>
                )}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">Harga / Bulan</td>
            {items.map((kost) => (
              <td
                key={kost.id}
                className="p-4 font-heading font-bold tabular-nums text-[#0F172A]"
              >
                {formatRupiah(kost.pricing.monthlyRent)}
                <span className="block text-xs font-normal text-[#64748B]">
                  {kost.pricing.isAllIn ? "All-In" : "Belum All-In"}
                </span>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">
              Listrik / Air / WiFi
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs text-[#475569]">
                <p>Listrik: {kost.pricing.electricity}</p>
                <p className="mt-1">Air: {kost.pricing.water}</p>
                <p className="mt-1">WiFi: {kost.pricing.wifi}</p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">Deposit</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 tabular-nums text-[#475569]">
                {getDepositDisplayLabel(kost)}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">
              Jarak & Fakultas
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-[#475569]">
                <p className="font-semibold tabular-nums text-[#0F172A]">
                  {kost.distanceMeters} m dari UNNES
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Dekat {kost.nearestFaculties.join(", ")}
                </p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">
              Kamar & Ketersediaan
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 tabular-nums text-[#475569]">
                <p>{kost.roomSize}</p>
                <p
                  className={`mt-0.5 text-xs font-semibold ${
                    kost.availableRooms > 0 ? "text-[#047857]" : "text-rose-600"
                  }`}
                >
                  {kost.availableRooms > 0
                    ? `Tersedia ${kost.availableRooms} kamar`
                    : "Penuh"}
                </p>
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">
              Hasil Uji 4 Pilar
            </td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs">
                {kost.verificationTier === "VERIFIED" && kost.inspectionReport ? (
                  <div className="space-y-1 text-[#0F172A]">
                    <p>
                      Sanitasi:{" "}
                      <strong>{kost.inspectionReport.sanitation.status}</strong>
                    </p>
                    <p className="tabular-nums">
                      WiFi:{" "}
                      <strong>
                        {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                      </strong>
                    </p>
                    <p>Air: {kost.inspectionReport.utilities.waterQuality}</p>
                    <p>
                      Pengelola:{" "}
                      {kost.inspectionReport.hostValidation.verifiedOwnerName}
                    </p>
                  </div>
                ) : (
                  <span className="text-[#D97706]">
                    Belum diinspeksi fisik oleh tim KlikKost
                  </span>
                )}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">Fasilitas Utama</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4 text-xs text-[#475569]">
                {[...kost.roomFacilities, ...kost.sharedFacilities]
                  .slice(0, 6)
                  .join(", ")}
              </td>
            ))}
          </tr>

          <tr>
            <td className="p-4 font-semibold text-[#0F172A]">Aksi</td>
            {items.map((kost) => (
              <td key={kost.id} className="p-4">
                <a
                  href={getKostWhatsappUrl(kost)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white transition-colors hover:bg-[#15803D]"
                >
                  <MessageCircle size={14} />
                  Chat WA Pemilik
                </a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function CompareBar({ kostData }: { kostData: KostListing[] }) {
  const { compareIds, removeCompare, clearCompare } = useCompareStore();
  const [modalOpen, setModalOpen] = useState(false);

  const selectedItems = kostData.filter((k) => compareIds.includes(k.id));
  if (selectedItems.length === 0) return null;

  return (
    <>
      <div className="fixed inset-x-3 bottom-[76px] z-40 mx-auto max-w-4xl rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-lg md:bottom-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-bold tabular-nums text-[#047857]">
              <Scale size={14} />
              {selectedItems.length}/{MAX_COMPARE_ITEMS}
            </span>
            {selectedItems.map((item) => (
              <span
                key={item.id}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#0F172A]"
              >
                <span className="max-w-28 truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeCompare(item.id)}
                  aria-label={`Hapus ${item.name}`}
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Kosongkan perbandingan"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#64748B] hover:bg-slate-50 hover:text-rose-600"
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              disabled={selectedItems.length < 2}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-bold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {selectedItems.length < 2
                ? "Pilih 1 lagi"
                : `Bandingkan (${selectedItems.length})`}
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        subtitle="Perbandingan Side-by-Side"
        title={`Bandingkan ${selectedItems.length} Kost`}
        className="max-w-5xl"
      >
        <ComparisonMatrix items={selectedItems} onRemove={removeCompare} />
      </Modal>
    </>
  );
}
