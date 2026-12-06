import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatOvers(legalBalls: number): string {
  const completedOvers = Math.floor(legalBalls / 6);
  const remainderBalls = legalBalls % 6;
  return `${completedOvers}.${remainderBalls}`;
}

export function formatRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return "0.00";
  return ((runs * 6) / legalBalls).toFixed(2);
}

export function formatStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return "0.0";
  return ((runs / balls) * 100).toFixed(1);
}

export function formatEconomy(runsConceded: number, legalBalls: number): string {
  if (legalBalls <= 0) return "0.00";
  return ((runsConceded * 6) / legalBalls).toFixed(2);
}

export function formatAverage(runs: number, dismissals: number): string {
  if (dismissals <= 0) return runs > 0 ? runs.toFixed(1) : "0.0";
  return (runs / dismissals).toFixed(1);
}

export function formatNRR(nrr: number): string {
  const sign = nrr > 0 ? "+" : "";
  return `${sign}${nrr.toFixed(3)}`;
}

export function formatLocalDateTime(iso: string | null | undefined): string {
  if (!iso) return "TBD — Friend-Agreed";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
