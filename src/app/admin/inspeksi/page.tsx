import { VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EmptyMessage } from "../AdminControls";

export const dynamic = "force-dynamic";

const criterionLabels: Record<string, string> = {
  KEBERSIHAN_SANITASI: "Kebersihan & sanitasi",
  ALIRAN_AIR_KUALITAS: "Aliran air & kualitas",
  VENTILASI_KELEMBAPAN: "Ventilasi & kelembapan",
  KECEPATAN_WIFI: "Kecepatan WiFi",
  VALIDASI_PEMILIK: "Validasi pemilik",
};

export default async function AdminInspectionsPage() {
  const inspections = await prisma.inspection.findMany({
    orderBy: { inspectedAt: "desc" },
    include: {
      kost: { select: { name: true, area: true } },
      inspector: { select: { name: true } },
      items: { orderBy: { criterion: "asc" } },
    },
  });

  return (
    <div className="space-y-4">
      {inspections.length ? inspections.map((inspection) => (
        <article key={inspection.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#0F172A]">{inspection.kost.name}</h2>
              <p className="mt-1 text-sm text-[#64748B]">{inspection.kost.area} · Inspektor: {inspection.inspector.name}</p>
              <p className="mt-1 text-xs text-[#64748B]">
                {new Intl.DateTimeFormat("id-ID", {
                  dateStyle: "long",
                  timeStyle: "short",
                  timeZone: "Asia/Jakarta",
                }).format(inspection.inspectedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-emerald-50 px-3 py-2 font-heading text-lg font-extrabold tabular-nums text-[#047857]">
                {inspection.score} / 100
              </span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inspection.status === VerificationStatus.VERIFIED ? "bg-emerald-50 text-emerald-700" : inspection.status === VerificationStatus.PENDING ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                {inspection.status === VerificationStatus.VERIFIED ? "Terverifikasi" : inspection.status === VerificationStatus.PENDING ? "Menunggu" : inspection.status === VerificationStatus.REJECTED ? "Ditolak" : "Perlu revisi"}
              </span>
            </div>
          </div>
          {inspection.summaryNote && <p className="py-4 text-sm leading-6 text-[#475569]">{inspection.summaryNote}</p>}
          <div className="grid gap-3 pt-4 sm:grid-cols-2">
            {inspection.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">{criterionLabels[item.criterion] ?? item.criterion}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.isPassed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                    {item.isPassed ? "Lolos" : "Catatan"}
                  </span>
                </div>
                {item.detailValue && <p className="mt-2 text-sm text-[#475569]">{item.detailValue}</p>}
                {item.note && <p className="mt-1 text-xs leading-5 text-[#64748B]">{item.note}</p>}
              </div>
            ))}
            {!inspection.items.length && <EmptyMessage message="Checklist inspeksi belum tersedia." />}
          </div>
        </article>
      )) : <EmptyMessage message="Belum ada data inspeksi." />}
    </div>
  );
}
