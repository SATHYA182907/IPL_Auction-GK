# Cricket Rules Reference

See `SIMULATION_ENGINE.md` and `src/engine/match-state/deliveryResolver.ts` for full implementation details:
1. Playing XI requires 11 players, max 4 overseas, 1 Captain, 1 Wicketkeeper, and >= 5 bowling options.
2. Max 4 overs per bowler; no bowler may bowl consecutive overs.
3. All-out occurs at 10 wickets; 2nd innings concludes immediately when `totalRuns >= targetRuns`.
4. Tournament structure: 10 franchises in 2 groups of 5 + 5 cross-group repeat pairs -> 14 league matches (7H/7A) per franchise = 70 league matches + Qualifier 1, Eliminator, Qualifier 2, and Final = 74 matches.
