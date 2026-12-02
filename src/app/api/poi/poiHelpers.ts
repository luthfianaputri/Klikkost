import { UNNES_MAP_CENTER } from "@/constants/map";
import {
  POI_CATEGORY_LABELS,
  type MapCoordinate,
  type PoiCategory,
} from "@/types/map";
import type { MappedPoi } from "./geoapifyMapper";

export const DEFAULT_SEARCH_RADIUS_METERS = 2_000;
export const MIN_RADIUS_METERS = 300;
export const MAX_RADIUS_METERS = 3_000;
export const POI_SOURCE_TIMEOUT_MS = 9_000;
export const OVERPASS_QUERY_TIMEOUT_SECONDS = 10;

export const POI_TAGS: {
  key: "shop" | "amenity";
  value: string;
  category: PoiCategory;
}[] = [
  { key: "shop", value: "laundry", category: "laundry" },
  { key: "shop", value: "car_repair", category: "repair" },
  { key: "shop", value: "motorcycle_repair", category: "repair" },
  { key: "amenity", value: "restaurant", category: "food" },
  { key: "amenity", value: "cafe", category: "food" },
  { key: "amenity", value: "fast_food", category: "food" },
  { key: "amenity", value: "food_court", category: "food" },
  { key: "shop", value: "convenience", category: "convenience" },
  { key: "shop", value: "supermarket", category: "convenience" },
  { key: "shop", value: "copyshop", category: "copyshop" },
  { key: "amenity", value: "atm", category: "atm" },
  { key: "amenity", value: "bank", category: "atm" },
  { key: "amenity", value: "pharmacy", category: "pharmacy" },
  { key: "amenity", value: "place_of_worship", category: "worship" },
];

