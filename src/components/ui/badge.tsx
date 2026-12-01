import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "verified" | "regular" | "warning" | "gender" | "danger";
  className?: string;
}

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "border-slate-200 bg-slate-100 text-[#475569]",
  verified: "border-emerald-200 bg-[#ECFDF5] text-[#047857]",
  regular: "border-slate-200 bg-white text-[#475569]",
  warning: "border-amber-200 bg-amber-50 text-[#D97706]",
  gender: "border-slate-200 bg-white/95 text-[#0F172A]",
  danger: "border-rose-200 bg-rose-50 text-rose-700",
};

export default function Badge({
  children,
  variant = "default",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
