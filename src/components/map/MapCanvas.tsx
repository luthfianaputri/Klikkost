"use client";

import dynamic from "next/dynamic";
import type { InteractiveMapProps } from "./InteractiveMap";

const InteractiveMap = dynamic(() => import("./InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-56 items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      Memuat peta...
    </div>
  ),
});

export default function MapCanvas({
  pois = [],
  visiblePoiCategories = [],
  ...props
}: Omit<InteractiveMapProps, "pois" | "visiblePoiCategories"> & {
  pois?: InteractiveMapProps["pois"];
  visiblePoiCategories?: InteractiveMapProps["visiblePoiCategories"];
}) {
  return (
    <InteractiveMap
      {...props}
      pois={pois}
      visiblePoiCategories={visiblePoiCategories}
    />
  );
}
