# Madhumati Clinic - Emotional Wellness Sanctuary

A premium, modern, fully functional Next.js App Router website for a therapy and psychology practice. This project implements "Quiet Luxury" aesthetics using optimized brand design tokens, structured layouts, and robust, compliant clinical components.

---

## 🛠️ Technology Stack

- **Frontend & Backend API**: Next.js (App Router), TypeScript service layer under `src/server`
- **Styling**: Tailwind CSS with The Brain Tea design tokens (ocean/ivory palette, neumorphic surfaces)
- **Database ORM**: Prisma ORM on PostgreSQL
- **Financials**: append-only double-entry-style ledger (`LedgerEntry`), integer paise money, commission snapshots per booking, payout settlement records
- **Payments**: provider-agnostic abstraction (`src/server/payments`) — a `manual` UPI-reference provider for fees collected in person, plus a **PhonePe PG (v2 Standard Checkout)** adapter for online payments. Selected with `PAYMENT_PROVIDER`; further gateways plug in as one adapter without touching booking or revenue logic
- **Authentication**: JWT & HTTP-Only Secure Cookies, role-based access (ADMIN / RECEPTIONIST / THERAPIST)
- **Encryption**: AES-256-GCM encryption at rest for sensitive patient notes
- **Testing**: Vitest — pure domain unit tests plus Postgres-backed integration tests (double-booking concurrency, payment idempotency, refund reversal, payout guards)

---

## Consultant fees

`prisma/consultant-fees.json` holds current session fees in integer paise:
Madhumati ₹1,650, Apoorva ₹1,600, Krutika ₹1,450, and Sharayu, Gauri,
Shwetha, Ananya Sunil Nair and Ananya Saxena ₹1,300 each.

Booking, team/service pricing and staff profiles read operational fees from
PostgreSQL. After verifying the intended database target, run
`npm run db:sync-consultant-fees` to apply these fees to existing profiles
(including Madhumati's legacy slug) and their paid-service rate overrides.
Netlify runs this command after roster setup on each deployment; it replaces
any different rates saved for these consultants. The free introductory call
stays free. Existing booking prices, payments and ledger history are preserved.
The sync does not create or approve consultants or change service assignments.

## 🏗️ Backend Architecture

```
Booking → PaymentRecord → Charge success → LedgerEntry postings
        → Commission (snapshotted bps) → Consultant payable balance
        → Payout (PENDING → PAID) → PAYOUT_PAID ledger settlement
```

- **Booking state machine** (`src/server/domain/bookingStatus.ts`): `PENDING → AWAITING_PAYMENT → CONFIRMED → COMPLETED / CANCELLED / NO_SHOW / REFUND_PENDING → REFUNDED`, journalled in `BookingStatusHistory`.
- **Double-booking prevention**: a `BookingSlot` row per live hold with a DB unique constraint on `(therapistId, startAt)`, created inside the booking transaction — races lose at the database level.
- **Idempotency**: unique `idempotencyKey` on payment records, replay-safe charge/refund recording, deduped `WebhookEvent` journal for future gateway webhooks.
- **Immutable ledger**: refunds and corrections post reversal entries; historical rows are never edited. All dashboard KPIs and charts aggregate these persisted records.
- **Commission**: platform default (30–35% policy bounds, append-only history) with per-consultant overrides; every booking freezes its rate at creation.

---

## 🔐 Security Posture

Access control and data minimisation are enforced server-side; the UI only
mirrors what the API already guarantees.

- **Authentication** — JWT in an HttpOnly, `SameSite=Strict`, `Secure`
  (prod) cookie. `verifyToken` pins `HS256` (rejects `alg:none` / algorithm
  confusion) and both signing and verification **fail closed in
  production**: if `NEXTAUTH_SECRET` is unset the app refuses to mint or
  trust tokens rather than falling back to the in-source dev secret (which
  would otherwise let anyone forge an admin session). `ENCRYPTION_KEY` is
  handled the same way — patient notes are never encrypted under the public
  dev key in production, and the key length is validated.
- **Authorisation** — every `/api/admin/*`, `/api/reception/*` and
  `/api/therapist/*` route calls a role guard (`requireAdmin` /
  `requireReception` / `requireTherapist`); consultant routes are scoped to
  the caller's own `therapistId` and re-check row ownership before any
  mutation (no IDOR across consultants). The reception desk is a verified
  strict subset of admin (`src/server/domain/receptionScope.ts`).
- **Data minimisation** — responses to unauthenticated callers go through an
  allow-list serialiser (`src/server/serializers/publicBooking.ts`); the
  public booking and cancellation endpoints never echo internal fields
  (`commissionBps`, encrypted `notes`, linked account ids, raw foreign
  keys). The encrypted notes blob is stripped from every list payload and
  decrypted only in single-record detail routes.
- **Abuse resistance** — booking, payment-status/retry, internship and
  **login** endpoints are rate-limited per IP; login also returns a uniform
  "invalid email or password" (no user/role enumeration). The webhook sink
  validates the provider signature and deduplicates on `(provider,
  externalId)`. All SQL goes through Prisma's parameterised client (the two
  `FOR UPDATE` row locks use tagged-template parameters, not string
  interpolation).
