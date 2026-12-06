export interface FranchiseSeedConfig {
  code: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tagline: string;
  crestVariant: string;
  groupName: "A" | "B";
  venue: {
    name: string;
    city: string;
    capacity: number;
    pitchPaceRating: number;
    pitchSpinRating: number;
    pitchBounce: number;
    boundaryAvgMeters: number;
    dewLikelihood: number;
  };
}

export const FRANCHISE_CONFIGS: FranchiseSeedConfig[] = [
  {
    code: "CSK",
    name: "Chennai Super Kings",
    shortName: "Super Kings",
    primaryColor: "#F9CD05",
    secondaryColor: "#0081E9",
    accentColor: "#F5C451",
    tagline: "Roar of the Marina",
    crestVariant: "crown-shield",
    groupName: "A",
    venue: {
      name: "MA Chidambaram Stadium",
      city: "Chennai",
      capacity: 38200,
      pitchPaceRating: 5.8,
      pitchSpinRating: 8.6,
      pitchBounce: 5.5,
      boundaryAvgMeters: 69,
      dewLikelihood: 0.42,
    },
  },
  {
    code: "MI",
    name: "Mumbai Indians",
    shortName: "Mumbai",
    primaryColor: "#004BA0",
    secondaryColor: "#D1AB3E",
    accentColor: "#3B82F6",
    tagline: "Blue & Gold Dynasty",
    crestVariant: "trident-wave",
    groupName: "A",
    venue: {
      name: "Wankhede Stadium",
      city: "Mumbai",
      capacity: 33108,
      pitchPaceRating: 7.9,
      pitchSpinRating: 5.8,
      pitchBounce: 7.8,
      boundaryAvgMeters: 64,
      dewLikelihood: 0.72,
    },
  },
  {
    code: "RCB",
    name: "Royal Challengers Bengaluru",
    shortName: "Challengers",
    primaryColor: "#EC1C24",
    secondaryColor: "#2B2A29",
    accentColor: "#F5C451",
    tagline: "Bold Beyond Limits",
    crestVariant: "royal-emblem",
    groupName: "B",
    venue: {
      name: "M Chinnaswamy Stadium",
      city: "Bengaluru",
      capacity: 40000,
      pitchPaceRating: 8.1,
      pitchSpinRating: 5.4,
      pitchBounce: 7.2,
      boundaryAvgMeters: 60,
      dewLikelihood: 0.55,
    },
  },
  {
    code: "KKR",
    name: "Kolkata Knight Riders",
    shortName: "Knight Riders",
    primaryColor: "#3A225D",
    secondaryColor: "#B3A123",
    accentColor: "#F5C451",
    tagline: "Midnight Knights",
    crestVariant: "knight-helm",
    groupName: "A",
    venue: {
      name: "Eden Gardens",
      city: "Kolkata",
      capacity: 68000,
      pitchPaceRating: 7.4,
      pitchSpinRating: 7.1,
      pitchBounce: 7.0,
      boundaryAvgMeters: 68,
      dewLikelihood: 0.65,
    },
  },
  {
    code: "SRH",
    name: "Sunrisers Hyderabad",
    shortName: "Sunrisers",
    primaryColor: "#F26522",
    secondaryColor: "#1A1A1A",
    accentColor: "#F5C451",
    tagline: "Solar Firepower",
    crestVariant: "solar-phoenix",
    groupName: "B",
    venue: {
      name: "Rajiv Gandhi Intl Stadium",
      city: "Hyderabad",
      capacity: 55000,
      pitchPaceRating: 7.6,
      pitchSpinRating: 6.1,
      pitchBounce: 6.9,
      boundaryAvgMeters: 67,
      dewLikelihood: 0.48,
    },
  },
  {
    code: "RR",
    name: "Rajasthan Royals",
    shortName: "Royals",
    primaryColor: "#EA1A85",
    secondaryColor: "#254AA5",
    accentColor: "#F5C451",
    tagline: "Royal Precision",
    crestVariant: "palace-crown",
    groupName: "A",
    venue: {
      name: "Sawai Mansingh Stadium",
      city: "Jaipur",
      capacity: 30000,
      pitchPaceRating: 6.8,
      pitchSpinRating: 6.9,
      pitchBounce: 6.5,
      boundaryAvgMeters: 71,
      dewLikelihood: 0.35,
    },
  },
  {
    code: "DC",
    name: "Delhi Capitals",
    shortName: "Capitals",
    primaryColor: "#004C93",
    secondaryColor: "#EF1B23",
    accentColor: "#3B82F6",
    tagline: "Capital Roar",
    crestVariant: "capital-shield",
    groupName: "B",
    venue: {
      name: "Arun Jaitley Stadium",
      city: "New Delhi",
      capacity: 41820,
      pitchPaceRating: 7.0,
      pitchSpinRating: 7.0,
      pitchBounce: 6.4,
      boundaryAvgMeters: 63,
      dewLikelihood: 0.50,
    },
  },
  {
    code: "PBKS",
    name: "Punjab Kings",
    shortName: "Punjab",
    primaryColor: "#DD1F2D",
    secondaryColor: "#D7D8DA",
    accentColor: "#F5C451",
    tagline: "Fearless Lions",
    crestVariant: "lion-chevron",
    groupName: "B",
    venue: {
      name: "Maharaja Yadavindra Singh Stadium",
      city: "Mullanpur",
      capacity: 38000,
      pitchPaceRating: 7.8,
      pitchSpinRating: 5.5,
      pitchBounce: 7.6,
      boundaryAvgMeters: 69,
      dewLikelihood: 0.58,
    },
  },
  {
    code: "GT",
    name: "Gujarat Titans",
    shortName: "Titans",
    primaryColor: "#1B2133",
    secondaryColor: "#B38E5D",
    accentColor: "#F5C451",
    tagline: "Lightning Discipline",
    crestVariant: "titan-bolt",
    groupName: "B",
    venue: {
      name: "Narendra Modi Stadium",
      city: "Ahmedabad",
      capacity: 132000,
      pitchPaceRating: 7.5,
      pitchSpinRating: 6.5,
      pitchBounce: 7.3,
      boundaryAvgMeters: 73,
      dewLikelihood: 0.52,
    },
  },
  {
    code: "LSG",
    name: "Lucknow Super Giants",
    shortName: "Super Giants",
    primaryColor: "#0057E2",
    secondaryColor: "#F26522",
    accentColor: "#F5C451",
    tagline: "Gomti Guardians",
    crestVariant: "winged-crest",
    groupName: "A",
    venue: {
      name: "BRSABV Ekana Stadium",
      city: "Lucknow",
      capacity: 50000,
      pitchPaceRating: 6.2,
      pitchSpinRating: 8.0,
      pitchBounce: 6.0,
      boundaryAvgMeters: 74,
      dewLikelihood: 0.44,
    },
  },
];

