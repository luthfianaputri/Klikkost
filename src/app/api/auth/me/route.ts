import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const user = await getCurrentUser();
    return NextResponse.json(
      {
        user: user
          ? { name: user.name, role: user.role }
          : null,
      },
      { headers }
    );
  } catch {
    return NextResponse.json(
      {
        user: null,
        message: "Sesi tidak dapat diperiksa saat ini.",
      },
      { status: 500, headers }
    );
  }
}