- **Transport & browser hardening** — every response carries CSP
  (`frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`), `X-Frame-Options: SAMEORIGIN`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`
  and HSTS (see `next.config.mjs`). Uploaded resumes are served
  `Content-Disposition: attachment` with `nosniff` so an attacker-controlled
  MIME type can't be rendered as active content.

**Operational requirements.** In production you **must** set
`NEXTAUTH_SECRET` and `ENCRYPTION_KEY` (32-byte hex) — the app fails closed
without them. The per-IP rate limiter is in-memory and per-instance: it
stops single-source brute-forcing but distributed attacks still warrant an
edge/WAF rate limit or account lockout, and the middleware performs an
edge-safe token *decode* for redirects while the API layer remains the
authoritative signature check.

## ⚙️ Local Setup Instructions

Follow these steps to run the clinic platform locally:

### 1. Install Dependencies

Run the package installation using the `--legacy-peer-deps` flag:

```bash
npm install --legacy-peer-deps
```

### 2. Configure Environment Variables

Create `.env` with your PostgreSQL connection and secrets:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/braintea"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/braintea"
NEXTAUTH_SECRET="change-me"
ENCRYPTION_KEY="<32-byte hex key>"
RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="The Brain Tea <appointments@thebraintea.co.in>"
GOOGLE_CLIENT_ID="...apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="..."
CRON_SECRET="<long random secret>"
APP_BASE_URL="http://localhost:3000"
```

Enable Google Calendar API in the Google Cloud project and register
`<APP_BASE_URL>/api/google-calendar/callback` as its authorised redirect URI.
Each consultant then connects their own Google account once from their portal;
their encrypted refresh token is stored separately, and confirmed appointments
create events and unique Meet links in that consultant's calendar. Gmail inbox
access is not requested or needed. Verify the sending domain in Resend before
using `RESEND_FROM_EMAIL`. The one-time appointment reminder and payment
reconciliation jobs use `APP_BASE_URL` and `CRON_SECRET`.

Generate a secure 32-byte hex encryption key for protecting notes at rest:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Initialize and Seed the Database

Synchronize the Prisma models and populate a realistic 90-day operating history (consultants, bookings, ledger entries, payouts):

```bash
npx prisma db push
node prisma/seed.js
```

For a compact, remote-database-friendly dataset (about 20–30 bookings), use:

```bash
npm run db:seed:small
```

For a 90-day operational history with the updated admin and Madhumati login
emails, use:

```bash
npm run db:seed:90-days
```

For a real fresh start before launch—only admin, reception, Madhumati, her
availability, and the four active services—use the destructive command:

```bash
npm run db:seed:fresh
```

For an existing database, update the requested admin and Madhumati login
addresses without changing passwords by running `node prisma/update-login-emails.js`.

### 4. Start Local Server

Launch the Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 5. Run Tests

```bash
npm test
```

Domain unit tests always run; the integration suite uses the database from `DATABASE_URL`.

---

## 🔒 Demo Portal Credentials

To test the secure dashboards, log in using the following accounts:

### Admin Portal

- **URL**: `/admin/login`
- **Email**: `admin@thebraintea.co.in`
- **Password**: `AdminPass123!`

### Reception Desk

There is no separate reception login page. Sign in at `/admin/login` with the receptionist credentials below — the same portal accepts both ADMIN and RECEPTIONIST accounts and redirects each to its own dashboard by role.

- **URL**: `/admin/login`
- **Email**: `reception@thebraintea.com`
- **Password**: `ReceptionPass123!`

### Therapist Portal

- **URL**: `/therapist/login`
- **Email**: `psychologist.madhumati@gmail.com` (Madhumati Dhumak) OR `rohan@thebraintea.com` (Dr. Rohan Gupta)
- **Password**: `DrMadhumati123!` OR `DrRohan123!`

---

## 🧾 Reception Desk (`/reception`)

A sub-admin panel for front-desk staff, themed identically to the admin console (same tokens and primitives from `src/components/admin/ui.tsx`). Role `RECEPTIONIST`, guarded by the middleware and by `requireReception` on every `/api/reception/*` route; an `ADMIN` session may also open it, since ADMIN already outranks everything behind that guard.

