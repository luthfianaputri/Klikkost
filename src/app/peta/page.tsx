import PetaClient from "./PetaClient";
import { getCampusLandmarks, getKosts } from "@/lib/kostRepository";

export const dynamic = "force-dynamic";

export default async function PetaPage({
  searchParams,
}: {
  searchParams: Promise<{ kost?: string }>;
}) {
  const [{ kost: kostParam }, kostData, landmarks] = await Promise.all([
    searchParams,
    getKosts(),
    getCampusLandmarks(),
  ]);

  const initialSelectedId = kostParam
    ? kostData.find((item) => item.id === kostParam || item.slug === kostParam)
        ?.id
    : undefined;

  return (
    <PetaClient
      kostData={kostData}
      landmarks={landmarks}
      initialSelectedId={initialSelectedId}
    />
  );
}
