"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FranchiseCrest } from "@/components/franchise/FranchiseCrest";
import { Badge } from "@/components/ui/Badge";
import type { Franchise } from "@/types/cricket";
import { cn } from "@/lib/utils";

export function TeamSubnav({
  franchise,
  allFranchises,
  canEdit,
  activeTab,
}: {
  franchise: Franchise;
  allFranchises: Franchise[];
  canEdit: boolean;
  activeTab?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = `?franchise=${franchise.code}`;
  const currentTab = searchParams.get("tab") || activeTab || "overview";

  const links = [
    {
      label: "Overview",
      href: `/team${q}`,
      active: pathname === "/team" && currentTab === "overview",
    },
    {
      label: "Squad",
      href: `/team${q}&tab=squad`,
      active: pathname === "/team" && currentTab === "squad",
    },
    {
      label: "Playing XI",
      href: `/team/playing-xi${q}`,
      active: pathname === "/team/playing-xi",
    },
    {
      label: "Tactics",
      href: `/team/tactics${q}`,
      active: pathname === "/team/tactics",
    },
    {
      label: "Performance",
      href: `/team${q}&tab=performance`,
      active: pathname === "/team" && currentTab === "performance",
    },
  ];

  return (
    <div className="border-b border-[rgba(148,163,184,0.16)] bg-[#09152B]/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <FranchiseCrest
              code={franchise.code}
              primaryColor={franchise.primaryColor}
              secondaryColor={franchise.secondaryColor}
              size={52}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase">
                  {franchise.name}
                </h1>
                <Badge variant={canEdit ? "gold" : "default"}>
                  {canEdit ? "Owner Control" : "Read-Only View"}
                </Badge>
              </div>
              <p className="text-xs text-[#A9B8D0] mt-0.5">
                Owner: <span className="text-white font-medium">{franchise.ownerName}</span> •{" "}
                {franchise.homeVenueName} ({franchise.homeCity})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="franchise-switcher"
              className="text-xs text-[#A9B8D0]"
            >
              Franchise:
            </label>
            <select
              id="franchise-switcher"
              value={franchise.code}
              onChange={(e) => router.push(`${pathname}?franchise=${e.target.value}`)}
              className="rounded-lg border border-[rgba(148,163,184,0.25)] bg-[#101E38] px-3 py-1.5 text-xs font-semibold text-white focus:border-[#3B82F6] focus:outline-none"
            >
              {allFranchises.map((f) => (
                <option key={f.id} value={f.code}>
                  {f.code} — {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className={cn(
                "shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition-colors",
                l.active
                  ? "bg-[#2563EB] text-white"
                  : "text-[#A9B8D0] hover:bg-[#162746] hover:text-white"
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
