import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const brl = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatFutereais(value: number) {
  return `F$ ${brl.format(value)}`;
}

export function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const TZ = "America/Sao_Paulo";
const weekdayFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  weekday: "short",
});
const dayMonthFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
});

export function formatKickoff(iso: string, long = false) {
  const date = new Date(iso);
  const weekday = weekdayFormat.format(date).replace(".", "");
  const time = timeFormat.format(date);

  if (!long) return `${weekday} ${time}`;
  return `${weekday}, ${dayMonthFormat.format(date)} · ${time}`;
}
