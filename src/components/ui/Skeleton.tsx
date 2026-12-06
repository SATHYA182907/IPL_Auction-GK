import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-[#162746]/80 border border-[rgba(148,163,184,0.08)]",
        className
      )}
    />
  );
}
