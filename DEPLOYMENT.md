# DUOZA Chhattisgarh — Production Deployment Guide

## Architecture
- **Frontend (Static SPA + Same-Origin Proxy):** Cloudflare Pages (`dist/` + `functions/api/[[path]].ts` + `functions/uploads/[[path]].ts` + `public/_routes.json`).
- **Backend (Express 5 + Prisma 6 + Argon2id):** Persistent Node.js 20/22 LTS host (Render, Railway, Fly.io, or VPS) with **512 MB–1 GB RAM**.
- **Database:** Managed PostgreSQL 16+ with TLS (`?sslmode=require`).
- **Uploads:** Persistent volume mounted at `UPLOAD_DIR` (or future object storage migration — see below).

> **Note:** Cloudflare Pages cannot run the Express/Prisma/Argon2 Node backend directly. `functions/api/[[path]].ts` reverse-proxies all `/api/*` methods to `env.API_ORIGIN` so `HttpOnly; SameSite=Lax; Secure` cookies stay first-party same-origin.

---

## 1. Managed PostgreSQL Setup
1. Provision a managed PostgreSQL 16 instance (Neon, Supabase Postgres, Render Postgres, Railway Postgres, or RDS).
2. Enable TLS and (for serverless/high concurrency) connection pooling (e.g., PgBouncer or provider pooler):
   ```env
   DATABASE_URL="postgresql://<user>:<pass>@<host>:5432/<db>?sslmode=require&connection_limit=10"
   ```
3. Initialize schema & optional admin account (never resets existing data):
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
   For formal versioned migrations going forward, run `npx prisma migrate dev --name init` locally once and `npx prisma migrate deploy` in CI/CD.

---

## 2. Express Backend Hosting (Render / Railway / Fly.io / VPS)
- **Runtime:** Node 20 or 22 LTS (`tsx` is in `dependencies` so `npm ci --omit=dev` works).
- **Build command:** `npm ci && npx prisma generate`
- **Start command:** `npm run start:server`
- **Health check path:** `/api/health` (must return `200` with `"storage":"prisma"`).
- **Persistent disk:** Mount a persistent volume at `/var/data/uploads` and set `UPLOAD_DIR=/var/data/uploads`.

### Required Backend Environment Variables
```env
NODE_ENV=production
PORT=4000
STORAGE_MODE=prisma
DATABASE_URL="postgresql://<user>:<pass>@<host>:5432/<db>?sslmode=require"
SESSION_SECRET="<output of: openssl rand -hex 32>"
CLIENT_ORIGIN="https://<your-pages-domain>"
SERVE_STATIC=false
COOKIE_SECURE=true
COOKIE_DOMAIN=""
UPLOAD_DIR="/var/data/uploads"
RP_NAME="DUOZA"
RP_ID="<your-pages-domain>"
RP_ORIGIN="https://<your-pages-domain>"

# Optional initial admin seed (rotate/remove after running npm run db:seed)
ADMIN_EMAIL="<admin-email>"
ADMIN_PASSWORD="<strong-random-password>"
ADMIN_NAME="Admin"

# Optional Google OAuth 2.0
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
GOOGLE_REDIRECT_URI="https://<your-pages-domain>/api/auth/google/callback"
```

### Production Guardrails Built Into Code
- `STORAGE_MODE="auto"`, `STORAGE_MODE="memory"`, and `SANDBOX_MODE="true"` are **rejected** when `NODE_ENV=production` (`server/config.ts`).
- The default dev `SESSION_SECRET` literal is **rejected** when `NODE_ENV=production`.
- Online sandbox UPI/card payments are **disabled** (`503`) when `NODE_ENV=production` (`server/routes/bookings.ts`) — only `pay_at_meetup` is accepted until a real payment gateway (e.g., Razorpay) is integrated.
- Password reset tokens (`devResetToken`) are **hidden** in production (`server/routes/auth.ts`).

---

## 3. Cloudflare Deployment (Workers Builds or Classic Pages)

This repo supports **both** Cloudflare deployment modes so `/api/*` and `/uploads/*` never hit static assets and return `405 Method Not Allowed`:

