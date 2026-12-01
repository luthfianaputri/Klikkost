"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ClipboardList, ExternalLink, LogOut, ShieldCheck } from "lucide-react";
import type { ContactStatus, KostListing } from "@/types";
import { useContactStore } from "@/store/contactStore";
import { useContactsHydrated } from "@/store/usePersistedHydration";
import { getKostWhatsappUrl } from "@/utils/kostHelpers";

const statusOptions: { value: ContactStatus; label: string }[] = [
  { value: "DRAFT", label: "Belum dikirim" },
  { value: "WA_SENT", label: "Pertanyaan dikirim" },
  { value: "AVAILABLE", label: "Kost tersedia" },
  { value: "UNAVAILABLE", label: "Kost tidak tersedia" },
  { value: "VISIT_REQUESTED", label: "Meminta jadwal kunjungan" },
  { value: "VISIT_CONFIRMED", label: "Kunjungan terjadwal" },
  { value: "VISITED", label: "Sudah dikunjungi" },
  { value: "NOT_SUITABLE", label: "Tidak sesuai" },
  { value: "PROCEED_RENT", label: "Lanjut proses sewa" },
];

export default function AdminClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const router = useRouter();
  const contacts = useContactStore((state) => state.contacts);
  const updateContact = useContactStore((state) => state.updateContact);
  const hydrated = useContactsHydrated();

  async function handleLogout() {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] px-4 py-8 text-[#475569] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#475569] hover:bg-white hover:text-[#0F172A]"
          >
            <ArrowLeft size={17} /> Kembali ke beranda
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
          >
            <LogOut size={16} /> Keluar
          </button>
        </div>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Panel Admin KlikKost
            </p>
            <h1 className="mt-1 font-heading text-3xl font-extrabold text-[#0F172A]">
              Pengelolaan Pertanyaan Kost
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Perbarui status dan catatan untuk setiap pertanyaan yang tersimpan di perangkat ini.
            </p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm">
            <span className="text-[#64748B]">Total pertanyaan</span>
            <strong className="ml-3 font-heading text-lg tabular-nums text-[#047857]">
              {contacts.length}
            </strong>
          </div>
        </div>

        {!hydrated ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center text-[#64748B]">
            Memuat data...
          </div>
        ) : contacts.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
            <ClipboardList size={34} className="mx-auto text-[#64748B]" />
            <h2 className="mt-4 font-heading text-xl font-bold text-[#0F172A]">
              Belum ada pertanyaan
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              Pertanyaan kost dari halaman Riwayat akan tampil di sini.
            </p>
            <Link
              href="/riwayat"
              className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold text-white transition-colors hover:bg-[#065F46]"
            >
              Lihat halaman riwayat
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {contacts.map((contact) => {
              const kost = kostData.find((item) => item.id === contact.kostId);
              if (!kost) return null;

              return (
                <article
                  key={contact.id}
                  className="grid gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                        {kost.name}
                      </h2>
                      {kost.verificationTier === "VERIFIED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857]">
                          <ShieldCheck size={12} /> Verified
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#64748B]">
                          Reguler
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#64748B]">{kost.address}</p>
                    <p className="mt-4 whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-6 text-[#0F172A]">
                      {contact.pesan}
                    </p>
                    <p className="mt-3 text-xs text-[#64748B]">
                      {new Intl.DateTimeFormat("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(contact.waktu))}
                    </p>
                    <a
                      href={getKostWhatsappUrl(kost, contact.pesan)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#16A34A] hover:text-[#15803D]"
                    >
                      Buka WhatsApp <ExternalLink size={15} />
                    </a>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor={`status-${contact.id}`}
                        className="mb-2 block text-sm font-semibold text-[#0F172A]"
                      >
                        Status
                      </label>
                      <select
                        id={`status-${contact.id}`}
                        value={contact.status}
                        onChange={(event) => {
                          const status = statusOptions.find(
                            (option) => option.value === event.target.value
                          )?.value;
                          if (status) {
                            updateContact(contact.id, { status });
                          }
                        }}
                        className="min-h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none focus:border-[#047857]"
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor={`admin-note-${contact.id}`}
                        className="mb-2 block text-sm font-semibold text-[#0F172A]"
                      >
                        Catatan untuk calon penghuni
                      </label>
                      <textarea
                        id={`admin-note-${contact.id}`}
                        rows={3}
                        value={contact.adminNote ?? ""}
                        onChange={(event) =>
                          updateContact(contact.id, {
                            adminNote: event.target.value,
                          })
                        }
                        placeholder="Tambahkan informasi atau tindak lanjut"
                        className="w-full resize-y rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] outline-none placeholder:text-[#64748B] focus:border-[#047857]"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="mt-5 text-xs text-[#64748B]">
          Data panel ini hanya disimpan secara lokal pada browser.
        </p>
      </div>
    </main>
  );
}
