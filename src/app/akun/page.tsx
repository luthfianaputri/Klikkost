import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/layout/header";
import AccountLogoutButton from "@/components/account/AccountLogoutButton";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const roleLabel = {
  ADMIN: "Admin",
  OWNER: "Pemilik Kost",
  STUDENT: "Mahasiswa",
} as const;

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/akun/masuk");

  const kosts =
    "id" in user && user.role === "OWNER"
      ? await prisma.kost.findMany({
          where: { ownerId: user.id },
          select: {
            id: true,
            slug: true,
            name: true,
            area: true,
            verificationStatus: true,
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  return (
    <main className="min-h-[100dvh] bg-[#F8FAFC]">
      <Header />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="font-heading text-3xl font-extrabold text-[#0F172A]">
          Akun Saya
        </h1>

        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Profil
          </h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#64748B]">Nama</dt>
              <dd className="mt-1 font-semibold text-[#0F172A]">{user.name}</dd>
            </div>
            {"email" in user && (
              <div>
                <dt className="text-[#64748B]">Email</dt>
                <dd className="mt-1 font-semibold text-[#0F172A]">
                  {user.email}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-[#64748B]">Peran</dt>
              <dd className="mt-1 font-semibold text-[#0F172A]">
                {roleLabel[user.role]}
              </dd>
            </div>
          </dl>
        </section>

        <section className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            Kost Milik Saya
          </h2>
          {kosts.length ? (
            <ul className="mt-4 divide-y divide-[#E2E8F0]">
              {kosts.map((kost) => (
                <li
                  key={kost.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-4 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="font-semibold text-[#0F172A]">{kost.name}</p>
                    <p className="mt-1 text-sm text-[#64748B]">
                      {kost.area} · {kost.verificationStatus}
                    </p>
                  </div>
                  <Link
                    href={`/kost/${kost.slug}`}
                    className="text-sm font-semibold text-[#047857] hover:underline"
                  >
                    Lihat kost
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[#64748B]">
              Belum ada kost yang terhubung dengan akun ini.
            </p>
          )}
        </section>

        <AccountLogoutButton />
      </div>
    </main>
  );
}
