import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, DoorOpen, UserRound } from "lucide-react";
import { VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EmptyMessage } from "./AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [
    pendingCount,
    verifiedActiveCount,
    regularActiveCount,
    ownerCount,
    availableRooms,
    pendingKosts,
    topRooms,
  ] = await Promise.all([
    prisma.kost.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
    prisma.kost.count({ where: { isActive: true, verificationStatus: VerificationStatus.VERIFIED } }),
    prisma.kost.count({ where: { isActive: true, verificationStatus: { not: VerificationStatus.VERIFIED } } }),
    prisma.user.count({ where: { role: "OWNER" } }),
    prisma.roomType.aggregate({
      where: { kost: { isActive: true } },
      _sum: { availableRooms: true },
    }),
    prisma.kost.findMany({
      where: { verificationStatus: VerificationStatus.PENDING },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, name: true, ownerName: true, area: true, createdAt: true },
    }),
    prisma.roomType.findMany({
      where: { availableRooms: { gt: 0 }, kost: { isActive: true } },
      orderBy: [{ availableRooms: "desc" }, { kost: { name: "asc" } }],
      take: 5,
      select: {
        id: true,
        name: true,
        availableRooms: true,
        totalRooms: true,
        kost: { select: { name: true, area: true } },
      },
    }),
  ]);
  const cards = [
    { label: "Menunggu persetujuan", value: pendingCount, detail: "kost berstatus Pending", icon: Building2, tone: "amber" },
    { label: "Kost aktif", value: verifiedActiveCount + regularActiveCount, detail: `${verifiedActiveCount} Verified · ${regularActiveCount} Reguler`, icon: BadgeCheck, tone: "green" },
    { label: "Kamar tersedia", value: availableRooms._sum.availableRooms ?? 0, detail: "di seluruh kost aktif", icon: DoorOpen, tone: "blue" },
    { label: "Akun pemilik", value: ownerCount, detail: "pengguna dengan role Owner", icon: UserRound, tone: "purple" },
  ];

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-semibold text-[#047857]">Ringkasan operasional</p>
        <h2 className="mt-1 font-heading text-2xl font-extrabold text-[#0F172A] sm:text-3xl">Pantau aktivitas KlikKost</h2>
        <p className="mt-2 text-sm text-[#64748B]">Data ditampilkan langsung dari database.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="KPI admin">
        {cards.map(({ label, value, detail, icon: Icon, tone }) => (
          <article key={label} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-[#475569]">{label}</p>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone === "amber" ? "bg-amber-50 text-amber-700" : tone === "green" ? "bg-emerald-50 text-emerald-700" : tone === "blue" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700"}`}>
                <Icon size={19} />
              </span>
            </div>
            <p className="mt-4 font-heading text-3xl font-extrabold tabular-nums text-[#0F172A]">{value.toLocaleString("id-ID")}</p>
            <p className="mt-1 text-xs text-[#64748B]">{detail}</p>
          </article>
        ))}
      </section>
      {/* TODO: Ringkasan pendapatan dan status pembayaran belum ditampilkan karena tabelnya belum tersedia. */}
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">Antrean persetujuan</h2>
              <p className="mt-1 text-xs text-[#64748B]">Pengajuan kost yang perlu ditinjau</p>
            </div>
            <Link href="/admin/antrean" className="inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:text-[#065F46]">
              Lihat semua <ArrowRight size={14} />
            </Link>
          </div>
          {pendingKosts.length ? (
            <div className="divide-y divide-[#E2E8F0]">
              {pendingKosts.map((kost) => (
                <div key={kost.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{kost.name}</p>
                    <p className="mt-1 truncate text-xs text-[#64748B]">{kost.ownerName} · {kost.area}</p>
                  </div>
                  <span className="shrink-0 text-xs text-[#64748B]">
                    {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(kost.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          ) : <div className="p-5"><EmptyMessage message="Tidak ada pengajuan yang menunggu persetujuan." /></div>}
        </section>
        <section className="rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">Ketersediaan kamar</h2>
              <p className="mt-1 text-xs text-[#64748B]">Tipe kamar dengan ketersediaan tertinggi</p>
            </div>
            <Link href="/admin/ketersediaan" className="inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:text-[#065F46]">
              Kelola <ArrowRight size={14} />
            </Link>
          </div>
          {topRooms.length ? (
            <div className="divide-y divide-[#E2E8F0]">
              {topRooms.map((room) => (
                <div key={room.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{room.kost.name}</p>
                    <p className="mt-1 truncate text-xs text-[#64748B]">{room.name} · {room.kost.area}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold tabular-nums text-emerald-700">
                    {room.availableRooms} / {room.totalRooms}
                  </span>
                </div>
              ))}
            </div>
          ) : <div className="p-5"><EmptyMessage message="Belum ada kamar tersedia." /></div>}
        </section>
      </div>
    </div>
  );
}
