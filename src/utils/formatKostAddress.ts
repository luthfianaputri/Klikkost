export function formatKostAddress(address: string): string {
  return address.replace(/,\s*Gunungpati,\s*Semarang$/i, "").trim();
}
