# NearStock Project Structure

```
neartstock/
├── .env.example              # Environment variable template
├── .eslintrc.json            # ESLint config
├── .gitignore                # Git ignore
├── next.config.js            # Next.js configuration
├── next-env.d.ts             # Next.js TypeScript declarations
├── package.json              # Dependencies & scripts
├── postcss.config.js         # PostCSS config
├── README.md                 # Project documentation
├── PROJECT_STRUCTURE.md      # This file
├── tailwind.config.ts        # Tailwind CSS with design system
├── tsconfig.json             # TypeScript config
│
├── public/                   # Static assets (empty - add favicon, og-image.jpg)
│
├── supabase/
│   └── migrations/
│       ├── 00001_initial_schema.sql      # Core schema, tables, RLS, triggers
│       ├── 00002_realtime_and_storage.sql # Realtime + storage buckets + cron
│       ├── 00003_request_matching_trigger.sql # Matching & notification triggers
│       └── 00004_contact_clicks_rpc.sql  # Contact tracking RPC
│
└── src/
    ├── app/
    │   ├── globals.css          # Global styles + design system
    │   ├── layout.tsx           # Root layout with providers
    │   ├── page.tsx             # Homepage
    │   ├── middleware.ts        # Auth & role protection
    │   │
    │   ├── (public)/
    │   │   ├── how-it-works/
    │   │   │   └── page.tsx
    │   │   ├── categories/
    │   │   │   └── page.tsx
    │   │   ├── for-sellers/
    │   │   │   └── page.tsx
    │   │   ├── about/
    │   │   │   └── page.tsx
    │   │   └── contact/
    │   │       └── page.tsx
    │   │
    │   ├── login/
    │   │   └── page.tsx
    │   ├── register/
    │   │   └── page.tsx
    │   ├── forgot-password/
    │   │   └── page.tsx
    │   ├── reset-password/
    │   │   └── page.tsx
    │   │
    │   ├── buyer/
    │   │   ├── layout.tsx
    │   │   ├── dashboard/
    │   │   │   └── page.tsx
    │   │   ├── new-request/
    │   │   │   └── page.tsx
    │   │   ├── requests/
    │   │   │   ├── page.tsx
    │   │   │   └── [id]/
    │   │   │       └── page.tsx
    │   │   ├── offers/
    │   │   │   └── page.tsx
    │   │   ├── profile/
    │   │   │   └── page.tsx
    │   │   └── notifications/
    │   │       └── page.tsx
    │   │
    │   ├── seller/
    │   │   ├── layout.tsx
    │   │   ├── dashboard/
    │   │   │   └── page.tsx
    │   │   ├── requests/
    │   │   │   ├── page.tsx
    │   │   │   └── [id]/
    │   │   │       └── page.tsx
    │   │   ├── offers/
    │   │   │   └── page.tsx
    │   │   ├── business-profile/
    │   │   │   └── page.tsx
    │   │   ├── products/
    │   │   │   └── page.tsx
    │   │   ├── analytics/
    │   │   │   └── page.tsx
    │   │   └── notifications/
    │   │       └── page.tsx
    │   │
    │   ├── admin/
    │   │   ├── layout.tsx
    │   │   ├── dashboard/
    │   │   │   └── page.tsx
    │   │   ├── users/
    │   │   │   └── page.tsx
    │   │   ├── sellers/
    │   │   │   └── page.tsx
    │   │   ├── categories/
    │   │   │   └── page.tsx
    │   │   ├── requests/
    │   │   │   └── page.tsx
    │   │   ├── reports/
    │   │   │   └── page.tsx
    │   │   └── settings/
    │   │       └── page.tsx
    │   │
    │   └── api/
    │       ├── auth/role/route.ts
    │       └── requests/rematch/route.ts
    │
    ├── components/
    │   ├── providers.tsx         # AuthProvider + Toaster
    │   │
    │   ├── ui/                   # Primitive UI components (Radix + Tailwind)
    │   │   ├── avatar.tsx
    │   │   ├── badge.tsx
    │   │   ├── button.tsx
    │   │   ├── card.tsx
    │   │   ├── dialog.tsx
    │   │   ├── dropdown-menu.tsx
    │   │   ├── input.tsx
    │   │   ├── label.tsx
    │   │   ├── select.tsx
    │   │   ├── separator.tsx
    │   │   ├── skeleton.tsx
    │   │   ├── tabs.tsx
    │   │   └── toast.tsx
    │   │
    │   ├── layout/
    │   │   ├── main-layout.tsx
    │   │   ├── dashboard-layout.tsx
    │   │   ├── navigation.tsx
    │   │   └── footer.tsx
    │   │
    │   ├── marketing/
    │   │   ├── hero.tsx
    │   │   └── sections.tsx      # ProblemSolution, HowItWorks, Categories, WhyNearStock, SellerAcquisition, Trust, FinalCTA
    │   │
    │   ├── requests/
    │   │   ├── image-uploader.tsx
    │   │   └── offer-card.tsx
    │   │
    │   ├── location/
    │   │   └── location-picker.tsx
    │   │
    │   └── notifications/
    │       └── notifications-view.tsx
    │
    ├── hooks/
    │   └── use-auth.tsx          # Auth context & hook
    │
    └── lib/
        ├── api.ts                # Client-side Supabase queries (buyer, seller, admin)
        ├── demo-data.ts          # Demo data for offline mode
        ├── supabase/
        │   ├── client.ts         # Browser client
        │   └── server.ts         # Server client (RSC/Server Actions)
        ├── types.ts              # Shared TypeScript types
        └── utils.ts              # Formatters, constants, helpers
```

## Key Routes Summary

| Route | Role | Purpose |
|-------|------|---------|
| `/` | Public | Homepage |
| `/how-it-works` | Public | How it works for buyers & sellers |
| `/categories` | Public | Browse categories |
| `/for-sellers` | Public | Seller landing page |
| `/about` | Public | About NearStock |
| `/contact` | Public | Contact form |
| `/login` | Public | Sign in |
| `/register` | Public | Register (buyer/seller) |
| `/forgot-password` | Public | Password reset request |
| `/reset-password` | Public | Set new password |
| `/buyer/dashboard` | Buyer | Overview, stats, recent |
| `/buyer/new-request` | Buyer | 3-step request form + map |
| `/buyer/requests` | Buyer | All requests with filters |
| `/buyer/requests/[id]` | Buyer | Request detail + offer comparison |
| `/buyer/offers` | Buyer | All offers across requests |
| `/buyer/profile` | Buyer | Edit profile, change password |
| `/buyer/notifications` | Buyer | In-app notification centre |
| `/seller/dashboard` | Seller | Overview, stats, chart, urgent |
| `/seller/requests` | Seller | Incoming requests with filters |
| `/seller/requests/[id]` | Seller | Respond: Offer / Alternative / Reject |
| `/seller/offers` | Seller | All submitted responses |
| `/seller/business-profile` | Seller | Full shop profile + categories + hours + images |
| `/seller/products` | Seller | Optional product catalog |
| `/seller/analytics` | Seller | Charts: requests, responses, categories |
| `/seller/notifications` | Seller | In-app notification centre |
| `/admin/dashboard` | Admin | Platform overview, charts, quick actions |
| `/admin/users` | Admin | User management |
| `/admin/sellers` | Admin | Seller verification workflow |
| `/admin/categories` | Admin | Category CRUD |
| `/admin/requests` | Admin | Request monitoring |
| `/admin/reports` | Admin | Abuse report review |
| `/admin/settings` | Admin | Platform configuration |