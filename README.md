<p align="center">
  <img src="assets/logo.svg" alt="LoyaltyPoint Agent Logo" width="96" height="96" />
</p>

<h1 align="center">LoyaltyPoint Agent — Full-Stack Loyalty Platform</h1>

<p align="center">
  A full-stack <strong>Loyalty &amp; Digital Reward Management Platform</strong> across <strong>REST API</strong>, <strong>Web Admin Console &amp; Customer Portal</strong>, and <strong>Expo Mobile App</strong> featuring a 4-tier progression engine, race-safe atomic redemptions, automatic voucher codes, and live analytics.
</p>

<p align="center">
  <a href="https://loyalty-point-agent.vercel.app"><strong>Live Web Demo</strong></a> ·
  <a href="https://loyalty-point-agent-api.vercel.app/api/docs"><strong>Swagger API Docs</strong></a> ·
  <a href="https://loyalty-point-agent-api.vercel.app/api/health"><strong>API Health</strong></a>
</p>

---

## Overview

**LoyaltyPoint Agent** enables businesses to reward customers with points and fulfill digital rewards—including **Pulsa**, **Data Packages**, **E-Wallet Top-ups**, and **Merchant Vouchers**—from a single unified architecture.

Administrators manage members, award points with tier multipliers, monitor low-stock inventory, analyze 14-day point velocity, and export immutable audit logs, while customers track their tier progression and redeem rewards with instant fulfillment voucher codes on both Web and Mobile.

## The 4 Loyalty Tiers

| Tier | Lifetime Points | Multiplier | Member Perks |
| :--- | :--- | :--- | :--- |
| `BRONZE` | **0+** pts | `1.0x` | Standard reward catalog access across Pulsa, Data, E-Wallet, and Vouchers |
| `SILVER` | **2,500+** pts | `1.15x` | Bonus point earning rate, Silver-tier voucher access, and priority redemption |
| `GOLD` | **10,000+** pts | `1.3x` | High bonus earning rate, Gold exclusive rewards, and dedicated support channel |
| `PLATINUM` | **25,000+** pts | `1.5x` | Maximum earning multiplier, VIP Platinum rewards, and zero redemption fees |

## Key Features

- **4-Tier Automatic Progression Engine:** Members automatically level up based on `lifetimePoints` earned so spending points never downgrades their tier, while tier-gated rewards unlock exclusive perks.
- **Race-Safe Atomic Redemptions:** Conditional stock and balance checks run inside Prisma `$transaction` blocks to prevent overselling and double-spending under concurrent requests, issuing unique prefixed voucher codes (`LPA-PLS-*`, `LPA-DAT-*`, `LPA-VCH-*`, `LPA-EWL-*`) with immutable `balanceAfter` snapshots.
- **Web Admin Console (`/dashboard`, `/users`, `/inventory`, `/transactions`, `/settings`):** Live KPI cards, 14-day Earned vs. Redeemed AreaChart, Tier Distribution bar chart, member point award modal with multiplier preview, full reward inventory CRUD with `+10 Stock` quick restock, and RFC-4180 CSV ledger export.
- **Web Customer Portal (`/portal`) & Mobile App (`mobile/`):** Animated tier-styled membership card, filterable reward catalog with affordability and tier-lock indicators, phone/e-wallet destination capture, instant digital voucher receipt, and personal transaction history.
- **Production Security & RBAC:** JWT authentication with `protect` and `requireAdmin` middleware (public registration strictly enforces `CUSTOMER` role with a `+250 pts` welcome bonus), Helmet security headers, auth rate-limiting, and centralized Prisma error mapping.
- **Instant 1-Click Demo & OpenAPI Docs:** Built-in 1-click **Admin Console** and **Customer Portal** demo login cards on the landing page, plus interactive **Swagger UI** documentation served at `/api/docs`.

---

## Requirements

- **Node.js 20+** and `npm`
- **PostgreSQL 16+** — via **Docker Compose** (local 1-command setup) or **Supabase** (cloud PostgreSQL with automatic TLS handling)

---

## Installation

1. **Clone this repository:**

   ```bash
   git clone https://github.com/LuckDay21/loyalty-point-agent.git
   cd loyalty-point-agent
   ```

