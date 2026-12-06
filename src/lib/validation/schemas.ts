import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  displayName: z.string().min(2).max(60),
  inviteToken: z.string().optional(),
});

export const recoverSchema = z.object({
  email: z.string().email().optional(),
  token: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

export const playingXISchema = z.object({
  franchiseId: z.string().min(1),
  fixtureId: z.string().nullable().optional(),
  playerIds: z.array(z.string().min(1)).length(11),
  captainId: z.string().min(1),
  wicketkeeperId: z.string().min(1),
  battingOrder: z.array(z.string().min(1)).length(11),
  lock: z.boolean().default(false),
});

export const tacticsSchema = z.object({
  franchiseId: z.string().min(1),
  fixtureId: z.string().nullable().optional(),
  powerplayApproach: z.enum([
    "CONSERVATIVE",
    "BALANCED",
    "AGGRESSIVE",
    "ULTRA_ATTACK",
  ]),
  middleApproach: z.enum([
    "ANCHOR",
    "BALANCED",
    "PRESSURE_SPIN",
    "ACCELERATE",
  ]),
  deathApproach: z.enum([
    "CONSOLIDATE",
    "BALANCED",
    "ACCELERATE",
    "ALL_OUT",
  ]),
  riskTolerance: z.number().int().min(0).max(100),
  preferredMatchups: z.record(z.string(), z.string()).default({}),
  newBallPriority: z.string().min(1),
  spinStrategy: z.string().min(1),
  deathBowlingPriority: z.string().min(1),
  bowlingRotation: z.array(z.string()).default([]),
  fieldingStance: z.enum([
    "AGGRESSIVE",
    "BALANCED",
    "DEFENSIVE",
    "BOUNDARY_PROTECTION",
  ]),
  isLocked: z.boolean().default(false),
});

export const scheduleFixtureSchema = z.object({
  action: z.enum(["PROPOSE", "CONFIRM", "ADMIN_ASSIGN"]),
  scheduledAt: z.string().nullable().optional(),
  hostUserId: z.string().nullable().optional(),
  venueId: z.string().nullable().optional(),
});

export const matchLifecycleSchema = z.object({
  action: z.enum([
    "START",
    "PAUSE",
    "RESUME",
    "INNINGS_BREAK",
    "START_SECOND_INNINGS",
    "END",
  ]),
  expectedVersion: z.number().int().positive().optional(),
});

export const advanceDeliverySchema = z.object({
  idempotencyKey: z.string().min(4).max(128),
  expectedVersion: z.number().int().positive().optional(),
});

export const createInvitationSchema = z.object({
  email: z.string().email(),
  role: z.enum(["ADMIN", "FRANCHISE_OWNER", "MATCH_HOST", "SPECTATOR"]),
  franchiseId: z.string().nullable().optional(),
});

export const createPlayerSchema = z.object({
  franchiseId: z.string().min(1),
  fullName: z.string().min(2).max(80),
  country: z.string().min(2).max(50),
  role: z.enum(["BATTER", "BOWLER", "ALL_ROUNDER", "WICKET_KEEPER"]),
  battingStyle: z.enum(["RIGHT_HAND", "LEFT_HAND"]),
  bowlingStyle: z.string().min(1).max(60),
  battingRating: z.number().int().min(1).max(100),
  bowlingRating: z.number().int().min(1).max(100),
  fieldingRating: z.number().int().min(1).max(100),
  jerseyNumber: z.number().int().min(0).max(999).optional(),
  acquisitionPriceCr: z.number().min(0.1).max(50).optional(),
});
