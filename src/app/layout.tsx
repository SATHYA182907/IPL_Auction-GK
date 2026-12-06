import type { Metadata } from "next";
import "./globals.css";
import { getSessionUser } from "@/lib/auth/session";
import { getStore } from "@/lib/database/localStore";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { LenisGsapProvider } from "@/components/animations/LenisGsapProvider";
import { CinematicIntro } from "@/components/animations/CinematicIntro";

export const metadata: Metadata = {
  title: "VIRTUAL IPL — Multiplayer Cricket Tournament & Franchise Arena",
  description:
    "Private multiplayer IPL franchise management and authoritative ball-by-ball cricket simulation platform.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const store = getStore();
  const fixtures = store.listFixtures();
  const activeOrNext =
    fixtures.find(
      (f) =>
        f.status === "LIVE" ||
        f.status === "INNINGS_BREAK" ||
        f.status === "PAUSED"
    ) ?? fixtures.find((f) => f.status === "SCHEDULED");
  const liveMatchId =
    activeOrNext?.matchId ??
    (activeOrNext ? `match-${activeOrNext.matchNumber}` : "match-1");

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050B19] text-[#F8FAFC] subtle-noise pb-16 md:pb-0">
        <Providers initialUser={user}>
          <LenisGsapProvider>
            <CinematicIntro />
            <Navbar liveMatchId={liveMatchId} />
            <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          </LenisGsapProvider>
        </Providers>
      </body>
    </html>
  );
}
