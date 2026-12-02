import {
  Role,
  VerificationStatus,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

type ManageAction =
  | { action: "verification"; kostId: string; status: "VERIFIED" | "NEEDS_REVISION" | "REJECTED" }
  | { action: "active"; kostId: string; isActive: boolean }
  | { action: "availability"; roomTypeId: string; availableRooms: number }
  | { action: "owner"; kostId: string; ownerId: string | null }
  | { action: "deleteReview"; reviewId: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateAction(body: unknown): ManageAction | null {
  if (!isRecord(body) || typeof body.action !== "string") return null;

  switch (body.action) {
    case "verification":
      if (
        isNonEmptyString(body.kostId) &&
        (body.status === "VERIFIED" ||
          body.status === "NEEDS_REVISION" ||
          body.status === "REJECTED")
      ) {
        return { action: body.action, kostId: body.kostId, status: body.status };
      }
      return null;
    case "active":
      if (isNonEmptyString(body.kostId) && typeof body.isActive === "boolean") {
        return { action: body.action, kostId: body.kostId, isActive: body.isActive };
      }
      return null;
    case "availability":
      if (
        isNonEmptyString(body.roomTypeId) &&
        Number.isSafeInteger(body.availableRooms) &&
        (body.availableRooms as number) >= 0
      ) {
        return {
          action: body.action,
          roomTypeId: body.roomTypeId,
          availableRooms: body.availableRooms as number,
        };
      }
      return null;
    case "owner":
      if (
        isNonEmptyString(body.kostId) &&
        (body.ownerId === null || isNonEmptyString(body.ownerId))
      ) {
        return {
          action: body.action,
          kostId: body.kostId,
          ownerId: body.ownerId as string | null,
        };
      }
      return null;
    case "deleteReview":
      return isNonEmptyString(body.reviewId)
        ? { action: body.action, reviewId: body.reviewId }
        : null;
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== Role.ADMIN) {
    return NextResponse.json({ message: "Akses admin diperlukan." }, { status: 403 });
  }

  let action: ManageAction | null;
  try {
    action = validateAction(await request.json());
  } catch {
    return NextResponse.json({ message: "Format permintaan tidak valid." }, { status: 400 });
  }
  if (!action) {
    return NextResponse.json({ message: "Data permintaan tidak valid." }, { status: 400 });
  }

  try {
    switch (action.action) {
      case "verification": {
        const kost = await prisma.kost.findUnique({
          where: { id: action.kostId },
          select: { id: true },
        });
        if (!kost) {
          return NextResponse.json({ message: "Kost tidak ditemukan." }, { status: 404 });
        }
        await prisma.kost.update({
          where: { id: kost.id },
          data: {
            verificationStatus: action.status as VerificationStatus,
            ...(action.status === "VERIFIED"
              ? { isActive: true, lastVerifiedAt: new Date() }
              : {}),
          },
        });
        break;
      }
      case "active": {
        const result = await prisma.kost.updateMany({
          where: { id: action.kostId },
          data: { isActive: action.isActive },
        });
        if (result.count === 0) {
          return NextResponse.json({ message: "Kost tidak ditemukan." }, { status: 404 });
        }
        break;
      }
      case "availability": {
        const roomType = await prisma.roomType.findUnique({
          where: { id: action.roomTypeId },
          select: { id: true, kostId: true, totalRooms: true },
        });
        if (!roomType) {
          return NextResponse.json({ message: "Tipe kamar tidak ditemukan." }, { status: 404 });
        }
        if (action.availableRooms > roomType.totalRooms) {
          return NextResponse.json(
            { message: "Jumlah kamar tersedia tidak boleh melebihi total kamar." },
            { status: 400 }
          );
        }
        await prisma.$transaction(async (transaction) => {
          await transaction.roomType.update({
            where: { id: roomType.id },
            data: { availableRooms: action.availableRooms },
          });
          const roomTypes = await transaction.roomType.findMany({
            where: { kostId: roomType.kostId },
            select: { availableRooms: true, priceMonthly: true },
          });
          await transaction.kost.update({
            where: { id: roomType.kostId },
            data: {
              totalAvailableRoom: roomTypes.reduce((total, room) => total + room.availableRooms, 0),
              minPrice: roomTypes.length
                ? Math.min(...roomTypes.map((room) => room.priceMonthly))
                : 0,
            },
          });
        });
        break;
      }
      case "owner": {
        if (action.ownerId) {
          const owner = await prisma.user.findFirst({
            where: { id: action.ownerId, role: Role.OWNER },
            select: { id: true },
          });
          if (!owner) {
            return NextResponse.json({ message: "Akun pemilik tidak ditemukan." }, { status: 404 });
          }
        }
        const result = await prisma.kost.updateMany({
          where: { id: action.kostId },
          data: { ownerId: action.ownerId },
        });
        if (result.count === 0) {
          return NextResponse.json({ message: "Kost tidak ditemukan." }, { status: 404 });
        }
        break;
      }
      case "deleteReview": {
        const review = await prisma.review.findUnique({
          where: { id: action.reviewId },
          select: { id: true, kostId: true },
        });
        if (!review) {
          return NextResponse.json({ message: "Ulasan tidak ditemukan." }, { status: 404 });
        }
        await prisma.$transaction(async (transaction) => {
          await transaction.review.delete({ where: { id: review.id } });
          const aggregate = await transaction.review.aggregate({
            where: { kostId: review.kostId },
            _avg: { rating: true },
            _count: { _all: true },
          });
          await transaction.kost.update({
            where: { id: review.kostId },
            data: {
              ratingAvg: aggregate._avg.rating ?? 0,
              reviewCount: aggregate._count._all,
            },
          });
        });
        break;
      }
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal memperbarui data admin:", error);
    return NextResponse.json(
      { message: "Perubahan gagal disimpan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