There is no `/reception/login` page. `/admin/login` is the single entry point for both roles — `POST /api/auth/login` accepts either an ADMIN or a RECEPTIONIST account there and picks the redirect (`/admin` or `/reception`) from the account's actual role, never from anything the client sends. Visiting `/reception/*` unauthenticated redirects to `/admin/login` too, so entering the receptionist's email and password on the admin login form is the only way into the desk.

| Screen | What the desk can do |
| --- | --- |
| Front Desk | Today's sheet, confirmations owed, live payment holds, collected today, fees outstanding |
| Appointments | Schedule, search/filter, confirm, complete, no-show, cancel, reschedule |
| Confirmations | Work queues (awaiting confirmation / payment holds / fees to collect / today / next 7 days) with inline confirm + mark-paid |
| Payments | Read-only charge & refund record with collection totals |
| Clients | Register, search, and correct client records; per-client history and balance |

**Withheld from the desk by design**, and enforced server-side rather than only hidden in the UI:

- **Refund execution** — the desk can raise a refund request (`→ REFUND_PENDING`); approving or rejecting it is an admin action. `src/server/domain/receptionScope.ts` narrows the booking state machine and is unit-tested to be a strict subset of it.
- **Clinical notes** — never selected by any reception query, so encrypted notes cannot reach the desk.
- **Client erasure** — a GDPR/IT-Act deletion destroys booking history; it stays in `/api/admin/clients`.
- **Money internals** — commission rates, platform share, consultant payouts and settings are absent from every reception payload.

Fees collected in person are posted through `recordManualPayment`, which routes them via the `manual` provider and the same CAS-gated `recordChargeSuccess` path as a gateway payment — so revenue, commission and invoice numbering stay correct and idempotent.

---

## 💸 Payment Gateway Integration

Online payments run through the provider-agnostic layer in `src/server/payments`. Two adapters ship:

- `manual` — fees collected out-of-band (cash/UPI at the clinic), verified by staff against a reference.
- `phonepe` — PhonePe PG v2 Standard Checkout: OAuth token cache, hosted checkout, signed webhooks, order/refund status polling.

Select one with `PAYMENT_PROVIDER=phonepe` (default `manual`). PhonePe additionally needs `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, `PHONEPE_CLIENT_VERSION`, `PHONEPE_ENV`, `PHONEPE_WEBHOOK_USERNAME`, `PHONEPE_WEBHOOK_PASSWORD` and `APP_BASE_URL`.

**How gateway state reaches the database.** A payment is confirmed by exactly one of three racing sources, all funnelling into the CAS-gated `recordChargeSuccess` / `recordRefundSuccess`:

1. **Webhook** → `POST /api/webhooks/<provider>`; signature validated in the adapter, deduped on `WebhookEvent(provider, externalId)`.
2. **Status poll** — the payer's redirect back from checkout triggers an authoritative server-to-server order-status check; the redirect itself is never trusted.
3. **Reconciliation sweep** — `POST /api/cron/reconcile-payments` (Bearer `CRON_SECRET`) polls stale charges/refunds, closes anything unresolved for 48h, and releases expired reservations. This is what makes webhook delivery non-load-bearing.

Amounts reported by the provider are compared against the stored record on both the webhook and poll paths; a mismatch is audited (`payment.amount_mismatch`) and refuses to confirm.

To add another gateway: implement `PaymentProvider` (`src/server/payments/types.ts`), register it in `registry.ts`, set `PAYMENT_PROVIDER`, and point its webhooks at `/api/webhooks/<name>`. Booking, revenue, commission and payout logic require **no changes**.

---

## 📱 Twilio WhatsApp Integration

1. Go to your **Twilio Console** and retrieve `ACCOUNT_SID` and `AUTH_TOKEN`.
2. Navigate to **Messaging -> Try it Out -> Send a WhatsApp Message** to configure your Twilio Sandbox.
3. Update `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_WHATSAPP_FROM` inside `.env`.
4. The system automatically triggers WhatsApp reminders 24 hours and 1 hour prior to scheduled appointments.

---

## 🚀 Deployment Guide

### Vercel Deployment (Preferred)

1. Commit your changes and push them to a Git repository (GitHub/GitLab).
2. Go to [Vercel](https://vercel.com) and click **Add New Project**.
3. Import your clinic repository.
4. Add all environment variables from `.env` inside the Vercel **Environment Variables** panel.
5. In **Prisma Build Command**, make sure your build script runs `npx prisma generate` before compilation. (Your `package.json` script can be configured as `"build": "prisma generate && next build"`).
6. Click **Deploy**.
