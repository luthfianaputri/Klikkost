"use client";

import {
  Check,
  ExternalLink,
  MessageCircle,
  Pencil,
  Power,
  Star,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getOwnerWhatsappUrl } from "@/utils/kostHelpers";

type PendingKost = {
  id: string;
  name: string;
  ownerName: string;
  ownerWhatsapp: string;
  area: string;
  createdAt: string;
};

type KostRow = {
  id: string;
  name: string;
  ownerName: string;
  area: string;
  verificationStatus: string;
  isActive: boolean;
};

type RoomRow = {
  id: string;
  name: string;
  availableRooms: number;
  totalRooms: number;
  kost: { name: string; area: string };
};

type OwnerOption = { id: string; name: string; email: string };

type ReviewRow = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { name: string };
  kost: { name: string };
};

function formatAdminDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

async function sendMutation(payload: Record<string, unknown>) {
  const response = await fetch("/api/admin/manage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as { message?: string };
  if (!response.ok) {
    throw new Error(result.message || "Perubahan gagal disimpan.");
  }
}

function StatusBadge({ status }: { status: string }) {
  const style =
    status === "PENDING"
      ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
      : status === "VERIFIED"
        ? "bg-[#ECFDF5] text-[#047857] ring-1 ring-emerald-200/80"
        : status === "REJECTED"
          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80";
  const label: Record<string, string> = {
    PENDING: "Menunggu",
    VERIFIED: "Verified",
    NEEDS_REVISION: "Perlu revisi",
    REJECTED: "Ditolak",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}
    >
      {label[status] ?? status}
    </span>
  );
}

