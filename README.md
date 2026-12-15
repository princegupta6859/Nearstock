# NearStock — Hyperlocal Product Discovery Platform

> **Find it before you visit.** Connect with nearby stores, compare product availability, and contact sellers directly.

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- Supabase account (free tier works)

### 1. Clone & Install

```bash
git clone <your-repo>
cd neartstock
pnpm install
```

### 2. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run migrations in order:
   ```
   supabase/migrations/00001_initial_schema.sql
   supabase/migrations/00002_realtime_and_storage.sql
   supabase/migrations/00003_request_matching_trigger.sql
   supabase/migrations/00004_contact_clicks_rpc.sql
   ```
3. Go to **Storage** and verify buckets exist:
   - `request-images` (public)
   - `seller-logos` (public)
   - `store-images` (public)
   - `verification-docs` (private)
4. Go to **Replication** → **Realtime** and enable for:
   - `product_requests`
   - `request_recipients`
   - `seller_responses`
   - `notifications`
5. Enable **pg_cron** extension and schedule expiry job:
   ```sql
   SELECT cron.schedule(
     'expire-stale-requests',
     '* * * * *',
     $$select public.expire_stale_requests();$$
   );
   ```

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
# Edit .env.local with your values
```

Required:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL from Settings > API
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Anon key from Settings > API
- `SUPABASE_SERVICE_ROLE_KEY` — Service role key (server-only)

### 4. Create Admin User

1. Start dev server: `pnpm dev`
2. Register at `/register?type=buyer` with your email
3. In Supabase SQL Editor, promote to admin:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'your@email.com';
   ```

### 5. Run Locally

```bash
pnpm dev
```

Visit `http://localhost:3000`

---

## 📦 Deployment (Vercel)

### Automatic (Recommended)

1. Push to GitHub/GitLab/Bitbucket
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables from `.env.example`
4. Deploy

### Manual

```bash
# Build
pnpm build

# Preview
pnpm start
```

---

## 🏗 Architecture Overview

```
src/
├── app/                    # Next.js App Router pages
│   ├── (public)/           # Marketing pages
│   ├── (buyer)/            # Buyer dashboard & flows
│   ├── (seller)/           # Seller dashboard & flows
│   ├── (admin)/            # Admin panel
│   └── api/                # API routes
├── components/
│   ├── ui/                 # Reusable UI primitives (Radix + Tailwind)
│   ├── layout/             # Navigation, Footer, DashboardLayout
│   ├── marketing/          # Hero, sections for landing page
│   ├── requests/           # Request-specific components
│   ├── location/           # Map picker (Leaflet)
│   └── notifications/      # Notification centre
├── hooks/                  # React hooks (useAuth)
├── lib/
│   ├── api.ts              # Client-side Supabase queries
│   ├── supabase/           # Supabase client/server helpers
│   ├── types.ts            # TypeScript types
│   └── utils.ts            # Formatters, constants, helpers
├── middleware.ts           # Auth & role protection
└── globals.css             # Design system (Tailwind)
```

---

## 🗄 Database Schema

Key tables (see `supabase/migrations/00001_initial_schema.sql`):

| Table | Purpose |
|-------|---------|
| `profiles` | User accounts (buyers, sellers, admins) |
| `seller_businesses` | Shop details, verification, location |
| `categories` | Product categories (admin-managed) |
| `seller_categories` | Many-to-many seller ↔ category |
| `service_areas` | Seller service radius |
| `product_requests` | Buyer requests |
| `request_recipients` | Which sellers received which request |
| `seller_responses` | Seller offers (exact/alternative) |
| `notifications` | In-app notification centre |
| `admin_settings` | Platform configuration |
| `audit_logs` | Admin action trail |

---

## 🔐 Role-Based Access Control

| Route | Buyer | Seller | Admin |
|-------|-------|--------|-------|
| `/buyer/*` | ✅ | ❌ | ✅ |
| `/seller/*` | ❌ | ✅ | ✅ |
| `/admin/*` | ❌ | ❌ | ✅ |

Enforced in `middleware.ts` and Supabase RLS policies.

---

## 🎨 Design System

**Colors (Light theme only):**
- Primary: `#C96B45` (Terracotta)
- Background: `#FAF6EF` (Warm cream)
- Cards: `#FFFFFF`
- Headings: `#342A25` (Dark brown)
- Muted: `#8B817A`
- Success: `#557A60`
- Warning: `#D69A42`
- Error: `#C44F4F`

**Typography:**
- Headings: Manrope
- Body: Inter

**Components:** Built on Radix UI primitives, styled with Tailwind CSS, animated with Framer Motion.

---

## 🌍 Launch Configuration

**Initial launch:** Greater Noida, Uttar Pradesh, India
**Launch category:** Hardware & Plumbing (pre-seeded)

Admin can activate more categories via `/admin/categories`:
- Electrical
- Automobile Parts
- Industrial Supplies
- Tools & Machinery
- Construction Materials

---

## ⚡ Key Features

### For Buyers
- Multi-step request form with image upload
- Interactive map location picker (Leaflet + OpenStreetMap)
- Radius selection (5/10/15 km or city-wide)
- Offer comparison (price, distance, quantity, brand)
- Direct call/WhatsApp to sellers
- Real-time response notifications

### For Sellers
- Business profile with hours, logo, photos
- Category selection & service radius
- Incoming requests filtered by category/area
- Three response actions: Offer / Alternative / Reject
- Analytics dashboard (requests, response rate, category breakdown)
- Contact click tracking

### For Admins
- Seller verification workflow
- Category management (activate/deactivate)
- Request monitoring
- Platform settings (expiry time, radius options, auto-approval)
- Real-time platform overview with charts

---

## 🔄 Request Lifecycle

```
submitted
    │
    ▼ (match sellers via category + radius)
sent_to_sellers
    │
    ├──▶ seller responds ──▶ responding ──▶ offers_received
    │           │
    │           └──▶ buyer sees offers, contacts seller
    │
    ├──▶ no response after expiry ──▶ no_response
    │
    └──▶ buyer cancels ──▶ cancelled

All terminal states: expired, cancelled, no_response
```

---

## 🛠 Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS + Radix UI
- **Animation:** Framer Motion
- **Database:** PostgreSQL (Supabase)
- **Auth:** Supabase Auth
- **Realtime:** Supabase Realtime (Postgres Changes)
- **Maps:** Leaflet + OpenStreetMap
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod
- **Notifications:** Sonner

---

## 📝 Development Notes

### Adding a New Category

1. Go to `/admin/categories` → "Add category"
2. Or run SQL:
   ```sql
   INSERT INTO categories (name, slug, description, icon, is_active, is_launch_category, sort_order)
   VALUES ('New Category', 'new-category', 'Description', 'IconName', true, false, 7);
   ```

### Changing Request Expiry

Go to `/admin/settings` or:
```sql
UPDATE admin_settings SET setting_value = '45' WHERE setting_key = 'request_expiry_minutes';
```

### Demo Mode

If Supabase isn't configured, the app shows skeleton loaders and empty states — no mock data is presented as real.

---

## 📄 License

MIT — feel free to use for your own projects.

---

## 🤝 Contributing

Issues and PRs welcome! Please read the architecture overview before making significant changes.

---

## 📞 Support

For questions about NearStock:
- Email: hello@neartstock.com
- Documentation: This README + inline code comments