import RuteClient from "./RuteClient";
import { getCampusLandmarks, getKostById } from "@/lib/kostRepository";

export const dynamic = "force-dynamic";

export default async function RutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [kost, landmarks] = await Promise.all([
    getKostById(id),
    getCampusLandmarks(),
  ]);

  return <RuteClient kost={kost} landmarks={landmarks} />;
}
