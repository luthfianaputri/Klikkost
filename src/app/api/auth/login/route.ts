import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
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
      { message: "Data masuk tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    new TextEncoder().encode(password).byteLength > 72
  ) {
    return NextResponse.json(
      { message: "Email atau kata sandi tidak valid." },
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

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, role: true, passwordHash: true },
  });
  if (
    !user ||
    user.role !== "OWNER" ||
    !user.passwordHash ||
    !(await compare(password, user.passwordHash))
  ) {
    return NextResponse.json(
      { message: "Email atau kata sandi salah." },
      { status: 401 }
    );
  }

  const token = await createSessionToken({
    userId: user.id,
    role: user.role,
  });
  const response = NextResponse.json({
    user: { name: user.name, role: user.role },
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  return response;
}
