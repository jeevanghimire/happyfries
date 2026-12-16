# HappyFries - Spin & Win Discounts! 🍟

A fun, interactive web application where users enter their phone number and email, spin a wheel, and win discounts from 5% to 50% off. Built with Next.js 15, React 19, Tailwind CSS 4, and Supabase.

## Features

- 🎰 **Interactive Spin Wheel** - Beautiful animated wheel with weighted probabilities
- 📱 **Phone + Email Login** - Collect both phone number and email (Gmail preferred)
- 💾 **Supabase Database** - Persistent storage for user data, spins, and won discounts
- 🏆 **Discount History** - Users can view all their won discounts with dates
- 🎨 **Brand Themed** - Custom HappyFries color palette (warm yellows, oranges, reds)
- 📱 **Mobile Responsive** - Works perfectly on all devices
- ⚡ **Fast & Modern** - Built with Next.js 15 App Router and React 19

## Quick Start

### 1. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a FREE account
2. Create a new project
3. Go to **Settings > API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (keep secret!) → `SUPABASE_SERVICE_ROLE_KEY`
4. Go to **SQL Editor** and run the SQL from `SUPABASE_SETUP.sql`

### 2. Configure Environment

Copy `.env.local` and fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Install & Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
happyfries/
├── public/
│   └── happy-fries-logo.jpg      # Brand logo
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── login/route.ts    # Login API (phone + email)
│   │   │   ├── spin/route.ts     # Spin wheel API
│   │   │   └── admin/numbers/route.ts  # Admin API
│   │   ├── globals.css           # Global styles + brand theme
│   │   ├── layout.tsx            # Root layout
│   │   └── page.tsx              # Home page
│   ├── components/
│   │   ├── GamePage.tsx          # Main game component
│   │   ├── LoginForm.tsx         # Phone + email login form
│   │   └── SpinWheel.tsx         # Animated spin wheel
│   └── lib/
│       ├── supabase.ts           # Supabase client & functions
│       └── utils.ts              # Utility functions
├── SUPABASE_SETUP.sql            # Database schema
├── .env.local                    # Environment variables
└── package.json
```

## Database Schema

The `phone_numbers` table stores:

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `phone_number` | TEXT | Unique phone number |
| `email` | TEXT | User's email (nullable) |
| `created_at` | TIMESTAMPTZ | Account creation time |
| `spins_used` | INTEGER | Total spins used |
| `last_spin_at` | TIMESTAMPTZ | Last spin timestamp |
| `discounts_won` | INTEGER[] | Array of discount percentages won |
| `updated_at` | TIMESTAMPTZ | Last update timestamp |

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

## Admin Access

View all registered users and their discounts:

```
GET /api/admin/numbers?secret=happyfries-admin-2024
```

Change the `ADMIN_SECRET` in `.env.local` for production.

## Brand Colors

The app uses a custom HappyFries color palette:

- **Light Yellow**: `#FEF08A` (5% segment)
- **Yellow**: `#FDE047` (10% segment)
- **Gold**: `#FACC15` (15% segment)
- **Amber**: `#F59E0B` (20% segment, primary brand)
- **Orange**: `#F97316` (25% segment)
- **Light Orange**: `#FB923C` (30% segment)
- **Red**: `#EF4444` (35% segment)
- **Light Red**: `#F87171` (40% segment)
- **Dark Red**: `#DC2626` (45% segment)
- **Deep Red**: `#B91C1C` (50% segment)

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