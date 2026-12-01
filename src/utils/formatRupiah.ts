
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

const MONTHS_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

/**
 * Format date to Indonesian "DD MMM YYYY" (e.g., "15 Okt 2026")
 */
export function formatDateIndonesian(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  if (isNaN(date.getTime())) return "Tanggal tidak valid";

  const day = date.getDate();
  const month = MONTHS_ID[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Format relative time in Indonesian (e.g., "Diperbarui 3 hari lalu", "Diperbarui kemarin")
 */
export function formatRelativeTime(dateString: string | Date): string {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  if (isNaN(date.getTime())) return "Tanggal tidak valid";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Diperbarui baru saja";
  if (diffDays === 0) return "Diperbarui hari ini";
  if (diffDays === 1) return "Diperbarui kemarin";
  if (diffDays < 30) return `Diperbarui ${diffDays} hari lalu`;
  if (diffDays < 365) return `Diperbarui ${Math.floor(diffDays / 30)} bulan lalu`;
  return `Diperbarui ${Math.floor(diffDays / 365)} tahun lalu`;
}

/**
 * Check if date is older than 30 days (for stale data warning)
 */
export function isOlderThan30Days(dateString: string | Date): boolean {
  const date = typeof dateString === "string" ? new Date(dateString) : dateString;
  if (isNaN(date.getTime())) return false;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays > 30;
}
