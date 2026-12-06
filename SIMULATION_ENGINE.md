# Cricket Simulation Engine & Rules

## Engine Modules (`src/engine/`)
- `core/prng.ts`: Deterministic `Mulberry32` + FNV-1a seeded PRNG (`matchSeed:innX:seqY`).
- `pitch/venueModifiers.ts`: Pace/spin/bounce help, ground boundary size scaling, and 2nd-innings dew factor.
- `batting/battingModel.ts`: Phase intent (Powerplay 1–6, Middle 7–15, Death 16–20), risk tolerance, RRR chase pressure, free-hit boost, and batter-bowler skill matchup.
- `bowling/bowlingModel.ts`: Phase bowler selection enforcing max 4 overs (24 legal balls) and no consecutive overs, plus wicket threat & economy control.
- `fielding/fieldingModel.ts`: Catch success, boundary saves, and run-out probability scaled by `fieldingStance`.
- `match-state/deliveryResolver.ts`: Resolves 1 delivery atomically, updating extras (wides, no-balls + free hit, byes, leg-byes), strike rotation, end-of-over swap, maiden detection, partnerships, and fall of wickets.
- `commentary/commentaryGenerator.ts`: Generates commentary strictly from resolved delivery fields.

## Official Cricket Rules Enforced (`CRICKET_RULES.md` summary)
- 20 overs per innings (120 legal balls).
- Wides & No-balls do not increment `legalBalls`; No-balls trigger a Free Hit where only `RUN_OUT` is a valid dismissal.
- Byes and Leg-byes count toward team total but not batter runs or bowler runs conceded.
- Official IPL NRR: `(runsFor / oversFaced) - (runsAgainst / oversBowled)`, counting full 20 overs (120 balls) when a team is bowled out all-out (`wickets >= 10`).
