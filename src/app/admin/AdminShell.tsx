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
  pendingCount,
  children,
}: Readonly<{
  adminName: string;
  pendingCount?: number;
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  if (pathname === "/admin/login") return children;

  const today = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const title = titles[pathname] ?? "Panel Admin";

  async function logout() {
    setLogoutError("");
    setLoggingOut(true);
    try {
      const response = await fetch("/api/admin/auth", { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Gagal keluar dari panel admin.");
      }
      router.push("/admin/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Gagal keluar dari panel admin."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  function sidebar() {
    return (
      <div className="flex h-full flex-col bg-gradient-to-b from-[#047857] via-[#065F46] to-[#064E3B] text-emerald-50">
        <div className="flex h-[76px] items-center justify-between px-5">
          <Link
            href="/admin"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight text-white"
          >
            <span>
              Klik<span className="text-[#A7F3D0]">Kost</span>
            </span>
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white ring-1 ring-white/20">
              ADMIN
            </span>
          </Link>
          <button
            type="button"
            className="rounded-xl p-2 text-emerald-100/85 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Menu admin">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            const showPendingBadge =
              href === "/admin/antrean" &&
              typeof pendingCount === "number" &&
              pendingCount > 0;

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setDrawerOpen(false)}
                aria-current={active ? "page" : undefined}
                data-active={active ? "true" : "false"}
                style={
                  active
                    ? { backgroundColor: "#FFFFFF", color: "#047857" }
                    : undefined
                }
                className={`admin-nav-link group flex min-h-11 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-sm transition-all ${
                  active
                    ? "bg-white font-bold text-[#047857] shadow-2xs"
                    : "font-medium text-emerald-50/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span
                  style={active ? { color: "#047857" } : undefined}
                  className="flex min-w-0 items-center gap-3"
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.4 : 1.8}
                    style={active ? { color: "#047857" } : undefined}
                    className={
                      active
                        ? "shrink-0 text-[#047857]"
                        : "shrink-0 text-emerald-100/85 group-hover:text-white"
                    }
                  />
                  <span
                    style={active ? { color: "#047857" } : undefined}
                    className="leading-snug"
                  >
                    {label}
                  </span>
                </span>

                {showPendingBadge && (
                  <span
                    className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                      active
                        ? "bg-[#D97706] text-white"
                        : "bg-[#D97706] text-white"
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/15 px-5 py-4">
          <p className="truncate text-sm font-bold text-white">{adminName}</p>
          <p className="pt-0.5 text-xs text-emerald-100/80">Administrator</p>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void logout()}
            className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg text-xs font-semibold text-[#A7F3D0] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut size={15} />
            <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
          </button>
          {logoutError && (
            <p role="alert" className="pt-2 text-xs text-rose-200">
              {logoutError}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-[100dvh] bg-[#F8FAFC] text-[#475569]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shadow-2xs lg:block">
        {sidebar()}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-950/45"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] shadow-xl">
            {sidebar()}
          </aside>
        </div>
      )}

      <div className="min-h-[100dvh] lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-[#F8FAFC]/95 backdrop-blur">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="flex min-h-[76px] items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs transition hover:bg-[#ECFDF5] lg:hidden"
                aria-label="Buka menu"
              >
                <Menu size={19} />
              </button>

              <div className="min-w-0 flex-1">
                <h1 className="truncate font-heading text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                  {title}
                </h1>
                <p className="truncate text-[11px] text-[#64748B] sm:text-xs">
                  Halo, {adminName} · {today}
                </p>
              </div>

              <form action="/admin/kost" className="hidden w-full max-w-sm md:block">
                <label className="relative block">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                  />
                  <input
                    name="q"
                    placeholder="Cari nama kost atau area..."
                    aria-label="Cari nama kost atau area"
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3.5 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#64748B] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                  />
                </label>
              </form>

              <div className="hidden items-center gap-2.5 pl-2 sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#047857] text-sm font-bold text-white shadow-2xs">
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
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
                />
                <input
                  name="q"
                  placeholder="Cari nama kost atau area..."
                  aria-label="Cari nama kost atau area"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-3.5 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#64748B] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                />
              </label>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}