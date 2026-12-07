# CyberShield India

> **Awareness & Education Tool Only (SDG 16)**: CyberShield India teaches citizens to recognise **Phishing**, **Digital Arrest scams**, and **Malicious APK apps**. It does **not** investigate cybercrimes or recover money, and all risk checks return **indicative results** with plain-language explanations—never guarantees.

---

## Architecture

```mermaid
flowchart LR
  Web["apps/web (Next.js App Router + Tailwind + PWA)"] -->|REST + httpOnly Cookies| API["apps/api (Express + TypeScript + Swagger)"]
  API -->|Prisma ORM| DB["PostgreSQL 16"]
  Web -.-> Shared["packages/shared (Zod + APP_NAME)"]
  API -.-> Shared
```

- **Monorepo**: `apps/web` (Next.js 14, Tailwind, Framer Motion, Recharts, PWA), `apps/api` (Express, Prisma, Pino, Helmet, Swagger `/api/docs`), `packages/shared` (Zod schemas, configurable `APP_NAME`).
- **Security**: Argon2id password hashing, JWT access + rotating refresh tokens in `httpOnly` cookies, CSRF double-submit protection, Helmet, CORS allowlist, rate limiting, account lockout, DPDP-aware hashing of checker inputs, and immutable `AuditLog`.

---

## Quick Start (< 5 Minutes)

### Option A: Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build
```
- **Web App**: http://localhost:3000
- **API & Swagger Docs**: http://localhost:4000/api/docs
- **Health Check**: http://localhost:4000/api/health

### Option B: Local Development
1. Copy `.env.example` to `.env` and set `DATABASE_URL` to a running PostgreSQL 16 database.
2. Install & build:
   ```bash
   npm install
   npm run build --workspace=packages/shared
   npm run db:generate
   npm run db:migrate -- --name init
   npm run db:seed
   ```
3. Run API and Web in separate terminals:
   ```bash
   npm run dev:api
   npm run dev:web
   ```

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| `SUPER_ADMIN` | `superadmin@cybershield.in` | `Shield@2026!` |
| `ADMIN` | `admin@cybershield.in` | `Shield@2026!` |
| `USER` | `citizen@cybershield.in` | `Shield@2026!` |

---

## Testing & Verification

```bash
npm run lint
npm run typecheck
npm run test --workspace=apps/api
npm run build
```

Playwright E2E tests (with API + Web + seeded DB running):
```bash
npx playwright test --config=apps/web/playwright.config.ts
```

---

## Deployment Guide
- **Docker / VPS**: Use `docker-compose.yml` behind Nginx/Caddy with TLS (`COOKIE_SECURE=true`, strong `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`).
- **Managed Cloud**: Deploy `apps/web` to **Vercel**, `apps/api` to **Render/Railway**, and PostgreSQL to **Neon/Supabase** using the environment variables documented in `.env.example`.

---

## Viva / Presentation Demo Walkthrough Script (3 Minutes)
1. **Landing & Accessibility (30s)**: Open `/` — highlight the configurable brand name, SDG 16 alignment, awareness disclaimer, 1930 helpline bar, Dark Mode, Large Text (`A+`), High Contrast, and `EN / हिं / ಕ` language switcher.
2. **Threat Checkers (60s)**: Open `/checkers`:
   - Click **Fake SBI KYC Link** (`http://onlinesb1-kyc.xyz/verify-pan`) -> show animated risk gauge, triggered rules (Missing HTTPS, Suspicious TLD, Brand Typosquat, Urgency Path), and "Indicative result only" notice.
   - Switch to **Digital Arrest** -> show the statutory warning *"No genuine agency arrests anyone over a video call or demands payment"*.
3. **Learning, Quizzes & 1930 Wizard (50s)**: Open `/learn`, open a lesson citing I4C/CERT-In, jump to `/quizzes` (timed quiz + scenario simulation + PDF certificate), then open `/report-help` to show Golden Hour steps & downloadable PDF checklist.
4. **Admin & Security (40s)**: Sign in as `admin@cybershield.in` -> open `/admin/analytics` (Recharts + CSV/PDF export), `/admin/patterns` (versioned rules), and `/admin/audit` (immutable audit trail).
