"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CompareState {
  compareIds: string[];
  toggleCompare: (id: string) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
}

export const MAX_COMPARE_ITEMS = 3;

export const useCompareStore = create<CompareState>()(
  persist(
    (set) => ({
      compareIds: [],

      toggleCompare: (id) =>
        set((state) => {
          if (state.compareIds.includes(id)) {
            return {
              compareIds: state.compareIds.filter((item) => item !== id),
            };
          }
          if (state.compareIds.length >= MAX_COMPARE_ITEMS) {
            // Replace the oldest item so user isn't silently blocked
            return {
              compareIds: [...state.compareIds.slice(1), id],
            };
          }
          return {
            compareIds: [...state.compareIds, id],
          };
        }),

      removeCompare: (id) =>
        set((state) => ({
          compareIds: state.compareIds.filter((item) => item !== id),
        })),

      clearCompare: () => set({ compareIds: [] }),
    }),
    {
      name: "klikkost-compare",
      skipHydration: true,
    }
  )
);
