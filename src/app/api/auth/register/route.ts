import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  assertAuthConfigured,
  createSessionToken,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/authSession";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { message: "Data pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!name || name.length > 100) {
    return NextResponse.json(
      { message: "Nama wajib diisi dan maksimal 100 karakter." },
      { status: 400 }
    );
  }
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return NextResponse.json(
      { message: "Alamat email tidak valid." },
      { status: 400 }
    );
  }
  if (password.length < 8 || new TextEncoder().encode(password).byteLength > 72) {
    return NextResponse.json(
      { message: "Kata sandi harus 8-72 byte." },
      { status: 400 }
    );
  }

  try {
    assertAuthConfigured();
  } catch {
    return NextResponse.json(
      { message: "Konfigurasi autentikasi belum lengkap." },
      { status: 500 }
    );
  }

  const passwordHash = await hash(password, 12);
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: Role.OWNER },
      select: { id: true, role: true },
    });
    const token = await createSessionToken({
      userId: user.id,
      role: user.role,
    });
    const response = NextResponse.json(
      { user: { name, role: "OWNER" } },
      { status: 201 }
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      sessionCookieOptions()
    );
    return response;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Email tersebut sudah terdaftar." },
        { status: 409 }
      );
    }
    throw error;
  }
}
