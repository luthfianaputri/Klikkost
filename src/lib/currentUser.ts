import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  type AppRole,
  verifySessionToken,
} from "@/lib/authSession";

export type CurrentUser =
  | {
      id: string;
      name: string;
      email: string;
      role: AppRole;
    }
  | {
      name: "Admin";
      role: "ADMIN";
    };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const legacyAdminSession = cookieStore.get("klikkost_admin_session")?.value;

  if (
    process.env.ADMIN_SESSION_SECRET &&
    legacyAdminSession === process.env.ADMIN_SESSION_SECRET
  ) {
    return { name: "Admin", role: "ADMIN" };
  }

  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!user || user.role !== session.role) return null;
  return user;
}
