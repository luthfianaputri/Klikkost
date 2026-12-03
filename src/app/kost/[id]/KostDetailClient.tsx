"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Gauge,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Ruler,
  Scale,
  Share2,
  ShieldCheck,
  Snowflake,
  Star,
  UserCheck,
  Wifi,
} from "lucide-react";

import type { KostListing } from "@/types";
import {
  formatDateIndonesian,
  formatRupiah,
  isOlderThan30Days,
} from "@/utils/formatRupiah";
import {
  estimateInitialMoveInCost,
  getDefaultKostInquiryMessage,
  getDepositDisplayLabel,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";
import { useSavedStore } from "@/store/savedStore";
import { useCompareStore } from "@/store/compareStore";
import { useContactStore } from "@/store/contactStore";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/Modal";
import MapCanvas from "@/components/map/MapCanvas";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import {
  NEARBY_POI_RADIUS_METERS,
  useNearbyPois,
} from "@/hooks/useNearbyPois";

const ALL_POI_CATEGORIES = POI_CATEGORY_CONFIG.map(({ category }) => category);

export default function KostDetailClient({
  kost,
}: {
  kost: KostListing | null;
}) {
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const photoCount = kost?.photos.length ?? 0;

  useEffect(() => {
    if (!galleryOpen || photoCount < 2) return;

    function handleGalleryKeys(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        setActiveImage((current) => (current - 1 + photoCount) % photoCount);
      } else if (event.key === "ArrowRight") {
        setActiveImage((current) => (current + 1) % photoCount);
      }
    }

    window.addEventListener("keydown", handleGalleryKeys);
    return () => window.removeEventListener("keydown", handleGalleryKeys);
  }, [galleryOpen, photoCount]);

  const { savedIds, toggleSaved } = useSavedStore();
  const { compareIds, toggleCompare } = useCompareStore();
  const addContact = useContactStore((state) => state.addContact);
  const { nearbyPois, poiLoading, poiError, retryPois } = useNearbyPois(
    kost ? kost.coordinates : null,
    NEARBY_POI_RADIUS_METERS,
    kost?.slug
  );

  if (!kost) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8">
          <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
            Kost tidak ditemukan
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Data kost yang kamu cari mungkin sudah dihapus atau tidak aktif lagi.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold !text-white hover:bg-[#065F46]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
    );
  }

  const isSaved = savedIds.includes(kost.id);
  const isCompared = compareIds.includes(kost.id);
  const isVerified = kost.verificationTier === "VERIFIED";
  const isFull = kost.availableRooms === 0;
  const stale = kost.updatedAt ? isOlderThan30Days(kost.updatedAt) : false;
  const initialCost = estimateInitialMoveInCost(kost);
  const activeImageIndex = Math.min(activeImage, kost.photos.length - 1);
  const activePhoto = kost.photos[activeImageIndex];
  const visiblePhotos = kost.photos.slice(0, 3);
  const extraPhotoCount = Math.max(0, kost.photos.length - visiblePhotos.length);

  function openGallery(index: number) {
    setActiveImage(index);
    setGalleryOpen(true);
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleWhatsApp() {
    if (!kost || !kost.ownerWhatsapp) return;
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
    <main className="min-h-[100dvh] bg-[#F8FAFC] pb-32 text-[#475569]">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
          >
            <ArrowLeft size={18} />
            Kembali
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleCompare(kost.id)}
              aria-label={
                isCompared
                  ? "Keluarkan dari perbandingan"
                  : "Tambah ke perbandingan"
              }
              aria-pressed={isCompared}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                isCompared
                  ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50"
              }`}
            >
              <Scale size={16} />
              <span className="hidden sm:inline">
                {isCompared ? "Dibandingkan" : "Bandingkan"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleSaved(kost.id)}
              aria-label={isSaved ? "Hapus dari tersimpan" : "Simpan kost"}
              aria-pressed={isSaved}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50"
            >
              <Heart
                size={18}
                fill={isSaved ? "#E11D48" : "none"}
                color={isSaved ? "#E11D48" : "currentColor"}
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Salin tautan kost"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569] hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check size={16} className="text-[#047857]" />
                  <span className="hidden sm:inline text-[#047857]">Disalin</span>
                </>
              ) : (
                <Share2 size={16} />
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* BREADCRUMB */}
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[#64748B] sm:text-sm">
          <Link href="/" className="hover:text-[#047857]">
            Beranda
          </Link>
          {" / "}
          <span>{kost.area}</span>
          {" / "}
          <span className="font-medium text-[#0F172A]">{kost.name}</span>
        </nav>

        {/* HEADER TITLE & BADGES */}
        <section className="mb-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gender">{kost.genderType}</Badge>
            {isVerified ? (
              <Badge variant="verified">
                <ShieldCheck size={14} />
                KlikKost Verified
              </Badge>
            ) : (
              <Badge variant="regular">Listing Reguler · Info Pemilik</Badge>
            )}
            <Badge variant={isFull ? "danger" : "default"} className="tabular-nums">
              {isFull
                ? "Kamar Penuh"
                : `Tersedia ${kost.availableRooms} kamar`}
            </Badge>
            {kost.rating !== undefined && (
              <Badge variant="warning" className="tabular-nums">
                <Star size={13} className="fill-[#D97706] text-[#D97706]" />
                {kost.rating.toFixed(1)}
                {kost.reviewCount ? ` (${kost.reviewCount} ulasan)` : ""}
              </Badge>
            )}
          </div>

          <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-heading text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                {kost.name}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#475569]">
                <MapPin size={16} className="shrink-0 text-[#047857]" />
                {kost.address}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1 font-medium text-[#0F172A]">
                  <Ruler size={14} className="text-[#047857]" />
                  Ukuran kamar: {kost.roomSize}
                </span>
                <span>·</span>
                <span className={stale ? "font-medium text-[#D97706]" : ""}>
                  {kost.updatedAtLabel}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 md:text-right">
              <p className="text-xs font-medium text-[#64748B]">
                Harga sewa mulai
              </p>
              <p className="mt-0.5 font-heading text-2xl font-extrabold tabular-nums text-[#0F172A]">
                {formatRupiah(kost.pricing.monthlyRent)}
                <span className="text-sm font-normal text-[#64748B]">/bln</span>
              </p>
            </div>
          </div>
        </section>

        {/* COMBINED VIDEO AND PHOTO GALLERY */}
        <section aria-label="Galeri media kost" className="mb-6">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#E2E8F0] bg-slate-950 lg:aspect-auto lg:h-[420px]">
              {kost.videoWalkthroughUrl ? (
                <>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster={kost.photos[0]?.url}
                    className="absolute inset-0 h-full w-full object-contain"
                  >
                    <source
                      src={kost.videoWalkthroughUrl}
                      type="video/mp4"
                    />
                    Browser Anda tidak mendukung pemutar video HTML5.
                  </video>
                  <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                    <Play size={13} className="fill-white" />
                    Video Walkthrough 30 Detik
                  </span>
                </>
              ) : activePhoto ? (
                <button
                  type="button"
                  onClick={() => openGallery(activeImageIndex)}
                  aria-label="Buka foto kost ukuran besar"
                  className="absolute inset-0"
                >
                  <Image
                    src={activePhoto.url}
                    alt={activePhoto.caption || kost.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 75vw"
                    unoptimized
                    className="object-cover"
                  />
                </button>
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-sm text-slate-300">
                  Foto dan video belum tersedia
                </span>
              )}
            </div>

            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:h-[420px] lg:flex-col lg:justify-center lg:overflow-hidden lg:p-0">
              {visiblePhotos.map((photo, index) => (
                <button
                  key={`${photo.url}-${index}`}
                  type="button"
                  onClick={() => openGallery(index)}
                  aria-label={`Lihat foto ${index + 1} ukuran besar`}
                  aria-pressed={activeImageIndex === index}
                  className={`relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border-2 transition-colors lg:h-32 lg:w-full lg:flex-none ${
                    activeImageIndex === index
                      ? "border-[#047857]"
                      : "border-[#E2E8F0]"
                  }`}
                >
                  <Image
                    src={photo.url}
                    alt={photo.caption || `Foto ${index + 1}`}
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 144px, 25vw"
                    className="object-cover"
                  />
                  {extraPhotoCount > 0 && index === visiblePhotos.length - 1 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-sm font-bold text-white">
                      +{extraPhotoCount} Foto
                    </span>
                  )}
                  {photo.isUnfilteredStandard && (
                    <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full bg-[#047857]/90 px-2 py-1 text-[10px] font-semibold text-white">
                      <Camera size={11} />
                      Standar
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>

        {galleryOpen && activePhoto && (
          <Modal
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            subtitle={`Foto ${activeImageIndex + 1} dari ${photoCount}`}
            title={kost.name}
            className="max-w-5xl"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-950 sm:aspect-video">
              <Image
                src={activePhoto.url}
                alt={activePhoto.caption || kost.name}
                fill
                sizes="(max-width: 768px) 100vw, 80vw"
                unoptimized
                className="object-contain"
              />
              {photoCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage(
                        (current) => (current - 1 + photoCount) % photoCount
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImage((current) => (current + 1) % photoCount)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>
            {activePhoto.caption && (
              <p className="mt-3 text-center text-sm text-[#475569]">
                {activePhoto.caption}
              </p>
            )}
          </Modal>
        )}

        {/* MAIN CONTENT GRID */}
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* REGULAR CAUTION BANNER OR 4-PILLAR VERIFIED INSPECTION */}
            {isVerified && kost.inspectionReport ? (
              <section className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <ShieldCheck size={22} />
                    </div>
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#0F172A] sm:text-xl">
                        Laporan Inspeksi 4 Pilar KlikKost
                      </h2>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        Hasil kunjungan fisik langsung tim KlikKost di lokasi
                      </p>
                    </div>
                  </div>
                  {kost.verifiedAt && (
                    <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
                      Terverifikasi {formatDateIndonesian(kost.verifiedAt)}
                    </span>
                  )}
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {/* Pilar 1: Kondisi Fisik & Sanitasi */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#047857]">
                        <CheckCircle2 size={15} />
                        1. Fisik & Sanitasi
                      </span>
                      <Badge
                        variant={
                          kost.inspectionReport.sanitation.status === "Lolos"
                            ? "verified"
                            : "warning"
                        }
                      >
                        {kost.inspectionReport.sanitation.status}
                      </Badge>
                    </div>
                    <p className="mt-2.5 text-sm font-medium text-[#0F172A]">
                      {kost.inspectionReport.sanitation.summary}
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-[#475569]">
                      <p>
                        Kelembapan:{" "}
                        <strong className="text-[#0F172A]">
                          {kost.inspectionReport.sanitation.humidity}
                        </strong>
                      </p>
                      <p>
                        Sirkulasi:{" "}
                        <strong className="text-[#0F172A]">
                          {kost.inspectionReport.sanitation.ventilation}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Pilar 2: Uji Utilitas Nyata */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#047857]">
                        <Gauge size={15} />
                        2. Uji Utilitas Nyata
                      </span>
                      <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#047857]">
                        {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-2 text-xs text-[#475569]">
                      <p className="flex items-start gap-2">
                        <Wifi size={14} className="mt-0.5 shrink-0 text-[#047857]" />
                        <span>
                          Speedtest WiFi terukur{" "}
                          <strong className="tabular-nums text-[#0F172A]">
                            {kost.inspectionReport.utilities.wifiSpeedMbps} Mbps
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Droplets size={14} className="mt-0.5 shrink-0 text-[#047857]" />
                        <span>
                          Air:{" "}
                          <strong className="text-[#0F172A]">
                            {kost.inspectionReport.utilities.waterQuality}
                          </strong>{" "}
                          — {kost.inspectionReport.utilities.waterFlow}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Pilar 3: Validasi Legalitas & Pengelola */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#047857]">
                        <UserCheck size={15} />
                        3. Legalitas & Pengelola
                      </span>
                      {kost.inspectionReport.hostValidation.antiFraudVerified && (
                        <Badge variant="verified">Anti-Penipuan</Badge>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-[#0F172A]">
                      {kost.inspectionReport.hostValidation.verifiedOwnerName}
                    </p>
                    <p className="mt-1 text-xs text-[#475569]">
                      Peran terverifikasi:{" "}
                      <strong className="text-[#0F172A]">
                        {kost.inspectionReport.hostValidation.role}
                      </strong>
                      . Identitas dan pengelolaan properti dicek langsung di tempat.
                    </p>
                  </div>

                  {/* Pilar 4: Dokumentasi Riil Tanpa Filter */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#047857]">
                      <Camera size={15} />
                      4. Dokumentasi Riil
                    </span>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-[#0F172A]">
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-[#047857]" />
                        {kost.inspectionReport.documentation.noWideAngleLens
                          ? "Foto sudut standar (tanpa lensa wide menipu)"
                          : "Foto dokumentasi tim KlikKost"}
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} className="text-[#047857]" />
                        {kost.inspectionReport.documentation.hasVideoWalkthrough
                          ? "Video walkthrough 30 detik tersedia"
                          : "Dokumentasi foto terverifikasi"}
                      </li>
                    </ul>
                  </div>
                </div>

              </section>
            ) : (
              <section
                role="note"
                className="rounded-2xl border border-amber-200 bg-[#FFFBEB] p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#D97706]">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#0F172A] sm:text-lg">
                      Listing Reguler — Belum Melalui Inspeksi Fisik KlikKost
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-[#475569]">
                      Foto, harga, dan spesifikasi pada halaman ini berasal langsung dari pemilik kost (Paket Listing Reguler). KlikKost belum menguji kondisi air, kecepatan WiFi, sanitasi, maupun dokumen pengelola di lokasi.
                    </p>
                    <ul className="mt-3 space-y-1 text-xs font-medium text-amber-900">
                      <li>• Disarankan survei langsung ke lokasi sebelum membayar DP/sewa.</li>
                      <li>• Pastikan konfirmasi ulang biaya listrik, air, dan deposit via WhatsApp pemilik.</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* DESKRIPSI */}
            {kost.description && (
              <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Tentang Kost
                </h2>
                <p className="mt-3 text-sm leading-7 text-[#475569]">
                  {kost.description}
                </p>
              </section>
            )}

            {/* FASILITAS */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                Fasilitas Kamar & Bersama
              </h2>

              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Fasilitas Kamar ({kost.roomSize})
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {kost.roomFacilities.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A]"
                    >
                      {item === "AC" && <Snowflake size={14} className="text-[#047857]" />}
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 border-t border-[#E2E8F0] pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Fasilitas Bersama
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {kost.sharedFacilities.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* PERATURAN KOST (WAJIB ADA) */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                Peraturan & Ketentuan Kost
              </h2>
              <ul className="mt-4 space-y-2.5">
                {kost.rules.map((rule, index) => (
                  <li
                    key={`${rule}-${index}`}
                    className="flex items-start gap-2.5 text-sm text-[#475569]"
                  >
                    <Check
                      size={16}
                      className="mt-0.5 shrink-0 text-[#047857]"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* RINCIAN BIAYA TRANSPARAN */}
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Rincian Biaya Transparan
                </h2>
                {kost.pricing.isAllIn && (
                  <Badge variant="verified">Biaya All-In</Badge>
                )}
              </div>

              <div className="mt-4 divide-y divide-[#E2E8F0] text-sm">
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#475569]">Sewa kamar per bulan</span>
                  <span className="font-semibold tabular-nums text-[#0F172A]">
                    {formatRupiah(kost.pricing.monthlyRent)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#475569]">Listrik</span>
                  <span className="font-medium text-[#0F172A]">
                    {kost.pricing.electricity}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#475569]">Air bersih</span>
                  <span className="font-medium text-[#0F172A]">
                    {kost.pricing.water}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#475569]">WiFi</span>
                  <span className="font-medium text-[#0F172A]">
                    {kost.pricing.wifi}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-[#475569]">Uang jaminan / Deposit</span>
                  <span className="font-medium tabular-nums text-[#0F172A]">
                    {getDepositDisplayLabel(kost)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F8FAFC] p-4">
                <span className="text-sm font-bold text-[#0F172A]">
                  Estimasi bayar awal
                </span>
                <span className="font-heading text-lg font-extrabold tabular-nums text-[#047857]">
                  {initialCost !== null
                    ? formatRupiah(initialCost)
                    : "Konfirmasi pemilik"}
                </span>
              </div>

              {isVerified && !kost.pricing.hasHiddenFees ? (
                <p className="mt-3 text-xs font-medium text-[#047857]">
                  ✓ Rincian biaya telah dikonfirmasi tim KlikKost tanpa pungutan tersembunyi.
                </p>
              ) : (
                <p className="mt-3 text-xs text-[#D97706]">
                  * Sebagian komponen biaya belum lengkap atau berasal dari input mandiri pemilik. Pastikan total tagihan via WhatsApp sebelum membayar.
                </p>
              )}
            </section>
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                Lokasi & Akses UNNES
              </h2>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Kawasan</span>
                  <span className="font-semibold text-[#0F172A]">
                    {kost.area}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Jarak ke UNNES</span>
                  <span className="font-bold tabular-nums text-[#047857]">
                    {kost.distanceMeters} m
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Fakultas terdekat</span>
                  <span className="font-semibold text-[#0F172A]">
                    {kost.nearestFaculties.join(", ")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">Ketersediaan</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      isFull ? "text-rose-600" : "text-[#047857]"
                    }`}
                  >
                    {isFull
                      ? "Penuh"
                      : `${kost.availableRooms} kamar tersedia`}
                  </span>
                </div>
              </div>

              <div className="mt-4 h-56 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <MapCanvas
                  kosts={[kost]}
                  selectedId={kost.id}
                  pois={nearbyPois}
                  visiblePoiCategories={ALL_POI_CATEGORIES}
                  poiRadiusMeters={NEARBY_POI_RADIUS_METERS}
                  compact
                  enableClustering={false}
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>
                  {poiLoading
                    ? "Memuat tempat sekitar..."
                    : poiError
                      ? nearbyPois.some((poi) => poi.isApproximate)
                        ? "Data asli gagal dimuat; lokasi contoh ditampilkan."
                        : "Tempat sekitar belum tersedia."
                      : `${nearbyPois.length} tempat sekitar dalam ${NEARBY_POI_RADIUS_METERS} m${nearbyPois.some((poi) => poi.isApproximate) ? " · termasuk lokasi contoh" : ""}`}
                </span>
                {poiError && (
                  <button
                    type="button"
                    onClick={retryPois}
                    aria-label="Muat ulang tempat sekitar"
                    className="inline-flex min-h-8 items-center font-semibold text-[#047857] hover:underline"
                  >
                    Coba lagi
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-2">
                <Link
                  href={`/rute/${kost.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-semibold !text-white transition-colors hover:bg-[#065F46]"
                >
                  <MapPin size={16} />
                  Lihat Rute ke UNNES
                </Link>
                <Link
                  href={`/peta?kost=${kost.slug}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100"
                >
                  Buka di Peta Lengkap
                </Link>
              </div>
            </section>

          </aside>
        </div>
      </div>

      {/* STICKY BOTTOM CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl justify-end">
          <button
            type="button"
            onClick={handleWhatsApp}
            disabled={!kost.ownerWhatsapp}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white transition-colors hover:bg-[#15803D] disabled:opacity-50 sm:w-auto"
          >
            <MessageCircle size={18} />
            {kost.ownerWhatsapp
              ? "Hubungi Pemilik via WhatsApp"
              : "WhatsApp belum tersedia"}
          </button>
        </div>
      </div>
    </main>
  );
}
