import PetaClient from "./PetaClient";
import { getCampusLandmarks, getKosts } from "@/lib/kostRepository";

export const dynamic = "force-dynamic";

export default async function PetaPage() {
  const [kostData, landmarks] = await Promise.all([
    getKosts(),
    getCampusLandmarks(),
  ]);

  return <PetaClient kostData={kostData} landmarks={landmarks} />;
}
