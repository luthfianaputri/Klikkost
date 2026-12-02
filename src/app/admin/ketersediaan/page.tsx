import { prisma } from "@/lib/prisma";
import { RoomAvailability } from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminAvailabilityPage() {
  const rooms = await prisma.roomType.findMany({
    orderBy: [{ kost: { name: "asc" } }, { priceMonthly: "asc" }],
    select: {
      id: true,
      name: true,
      availableRooms: true,
      totalRooms: true,
      kost: { select: { name: true, area: true } },
    },
  });
  return (
    <div className="space-y-5">
      <p className="text-sm text-[#64748B]">Perubahan akan memperbarui ringkasan ketersediaan dan harga kost.</p>
      <RoomAvailability rooms={rooms} />
    </div>
  );
}
