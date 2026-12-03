"use client";

import Image from "next/image";
import {
  createElement,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Crosshair, Heart } from "lucide-react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Pane,
  Polyline,
  Popup,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { divIcon } from "leaflet";
import type { DivIcon, Marker as LeafletMarker } from "leaflet";
import type { KostListing } from "@/types";
import type { TravelMode } from "@/app/api/route/routeHelpers";
import type {
  CampusLandmarkOption,
  MapCoordinate,
  MapPoi,
  PoiCategory,
} from "@/types/map";
import { UNNES_MAP_CENTER } from "@/constants/map";
import { NEARBY_POI_RADIUS_METERS } from "@/hooks/useNearbyPois";
import { formatKostAddress } from "@/utils/formatKostAddress";
import { formatRupiah } from "@/utils/formatRupiah";
import MapLegend from "./MapLegend";
import { POI_CATEGORY_CONFIG } from "./poiCategories";

const poiIconCache = new Map<PoiCategory, DivIcon>();

interface KostCluster {
  id: string;
  lat: number;
  lng: number;
  kosts: KostListing[];
  minRent: number;
  hasVerified: boolean;
}

export interface InteractiveMapProps {
  kosts: KostListing[];
  selectedId?: string;
  highlightedId?: string;
  onSelect?: (id: string) => void;
  routePositions?: MapCoordinate[];
  isFallbackRoute?: boolean;
  routeMode?: TravelMode;
  routeViewportKey?: string;
  destination?: CampusLandmarkOption | null;
  pois: MapPoi[];
  visiblePoiCategories: PoiCategory[];
  poiRadiusMeters?: number;
  userLocation?: MapCoordinate | null;
  legendPlacement?: "top" | "below-filters";
  compact?: boolean;
  enableClustering?: boolean;
}

function getDetailedLocationLabel(kost: KostListing): string {
  const formattedAddress = formatKostAddress(kost.address ?? "").trim();
  const area = (kost.area ?? "").trim();

  if (formattedAddress && area) {
    const lowerAddress = formattedAddress.toLowerCase();
    const lowerArea = area.toLowerCase();
    return lowerAddress.includes(lowerArea)
      ? formattedAddress
      : `${formattedAddress}, ${area}`;
  }

  return formattedAddress || area || "Sekaran, Gunungpati";
}

function buildKostClusters(
  kosts: KostListing[],
  zoom: number,
  activeIds: Set<string>,
  enableClustering: boolean
): { singles: KostListing[]; clusters: KostCluster[] } {
  if (!enableClustering || zoom >= 16 || kosts.length <= 1) {
    return { singles: kosts, clusters: [] };
  }

  const gridDegrees = 0.002 * Math.pow(2, 15 - zoom);
  const buckets = new Map<string, KostListing[]>();
  const singles: KostListing[] = [];

  for (const kost of kosts) {
    if (activeIds.has(kost.id)) {
      singles.push(kost);
      continue;
    }
    const cellX = Math.floor(kost.coordinates.lng / gridDegrees);
    const cellY = Math.floor(kost.coordinates.lat / gridDegrees);
    const key = `${cellX}:${cellY}`;
    const bucket = buckets.get(key) ?? [];
    bucket.push(kost);
    buckets.set(key, bucket);
  }

  const clusters: KostCluster[] = [];
  for (const [key, group] of buckets.entries()) {
    if (group.length === 1) {
      singles.push(group[0]);
      continue;
    }
    const lat =
      group.reduce((sum, item) => sum + item.coordinates.lat, 0) / group.length;
    const lng =
      group.reduce((sum, item) => sum + item.coordinates.lng, 0) / group.length;
    const minRent = Math.min(...group.map((item) => item.pricing.monthlyRent));
    const hasVerified = group.some(
      (item) => item.verificationTier === "VERIFIED"
    );
    clusters.push({
      id: `cluster-${zoom}-${key}`,
      lat,
      lng,
      kosts: group,
      minRent,
      hasVerified,
    });
  }

  return { singles, clusters };
}

