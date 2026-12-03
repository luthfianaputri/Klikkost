"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, MapPin } from "lucide-react";

export interface AccountAuthFormProps {
  mode?: "login" | "register";
}

function KlikKostLogoImage({
  className = "h-7 w-7",
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  return (
    <img
      src="/logoklikkost.jpeg"
      alt="Logo KlikKost"
      className={`${className} rounded-2xl object-cover ${
        animated ? "klikkost-logo-pulse" : ""
      }`}
    />
  );
}

export default function AccountAuthForm({
  mode = "login",
}: AccountAuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password.trim() || (isRegister && !name.trim())) {
      setErrorMessage("Lengkapi email dan kata sandi dulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorMessage(
          data?.message ||
            (isRegister
              ? "Pendaftaran gagal."
              : "Email atau kata sandi salah.")
        );
        return;
      }

      router.push("/akun");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi bermasalah. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[#ECFDF5] via-slate-100 to-[#D1FAE5]/80 px-3 py-8 sm:px-6 sm:py-12">
      <style jsx>{`
        @keyframes floatCard {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-9px);
          }
        }

        @keyframes driftOrb {
          0%,
          100% {
            transform: translate(0px, 0px) scale(1);
          }
          50% {
            transform: translate(14px, -12px) scale(1.06);
          }
        }

        @keyframes logoPulse {
          0%,
          100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-4px) scale(1.06);
          }
        }

        @keyframes logoHalo {
          0% {
            transform: scale(0.95);
            opacity: 0.65;
          }
          100% {
            transform: scale(1.32);
            opacity: 0;
          }
        }

        .klikkost-float-card {
          animation: floatCard 4.8s ease-in-out infinite;
        }

        .klikkost-orb-slow {
          animation: driftOrb 9s ease-in-out infinite;
        }

        .klikkost-orb-reverse {
          animation: driftOrb 11s ease-in-out infinite reverse;
        }

        .klikkost-logo-pulse {
          animation: logoPulse 2.8s ease-in-out infinite;
        }

        .klikkost-logo-halo {
          animation: logoHalo 2.8s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>

      <div className="my-auto grid w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/85 bg-white/80 shadow-xl ring-1 ring-inset ring-white/90 backdrop-blur-xl lg:grid-cols-12">
        {/* PANEL KIRI: POPUP LOGO BESAR BERANIMASI */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#6EE7B7] p-6 text-white sm:p-8 lg:col-span-5 lg:p-10">
          <div className="klikkost-orb-slow pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-emerald-200/30 blur-3xl" />
          <div className="klikkost-orb-reverse pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-[#022C22]/45 blur-3xl" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 backdrop-blur-md transition hover:bg-white/25"
            >
              <KlikKostLogoImage className="h-7 w-7 rounded-lg shadow-xs" />
              <span className="font-heading text-base font-bold tracking-tight text-white">
                KlikKost
              </span>
            </Link>

            <Link
              href="/peta"
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#022C22]/30 px-3 py-1.5 text-xs font-medium text-emerald-50 backdrop-blur-md transition hover:bg-[#022C22]/45"
            >
              <MapPin size={13} />
              <span>Peta UNNES</span>
            </Link>
          </div>

          {/* Popup logo besar beranimasi di tengah */}
          <div className="relative z-10 my-auto flex flex-1 items-center justify-center py-8">
            <div className="klikkost-float-card relative flex h-56 w-56 items-center justify-center rounded-[38px] border border-white/35 bg-[#022C22]/35 shadow-2xl backdrop-blur-md sm:h-64 sm:w-64">
              <span
                aria-hidden="true"
                className="klikkost-logo-halo absolute h-44 w-44 rounded-3xl border border-emerald-200/75 sm:h-52 sm:w-52"
              />
              <KlikKostLogoImage
                className="relative h-44 w-44 rounded-3xl border border-white/35 shadow-lg sm:h-52 sm:w-52"
                animated
              />
            </div>
          </div>
        </section>

        {/* PANEL KANAN: FORM AUTENTIKASI */}
        <section className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:col-span-7 lg:px-16 xl:px-20">
          <div className="mx-auto w-full max-w-md">
            <div>
              <p className="text-xs font-semibold text-[#047857]">KlikKost</p>
              <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                {isRegister ? "Daftar Pemilik Kost" : "Masuk ke Akun"}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                {isRegister
                  ? "Buat akun Pemilik Kost baru."
                  : "Masuk dengan akun Pemilik Kost."}
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Nama lengkap"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#94A3B8] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#94A3B8] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-semibold text-[#0F172A]"
                >
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Kata sandi"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-11 text-sm text-[#0F172A] shadow-2xs outline-none transition placeholder:text-[#94A3B8] focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[#64748B] transition hover:text-[#0F172A]"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#065F46] focus:outline-none focus:ring-2 focus:ring-[#047857]/30 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                <span>
                  {isSubmitting
                    ? isRegister
                      ? "Mendaftar..."
                      : "Masuk..."
                    : isRegister
                      ? "Daftar"
                      : "Masuk"}
                </span>
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-[#64748B]">
              {isRegister ? (
                <p>
                  Sudah punya akun?{" "}
                  <Link
                    href="/akun/masuk"
                    className="font-semibold text-[#0F172A] transition hover:text-[#047857] hover:underline"
                  >
                    Masuk
                  </Link>
                </p>
              ) : (
                <p>
                  Belum punya akun?{" "}
                  <Link
                    href="/akun/daftar"
                    className="font-semibold text-[#0F172A] transition hover:text-[#047857] hover:underline"
                  >
                    Daftar Pemilik Kost
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}