import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "whatsapp" | "secondary" | "outline" | "ghost";
}

export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  const styles = {
    primary: "bg-[#047857] text-white hover:bg-[#065F46]",
    whatsapp: "bg-[#16A34A] text-white hover:bg-[#15803D]",
    secondary: "bg-[#ECFDF5] text-[#047857] border border-emerald-200 hover:bg-emerald-100",
    outline: "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50",
    ghost: "bg-transparent text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]",
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
