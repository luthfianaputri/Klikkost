import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { UNNES_MAP_CENTER } from "@/constants/map";
import { POI_CATEGORY_LABELS, type PoiCategory } from "@/types/map";

const SEARCH_RADIUS_METERS = 1_500;
const OVERPASS_URLS = (
  process.env.OVERPASS_URLS
    ?.split(",")
    .map((endpoint) => endpoint.trim())
    .filter(Boolean)
    .join(",") ||
  "https://overpass.private.coffee/api/interpreter,https://overpass-api.de/api/interpreter"
)
  .split(",")
  .filter(Boolean);
const OVERPASS_TIMEOUT_MS = 5_000;
const POI_CACHE_SECONDS = 60 * 60 * 24;
const USER_AGENT = "KlikKost/1.0 (https://github.com/r00nm4/Klikkost)";
const SUCCESS_CACHE_CONTROL =
  "public, max-age=0, s-maxage=86400, stale-while-revalidate=3600";
const ERROR_CACHE_CONTROL = "no-store";

const POI_TAGS: { key: "shop" | "amenity"; value: string; category: PoiCategory }[] = [
  { key: "shop", value: "laundry", category: "laundry" },
  { key: "shop", value: "car_repair", category: "repair" },
  { key: "shop", value: "motorcycle_repair", category: "repair" },
  { key: "amenity", value: "restaurant", category: "food" },
  { key: "amenity", value: "cafe", category: "food" },
  { key: "amenity", value: "fast_food", category: "food" },
  { key: "shop", value: "convenience", category: "convenience" },
  { key: "shop", value: "copyshop", category: "copyshop" },
  { key: "amenity", value: "atm", category: "atm" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function buildBoundingBox() {
  const latitudeDelta = SEARCH_RADIUS_METERS / 111_320;
  const longitudeDelta =
    SEARCH_RADIUS_METERS /
    (111_320 * Math.cos((UNNES_MAP_CENTER.lat * Math.PI) / 180));
  return {
    south: UNNES_MAP_CENTER.lat - latitudeDelta,
    west: UNNES_MAP_CENTER.lng - longitudeDelta,
    north: UNNES_MAP_CENTER.lat + latitudeDelta,
    east: UNNES_MAP_CENTER.lng + longitudeDelta,
  };
}

function buildOverpassQuery() {
  const bounds = buildBoundingBox();
  const bbox = `${bounds.south},${bounds.west},${bounds.north},${bounds.east}`;
  const selectors = POI_TAGS.flatMap(({ key, value }) =>
    ["node", "way", "relation"].map(
      (elementType) => `${elementType}["${key}"="${value}"](${bbox});`
    )
  );

  return `[out:json][timeout:25];\n(\n${selectors.join("\n")}\n);\nout center tags;`;
}

function mapOverpassElements(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.elements)) {
    throw new Error("Format data Overpass tidak valid.");
  }

  return payload.elements.flatMap((element: unknown) => {
    if (!isRecord(element) || !isRecord(element.tags)) return [];
    const tags = element.tags;
    const categoryEntry = POI_TAGS.find(
      ({ key, value }) => tags[key] === value
    );
    if (!categoryEntry || typeof element.id !== "number") return [];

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

    const name =
      typeof tags.name === "string" && tags.name.trim()
        ? tags.name.trim()
        : POI_CATEGORY_LABELS[categoryEntry.category];
    return [{
      id: `${typeof element.type === "string" ? element.type : "osm"}-${element.id}`,
      name,
      category: categoryEntry.category,
      lat,
      lng,
    }];
  });
}

class OverpassAttemptError extends Error {
  constructor(
    readonly endpoint: string,
    readonly reason: string,
    readonly retryable: boolean
  ) {
    super(reason);
    this.name = "OverpassAttemptError";
  }
}

function getErrorReason(error: unknown, timedOut: boolean) {
  if (timedOut) return `timeout setelah ${OVERPASS_TIMEOUT_MS} ms`;
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return "kesalahan tidak diketahui";
}

async function fetchPoisFromEndpoint(endpoint: string) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, OVERPASS_TIMEOUT_MS);

  try {
    const url = new URL(endpoint);
    url.searchParams.set("data", buildOverpassQuery());
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      const retryable = response.status === 429 || response.status >= 500;
      throw new OverpassAttemptError(
        endpoint,
        `HTTP ${response.status}`,
        retryable
      );
    }

    return mapOverpassElements(await response.json());
  } catch (error) {
    if (error instanceof OverpassAttemptError) throw error;
    throw new OverpassAttemptError(
      endpoint,
      getErrorReason(error, timedOut),
      true
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPoisFromEndpoints(endpoints: string[]) {
  let lastError: OverpassAttemptError | null = null;

  for (const endpoint of endpoints) {
    try {
      return await fetchPoisFromEndpoint(endpoint);
    } catch (error) {
      if (!(error instanceof OverpassAttemptError)) throw error;

      lastError = error;
      console.warn(
        `[POI] Overpass ${error.endpoint} gagal (${error.reason})${
          error.retryable ? "; mencoba endpoint berikutnya." : "."
        }`
      );
      if (!error.retryable) throw error;
    }
  }

  if (!lastError) {
    console.error("[POI] Tidak ada endpoint Overpass yang dikonfigurasi.");
    throw new Error("Daftar endpoint Overpass kosong.");
  }
  throw lastError;
}

const getCachedPois = unstable_cache(
  async (endpoints: string[]) => fetchPoisFromEndpoints(endpoints),
  ["unnes-overpass-pois"],
  { revalidate: POI_CACHE_SECONDS }
);

export async function GET() {
  try {
    const pois = await getCachedPois(OVERPASS_URLS);
    return NextResponse.json(
      { pois },
      { headers: { "Cache-Control": SUCCESS_CACHE_CONTROL } }
    );
  } catch (error) {
    if (!(error instanceof OverpassAttemptError)) {
      console.error(
        `[POI] Gagal memuat data tempat sekitar (${getErrorReason(error, false)}).`
      );
    }
    return NextResponse.json(
      {
        message:
          "Data tempat sekitar tidak dapat dimuat saat ini. Silakan coba lagi beberapa saat.",
      },
      { status: 503, headers: { "Cache-Control": ERROR_CACHE_CONTROL } }
    );
  }
}
