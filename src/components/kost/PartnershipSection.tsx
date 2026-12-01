"use client";

import { Check, MessageCircle, ShieldCheck, Store } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { getAdminPartnershipWaUrl } from "@/utils/kostHelpers";

export function PartnershipModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      subtitle="Kemitraan Pemilik Kost UNNES"
      title="Pilihan Publikasi Kost di KlikKost"
    >
      <p className="text-sm leading-6 text-[#475569]">
        KlikKost menawarkan dua layanan publikasi berbayar yang transparan bagi pemilik dan pengelola kost di sekitar UNNES. Tanpa komisi transaksi kamar—calon penghuni langsung menghubungi WhatsApp Anda.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
          <div className="flex items-center gap-2 text-[#0F172A]">
            <Store size={18} className="text-[#475569]" />
            <h3 className="font-bold">Listing Reguler</h3>
          </div>
          <p className="mt-1 text-xs font-medium text-[#64748B]">
            Jasa Listing Fee · Publikasi Katalog
          </p>
          <ul className="mt-4 space-y-2 text-xs leading-5 text-[#475569]">
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#047857]" />
              Tampil di katalog & peta area UNNES
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#047857]" />
              Info harga, foto dari pemilik, fasilitas, aturan & kontak WA
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#64748B]" />
              Tanpa badge Verified & tanpa laporan inspeksi 4 pilar
            </li>
          </ul>
          <a
            href={getAdminPartnershipWaUrl("REGULER")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#0F172A] transition-colors hover:bg-slate-100"
          >
            <MessageCircle size={15} />
            Tanya Listing Reguler
          </a>
        </div>

        <div className="flex flex-col rounded-2xl border border-emerald-200 bg-[#ECFDF5]/60 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#047857]">
              <ShieldCheck size={18} />
              <h3 className="font-bold">KlikKost Verified</h3>
            </div>
            <span className="rounded-full bg-[#047857] px-2.5 py-0.5 text-[10px] font-bold text-white">
              Prioritas Atas
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-[#047857]">
            Jasa Visit Verification 1x oleh Tim KlikKost
          </p>
          <ul className="mt-4 space-y-2 text-xs leading-5 text-[#0F172A]">
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#047857]" />
              Badge resmi KlikKost Verified & prioritas di urutan atas katalog
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#047857]" />
              Laporan Inspeksi 4 Pilar (Sanitasi, Speedtest WiFi & Air, Legalitas, Dokumentasi)
            </li>
            <li className="flex items-start gap-2">
              <Check size={14} className="mt-0.5 shrink-0 text-[#047857]" />
              Foto sudut standar + Video Walkthrough 30 detik
            </li>
          </ul>
          <a
            href={getAdminPartnershipWaUrl("VERIFIED")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-xs font-bold text-white transition-colors hover:bg-[#15803D]"
          >
            <MessageCircle size={15} />
            Daftar KlikKost Verified
          </a>
        </div>
      </div>
    </Modal>
  );
}

export function PartnershipBanner({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  if (variant === "compact") {
    return (
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[#0F172A]">
              Pemilik Kost Dekat UNNES?
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#475569]">
              Tingkatkan keterisian kamar lewat paket{" "}
              <strong className="font-semibold text-[#0F172A]">Listing Reguler</strong>{" "}
              atau{" "}
              <strong className="font-semibold text-[#047857]">KlikKost Verified</strong>{" "}
              (kunjungan verifikasi 1x). Konsultasi paket & biaya via Admin.
            </p>
            <a
              href={getAdminPartnershipWaUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-xs font-bold text-white transition-colors hover:bg-[#15803D]"
            >
              <MessageCircle size={15} />
              Hubungi Admin Kemitraan
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
            <ShieldCheck size={14} />
            Kemitraan Pemilik & Pengelola Kost UNNES
          </span>
          <h2 className="mt-3 text-xl font-bold text-[#0F172A] sm:text-2xl">
            Kelola kost sekitar UNNES? Publikasikan di KlikKost
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#475569]">
            Pilih layanan publikasi berbayar sesuai kebutuhan:{" "}
            <strong className="font-semibold text-[#0F172A]">Listing Reguler (Jasa Listing Fee)</strong>{" "}
            untuk tampil terstruktur di katalog, atau{" "}
            <strong className="font-semibold text-[#047857]">KlikKost Verified (Jasa Visit Verification 1x)</strong>{" "}
            untuk mendapat badge Verified, posisi prioritas atas, dan laporan inspeksi 4 pilar.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row lg:shrink-0">
          <a
            href={getAdminPartnershipWaUrl("REGULER")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100"
          >
            Info Listing Reguler
          </a>
          <a
            href={getAdminPartnershipWaUrl("VERIFIED")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
          >
            <MessageCircle size={17} />
            Daftar via WhatsApp Admin
          </a>
        </div>
      </div>
    </section>
  );
}
