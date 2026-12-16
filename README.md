# HappyFries - Spin & Win Discounts! 🍟

A one-spin discount wheel where visitors register with a Nepali mobile number and a Gmail address, then spin once to win a discount from 5% to 50% off. Built with Next.js 16, React 19, Tailwind CSS 4, and Supabase.

## Features

- 🎰 **One-spin wheel** - Each registered phone + Gmail pair gets exactly one spin
- 📱 **Nepali phone + Gmail registration** - 10-digit mobile (97/98) and @gmail.com only
- 💾 **Supabase database** - `participants` table, RLS enabled, server secret key only
- 🎯 **Exact landing** - The wheel spins for 5 seconds only after the server assigns the discount, then stops with the pointer on the assigned segment
- 🔒 **Guarded spin page** - `/spin` requires a signed HttpOnly participant cookie
- 🛠️ **Admin winners view** - `/admin` password-gated ledger of winners (read-only)
- 🎨 **Brand themed** - Custom HappyFries color palette (warm yellows, oranges, reds), Lucide icons
- 📱 **Mobile responsive**

## Quick Start

### 1. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a FREE account
2. Create a new project
3. Go to **Settings > API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key (keep secret!) → `SUPABASE_SECRET_KEY`
4. Go to **SQL Editor** and run the SQL from `SUPABASE_SETUP.sql`

### 2. Configure Environment

Copy `.env.local` and fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-service-role-key
ADMIN_PASSWORD=your-admin-password
```

`ADMIN_PASSWORD` has no fallback in code; `/admin` will error if it is missing.

### 3. Install & Run

```bash
# Install dependencies (--legacy-peer-deps resolves the vitest/@types/node peer range)
npm install --legacy-peer-deps

# Run development server
npm run dev

# Run tests
npm test
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
happyfries/
├── public/
│   └── happy-fries-logo.jpg      # Brand logo
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   └── page.tsx          # Password-gated winners view
│   │   ├── api/
│   │   │   ├── admin/login/route.ts # Admin password check + cookie
│   │   │   ├── register/route.ts # Registration (phone + Gmail)
│   │   │   └── spin/route.ts     # Spin wheel API (atomic, once-only)
│   │   ├── spin/
│   │   │   └── page.tsx          # Guarded spin page
│   │   ├── globals.css           # Global styles + brand theme
│   │   ├── layout.tsx            # Root layout
│   │   └── page.tsx              # Landing / registration page
│   ├── components/
│   │   ├── AdminLoginForm.tsx    # Admin password form
│   │   ├── SpinWheelContainer.tsx # Client spin wheel
│   │   ├── WinResultCard.tsx     # Result display for returning winners
│   │   └── WinnersTable.tsx      # Admin winners table with search
│   └── lib/
│       ├── admin-auth.ts         # Constant-time password check + admin cookie
│       ├── auth.ts               # Signed participant cookie
│       ├── cookie.ts             # Shared cookie names
│       ├── discount.ts           # Weighted selection + landing angle
│       ├── email.ts              # Gmail canonicalization
│       ├── phone.ts              # Nepali phone normalization
│       └── supabase.ts           # Supabase client (service role)
├── SUPABASE_SETUP.sql            # Database schema
├── .env.example                  # Environment template
└── package.json
```

## Database Schema

The `participants` table stores one row per registered phone + Gmail pair:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `phone` | TEXT | Unique canonical Nepali mobile |
| `email` | TEXT | Unique canonical Gmail |
| `country_code` | TEXT | `+977` when registered with the country prefix, else `NULL` |
| `discount` | INTEGER | Assigned discount percentage (`NULL` until spun) |
| `spun_at` | TIMESTAMPTZ | Spin timestamp (`NULL` until spun) |
| `created_at` | TIMESTAMPTZ | Registration time |
| `updated_at` | TIMESTAMPTZ | Last update time |

Row Level Security (RLS) is enabled with access limited to the service role policy.
All access goes through server routes using the `SUPABASE_SECRET_KEY` (service role).

## Wheel Probabilities

| Discount | Weight | Probability |
|----------|--------|-------------|
| 5% | 20 | ~20% |
| 10% | 20 | ~20% |
| 15% | 15 | ~15% |
| 20% | 15 | ~15% |
| 25% | 10 | ~10% |
| 30% | 8 | ~8% |
| 35% | 5 | ~5% |
| 40% | 4 | ~4% |
| 45% | 2 | ~2% |
| 50% | 1 | ~1% |

## How it works

1. A visitor enters a Nepali mobile (10 digits starting `97`/`98`; spaces, dashes and `+977`/`977` tolerated) and a `@gmail.com` address.
2. Phone and Gmail are canonicalized (dots and `+tag` stripped from Gmail; country prefix stripped from phone). If either already belongs to a participant, registration fails with a generic "already used" error that reveals nothing.
3. On success a `participants` row is created with `discount = NULL` and `spun_at = NULL`, a signed HttpOnly cookie is set, and the visitor is redirected to `/spin`.
4. `/spin` is guarded server-side: without a valid cookie it redirects back to `/`.
5. When the visitor spins, the server assigns a discount once, atomically (repeat and concurrent requests never assign twice), using the weights above.
6. The wheel only animates after the discount is known, spins for 5 seconds, then stops with the pointer on the exact assigned segment. The result shows "X% OFF" and nothing else.
7. Refreshing or returning with the same phone + Gmail shows the same discount with no spin button. An unspun registered pair can return later and still spin once.

## Admin panel

`/admin` is gated by `ADMIN_PASSWORD` (constant-time comparison, no fallback). A successful
login sets a signed HttpOnly admin cookie; the page then lists spun participants with their
phone, Gmail, discount and spin time, with client-side search by phone or Gmail. The view is
read-only: no edit, delete, export or logout. In the table, phones show as `(+977) <digits>`
only when the participant originally included the country code; otherwise plain 10 digits.

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## License

MIT License - feel free to use for your own projects!

---

Built with ❤️ for HappyFries
