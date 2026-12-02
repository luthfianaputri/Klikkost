import type { MapCoordinate } from "@/types/map";

export type TravelMode = "foot" | "motor";

export interface RoadRoute {
  positions: MapCoordinate[];
  distanceMeters: number;
  durationSeconds: number;
  isFallback: boolean;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isCoordinatePair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1])
  );
}

export function parseCoordinateParam(raw: string | null): MapCoordinate | null {
  if (!raw) return null;
  const parts = raw.split(",").map((part) => part.trim());
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return { lat, lng };
}

export function parseTravelMode(raw: string | null): TravelMode {
  return raw === "motor" ? "motor" : "foot";
}

export function distanceBetweenMeters(a: MapCoordinate, b: MapCoordinate): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(b.lat - a.lat);
  const longitudeDelta = toRadians(b.lng - a.lng);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(a.lat)) *
      Math.cos(toRadians(b.lat)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    6_371_000 *
    2 *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

export function buildFallbackRoute(
  origin: MapCoordinate,
  destination: MapCoordinate,
  mode: TravelMode
): RoadRoute {
  const straightMeters = distanceBetweenMeters(origin, destination);
  const estimatedRoadMeters =
    straightMeters < 10 ? 0 : Math.round(straightMeters * 1.25);
  const speedMetersPerSecond = mode === "foot" ? 1.3 : 7.5;
  const durationSeconds =
    estimatedRoadMeters === 0
      ? 0
      : Math.max(60, Math.round(estimatedRoadMeters / speedMetersPerSecond));

  return {
    positions: [origin, destination],
    distanceMeters: estimatedRoadMeters,
    durationSeconds,
    isFallback: true,
  };
}

export function parseOsrmRoutePayload(payload: unknown): RoadRoute {
  if (!isRecord(payload) || payload.code !== "Ok" || !Array.isArray(payload.routes)) {
    throw new Error("Rute untuk tujuan ini tidak tersedia.");
  }

  const firstRoute = payload.routes[0];
  if (!isRecord(firstRoute) || !isRecord(firstRoute.geometry)) {
    throw new Error("Layanan rute mengirim data yang tidak lengkap.");
  }

  const points = firstRoute.geometry.coordinates;
  const distanceMeters = firstRoute.distance;
  const durationSeconds = firstRoute.duration;

  if (
    !Array.isArray(points) ||
    points.length === 0 ||
    !points.every(isCoordinatePair) ||
    typeof distanceMeters !== "number" ||
    !Number.isFinite(distanceMeters) ||
    typeof durationSeconds !== "number" ||
    !Number.isFinite(durationSeconds)
  ) {
    throw new Error("Layanan rute mengirim geometri yang tidak valid.");
  }

  return {
    positions: points.map(([lng, lat]) => ({ lat, lng })),
    distanceMeters,
    durationSeconds,
    isFallback: false,
  };
}
