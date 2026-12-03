import Link from "next/link";
import { Check, DoorOpen, Hourglass, Smile } from "lucide-react";
import { VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  QuickApprovalList,
  RoomAvailabilityProgressCard,
  SubmissionTrendCard,
} from "./AdminOverviewClient";

export const dynamic = "force-dynamic";

function buildTrendSeries(dates: Date[], days: number) {
  const formatterKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const formatterLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: days <= 7 ? "short" : undefined,
    day: days > 7 ? "numeric" : undefined,
    month: days > 7 ? "short" : undefined,
    timeZone: "Asia/Jakarta",
  });

  const countsByDay = new Map<string, number>();
  for (const date of dates) {
    const key = formatterKey.format(date);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  const now = new Date();
  const series: { label: string; count: number }[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const key = formatterKey.format(d);
    const rawLabel = formatterLabel.format(d);
    const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
    series.push({
      label,
      count: countsByDay.get(key) ?? 0,
    });
  }

  return series;
}

export default async function AdminPage() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    pendingCount,
    verifiedActiveCount,
    regularActiveCount,
    ownerCount,
    availableRooms,
    pendingKosts,
    topRooms,
    recentKostDates,
  ] = await Promise.all([
    prisma.kost.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
    prisma.kost.count({
      where: { isActive: true, verificationStatus: VerificationStatus.VERIFIED },
    }),
    prisma.kost.count({
      where: {
        isActive: true,
        verificationStatus: { not: VerificationStatus.VERIFIED },
      },
    }),
    prisma.user.count({ where: { role: "OWNER" } }),
    prisma.roomType.aggregate({
      where: { kost: { isActive: true } },
      _sum: { availableRooms: true },
    }),
    prisma.kost.findMany({
      where: { verificationStatus: VerificationStatus.PENDING },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        name: true,
        ownerName: true,
        area: true,
        createdAt: true,
      },
    }),
    prisma.roomType.findMany({
      where: { availableRooms: { gt: 0 }, kost: { isActive: true } },
      orderBy: [{ availableRooms: "desc" }, { kost: { name: "asc" } }],
      take: 4,
      select: {
        id: true,
        name: true,
        availableRooms: true,
        totalRooms: true,
        kost: { select: { name: true, area: true } },
      },
    }),
    prisma.kost.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    }),
  ]);

  const totalActiveKost = verifiedActiveCount + regularActiveCount;
  const verifiedPct =
    totalActiveKost > 0
      ? Math.round((verifiedActiveCount / totalActiveKost) * 100)
      : 0;
  const regularPct = totalActiveKost > 0 ? 100 - verifiedPct : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const verifiedStroke = (verifiedPct / 100) * circumference;

  const dates = recentKostDates.map((item) => item.createdAt);
  const series7 = buildTrendSeries(dates, 7);
  const series30 = buildTrendSeries(dates, 30);

  const cards = [
    {
      label: "Menunggu persetujuan",
      value: pendingCount,
      detail: "kost berstatus Pending",
      icon: Hourglass,
      iconClass: "bg-[#FFFBEB] text-[#D97706]",
    },
    {
      label: "Kost aktif",
      value: totalActiveKost,
      detail: `${verifiedActiveCount} Verified · ${regularActiveCount} Reguler`,
      icon: Check,
      iconClass: "bg-[#ECFDF5] text-[#047857]",
    },
    {
      label: "Kamar tersedia",
      value: availableRooms._sum.availableRooms ?? 0,
      detail: "di seluruh kost aktif",
      icon: DoorOpen,
      iconClass: "bg-sky-50 text-sky-700",
    },
    {
      label: "Akun pemilik",
      value: ownerCount,
      detail: "pengguna dengan role Owner",
      icon: Smile,
      iconClass: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* BANNER UTAMA HIJAU KLIKKOST */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#047857] via-[#059669] to-[#16A34A] px-6 py-6 text-white shadow-2xs sm:px-8 sm:py-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/10"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight text-white sm:text-2xl">
              {pendingCount > 0
                ? `${pendingCount} pengajuan kost menunggu keputusan Anda`
                : "Semua pengajuan kost sudah ditinjau"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
              {pendingCount > 0
                ? "Tinjau pengajuan terbaru agar pemilik kost tidak menunggu terlalu lama dan data di peta tetap akurat."
                : "Pantau ketersediaan kamar, inspeksi, dan aktivitas pemilik kost secara berkala."}
            </p>
          </div>

          <Link
            href="/admin/antrean"
            style={{ backgroundColor: "#FFFFFF", color: "#047857" }}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-2xl bg-white px-5 text-sm font-bold text-[#047857] shadow-2xs transition hover:bg-[#ECFDF5]"
          >
            <span style={{ color: "#047857" }}>Tinjau antrean</span>
          </Link>
        </div>
      </section>

      {/* 4 KARTU KPI */}
      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="KPI admin"
      >
        {cards.map(({ label, value, detail, icon: Icon, iconClass }) => (
          <article
            key={label}
            className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition hover:border-[#A7F3D0]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-[#475569]">{label}</p>
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}
              >
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-3 font-heading text-3xl font-extrabold tabular-nums text-[#0F172A]">
              {value.toLocaleString("id-ID")}
            </p>
            <p className="mt-1.5 text-xs text-[#64748B]">{detail}</p>
          </article>
        ))}
      </section>

      {/* BARIS GRAFIK: TREN PENGAJUAN & DONUT KOMPOSISI */}
      <div className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
        <SubmissionTrendCard series7={series7} series30={series30} />

        <section className="flex flex-col justify-between rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0F172A]">
              Komposisi kost aktif
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Verified dibanding Reguler
            </p>
          </div>

          <div className="my-auto flex flex-wrap items-center justify-center gap-6 py-4 sm:justify-between">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg viewBox="0 0 144 144" className="h-40 w-40 -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="16"
                />
                {verifiedStroke > 0 && (
                  <circle
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke="#047857"
                    strokeWidth="16"
                    strokeDasharray={`${verifiedStroke} ${circumference}`}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-2xl font-extrabold tabular-nums text-[#0F172A]">
                  {totalActiveKost.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">
                  kost aktif
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#047857]" />
                  Verified
                </span>
                <span className="tabular-nums text-xs font-semibold text-[#64748B]">
                  <strong className="text-[#0F172A]">{verifiedActiveCount}</strong>{" "}
                  · {verifiedPct}%
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#E2E8F0]" />
                  Reguler
                </span>
                <span className="tabular-nums text-xs font-semibold text-[#64748B]">
                  <strong className="text-[#0F172A]">{regularActiveCount}</strong>{" "}
                  · {regularPct}%
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* BARIS BAWAH: ANTREAN PERSETUJUAN & KETERSEDIAAN KAMAR */}
      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <QuickApprovalList
          items={pendingKosts.map((item) => ({
            id: item.id,
            name: item.name,
            ownerName: item.ownerName,
            area: item.area,
            createdAt: item.createdAt.toISOString(),
          }))}
        />

        <RoomAvailabilityProgressCard
          rooms={topRooms.map((room) => ({
            id: room.id,
            name: room.name,
            availableRooms: room.availableRooms,
            totalRooms: room.totalRooms,
            kostName: room.kost.name,
            area: room.kost.area,
          }))}
        />
      </div>
    </div>
  );
}