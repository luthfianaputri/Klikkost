import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ApprovalQueue } from "../AdminControls";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 10;

const PENDING_STATUS = "PENDING";

type PendingKostRecord = {
  id: string;
  name: string;
  ownerName: string;
  ownerWhatsapp: string;
  area: string;
  createdAt: Date;
};

export default async function AdminQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const requestedPage = Number(params.page);
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const total = await prisma.kost.count({
    where: { verificationStatus: PENDING_STATUS as never },
  });

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  const records: PendingKostRecord[] = await prisma.kost.findMany({
    where: { verificationStatus: PENDING_STATUS as never },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true,
      name: true,
      ownerName: true,
      ownerWhatsapp: true,
      area: true,
      createdAt: true,
    },
  });

  return (
    <div className="space-y-5">
      <p className="text-sm text-[#64748B]">
        {total.toLocaleString("id-ID")} pengajuan menunggu peninjauan
      </p>
      <ApprovalQueue
        kosts={records.map((kost) => ({
          ...kost,
          createdAt: kost.createdAt.toISOString(),
        }))}
      />
      {total > PAGE_SIZE && (
        <nav
          className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-4 py-3"
          aria-label="Paginasi antrean"
        >
          <Link
            aria-disabled={currentPage <= 1}
            href={`/admin/antrean?page=${Math.max(1, currentPage - 1)}`}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              currentPage <= 1
                ? "pointer-events-none text-slate-300"
                : "text-[#047857] hover:bg-emerald-50"
            }`}
          >
            Sebelumnya
          </Link>
          <span className="text-xs text-[#64748B]">
            Halaman {currentPage} dari {pageCount}
          </span>
          <Link
            aria-disabled={currentPage >= pageCount}
            href={`/admin/antrean?page=${Math.min(pageCount, currentPage + 1)}`}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              currentPage >= pageCount
                ? "pointer-events-none text-slate-300"
                : "text-[#047857] hover:bg-emerald-50"
            }`}
          >
            Berikutnya
          </Link>
        </nav>
      )}
    </div>
  );
}