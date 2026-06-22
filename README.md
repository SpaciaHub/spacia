# Spacia

**Student-housing marketplace for Nigerian universities.** Browse verified rooms around your school, take a 360° virtual tour, and reserve a space with an escrowed deposit — all from your phone.

🔗 **Live:** [spacia.life](https://spacia.life)

---

## What it does

Finding off-campus housing in Nigeria usually means relying on agents, paying to view rooms that don't match their photos, and sending deposits with no protection. Spacia fixes that with three ideas:

- **Proof-backed listings.** Landlords upload photos and an optional 360° tour, then tick a *room-proof checklist* (bedroom, bathroom, kitchen, water source, power setup). An AI proof check scores how well the media backs up the claims before a listing can go live.
- **"Secure this space" escrow.** A student can take a room off the market by paying a deposit (a small percentage of rent) into escrow via Paystack. The landlord is paid out only after move-in is confirmed; if the deal falls through, the deposit is refunded.
- **School-first discovery.** Search by university and the gate/area you want to live near, filtered by the things students actually care about — rent, distance, water, power, security.

## Features

- 🔍 Search & filter listings by university, area, price, and amenities
- 🏠 Rich listing pages with photo galleries and embedded 360° virtual tours
- 🤖 AI proof scoring of listing media against declared room features
- 💳 Deposit escrow, move-in confirmation, refunds, and landlord payouts (Paystack)
- 👤 Auth, email verification, and identity verification flows
- 💬 In-app messaging between students and landlords
- 📅 Viewing scheduling
- 🛠️ Admin console for verification, reports, and launch management
- 🌗 Light/dark theme with motion-rich, mobile-first UI

## Tech stack

**Frontend** — Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion · Photo Sphere Viewer (360° tours) · deployed on **Vercel**

**Backend** — Node.js · Express 5 · TypeScript · MongoDB (Mongoose) · JWT auth · deployed on **Railway**

**Integrations** — Paystack (payments, escrow, transfers) · Cloudinary (media) · Resend (transactional email)

## Project structure

```
spacia/
├─ src/
│  ├─ app/              # Next.js App Router (auth, main, admin route groups)
│  ├─ components/       # UI, listings, motion toolkit, landing
│  └─ context/          # Theme + auth context
├─ server/
│  └─ src/
│     ├─ controllers/   # listings, reservations, payouts, payments, auth, ...
│     ├─ models/        # Listing, User, Reservation, Payment, Review, ...
│     └─ routes/        # REST API routes
└─ public/              # static assets
```

## Running locally

> Requires Node 20+, a MongoDB instance, and accounts for Paystack, Cloudinary, and Resend.

**Frontend**

```bash
npm install
npm run dev            # http://localhost:3001
```

**Backend**

```bash
cd server
npm install
npm run dev            # Express API
```

Both apps read configuration from `.env` files (not committed). The frontend needs the API base URL; the server needs a Mongo URI plus Paystack, Cloudinary, and Resend credentials. See the controllers in `server/src` for the exact variables each integration reads.

## Status

Spacia is in active development ahead of a pilot launch in Lagos, with a national roadmap. Some flows run against test credentials in non-production environments.

---

Built by [@juwonsmith](https://github.com/juwonsmith).
