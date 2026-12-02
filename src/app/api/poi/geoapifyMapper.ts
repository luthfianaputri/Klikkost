import type { PoiCategory } from "@/types/map";

export interface MappedPoi {
  poi: {
    id: string;
    name: string;
    category: PoiCategory;
    lat: number;
    lng: number;
  };
  hasExplicitName: boolean;
  elementType: string;
  metadataCount: number;
}

type ResolvePoiName = (
  tags: Record<string, unknown>,
  category: PoiCategory
) => { name: string; hasExplicitName: boolean };

const GEOAPIFY_POI_CATEGORIES: Partial<Record<PoiCategory, readonly string[]>> = {
  laundry: ["service.cleaning.laundry"],
  repair: ["service.vehicle.repair"],
  food: [
    "catering.restaurant",
    "catering.cafe",
    "catering.fast_food",
    "catering.food_court",
  ],
  convenience: ["commercial.convenience", "commercial.supermarket"],
  copyshop: ["commercial.stationery"],
  atm: ["service.financial.atm", "service.financial.bank"],
  pharmacy: [
    "healthcare.pharmacy",
    "commercial.health_and_beauty.pharmacy",
  ],
  worship: ["religion.place_of_worship"],
};

export const GEOAPIFY_CATEGORIES = [
  ...new Set(
    Object.values(GEOAPIFY_POI_CATEGORIES).flatMap(
      (categories) => categories ?? []
    )
  ),
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getTagText(tags: Record<string, unknown>, key: string) {
  const value = tags[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isCopyshopName(name: string) {
  return /\b(fotocopy|fotokopi|foto\s*copy|photocopy|copy|printing?|percetakan|cetak)\b/i.test(
    name
  );
}

export function mapGeoapifyFeatures(
  payload: unknown,
  resolveName: ResolvePoiName
): MappedPoi[] {
  if (!isRecord(payload) || !Array.isArray(payload.features)) {
    throw new Error("Format data Geoapify tidak valid.");
  }

  return payload.features.flatMap((feature: unknown) => {
    if (
      !isRecord(feature) ||
      !isRecord(feature.properties) ||
      !isRecord(feature.geometry) ||
      feature.geometry.type !== "Point" ||
      !Array.isArray(feature.geometry.coordinates)
    ) {
      return [];
    }

    const properties = feature.properties;
    const [lng, lat] = feature.geometry.coordinates;
    if (
      typeof lat !== "number" ||
      !Number.isFinite(lat) ||
      typeof lng !== "number" ||
      !Number.isFinite(lng)
    ) {
      return [];
    }

    const categories = Array.isArray(properties.categories)
      ? properties.categories.filter(
          (category): category is string => typeof category === "string"
        )
      : [];
    const matchingCategories = Object.entries(
      GEOAPIFY_POI_CATEGORIES
    ).flatMap(([category, providerCategories]) =>
      providerCategories?.some((providerCategory) =>
        categories.includes(providerCategory)
      )
        ? [category as PoiCategory]
        : []
    );
    if (!matchingCategories.length) return [];

    const explicitName = getTagText(properties, "name");
    const elementId =
      getTagText(properties, "place_id") ??
      (typeof feature.id === "string" || typeof feature.id === "number"
        ? String(feature.id)
        : `${lat.toFixed(6)},${lng.toFixed(6)}`);
    const metadataCount = Object.values(properties).filter(
      (value) => value !== null && value !== undefined && String(value).trim()
    ).length;

    return matchingCategories.flatMap((category) => {
      if (
        category === "copyshop" &&
        (!explicitName || !isCopyshopName(explicitName))
      ) {
        return [];
      }

      const { name, hasExplicitName } = resolveName(properties, category);
      return [
        {
          poi: {
            id: `geoapify/${elementId}:${category}`,
            name,
            category,
            lat,
            lng,
          },
          hasExplicitName,
          elementType: "geoapify",
          metadataCount,
        },
      ];
    });
  });
}
