"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  mode: "login" | "register";
};

export default function AccountAuthForm({ mode }: Props) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isRegister ? { name, email, password } : { email, password }
          ),
        }
      );
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Permintaan tidak dapat diproses.";
        setError(message);
        return;
      }
      router.replace("/akun");
      router.refresh();
    } catch {
      setError("Terjadi gangguan jaringan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <Link
          href="/"
          className="text-sm font-semibold text-[#047857] hover:underline"
        >
          KlikKost
        </Link>
        <h1 className="mt-5 font-heading text-2xl font-extrabold text-[#0F172A]">
          {isRegister ? "Daftar Pemilik Kost" : "Masuk ke Akun"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#64748B]">
          {isRegister
            ? "Buat akun Pemilik Kost untuk mulai menggunakan layanan KlikKost."
            : "Masuk menggunakan email dan kata sandi akun Pemilik Kost."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}
          {isRegister && (
            <label className="block text-sm font-semibold text-[#0F172A]">
              Nama
              <input
                required
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-4 font-normal outline-none focus:border-[#047857]"
              />
            </label>
          )}
          <label className="block text-sm font-semibold text-[#0F172A]">
            Email
            <input
              required
              type="email"
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-4 font-normal outline-none focus:border-[#047857]"
            />
          </label>
          <label className="block text-sm font-semibold text-[#0F172A]">
            Kata sandi
            <input
              required
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-[#E2E8F0] px-4 font-normal outline-none focus:border-[#047857]"
            />
            {isRegister && (
              <span className="mt-1 block text-xs font-normal text-[#64748B]">
                Gunakan minimal 8 karakter.
              </span>
            )}
          </label>
          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Memproses..."
              : isRegister
                ? "Daftar sebagai Pemilik Kost"
                : "Masuk"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#64748B]">
          {isRegister ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
          <Link
            href={isRegister ? "/akun/masuk" : "/akun/daftar"}
            className="font-semibold text-[#047857] hover:underline"
          >
            {isRegister ? "Masuk" : "Daftar Pemilik Kost"}
          </Link>
        </p>
        <p className="mt-4 text-center text-xs text-[#64748B]">
          Admin masuk melalui halaman admin.
        </p>
      </section>
    </main>
  );
}
