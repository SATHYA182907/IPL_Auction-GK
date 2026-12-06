import React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "blue"
  | "gold"
  | "success"
  | "danger"
  | "purple"
  | "live";

const styles: Record<BadgeVariant, string> = {
  default: "bg-[#162746] text-[#A9B8D0] border-[rgba(148,163,184,0.2)]",
  blue: "bg-[#2563EB]/20 text-[#93C5FD] border-[#3B82F6]/35",
  gold: "bg-[#F5C451]/15 text-[#F5C451] border-[#F5C451]/40",
  success: "bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/35",
  danger: "bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/35",
  purple: "bg-purple-500/20 text-purple-300 border-purple-400/35",
  live: "bg-[#EF4444]/20 text-[#FCA5A5] border-[#EF4444]/50",
};

export function Badge({
  variant = "default",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
        styles[variant],
        className
      )}
    >
      {variant === "live" && (
        <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] animate-pulse" />
      )}
      {children}
    </span>
  );
}
