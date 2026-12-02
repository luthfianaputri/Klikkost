"use client";

import { useEffect, useMemo, useState } from "react";
import type { CampusLandmarkOption, MapCoordinate } from "@/types/map";

export type TravelMode = "foot" | "motor";

export interface RoadRoute {
  positions: MapCoordinate[];
  distanceMeters: number;
  durationSeconds: number;
}

type RouteStatus = "idle" | "loading" | "ready" | "error";

interface RouteResult {
  route: RoadRoute | null;
  status: RouteStatus;
  error: string;
}

interface SavedRouteResult extends RouteResult {
  key: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCoordinatePair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1])
  );
}

async function fetchRoadRoute(
  baseUrl: string,
  origin: MapCoordinate,
  destination: MapCoordinate,
  signal: AbortSignal
): Promise<RoadRoute> {
  const coordinates = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const url = new URL(`${baseUrl.replace(/\/+$/, "")}/${coordinates}`);
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("steps", "false");

  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Layanan rute tidak dapat dijangkau.");

  const payload: unknown = await response.json();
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
  };
}

function useRoadRoute(
  origin: MapCoordinate | null,
  destination: MapCoordinate | null,
  mode: TravelMode
): RouteResult {
  const [savedResult, setSavedResult] = useState<SavedRouteResult | null>(null);
  const originLat = origin?.lat;
  const originLng = origin?.lng;
  const destinationLat = destination?.lat;
  const destinationLng = destination?.lng;
  const baseUrl =
    mode === "foot"
      ? process.env.NEXT_PUBLIC_ROUTING_FOOT_URL
      : process.env.NEXT_PUBLIC_ROUTING_MOTOR_URL;
  const requestKey =
    originLat !== undefined &&
    originLng !== undefined &&
    destinationLat !== undefined &&
    destinationLng !== undefined
      ? `${mode}:${originLat},${originLng};${destinationLat},${destinationLng}`
      : null;

  useEffect(() => {
    if (
      !requestKey ||
      !baseUrl ||
      originLat === undefined ||
      originLng === undefined ||
      destinationLat === undefined ||
      destinationLng === undefined
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchRoadRoute(
      baseUrl,
      { lat: originLat, lng: originLng },
      { lat: destinationLat, lng: destinationLng },
      controller.signal
    )
      .then((route) => {
        if (!controller.signal.aborted) {
          setSavedResult({ key: requestKey, route, status: "ready", error: "" });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSavedResult({
            key: requestKey,
            route: null,
            status: "error",
            error:
              error instanceof Error
                ? `${error.message} Gunakan Google Maps sebagai alternatif.`
                : "Rute gagal dimuat. Gunakan Google Maps sebagai alternatif.",
          });
        }
      });

    return () => controller.abort();
  }, [
    baseUrl,
    destinationLat,
    destinationLng,
    originLat,
    originLng,
    requestKey,
  ]);

  if (!origin || !destination) {
    return { route: null, status: "idle", error: "" };
  }
  if (!baseUrl) {
    return {
      route: null,
      status: "error",
      error: `Layanan rute ${mode === "foot" ? "jalan kaki" : "motor"} belum dikonfigurasi.`,
    };
  }
  if (!savedResult || savedResult.key !== requestKey) {
    return { route: null, status: "loading", error: "" };
  }
  return savedResult;
}

function distanceBetweenMeters(a: MapCoordinate, b: MapCoordinate) {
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

interface UserLocationState {
  enabled: boolean;
  position: MapCoordinate | null;
  error: string;
}

function useUserLocation(enabled: boolean) {
  const [locationState, setLocationState] = useState<UserLocationState>({
    enabled: false,
    position: null,
    error: "",
  });

  useEffect(() => {
    if (!enabled || !navigator.geolocation) return;

    let watchId: number | null = null;
    let previousAccepted: { position: MapCoordinate; timestamp: number } | null =
      null;

    watchId = navigator.geolocation.watchPosition(
      (result) => {
        const nextPosition = {
          lat: result.coords.latitude,
          lng: result.coords.longitude,
        };
        const now = Date.now();
        const movedEnough =
          !previousAccepted ||
          distanceBetweenMeters(previousAccepted.position, nextPosition) > 30;
        const waitedLongEnough =
          !previousAccepted || now - previousAccepted.timestamp >= 5_000;

        if (movedEnough && waitedLongEnough) {
          previousAccepted = { position: nextPosition, timestamp: now };
          setLocationState({
            enabled: true,
            position: nextPosition,
            error: "",
          });
        }
      },
      (geolocationError) => {
        const message =
          geolocationError.code === geolocationError.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi atau gunakan titik kost."
            : geolocationError.code === geolocationError.POSITION_UNAVAILABLE
              ? "Lokasi GPS tidak tersedia saat ini."
              : "Waktu mencari lokasi habis. Coba lagi.";
        setLocationState((current) => ({
          enabled: true,
          position: current.position,
          error: message,
        }));
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 }
    );

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [enabled]);

  const unsupportedError =
    enabled &&
    typeof navigator !== "undefined" &&
    !navigator.geolocation
      ? "Perangkat ini tidak mendukung lokasi GPS."
      : "";

  return {
    position:
      enabled && locationState.enabled ? locationState.position : null,
    error:
      enabled && locationState.enabled
        ? locationState.error
        : unsupportedError,
  };
}

export function useRoutePlanner(
  kost: MapCoordinate | null,
  landmarks: CampusLandmarkOption[]
) {
  const defaultLandmark =
    landmarks.find((landmark) => landmark.code === "GERBANG_UTAMA") ??
    landmarks[0];
  const [destinationId, setDestinationId] = useState(defaultLandmark?.id ?? "");
  const [mode, setMode] = useState<TravelMode>("foot");
  const [originMode, setOriginMode] = useState<"kost" | "location">("kost");
  const effectiveDestinationId = landmarks.some(
    (landmark) => landmark.id === destinationId
  )
    ? destinationId
    : defaultLandmark?.id ?? "";
  const selectedLandmark = useMemo(
    () =>
      landmarks.find((landmark) => landmark.id === effectiveDestinationId) ??
      null,
    [effectiveDestinationId, landmarks]
  );
  const location = useUserLocation(originMode === "location");
  const origin = originMode === "location" ? location.position : kost;
  const destination = selectedLandmark
    ? { lat: selectedLandmark.lat, lng: selectedLandmark.lng }
    : null;
  const routing = useRoadRoute(origin, destination, mode);
  const fallbackOrigin = origin ?? kost;
  let googleMapsUrl = "";
  if (fallbackOrigin && destination) {
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api", "1");
    url.searchParams.set(
      "origin",
      `${fallbackOrigin.lat},${fallbackOrigin.lng}`
    );
    url.searchParams.set("destination", `${destination.lat},${destination.lng}`);
    url.searchParams.set("travelmode", mode === "foot" ? "walking" : "driving");
    googleMapsUrl = url.toString();
  }

  return {
    destinationId: effectiveDestinationId,
    setDestinationId,
    selectedLandmark,
    mode,
    setMode,
    originMode,
    setOriginMode,
    origin,
    userLocation: location.position,
    locationError: location.error,
    route: routing.route,
    routeStatus: routing.status,
    routeError: routing.error,
    googleMapsUrl,
  };
}