// IPL 2-Group format:
// Group A: CSK, MI, KKR, RR, LSG (5 teams)
// Group B: RCB, SRH, DC, PBKS, GT (5 teams)
// Each team plays:
// - Everyone in opposite group TWICE (5 * 2 = 10 matches) -> Wait:
// Let's verify the standard IPL 10-team 14-match virtual group math!
// Suppose Group A has 5 teams and Group B has 5 teams:
// Method:
// 1. Within own group (4 opponents): play each ONCE = 4 matches.
// 2. Across opposite group (5 opponents): play 4 of them ONCE and 1 designated row-pair TWICE? Wait: 4 + 4 + 2 = 10? No!
// Let's check exact 14-match IPL math:
// Option 1 (Official IPL 2022–2025 structure):
//   - Play every team in your OWN group TWICE: 4 * 2 = 8 matches.
//   - Play 4 teams in the OTHER group ONCE: 4 * 1 = 4 matches.
//   - Play 1 designated same-row team in the OTHER group TWICE: 1 * 2 = 2 matches.
//   Total = 8 + 4 + 2 = 14 matches per team!
//   Total across 10 teams = (10 * 14) / 2 = 70 matches!
//   And home/away balance:
//     - Intra-group (4 opponents * 2): 1 Home, 1 Away -> 4 Home, 4 Away.
//     - Cross-group repeat pair (1 opponent * 2): 1 Home, 1 Away -> 1 Home, 1 Away.
//     - Cross-group singletons (4 opponents * 1): 2 Home, 2 Away -> 2 Home, 2 Away.
//     TOTAL per team: EXACTLY 7 Home + 7 Away = 14 matches!
// Let's verify that! It's mathematically airtight!
export const DEFAULT_GROUP_CONFIG = {
  groupA: ["CSK", "MI", "KKR", "RR", "LSG"],
  groupB: ["RCB", "SRH", "DC", "PBKS", "GT"],
  repeatPairs: [
    ["CSK", "RCB"],
    ["MI", "SRH"],
    ["KKR", "DC"],
    ["RR", "PBKS"],
    ["LSG", "GT"],
  ] as Array<[string, string]>,
};
