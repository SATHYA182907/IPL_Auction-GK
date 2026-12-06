"use client";

import React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B19] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#2563EB] text-white hover:bg-[#3B82F6] shadow-[0_6px_20px_-6px_rgba(37,99,235,0.65)] border border-blue-400/20",
        gold:
          "bg-gradient-to-r from-[#F5C451] to-[#D99B26] text-[#050B19] font-semibold hover:brightness-105 shadow-[0_6px_24px_-6px_rgba(245,196,81,0.5)] border border-amber-200/40",
        secondary:
          "bg-[#162746] text-[#F8FAFC] hover:bg-[#1E335C] border border-[rgba(148,163,184,0.22)]",
        ghost:
          "bg-transparent text-[#A9B8D0] hover:text-[#F8FAFC] hover:bg-[#101E38]/80",
        danger:
          "bg-[#EF4444]/15 text-[#FCA5A5] hover:bg-[#EF4444]/25 border border-[#EF4444]/40",
        success:
          "bg-[#22C55E]/15 text-[#86EFAC] hover:bg-[#22C55E]/25 border border-[#22C55E]/40",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
