# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Demo Accounts

Run the Supabase seed from `../server/supabase/seed.sql` to create confirmed demo accounts and linked default listings.

```text
Tenant:
Email: demo.tenant@maskan.app
Password: MaskanDemo2026!

Property owner:
Email: demo.host@maskan.app
Password: MaskanDemo2026!
```

All seeded default properties are owned by the property-owner account.

## Showcase Accounts

Read-only accounts for presenting the product, with realistic listings (every boost level), bookings, reviews,
invoices and off-Maskan properties. Any save, edit, booking or payment is refused at the API and database level
(`../server/supabase/migrations/030_showcase_accounts.sql`), and an hourly job keeps their dates current and
restores their credentials. Data: `../server/supabase/showcase_seed.sql`.

```text
Showcase owner (Real Estate Elite plan) — sign in from /auth/host-login:
Email: showcase.host@maskan.app
Password: Maskan@Show2026

Showcase tenant — sign in from /auth/login:
Email: showcase.tenant@maskan.app
Password: Maskan@Show2026
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
