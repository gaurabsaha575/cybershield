# CyberShield India — Upgrade Progress

## Stage 0: Windows Dev Script & AI Infrastructure
- **Status**: Complete
- **Done**:
  - Replaced POSIX `&` in root `package.json` `dev` script with `concurrently` so `npm run dev` starts API and Web together on Windows.
  - Updated `.env.example` with grouped, commented placeholders including `AI_ENABLED`, `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, and `AI_DAILY_BUDGET`.
  - Added production startup guard (`validateProductionSecrets` in `apps/api/src/config/env.ts`) to reject placeholder or weak JWT secrets in production.
  - Implemented `apps/api/src/ai/piiRedactor.ts` (redacts Indian phones, emails, UPI IDs, PAN, Aadhaar, card/account numbers, and OTP/PIN codes before every AI call).
  - Implemented `apps/api/src/ai/provider.ts` (`AIProvider` interface with `generate` and `stream`, Gemini/OpenAI/mock adapters, 10s timeout, in-memory SHA-256 input cache, daily token budget, token-only Pino logging, `<UNTRUSTED_USER_INPUT>` prompt-injection defence, Zod output validation, and graceful fallback).
  - Added `/api/ai/status` and `/api/ai/explain` with `aiLimiter` rate limiting in `apps/api/src/routes/ai.ts`.
- **Tested**:
  - `npm run typecheck`, `npm run lint`, and `npm run test --workspace=apps/api` (26 tests across 5 test files, including adversarial prompt-injection, PII redaction, fallback, and production-secret tests).
  - Verified live `/api/ai/status` and `/api/ai/explain` fallback on `http://localhost:4000`.
- **Known Issues**:
  - Automated Chrome DevTools browser attachment is unavailable on this machine unless Chrome remote debugging (`chrome://inspect/#remote-debugging`) is enabled; API and Web endpoints are verified live via HTTP/Next.js.
