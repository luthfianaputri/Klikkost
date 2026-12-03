"use client";

import Link from "next/link";
import { ClipboardList, ExternalLink, ShieldCheck } from "lucide-react";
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
  const contacts = useContactStore((state) => state.contacts);
  const updateContact = useContactStore((state) => state.updateContact);
  const hydrated = useContactsHydrated();

  return (
    <div className="text-[#475569]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Panel Admin KlikKost
            </p>
            <h1 className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
              Pengelolaan Pertanyaan Kost
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              Perbarui status dan catatan untuk setiap pertanyaan yang tersimpan di perangkat ini.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-950/5 bg-white px-4 py-3 text-sm shadow-2xs">
            <span className="text-[#64748B]">Total pertanyaan</span>
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#ECFDF5] px-2.5 font-heading text-base font-extrabold tabular-nums text-[#047857]">
              {contacts.length}
            </span>
          </div>
        </div>

        {!hydrated ? (
          <div className="rounded-2xl border border-emerald-950/5 bg-white p-10 text-center text-sm text-[#64748B] shadow-2xs">
            Memuat data...
          </div>
        ) : contacts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-900/15 bg-white px-6 py-16 text-center shadow-2xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
              <ClipboardList size={24} />
            </div>
            <h2 className="mt-4 font-heading text-xl font-bold text-[#0F172A]">
              Belum ada pertanyaan
            </h2>
            <p className="mt-2 text-sm text-[#64748B]">
              Pertanyaan kost dari halaman Riwayat akan tampil di sini.
            </p>
            <Link
              href="/riwayat"
              style={{ backgroundColor: "#047857", color: "#FFFFFF" }}
              className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#047857] px-5 text-sm font-bold text-white shadow-2xs transition-colors hover:bg-[#065F46]"
            >
              <span style={{ color: "#FFFFFF" }}>Lihat halaman riwayat</span>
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
                  className="grid gap-5 rounded-2xl border border-emerald-950/5 bg-white p-5 shadow-2xs transition hover:border-emerald-200/80 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                        {kost.name}
                      </h2>
                      {kost.verificationTier === "VERIFIED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857] ring-1 ring-emerald-200/80">
                          <ShieldCheck size={12} /> Verified
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#64748B]">
                          Reguler
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#64748B]">{kost.address}</p>
                    <p className="mt-4 whitespace-pre-wrap rounded-xl border border-emerald-950/5 bg-[#F8FAFC] p-4 text-sm leading-6 text-[#0F172A]">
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
                      style={{ backgroundColor: "#ECFDF5", color: "#047857" }}
                      className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#ECFDF5] px-3.5 text-xs font-bold text-[#047857] transition hover:bg-emerald-100"
                    >
                      <span style={{ color: "#047857" }}>Buka WhatsApp</span>{" "}
                      <ExternalLink size={14} style={{ color: "#047857" }} />
                    </a>
                  </div>

                  <div className="space-y-4 rounded-xl border border-emerald-950/5 bg-[#F8FAFC]/70 p-4">
                    <div>
                      <label
                        htmlFor={`status-${contact.id}`}
                        className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#0F172A]"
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
                        className="min-h-11 w-full rounded-xl border border-slate-200/90 bg-white px-3 text-sm font-medium text-[#0F172A] shadow-2xs outline-none transition focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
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
                        className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#0F172A]"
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
                        className="w-full resize-y rounded-xl border border-slate-200/90 bg-white p-3 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#94A3B8] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/15"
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
    </div>
  );
}