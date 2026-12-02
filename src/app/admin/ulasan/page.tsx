import { prisma } from "@/lib/prisma";
import { ReviewManagement } from "../AdminControls";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true } },
      kost: { select: { name: true } },
    },
  });
  return (
    <div className="space-y-5">
      <p className="text-sm text-[#64748B]">{reviews.length.toLocaleString("id-ID")} ulasan</p>
      <ReviewManagement reviews={reviews.map((review) => ({ ...review, createdAt: review.createdAt.toISOString() }))} />
    </div>
  );
}
