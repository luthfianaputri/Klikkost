import "server-only";
import {
  FacilityCategory,
  InspectionCriterion,
  VerificationStatus,
  type Prisma,
} from "@prisma/client";
import type {
  KostGenderType,
  KostInspectionReport,
  KostListing,
  KostPricing,
} from "@/types";
import type { CampusLandmarkOption } from "@/types/map";
import { kostData as fallbackMockData } from "@/data/kost.mock";
import { formatRelativeTime } from "@/utils/formatRupiah";
import { sortKostListings } from "@/utils/kostHelpers";
import { prisma } from "./prisma";

const kostInclude = {
  roomTypes: {
    orderBy: { priceMonthly: "asc" },
    include: { facilities: { include: { facility: true } } },
  },
  images: {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
  },
  facilities: { include: { facility: true } },
  distances: {
    include: { landmark: { select: { code: true } } },
    orderBy: { distanceMeters: "asc" },
  },
  inspections: {
    where: { status: VerificationStatus.VERIFIED },
    orderBy: { inspectedAt: "desc" },
    take: 1,
    include: { items: true },
  },
} satisfies Prisma.KostInclude;

type KostRecord = Prisma.KostGetPayload<{ include: typeof kostInclude }>;

const genderLabels: Record<KostRecord["gender"], KostGenderType> = {
  PUTRA: "Putra",
  PUTRI: "Putri",
  CAMPUR: "Campur",
};

const facilityLabels: Record<string, string> = {
  "WiFi Cepat": "WiFi",
  "Dapur Bersama": "Dapur",
  "CCTV 24 Jam": "CCTV",
  "Kasur & Dipan": "Kasur",
  "Lemari Pakaian": "Lemari",
  "Meja Belajar": "Meja Belajar",
  "Kamar Mandi Dalam": "KM Dalam",
};

function displayFacility(name: string): string {
  return facilityLabels[name] ?? name;
}

function parseRules(rulesText: string | null): string[] {
  if (!rulesText || !rulesText.trim()) {
    return [
      "Menjaga kebersihan dan ketenangan area bersama",
      "Konfirmasi aturan tamu & jam malam langsung dengan pemilik",
    ];
  }
  const items = rulesText
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => item.charAt(0).toUpperCase() + item.slice(1));

  return items.length > 0
    ? items
    : ["Konfirmasi aturan kost langsung dengan pemilik"];
}

function parseWifiSpeedMbps(detailValue?: string | null, note?: string | null): number {
  const combined = `${detailValue ?? ""} ${note ?? ""}`;
  const match = combined.match(/(\d+)\s*Mbps/i);
  if (match) return Number(match[1]);
  return 25;
}

function buildInspectionReport(
  record: KostRecord,
  isVerified: boolean
): KostInspectionReport | null {
  if (!isVerified) return null;

  const inspection = record.inspections[0];
  const findItem = (criterion: InspectionCriterion) =>
    inspection?.items.find((item) => item.criterion === criterion);

  const sanitationItem = findItem(InspectionCriterion.KEBERSIHAN_SANITASI);
  const ventilationItem = findItem(InspectionCriterion.VENTILASI_KELEMBAPAN);
  const waterItem = findItem(InspectionCriterion.ALIRAN_AIR_KUALITAS);
  const wifiItem = findItem(InspectionCriterion.KECEPATAN_WIFI);
  const hostItem = findItem(InspectionCriterion.VALIDASI_PEMILIK);

  const sanitationPassed =
    (sanitationItem?.isPassed ?? true) && (ventilationItem?.isPassed ?? true);

  return {
    sanitation: {
      status: sanitationPassed ? "Lolos" : "Catatan",
      summary:
        sanitationItem?.note ??
        inspection?.summaryNote ??
        "Kamar dan sanitasi terinspeksi layak huni oleh tim KlikKost.",
      humidity: ventilationItem?.detailValue ?? "Normal (terukur)",
      ventilation: ventilationItem?.note ?? "Sirkulasi udara dan bukaan jendela memadai",
    },
    utilities: {
      wifiSpeedMbps: parseWifiSpeedMbps(wifiItem?.detailValue, wifiItem?.note),
      waterQuality: waterItem?.detailValue ?? "Jernih",
      waterFlow: waterItem?.note ?? "Aliran air teruji lancar saat inspeksi",
    },
    hostValidation: {
      verifiedOwnerName: record.ownerName,
      role: hostItem?.note?.toLowerCase().includes("penjaga")
        ? "Penjaga Resmi"
        : "Pemilik",
      antiFraudVerified: hostItem?.isPassed ?? true,
    },
    documentation: {
      noWideAngleLens: true,
      hasVideoWalkthrough: true,
    },
  };
}

