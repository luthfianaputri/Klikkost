"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, ShieldCheck, Store } from "lucide-react";
import type { KostListing } from "@/types";
import { formatRupiah } from "@/utils/formatRupiah";

export default function HeroCarousel({ slides }: { slides: KostListing[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const activeSlide = slides[activeIndex] ?? slides[0];

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (
      slides.length < 2 ||
      reducedMotion ||
      isPaused ||
      isHovered ||
      hasFocus
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6_000);
    return () => window.clearInterval(intervalId);
  }, [hasFocus, isHovered, isPaused, reducedMotion, slides.length]);

  if (!activeSlide) {
    return (
      <div className="relative flex h-[clamp(14rem,26vw,20rem)] items-end overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-800 via-[#047857] to-teal-500 p-6 text-white shadow-xl shadow-emerald-950/15 lg:ml-auto lg:w-full lg:max-w-[30rem]">
        <div className="absolute -right-10 -top-12 size-52 rounded-full border border-white/15" />
        <div className="absolute -right-2 -top-4 size-36 rounded-full border border-white/20" />
        <div className="relative max-w-sm">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            <ShieldCheck size={14} />
            Direktori kost sekitar UNNES
          </span>
          <p className="mt-4 font-heading text-2xl font-bold leading-tight sm:text-3xl">
            Temukan tempat tinggal yang cocok untukmu.
          </p>
        </div>
      </div>
    );
  }

  const tierLabel =
    activeSlide.verificationTier === "VERIFIED"
      ? "KlikKost Verified"
      : "Listing Reguler";
  const TierIcon =
    activeSlide.verificationTier === "VERIFIED" ? ShieldCheck : Store;

  return (
    <div
      role="region"
      aria-label="Kost pilihan di sekitar UNNES"
      aria-roledescription="carousel"
      className="group relative isolate h-[clamp(14rem,26vw,20rem)] overflow-hidden rounded-[2rem] bg-slate-200 shadow-xl shadow-slate-900/15 lg:ml-auto lg:w-full lg:max-w-[30rem]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setHasFocus(false);
        }
      }}
    >
      <Image
        key={activeSlide.id}
        src={activeSlide.photos[0].url}
        alt={activeSlide.photos[0].caption || activeSlide.name}
        fill
        priority={activeIndex === 0}
        unoptimized
        sizes="(max-width: 1023px) 100vw, 50vw"
        className="kk-animate-fade-in object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/15 to-slate-950/10" />

      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2 sm:inset-x-5 sm:top-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-slate-950/35 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
          <TierIcon size={14} />
          {tierLabel}
        </span>
        {activeSlide.rating !== undefined && (
          <span className="rounded-full border border-white/35 bg-slate-950/35 px-3 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-md">
            ★ {activeSlide.rating.toFixed(1)}
          </span>
        )}
      </div>

      <div
        key={`${activeSlide.id}-caption`}
        className="kk-animate-slide-up absolute inset-x-4 bottom-4 text-white sm:inset-x-5 sm:bottom-5"
        aria-live="off"
        aria-label={`Slide ${activeIndex + 1} dari ${slides.length}`}
      >
        <p className="text-xs font-semibold text-emerald-200">
          {activeSlide.area}
        </p>
        <h2 className="mt-1 line-clamp-2 font-heading text-xl font-extrabold leading-tight sm:text-2xl">
          {activeSlide.name}
        </h2>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-sm font-bold tabular-nums sm:text-base">
            {formatRupiah(activeSlide.pricing.monthlyRent)}
            <span className="ml-1 text-xs font-medium text-white/75">/ bulan</span>
          </p>

          {slides.length > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((index) => (index - 1 + slides.length) % slides.length)
                }
                aria-label="Kost sebelumnya"
                className="inline-flex size-9 items-center justify-center rounded-full border border-white/40 bg-slate-950/30 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-white"
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((index) => (index + 1) % slides.length)
                }
                aria-label="Kost berikutnya"
                className="inline-flex size-9 items-center justify-center rounded-full border border-white/40 bg-slate-950/30 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-white"
              >
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setHasFocus(false);
                  setIsPaused((paused) => !paused);
                }}
                aria-label={isPaused ? "Putar carousel" : "Jeda carousel"}
                className="inline-flex size-9 items-center justify-center rounded-full border border-white/40 bg-slate-950/30 text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-white"
              >
                {isPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </div>
          )}
        </div>

        {slides.length > 1 && (
          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            {slides.map((slide, index) => (
              <span
                key={slide.id}
                className={`h-1 rounded-full transition-all ${
                  index === activeIndex ? "w-7 bg-white" : "w-2 bg-white/55"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
