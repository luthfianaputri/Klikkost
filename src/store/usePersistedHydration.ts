"use client";

import { useSyncExternalStore } from "react";
import { useCompareStore } from "@/store/compareStore";
import { useContactStore } from "@/store/contactStore";
import { useSavedStore } from "@/store/savedStore";

const subscribeSaved = (onChange: () => void) =>
  useSavedStore.persist.onFinishHydration(onChange);
const getSavedSnapshot = () => useSavedStore.persist.hasHydrated();

const subscribeContacts = (onChange: () => void) =>
  useContactStore.persist.onFinishHydration(onChange);
const getContactsSnapshot = () => useContactStore.persist.hasHydrated();

const subscribeCompare = (onChange: () => void) =>
  useCompareStore.persist.onFinishHydration(onChange);
const getCompareSnapshot = () => useCompareStore.persist.hasHydrated();

export function useSavedHydrated() {
  return useSyncExternalStore(subscribeSaved, getSavedSnapshot, () => false);
}

export function useContactsHydrated() {
  return useSyncExternalStore(subscribeContacts, getContactsSnapshot, () => false);
}

export function useCompareHydrated() {
  return useSyncExternalStore(subscribeCompare, getCompareSnapshot, () => false);
}
