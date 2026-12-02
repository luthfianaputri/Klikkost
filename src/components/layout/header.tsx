"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useSavedStore } from "@/store/savedStore";
import { useContactStore } from "@/store/contactStore";
import { PartnershipModal } from "@/components/kost/PartnershipSection";

const navigation = [
  { href: "/", label: "Beranda" },
  { href: "/peta", label: "Peta" },
  { href: "/tersimpan", label: "Tersimpan" },
  { href: "/riwayat", label: "Riwayat" },
];

type SessionUser = {
  name: string;
  role: "ADMIN" | "OWNER" | "STUDENT";
} | null;

const roleLabel: Record<string, string> = {
  ADMIN: "Admin",
  OWNER: "Pemilik Kost",
  STUDENT: "Mahasiswa",
};

const menuItemClass =
  "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<SessionUser>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const savedCount = useSavedStore((state) => state.savedIds.length);
  const inquiryCount = useContactStore((state) => state.contacts.length);

  // Cek siapa yang login. Kalau endpoint belum ada / gagal, anggap belum login.
  useEffect(() => {
    let cancelled = false;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) throw new Error("not ok");
        const data = await res.json();
        if (!cancelled) setUser(data?.user ?? null);
      } catch {
        if (!cancelled) setUser(null);
      }
    }
    loadSession();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Tutup menu saat klik di luar atau tekan Escape.
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    try {
      if (user?.role === "ADMIN") {
        await fetch("/api/admin/auth", { method: "DELETE" });
      } else {
        await fetch("/api/auth/logout", { method: "POST" });
      }
    } finally {
      setUser(null);
      router.push("/");
      router.refresh();
    }
  }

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

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Menu akun"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200 bg-[#ECFDF5] text-[#047857] transition-colors hover:bg-emerald-100"
            >
              <UserRound size={20} strokeWidth={2.2} />
              {user && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#047857]" />
              )}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[#E2E8F0] bg-white p-2 shadow-lg"
              >
                {user ? (
                  <>
                    <div className="px-3 pb-2 pt-1.5">
                      <p className="truncate text-sm font-bold text-[#0F172A]">
                        {user.name}
                      </p>
                      <span className="mt-1 inline-flex rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                        {roleLabel[user.role] ?? user.role}
                      </span>
                    </div>
                    <div className="my-1 h-px bg-[#E2E8F0]" />
                    {user.role === "ADMIN" ? (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <LayoutDashboard size={16} className="text-[#475569]" />
                        Dashboard Admin
                      </Link>
                    ) : (
                      <Link
                        href="/akun"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <UserRound size={16} className="text-[#475569]" />
                        Akun Saya
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link
                      href="/akun/masuk"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={menuItemClass}
                    >
                      <LogIn size={16} className="text-[#475569]" />
                      Masuk
                    </Link>
                    <Link
                      href="/akun/daftar"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className={menuItemClass}
                    >
                      <UserPlus size={16} className="text-[#475569]" />
                      Daftar
                    </Link>
                  </>
                )}

                {user?.role !== "ADMIN" && (
                  <>
                    <div className="my-1 h-px bg-[#E2E8F0]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setOwnerOpen(true);
                      }}
                      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-[#ECFDF5] px-3 text-left text-sm font-semibold text-[#047857] transition-colors hover:bg-emerald-100"
                    >
                      <Plus size={16} strokeWidth={2.4} />
                      Mitra Pemilik Kost
                    </button>
                  </>
                )}

                {user && (
                  <>
                    <div className="my-1 h-px bg-[#E2E8F0]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className={menuItemClass}
                    >
                      <LogOut size={16} className="text-[#475569]" />
                      Keluar
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <PartnershipModal open={ownerOpen} onClose={() => setOwnerOpen(false)} />
    </>
  );
}