### Option A — Cloudflare Workers (Static Assets, default for new GitHub connections)
Uses [wrangler.jsonc](file:///c:/project/rentbf/wrangler.jsonc) and [worker/index.ts](file:///c:/project/rentbf/worker/index.ts) (`run_worker_first: ["/api/*", "/uploads/*"]`):
1. Build command: `npm run build`
2. Deploy command: `npx wrangler deploy` (or auto-deploy via Workers Builds)
3. **Worker → Settings → Variables and Secrets:**
   - `API_ORIGIN="https://<your-express-backend>"` (must be your Express host, **not** your Cloudflare domain)
   - Leave `VITE_API_BASE_URL` blank.

### Option B — Classic Cloudflare Pages
Uses `functions/api/[[path]].ts`, `functions/uploads/[[path]].ts`, and `public/_routes.json`:
1. Build command: `npm run build`
2. Build output directory: `dist`
3. Functions directory: `functions` (auto-detected)
4. **Pages → Settings → Environment variables (Production & Preview):**
   - `API_ORIGIN="https://<your-express-backend>"`
   - `VITE_API_BASE_URL=""`

### Optional Frontend Build Variables (both modes)
```env
VITE_FIREBASE_API_KEY=""
VITE_FIREBASE_AUTH_DOMAIN=""
VITE_FIREBASE_PROJECT_ID=""
VITE_FIREBASE_STORAGE_BUCKET=""
VITE_FIREBASE_MESSAGING_SENDER_ID=""
VITE_FIREBASE_APP_ID=""
VITE_FIREBASE_MEASUREMENT_ID=""
```

### Quick Diagnostic Table for `POST /api/auth/login`
| Status returned | What it means |
| --- | --- |
| **`405`** | Cloudflare served static `dist/` directly — proxy (`worker/index.ts` or `functions/`) did **not** run. Redeploy with `wrangler.jsonc` / `functions/`. |
| **`503`** | Proxy **is** running, but `API_ORIGIN` is missing. Set `API_ORIGIN` and redeploy. |
| **`500` (loop blocked)** | `API_ORIGIN` points to the same Cloudflare domain instead of your Express backend URL. |
| **`502`** | Express backend at `API_ORIGIN` is unreachable or down. |
| **`401` JSON** | **Connected!** Proxy reached Express and verified credentials properly. |

---

## 4. Persistent Upload Storage Integration Plan
Currently `server/routes/uploads.ts` writes validated PNG/JPEG/WebP files (max 1.5 MB) to `UPLOAD_DIR`:
- `POST /api/uploads/image` → `{ url: "/uploads/<uuid>.<ext>", mime, size }`
- `GET /uploads/:filename` → serves bytes with `X-Content-Type-Options: nosniff`

**Phase A (immediate):** Mount a persistent volume at `UPLOAD_DIR=/var/data/uploads`.
**Phase B (multi-instance scaling):** Swap disk read/write in `server/routes/uploads.ts` with S3-compatible object storage (Cloudflare R2, AWS S3, or Firebase Storage) while keeping the exact same JSON response contract (`{ url, mime, size }`).

---

## 5. Pending External Integrations
- **Payments:** Replace the production `pay_at_meetup`-only guard in `server/routes/bookings.ts` with a real gateway (e.g., Razorpay order creation, HMAC webhook verification, and refund API).
- **Email:** Add a transactional email provider (Resend, Postmark, AWS SES, or SMTP) in `server/routes/auth.ts` (`/api/auth/forgot-password`) so users receive password-reset links in production.
- **Rate-limit IP behind Cloudflare:** If behind 2 proxy hops (Cloudflare Pages Function → Node host reverse proxy), verify `trust proxy` hop count in `server/app.ts` so `express-rate-limit` tracks real client IPs.

---

## 6. Post-Deploy Live Smoke Tests
```bash
# 1. Backend health check (must show "storage":"prisma")
curl -i https://<your-express-backend>/api/health

# 2. Frontend proxy health check
curl -i https://<your-pages-domain>/api/health

# 3. Proxy POST forwarding (must return 401 JSON, NEVER 405 or 503)
curl -i -X POST https://<your-pages-domain>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"check@example.com","password":"wrong"}'

# 4. SPA fallback serves HTML
curl -I https://<your-pages-domain>/explore
```
After smoke tests pass, sign in on `/auth`, create a companion profile, upload a photo, restart/redeploy the backend, and verify all records and images persist.
