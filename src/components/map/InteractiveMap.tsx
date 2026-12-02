"use client";

import Image from "next/image";
import { createElement, memo, useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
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
import type { Marker as LeafletMarker } from "leaflet";
import type { KostListing } from "@/types";
import type {
  CampusLandmarkOption,
  MapCoordinate,
  MapPoi,
  PoiCategory,
} from "@/types/map";
import { UNNES_MAP_CENTER } from "@/constants/map";
import { formatRupiah } from "@/utils/formatRupiah";
import { POI_CATEGORY_CONFIG } from "./poiCategories";

interface InteractiveMapProps {
  kosts: KostListing[];
  selectedId?: string;
  highlightedId?: string;
  onSelect?: (id: string) => void;
  routePositions?: MapCoordinate[];
  destination?: CampusLandmarkOption | null;
  pois: MapPoi[];
  visiblePoiCategories: PoiCategory[];
  userLocation?: MapCoordinate | null;
}

function MapViewport({
  kost,
  routePositions,
  onZoomChange,
}: {
  kost?: KostListing;
  routePositions?: MapCoordinate[];
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });
  const kostLat = kost?.coordinates.lat;
  const kostLng = kost?.coordinates.lng;

  useEffect(() => {
    if (routePositions && routePositions.length > 1) {
      map.fitBounds(
        routePositions.map(({ lat, lng }) => [lat, lng]),
        { padding: [48, 48], maxZoom: 17, animate: true }
      );
    } else if (kostLat !== undefined && kostLng !== undefined) {
      map.setView([kostLat, kostLng], 16, {
        animate: true,
      });
    } else {
      map.setView([UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng], 15);
    }
  }, [kostLat, kostLng, routePositions, map]);

  useEffect(() => {
    onZoomChange(map.getZoom());
  }, [map, onZoomChange]);

  return null;
}

const PriceMarker = memo(function PriceMarker({
  kost,
  active,
  onSelect,
}: {
  kost: KostListing;
  active: boolean;
  onSelect?: (id: string) => void;
}) {
  const markerRef = useRef<LeafletMarker | null>(null);
  const isVerified = kost.verificationTier === "VERIFIED";
  const monthlyRent = kost.pricing.monthlyRent;
  const icon = useMemo(
    () =>
      divIcon({
        className: "price-marker-wrapper",
        html: `<span class="price-marker${isVerified ? " price-marker-verified" : ""}">${isVerified ? "✓ " : ""}Rp ${Math.round(monthlyRent / 1000)}rb</span>`,
        iconSize: [86, 32],
        iconAnchor: [43, 16],
      }),
    [isVerified, monthlyRent]
  );

  useEffect(() => {
    markerRef.current
      ?.getElement()
      ?.querySelector(".price-marker")
      ?.classList.toggle("price-marker-active", active);
  }, [active, icon]);

  return (
    <Marker
      ref={markerRef}
      position={[kost.coordinates.lat, kost.coordinates.lng]}
      icon={icon}
      zIndexOffset={active ? 1_000 : 0}
      eventHandlers={{ click: () => onSelect?.(kost.id) }}
      title={`${kost.name} · ${formatRupiah(monthlyRent)}`}
    >
      <Popup>
        <div className="w-56">
          {kost.photos[0] && (
            <Image
              src={kost.photos[0].url}
              alt={kost.name}
              width={224}
              height={112}
              unoptimized
              className="mb-2.5 h-28 w-full rounded-xl object-cover"
            />
          )}
          <div className="mb-1 flex items-center gap-1.5">
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                isVerified
                  ? "bg-[#ECFDF5] text-[#047857]"
                  : "bg-slate-100 text-[#475569]"
              }`}
            >
              {isVerified ? "KlikKost Verified" : "Listing Reguler"}
            </span>
          </div>
          <p className="font-heading text-sm font-bold text-[#0F172A]">
            {kost.name}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-[#64748B]">
            {kost.distanceMeters} m dari UNNES · {kost.area}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="font-heading text-sm font-bold tabular-nums text-[#0F172A]">
              {formatRupiah(monthlyRent)}/bln
            </span>
            <a
              href={`/kost/${kost.slug}`}
              className="inline-flex min-h-9 items-center rounded-xl bg-[#047857] px-3 text-xs font-semibold text-white"
            >
              Detail
            </a>
          </div>
        </div>
      </Popup>
    </Marker>
  );
});

function PoiMarker({ poi }: { poi: MapPoi }) {
  const category = POI_CATEGORY_CONFIG.find(
    (item) => item.category === poi.category
  );
  const icon = useMemo(() => {
    if (!category) return undefined;
    const Icon = category.icon;
    const svg = renderToStaticMarkup(
      createElement(Icon, { size: 16, strokeWidth: 2 })
    );
    return divIcon({
      className: "poi-marker-wrapper",
      html: `<span class="poi-marker-icon" style="--poi-color:${category.color}">${svg}</span>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }, [category]);

  if (!category || !icon) return null;
  return (
    <Marker
      position={[poi.lat, poi.lng]}
      icon={icon}
      pane="poi-markers"
      title={`${poi.name} · ${category.label}`}
    >
      <Popup>
        <div className="min-w-32">
          <p className="font-semibold text-[#0F172A]">{poi.name}</p>
          <p className="mt-1 text-xs text-[#64748B]">{category.label}</p>
        </div>
      </Popup>
    </Marker>
  );
}

