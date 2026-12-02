import { getCurrentUser } from "@/lib/currentUser";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return <AdminShell adminName={user?.name ?? "Admin"}>{children}</AdminShell>;
}
