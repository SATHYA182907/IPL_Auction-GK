# Deployment Guide

1. Set environment variables from `.env.example`.
2. Run `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.
3. Deploy the Next.js server (supports Node.js runtime for `node:sqlite` fallback or Supabase PostgreSQL in production).