export default function InteractiveMap({
  kosts,
  selectedId,
  highlightedId,
  onSelect,
  routePositions,
  destination,
  pois,
  visiblePoiCategories,
  userLocation,
}: InteractiveMapProps) {
  const [zoom, setZoom] = useState(15);
  const selected = kosts.find((kost) => kost.id === selectedId);
  const visiblePois = useMemo(
    () =>
      zoom >= 16
        ? pois.filter((poi) => visiblePoiCategories.includes(poi.category))
        : [],
    [pois, visiblePoiCategories, zoom]
  );

  return (
    <MapContainer
      center={[UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng]}
      zoom={15}
      scrollWheelZoom
      className="h-full min-h-80 w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapViewport
        kost={selected}
        routePositions={routePositions}
        onZoomChange={setZoom}
      />
      <CircleMarker
        center={[UNNES_MAP_CENTER.lat, UNNES_MAP_CENTER.lng]}
        radius={10}
        pathOptions={{ color: "#0F172A", fillColor: "#D97706", fillOpacity: 1 }}
      >
        <Popup>
          <strong>Universitas Negeri Semarang (UNNES)</strong>
        </Popup>
      </CircleMarker>

      {destination && (
        <CircleMarker
          center={[destination.lat, destination.lng]}
          radius={7}
          pathOptions={{ color: "#047857", fillColor: "#047857", fillOpacity: 1 }}
        >
          <Popup>
            <strong>{destination.name}</strong>
          </Popup>
        </CircleMarker>
      )}
      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={8}
          pathOptions={{ color: "#1D4ED8", fillColor: "#3B82F6", fillOpacity: 1 }}
        >
          <Popup>Lokasi saya</Popup>
        </CircleMarker>
      )}

      {routePositions && routePositions.length > 1 && (
        <Polyline
          positions={routePositions.map(({ lat, lng }) => [lat, lng])}
          pathOptions={{ color: "#047857", weight: 5, opacity: 0.9 }}
        />
      )}

      {visiblePois.length > 0 && (
        <Pane name="poi-markers" style={{ zIndex: 550 }}>
          {visiblePois.map((poi) => <PoiMarker key={poi.id} poi={poi} />)}
        </Pane>
      )}

      {kosts.map((kost) => (
        <PriceMarker
          key={`price-${kost.id}`}
          kost={kost}
          active={selectedId === kost.id || highlightedId === kost.id}
          onSelect={onSelect}
        />
      ))}
    </MapContainer>
  );
}
