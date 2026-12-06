import type { BattingStyle, PlayerRole, VerifiedCareerStats } from "@/types/cricket";

export interface SeedPlayerTemplate {
  franchiseCode: string;
  fullName: string;
  country: string;
  nationality: string;
  battingStyle: BattingStyle;
  bowlingStyle: string;
  role: PlayerRole;
  isOverseas: boolean;
  wicketkeepingAbility: number;
  battingRating: number;
  bowlingRating: number;
  fieldingRating: number;
  powerplaySkill: number;
  deathSkill: number;
  spinSkill: number;
  paceSkill: number;
  jerseyNumber: number;
  acquisitionPriceCr: number;
  careerPeakNote: string;
  technicalStrengths: string[];
  technicalWeaknesses: string[];
  verifiedStats: VerifiedCareerStats | null;
}

function p(
  franchiseCode: string,
  fullName: string,
  country: string,
  role: PlayerRole,
  battingStyle: BattingStyle,
  bowlingStyle: string,
  bat: number,
  bowl: number,
  field: number,
  jerseyNumber: number,
  priceCr: number,
  extra?: Partial<SeedPlayerTemplate>
): SeedPlayerTemplate {
  const isOverseas = country !== "India";
  const isWK = role === "WICKET_KEEPER";
  return {
    franchiseCode,
    fullName,
    country,
    nationality: country,
    battingStyle,
    bowlingStyle,
    role,
    isOverseas,
    wicketkeepingAbility: isWK ? 90 : 12,
    battingRating: bat,
    bowlingRating: bowl,
    fieldingRating: field,
    powerplaySkill: Math.min(98, Math.max(40, bat - 2)),
    deathSkill: Math.min(98, Math.max(40, role === "BOWLER" ? bowl : bat)),
    spinSkill: Math.min(98, Math.max(40, bat)),
    paceSkill: Math.min(98, Math.max(40, bat)),
    jerseyNumber,
    acquisitionPriceCr: priceCr,
    careerPeakNote: `Estimated Virtual IPL Tier Rating (${role.replace("_", " ")})`,
    technicalStrengths:
      role === "BOWLER"
        ? ["Length discipline", "Phase control"]
        : ["Strike rotation", "Boundary range"],
    technicalWeaknesses:
      role === "BOWLER" ? ["Lower-order batting"] : ["High-risk aerial shots"],
    verifiedStats: null, // Explicitly separated: ratings are Virtual IPL simulation estimates, not fabricated historical career totals
    ...extra,
  };
}