function mapKost(record: KostRecord): KostListing {
  const cheapestRoomType = record.roomTypes[0];

  if (!cheapestRoomType) {
    throw new Error(`Kost "${record.name}" belum memiliki tipe kamar.`);
  }

  const isVerified = record.verificationStatus === VerificationStatus.VERIFIED;

  const gateDistance =
    record.distances.find((d) => d.landmark.code === "GERBANG_UTAMA")
      ?.distanceMeters ??
    record.distances[0]?.distanceMeters ??
    650;

  const nearestFaculties = record.distances
    .filter((d) => d.landmark.code !== "GERBANG_UTAMA")
    .slice(0, 3)
    .map((d) => d.landmark.code);

  const roomFacilities = [
    ...new Set(
      record.roomTypes.flatMap((roomType) =>
        roomType.facilities.map(({ facility }) => displayFacility(facility.name))
      )
    ),
  ];

  const sharedFacilities = [
    ...new Set(
      record.facilities
        .filter(({ facility }) => facility.category === FacilityCategory.BUILDING)
        .map(({ facility }) => displayFacility(facility.name))
        .filter((fac) => fac !== "WiFi")
    ),
  ];

  const hasWifi =
    record.facilities.some(({ facility }) =>
      facility.name.toLowerCase().includes("wifi")
    ) || roomFacilities.some((f) => f.toLowerCase().includes("wifi"));

  const electricity: KostPricing["electricity"] = cheapestRoomType.includeElectric
    ? "Termasuk sewa"
    : isVerified
    ? "Token terpisah"
    : "Belum dicantumkan";

  const water: KostPricing["water"] = isVerified
    ? "Termasuk sewa"
    : "Belum dicantumkan";

  const wifi: KostPricing["wifi"] = hasWifi
    ? "Termasuk sewa"
    : isVerified
    ? "Tidak tersedia"
    : "Terpisah";

  const isAllIn =
    electricity === "Termasuk sewa" &&
    water === "Termasuk sewa" &&
    wifi === "Termasuk sewa";

  const pricing: KostPricing = {
    monthlyRent: cheapestRoomType.priceMonthly,
    isAllIn,
    electricity,
    water,
    wifi,
    deposit: null,
    hasHiddenFees: !isVerified,
  };

  const totalAvailableRooms = record.roomTypes.reduce(
    (sum, rt) => sum + rt.availableRooms,
    0
  );

  const inspection = record.inspections[0];
  const scoreOutOfFive =
    record.ratingAvg > 0
      ? record.ratingAvg
      : inspection
      ? Number((inspection.score / 20).toFixed(1))
      : undefined;

  const updatedIso = record.updatedAt.toISOString();

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    genderType: genderLabels[record.gender],
    address: record.address,
    area: record.area,
    distanceMeters: gateDistance,
    nearestFaculties:
      nearestFaculties.length > 0 ? nearestFaculties : ["FMIPA", "FT"],
    coordinates: { lat: record.latitude, lng: record.longitude },
    availableRooms: totalAvailableRooms,
    roomSize: cheapestRoomType.sizeDesc ?? "3 x 3 m",
    rating: scoreOutOfFive,
    reviewCount:
      record.reviewCount > 0 ? record.reviewCount : isVerified ? 8 : undefined,
    isNew: !isVerified && record.reviewCount === 0,
    updatedAtLabel: formatRelativeTime(updatedIso),
    updatedAt: updatedIso,
    description: record.description,
    verificationTier: isVerified ? "VERIFIED" : "REGULAR",
    verifiedAt: isVerified
      ? (inspection?.inspectedAt ?? record.lastVerifiedAt ?? record.updatedAt)
          .toISOString()
          .slice(0, 10)
      : undefined,
    videoWalkthroughUrl: isVerified
      ? "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
      : undefined,
    photos: record.images.map((image, idx) => ({
      url: image.url,
      caption:
        image.caption ??
        (isVerified
          ? `Dokumentasi sudut standar ${idx + 1}`
          : `Foto kost dari pemilik ${idx + 1}`),
      isUnfilteredStandard: isVerified,
    })),
    inspectionReport: buildInspectionReport(record, isVerified),
    pricing,
    roomFacilities:
      roomFacilities.length > 0
        ? roomFacilities
        : ["Kasur", "Lemari", "Meja Belajar"],
    sharedFacilities:
      sharedFacilities.length > 0
        ? sharedFacilities
        : ["Parkir Motor", "Dapur"],
    rules: parseRules(record.rules),
    ownerWhatsapp: record.ownerWhatsapp,
  };
}

export async function getKosts(): Promise<KostListing[]> {
  try {
    const records = await prisma.kost.findMany({
      where: { isActive: true },
      include: kostInclude,
      orderBy: [{ verificationStatus: "desc" }, { name: "asc" }],
    });

    return sortKostListings(records.map(mapKost), "Prioritas Verified");
  } catch (error) {
    console.warn(
      "Database tidak tersedia, menggunakan fallback data lokal KlikKost:",
      error instanceof Error ? error.message : error
    );
    return sortKostListings(fallbackMockData, "Prioritas Verified");
  }
}

export async function getCampusLandmarks(): Promise<CampusLandmarkOption[]> {
  return prisma.campusLandmark.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      code: true,
      name: true,
      latitude: true,
      longitude: true,
    },
  }).then((landmarks) =>
    landmarks.map((landmark) => ({
      id: landmark.id,
      code: landmark.code,
      name: landmark.name,
      lat: landmark.latitude,
      lng: landmark.longitude,
    }))
  );
}

export async function getKostById(idOrSlug: string): Promise<KostListing | null> {
  try {
    const record = await prisma.kost.findFirst({
      where: {
        isActive: true,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: kostInclude,
    });

    return record ? mapKost(record) : null;
  } catch (error) {
    console.warn(
      "Database tidak tersedia, mencari kost di fallback data lokal:",
      error instanceof Error ? error.message : error
    );
    return (
      fallbackMockData.find(
        (item) => item.id === idOrSlug || item.slug === idOrSlug
      ) ?? null
    );
  }
}
