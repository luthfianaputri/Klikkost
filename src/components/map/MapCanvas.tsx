"use client";

import dynamic from "next/dynamic";
import type { KostListing } from "@/types";
import type {
  CampusLandmarkOption,
  MapCoordinate,
  MapPoi,
  PoiCategory,
} from "@/types/map";

interface MapCanvasProps {
  kosts: KostListing[];
  selectedId?: string;
  highlightedId?: string;
  onSelect?: (id: string) => void;
  routePositions?: MapCoordinate[];
  destination?: CampusLandmarkOption | null;
  pois?: MapPoi[];
  visiblePoiCategories?: PoiCategory[];
  userLocation?: MapCoordinate | null;
}

const InteractiveMap = dynamic(() => import("./InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-80 items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      Memuat peta...
    </div>
  ),
});

export default function MapCanvas({
  kosts,
  selectedId,
  highlightedId,
  onSelect,
  routePositions,
  destination,
  pois = [],
  visiblePoiCategories = [],
  userLocation,
}: MapCanvasProps) {
  return (
    <InteractiveMap
      kosts={kosts}
      selectedId={selectedId}
      highlightedId={highlightedId}
      onSelect={onSelect}
      routePositions={routePositions}
      destination={destination}
      pois={pois}
      visiblePoiCategories={visiblePoiCategories}
      userLocation={userLocation}
    />
  );
}
