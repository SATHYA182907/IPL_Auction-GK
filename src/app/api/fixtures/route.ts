import { NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";

export async function GET() {
  const store = getStore();
  const fixtures = store.listFixtures();
  const franchises = store.listFranchises();
  const venues = store.listVenues();
  const hosts = store
    .listUsers()
    .filter((u) => u.role === "MATCH_HOST" || u.role === "ADMIN");

  return NextResponse.json({
    fixtures,
    franchises,
    venues,
    hosts,
  });
}
