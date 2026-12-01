export type KostGenderType = "Putra" | "Putri" | "Campur";

export type VerificationTier = "VERIFIED" | "REGULAR";

export interface KostPhoto {
  url: string;
  caption: string;
  isUnfilteredStandard?: boolean;
}

export interface KostInspectionReport {
  sanitation: {
    status: "Lolos" | "Catatan";
    summary: string;
    humidity: string;
    ventilation: string;
  };
  utilities: {
    wifiSpeedMbps: number;
    waterQuality: string;
    waterFlow: string;
  };
  hostValidation: {
    verifiedOwnerName: string;
    role: "Pemilik" | "Penjaga Resmi";
    antiFraudVerified: boolean;
  };
  documentation: {
    noWideAngleLens: boolean;
    hasVideoWalkthrough: boolean;
  };
}

export interface KostPricing {
  monthlyRent: number;
  isAllIn: boolean;
  electricity: "Termasuk sewa" | "Token terpisah" | "Belum dicantumkan";
  water: "Termasuk sewa" | "Iuran bulanan" | "Belum dicantumkan";
  wifi: "Termasuk sewa" | "Tidak tersedia" | "Terpisah";
  deposit: number | null; // null = "Tanpa deposit" atau "Konfirmasi pemilik"
  hasHiddenFees: boolean;
}

export interface KostListing {
  id: string;
  slug: string;
  name: string;
  genderType: KostGenderType;
  address: string;
  area: string;
  distanceMeters: number;
  nearestFaculties: string[];
  coordinates: { lat: number; lng: number };
  availableRooms: number; // 0 = Penuh
  roomSize: string;
  rating?: number;
  reviewCount?: number;
  isNew?: boolean;
  updatedAtLabel: string;
  description?: string;
  updatedAt?: string;

  // Tiering & Verifikasi (Kunci Model Bisnis)
  verificationTier: VerificationTier;
  verifiedAt?: string;
  videoWalkthroughUrl?: string;
  photos: KostPhoto[];

  // Laporan 4 Pilar (WAJIB null jika verificationTier === 'REGULAR')
  inspectionReport: KostInspectionReport | null;

  // Rincian Biaya Transparan (Sinkron antara Card & Detail)
  pricing: KostPricing;

  roomFacilities: string[];
  sharedFacilities: string[];
  rules: string[];
  ownerWhatsapp: string;
}

export type ContactStatus =
  | "DRAFT"
  | "WA_SENT"
  | "AVAILABLE"
  | "UNAVAILABLE"
  | "VISIT_REQUESTED"
  | "VISIT_CONFIRMED"
  | "VISITED"
  | "NOT_SUITABLE"
  | "PROCEED_RENT";

export interface ContactHistory {
  id: string;
  kostId: string;
  status: ContactStatus;
  pesan: string;
  waktu: string;
  tanggalVisit?: string;
  jamVisit?: string;
  catatanVisit?: string;
  adminNote?: string;
}
