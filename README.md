# SalonBook — Salon Appointment Booking Platform

SalonBook is a role-based salon appointment booking application where customers can browse salon services, book appointments, and pay for confirmed appointments through Stripe. Salon administrators can manage services, appointments, customers, and payment records from a dedicated dashboard.

## Live Website

- **Client:** https://salon-kappa-six.vercel.app
- **Server API:** https://salon-server-lemon.vercel.app

## Repositories

- **Client repository:** https://github.com/omishil/salon-assignment-9
- **Server repository:** https://github.com/omishil/salon-server-side-

## Important Features

### Customer

- Browse active salon services without signing in
- Search services by name
- Filter services by category
- Sort services by price and duration
- View service details
- Submit appointment requests with a date, time slot, and optional message
- View appointment status and payment status
- Cancel pending appointment requests
- Pay for confirmed appointments with Stripe Checkout
- View appointment and payment history
- Update profile name, phone number, and profile image

### Admin

- Secure admin dashboard with role-based access
- Overview statistics for customers, services, appointments, and payments
- Add, update, activate/deactivate, and delete salon services (service images uploaded via ImgBB)
- View all appointment requests with customer details
- Confirm pending appointments
- Cancel pending or confirmed appointments
- View registered customers
- Block and unblock customers
- View Stripe payment transactions
- Update admin profile

### Authentication and Security

- Better Auth email/password authentication and Google sign in/sign up
- Password policy for email sign up: minimum 6 characters with at least one uppercase and one lowercase letter
- Role-based redirect after sign in/registration
- Role-based route protection for customer and admin dashboards
- Blocked users cannot access protected features
- Server-side role verification on protected Express APIs
- Sensitive configuration is stored in environment variables
- Stripe webhook signature verification and idempotent transaction updates

## Technology Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, TypeScript, Tailwind CSS, Radix UI, Lucide icons, Sonner
- **Authentication:** Better Auth
- **Database:** MongoDB
- **Payments:** Stripe Checkout and Stripe Webhooks
- **Image Hosting:** ImgBB (service image uploads via server API)
- **API:** Express.js REST API (separate repository)

## Installation

```bash
git clone https://github.com/omishil/salon-assignment-9.git
cd salon-assignment-9
npm install
```

Create a `.env` file in the project root. See [Required Environment Variables](#required-environment-variables).

## How to Run the Project Locally

1. Start the SalonBook server from the server repository:

```bash
cd salon-server-side-
npm install
npm run dev
```

The server runs on `http://localhost:5000` by default.

2. Start the Next.js client:

```bash
cd salon-assignment-9
npm run dev
```

3. Open `http://localhost:3000`.

4. For local Stripe webhook testing, run the Stripe CLI from a separate terminal:

```bash
stripe listen --forward-to localhost:5000/stripe/webhook
```

Copy the webhook signing secret printed by the Stripe CLI into the server `.env` as `STRIPE_WEBHOOK_SECRET`, then restart the server.

## Required Environment Variables

Only variable names are listed here. Never commit real values.

| Variable | Purpose |
| --- | --- |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth |
| `BETTER_AUTH_URL` | Public URL of the client application |
| `BETTER_AUTH_DB` | MongoDB connection string used by Better Auth and profile data |
| `MONGODB_DB` | MongoDB database name (optional, defaults to `salonbook`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for Google sign in/up |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret for Google sign in/up |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_SECRET_KEY` | Stripe secret key used for Checkout session creation |
| `SALON_API_URL` | Base URL of the Express server API (server-side) |
| `NEXT_PUBLIC_SALON_API_URL` | Base URL of the Express server API (client-side image uploads) |
| `STRIPE_CURRENCY` | Currency used for Stripe Checkout (optional, defaults to `usd`) |

The server repository requires its own environment variables, including `MONGODB_USER`, `MONGODB_PASS`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET`.

## Stripe Webhook

The Express server exposes `POST /stripe/webhook`. The Stripe Dashboard endpoint should subscribe to:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`

The webhook verifies the Stripe signature using `STRIPE_WEBHOOK_SECRET` and is the **single writer** of payment state: it creates the transaction record and marks the confirmed appointment as paid. `POST /payments` is read-only and never changes payment status. `checkout.session.expired` records abandoned checkouts without changing the appointment, so the customer can start a new checkout. Checkout amounts are read from the appointment record, never from the browser.

## Project Structure

```text
src/
  app/                  Next.js pages and server routes
  components/           Shared UI and dashboard components
  lib/                  Authentication, API, Stripe, and data helpers
  proxy.js              Route protection for private pages
```

## Admin Evaluation

A pre-created admin account is used for evaluation. The admin email and password are provided separately in the assignment submission.
