# StudBite — Eat Together. Save Together.

**StudBite** (powered by the **CampusBite Network**) is a full-stack, college-verified campus food and grocery demand-pooling ecosystem built with Next.js, TypeScript, Tailwind CSS, Supabase, Gemini AI (`@google/genai`), and a backend Swiggy MCP adapter.

## Modules

1. **CampusBite Network (`/campus`)** — Live college-verified demand bubbles matching students by college, hostel/campus zone, restaurant, and ordering window. Each student retains independent item selection and individual checkout.
2. **MealMatch (`/mealmatch`)** — Deterministic cost calculator (food + delivery + platform + packaging + tax − discount) and Value-for-Money scoring ($0.30A + 0.25P + 0.20T + 0.15R + 0.10D$) paired with Gemini explanations.
3. **Smart Hostel Pantry (`/pantry`)** — Shared roommate pantry stock, low-stock alerts, Instamart catalog discovery, cook-vs-order comparisons, and coordinated Food + Instamart windows (with strictly separate Food and Instamart carts).
4. **MoneyMap (`/moneymap`)** — Daily/weekly/monthly spend breakdown, Food vs. Grocery, Individual vs. Group split, budget alerts, and separate verified vs. estimated savings.
5. **AI Assistant (`/assistant`)** — Conversational assistant grounded in live user budget, pantry inventory, and active campus bubbles.
6. **Campus Intelligence (`/admin`)** — Anonymized zone-level demand heatmap and Swiggy MCP OAuth 2.1 PKCE diagnostics.

## Getting Started

```bash
npm install
npm run test
npm run typecheck
npm run build
npm run dev
```

Copy `.env.example` to `.env.local` and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, and `SWIGGY_MCP_CLIENT_ID` to switch from **Demo Mode** to **Live Supabase / Gemini / Swiggy MCP**.

Apply database migrations in `supabase/migrations/` (`001_initial_schema.sql`, `002_rls_and_realtime.sql`, `003_seed_demo.sql`) to your Supabase PostgreSQL instance.
