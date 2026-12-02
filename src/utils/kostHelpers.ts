import type { KostListing } from "@/types";
import { formatRupiah } from "./formatRupiah";

export const KLIKKOST_ADMIN_WA =
  process.env.NEXT_PUBLIC_KLIKKOST_ADMIN_WA || "6281234567890";

export type KostSortOption =
  | "Prioritas Verified"
  | "Harga Terendah"
  | "Harga Tertinggi"
  | "Jarak Terdekat"
  | "Rating Tertinggi";

/**
 * Urutkan daftar kost dengan prioritas bisnis KlikKost:
 * Listing KlikKost Verified selalu tampil di urutan atas sebelum Listing Reguler.
 */
export function sortKostListings(
  listings: KostListing[],
  sortBy: string
): KostListing[] {
  const copy = [...listings];

  copy.sort((a, b) => {
    const tierDiff =
      (a.verificationTier === "VERIFIED" ? 0 : 1) -
      (b.verificationTier === "VERIFIED" ? 0 : 1);
    if (tierDiff !== 0) return tierDiff;

    switch (sortBy) {
      case "Harga Terendah":
        return a.pricing.monthlyRent - b.pricing.monthlyRent;
      case "Harga Tertinggi":
        return b.pricing.monthlyRent - a.pricing.monthlyRent;
      case "Jarak Terdekat":
        return a.distanceMeters - b.distanceMeters;
      case "Rating Tertinggi":
        return (b.rating ?? 0) - (a.rating ?? 0);
      case "Prioritas Verified":
      default: {
        // Prioritaskan kamar tersedia, lalu rating tertinggi, lalu jarak terdekat
        const availA = a.availableRooms > 0 ? 0 : 1;
        const availB = b.availableRooms > 0 ? 0 : 1;
        if (availA !== availB) return availA - availB;

        const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
        if (Math.abs(ratingDiff) > 0.05) return ratingDiff;

        return a.distanceMeters - b.distanceMeters;
      }
    }
  });

  return copy;
}

export function getDefaultKostInquiryMessage(kost: KostListing): string {
  const availability =
    kost.availableRooms > 0
      ? `Apakah masih ada dari ${kost.availableRooms} kamar yang tersedia?`
      : "Apakah ada kamar yang akan kosong dalam waktu dekat?";
  return `Halo, saya melihat ${kost.name} (${kost.genderType}, ${formatRupiah(
    kost.pricing.monthlyRent
  )}/bln) di KlikKost. ${availability}`;
}

export function getKostWhatsappUrl(
  kost: KostListing,
  customMessage?: string
): string {
  return getOwnerWhatsappUrl(
    kost.ownerWhatsapp,
    customMessage?.trim() || getDefaultKostInquiryMessage(kost)
  );
}

export function getOwnerWhatsappUrl(
  ownerWhatsapp: string,
  customMessage?: string
): string {
  const text = customMessage?.trim() || "Halo, saya ingin menanyakan informasi kost ini.";
  return `https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent(text)}`;
}

export function getAdminPartnershipWaUrl(paket?: "REGULER" | "VERIFIED"): string {
  const message =
    paket === "VERIFIED"
      ? "Halo Admin KlikKost, saya pemilik/pengelola kost di sekitar UNNES dan tertarik dengan Paket KlikKost Verified (Jasa Visit Verification). Mohon info biaya & prosedurnya."
      : paket === "REGULER"
      ? "Halo Admin KlikKost, saya pemilik/pengelola kost di sekitar UNNES dan tertarik mendaftarkan kost pada Paket Listing Reguler (Jasa Listing Fee). Mohon info detailnya."
      : "Halo Admin KlikKost, saya pemilik/pengelola kost di sekitar UNNES dan ingin menanyakan informasi paket Listing Reguler maupun KlikKost Verified.";
  return `https://wa.me/${KLIKKOST_ADMIN_WA}?text=${encodeURIComponent(message)}`;
}

export function getDepositDisplayLabel(kost: KostListing): string {
  if (kost.pricing.deposit !== null) {
    return kost.pricing.deposit === 0
      ? "Tanpa deposit"
      : formatRupiah(kost.pricing.deposit);
  }
  return kost.verificationTier === "VERIFIED" && !kost.pricing.hasHiddenFees
    ? "Tanpa deposit"
    : "Konfirmasi pemilik";
}

export function getPricingSummaryLine(kost: KostListing): string {
  if (kost.pricing.isAllIn) {
    return "All-In (Listrik, Air, WiFi termasuk)";
  }
  const parts: string[] = [];
  parts.push(
    kost.pricing.electricity === "Termasuk sewa"
      ? "Listrik termasuk"
      : kost.pricing.electricity === "Token terpisah"
      ? "Listrik token"
      : "Listrik cek pemilik"
  );
  if (kost.pricing.wifi === "Termasuk sewa") {
    parts.push("WiFi termasuk");
  }
  return parts.join(" · ");
}

export function estimateInitialMoveInCost(kost: KostListing): number | null {
  if (
    kost.pricing.electricity === "Belum dicantumkan" ||
    kost.pricing.water === "Belum dicantumkan"
  ) {
    return null;
  }
  return kost.pricing.monthlyRent + (kost.pricing.deposit ?? 0);
}
