import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { UNNES_MAP_CENTER } from "@/constants/map";
import { parseCoordinateParam } from "@/app/api/route/routeHelpers";
import type { MapCoordinate } from "@/types/map";
import { GEOAPIFY_CATEGORIES, mapGeoapifyFeatures } from "./geoapifyMapper";
import {
  buildOverpassQuery,
  deduplicatePois,
  getPoiName,
  mapOverpassElements,
  parseRadiusParam,
  POI_SOURCE_TIMEOUT_MS,
} from "./poiHelpers";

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
const GEOAPIFY_API_KEY = process.env.GEOAPIFY_API_KEY?.trim() || null;
const GEOAPIFY_PLACES_URL = "https://api.geoapify.com/v2/places";
const POI_CACHE_SECONDS = 60 * 60 * 24;
const USER_AGENT = "KlikKost/1.0 (https://github.com/r00nm4/Klikkost)";
const SUCCESS_CACHE_CONTROL =
  "public, max-age=0, s-maxage=86400, stale-while-revalidate=3600";
const ERROR_CACHE_CONTROL = "no-store";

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
  if (timedOut) return `timeout setelah ${POI_SOURCE_TIMEOUT_MS} ms`;
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return "kesalahan tidak diketahui";
}

async function fetchPoisFromEndpoint(
  endpoint: string,
  center: MapCoordinate,
  radiusMeters: number
) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, POI_SOURCE_TIMEOUT_MS);

  try {
    const url = new URL(endpoint);
    url.searchParams.set("data", buildOverpassQuery(center, radiusMeters));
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

async function fetchPoisFromEndpoints(
  endpoints: string[],
  center: MapCoordinate,
  radiusMeters: number
) {
  let lastError: OverpassAttemptError | null = null;

  for (const endpoint of endpoints) {
    try {
      return await fetchPoisFromEndpoint(endpoint, center, radiusMeters);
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

class GeoapifyAttemptError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = "GeoapifyAttemptError";
  }
}

async function fetchPoisFromGeoapify(
  apiKey: string,
  center: MapCoordinate,
  radiusMeters: number
) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, POI_SOURCE_TIMEOUT_MS);

  try {
    const response = await fetch(GEOAPIFY_PLACES_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        categories: GEOAPIFY_CATEGORIES,
        filter: {
          type: "circle",
          lon: center.lng,
          lat: center.lat,
          radius: radiusMeters,
        },
        limit: 500,
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new GeoapifyAttemptError(`HTTP ${response.status}`);
    }

    return deduplicatePois(
      mapGeoapifyFeatures(await response.json(), getPoiName)
    );
  } catch (error) {
    if (error instanceof GeoapifyAttemptError) throw error;
    throw new GeoapifyAttemptError(getErrorReason(error, timedOut));
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPoisWithFallback(
  useGeoapify: boolean,
  centerLat: number,
  centerLng: number,
  radiusMeters: number
) {
  const center = { lat: centerLat, lng: centerLng };
  if (useGeoapify && GEOAPIFY_API_KEY) {
    try {
      return await fetchPoisFromGeoapify(GEOAPIFY_API_KEY, center, radiusMeters);
    } catch (error) {
      if (!(error instanceof GeoapifyAttemptError)) throw error;
      console.warn(
        `[POI] Geoapify gagal (${error.reason}); mencoba endpoint Overpass.`
      );
    }
  } else {
    console.warn(
      "[POI] GEOAPIFY_API_KEY belum dikonfigurasi; menggunakan endpoint Overpass."
    );
  }

  return fetchPoisFromEndpoints(OVERPASS_URLS, center, radiusMeters);
}

const getCachedPois = unstable_cache(
  async (
    useGeoapify: boolean,
    centerLat: number,
    centerLng: number,
    radiusMeters: number
  ) => fetchPoisWithFallback(useGeoapify, centerLat, centerLng, radiusMeters),
  ["unnes-pois-v3"],
  { revalidate: POI_CACHE_SECONDS }
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const customLat = searchParams.get("lat");
  const customLng = searchParams.get("lng");
  const customCoord =
    customLat && customLng
      ? parseCoordinateParam(`${customLat},${customLng}`)
      : null;

  const centerLat = customCoord
    ? Number(customCoord.lat.toFixed(3))
    : UNNES_MAP_CENTER.lat;
  const centerLng = customCoord
    ? Number(customCoord.lng.toFixed(3))
    : UNNES_MAP_CENTER.lng;
  const radiusMeters = parseRadiusParam(searchParams.get("radius"));

  try {
    const pois = await getCachedPois(
      Boolean(GEOAPIFY_API_KEY),
      centerLat,
      centerLng,
      radiusMeters
    );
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
