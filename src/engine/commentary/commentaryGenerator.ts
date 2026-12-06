import type { ExtraType, Player, WicketType } from "@/types/cricket";
import type { SeededRng } from "@/engine/core/prng";

export function generateDeliveryCommentary(params: {
  overNumber: number;
  ballInOver: number;
  bowler: Player;
  striker: Player;
  fielder: Player | null;
  keeper: Player | null;
  runsBatter: number;
  runsExtras: number;
  extraType: ExtraType | null;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  isWicket: boolean;
  wicketType: WicketType | null;
  isFreeHit: boolean;
  rng: SeededRng;
}): string {
  const {
    overNumber,
    ballInOver,
    bowler,
    striker,
    fielder,
    keeper,
    runsBatter,
    runsExtras,
    extraType,
    isBoundaryFour,
    isBoundarySix,
    isWicket,
    wicketType,
    isFreeHit,
    rng,
  } = params;

  const ballTag = `${overNumber}.${ballInOver}`;

  if (isWicket && wicketType) {
    switch (wicketType) {
      case "BOWLED":
        return `${ballTag} WICKET! ${bowler.fullName} crashes through the gate! ${striker.fullName} is clean bowled.`;
      case "CAUGHT": {
        const catcher = fielder?.fullName ?? "the fielder";
        if (fielder && fielder.id === bowler.id) {
          return `${ballTag} WICKET! Sharp return catch by ${bowler.fullName}! ${striker.fullName} has to depart.`;
        }
        return `${ballTag} WICKET! Mistimed in the air and ${catcher} makes no mistake! ${striker.fullName} c ${catcher} b ${bowler.fullName}.`;
      }
      case "LBW":
        return `${ballTag} WICKET! Trapped plumb in front by ${bowler.fullName}! Up goes the finger — ${striker.fullName} lbw.`;
      case "STUMPED": {
        const wk = keeper?.fullName ?? "the keeper";
        return `${ballTag} WICKET! Lightning glovework from ${wk} off ${bowler.fullName}! ${striker.fullName} is stumped.`;
      }
      case "RUN_OUT": {
        const thrower = fielder?.fullName ?? "the fielder";
        return `${ballTag} WICKET! Direct hit panic — ${thrower} sends the stumps flying! ${striker.fullName} is run out.`;
      }
      default:
        return `${ballTag} WICKET! ${striker.fullName} is dismissed off ${bowler.fullName}.`;
    }
  }

  if (extraType === "WIDE") {
    return `${ballTag} Wide down the leg side from ${bowler.fullName}, ${runsExtras} extra run added.`;
  }

  if (extraType === "NO_BALL") {
    const batNote =
      runsBatter > 0
        ? ` and ${striker.fullName} hammers ${runsBatter} off it`
        : "";
    return `${ballTag} NO BALL! ${bowler.fullName} oversteps${batNote} — Free Hit coming up!`;
  }

  if (extraType === "BYE" || extraType === "LEG_BYE") {
    const label = extraType === "BYE" ? "byes" : "leg byes";
    return `${ballTag} Sneaky ${runsExtras} ${label} taken against ${bowler.fullName}.`;
  }

  if (isBoundarySix) {
    const phrases = [
      `SIX! ${striker.fullName} launches ${bowler.fullName} deep into the night sky!`,
      `MAXIMUM! Clean strike from ${striker.fullName} — sails clean over the ropes!`,
      `SIX! ${striker.fullName} picks the length early and dispatches ${bowler.fullName} into the stands!`,
    ];
    return `${ballTag} ${phrases[Math.floor(rng.next() * phrases.length)]}${isFreeHit ? " (Free Hit)" : ""}`;
  }

  if (isBoundaryFour) {
    const phrases = [
      `FOUR! Cracked through the covers by ${striker.fullName}!`,
      `FOUR! Precision timing from ${striker.fullName} off ${bowler.fullName}, races to the fence.`,
      `FOUR! Pierces the gap on the off side — effortless boundary for ${striker.fullName}.`,
    ];
    return `${ballTag} ${phrases[Math.floor(rng.next() * phrases.length)]}${isFreeHit ? " (Free Hit)" : ""}`;
  }

  if (runsBatter === 0) {
    const dots = [
      `Dot ball. Tight line from ${bowler.fullName}, ${striker.fullName} defends solidly.`,
      `No run. Good length delivery from ${bowler.fullName}, beaten on the outside edge.`,
      `Dot ball. ${striker.fullName} punches straight to cover, pressure building.`,
    ];
    return `${ballTag} ${dots[Math.floor(rng.next() * dots.length)]}`;
  }

  if (runsBatter === 1) {
    return `${ballTag} 1 run. ${striker.fullName} nudges ${bowler.fullName} into the gap and rotates strike.`;
  }

  if (runsBatter === 2) {
    return `${ballTag} 2 runs. Well placed by ${striker.fullName}, sharp running between the wickets.`;
  }

  return `${ballTag} 3 runs! Deep outfield chase keeps it inside the rope off ${bowler.fullName}.`;
}
