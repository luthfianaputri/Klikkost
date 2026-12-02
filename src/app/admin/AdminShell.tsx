"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";

const navigation = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/antrean", label: "Antrean Persetujuan", icon: ClipboardCheck },
  { href: "/admin/kost", label: "Kost", icon: Building2 },
  { href: "/admin/ketersediaan", label: "Ketersediaan Kamar", icon: DoorOpen },
  { href: "/admin/inspeksi", label: "Inspeksi", icon: ClipboardList },
  { href: "/admin/pemilik", label: "Pemilik", icon: Users },
  { href: "/admin/pertanyaan", label: "Pertanyaan Masuk", icon: MessageCircle },
  { href: "/admin/ulasan", label: "Ulasan", icon: Star },
];

const titles: Record<string, string> = {
  "/admin": "Ringkasan",
  "/admin/antrean": "Antrean Persetujuan",
  "/admin/kost": "Kost",
  "/admin/ketersediaan": "Ketersediaan Kamar",
  "/admin/inspeksi": "Inspeksi",
  "/admin/pemilik": "Pemilik",
  "/admin/pertanyaan": "Pertanyaan Masuk",
  "/admin/ulasan": "Ulasan",
};

function isActivePath(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminShell({
  adminName,
  children,
}: Readonly<{ adminName: string; children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  if (pathname === "/admin/login") return children;

  const today = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const title = titles[pathname] ?? "Panel Admin";

  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/auth", { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Gagal keluar dari panel admin.");
      }
      router.push("/admin/login");
      router.refresh();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Gagal keluar dari panel admin.");
    }
  }

  function sidebar() {
    return (
      <div className="flex h-full flex-col bg-white">
        <div className="flex h-[76px] items-center justify-between border-b border-[#E2E8F0] px-6">
          <Link href="/admin" className="font-heading text-xl font-extrabold text-[#0F172A]">
            Klik<span className="text-[#047857]">Kost</span>
            <span className="ml-2 text-xs font-semibold tracking-wide text-[#64748B]">ADMIN</span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 text-[#475569] hover:bg-slate-100 lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Menu admin">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#ECFDF5] text-[#047857]"
                    : "text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#E2E8F0] p-4">
          <p className="truncate px-2 text-sm font-semibold text-[#0F172A]">{adminName}</p>
          <p className="px-2 pt-0.5 text-xs text-[#64748B]">Administrator</p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#475569] hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut size={17} /> Keluar
          </button>
          {logoutError && <p role="alert" className="px-2 pt-2 text-xs text-rose-700">{logoutError}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-[100dvh] bg-[#F8FAFC] text-[#475569]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E2E8F0] lg:block">
        {sidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] border-r border-[#E2E8F0] shadow-xl">
            {sidebar()}
          </aside>
        </div>
      )}

      <div className="min-h-[100dvh] lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex min-h-[76px] items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#475569] hover:bg-slate-50 lg:hidden"
                aria-label="Buka menu"
              >
                <Menu size={19} />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-heading text-lg font-bold text-[#0F172A] sm:text-xl">
                  {title}
                </h1>
                <p className="truncate text-[10px] text-[#64748B] sm:text-xs">
                  Halo, {adminName} · {today}
                </p>
              </div>
              <form action="/admin/kost" className="hidden w-full max-w-sm md:block">
                <label className="relative block">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                  />
                  <input
                    name="q"
                    placeholder="Cari nama kost atau area..."
                    aria-label="Cari nama kost atau area"
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#047857]"
                  />
                </label>
              </form>
              <div className="hidden items-center gap-2 border-l border-[#E2E8F0] pl-4 sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ECFDF5] text-sm font-bold text-[#047857]">
                  {adminName.slice(0, 1).toUpperCase()}
                </div>
                <span className="max-w-32 truncate text-sm font-semibold text-[#0F172A]">
                  {adminName}
                </span>
              </div>
            </div>
            <form action="/admin/kost" className="pb-3 md:hidden">
              <label className="relative block">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                />
                <input
                  name="q"
                  placeholder="Cari nama kost atau area..."
                  aria-label="Cari nama kost atau area"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-10 pr-3 text-sm text-[#0F172A] outline-none placeholder:text-[#94A3B8] focus:border-[#047857]"
                />
              </label>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
