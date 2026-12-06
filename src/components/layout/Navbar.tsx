"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  BarChart3,
  CalendarDays,
  Home,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { VirtualIplLogo } from "@/components/franchise/FranchiseCrest";
import { useAuth } from "@/components/layout/Providers";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/fixtures", label: "Fixtures", icon: CalendarDays },
  { href: "/standings", label: "Standings", icon: Trophy },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/awards", label: "Awards", icon: Award },
  { href: "/team", label: "Franchise", icon: Users },
];

export function Navbar({ liveMatchId }: { liveMatchId?: string | null }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const items =
    user?.role === "ADMIN"
      ? [...NAV_ITEMS, { href: "/admin", label: "Admin", icon: Shield }]
      : NAV_ITEMS;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[rgba(148,163,184,0.16)] bg-[#050B19]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0 focus:outline-none">
            <VirtualIplLogo />
          </Link>

          {/* Desktop Horizontal Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {items.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-[#F8FAFC]"
                      : "text-[#A9B8D0] hover:text-[#F8FAFC] hover:bg-[#101E38]/60"
                  )}
                >
                  <Icon className="h-4 w-4 opacity-80" />
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-x-2 -bottom-[13px] h-[2px] rounded-full bg-gradient-to-r from-[#3B82F6] via-[#F5C451] to-[#3B82F6]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {liveMatchId && (
              <Link
                href={`/match/${liveMatchId}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/25 transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-pulse" />
                Live Center
              </Link>
            )}

            {user ? (
              <div className="hidden md:flex items-center gap-2.5">
                <Link
                  href={user.franchiseId ? `/team` : `/fixtures`}
                  className="flex items-center gap-2 rounded-full border border-[rgba(148,163,184,0.2)] bg-[#101E38] px-3 py-1.5 text-xs hover:border-[#3B82F6]/50 transition-colors"
                >
                  <span className="font-semibold text-[#F8FAFC] max-w-[130px] truncate">
                    {user.displayName}
                  </span>
                  <Badge
                    variant={
                      user.role === "ADMIN"
                        ? "gold"
                        : user.role === "MATCH_HOST"
                        ? "live"
                        : user.role === "FRANCHISE_OWNER"
                        ? "blue"
                        : "default"
                    }
                  >
                    {user.role.replace("_", " ")}
                  </Badge>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg border border-[rgba(148,163,184,0.18)] bg-[#101E38] p-2 text-[#A9B8D0] hover:text-white hover:border-[#EF4444]/40 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#101E38] p-2 text-[#F8FAFC]"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed inset-x-0 top-16 z-40 border-b border-[rgba(148,163,184,0.2)] bg-[#09152B]/98 p-4 backdrop-blur-xl lg:hidden shadow-2xl"
          >
            <div className="flex flex-col gap-1.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      active
                        ? "bg-[#2563EB]/20 text-white border border-[#3B82F6]/30"
                        : "text-[#A9B8D0] hover:bg-[#101E38]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {liveMatchId && (
                <Link
                  href={`/match/${liveMatchId}`}
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 px-3.5 py-2.5 text-sm font-semibold text-[#FCA5A5]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#EF4444] animate-pulse" />
                  Open Match Center
                </Link>
              )}
              {user && (
                <div className="mt-2 flex items-center justify-between border-t border-[rgba(148,163,184,0.16)] pt-3">
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-[#A9B8D0]">{user.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      logout();
                    }}
                    className="rounded-lg bg-[#162746] px-3 py-1.5 text-xs font-medium text-[#FCA5A5]"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Quick Bottom Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[rgba(148,163,184,0.16)] bg-[#050B19]/95 py-2 backdrop-blur-lg md:hidden"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 text-[10px] font-medium px-2 py-0.5",
                active ? "text-[#F5C451]" : "text-[#A9B8D0]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
