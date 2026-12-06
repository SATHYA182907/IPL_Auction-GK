import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/database/localStore";
import { requireApiUser } from "@/lib/auth/session";
import type { PlayerRole } from "@/types/cricket";

/**
 * CSV format: fullName,country,franchiseCode,role,battingStyle,bowlingStyle,battingRating,bowlingRating,fieldingRating,jerseyNumber
 */
export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { csvText } = (await req.json()) as { csvText?: string };
    if (!csvText || !csvText.trim()) {
      return NextResponse.json(
        { error: "CSV text cannot be empty." },
        { status: 400 }
      );
    }

    const store = getStore();
    const franchises = store.listFranchises();
    const codeMap = new Map(franchises.map((f) => [f.code.toUpperCase(), f.id]));

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const imported = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (i === 0 && cols[0].toLowerCase().includes("name")) continue;
      if (cols.length < 9) {
        return NextResponse.json(
          { error: `Line ${i + 1}: expected at least 9 comma-separated columns.` },
          { status: 400 }
        );
      }

      const [
        fullName,
        country,
        franchiseCode,
        rawRole,
        rawBatStyle,
        bowlingStyle,
        batStr,
        bowlStr,
        fieldStr,
        jerseyStr,
      ] = cols;

      const franchiseId = codeMap.get(franchiseCode.toUpperCase());
      if (!franchiseId) {
        return NextResponse.json(
          { error: `Line ${i + 1}: unknown franchise code '${franchiseCode}'.` },
          { status: 400 }
        );
      }

      const role = (["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"].includes(
        rawRole.toUpperCase()
      )
        ? rawRole.toUpperCase()
        : "BATTER") as PlayerRole;

      const battingStyle =
        rawBatStyle.toUpperCase() === "LEFT_HAND" ? "LEFT_HAND" : "RIGHT_HAND";

      const player = store.addPlayerToFranchise({
        franchiseId,
        fullName,
        country,
        role,
        battingStyle,
        bowlingStyle: bowlingStyle || "None",
        battingRating: Math.min(99, Math.max(10, Number(batStr) || 70)),
        bowlingRating: Math.min(99, Math.max(10, Number(bowlStr) || 50)),
        fieldingRating: Math.min(99, Math.max(10, Number(fieldStr) || 75)),
        jerseyNumber: jerseyStr ? Number(jerseyStr) || 99 : 99,
        actorUserId: user.id,
      });
      imported.push(player);
    }

    return NextResponse.json({ count: imported.length, players: imported }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "CSV import failed." },
      { status: 400 }
    );
  }
}
