"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { distanceBetweenMeters } from "@/app/api/route/routeHelpers";
import { POI_CATEGORY_CONFIG } from "@/components/map/poiCategories";
import { UNNES_MAP_CENTER } from "@/constants/map";
import type { MapCoordinate, MapPoi } from "@/types/map";

export const NEARBY_POI_RADIUS_METERS = 600;
const MAX_NEARBY_POIS = 40;

function isMapPoi(value: unknown): value is MapPoi {
  if (typeof value !== "object" || value === null) return false;
  const poi = value as Record<string, unknown>;
  return (
    typeof poi.id === "string" &&
    typeof poi.name === "string" &&
    typeof poi.lat === "number" &&
    Number.isFinite(poi.lat) &&
    typeof poi.lng === "number" &&
    Number.isFinite(poi.lng) &&
    POI_CATEGORY_CONFIG.some((category) => category.category === poi.category)
  );
}

interface PoiCacheEntry {
  key: string;
  pois: MapPoi[];
  error: boolean;
}

export function useNearbyPois(
  center: MapCoordinate | null,
  radiusMeters: number = NEARBY_POI_RADIUS_METERS
) {
  const [cache, setCache] = useState<PoiCacheEntry | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const centerLat = center?.lat;
  const centerLng = center?.lng;

  const queryTarget = useMemo(() => {
    if (centerLat === undefined || centerLng === undefined) {
      return null;
    }
    const distanceFromUnnes = distanceBetweenMeters(
      { lat: centerLat, lng: centerLng },
      UNNES_MAP_CENTER
    );
    if (distanceFromUnnes <= 1_300) {
      return {
        key: "unnes-default",
        url: "/api/poi",
      };
    }
    const roundedLat = centerLat.toFixed(3);
    const roundedLng = centerLng.toFixed(3);
    const fetchRadius = Math.max(radiusMeters, 800);
    return {
      key: `${roundedLat},${roundedLng}:${fetchRadius}`,
      url: `/api/poi?lat=${roundedLat}&lng=${roundedLng}&radius=${fetchRadius}`,
    };
  }, [centerLat, centerLng, radiusMeters]);

  const requestKey = queryTarget ? `${queryTarget.key}#${retryToken}` : null;

  const retryPois = useCallback(() => {
    setRetryToken((token) => token + 1);
  }, []);

  useEffect(() => {
    if (!queryTarget || !requestKey) return;
    if (cache?.key === requestKey && !cache.error) return;

    const controller = new AbortController();
    void fetch(queryTarget.url, { signal: controller.signal })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error("Data tempat sekitar belum tersedia.");
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("pois" in payload) ||
          !Array.isArray(payload.pois) ||
          !payload.pois.every(isMapPoi)
        ) {
          throw new Error("Data tempat sekitar belum tersedia.");
        }
        return payload.pois;
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setCache({ key: requestKey, pois: result, error: false });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCache({ key: requestKey, pois: [], error: true });
        }
      });

    return () => controller.abort();
  }, [cache?.error, cache?.key, queryTarget, requestKey]);

  const poiLoading = Boolean(requestKey && cache?.key !== requestKey);
  const poiError = Boolean(requestKey && cache?.key === requestKey && cache.error);

  const nearbyPois = useMemo(() => {
    if (
      centerLat === undefined ||
      centerLng === undefined ||
      !requestKey ||
      cache?.key !== requestKey ||
      cache.error
    ) {
      return [];
    }

    const origin = { lat: centerLat, lng: centerLng };
    return cache.pois
      .map((poi) => ({
        ...poi,
        distanceMeters: Math.round(distanceBetweenMeters(origin, poi)),
      }))
      .filter((poi) => poi.distanceMeters <= radiusMeters)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, MAX_NEARBY_POIS);
  }, [cache, centerLat, centerLng, radiusMeters, requestKey]);

  return {
    nearbyPois,
    poiLoading,
    poiError,
    retryPois,
  };
}
