# StudBite

**Eat Together. Save Together.**

StudBite is a campus food and grocery coordination platform for college students. It combines demand pooling, transparent meal cost calculations, a shared hostel pantry, personal spending analytics, and AI-assisted recommendations in one responsive Next.js application.

The project is designed to run immediately in demo mode with seeded campus data. It can also be connected to Supabase for authentication, persisted data, row-level security, and realtime updates, with optional Gemini AI and Swiggy MCP integrations.

## Product Trailer

[![Watch the StudBite Launch Trailer](public/trailer/studbite-trailer-preview.gif)](https://github.com/sejalpandey30/StudBite/raw/main/public/trailer/studbite-trailer.mp4)

> Click the preview above to watch or download the full **720p30 HD MP4 trailer with audio** ([`public/trailer/studbite-trailer.mp4`](public/trailer/studbite-trailer.mp4)).

## Why StudBite

Campus students often pay more for individual delivery orders and struggle to coordinate grocery restocking with roommates. StudBite organizes both problems around a student's college, hostel or campus zone, diet, hunger level, and budget.

- Pool compatible food demand without merging personal item selections or checkouts.
- Compare meals using total estimated cost, not only menu price.
- Coordinate shared pantry and Instamart demand while keeping grocery and food carts separate.
- Track food and grocery spending with separate verified and estimated savings.
- Use AI for explanations and guidance, with deterministic fallbacks so core flows remain usable without API keys.

## Features

### CampusBite Network

- College-scoped demand bubbles.
- Matching by restaurant, campus zone, meal period, and ordering window.
- Exact-zone, adjacent-zone, and same-campus recommendations.
- Individual item selection and checkout protection.
- Bubble joining, membership, threshold, ordering, and expiry states.

### MealMatch

- Budget and hunger-aware meal discovery.
- Itemized food, delivery, platform, packaging, tax, and discount calculations.
- Pooling-aware delivery fee estimates.
- Dietary filtering and taste matching.
- Value-for-Money score from affordability, portion size, taste, rating, and dietary fit.

The prototype score is:

`VFM = 30% affordability + 25% portion + 20% taste + 15% rating + 10% dietary fit`

### Smart Hostel Pantry

- Personal and roommate-shared pantry inventory.
- Low-stock thresholds and pantry notifications.
- Grocery request coordination.
- Cook-versus-order suggestions.
- Separate Food and Instamart cart estimates.

### MoneyMap

- Daily, weekly, and monthly spend summaries.
- Food versus grocery breakdown.
- Individual versus group spend breakdown.
- Budget alerts and remaining-budget calculations.
- Verified and estimated savings shown separately.
- Recent transaction and merchant/category views.

### AI Assistant

- Context-grounded answers based on the user's budget, pantry, and active campus bubbles.
- Gemini-powered responses when configured.
- Deterministic, context-aware fallback responses when Gemini is unavailable.

### Campus Intelligence

- Anonymized zone-level demand insights.
- Provider connection status and MCP OAuth diagnostics.
- Demand aggregation for campus planning.

## Demo Mode vs Live Mode

StudBite defaults to **demo mode** when Supabase public URL and anon key are not configured.

| Capability | Demo mode | Live mode |
| --- | --- | --- |
| Campus and catalog data | Seeded in-memory data | Supabase tables |
| Authentication | Profile demo sign-in | Supabase email OTP |
| Realtime updates | Local UI behavior | Supabase Realtime |
| AI explanations | Deterministic fallback | Gemini when `GEMINI_API_KEY` is set |
| Restaurant/catalog data | Simulated prototype adapter | Swiggy MCP when connected |
| Persistent user changes | Session/process memory | Supabase with RLS |

The `/api/health` endpoint reports the active environment configuration.

## Tech Stack

- **Framework:** Next.js 15 App Router
- **Language:** TypeScript
- **UI:** React 19, Tailwind CSS, Lucide icons
- **Charts:** Recharts
- **Database and auth:** Supabase, PostgreSQL
- **AI:** Google Gemini via `@google/genai`
- **Validation:** Zod
- **Testing:** Vitest
- **Linting:** ESLint
- **Deployment:** Vercel-ready, including scheduled bubble expiry

## Application Routes

| Route | Purpose |
| --- | --- |
| `/` | Product overview and entry point |
| `/dashboard` | Student home feed and workspace summary |
| `/campus` | Browse and join campus demand bubbles |
| `/campus/[bubbleId]` | Inspect an individual bubble |
| `/mealmatch` | Find budget-ranked meal options |
| `/pantry` | Manage pantry stock and coordinated grocery demand |
| `/moneymap` | Review spending, budgets, and savings |
| `/assistant` | Ask the context-grounded campus assistant |
| `/admin` | Review campus demand intelligence |
| `/register` | Configure profile, zone, diet, hunger, and budgets |
| `/login` | Sign in with a college email |

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- A Supabase project only if you want live authentication and persistence
- A Gemini API key only if you want AI-generated summaries
- Swiggy MCP credentials only if you want to enable provider connections

### Run locally

```bash
git clone https://github.com/sejalpandey30/StudBite.git
cd StudBite
npm ci
npm run dev
```

Open `http://localhost:3000`.

No environment variables are required for demo mode. The application seeds an example NIT campus, student profile, budget, pantry, catalog, and demand bubbles.

### Optional environment setup

Create a local environment file:

```bash
cp .env.example .env.local
```

Configure only the integrations you need.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Live data | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Live data | Browser-safe Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional/server workflows | Elevated server access; keep server-side only |
| `GEMINI_API_KEY` | Optional | Enable Gemini-generated explanations |
| `SWIGGY_MCP_CLIENT_ID` | Optional | Enable the Swiggy MCP connection flow |
| `SWIGGY_MCP_FOOD_URL` | Optional | Food MCP endpoint |
| `SWIGGY_MCP_INSTAMART_URL` | Optional | Instamart MCP endpoint |
| `SWIGGY_MCP_DINEOUT_URL` | Optional | Dineout MCP endpoint |
| `SWIGGY_MCP_REDIRECT_URI` | Optional | OAuth callback, default is localhost |
| `MCP_TOKEN_ENCRYPTION_KEY` | Recommended | AES-256-GCM MCP token vault key |
| `CRON_SECRET` | Recommended | Protect bubble-expiry cron endpoint |
| `NEXT_PUBLIC_APP_URL` | Optional | Public application URL |

Never expose `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `MCP_TOKEN_ENCRYPTION_KEY`, or `CRON_SECRET` to browser-side code.

## Supabase Setup

1. Create a Supabase project.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.
3. Apply each SQL migration in `supabase/migrations/` in numbered order:

```text
001_initial_schema.sql
002_rls_and_realtime.sql
003_seed_demo.sql
004_production_helpers.sql
```

Use the Supabase SQL Editor or run the files through your preferred PostgreSQL workflow. The migrations create colleges, campus zones, profiles, restaurants, menus, demand bubbles, pantry and grocery data, transactions, budgets, notifications, savings, MCP connections, indexes, RLS policies, Realtime publications, and scheduled-expiry helpers.

4. Enable Email OTP in Supabase Authentication.
5. Add this redirect URL to Supabase's allowed redirect URLs:

```text
http://localhost:3000/auth/callback
```

6. Add the deployed callback URL for production:

```text
https://your-domain/auth/callback
```

The app attempts to create a student profile after live sign-in using the user's email domain, and falls back to the demo workspace if no matching profile or college is available.

## Swiggy MCP

The included adapter is designed with a simulated prototype data source until an MCP connection is configured.

- Set `SWIGGY_MCP_CLIENT_ID` and the relevant MCP URLs to enable the connection flow.
- Set `MCP_TOKEN_ENCRYPTION_KEY` to a stable private value so encrypted provider tokens can be decrypted across deployments.
- Configure `SWIGGY_MCP_REDIRECT_URI` to match the OAuth callback URL.
- `GET /api/health` exposes provider status and environment mode without browser-side secrets.

The UI explicitly distinguishes prototype and live MCP data sources. Food and Instamart remain separate coordination and checkout flows.

## Database Architecture

The core data model includes:

- `colleges` and `campus_zones`
- `profiles` and `budgets`
- `restaurants` and `menu_cache`
- `demand_bubbles`, `bubble_members`, and `bubble_items`
- `pantries` and `pantry_items`
- `grocery_lists`
- `transactions` and `savings_records`
- `notifications`
- `mcp_connections`

Rows are protected with Supabase RLS. Campus data is scoped to the user's college, financial records and budgets are user-private, and MCP credentials are stored as server-managed encrypted values.

## API Overview

The Next.js route handlers provide the application data and actions:

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Profile | `GET/PATCH /api/profile` |
| MealMatch | `POST /api/mealmatch` |
| Campus bubbles | `GET/POST /api/bubbles`, `GET /api/bubbles/[bubbleId]`, `POST /api/bubbles/[bubbleId]/join` |
| Pantry | `GET/PATCH/POST /api/pantry`, `POST /api/pantry/coordinate` |
| Transactions | `GET/POST /api/transactions` |
| MoneyMap | `GET /api/moneymap` |
| Notifications | `GET/PATCH /api/notifications` |
| AI assistant | `POST /api/ai/assistant` |
| Campus insights | `GET /api/admin/insights` |
| Swiggy MCP | `GET /api/swiggy/status`, `GET /api/swiggy/connect`, `GET /api/swiggy/callback` |
| Bubble maintenance | `GET/POST /api/cron/expire-bubbles` |

The app also applies per-key in-memory rate limiting to selected API routes.

## Project Structure

```text
src/
  app/
    (auth)/                 Authentication pages
    api/                    Server route handlers
    campus/                 Campus network pages
    mealmatch/              Meal ranking interface
    pantry/                 Pantry and grocery coordination
    moneymap/               Spending dashboard
    assistant/              AI assistant interface
    admin/                  Campus intelligence
  components/
    layout/                 Application shell and navigation
    ui/                     Reusable UI components
  lib/
    ai/                     Gemini integration and fallbacks
    calculations/           MealMatch and MoneyMap engines
    data/                   Demo store and repository abstraction
    matching/               Demand and pantry coordination engines
    security/               Rate limiting and security helpers
    swiggy-mcp/             Provider adapter, OAuth, and token vault
    supabase/               Browser and server clients
  types/                    Shared application types
supabase/
  migrations/               PostgreSQL schema, RLS, seed, and helpers
public/
  images/                   Product and feature imagery
```

## Development Commands

```bash
npm run dev        # Start Next.js development server
npm run build      # Create an optimized production build
npm run start      # Start the production build
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript without emitting files
npm run test       # Run Vitest once
npm run test:watch # Run Vitest in watch mode
```

Before submitting a change, run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Testing

Vitest currently covers:

- Fee-inclusive MealMatch cost calculations.
- Value-for-Money weighted scoring.
- Pooling savings behavior.
- Same-college demand matching and zone ranking.
- Separate Food and Instamart coordination.
- Verified versus estimated savings.
- MoneyMap spending calculations.
- AES-256-GCM MCP token encryption.
- Sliding-window rate limiting.
- Simulated Swiggy MCP adapter behavior.

## Deployment

StudBite can be deployed directly to Vercel:

1. Import the GitHub repository into Vercel.
2. Configure the required environment variables in the Vercel project settings.
3. Set a stable `MCP_TOKEN_ENCRYPTION_KEY` and `CRON_SECRET`.
4. Add the production `/auth/callback` URL to Supabase's redirect allowlist.
5. Deploy the project.

`vercel.json` schedules `/api/cron/expire-bubbles` every five minutes. Protect that route with `CRON_SECRET` in live deployments. Supabase migrations must be applied before enabling the live repository mode.

## Security Notes

- Live Supabase tables use row-level security policies.
- Transactions, budgets, savings, notifications, and MCP connections are owner-private.
- Demand bubbles and campus zones are constrained to the student's college.
- Provider tokens are encrypted with AES-256-GCM.
- API routes validate structured inputs and use rate limiting where configured.
- Secrets belong only in server or deployment environment configuration.

## Contributing

1. Create a focused branch from `main`.
2. Keep changes scoped to one feature or bug.
3. Reuse the existing repository and deterministic engine patterns.
4. Add or update Vitest coverage for behavioral changes.
5. Run lint, typecheck, tests, and a production build before opening a pull request.

## License

No license has been declared for this repository. Copyright remains with the repository owner unless a license is added.