2. **Start PostgreSQL locally (or configure your Supabase `DATABASE_URL` in `backend/.env`):**

   ```bash
   docker compose up -d
   ```

3. **Install dependencies, push schema, and seed demo data for the Backend API:**

   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run db:push
   npm run db:seed
   npm run dev
   ```

4. **Install and start the Web App (Admin Console + Customer Portal):**

   ```bash
   cd ../frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```

5. **Install and start the Mobile App (Expo — optional):**

   ```bash
   cd ../mobile
   cp .env.example .env
   npm install
   npx expo start
   ```

---

## Usage

### Live Demo & Credentials
Open **[https://loyalty-point-agent.vercel.app](https://loyalty-point-agent.vercel.app)** (or `http://localhost:3000` locally) and click either **1-Click Demo Access** card, or sign in manually:

| Role | Email | Password | Starting State |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@loyalty.com` | `admin123` | Full Admin Console, Analytics, CRUD, Point Awards & CSV Export |
| **Customer** | `customer@loyalty.com` | `customer123` | Gold Tier Member with `8,450 pts` ready for instant redemptions |

### Web Admin Console & Customer Portal
- **Admin Console:** Monitor KPIs & 14-day point velocity on `/dashboard`, award/deduct points on `/users`, create or restock rewards on `/inventory`, audit & export CSV logs on `/transactions`, and view tier rules & API health on `/settings`.
- **Customer Portal:** Switch to `/portal` (or sign in as a customer) to browse categories, redeem Pulsa/Data/E-Wallet/Vouchers, copy generated `LPA-*` voucher codes, and inspect personal transaction history.

### Interactive API Docs (Swagger)
Explore and test every REST endpoint directly via Swagger UI:
- **Production:** [https://loyalty-point-agent-api.vercel.app/api/docs](https://loyalty-point-agent-api.vercel.app/api/docs)
- **Local:** `http://localhost:5001/api/docs`

---

## Development & Testing

Run the automated backend unit and integration test suite (`node:test` + `supertest`) covering tier calculation, RBAC protection, point awarding, atomic redemptions, analytics, and CSV export:

```bash
cd backend
npm test
```

Verify the Next.js production build:

```bash
cd frontend
npm run build
```

### Repository Structure

```text
loyalty-point-agent/
├── assets/
│   └── logo.svg                    # Project brand emblem
├── docker-compose.yml              # 1-command local PostgreSQL 16 container
├── backend/                        # Express 5 + Prisma 7 REST API (Vercel serverless ready)
│   ├── api/index.js                # Vercel serverless entrypoint
│   ├── prisma/
│   │   ├── schema.prisma           # User, Reward, Transaction & MemberTier schema
│   │   └── seed.js                 # Idempotent demo data & 14-day history seeder
│   ├── src/
│   │   ├── app.js                  # Express app, Helmet, CORS, rate-limit & Swagger UI
│   │   ├── server.js               # Local HTTP server with graceful shutdown
│   │   ├── controllers/            # auth, reward, user, transaction, analytics
│   │   ├── middlewares/            # JWT protect, requireAdmin RBAC, error handler
│   │   ├── routes/                 # REST route definitions
│   │   ├── docs/openapi.js         # OpenAPI 3.0 specification
│   │   └── utils/                  # Prisma PG adapter (Supabase/local TLS), tier engine
│   └── tests/api.test.js           # Automated unit & integration tests
├── frontend/                       # Next.js 16 + Tailwind v4 Admin Console & Customer Portal
│   └── src/
│       ├── components/             # AdminLayout, Sidebar, GlassCard, Badges, Toasts
│       ├── data/store.js           # Zustand auth & notification stores
│       ├── utils/api.js            # Axios client & currency/date formatters
│       └── pages/                  # index, dashboard, users, inventory, transactions, settings, portal
└── mobile/                         # Expo 54 + React Native Customer App
    ├── App.js                      # Dark-theme Bottom Tab Navigator & Auth flow
    └── src/
        ├── data/AuthContext.jsx    # AsyncStorage-backed auth state
        ├── utils/api.js            # Fetch REST client
        └── pages/                  # Login, Home, Rewards, History, Profile
```

---

## License

MIT © [LuckDay21](https://github.com/LuckDay21)
