"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CampusLandmarkOption, MapCoordinate } from "@/types/map";
import {
  buildFallbackRoute,
  distanceBetweenMeters,
  isCoordinatePair,
  isRecord,
  type RoadRoute,
  type TravelMode,
} from "@/app/api/route/routeHelpers";

export type { RoadRoute, TravelMode };

type RouteStatus = "idle" | "loading" | "ready" | "error";

interface RouteResult {
  route: RoadRoute | null;
  status: RouteStatus;
  error: string;
}

interface SavedRouteResult extends RouteResult {
  key: string;
}

function isMapCoordinate(value: unknown): value is MapCoordinate {
  return (
    isRecord(value) &&
    typeof value.lat === "number" &&
    Number.isFinite(value.lat) &&
    typeof value.lng === "number" &&
    Number.isFinite(value.lng)
  );
}

function parseProxyRoutePayload(payload: unknown): RoadRoute {
  if (!isRecord(payload) || !isRecord(payload.route)) {
    throw new Error("Format respons rute tidak valid.");
  }

  const rawRoute = payload.route;
  const positions = rawRoute.positions;
  const distanceMeters = rawRoute.distanceMeters;
  const durationSeconds = rawRoute.durationSeconds;
  const isFallback = rawRoute.isFallback === true;

  if (
    !Array.isArray(positions) ||
    positions.length === 0 ||
    !positions.every(isMapCoordinate) ||
    typeof distanceMeters !== "number" ||
    !Number.isFinite(distanceMeters) ||
    typeof durationSeconds !== "number" ||
    !Number.isFinite(durationSeconds)
  ) {
    throw new Error("Data geometri rute tidak lengkap.");
  }

  return {
    positions,
    distanceMeters,
    durationSeconds,
    isFallback,
  };
}

async function fetchDirectOsrmRoute(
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
    isFallback: false,
  };
}

async function fetchRoadRoute(
  origin: MapCoordinate,
  destination: MapCoordinate,
  mode: TravelMode,
  signal: AbortSignal
): Promise<RoadRoute> {
  const proxyUrl = new URL("/api/route", window.location.origin);
  proxyUrl.searchParams.set("origin", `${origin.lat},${origin.lng}`);
  proxyUrl.searchParams.set("destination", `${destination.lat},${destination.lng}`);
  proxyUrl.searchParams.set("mode", mode);

  try {
    const response = await fetch(proxyUrl, { signal, cache: "no-store" });
    if (response.ok) {
      return parseProxyRoutePayload(await response.json());
    }
  } catch (error) {
    if (signal.aborted) throw error;
  }

  const customBaseUrl =
    mode === "foot"
      ? process.env.NEXT_PUBLIC_ROUTING_FOOT_URL
      : process.env.NEXT_PUBLIC_ROUTING_MOTOR_URL;

  if (customBaseUrl) {
    try {
      return await fetchDirectOsrmRoute(customBaseUrl, origin, destination, signal);
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }

  return buildFallbackRoute(origin, destination, mode);
}

function useRoadRoute(
  origin: MapCoordinate | null,
  destination: MapCoordinate | null,
  mode: TravelMode
): RouteResult & { retry: () => void } {
  const [savedResult, setSavedResult] = useState<SavedRouteResult | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const originLat = origin?.lat;
  const originLng = origin?.lng;
  const destinationLat = destination?.lat;
  const destinationLng = destination?.lng;

  const requestKey =
    originLat !== undefined &&
    originLng !== undefined &&
    destinationLat !== undefined &&
    destinationLng !== undefined
      ? `${mode}:${originLat.toFixed(5)},${originLng.toFixed(5)};${destinationLat.toFixed(5)},${destinationLng.toFixed(5)}#${retryToken}`
      : null;

  const retry = useCallback(() => {
    setRetryToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (
      !requestKey ||
      originLat === undefined ||
      originLng === undefined ||
      destinationLat === undefined ||
      destinationLng === undefined
    ) {
      return;
    }

    const controller = new AbortController();
    const originPoint = { lat: originLat, lng: originLng };
    const destinationPoint = { lat: destinationLat, lng: destinationLng };

    void fetchRoadRoute(originPoint, destinationPoint, mode, controller.signal)
      .then((route) => {
        if (!controller.signal.aborted) {
          setSavedResult({ key: requestKey, route, status: "ready", error: "" });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSavedResult({
            key: requestKey,
            route: buildFallbackRoute(originPoint, destinationPoint, mode),
            status: "ready",
            error:
              error instanceof Error
                ? error.message
                : "Layanan rute tidak dapat dijangkau.",
          });
        }
      });

    return () => controller.abort();
  }, [destinationLat, destinationLng, mode, originLat, originLng, requestKey]);

  if (!origin || !destination) {
    return { route: null, status: "idle", error: "", retry };
  }
  if (!savedResult || savedResult.key !== requestKey) {
    return { route: null, status: "loading", error: "", retry };
  }
  return { ...savedResult, retry };
}

interface UserLocationState {
  enabled: boolean;
  position: MapCoordinate | null;
  error: string;
}

function useUserLocation(enabled: boolean) {
  const [retryToken, setRetryToken] = useState(0);
  const [locationState, setLocationState] = useState<UserLocationState>({
    enabled: false,
    position: null,
    error: "",
  });

  const retryLocation = useCallback(() => {
    setLocationState((current) => ({ ...current, error: "" }));
    setRetryToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }

    let active = true;
    let watchId: number | null = null;
    let previousAccepted: { position: MapCoordinate; timestamp: number } | null =
      null;

    watchId = navigator.geolocation.watchPosition(
      (result) => {
        if (!active) return;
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
        if (!active) return;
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
      active = false;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [enabled, retryToken]);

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
    retryLocation,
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
  const destination = useMemo(
    () =>
      selectedLandmark
        ? { lat: selectedLandmark.lat, lng: selectedLandmark.lng }
        : null,
    [selectedLandmark]
  );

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
    retryLocation: location.retryLocation,
    route: routing.route,
    routeStatus: routing.status,
    routeError: routing.error,
    retryRoute: routing.retry,
    googleMapsUrl,
  };
}
