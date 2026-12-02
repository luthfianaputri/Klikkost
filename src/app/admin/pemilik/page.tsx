import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EmptyMessage, OwnerKostAssignments } from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminOwnersPage() {
  const [owners, kosts] = await Promise.all([
    prisma.user.findMany({
      where: { role: Role.OWNER },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        ownedKosts: { select: { id: true, name: true, area: true } },
      },
    }),
    prisma.kost.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        ownerName: true,
        area: true,
        verificationStatus: true,
        isActive: true,
        ownerId: true,
      },
    }),
  ]);

  return (
    <div className="space-y-7">
      <section>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">Akun pemilik</h2>
          <p className="mt-1 text-sm text-[#64748B]">{owners.length.toLocaleString("id-ID")} akun role Owner</p>
        </div>
        {owners.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {owners.map((owner) => (
              <article key={owner.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <p className="font-semibold text-[#0F172A]">{owner.name}</p>
                <p className="mt-1 text-sm text-[#64748B]">{owner.email}</p>
                <p className="mt-3 text-xs font-semibold text-[#475569]">
                  {owner.ownedKosts.length.toLocaleString("id-ID")} kost terhubung
                </p>
                {owner.ownedKosts.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-[#64748B]">
                    {owner.ownedKosts.map((kost) => <li key={kost.id}>{kost.name} · {kost.area}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </div>
        ) : <EmptyMessage message="Belum ada akun dengan role pemilik." />}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">Hubungkan akun ke kost</h2>
          <p className="mt-1 text-sm text-[#64748B]">Pilih akun pemilik untuk setiap kost. Pilih “Belum terhubung” untuk melepas hubungan.</p>
        </div>
        <OwnerKostAssignments kosts={kosts} owners={owners.map(({ id, name, email }) => ({ id, name, email }))} />
      </section>
    </div>
  );
}