// 15 balanced players per franchise (150 total across 10 franchises):
// Every franchise has >= 2 wicketkeepers, >= 5 overseas options, >= 6 bowlers/all-rounders, and valid default XI.
export const SEED_PLAYERS: SeedPlayerTemplate[] = [
  // CSK
  p("CSK", "Ruturaj Gaikwad", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 89, 25, 84, 31, 18.0, { powerplaySkill: 91, spinSkill: 92 }),
  p("CSK", "Devon Conway", "New Zealand", "WICKET_KEEPER", "LEFT_HAND", "None", 86, 15, 82, 88, 6.25, { wicketkeepingAbility: 84, powerplaySkill: 88 }),
  p("CSK", "MS Dhoni", "India", "WICKET_KEEPER", "RIGHT_HAND", "Right-arm Medium", 82, 18, 86, 7, 4.0, { wicketkeepingAbility: 97, deathSkill: 95 }),
  p("CSK", "Shivam Dube", "India", "ALL_ROUNDER", "LEFT_HAND", "Right-arm Medium", 85, 62, 74, 25, 12.0, { spinSkill: 94, deathSkill: 86 }),
  p("CSK", "Ravindra Jadeja", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 81, 86, 95, 8, 18.0, { deathSkill: 87 }),
  p("CSK", "Rachin Ravindra", "New Zealand", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 82, 70, 84, 18, 4.0),
  p("CSK", "Rahul Tripathi", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 79, 20, 80, 52, 3.4),
  p("CSK", "Ravichandran Ashwin", "India", "BOWLER", "RIGHT_HAND", "Right-arm Offbreak", 66, 86, 78, 99, 9.75),
  p("CSK", "Noor Ahmad", "Afghanistan", "BOWLER", "LEFT_HAND", "Left-arm Wrist Spin", 34, 88, 76, 15, 10.0),
  p("CSK", "Matheesha Pathirana", "Sri Lanka", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 28, 89, 75, 81, 13.0, { deathSkill: 94 }),
  p("CSK", "Khaleel Ahmed", "India", "BOWLER", "RIGHT_HAND", "Left-arm Fast Medium", 30, 82, 75, 71, 4.8),
  p("CSK", "Sam Curran", "England", "ALL_ROUNDER", "LEFT_HAND", "Left-arm Medium Fast", 74, 82, 83, 58, 2.4),
  p("CSK", "Deepak Hooda", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 73, 58, 79, 57, 1.7),
  p("CSK", "Anshul Kamboj", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium Fast", 42, 77, 74, 21, 3.4),
  p("CSK", "Vansh Bedi", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 70, 10, 76, 14, 0.55, { wicketkeepingAbility: 82 }),

  // MI
  p("MI", "Rohit Sharma", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 89, 22, 80, 45, 16.3, { powerplaySkill: 92 }),
  p("MI", "Ryan Rickelton", "South Africa", "WICKET_KEEPER", "LEFT_HAND", "None", 83, 12, 80, 44, 1.0, { wicketkeepingAbility: 85 }),
  p("MI", "Suryakumar Yadav", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 93, 18, 86, 63, 16.35, { spinSkill: 94, deathSkill: 92 }),
  p("MI", "Tilak Varma", "India", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 86, 48, 85, 9, 8.0),
  p("MI", "Hardik Pandya", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Fast Medium", 85, 82, 86, 33, 16.35, { deathSkill: 91 }),
  p("MI", "Naman Dhir", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 77, 62, 82, 19, 5.25),
  p("MI", "Will Jacks", "England", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 82, 69, 84, 22, 5.25),
  p("MI", "Mitchell Santner", "New Zealand", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 68, 84, 86, 74, 2.0),
  p("MI", "Jasprit Bumrah", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 32, 97, 80, 93, 18.0, { deathSkill: 98, powerplaySkill: 94 }),
  p("MI", "Trent Boult", "New Zealand", "BOWLER", "RIGHT_HAND", "Left-arm Fast Medium", 34, 88, 82, 18, 12.5, { powerplaySkill: 93 }),
  p("MI", "Deepak Chahar", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium", 46, 82, 76, 90, 9.25),
  p("MI", "Robin Minz", "India", "WICKET_KEEPER", "LEFT_HAND", "None", 72, 10, 77, 6, 0.65, { wicketkeepingAbility: 82 }),
  p("MI", "Karn Sharma", "India", "BOWLER", "LEFT_HAND", "Legbreak Googly", 40, 77, 74, 32, 0.5),
  p("MI", "Reece Topley", "England", "BOWLER", "RIGHT_HAND", "Left-arm Fast Medium", 26, 82, 73, 38, 0.75),
  p("MI", "Raj Angad Bawa", "India", "ALL_ROUNDER", "LEFT_HAND", "Right-arm Medium Fast", 71, 68, 78, 17, 0.3),

  // RCB
  p("RCB", "Virat Kohli", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 94, 24, 92, 18, 21.0, { paceSkill: 95, powerplaySkill: 92 }),
  p("RCB", "Phil Salt", "England", "WICKET_KEEPER", "RIGHT_HAND", "None", 87, 10, 82, 61, 11.5, { powerplaySkill: 93, wicketkeepingAbility: 84 }),
  p("RCB", "Rajat Patidar", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 85, 18, 82, 97, 11.0, { spinSkill: 93 }),
  p("RCB", "Liam Livingstone", "England", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak / Offbreak", 83, 74, 84, 23, 8.75, { deathSkill: 88 }),
  p("RCB", "Jitesh Sharma", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 80, 10, 82, 55, 11.0, { wicketkeepingAbility: 88, deathSkill: 87 }),
  p("RCB", "Tim David", "Australia", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 83, 35, 81, 16, 3.0, { deathSkill: 92 }),
  p("RCB", "Krunal Pandya", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 74, 81, 84, 24, 5.75),
  p("RCB", "Bhuvneshwar Kumar", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium Fast", 44, 85, 78, 15, 10.75, { deathSkill: 87 }),
  p("RCB", "Josh Hazlewood", "Australia", "BOWLER", "LEFT_HAND", "Right-arm Fast", 28, 91, 79, 38, 12.5, { deathSkill: 90 }),
  p("RCB", "Yash Dayal", "India", "BOWLER", "LEFT_HAND", "Left-arm Fast Medium", 26, 82, 74, 13, 5.0),
  p("RCB", "Suyash Sharma", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 24, 79, 74, 5, 2.6),
  p("RCB", "Devdutt Padikkal", "India", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 79, 12, 78, 37, 2.0),
  p("RCB", "Romario Shepherd", "West Indies", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Fast Medium", 76, 77, 79, 92, 1.5),
  p("RCB", "Rasikh Salam", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 34, 79, 74, 21, 6.0),
  p("RCB", "Swapnil Singh", "India", "ALL_ROUNDER", "RIGHT_HAND", "Slow Left-arm Orthodox", 64, 74, 77, 4, 0.5),

  // KKR
  p("KKR", "Sunil Narine", "West Indies", "ALL_ROUNDER", "LEFT_HAND", "Right-arm Offbreak", 83, 91, 80, 74, 12.0, { powerplaySkill: 92 }),
  p("KKR", "Quinton de Kock", "South Africa", "WICKET_KEEPER", "LEFT_HAND", "None", 86, 10, 84, 12, 3.6, { wicketkeepingAbility: 89 }),
  p("KKR", "Ajinkya Rahane", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 80, 15, 85, 27, 1.5),
  p("KKR", "Venkatesh Iyer", "India", "ALL_ROUNDER", "LEFT_HAND", "Right-arm Medium", 84, 62, 82, 23, 23.75),
  p("KKR", "Rinku Singh", "India", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 87, 16, 88, 35, 13.0, { deathSkill: 95 }),
  p("KKR", "Andre Russell", "West Indies", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Fast", 87, 83, 83, 12, 12.0, { deathSkill: 94 }),
  p("KKR", "Ramandeep Singh", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Medium", 78, 66, 90, 19, 4.0),
  p("KKR", "Harshit Rana", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 42, 85, 78, 22, 4.0),
  p("KKR", "Varun Chakaravarthy", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 25, 91, 76, 29, 12.0),
  p("KKR", "Spencer Johnson", "Australia", "BOWLER", "LEFT_HAND", "Left-arm Fast", 28, 83, 76, 46, 2.8),
  p("KKR", "Vaibhav Arora", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 30, 80, 74, 14, 1.8),
  p("KKR", "Rahmanullah Gurbaz", "Afghanistan", "WICKET_KEEPER", "RIGHT_HAND", "None", 80, 10, 81, 21, 2.0, { wicketkeepingAbility: 85 }),
  p("KKR", "Angkrish Raghuvanshi", "India", "BATTER", "RIGHT_HAND", "Slow Left-arm Orthodox", 77, 25, 81, 18, 3.0),
  p("KKR", "Anrich Nortje", "South Africa", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 25, 86, 75, 2, 6.5),
  p("KKR", "Mayank Markande", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 32, 76, 74, 11, 0.3),

  // SRH
  p("SRH", "Abhishek Sharma", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 88, 64, 83, 4, 14.0, { powerplaySkill: 94 }),
  p("SRH", "Travis Head", "Australia", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 91, 52, 85, 62, 14.0, { powerplaySkill: 96 }),
  p("SRH", "Ishan Kishan", "India", "WICKET_KEEPER", "LEFT_HAND", "None", 84, 10, 82, 32, 11.25, { wicketkeepingAbility: 86 }),
  p("SRH", "Nitish Kumar Reddy", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Medium Fast", 82, 72, 84, 9, 6.0),
  p("SRH", "Heinrich Klaasen", "South Africa", "WICKET_KEEPER", "RIGHT_HAND", "Right-arm Offbreak", 92, 15, 84, 45, 23.0, { spinSkill: 96, deathSkill: 95, wicketkeepingAbility: 87 }),
  p("SRH", "Abhinav Manohar", "India", "BATTER", "RIGHT_HAND", "Legbreak", 76, 20, 80, 16, 3.2),
  p("SRH", "Pat Cummins", "Australia", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 65, 90, 86, 30, 18.0, { deathSkill: 88 }),
  p("SRH", "Harshal Patel", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium", 48, 84, 78, 36, 8.0, { deathSkill: 88 }),
  p("SRH", "Mohammed Shami", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 35, 90, 77, 11, 10.0, { powerplaySkill: 93 }),
  p("SRH", "Rahul Chahar", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 34, 80, 78, 28, 3.2),
  p("SRH", "Adam Zampa", "Australia", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 30, 86, 77, 88, 2.4),
  p("SRH", "Jaydev Unadkat", "India", "BOWLER", "RIGHT_HAND", "Left-arm Fast Medium", 36, 79, 76, 77, 1.0),
  p("SRH", "Kamindu Mendis", "Sri Lanka", "ALL_ROUNDER", "LEFT_HAND", "Ambidextrous Spin", 78, 70, 82, 15, 0.75),
  p("SRH", "Simarjeet Singh", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 28, 78, 74, 24, 1.5),
  p("SRH", "Aniket Verma", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 73, 25, 79, 27, 0.3),

  // RR
  p("RR", "Yashasvi Jaiswal", "India", "BATTER", "LEFT_HAND", "Legbreak", 90, 20, 85, 64, 18.0, { powerplaySkill: 94 }),
  p("RR", "Sanju Samson", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 88, 10, 84, 11, 18.0, { wicketkeepingAbility: 89 }),
  p("RR", "Riyan Parag", "India", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak / Offbreak", 84, 68, 86, 5, 14.0),
  p("RR", "Nitish Rana", "India", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 80, 56, 80, 27, 4.2),
  p("RR", "Dhruv Jurel", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 81, 10, 84, 21, 14.0, { wicketkeepingAbility: 90 }),
  p("RR", "Shimron Hetmyer", "West Indies", "BATTER", "LEFT_HAND", "None", 85, 10, 83, 189, 11.0, { deathSkill: 92 }),
  p("RR", "Wanindu Hasaranga", "Sri Lanka", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak Googly", 64, 88, 83, 49, 5.25),
  p("RR", "Maheesh Theekshana", "Sri Lanka", "BOWLER", "RIGHT_HAND", "Right-arm Offbreak", 34, 84, 75, 61, 4.4),
  p("RR", "Jofra Archer", "England", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 46, 90, 82, 22, 12.5, { powerplaySkill: 91, deathSkill: 90 }),
  p("RR", "Sandeep Sharma", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium", 28, 84, 76, 66, 4.0, { deathSkill: 88 }),
  p("RR", "Tushar Deshpande", "India", "BOWLER", "LEFT_HAND", "Right-arm Fast Medium", 30, 80, 74, 42, 6.5),
  p("RR", "Fazalhaq Farooqi", "Afghanistan", "BOWLER", "RIGHT_HAND", "Left-arm Fast Medium", 24, 83, 75, 5, 2.0),
  p("RR", "Shubham Dubey", "India", "BATTER", "LEFT_HAND", "None", 75, 12, 79, 19, 0.8),
  p("RR", "Akash Madhwal", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 26, 79, 74, 24, 1.2),
  p("RR", "Kumar Kartikeya", "India", "BOWLER", "RIGHT_HAND", "Slow Left-arm Orthodox", 30, 77, 75, 31, 0.3),

  // DC
  p("DC", "KL Rahul", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 89, 10, 84, 1, 14.0, { wicketkeepingAbility: 88 }),
  p("DC", "Jake Fraser-McGurk", "Australia", "BATTER", "RIGHT_HAND", "Legbreak", 84, 18, 85, 23, 9.0, { powerplaySkill: 93 }),
  p("DC", "Abishek Porel", "India", "WICKET_KEEPER", "LEFT_HAND", "None", 79, 10, 80, 27, 4.0, { wicketkeepingAbility: 84 }),
  p("DC", "Tristan Stubbs", "South Africa", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 86, 42, 88, 30, 10.0, { deathSkill: 92 }),
  p("DC", "Axar Patel", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 81, 88, 87, 20, 16.5),
  p("DC", "Ashutosh Sharma", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 79, 25, 80, 77, 3.8, { deathSkill: 89 }),
  p("DC", "Sameer Rizvi", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 75, 30, 79, 14, 0.95),
  p("DC", "Mitchell Starc", "Australia", "BOWLER", "LEFT_HAND", "Left-arm Fast", 44, 89, 80, 56, 11.75, { powerplaySkill: 92, deathSkill: 88 }),
  p("DC", "Kuldeep Yadav", "India", "BOWLER", "LEFT_HAND", "Left-arm Wrist Spin", 34, 92, 76, 23, 13.25),
  p("DC", "T Natarajan", "India", "BOWLER", "LEFT_HAND", "Left-arm Fast Medium", 24, 86, 75, 44, 10.75, { deathSkill: 92 }),
  p("DC", "Mukesh Kumar", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium Fast", 28, 81, 74, 49, 8.0),
  p("DC", "Mohit Sharma", "India", "BOWLER", "RIGHT_HAND", "Right-arm Medium", 30, 80, 76, 18, 2.2),
  p("DC", "Faf du Plessis", "South Africa", "BATTER", "RIGHT_HAND", "Legbreak", 84, 18, 90, 13, 2.0),
  p("DC", "Donovan Ferreira", "South Africa", "WICKET_KEEPER", "RIGHT_HAND", "Right-arm Offbreak", 76, 52, 82, 55, 0.75, { wicketkeepingAbility: 82 }),
  p("DC", "Vipraj Nigam", "India", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak Googly", 68, 76, 77, 25, 0.5),

  // PBKS
  p("PBKS", "Prabhsimran Singh", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 82, 10, 79, 84, 4.0, { wicketkeepingAbility: 84, powerplaySkill: 88 }),
  p("PBKS", "Priyansh Arya", "India", "BATTER", "LEFT_HAND", "Right-arm Offbreak", 79, 20, 80, 12, 3.8),
  p("PBKS", "Shreyas Iyer", "India", "BATTER", "RIGHT_HAND", "Legbreak", 88, 18, 86, 96, 26.75, { spinSkill: 92 }),
  p("PBKS", "Marcus Stoinis", "Australia", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Medium Fast", 84, 78, 84, 17, 11.0, { deathSkill: 89 }),
  p("PBKS", "Glenn Maxwell", "Australia", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 85, 76, 90, 32, 4.2),
  p("PBKS", "Shashank Singh", "India", "BATTER", "RIGHT_HAND", "Right-arm Medium", 83, 40, 83, 19, 5.5, { deathSkill: 90 }),
  p("PBKS", "Nehal Wadhera", "India", "BATTER", "LEFT_HAND", "Legbreak", 78, 24, 82, 43, 4.2),
  p("PBKS", "Marco Jansen", "South Africa", "ALL_ROUNDER", "RIGHT_HAND", "Left-arm Fast", 68, 86, 82, 70, 7.0),
  p("PBKS", "Harpreet Brar", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 64, 80, 80, 95, 1.5),
  p("PBKS", "Arshdeep Singh", "India", "BOWLER", "LEFT_HAND", "Left-arm Fast Medium", 32, 90, 78, 2, 18.0, { powerplaySkill: 90, deathSkill: 93 }),
  p("PBKS", "Yuzvendra Chahal", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 24, 90, 73, 3, 18.0),
  p("PBKS", "Lockie Ferguson", "New Zealand", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 34, 85, 78, 69, 2.0),
  p("PBKS", "Josh Inglis", "Australia", "WICKET_KEEPER", "RIGHT_HAND", "None", 83, 10, 85, 48, 2.6, { wicketkeepingAbility: 89 }),
  p("PBKS", "Vijaykumar Vyshak", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 32, 79, 75, 11, 1.8),
  p("PBKS", "Yash Thakur", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 26, 78, 74, 4, 1.6),

  // GT
  p("GT", "Shubman Gill", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 91, 18, 88, 77, 16.5, { powerplaySkill: 91 }),
  p("GT", "Jos Buttler", "England", "WICKET_KEEPER", "RIGHT_HAND", "None", 91, 10, 86, 63, 15.75, { wicketkeepingAbility: 90, powerplaySkill: 93, deathSkill: 91 }),
  p("GT", "Sai Sudharsan", "India", "BATTER", "LEFT_HAND", "Legbreak", 86, 18, 84, 23, 8.5),
  p("GT", "Sherfane Rutherford", "West Indies", "BATTER", "LEFT_HAND", "Right-arm Medium", 79, 32, 81, 50, 2.6),
  p("GT", "Shahrukh Khan", "India", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 78, 52, 82, 35, 4.0, { deathSkill: 87 }),
  p("GT", "Rahul Tewatia", "India", "ALL_ROUNDER", "LEFT_HAND", "Legbreak", 79, 68, 82, 9, 4.0, { deathSkill: 91 }),
  p("GT", "Rashid Khan", "Afghanistan", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak Googly", 70, 95, 88, 19, 18.0),
  p("GT", "Kagiso Rabada", "South Africa", "BOWLER", "LEFT_HAND", "Right-arm Fast", 40, 89, 80, 25, 10.75),
  p("GT", "Mohammed Siraj", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 30, 87, 79, 73, 12.25, { powerplaySkill: 90 }),
  p("GT", "Prasidh Krishna", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 28, 84, 75, 24, 9.5),
  p("GT", "Sai Kishore", "India", "BOWLER", "LEFT_HAND", "Slow Left-arm Orthodox", 44, 82, 79, 99, 2.0),
  p("GT", "Washington Sundar", "India", "ALL_ROUNDER", "LEFT_HAND", "Right-arm Offbreak", 73, 81, 82, 5, 3.2),
  p("GT", "Anuj Rawat", "India", "WICKET_KEEPER", "LEFT_HAND", "None", 73, 10, 79, 1, 0.3, { wicketkeepingAbility: 84 }),
  p("GT", "Glenn Phillips", "New Zealand", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Offbreak", 82, 65, 94, 23, 2.0),
  p("GT", "Ishant Sharma", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 26, 79, 72, 97, 0.75),

  // LSG
  p("LSG", "Mitchell Marsh", "Australia", "ALL_ROUNDER", "RIGHT_HAND", "Right-arm Fast Medium", 85, 74, 83, 8, 3.4),
  p("LSG", "Aiden Markram", "South Africa", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 84, 62, 88, 4, 2.0),
  p("LSG", "Nicholas Pooran", "West Indies", "WICKET_KEEPER", "LEFT_HAND", "None", 90, 12, 85, 29, 21.0, { wicketkeepingAbility: 86, deathSkill: 93 }),
  p("LSG", "Rishabh Pant", "India", "WICKET_KEEPER", "LEFT_HAND", "None", 90, 10, 86, 17, 27.0, { wicketkeepingAbility: 92, deathSkill: 90 }),
  p("LSG", "Ayush Badoni", "India", "BATTER", "RIGHT_HAND", "Right-arm Offbreak", 79, 44, 82, 3, 4.0),
  p("LSG", "David Miller", "South Africa", "BATTER", "LEFT_HAND", "None", 86, 12, 89, 10, 7.5, { deathSkill: 93 }),
  p("LSG", "Abdul Samad", "India", "ALL_ROUNDER", "RIGHT_HAND", "Legbreak", 77, 45, 81, 1, 4.2),
  p("LSG", "Shahbaz Ahmed", "India", "ALL_ROUNDER", "LEFT_HAND", "Slow Left-arm Orthodox", 69, 79, 82, 21, 2.4),
  p("LSG", "Ravi Bishnoi", "India", "BOWLER", "RIGHT_HAND", "Legbreak Googly", 30, 88, 82, 56, 11.0),
  p("LSG", "Mayank Yadav", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast", 26, 88, 76, 8, 11.0),
  p("LSG", "Avesh Khan", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 28, 83, 75, 65, 9.75),
  p("LSG", "Mohsin Khan", "India", "BOWLER", "LEFT_HAND", "Left-arm Fast Medium", 28, 83, 74, 47, 4.0),
  p("LSG", "Akash Deep", "India", "BOWLER", "RIGHT_HAND", "Right-arm Fast Medium", 34, 80, 75, 92, 8.0),
  p("LSG", "Shamar Joseph", "West Indies", "BOWLER", "LEFT_HAND", "Right-arm Fast", 30, 82, 77, 70, 0.75),
  p("LSG", "Aryan Juyal", "India", "WICKET_KEEPER", "RIGHT_HAND", "None", 72, 10, 79, 14, 0.3, { wicketkeepingAbility: 83 }),
];