const POI_DEDUPE_RADIUS_METERS = 25;
const METERS_PER_DEGREE = 111_320;
const LONGITUDE_SCALE = Math.cos((UNNES_MAP_CENTER.lat * Math.PI) / 180);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getTagText(tags: Record<string, unknown>, key: string) {
  const value = tags[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * Resolves a human-readable POI name with fallback priority:
 * explicit `name` -> `brand` -> `operator` -> localized category label
 * (or `"ATM <operator|brand>"` for the `atm` category).
 */
export function getPoiName(tags: Record<string, unknown>, category: PoiCategory) {
  const name = getTagText(tags, "name");
  if (name) return { name, hasExplicitName: true };

  if (category === "atm") {
    const organization =
      getTagText(tags, "operator") ?? getTagText(tags, "brand");
    if (organization) {
      return {
        name: /\batm\b/i.test(organization)
          ? organization
          : `ATM ${organization}`,
        hasExplicitName: false,
      };
    }
  }

  return {
    name:
      getTagText(tags, "brand") ??
      getTagText(tags, "operator") ??
      POI_CATEGORY_LABELS[category],
    hasExplicitName: false,
  };
}

export function buildBoundingBox(center: MapCoordinate, radiusMeters: number) {
  const latitudeDelta = radiusMeters / 111_320;
  const longitudeDelta =
    radiusMeters /
    (111_320 * Math.cos((center.lat * Math.PI) / 180));
  return {
    south: center.lat - latitudeDelta,
    west: center.lng - longitudeDelta,
    north: center.lat + latitudeDelta,
    east: center.lng + longitudeDelta,
  };
}

/** Builds an Overpass QL query using `nwr` selectors and a 10s server timeout. */
export function buildOverpassQuery(
  center: MapCoordinate,
  radiusMeters: number
) {
  const bounds = buildBoundingBox(center, radiusMeters);
  const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
  const selectors = POI_TAGS.map(
    ({ key, value }) => `nwr["${key}"="${value}"](${bbox});`
  );

  return `[out:json][timeout:${OVERPASS_QUERY_TIMEOUT_SECONDS}];\n(\n${selectors.join("\n")}\n);\nout center tags;`;
}

function getDistanceMeters(
  first: MappedPoi["poi"],
  second: MappedPoi["poi"]
) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(second.lat - first.lat);
  const longitudeDelta = toRadians(second.lng - first.lng);
  const firstLatitude = toRadians(first.lat);
  const secondLatitude = toRadians(second.lat);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitude) *
      Math.cos(secondLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    6_371_000 *
    2 *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

function normalizePoiName(name: string) {
  return name.trim().toLowerCase();
}

function isGenericPoiName(poi: MappedPoi["poi"]) {
  const normalizedName = normalizePoiName(poi.name);
  return (
    normalizedName === normalizePoiName(POI_CATEGORY_LABELS[poi.category]) ||
    normalizedName === poi.category ||
    (poi.category === "atm" && normalizedName === "atm")
  );
}

function comparePoiCompleteness(first: MappedPoi, second: MappedPoi) {
  if (first.hasExplicitName !== second.hasExplicitName) {
    return first.hasExplicitName ? -1 : 1;
  }

  const elementPriority = (elementType: string) =>
    elementType === "way" ? 2 : elementType === "relation" ? 1 : 0;
  const priorityDifference =
    elementPriority(second.elementType) - elementPriority(first.elementType);
  if (priorityDifference !== 0) return priorityDifference;

  const metadataDifference = second.metadataCount - first.metadataCount;
  return metadataDifference || first.poi.id.localeCompare(second.poi.id);
}

/** Deduplicates nearby POIs in the same category within 25 meters. */
export function deduplicatePois(candidates: MappedPoi[]) {
  const sortedCandidates = [...candidates].sort(comparePoiCompleteness);
  const retained: MappedPoi[] = [];
  const spatialBuckets = new Map<string, MappedPoi[]>();

  for (const candidate of sortedCandidates) {
    const { poi } = candidate;
    const x = Math.floor(
      (poi.lng * METERS_PER_DEGREE * LONGITUDE_SCALE) /
        POI_DEDUPE_RADIUS_METERS
    );
    const y = Math.floor(
      (poi.lat * METERS_PER_DEGREE) / POI_DEDUPE_RADIUS_METERS
    );
    const name = normalizePoiName(poi.name);
    let duplicateFound = false;

    for (let xOffset = -1; xOffset <= 1 && !duplicateFound; xOffset += 1) {
      for (let yOffset = -1; yOffset <= 1 && !duplicateFound; yOffset += 1) {
        const bucket = spatialBuckets.get(
          `${poi.category}:${x + xOffset}:${y + yOffset}`
        );
        duplicateFound =
          bucket?.some((existing) => {
            if (
              getDistanceMeters(poi, existing.poi) > POI_DEDUPE_RADIUS_METERS
            ) {
              return false;
            }
            return (
              name === normalizePoiName(existing.poi.name) ||
              isGenericPoiName(poi) ||
              isGenericPoiName(existing.poi)
            );
          }) ?? false;
      }
    }

    if (duplicateFound) continue;

    const bucketKey = `${poi.category}:${x}:${y}`;
    const bucket = spatialBuckets.get(bucketKey) ?? [];
    bucket.push(candidate);
    spatialBuckets.set(bucketKey, bucket);
    retained.push(candidate);
  }

  return retained.map(({ poi }) => poi);
}

/** Maps an Overpass JSON payload into deduplicated POI entries. */
export function mapOverpassElements(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.elements)) {
    throw new Error("Format data Overpass tidak valid.");
  }

  const candidates = payload.elements.flatMap((element: unknown) => {
    if (!isRecord(element) || !isRecord(element.tags)) return [];
    const tags = element.tags;
    const matchingCategories = [
      ...new Set(
        POI_TAGS.filter(({ key, value }) => tags[key] === value).map(
          ({ category }) => category
        )
      ),
    ];
    if (!matchingCategories.length || typeof element.id !== "number") return [];

    const center = isRecord(element.center) ? element.center : null;
    const lat = typeof element.lat === "number" ? element.lat : center?.lat;
    const lng = typeof element.lon === "number" ? element.lon : center?.lon;
    if (
      typeof lat !== "number" ||
      !Number.isFinite(lat) ||
      typeof lng !== "number" ||
      !Number.isFinite(lng)
    ) {
      return [];
    }

    const elementType =
      typeof element.type === "string" ? element.type : "osm";
    const metadataCount = Object.values(tags).filter(
      (value) => value !== null && value !== undefined && String(value).trim()
    ).length;

    return matchingCategories.map((category) => {
      const { name, hasExplicitName } = getPoiName(tags, category);
      return {
        poi: {
          id: `${elementType}/${element.id}:${category}`,
          name,
          category,
          lat,
          lng,
        },
        hasExplicitName,
        elementType,
        metadataCount,
      };
    });
  });

  return deduplicatePois(candidates);
}

export function parseRadiusParam(raw: string | null) {
  if (!raw) return DEFAULT_SEARCH_RADIUS_METERS;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return DEFAULT_SEARCH_RADIUS_METERS;
  return Math.min(
    MAX_RADIUS_METERS,
    Math.max(MIN_RADIUS_METERS, Math.round(parsed))
  );
}
