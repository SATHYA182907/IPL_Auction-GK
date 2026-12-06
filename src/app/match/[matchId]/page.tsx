import React from "react";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { LiveMatchClient } from "@/components/match/LiveMatchClient";

export const dynamic = "force-dynamic";

export default async function LiveMatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const user = await getSessionUser();
  const store = getStore();

  let snapshot;
  try {
    snapshot = store.getMatchSnapshot(matchId);
  } catch {
    notFound();
  }
  return <LiveMatchClient initialSnapshot={snapshot} user={user} />;
}