function MapViewport({
  kost,
  routePositions,
  routeViewportKey,
  destination,
  recenterSignal,
  compact,
  onZoomChange,
}: {
  kost?: KostListing;
  routePositions?: MapCoordinate[];
  routeViewportKey?: string;
  destination?: CampusLandmarkOption | null;
  recenterSignal: number;
  compact: boolean;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });

  const lastCameraKeyRef = useRef<string | null>(null);
  const lastRecenterRef = useRef(0);

  const hasRoute = Boolean(routePositions && routePositions.length > 1);
  const cameraKey = useMemo(() => {
    if (kost && hasRoute) {
      return `route:${routeViewportKey ?? `${kost.id}:${destination?.id ?? "none"}`}`;
    }
    if (kost && destination) {
      return `pair:${kost.id}:${destination.id}`;
    }
    if (kost) {
      return `kost:${kost.id}`;
    }
    if (destination) {
      return `dest:${destination.id}`;
    }
    return "default-center";
  }, [destination, hasRoute, kost, routeViewportKey]);

  useEffect(() => {
    const isManualRecenter = recenterSignal !== lastRecenterRef.current;
    if (cameraKey === lastCameraKeyRef.current && !isManualRecenter) {
      return;
    }

    const isFirstMount = lastCameraKeyRef.current === null;
    lastCameraKeyRef.current = cameraKey;
    lastRecenterRef.current = recenterSignal;

    const padding: [number, number] = compact ? [28, 28] : [56, 56];

    if (kost && routePositions && routePositions.length > 1) {
      map.fitBounds(
        routePositions.map(({ lat, lng }): [number, number] => [lat, lng]),
        { padding, maxZoom: 17, animate: !isFirstMount }
      );
    } else if (kost && destination) {
      map.fitBounds(
        [
          [kost.coordinates.lat, kost.coordinates.lng],
          [destination.lat, destination.lng],
        ],
        { padding, maxZoom: 16, animate: !isFirstMount }
      );
    } else if (kost) {
      map.setView(
        [kost.coordinates.lat, kost.coordinates.lng],
        compact ? 16 : Math.max(map.getZoom(), 16),
        { animate: !isFirstMount }
      );
    } else if (destination) {
      map.setView([destination.lat, destination.lng], 16, {
        animate: !isFirstMount,
      });
    } else {
      map.setView([UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng], 15, {
        animate: !isFirstMount,
      });
    }
  }, [cameraKey, compact, destination, kost, map, recenterSignal, routePositions]);

  useEffect(() => {
    onZoomChange(map.getZoom());
  }, [map, onZoomChange]);

  return null;
}

