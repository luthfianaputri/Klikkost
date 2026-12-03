"use client";

interface ChipProps {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export default function Chip({
  children,
  selected = false,
  onClick,
  className = "",
}: ChipProps) {
  const classes = `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-px active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-700/20 ${
    selected
      ? "border-[#047857] bg-[#ECFDF5] text-[#047857] font-semibold"
      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]"
  } ${className}`;

  if (!onClick) {
    return <span className={classes}>{children}</span>;
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={classes}
    >
      {children}
    </button>
  );
}
