# HappyFries - Spin & Win Prizes! 🍟

A one-spin prize wheel where visitors register with a Nepali mobile number and their name, then spin once to win an offer from HappyFries. The prize is texted to them via Sparrow SMS. Built with Next.js 16, React 19, Tailwind CSS 4, and Supabase.

## Features

- 🎰 **One-spin wheel** - Each registered phone number gets exactly one spin
- 📱 **Nepali phone + name registration** - 10-digit mobile (97/98) and a required name
- 💾 **Supabase database** - `participants` table, RLS enabled, server secret key only
- 🎯 **Exact landing** - The wheel spins for ~5 seconds only after the server assigns the offer, then stops with the pointer on the assigned segment
- 💬 **Sparrow SMS** - Winners are texted their prize automatically; an SMS failure never rolls back or fails the spin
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

Copy `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-service-role-key
ADMIN_PASSWORD=your-admin-password
SPARROW_API_TOKEN=your-sparrow-api-token
SPARROW_SENDER_ID=your-sender-id
```

`ADMIN_PASSWORD` has no fallback in code; `/admin` will error if it is missing.
`SPARROW_API_TOKEN` and `SPARROW_SENDER_ID` are required to send prize SMS; if an SMS fails, the error is logged and the spin stays recorded.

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
│   │   │   ├── register/route.ts # Registration (phone + name)
│   │   │   └── spin/route.ts     # Spin wheel API (atomic, once-only, SMS)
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
│       ├── name.ts               # Name normalization + validation
│       ├── offers.ts             # Prize offers, weights, landing angle
│       ├── phone.ts              # Nepali phone normalization
│       ├── sms.ts                # Sparrow SMS prize notification
│       └── supabase.ts           # Supabase client (service role)
├── SUPABASE_SETUP.sql            # Database schema
├── .env.example                  # Environment template
└── package.json
```

## Database Schema

The `participants` table stores one row per registered phone number:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `phone` | TEXT | Unique canonical Nepali mobile |
| `name` | TEXT | Winner's name (required, not unique) |
| `country_code` | TEXT | `+977` when registered with the country prefix, else `NULL` |
| `offer` | TEXT | Assigned prize offer (`NULL` until spun) |
| `spun_at` | TIMESTAMPTZ | Spin timestamp (`NULL` until spun) |
| `created_at` | TIMESTAMPTZ | Registration time |
| `updated_at` | TIMESTAMPTZ | Last update time |

Row Level Security (RLS) is enabled with access limited to the service role policy.
All access goes through server routes using the `SUPABASE_SECRET_KEY` (service role).

## Wheel Offers & Odds

The wheel is driven by `PRIZE_SEGMENTS` in `src/lib/offers.ts`. Each offer has two independent weights: `sliceWeight` sets the pie-slice size on the wheel, while `landingWeight` sets how often it actually lands. So an offer can keep a normal-sized slice while being rare to land.

| Offer | Slice weight | Landing weight | Landing chance |
|-------|--------------|----------------|----------------|
| Free Sauce Dip with any order | 15 | 15 | ~17.9% |
| Buy 1 Get 1 | 7 | 1 | ~1.2% |
| 10% off | 29 | 29 | ~34.5% |
| 20% off | 22 | 22 | ~26.2% |
| 30% off | 7 | 1 | ~1.2% |
| Buy 2 Get 1 | 15 | 15 | ~17.9% |
| Free Regular fries | 5 | 1 | ~1.2% |

## How it works

1. A visitor enters a Nepali mobile (10 digits starting `97`/`98`; spaces, dashes and `+977`/`977` tolerated) and their name.
2. Each phone number is unique: a returning visitor with the same phone resumes their existing participant (keeping the original name) and cannot spin again.
3. On success a `participants` row is created with `offer = NULL` and `spun_at = NULL`, a signed HttpOnly cookie is set, and the visitor is redirected to `/spin`.
4. `/spin` is guarded server-side: without a valid cookie it redirects back to `/`.
5. When the visitor spins, the server assigns an offer once, atomically (repeat and concurrent requests never assign twice), using the weights above.
6. The winner is texted through Sparrow SMS using the template `Happy Fries: {name}, you won {offer}! Claim in our opening week at Traffic Chowk, Butwal. We'll text you the date. See you there`. The SMS is sent only on the request that assigns the offer; an SMS failure is logged and never rolls back the spin.
7. The wheel only animates after the offer is known, spins for ~5 seconds, then stops with the pointer on the exact assigned segment and shows a congratulations popup with the won offer.
8. Refreshing or returning with the same phone shows the same offer with no spin button and does not resend the SMS. An unspun registered phone can return later and still spin once.

## Admin panel

`/admin` is gated by `ADMIN_PASSWORD` (constant-time comparison, no fallback). A successful
login sets a signed HttpOnly admin cookie; the page then lists spun participants with their
phone, name, offer and spin time, with client-side search by phone or name. The view is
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
