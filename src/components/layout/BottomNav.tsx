"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, Heart, House, Map } from "lucide-react";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";

const items = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/peta", label: "Peta", icon: Map },
  { href: "/tersimpan", label: "Tersimpan", icon: Heart },
  { href: "/riwayat", label: "Riwayat", icon: Clock3 },
];

export default function BottomNav() {
  const pathname = usePathname();
  const savedCount = useSavedStore((state) => state.savedIds.length);
  const inquiryCount = useContactStore((state) => state.contacts.length);

  if (
    pathname.startsWith("/kost/") ||
    pathname.startsWith("/rute/") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 py-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          const count =
            label === "Tersimpan"
              ? savedCount
              : label === "Riwayat"
              ? inquiryCount
              : 0;

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                active ? "text-[#047857]" : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              <span
                className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-[#ECFDF5] text-[#047857]" : ""
                }`}
              >
                <Icon size={19} strokeWidth={2} aria-hidden="true" />
                {count > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#047857] px-1 text-[9px] font-bold tabular-nums text-white">
                    {count}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
