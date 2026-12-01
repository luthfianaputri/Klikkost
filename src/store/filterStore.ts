"use client";

import { create } from "zustand";

export type TierFilter = "Semua" | "VERIFIED" | "REGULAR";

interface FilterState {
  search: string;
  tipe: string[];
  fasilitas: string[];
  fakultas: string;
  minHarga: number;
  maxHarga: number;
  verified: TierFilter;
  onlyAvailable: boolean;
  quick: string;
  sort: string;

  setSearch: (value: string) => void;
  setTipe: (value: string) => void;
  setSingleTipe: (value: string) => void;
  setFasilitas: (value: string) => void;
  setFakultas: (value: string) => void;
  setMinHarga: (value: number) => void;
  setMaxHarga: (value: number) => void;
  setVerified: (value: TierFilter) => void;
  setOnlyAvailable: (value: boolean) => void;
  setQuick: (value: string) => void;
  setSort: (value: string) => void;
  reset: () => void;
}

const initialState = {
  search: "",
  tipe: [] as string[],
  fasilitas: [] as string[],
  fakultas: "Semua",
  minHarga: 0,
  maxHarga: 2000000,
  verified: "Semua" as TierFilter,
  onlyAvailable: false,
  quick: "Semua",
  sort: "Prioritas Verified",
};

export const useFilterStore = create<FilterState>((set) => ({
  ...initialState,

  setSearch: (search) => set({ search }),

  setTipe: (tipe) =>
    set((state) => ({
      tipe: state.tipe.includes(tipe)
        ? state.tipe.filter((item) => item !== tipe)
        : [...state.tipe, tipe],
    })),

  setSingleTipe: (value) =>
    set({ tipe: value === "Semua" ? [] : [value] }),

  setFasilitas: (fasilitas) =>
    set((state) => ({
      fasilitas: state.fasilitas.includes(fasilitas)
        ? state.fasilitas.filter((item) => item !== fasilitas)
        : [...state.fasilitas, fasilitas],
    })),

  setFakultas: (fakultas) => set({ fakultas }),
  setMinHarga: (minHarga) => set({ minHarga }),
  setMaxHarga: (maxHarga) => set({ maxHarga }),
  setVerified: (verified) => set({ verified }),
  setOnlyAvailable: (onlyAvailable) => set({ onlyAvailable }),
  setQuick: (quick) => set({ quick }),
  setSort: (sort) => set({ sort }),

  reset: () => set(initialState),
}));
