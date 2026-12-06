# Closr.

AI revenue platform for freelancers and agencies: qualify leads, build offers, generate proposals, collect e-signatures and get paid through Paystack.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, MongoDB/Mongoose, Google Gemini and Paystack.

## Getting started

```bash
npm install
# create .env with the variables below
npm run dev            # http://localhost:3000
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Signs session cookies. At least 16 characters (e.g. `openssl rand -hex 32`); sessions fail otherwise |
| `GEMINI_API_KEY` | yes | AI generation (offers, proposals, lead scoring, objections) |
| `NEXT_PUBLIC_APP_URL` | yes in production | Public base URL used in emails and Paystack callbacks |
| `RESEND_API_KEY`, `EMAIL_FROM` | one email option | Sends email through Resend (preferred) |
| `EMAIL_USER`, `EMAIL_PASS` | one email option | Gmail SMTP fallback (use an app password) |
| `PAYSTACK_SECRET_KEY` | for payments | Paystack secret key (`sk_test_…` / `sk_live_…`); also verifies webhooks |
| `PAYSTACK_CURRENCY` | no (default `NGN`) | Currency for proposal payments and displayed amounts |
| `PAYSTACK_PLAN_STARTUP`, `PAYSTACK_PLAN_PROFESSIONAL`, `PAYSTACK_PLAN_AGENCY` | for subscriptions | Paystack plan codes (`PLN_…`). A plan without a code shows as unavailable |
| `CRON_SECRET` | for follow-ups | Bearer token the scheduler sends to `/api/cron/follow-ups` (random, 32+ chars) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | no | Shown as the Support link and on the legal pages |
| `NEXT_PUBLIC_LEGAL_ENTITY` | no | Company name shown on the Terms and Privacy pages |

## Paystack setup

1. **Webhook:** in the Paystack dashboard set the webhook URL to `https://<your-domain>/api/webhooks/paystack` and enable the **Transactions**, **Subscriptions** and **Invoices** events. Requests are verified with an HMAC-SHA512 of the body using `PAYSTACK_SECRET_KEY`.
2. **Plans:** create monthly plans for Startup, Professional and Agency (Products → Plans) in `PAYSTACK_CURRENCY`, then put their codes in the `PAYSTACK_PLAN_*` variables. Prices on the Billing page come from Paystack.
3. To test webhooks locally, expose port 3000 with a tunnel (e.g. `ngrok http 3000`) and use your **test** keys.

### How payments work

- **Client pays a proposal:** after signing, the client goes to Paystack checkout. Payment is confirmed on the redirect back (`/proposal/<slug>?reference=…`) and by the `charge.success` webhook, idempotently, after checking amount and currency.
- **Subscriptions:** `/dashboard/billing` starts checkout with the plan code. The redirect and the `subscription.*` / `invoice.*` webhooks keep the user's plan in sync. Cancelling keeps the plan until the paid period ends; switching plans disables the old subscription.
- **Plan limits:** proposals created per calendar month (Free 5, Startup 15, Professional/Agency unlimited). Enforced on create, duplicate and AI generation (HTTP `402` with `upgrade: true`).

## Automatic follow-ups

Users who switch on **Automatic follow-ups** in Settings get AI-written emails sent to clients who haven't signed, on day 3, 7 and 14 after the proposal goes out (paused per proposal from the proposals list; stops when signed). Stalled objections get a follow-up draft emailed to the user.

Something has to call the endpoint on a schedule:

```bash
curl -X POST https://<your-domain>/api/cron/follow-ups -H "Authorization: Bearer $CRON_SECRET"
```

- **GitHub Actions:** `.github/workflows/follow-ups.yml` runs hourly. Add repository secrets `APP_URL` and `CRON_SECRET`.
- **Vercel Cron:** add `{"crons":[{"path":"/api/cron/follow-ups","schedule":"0 * * * *"}]}` to `vercel.json`. Vercel sends `CRON_SECRET` automatically.

Runs are idempotent: each follow-up step is claimed atomically before sending.

## Contracts

When a client signs a proposal, draft a Statement of Work, Retainer or MSA from it (`/dashboard/contracts`), edit the clauses, sign for your business and email it. The client signs at `/contract/<slug>`. The signature records name, time, IP, browser and a SHA-256 hash of the exact text, and is refused if the text changed while the client was reading. AI drafts contain `[placeholders]` and aren't legal advice.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Vitest unit tests (`tests/`), no database or network needed |

CI (`.github/workflows/ci.yml`) runs type-check, lint and tests on every push to `main` and on pull requests.

## Project layout

```
app/                Pages and API routes (App Router)
  api/              REST endpoints: auth, leads, offers, proposals, billing, webhooks
  dashboard/        Authenticated app
  proposal/[slug]/  Public proposal: view, sign, pay
  apply/[slug]/     Public lead application form
components/         Shared UI (dashboard shell, editors, landing page)
lib/                Auth, AI + schemas, Paystack, billing/plans, email, rate limiting
models/             Mongoose models
proxy.ts            Redirects signed-out users away from /dashboard
tests/              Unit tests
```

## Notes

- Rate limiting is in-memory per server instance. Use a shared store (e.g. Redis) if you run several instances.
- The Terms and Privacy pages are templates with `[placeholders]`. Have them reviewed before launch.
