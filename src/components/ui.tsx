import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-lime text-[#0A0F0C] hover:bg-[#c9ff6a] active:bg-[#a9e33f] shadow-[0_10px_30px_-14px_rgba(184,242,76,0.8)]",
  secondary:
    "border border-line-strong bg-white/[0.03] text-ink hover:border-lime/40 hover:bg-white/[0.06]",
  ghost: "text-muted hover:bg-white/[0.05] hover:text-ink",
  danger: "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs rounded-lg",
  md: "h-11 px-5 text-sm rounded-xl",
  lg: "h-12 px-6 text-sm rounded-xl",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: ReactNode;
  tone?: "default" | "lime" | "gold" | "danger";
  className?: string;
}) {
  const tones = {
    default: "border-line-strong bg-white/[0.03] text-ink-soft",
    lime: "border-lime/30 bg-lime/10 text-lime",
    gold: "border-gold/30 bg-gold/10 text-gold",
    danger: "border-danger/30 bg-danger/10 text-danger",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card-surface", className)} {...props} />;
}

export function Stat({
  label,
  value,
  hint,
  accent = false,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-white/[0.02] p-4",
        accent && "border-lime/25 bg-lime/[0.045]",
        className,
      )}
    >
      <p className="field-label">{label}</p>
      <p
        className={cn(
          "mt-2 font-display text-2xl font-extrabold tracking-tight",
          accent ? "text-lime" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-[11.5px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-lime">
      <span className="h-px w-6 bg-lime/70" />
      {children}
    </p>
  );
}
