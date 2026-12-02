import { prisma } from "@/lib/prisma";
import { KostManagement } from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminKostPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const kosts = await prisma.kost.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: { id: true, name: true, ownerName: true, area: true, verificationStatus: true, isActive: true },
  });
  return (
    <div className="space-y-5">
      <p className="text-sm text-[#64748B]">{kosts.length.toLocaleString("id-ID")} kost terdaftar</p>
      <KostManagement kosts={kosts} initialQuery={q} />
    </div>
  );
}
