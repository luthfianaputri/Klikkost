"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowUpRight,
  Clock3,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import type { ContactStatus, KostListing } from "@/types";
import { useContactStore } from "@/store/contactStore";
import { useContactsHydrated } from "@/store/usePersistedHydration";
import { formatRupiah } from "@/utils/formatRupiah";
import {
  getDefaultKostInquiryMessage,
  getKostWhatsappUrl,
} from "@/utils/kostHelpers";

const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const getRequestedKostId = () =>
  new URLSearchParams(window.location.search).get("kostId") ?? "";

const statusLabels: Record<ContactStatus, string> = {
  DRAFT: "Belum dikirim",
  WA_SENT: "Pertanyaan dikirim",
  AVAILABLE: "Kost tersedia",
  UNAVAILABLE: "Kost tidak tersedia",
  VISIT_REQUESTED: "Meminta jadwal kunjungan",
  VISIT_CONFIRMED: "Kunjungan terjadwal",
  VISITED: "Sudah dikunjungi",
  NOT_SUITABLE: "Tidak sesuai",
  PROCEED_RENT: "Lanjut proses sewa",
};

const quickMessages = [
  "Apakah kamar masih kosong bulan depan?",
  "Boleh survei lokasi langsung?",
  "Total biaya sewa + listrik + air berapa ya?",
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function RiwayatClient({
  kostData,
}: {
  kostData: KostListing[];
}) {
  const contacts = useContactStore((state) => state.contacts);
  const addContact = useContactStore((state) => state.addContact);
  const requestedKostId = useSyncExternalStore(
    subscribeToLocation,
    getRequestedKostId,
    () => ""
  );
  const [selectedKostOverride, setSelectedKostOverride] = useState<
    string | null
  >(null);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const hydrated = useContactsHydrated();
  const selectedKostId = selectedKostOverride ?? requestedKostId;

  const selectedKost = useMemo(
    () => kostData.find((kost) => kost.id === selectedKostId),
    [kostData, selectedKostId]
  );

  const automaticMessage = selectedKost
    ? getDefaultKostInquiryMessage(selectedKost)
    : "";
  const previewMessage = message.trim() || automaticMessage;

  const sortedContacts = useMemo(
    () =>
      [...contacts].sort(
        (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()
      ),
    [contacts]
  );

  function startInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedKost) return;
    if (!selectedKost.ownerWhatsapp) {
      setNotice(
        "Nomor pemilik kost ini belum tersedia. Silakan pilih kost lain."
      );
      return;
    }

    const text = previewMessage;
    addContact({
      kostId: selectedKost.id,
      status: "WA_SENT",
      pesan: text,
      waktu: new Date().toISOString(),
    });

    window.open(
      getKostWhatsappUrl(selectedKost, text),
      "_blank",
      "noopener,noreferrer"
    );
    setNotice("Pertanyaan dicatat. Percakapan WhatsApp dibuka di tab baru.");
    setMessage("");
  }

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC] pb-32 md:pb-14">
      <Header />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            Kontak Langsung Pemilik
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-[#0F172A]">
            Riwayat & Pertanyaan
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#475569]">
            Siapkan pesan ke pemilik kost via WhatsApp dan pantau kembali
            pertanyaan yang pernah kamu kirim dari perangkat ini.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {/* FORM KONTAK */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                <MessageCircle size={20} />
              </span>
              <div>
                <h2 className="font-heading font-bold text-[#0F172A]">
                  Hubungi Pemilik via WhatsApp
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Transaksi dan survei dikoordinasikan langsung dengan pemilik kost.
                </p>
              </div>
            </div>

            <form onSubmit={startInquiry} className="space-y-5">
              <div>
                <label
                  htmlFor="kost-selection"
                  className="mb-2 block text-sm font-semibold text-[#0F172A]"
                >
                  Pilih kost
                </label>
                <select
                  id="kost-selection"
                  required
                  value={selectedKostId}
                  onChange={(event) => {
                    setSelectedKostOverride(event.target.value);
                    setNotice("");
                  }}
                  className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none focus:border-[#047857]"
                >
                  <option value="">Pilih kost yang ingin ditanyakan</option>
                  {kostData.map((kost) => (
                    <option key={kost.id} value={kost.id}>
                      {kost.name} ({kost.verificationTier === "VERIFIED" ? "Verified" : "Reguler"}) —{" "}
                      {formatRupiah(kost.pricing.monthlyRent)}/bln
                    </option>
                  ))}
                </select>

                {selectedKost && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    {selectedKost.photos[0] ? (
                      <Image
                        src={selectedKost.photos[0].url}
                        alt={selectedKost.name}
                        width={64}
                        height={56}
                        unoptimized
                        className="h-14 w-16 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="h-14 w-16 shrink-0 rounded-xl bg-slate-200" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-heading text-sm font-bold text-[#0F172A]">
                          {selectedKost.name}
                        </p>
                        {selectedKost.verificationTier === "VERIFIED" && (
                          <ShieldCheck size={14} className="shrink-0 text-[#047857]" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-[#64748B]">
                        {selectedKost.area} · {formatRupiah(selectedKost.pricing.monthlyRent)}/bln
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-[#0F172A]">
                  Pertanyaan cepat
                </span>
                <div className="flex flex-wrap gap-2">
                  {quickMessages.map((quickMessage) => (
                    <button
                      key={quickMessage}
                      type="button"
                      onClick={() => setMessage(quickMessage)}
                      className="min-h-11 rounded-full border border-[#E2E8F0] bg-white px-3.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857]"
                    >
                      {quickMessage}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inquiry-message"
                  className="mb-2 block text-sm font-semibold text-[#0F172A]"
                >
                  Pesan
                </label>
                <textarea
                  id="inquiry-message"
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Tulis pertanyaanmu atau pilih salah satu template di atas."
                  className="w-full resize-y rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm leading-6 text-[#0F172A] outline-none placeholder:text-[#64748B] focus:border-[#047857]"
                />
              </div>

              {selectedKost && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-xs font-semibold text-[#64748B]">
                    Pratinjau pesan WhatsApp
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-[#0F172A]">
                    {previewMessage}
                  </p>
                </div>
              )}

              {selectedKost && !selectedKost.ownerWhatsapp && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-[#D97706]" />
                  Nomor pemilik belum tersedia. Silakan pilih kost lain.
                </p>
              )}

              <Button
                type="submit"
                variant="whatsapp"
                disabled={!selectedKost || !selectedKost.ownerWhatsapp}
                className="w-full"
              >
                <Send size={16} />
                {selectedKost && !selectedKost.ownerWhatsapp
                  ? "WhatsApp belum tersedia"
                  : "Kirim via WhatsApp"}
              </Button>

              {notice && (
                <p role="status" className="text-sm font-medium text-[#047857]">
                  {notice}
                </p>
              )}
            </form>
          </section>

          {/* TIMELINE RIWAYAT */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#0F172A]">
                <Clock3 size={20} />
              </span>
              <div>
                <h2 className="font-heading font-bold text-[#0F172A]">
                  Aktivitas & Riwayat Pertanyaan
                </h2>
                <p className="mt-0.5 text-xs tabular-nums text-[#64748B]">
                  {contacts.length} aktivitas tersimpan di perangkat ini
                </p>
              </div>
            </div>

            {!hydrated ? (
              <div className="space-y-4" aria-label="Memuat riwayat">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="flex gap-3 border-l border-[#E2E8F0] pb-5 pl-5"
                  >
                    <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedContacts.length > 0 ? (
              <div className="space-y-0">
                {sortedContacts.map((contact) => {
                  const kost = kostData.find((item) => item.id === contact.kostId);
                  if (!kost) return null;

                  return (
                    <article
                      key={contact.id}
                      className="relative border-l border-[#E2E8F0] pb-6 pl-5 last:pb-0"
                    >
                      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#047857]" />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-heading font-bold text-[#0F172A]">
                            {kost.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {formatDate(contact.waktu)}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
                          {statusLabels[contact.status]}
                        </span>
                      </div>
                      <p className="mt-2.5 line-clamp-2 text-sm leading-6 text-[#475569]">
                        {contact.pesan}
                      </p>
                      {contact.adminNote && (
                        <p className="mt-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]">
                          Catatan: {contact.adminNote}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/kost/${kost.slug}`}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                        >
                          Detail <ArrowUpRight size={14} />
                        </Link>
                        {kost.ownerWhatsapp && (
                          <a
                            href={getKostWhatsappUrl(kost, contact.pesan)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-xs font-bold text-white hover:bg-[#15803D]"
                          >
                            <MessageCircle size={14} />
                            Chat Lagi
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl bg-[#F8FAFC] px-5 py-12 text-center">
                <Search size={28} className="mx-auto text-[#64748B]" />
                <p className="mt-3 font-heading font-bold text-[#0F172A]">
                  Belum ada riwayat pertanyaan
                </p>
                <p className="mt-1 text-sm text-[#64748B]">
                  Setiap tombol Chat WA yang kamu klik akan tercatat rapi di sini.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
