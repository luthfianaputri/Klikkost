import {
  Banknote,
  Copy,
  Store,
  Utensils,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { PoiCategory } from "@/types/map";

export const POI_CATEGORY_CONFIG: {
  category: PoiCategory;
  label: string;
  color: string;
  icon: LucideIcon;
}[] = [
  { category: "laundry", label: "Laundry", color: "#7C3AED", icon: WashingMachine },
  { category: "repair", label: "Bengkel", color: "#B45309", icon: Wrench },
  { category: "food", label: "Tempat makan", color: "#EA580C", icon: Utensils },
  { category: "convenience", label: "Minimarket", color: "#0891B2", icon: Store },
  { category: "copyshop", label: "Fotokopi", color: "#2563EB", icon: Copy },
  { category: "atm", label: "ATM", color: "#047857", icon: Banknote },
];
