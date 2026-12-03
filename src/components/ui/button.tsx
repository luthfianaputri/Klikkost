import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "whatsapp" | "secondary" | "outline" | "ghost";
  loading?: boolean;
}

export default function Button({
  children,
  variant = "primary",
  className = "",
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const styles = {
    primary: "bg-[var(--primary)] !text-white hover:bg-[var(--primary-hover)]",
    whatsapp: "bg-[var(--wa)] !text-white hover:bg-[var(--wa-hover)]",
    secondary: "bg-[var(--secondary)] text-[var(--primary)] border border-emerald-200 hover:bg-emerald-100",
    outline: "border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-slate-50",
    ghost: "bg-transparent text-[var(--body)] hover:bg-slate-100 hover:text-[var(--foreground)]",
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || props["aria-busy"]}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-700/20 disabled:transform-none disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${styles[variant]} ${className}`}
    >
      {loading && <span aria-hidden="true" className="kk-button-spinner" />}
      {children}
    </button>
  );
}
