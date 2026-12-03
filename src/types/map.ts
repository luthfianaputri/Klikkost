export interface MapCoordinate {
  lat: number;
  lng: number;
}

export interface CampusLandmarkOption extends MapCoordinate {
  id: string;
  code: string;
  name: string;
}

export type PoiCategory =
  | "laundry"
  | "repair"
  | "food"
  | "convenience"
  | "copyshop"
  | "atm"
  | "pharmacy"
  | "worship";

export interface MapPoi extends MapCoordinate {
  id: string;
  category: PoiCategory;
  name: string;
  distanceMeters?: number;
  isApproximate?: boolean;
}

export const POI_CATEGORY_LABELS: Record<PoiCategory, string> = {
  laundry: "Laundry",
  repair: "Bengkel",
  food: "Tempat makan",
  convenience: "Minimarket",
  copyshop: "Fotokopi",
  atm: "ATM & Bank",
  pharmacy: "Apotek",
  worship: "Masjid/Mushola",
};
