import type { ReactNode } from "react";

interface BadgeProps {
  children: ReactNode;
  variant?: "default" | "verified" | "regular" | "warning" | "gender" | "danger";
  className?: string;
}

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "border-slate-200 bg-slate-100 text-[#475569] hover:bg-slate-200",
  verified: "border-emerald-200 bg-[#ECFDF5] text-[#047857] hover:bg-emerald-100",
  regular: "border-slate-200 bg-white text-[#475569] hover:bg-slate-50",
  warning: "border-amber-200 bg-amber-50 text-[#D97706] hover:bg-amber-100",
  gender: "border-slate-200 bg-white/95 text-[#0F172A] hover:bg-white",
  danger: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
};

export default function Badge({
  children,
  variant = "default",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors duration-200 ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