const ClusterMarker = memo(function ClusterMarker({
  cluster,
  zoom,
}: {
  cluster: KostCluster;
  zoom: number;
}) {
  const map = useMapEvents({});
  const icon = useMemo(
    () =>
      divIcon({
        className: "cluster-marker-wrapper",
        html: `<span class="cluster-marker" style="display:inline-flex !important;align-items:center !important;gap:6px !important;padding:6px 12px !important;border-radius:9999px !important;font-size:12px !important;font-weight:700 !important;line-height:1.1 !important;white-space:nowrap !important;background:rgba(226,232,240,0.68) !important;color:#0F172A !important;border:1px solid rgba(255,255,255,0.92) !important;backdrop-filter:blur(14px) saturate(150%) !important;-webkit-backdrop-filter:blur(14px) saturate(150%) !important;box-shadow:0 6px 18px rgba(15,23,42,0.14),inset 0 1px 0 rgba(255,255,255,0.9) !important;">${cluster.kosts.length} kost · Rp ${Math.round(cluster.minRent / 1000)}rb+</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [cluster.kosts.length, cluster.minRent]
  );

  return (
    <Marker
      position={[cluster.lat, cluster.lng]}
      icon={icon}
      pane="kost-markers"
      zIndexOffset={200}
      eventHandlers={{
        click: () => {
          map.setView([cluster.lat, cluster.lng], Math.min(zoom + 2, 17), {
            animate: true,
          });
        },
      }}
      title={`${cluster.kosts.length} kost di area ini`}
    />
  );
});

const PriceMarker = memo(function PriceMarker({
  kost,
  isSelected,
  isHighlighted,
  isFavorite,
  onToggleFavorite,
  autoOpenPopup,
  onSelect,
}: {
  kost: KostListing;
  isSelected: boolean;
  isHighlighted: boolean;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  autoOpenPopup: boolean;
  onSelect?: (id: string) => void;
}) {
  const markerRef = useRef<LeafletMarker | null>(null);
  const wasSelectedRef = useRef(false);
  const isVerified = kost.verificationTier === "VERIFIED";
  const monthlyRent = kost.pricing.monthlyRent;
  const active = isSelected || isHighlighted;
  const detailedLocation = getDetailedLocationLabel(kost);

  const icon = useMemo(
    () =>
      divIcon({
        className: "price-marker-wrapper",
        html: `<span class="price-marker${isVerified ? " price-marker-verified" : ""}${active ? " price-marker-active" : ""}" style="display:inline-flex !important;align-items:center !important;gap:4px !important;padding:5px 11px !important;border-radius:9999px !important;font-size:12px !important;font-weight:700 !important;line-height:1.1 !important;white-space:nowrap !important;backdrop-filter:blur(14px) saturate(150%) !important;-webkit-backdrop-filter:blur(14px) saturate(150%) !important;transition:all 150ms ease !important;${
          active
            ? "background:rgba(4,120,87,0.84) !important;color:#ffffff !important;border:1px solid rgba(255,255,255,0.88) !important;box-shadow:0 8px 20px rgba(4,120,87,0.28),inset 0 1px 0 rgba(255,255,255,0.8) !important;transform:scale(1.06) !important;"
            : isVerified
              ? "background:rgba(209,250,229,0.65) !important;color:#047857 !important;border:1px solid rgba(255,255,255,0.92) !important;box-shadow:0 4px 14px rgba(15,23,42,0.12),inset 0 1px 0 rgba(255,255,255,0.92) !important;"
              : "background:rgba(226,232,240,0.65) !important;color:#0F172A !important;border:1px solid rgba(255,255,255,0.92) !important;box-shadow:0 4px 14px rgba(15,23,42,0.12),inset 0 1px 0 rgba(255,255,255,0.92) !important;"
        }">${isVerified ? "✓ " : ""}Rp ${Math.round(monthlyRent / 1000)}rb</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    [active, isVerified, monthlyRent]
  );

  useEffect(() => {
    markerRef.current
      ?.getElement()
      ?.querySelector(".price-marker")
      ?.classList.toggle("price-marker-active", active);
  }, [active, icon]);

  useEffect(() => {
    if (isSelected && !wasSelectedRef.current && autoOpenPopup) {
      markerRef.current?.openPopup();
    } else if (!isSelected && wasSelectedRef.current) {
      markerRef.current?.closePopup();
    }
    wasSelectedRef.current = isSelected;
  }, [autoOpenPopup, isSelected]);

  return (
    <Marker
      ref={markerRef}
      position={[kost.coordinates.lat, kost.coordinates.lng]}
      icon={icon}
      pane="kost-markers"
      zIndexOffset={isSelected ? 1_000 : isHighlighted ? 800 : 0}
      eventHandlers={{ click: () => onSelect?.(kost.id) }}
      title={`${kost.name} · ${formatRupiah(monthlyRent)}`}
    >
      <Popup
        pane="popupPane"
        closeButton={false}
        className="klikkost-glass-popup"
      >
        <div className="flex w-[22rem] items-stretch gap-3 rounded-[26px] border border-slate-300/85 bg-slate-100/80 p-2 shadow-xl ring-1 ring-inset ring-white/90 backdrop-blur-xl">
          {kost.photos?.[0]?.url && (
            <div className="relative h-32 w-28 shrink-0 overflow-hidden rounded-[20px] bg-slate-200/80 ring-1 ring-inset ring-white/75">
              <Image
                src={kost.photos[0].url}
                alt={kost.name ?? "Kost"}
                width={128}
                height={140}
                unoptimized
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pr-1">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold backdrop-blur-md ${
                  isVerified
                    ? "border-[#047857]/35 bg-[#ECFDF5]/90 text-[#047857]"
                    : "border-slate-300/85 bg-white/80 text-[#334155]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isVerified ? "bg-[#047857]" : "bg-[#64748B]"
                  }`}
                />
                {isVerified
                  ? `Verified · ${kost.genderType ?? "Kost"}`
                  : `Reguler · ${kost.genderType ?? "Kost"}`}
              </span>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFavorite(kost.id);
                }}
                aria-label={
                  isFavorite
                    ? `Hapus ${kost.name ?? "kost"} dari favorit`
                    : `Simpan ${kost.name ?? "kost"} ke favorit`
                }
                aria-pressed={isFavorite}
                title={isFavorite ? "Tersimpan di favorit" : "Simpan ke favorit"}
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border shadow-2xs ring-1 ring-inset backdrop-blur-md transition-all ${
                  isFavorite
                    ? "border-rose-300 bg-rose-50/95 text-rose-600 ring-white/80 hover:bg-rose-100"
                    : "border-slate-300/85 bg-white/85 text-slate-500 ring-white/90 hover:border-rose-300 hover:bg-rose-50/80 hover:text-rose-500"
                }`}
              >
                <Heart
                  size={14}
                  className={isFavorite ? "fill-rose-600 text-rose-600" : ""}
                />
              </button>
            </div>

            <div className="mt-1">
              <p className="truncate font-heading text-sm font-bold leading-snug text-[#0F172A]">
                {kost.name ?? "Kost"}
              </p>

              <p className="mt-0.5 font-heading text-base font-bold tabular-nums leading-tight text-[#0F172A]">
                {formatRupiah(monthlyRent)}
                <span className="ml-0.5 text-[11px] font-medium text-[#64748B]">
                  /bln
                </span>
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium tabular-nums text-[#0F172A]">
                <span className="inline-flex items-center gap-1">
                  <span className="text-[#047857]">●</span>
                  {kost.distanceMeters ?? 0} m
                </span>
                <span className="text-slate-300">|</span>
                <span className="truncate text-[#334155]">
                  {kost.genderType ?? "Campur"}
                </span>
                {kost.rating !== undefined && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F172A]">
                      ★ {kost.rating.toFixed(1)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
              <p
                title={detailedLocation}
                className="min-w-0 flex-1 truncate text-[11px] text-[#475569]"
              >
                {detailedLocation}
              </p>
              <a
                href={`/kost/${kost.slug}`}
                className="inline-flex h-7 shrink-0 items-center rounded-full border border-[#047857]/40 bg-[#047857] px-3 text-[11px] font-semibold !text-white shadow-xs transition-colors hover:bg-[#065f46]"
              >
                Detail
              </a>
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  );
});

function getPoiIcon(category: PoiCategory) {
  const cachedIcon = poiIconCache.get(category);
  if (cachedIcon) return cachedIcon;

  const config = POI_CATEGORY_CONFIG.find(
    (item) => item.category === category
  );
  if (!config) return undefined;

  const svg = renderToStaticMarkup(
    createElement(config.icon, { size: 16, strokeWidth: 2 })
  );
  const icon = divIcon({
    className: "poi-marker-wrapper",
    html: `<span class="poi-marker-icon" style="--poi-color:${config.color}">${svg}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
  poiIconCache.set(category, icon);
  return icon;
}

const PoiMarker = memo(function PoiMarker({ poi }: { poi: MapPoi }) {
  const category = POI_CATEGORY_CONFIG.find(
    (item) => item.category === poi.category
  );
  const icon = getPoiIcon(poi.category);

  if (!category || !icon) return null;
  return (
    <Marker
      position={[poi.lat, poi.lng]}
      icon={icon}
      pane="poi-markers"
      title={`${poi.name} · ${category.label}${poi.isApproximate ? " · lokasi contoh" : ""}`}
    >
      <Popup pane="popupPane">
        <div className="min-w-36">
          <p className="font-semibold text-[#0F172A]">{poi.name}</p>
          <p className="mt-0.5 text-xs text-[#64748B]">{category.label}</p>
          {poi.isApproximate && (
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              Lokasi contoh, belum diverifikasi.
            </p>
          )}
          {poi.distanceMeters !== undefined && (
            <p className="mt-1 text-[11px] font-semibold tabular-nums text-[#047857]">
              ± {poi.distanceMeters} m dari kost
            </p>
          )}
        </div>
      </Popup>
    </Marker>
  );
});

export default function InteractiveMap({
  kosts,
  selectedId,
  highlightedId,
  onSelect,
  routePositions,
  isFallbackRoute = false,
  routeMode = "foot",
  routeViewportKey,
  destination,
  pois,
  visiblePoiCategories,
  poiRadiusMeters = NEARBY_POI_RADIUS_METERS,
  userLocation,
  legendPlacement = "top",
  compact = false,
  enableClustering = true,
}: InteractiveMapProps) {
  const [zoom, setZoom] = useState(15);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selected = useMemo(
    () => kosts.find((kost) => kost.id === selectedId),
    [kosts, selectedId]
  );

  const visiblePois = useMemo(
    () =>
      selected
        ? pois.filter((poi) => visiblePoiCategories.includes(poi.category))
        : [],
    [pois, selected, visiblePoiCategories]
  );

  const poiCategoriesInView = useMemo(
    () => [...new Set(visiblePois.map(({ category }) => category))],
    [visiblePois]
  );

  const activeIds = useMemo(() => {
    const ids = new Set<string>();
    if (selectedId) ids.add(selectedId);
    if (highlightedId) ids.add(highlightedId);
    return ids;
  }, [highlightedId, selectedId]);

  const { singles, clusters } = useMemo(
    () =>
      buildKostClusters(
        kosts,
        zoom,
        activeIds,
        enableClustering && !compact
      ),
    [activeIds, compact, enableClustering, kosts, zoom]
  );

  const handleRecenter = useCallback(() => {
    setRecenterSignal((value) => value + 1);
  }, []);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={[UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng]}
        zoom={15}
        scrollWheelZoom={!compact}
        className={`relative z-0 h-full min-h-56 w-full ${
          legendPlacement === "below-filters" ? "map-with-mobile-filters" : ""
        }`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewport
          kost={selected}
          routePositions={routePositions}
          routeViewportKey={routeViewportKey}
          destination={destination}
          recenterSignal={recenterSignal}
          compact={compact}
          onZoomChange={setZoom}
        />

        {selected && visiblePoiCategories.length > 0 && (
          <Circle
            center={[selected.coordinates.lat, selected.coordinates.lng]}
            radius={poiRadiusMeters}
            pathOptions={{
              color: "#047857",
              weight: 1.5,
              dashArray: "6 6",
              fillColor: "#10B981",
              fillOpacity: 0.05,
            }}
          />
        )}

        <Pane name="landmark-markers" style={{ zIndex: 620 }}>
          <CircleMarker
            center={[UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng]}
            radius={compact ? 8 : 10}
            pane="landmark-markers"
            pathOptions={{
              color: "#0F172A",
              fillColor: "#D97706",
              fillOpacity: 1,
            }}
          >
            <Popup pane="popupPane">
              <strong>Universitas Negeri Semarang (UNNES)</strong>
            </Popup>
          </CircleMarker>
          {destination && (
            <CircleMarker
              center={[destination.lat, destination.lng]}
              radius={7}
              pane="landmark-markers"
              pathOptions={{
                color: "#047857",
                fillColor: "#047857",
                fillOpacity: 1,
              }}
            >
              <Popup pane="popupPane">
                <strong>{destination.name}</strong>
              </Popup>
            </CircleMarker>
          )}
          {userLocation && (
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={8}
              pane="landmark-markers"
              pathOptions={{
                color: "#1D4ED8",
                fillColor: "#3B82F6",
                fillOpacity: 1,
              }}
            >
              <Popup pane="popupPane">Lokasi saya</Popup>
            </CircleMarker>
          )}
        </Pane>

        {routePositions && routePositions.length > 1 && (
          <Polyline
            key={isFallbackRoute ? "fallback" : routeMode}
            positions={routePositions.map(({ lat, lng }) => [lat, lng])}
            pathOptions={
              isFallbackRoute
                ? {
                    color: "#D97706",
                    weight: 4,
                    opacity: 0.9,
                    dashArray: "8 8",
                  }
                : routeMode === "foot"
                  ? {
                      color: "#047857",
                      weight: 5,
                      opacity: 0.9,
                      dashArray: "6 8",
                    }
                  : { color: "#047857", weight: 5, opacity: 0.9 }
            }
          />
        )}

        {visiblePois.length > 0 && (
          <Pane name="poi-markers" style={{ zIndex: 550 }}>
            {visiblePois.map((poi) => (
              <PoiMarker key={poi.id} poi={poi} />
            ))}
          </Pane>
        )}

        <Pane name="kost-markers" style={{ zIndex: 600 }}>
          {clusters.map((cluster) => (
            <ClusterMarker key={cluster.id} cluster={cluster} zoom={zoom} />
          ))}
          {singles.map((kost) => (
            <PriceMarker
              key={`price-${kost.id}`}
              kost={kost}
              isSelected={kost.id === selectedId}
              isHighlighted={kost.id === highlightedId}
              isFavorite={favoriteIds.includes(kost.id)}
              onToggleFavorite={handleToggleFavorite}
              autoOpenPopup={!compact}
              onSelect={onSelect}
            />
          ))}
        </Pane>
      </MapContainer>

      <button
        type="button"
        onClick={handleRecenter}
        title="Pusatkan tampilan peta"
        aria-label="Pusatkan tampilan peta"
        className={`absolute right-3 z-10 inline-flex h-10 items-center gap-1.5 rounded-full border border-white/90 bg-slate-200/70 px-3.5 text-xs font-semibold text-[#0F172A] shadow-md backdrop-blur-md transition-all hover:border-[#047857]/50 hover:bg-slate-100/85 hover:text-[#047857] ${
          compact
            ? "bottom-3"
            : legendPlacement === "below-filters"
              ? "top-29 lg:top-15"
              : "top-15"
        }`}
      >
        <Crosshair size={14} className="text-[#047857]" />
        <span className="hidden sm:inline">Pusatkan</span>
      </button>

      {!compact && (
        <MapLegend
          hasRegularKosts={kosts.some(
            (kost) =>
              kost.id !== selectedId && kost.verificationTier !== "VERIFIED"
          )}
          hasVerifiedKosts={kosts.some(
            (kost) =>
              kost.id !== selectedId && kost.verificationTier === "VERIFIED"
          )}
          hasClusters={clusters.length > 0}
          hasDestination={Boolean(destination)}
          hasRoute={Boolean(routePositions && routePositions.length > 1)}
          hasFallbackRoute={isFallbackRoute}
          routeMode={routeMode}
          hasUserLocation={Boolean(userLocation)}
          poiCategoriesInView={poiCategoriesInView}
          hasPoiSelection={visiblePoiCategories.length > 0}
          hasSelectedKost={Boolean(selected)}
          placement={legendPlacement}
        />
      )}
    </div>
  );
}