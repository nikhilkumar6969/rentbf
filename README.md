# DUOZA Chhattisgarh — Verified Platonic Companionship Marketplace

DUOZA Chhattisgarh connects adults (18+) across **Raipur, Bilaspur, Durg-Bhilai, Korba, Raigarh, Jagdalpur, and Ambikapur** for strictly platonic social companionship (weddings, family events, cafés, dinners, and city outings) with transparent INR (`₹`) pricing.

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite 7, Tailwind CSS 3, Lucide Icons, `@simplewebauthn/browser`
- **Backend:** Express 5 (`tsx`), Zod, Argon2id (`argon2`), `helmet`, `express-rate-limit`, `otplib` (TOTP 2FA), `@simplewebauthn/server` (Passkeys), `google-auth-library`
- **Database:** PostgreSQL + Prisma 6 (`MemoryStore` automatic fallback when `STORAGE_MODE="auto"` and Postgres is offline)
- **Tests:** Vitest + Supertest

## Quick Start (Development)
```bash
npm install
npx prisma generate
npm run dev
```
- Web UI: `http://localhost:5173` (or next free port)
- API Server: `http://localhost:4000`

### PostgreSQL Setup (Docker)
```bash
docker compose up -d
npm run db:push
npm run db:seed
```

### Bootstrap Admin Account (Optional)
Set `ADMIN_EMAIL` and an 8+ character `ADMIN_PASSWORD` in `.env` before starting the server or running `npm run db:seed` to provision an operator admin account. No demo data or hardcoded demo accounts are seeded by default.

## Verification & Production Commands
```bash
npm run typecheck
npm run lint
npm test
npm run build
```

### Production Run
Set `NODE_ENV=production`, a 32+ char `SESSION_SECRET`, `DATABASE_URL`, and `CLIENT_ORIGIN` in `.env`, then:
```bash
npm run build
npm run start:server
```
Express serves both `/api/*` and the built `dist/` SPA bundle when `NODE_ENV=production` or `SERVE_STATIC=true`.
