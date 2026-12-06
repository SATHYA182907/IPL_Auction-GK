"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CrestProps {
  code: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: number;
  className?: string;
}

const DEFAULT_COLORS: Record<string, { primary: string; secondary: string }> = {
  CSK: { primary: "#F9CD05", secondary: "#0081E9" },
  MI: { primary: "#004BA0", secondary: "#D1AB3E" },
  RCB: { primary: "#EC1C24", secondary: "#2B2A29" },
  KKR: { primary: "#3A225D", secondary: "#F5C451" },
  SRH: { primary: "#F26522", secondary: "#1A1A1A" },
  RR: { primary: "#EA1A85", secondary: "#254AA5" },
  DC: { primary: "#004C93", secondary: "#EF1B23" },
  PBKS: { primary: "#DD1F2D", secondary: "#D7D8DA" },
  GT: { primary: "#1B2133", secondary: "#B38E5D" },
  LSG: { primary: "#0057E2", secondary: "#F26522" },
};

function renderEmblemMotif(code: string, accent: string) {
  switch (code) {
    case "CSK":
      // Original geometric crown motif
      return (
        <path
          d="M16 25L18.5 16.5L24 21L29.5 16.5L32 25H16Z"
          fill={accent}
          fillOpacity={0.92}
        />
      );
    case "MI":
      // Original trident / wave crest
      return (
        <path
          d="M24 13V27M18 16V20C18 22.5 21 23.5 24 23.5C27 23.5 30 22.5 30 20V16"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      );
    case "RCB":
      // Original royal star & diamond
      return (
        <path
          d="M24 13L27.5 19.5L34 21L27.5 23L24 29L20.5 23L14 21L20.5 19.5L24 13Z"
          fill={accent}
          fillOpacity={0.9}
        />
      );
    case "KKR":
      // Original knight visor chevron
      return (
        <path
          d="M16 17L24 13L32 17V24L24 29L16 24V17Z"
          stroke={accent}
          strokeWidth="2.2"
          fill="none"
        />
      );
    case "SRH":
      // Original rising sun rays
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round">
          <circle cx="24" cy="22" r="4.2" fill={accent} />
          <path d="M24 13V15.5M17 16L19 18M31 16L29 18M15 22H17.5M30.5 22H33" />
        </g>
      );
    case "RR":
      // Original palace arch & crown jewel
      return (
        <path
          d="M17 26V19C17 15.5 20.5 14 24 13C27.5 14 31 15.5 31 19V26H17Z"
          stroke={accent}
          strokeWidth="2.2"
          fill="none"
        />
      );
    case "DC":
      // Original twin-pillar capital crest
      return (
        <path
          d="M17 15H31M19 15V26M24 15V27M29 15V26M16 27H32"
          stroke={accent}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      );
    case "PBKS":
      // Original double chevron spear
      return (
        <path
          d="M16 18L24 13L32 18M16 24L24 19L32 24"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "GT":
      // Original lightning bolt titan crest
      return (
        <path
          d="M26 12L18 22H24L22 30L30 20H24L26 12Z"
          fill={accent}
        />
      );
    default:
      // Original winged crest
      return (
        <path
          d="M13 18C17 18 20 20 24 23C28 20 31 18 35 18L31 25L24 28L17 25L13 18Z"
          fill={accent}
          fillOpacity={0.9}
        />
      );
  }
}

export function FranchiseCrest({
  code,
  primaryColor,
  secondaryColor,
  size = 44,
  className,
}: CrestProps) {
  const palette = DEFAULT_COLORS[code] ?? { primary: "#2563EB", secondary: "#F5C451" };
  const primary = primaryColor ?? palette.primary;
  const secondary = secondaryColor ?? palette.secondary;
  const accent = code === "CSK" || code === "PBKS" ? "#FFFFFF" : "#F5C451";
  const gradId = `crest-${code}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]", className)}
      aria-label={`${code} crest`}
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
      </defs>
      <path
        d="M24 3L41 9.5V22.5C41 33.4 33.7 41.4 24 45C14.3 41.4 7 33.4 7 22.5V9.5L24 3Z"
        fill={`url(#${gradId})`}
        stroke="#F8FAFC"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path
        d="M24 6.2L37.8 11.4V22.2C37.8 31.1 31.9 37.8 24 41C16.1 37.8 10.2 31.1 10.2 22.2V11.4L24 6.2Z"
        fill="#050B19"
        fillOpacity="0.46"
        stroke={accent}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {renderEmblemMotif(code, accent)}
      <text
        x="24"
        y="37.2"
        textAnchor="middle"
        fill="#F8FAFC"
        fontSize={code.length > 3 ? "7.2" : "8.6"}
        fontWeight="800"
        letterSpacing="0.06em"
        style={{ fontFamily: "var(--font-barlow-condensed), sans-serif" }}
      >
        {code}
      </text>
    </svg>
  );
}

export function VirtualIplLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vipl-shield" x1="4" y1="2" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#101E38" />
            <stop offset="100%" stopColor="#09152B" />
          </linearGradient>
          <linearGradient id="vipl-gold" x1="12" y1="8" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF2B2" />
            <stop offset="50%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#B8831A" />
          </linearGradient>
        </defs>
        <path
          d="M22 2L39 8.5V21C39 31.8 31.8 39.5 22 42.5C12.2 39.5 5 31.8 5 21V8.5L22 2Z"
          fill="url(#vipl-shield)"
          stroke="url(#vipl-gold)"
          strokeWidth="1.8"
        />
        {/* Stumps + Crown */}
        <path
          d="M16 14V29M22 12V29M28 14V29M14.5 14H29.5"
          stroke="url(#vipl-gold)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="22" cy="33.5" r="2.2" fill="#3B82F6" stroke="#F8FAFC" strokeWidth="0.9" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-display text-lg sm:text-xl font-extrabold tracking-wider text-slate-50">
          VIRTUAL <span className="gold-shimmer-text">IPL</span>
        </span>
        {!compact && (
          <span className="text-[9px] uppercase tracking-[0.26em] text-[#A9B8D0] font-semibold">
            Broadcast Arena
          </span>
        )}
      </div>
    </div>
  );
}
