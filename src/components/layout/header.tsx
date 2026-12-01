"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";
import { PartnershipModal } from "@/components/kost/PartnershipSection";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/peta", label: "Peta" },
  { href: "/tersimpan", label: "Tersimpan" },
  { href: "/riwayat", label: "Riwayat" },
];

export default function Header() {
  const pathname = usePathname();
  const [ownerOpen, setOwnerOpen] = useState(false);
  const savedCount = useSavedStore((state) => state.savedIds.length);
  const inquiryCount = useContactStore((state) => state.contacts.length);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-[#ECFDF5] text-[#047857]">
              <MapPin size={20} strokeWidth={2} />
            </div>
            <div>
              <p className="font-heading text-lg font-extrabold leading-none text-[#0F172A]">
                Klik<span className="text-[#047857]">Kost</span>
              </p>
              <p className="mt-1 hidden text-[10px] font-semibold tracking-wider text-[#64748B] sm:block">
                DIREKTORI KOST SEKITAR UNNES
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-1 md:flex"
          >
            {navigation.map(({ href, label }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const badgeCount =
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
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#ECFDF5] text-[#047857]"
                      : "text-[#475569] hover:bg-white hover:text-[#0F172A]"
                  }`}
                >
                  {label}
                  {badgeCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#047857] px-1.5 text-[10px] font-bold tabular-nums text-white">
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setOwnerOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-3.5 text-sm font-semibold text-[#047857] transition-colors hover:bg-emerald-100 sm:px-4"
          >
            <Plus size={17} strokeWidth={2.2} />
            <span className="hidden sm:inline">Mitra Pemilik Kost</span>
            <span className="sm:hidden">Mitra Kost</span>
          </button>
        </div>
      </header>

      <PartnershipModal open={ownerOpen} onClose={() => setOwnerOpen(false)} />
    </>
  );
}
