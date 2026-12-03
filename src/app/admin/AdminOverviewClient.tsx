"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type ChartPoint = {
  label: string;
  count: number;
};

type PendingItem = {
  id: string;
  name: string;
  ownerName: string;
  area: string;
  createdAt: string;
};

type RoomAvailabilityItem = {
  id: string;
  name: string;
  availableRooms: number;
  totalRooms: number;
  kostName: string;
  area: string;
};

const barColors = [
  "bg-[#10B981]",
  "bg-[#0EA5E9]",
  "bg-[#8B5CF6]",
  "bg-[#F59E0B]",
  "bg-[#047857]",
];

export function SubmissionTrendCard({
  series7,
  series30,
}: {
  series7: ChartPoint[];
  series30: ChartPoint[];
}) {
  const [range, setRange] = useState<"7" | "30">("7");
  const data = range === "7" ? series7 : series30;

  const width = 560;
  const height = 190;
  const padLeft = 28;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 28;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const rawMax = Math.max(...data.map((d) => d.count), 4);
  const maxVal = Math.ceil(rawMax / 4) * 4;
  const midVal = Math.round(maxVal / 2);

  const points = data.map((point, index) => {
    const x =
      padLeft +
      (data.length <= 1 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth);
    const y = padTop + plotHeight - (point.count / maxVal) * plotHeight;
    return { ...point, x, y };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : "";

  return (
    <section className="rounded-3xl border border-emerald-950/5 bg-white p-6 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Pengajuan kost masuk
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Jumlah pengajuan baru per periode
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setRange("7")}
            className={`rounded-lg px-3 py-1.5 transition ${
              range === "7"
                ? "bg-white text-[#0F172A] shadow-2xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            7 hari
          </button>
          <button
            type="button"
            onClick={() => setRange("30")}
            className={`rounded-lg px-3 py-1.5 transition ${
              range === "30"
                ? "bg-white text-[#0F172A] shadow-2xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            30 hari
          </button>
        </div>
      </div>

      <div className="mt-5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full overflow-visible"
          role="img"
          aria-label="Grafik pengajuan kost masuk"
        >
          <defs>
            <linearGradient id="klikkostTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[
            { val: maxVal, y: padTop },
            { val: midVal, y: padTop + plotHeight / 2 },
            { val: 0, y: padTop + plotHeight },
          ].map((grid) => (
            <g key={grid.val}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={grid.y}
                y2={grid.y}
                stroke="#E2E8F0"
                strokeDasharray={grid.val === 0 ? undefined : "4 4"}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={grid.y + 4}
                textAnchor="end"
                className="fill-[#94A3B8] text-[11px] font-medium"
              >
                {grid.val}
              </text>
            </g>
          ))}

          {areaPath && <path d={areaPath} fill="url(#klikkostTrendFill)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#10B981"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt, idx) => {
            const showLabel =
              range === "7" || idx === 0 || idx === points.length - 1 || idx % 5 === 0;
            return (
              <g key={`${pt.label}-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={range === "7" ? 4.2 : 3}
                  fill="#FFFFFF"
                  stroke="#10B981"
                  strokeWidth="2.5"
                >
                  <title>{`${pt.label}: ${pt.count} pengajuan`}</title>
                </circle>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-[#64748B] text-[11px] font-medium"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

export function QuickApprovalList({ items }: { items: PendingItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function handleAction(
    item: PendingItem,
    status: "VERIFIED" | "REJECTED"
  ) {
    if (
      status === "REJECTED" &&
      !window.confirm(`Tolak pengajuan "${item.name}"?`)
    ) {
      return;
    }
    setError("");
    setBusyId(item.id);
    try {
      const response = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verification",
          kostId: item.id,
          status,
        }),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "Perubahan gagal disimpan.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="rounded-3xl border border-emerald-950/5 bg-white p-6 shadow-2xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Antrean persetujuan
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Pengajuan kost yang perlu ditinjau
          </p>
        </div>

        <Link
          href="/admin/antrean"
          className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200/80 transition hover:bg-amber-100"
        >
          {items.length > 0 ? `${items.length} teratas` : "Lihat semua"}
        </Link>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-emerald-900/15 px-4 py-10 text-center text-sm text-[#64748B]">
          Tidak ada pengajuan yang menunggu persetujuan.
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100">
          {items.map((kost) => (
            <div
              key={kost.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ECFDF5] font-heading text-sm font-extrabold text-[#047857]">
                  {kost.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#0F172A]">
                    {kost.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#64748B]">
                    {kost.ownerName} · {kost.area} ·{" "}
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "medium",
                      timeZone: "Asia/Jakarta",
                    }).format(new Date(kost.createdAt))}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === kost.id}
                  onClick={() => void handleAction(kost, "VERIFIED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-[#10B981] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#059669] disabled:opacity-50"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  disabled={busyId === kost.id}
                  onClick={() => void handleAction(kost, "REJECTED")}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                >
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function RoomAvailabilityProgressCard({
  rooms,
}: {
  rooms: RoomAvailabilityItem[];
}) {
  return (
    <section className="rounded-3xl border border-emerald-950/5 bg-white p-6 shadow-2xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Ketersediaan kamar
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Kamar kosong dibanding total kamar
          </p>
        </div>
        <Link
          href="/admin/ketersediaan"
          className="text-xs font-bold text-[#047857] hover:text-[#065F46] hover:underline"
        >
          Kelola →
        </Link>
      </div>

      {rooms.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-emerald-900/15 px-4 py-10 text-center text-sm text-[#64748B]">
          Belum ada kamar tersedia.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {rooms.map((room, index) => {
            const pct =
              room.totalRooms > 0
                ? Math.min(100, Math.round((room.availableRooms / room.totalRooms) * 100))
                : 0;
            const barClass = barColors[index % barColors.length];

            return (
              <div key={room.id}>
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm text-[#0F172A]">
                    <span className="font-bold">{room.kostName}</span>{" "}
                    <span className="text-xs font-normal text-[#64748B]">
                      {room.name} · {room.area}
                    </span>
                  </p>
                  <span className="shrink-0 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#047857]">
                    {room.availableRooms} / {room.totalRooms}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}