export function ApprovalQueue({ kosts }: { kosts: PendingKost[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function update(
    kost: PendingKost,
    status: "VERIFIED" | "NEEDS_REVISION" | "REJECTED"
  ) {
    if (
      status === "REJECTED" &&
      !window.confirm(`Tolak pengajuan "${kost.name}"?`)
    ) {
      return;
    }
    setError("");
    setBusyId(kost.id);
    try {
      await sendMutation({ action: "verification", kostId: kost.id, status });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!kosts.length) {
    return <EmptyMessage message="Tidak ada kost yang menunggu persetujuan." />;
  }

  return (
    <div className="space-y-3.5">
      {error && <ErrorMessage message={error} />}
      {kosts.map((kost) => (
        <article
          key={kost.id}
          className="rounded-2xl border border-emerald-950/5 bg-white p-4 shadow-2xs transition hover:border-emerald-200/80 sm:p-5"
        >
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] font-heading text-sm font-bold text-[#047857]">
                {kost.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-base font-bold text-[#0F172A]">
                    {kost.name}
                  </h3>
                  <StatusBadge status="PENDING" />
                </div>
                <p className="mt-1 text-sm text-[#475569]">
                  {kost.area} · Pemilik:{" "}
                  <span className="font-medium text-[#0F172A]">
                    {kost.ownerName}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Masuk {formatAdminDate(kost.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={getOwnerWhatsappUrl(kost.ownerWhatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#475569] transition hover:border-emerald-300 hover:bg-[#ECFDF5]/60 hover:text-[#047857]"
              >
                <MessageCircle size={15} /> Chat Pemilik{" "}
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                disabled={busyId === kost.id}
                onClick={() => void update(kost, "NEEDS_REVISION")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-50 disabled:opacity-50"
              >
                <Pencil size={14} /> Minta Revisi
              </button>
              <button
                type="button"
                disabled={busyId === kost.id}
                onClick={() => void update(kost, "REJECTED")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/40 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
              >
                <X size={15} /> Tolak
              </button>
              <button
                type="button"
                disabled={busyId === kost.id}
                onClick={() => void update(kost, "VERIFIED")}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#047857] px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#065F46] disabled:opacity-50"
              >
                <Check size={15} /> Setujui &amp; Terbitkan
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function KostManagement({
  kosts,
  initialQuery = "",
}: {
  kosts: KostRow[];
  initialQuery?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState("ALL");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const filtered = kosts.filter((kost) => {
    const matchesText = `${kost.name} ${kost.area}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return matchesText && (status === "ALL" || kost.verificationStatus === status);
  });

  async function toggle(kost: KostRow) {
    setError("");
    setBusyId(kost.id);
    try {
      await sendMutation({
        action: "active",
        kostId: kost.id,
        isActive: !kost.isActive,
      });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama kost atau area"
          aria-label="Cari nama kost atau area"
          className="h-11 flex-1 rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#94A3B8] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter status verifikasi"
          className="h-11 rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm font-medium text-[#0F172A] shadow-2xs outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
        >
          <option value="ALL">Semua status</option>
          <option value="PENDING">Menunggu</option>
          <option value="VERIFIED">Verified</option>
          <option value="NEEDS_REVISION">Perlu revisi</option>
          <option value="REJECTED">Ditolak</option>
        </select>
      </div>
      {error && <ErrorMessage message={error} />}
      <div className="overflow-hidden rounded-2xl border border-emerald-950/5 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-5 py-3.5">Nama Kost</th>
                <th className="px-5 py-3.5">Pemilik</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Publikasi</th>
                <th className="px-5 py-3.5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((kost) => (
                <tr key={kost.id} className="transition hover:bg-[#ECFDF5]/30">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#0F172A]">{kost.name}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{kost.area}</p>
                  </td>
                  <td className="px-5 py-4 text-[#475569]">{kost.ownerName}</td>
                  <td className="px-5 py-4">
                    <StatusBadge status={kost.verificationStatus} />
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        kost.isActive
                          ? "bg-[#ECFDF5] text-[#047857]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {kost.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      disabled={busyId === kost.id}
                      onClick={() => void toggle(kost)}
                      className={`inline-flex min-h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-50 ${
                        kost.isActive
                          ? "border-rose-200 bg-rose-50/40 text-rose-700 hover:bg-rose-50"
                          : "border-emerald-200 bg-[#ECFDF5]/60 text-[#047857] hover:bg-[#ECFDF5]"
                      }`}
                    >
                      <Power size={14} />{" "}
                      {kost.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-[#64748B]"
                  >
                    Tidak ada kost yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function RoomAvailability({ rooms }: { rooms: RoomRow[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      rooms.map((room) => [room.id, String(room.availableRooms)])
    )
  );
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function save(room: RoomRow, value = values[room.id]) {
    const availableRooms = Number(value);
    if (
      !Number.isSafeInteger(availableRooms) ||
      availableRooms < 0 ||
      availableRooms > room.totalRooms
    ) {
      setError(
        `Jumlah tersedia untuk ${room.name} harus antara 0 dan ${room.totalRooms}.`
      );
      return;
    }
    setError("");
    setBusyId(room.id);
    try {
      await sendMutation({
        action: "availability",
        roomTypeId: room.id,
        availableRooms,
      });
      router.refresh();
    } catch (reason) {
      setValues((current) => ({
        ...current,
        [room.id]: String(room.availableRooms),
      }));
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!rooms.length) {
    return <EmptyMessage message="Belum ada data tipe kamar." />;
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}
      <div className="overflow-hidden rounded-2xl border border-emerald-950/5 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-5 py-3.5">Kost / Area</th>
                <th className="px-5 py-3.5">Tipe Kamar</th>
                <th className="px-5 py-3.5">Ketersediaan</th>
                <th className="px-5 py-3.5">Jumlah tersedia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((room) => {
                const available =
                  Number(values[room.id] ?? room.availableRooms) > 0;
                return (
                  <tr
                    key={room.id}
                    className="transition hover:bg-[#ECFDF5]/30"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0F172A]">
                        {room.kost.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {room.kost.area}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-medium text-[#0F172A]">
                      {room.name}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        disabled={busyId === room.id}
                        onClick={() => {
                          const next = available
                            ? 0
                            : Math.min(1, room.totalRooms);
                          setValues((current) => ({
                            ...current,
                            [room.id]: String(next),
                          }));
                          void save(room, String(next));
                        }}
                        className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold transition disabled:opacity-50 ${
                          available
                            ? "bg-[#ECFDF5] text-[#047857] hover:bg-emerald-100"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                        }`}
                      >
                        {available ? <Check size={14} /> : <X size={14} />}
                        {available ? "Tersedia" : "Penuh"}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={room.totalRooms}
                          value={values[room.id] ?? room.availableRooms}
                          onChange={(event) =>
                            setValues((current) => ({
                              ...current,
                              [room.id]: event.target.value,
                            }))
                          }
                          onBlur={() => {
                            if (
                              Number(values[room.id]) !== room.availableRooms
                            ) {
                              void save(room);
                            }
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void save(room);
                          }}
                          aria-label={`Jumlah kamar tersedia untuk ${room.kost.name} ${room.name}`}
                          className="h-9 w-20 rounded-xl border border-slate-200/90 bg-white px-2 text-center font-semibold tabular-nums text-[#0F172A] outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
                        />
                        <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold tabular-nums text-[#047857]">
                          / {room.totalRooms}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === room.id}
                          onClick={() => void save(room)}
                          className="rounded-xl p-2 text-[#047857] transition hover:bg-[#ECFDF5] disabled:opacity-50"
                          aria-label="Simpan ketersediaan"
                        >
                          <Check size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function OwnerKostAssignments({
  kosts,
  owners,
}: {
  kosts: (KostRow & { ownerId: string | null })[];
  owners: OwnerOption[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function assign(kostId: string, ownerId: string) {
    setError("");
    setBusyId(kostId);
    try {
      await sendMutation({
        action: "owner",
        kostId,
        ownerId: ownerId || null,
      });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Perubahan gagal disimpan."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!kosts.length) {
    return <EmptyMessage message="Belum ada data kost untuk dihubungkan." />;
  }
  if (!owners.length) {
    return <EmptyMessage message="Belum ada akun dengan role pemilik." />;
  }

  return (
    <div className="space-y-4">
      {error && <ErrorMessage message={error} />}
      <div className="overflow-hidden rounded-2xl border border-emerald-950/5 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-5 py-3.5">Kost</th>
                <th className="px-5 py-3.5">Kontak pemilik</th>
                <th className="px-5 py-3.5">Akun pemilik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {kosts.map((kost) => (
                <tr key={kost.id} className="transition hover:bg-[#ECFDF5]/30">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#0F172A]">{kost.name}</p>
                    <p className="mt-0.5 text-xs text-[#64748B]">{kost.area}</p>
                  </td>
                  <td className="px-5 py-4 text-[#475569]">{kost.ownerName}</td>
                  <td className="px-5 py-4">
                    <select
                      value={kost.ownerId ?? ""}
                      disabled={busyId === kost.id}
                      onChange={(event) => void assign(kost.id, event.target.value)}
                      aria-label={`Hubungkan akun pemilik untuk ${kost.name}`}
                      className="h-10 w-full max-w-sm rounded-xl border border-slate-200/90 bg-white px-3 text-sm text-[#0F172A] shadow-2xs outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15 disabled:opacity-50"
                    >
                      <option value="">Belum terhubung</option>
                      {owners.map((owner) => (
                        <option key={owner.id} value={owner.id}>
                          {owner.name} · {owner.email}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReviewManagement({ reviews }: { reviews: ReviewRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function remove(review: ReviewRow) {
    if (
      !window.confirm(
        `Hapus ulasan untuk "${review.kost.name}" dari ${review.user.name}?`
      )
    ) {
      return;
    }
    setError("");
    setBusyId(review.id);
    try {
      await sendMutation({ action: "deleteReview", reviewId: review.id });
      router.refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Ulasan gagal dihapus."
      );
    } finally {
      setBusyId("");
    }
  }

  if (!reviews.length) return <EmptyMessage message="Belum ada ulasan." />;

  return (
    <div className="space-y-3.5">
      {error && <ErrorMessage message={error} />}
      {reviews.map((review) => (
        <article
          key={review.id}
          className="rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-2xs transition hover:border-emerald-200/80"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#0F172A]">
                {review.kost.name}
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Oleh{" "}
                <span className="font-semibold text-[#475569]">
                  {review.user.name}
                </span>{" "}
                · {formatAdminDate(review.createdAt)}
              </p>
              <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600 ring-1 ring-amber-200/70">
                <Star size={14} fill="currentColor" /> {review.rating} / 5
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                {review.comment}
              </p>
            </div>
            <button
              type="button"
              disabled={busyId === review.id}
              onClick={() => void remove(review)}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/40 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
            >
              <X size={15} /> Hapus ulasan
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

export function EmptyMessage({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-emerald-900/15 bg-white px-6 py-12 text-center text-sm text-[#64748B] shadow-2xs">
      {message}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
    >
      {message}
    </p>
  );
}