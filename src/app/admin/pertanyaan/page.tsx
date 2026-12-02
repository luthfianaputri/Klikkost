import { getKosts } from "@/lib/kostRepository";
import AdminClient from "../AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const kostData = await getKosts();
  return <AdminClient kostData={kostData} />;
}
