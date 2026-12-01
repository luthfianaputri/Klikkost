"use client";

import Link from "next/link";
import {
  CircleMarker,
  Marker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { divIcon } from "leaflet";
import Image from "next/image";
import { useEffect } from "react";
import type { LatLngExpression } from "leaflet";
import type { KostListing } from "@/types";
import { formatRupiah } from "@/utils/formatRupiah";

const campus: LatLngExpression = [-7.0505, 110.393];

interface InteractiveMapProps {
  kosts: KostListing[];
  selectedId?: string;
  highlightedId?: string;
  onSelect?: (id: string) => void;
  routeToSelected: boolean;
}

function FocusSelected({ kost }: { kost?: KostListing }) {
  const map = useMap();

  useEffect(() => {
    if (kost) {
      map.setView([kost.coordinates.lat, kost.coordinates.lng], 16, {
        animate: true,
      });
    }
  }, [kost, map]);

  return null;
}

export default function InteractiveMap({
  kosts,
  selectedId,
  highlightedId,
  onSelect,
  routeToSelected,
}: InteractiveMapProps) {
  const selected = kosts.find((kost) => kost.id === selectedId);
  const route: LatLngExpression[] = selected
    ? [campus, [selected.coordinates.lat, selected.coordinates.lng]]
    : [];

  return (
    <MapContainer
      center={campus}
      zoom={15}
      scrollWheelZoom
      className="h-full min-h-80 w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FocusSelected kost={selected} />
      <CircleMarker
        center={campus}
        radius={10}
        pathOptions={{ color: "#0F172A", fillColor: "#D97706", fillOpacity: 1 }}
      >
        <Popup>
          <strong>Universitas Negeri Semarang (UNNES)</strong>
        </Popup>
      </CircleMarker>

      {routeToSelected && selected && (
        <Polyline
          positions={route}
          pathOptions={{ color: "#047857", dashArray: "8 8", weight: 5 }}
        />
      )}

      {kosts.map((kost) => {
        const active = selectedId === kost.id || highlightedId === kost.id;
        const isVerified = kost.verificationTier === "VERIFIED";
        const markerIcon = divIcon({
          className: "price-marker-wrapper",
          html: `<span class="price-marker${
            isVerified ? " price-marker-verified" : ""
          }${active ? " price-marker-active" : ""}">${
            isVerified ? "✓ " : ""
          }Rp ${Math.round(kost.pricing.monthlyRent / 1000)}rb</span>`,
          iconSize: [86, 32],
          iconAnchor: [43, 16],
        });

        return (
          <Marker
            key={`price-${kost.id}`}
            position={[kost.coordinates.lat, kost.coordinates.lng]}
            icon={markerIcon}
            eventHandlers={{ click: () => onSelect?.(kost.id) }}
            title={`${kost.name} · ${formatRupiah(kost.pricing.monthlyRent)}`}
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
                    {formatRupiah(kost.pricing.monthlyRent)}/bln
                  </span>
                  <Link
                    href={`/kost/${kost.slug}`}
                    className="inline-flex min-h-9 items-center rounded-xl bg-[#047857] px-3 text-xs font-semibold text-white"
                  >
                    Detail
                  </Link>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
