# Acme Dashboard

A full-stack **invoice management dashboard** built with the **Next.js App Router**, featuring server-side rendering, streaming UI with Suspense, URL-driven search & pagination, server actions with schema validation, and credential-based authentication backed by PostgreSQL.

![Dashboard preview](./public/hero-desktop.png)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Database Setup & Seeding](#database-setup--seeding)
- [Demo Credentials](#demo-credentials)
- [Project Structure](#project-structure)
- [Routes & Pages](#routes--pages)
- [Available Scripts](#available-scripts)
- [How It Works](#how-it-works)
- [Data Model](#data-model)
- [Deployment](#deployment)
- [Known Gaps & Roadmap](#known-gaps--roadmap)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

### Dashboard Overview (`/dashboard`)

- **Summary cards** — Collected revenue, pending revenue, total invoices, and total customers, fetched in parallel with `Promise.all`.
- **Revenue chart** — A 12-month bar chart rendered with pure CSS/Tailwind (no charting library), with a dynamically generated Y-axis.
- **Latest invoices** — The 5 most recent invoices joined with customer data.
- **Streaming UI** — Each panel is wrapped in `<Suspense>` with a shimmer skeleton fallback, so the page paints instantly while data loads in the background.

### Invoices (`/dashboard/invoices`)

- **Search** — Debounced (300 ms) search across customer name, email, amount, date, and status, driven entirely by URL query params.
- **Pagination** — Server-side pagination (6 rows per page) with an ellipsis-aware page list that preserves the active search query.
- **Create** — A validated form that inserts a new invoice and revalidates the invoices cache.
- **Edit** — Pre-populated form for updating an invoice's customer, amount, and status.
- **Delete** — A server action bound to the invoice ID, with cache revalidation.
- **Responsive** — A stacked card layout on mobile, a full table on desktop.
- **Error boundary** — A route-level `error.tsx` with a "Try again" reset button.

### Customers (`/dashboard/customers`)

- A responsive customer table component with per-customer invoice totals (pending / paid / count) and a search input. The page itself is currently a placeholder — see [Known Gaps](#known-gaps--roadmap).

### Authentication

- **Credentials provider** (email + password) using [Auth.js / NextAuth v5](https://authjs.dev).
- **Bcrypt** password hashing with a cost factor of 10.
- **Zod** validation of the submitted email and password before any database lookup.
- **Server action** login form with inline error messaging and a pending state.
- **Sign out** from the sidebar, redirecting back to the landing page.
- **Edge-safe config split** — `auth.config.ts` holds the provider-agnostic config; `auth.ts` adds the Node.js-only database and bcrypt logic.

### General

- **Server Actions** for all mutations, with Zod schema validation and `revalidatePath` cache invalidation.
- **Metadata & SEO** — Templated titles (`%s | Acme Dashboard`), Open Graph image, and favicon.
- **Responsive layout** — A collapsible sidebar with active-route highlighting.
- **TypeScript** throughout with strict mode enabled and a `@/*` path alias.
- **ESLint 9** flat config with `eslint-config-next` core-web-vitals rules.

---

## Tech Stack

| Layer | Technology | Version |
| --- | --- | --- |
| Framework | [Next.js](https://nextjs.org) (App Router) | `16.2.12` |
| UI Runtime | [React](https://react.dev) | `19.2.8` |
| Language | [TypeScript](https://www.typescriptlang.org) | `5.7.3` |
| Styling | [Tailwind CSS](https://tailwindcss.com) | `3.4.17` |
| Auth | [Auth.js / NextAuth](https://authjs.dev) | `5.0.0-beta.32` |
| Database | [PostgreSQL](https://www.postgresql.org) via [postgres.js](https://github.com/porsager/postgres) | `3.4.6` |
| Validation | [Zod](https://zod.dev) | `3.25.17` |
| Password Hashing | [bcrypt](https://www.npmjs.com/package/bcrypt) | `5.1.1` |
| Icons | [Heroicons](https://heroicons.com) | `2.2.0` |
| Package Manager | [pnpm](https://pnpm.io) | — |

---

## Quick Start

### Prerequisites

- **Node.js 18.18+** (Node 20 LTS recommended)
- **pnpm 9+** — `corepack enable && corepack prepare pnpm@latest --activate`
- **A PostgreSQL database** — a local instance, Docker container, or a managed provider (Neon, Supabase, Vercel Postgres, etc.)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local   # or create it manually — see below
```

```env
# PostgreSQL connection string (required)
POSTGRES_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"

# Secret used by Auth.js to sign session tokens (required)
# Generate one with: openssl rand -base64 32
AUTH_SECRET="your-random-secret-here"

# Set to "true" when deploying behind a proxy such as Vercel or ngrok
AUTH_TRUST_HOST="true"
```

### 3. Seed the database

Start the dev server and hit the seed route:

```bash
pnpm dev
```

Then open **http://localhost:3000/seed** in your browser (or run `curl http://localhost:3000/seed`).

You should see:

```json
{ "message": "Database seeded successfully" }
```

This creates the `users`, `customers`, `invoices`, and `revenue` tables and populates them with demo data.

### 4. Log in

Visit **http://localhost:3000/login** and sign in with the demo credentials below.

---

## Environment Variables

| Variable | Required | Description |
| --- | :---: | --- |
| `POSTGRES_URL` | ✅ | PostgreSQL connection string. SSL is enforced (`ssl: 'require'`) in every database module. |
| `AUTH_SECRET` | ✅ | Secret used by Auth.js to encrypt and sign session cookies. Generate with `openssl rand -base64 32`. |
| `AUTH_TRUST_HOST` | ⬜ | Set to `true` when running behind a reverse proxy (Vercel, ngrok, Cloudflare Tunnel). |
| `AUTH_URL` | ⬜ | Explicitly set the Auth.js base URL if it cannot be inferred from the request. |

> **Note:** `.env` and `.env*.local` are already listed in `.gitignore` — never commit your secrets.

---

## Database Setup & Seeding

The project uses **postgres.js** with tagged-template queries, which parameterizes values automatically and is therefore safe from SQL injection.

### Schema

The schema is created idempotently by the seed route (`app/seed/route.ts`):

```sql
CREATE TABLE users (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL          -- bcrypt hash
);

CREATE TABLE customers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  image_url VARCHAR(255) NOT NULL
);

CREATE TABLE invoices (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  customer_id UUID NOT NULL,
  amount INT NOT NULL,             -- stored in cents
  status VARCHAR(255) NOT NULL,   -- 'pending' | 'paid'
  date DATE NOT NULL
);

CREATE TABLE revenue (
  month VARCHAR(4) NOT NULL UNIQUE,
  revenue INT NOT NULL
);
```

The `uuid-ossp` extension is enabled automatically for UUID generation.

### Seeding behavior

- Seeding is **idempotent** — every insert uses `ON CONFLICT DO NOTHING`, so running it repeatedly will not duplicate rows.
- All four seed functions run inside a single `sql.begin(...)` transaction, so a failure rolls back the whole batch.
- User passwords are hashed with bcrypt before insertion — the plaintext password is never stored.

### Using Docker for PostgreSQL

If you don't have a local PostgreSQL instance:

```bash
docker run --name acme-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=acme \
  -p 5432:5432 \
  -d postgres:16
```

Then set:

```env
POSTGRES_URL="postgresql://postgres:postgres@localhost:5432/acme?sslmode=disable"
```

> The code hardcodes `ssl: 'require'`. For a local Docker instance without TLS, either enable SSL in the container or change the `ssl` option in `app/lib/data.ts`, `app/lib/action.ts`, `auth.ts`, and `app/seed/route.ts` to `'prefer'`.

---

## Demo Credentials

The seed route creates a single demo user:

| Email | Password |
| --- | --- |
| `user@nextmail.com` | `123456` |

> The password must be at least 6 characters — this is enforced by the Zod schema in `auth.ts` and by the `minLength` attribute on the login form.

---

## Project Structure

```
nextjs-dashboard/
├── app/
│   ├── dashboard/
│   │   ├── (overview)/
│   │   │   ├── loading.tsx        # Route-level skeleton
│   │   │   └── page.tsx           # Dashboard overview
│   │   ├── customers/
│   │   │   └── page.tsx           # Customers page (placeholder)
│   │   ├── invoices/
│   │   │   ├── [id]/edit/
│   │   │   │   ├── not-found.tsx  # 404 for a missing invoice
│   │   │   │   └── page.tsx       # Edit invoice
│   │   │   ├── create/
│   │   │   │   └── page.tsx       # Create invoice
│   │   │   ├── error.tsx          # Error boundary
│   │   │   └── page.tsx           # Invoice list + search + pagination
│   │   └── layout.tsx             # Dashboard shell (sidebar + content)
│   ├── lib/
│   │   ├── action.ts              # Server actions (create/update/delete/authenticate)
│   │   ├── data.ts                # All database queries
│   │   ├── definitions.ts         # TypeScript types for the domain
│   │   ├── placeholder-data.ts    # Seed data
│   │   └── utils.ts               # Currency/date/pagination helpers
│   ├── login/
│   │   └── page.tsx               # Login page
│   ├── query/
│   │   └── route.ts               # Debug route: invoices with amount = 666
│   ├── seed/
│   │   └── route.ts               # GET /seed — creates & populates tables
│   ├── ui/
│   │   ├── customers/table.tsx    # Customers table
│   │   ├── dashboard/             # cards, revenue-chart, latest-invoices, nav-links, sidenav
│   │   ├── invoices/              # breadcrumbs, buttons, create-form, edit-form,
│   │   │                          # pagination, status, table
│   │   ├── acme-logo.tsx
│   │   ├── button.tsx
│   │   ├── fonts.ts               # Inter + Lusitana via next/font
│   │   ├── global.css
│   │   ├── login-form.tsx
│   │   ├── search.tsx             # Debounced URL-param search
│   │   └── skeletons.tsx          # Shimmer loading skeletons
│   ├── layout.tsx                 # Root layout + metadata
│   └── page.tsx                   # Landing page
├── auth.ts                        # NextAuth config (Node runtime) + Credentials provider
├── auth.config.ts                 # NextAuth config (edge-safe) + route authorization
├── next.config.ts
├── tailwind.config.ts
├── eslint.config.mjs
├── tsconfig.json
└── package.json
```

---

## Routes & Pages

| Route | Type | Description |
| --- | --- | --- |
| `/` | Page | Landing page with a link to the login form. |
| `/login` | Page | Login form. Redirects to `/dashboard` if already authenticated. |
| `/dashboard` | Page | Overview — cards, revenue chart, latest invoices. |
| `/dashboard/invoices` | Page | Invoice table with search and pagination. |
| `/dashboard/invoices/create` | Page | Create a new invoice. |
| `/dashboard/invoices/[id]/edit` | Page | Edit an existing invoice. |
| `/dashboard/customers` | Page | Customers page (placeholder). |
| `/seed` | Route Handler | `GET` — creates and populates the database. |
| `/query` | Route Handler | `GET` — debug query returning invoices with `amount = 666`. |

---

## Available Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Start the development server with Turbopack at `http://localhost:3000`. |
| `pnpm build` | Create an optimized production build. |
| `pnpm start` | Serve the production build. |
| `pnpm lint` | Run ESLint across the project. |

---

## How It Works

### Data Fetching

All database access lives in `app/lib/data.ts` as async functions that return plain, serializable data. Pages call them directly inside Server Components — no client-side fetching library is used.

```tsx
// app/dashboard/(overview)/page.tsx
<Suspense fallback={<CardsSkeleton />}>
  <CardWrapper />
</Suspense>
```

Because each panel is its own Suspense boundary, the shell renders immediately and each panel streams in as its query resolves.

### Search & Pagination via URL Params

Search and pagination state lives entirely in the URL, which makes every result shareable and bookmarkable:

```
/dashboard/invoices?query=delba&page=2
```

- `app/ui/search.tsx` debounces input by 300 ms and calls `router.replace()` to update the `query` param.
- `app/dashboard/invoices/page.tsx` awaits `searchParams` and passes `query` / `currentPage` down to the table.
- `app/ui/invoices/pagination.tsx` builds page links that preserve the current search query.

### Mutations with Server Actions

`app/lib/action.ts` contains all write operations. Each one validates input with Zod before touching the database:

```ts
const FormSchema = z.object({
  id: z.string(),
  customerId: z.string({ invalid_type_error: 'Please select a customer.' }),
  amount: z.coerce.number().gt(0, { message: 'Please enter an amount greater than $0.' }),
  status: z.enum(['pending', 'paid'], { invalid_type_error: 'Please select an invoice status.' }),
  date: z.string(),
});
```

After a successful write, the relevant route is revalidated and the user is redirected:

```ts
revalidatePath('/dashboard/invoices');
redirect('/dashboard/invoices');
```

Amounts are stored in **cents** in the database and converted to dollars for display by `formatCurrency()`.

### Authentication Flow

The Auth.js setup is split across two files so it can run in both the Node.js and Edge runtimes:

| File | Runtime | Responsibility |
| --- | --- | --- |
| `auth.config.ts` | Edge-compatible | Custom sign-in page, the `authorized` callback for route protection, and an empty provider list. |
| `auth.ts` | Node.js | Spreads `authConfig` and adds the `Credentials` provider, which queries PostgreSQL and verifies the bcrypt hash. |

The login flow:

1. `app/ui/login-form.tsx` submits to the `authenticate` server action via `useActionState`.
2. The action calls `signIn('credentials', formData)`.
3. The `Credentials` provider validates the email/password with Zod, fetches the user, and compares the password with `bcrypt.compare`.
4. On failure, NextAuth throws an `AuthError`, which the action catches and converts into a friendly message.

### Error Handling

- **Route-level error boundary** — `app/dashboard/invoices/error.tsx` catches render errors and offers a reset.
- **Not found** — `app/dashboard/invoices/[id]/edit/not-found.tsx` handles a missing invoice.
- **Database errors** — every query in `app/lib/data.ts` wraps its logic in `try/catch`, logs the original error, and rethrows a safe, generic message so internals never leak to the client.

---

## Data Model

Types are defined manually in `app/lib/definitions.ts` (in a production app these would be generated by an ORM such as Prisma or Drizzle):

```ts
export type User = {
  id: string;
  name: string;
  email: string;
  password: string;   // bcrypt hash
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  image_url: string;
};

export type Invoice = {
  id: string;
  customer_id: string;
  amount: number;     // in cents
  date: string;
  status: 'pending' | 'paid';   // string union type
};
```

---

## Deployment

The app is ready to deploy to any platform that supports Next.js 16 and PostgreSQL.

### Vercel

1. Push the code to a Git repository and import it into Vercel.
2. Add the environment variables (`POSTGRES_URL`, `AUTH_SECRET`, `AUTH_TRUST_HOST`).
3. Deploy.
4. Visit `/seed` once to initialize the database.

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

---

## Known Gaps & Roadmap

This project is a work in progress. The following items are **not yet implemented**:

- [ ] **Route protection is not active.** `auth.config.ts` defines an `authorized` callback, but there is no `middleware.ts` / `proxy.ts` file in the project root, so the callback is never invoked. Add one to enforce the redirect rules:

  ```ts
  // proxy.ts (Next.js 16) or middleware.ts (Next.js 15)
  import NextAuth from 'next-auth';
  import { authConfig } from './auth.config';

  export default NextAuth(authConfig).auth;

  export const config = {
    matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
  };
  ```

- [ ] **The customers page is a placeholder.** `app/dashboard/customers/page.tsx` renders `<p>customers</p>`. The `CustomersTable` component and the `fetchFilteredCustomers` query already exist and need to be wired up.
- [ ] **No automated tests.** Consider adding [Vitest](https://vitest.dev) for unit tests and [Playwright](https://playwright.dev) for end-to-end coverage.
- [ ] **No rate limiting on login.** Add a limiter to the `Credentials` provider to prevent brute-force attempts.
- [ ] **The `/query` route is a leftover debug endpoint** and should be removed before deploying publicly.
- [ ] **The artificial 3-second delay** in `fetchRevenue()` (`app/lib/data.ts`) exists to demonstrate streaming and should be removed in production.

---

## Troubleshooting

**`Failed to fetch revenue data` / database connection errors**
Make sure `POSTGRES_URL` is set correctly and that your database is reachable. The app enforces SSL — for a local database without TLS, switch the `ssl` option to `'prefer'`.

**`MissingSecret` or `UntrustedHost` errors from Auth.js**
Set `AUTH_SECRET` in `.env.local`. If you are running behind a proxy, also set `AUTH_TRUST_HOST=true`.

**Login always returns "Invalid credentials"**
The user table is probably empty. Visit `/seed` to create and populate it, then log in with `user@nextmail.com` / `123456`.

**pnpm warns about ignored build scripts**
Native dependencies such as `bcrypt` and `sharp` need their build scripts approved. `pnpm-workspace.yaml` already allows them via `allowBuilds`, but the `unrs-resolver` entry is still a placeholder string — replace it with a real boolean (`true` or `false`) to clear the warning.

You may also see:

```
[WARN] The "pnpm" field in package.json is no longer read by pnpm.
The following keys were ignored: "pnpm.onlyBuiltDependencies".
```

This is expected — newer pnpm versions read that setting from `pnpm-workspace.yaml` instead, so the `pnpm.onlyBuiltDependencies` block in `package.json` is now redundant and can be removed.

**Port 3000 is already in use**
Run `pnpm dev --port 3001`.

---

## License

This project is provided for educational purposes as part of the [Next.js Learn Course](https://nextjs.org/learn). Feel free to use it as a reference or starting point for your own applications.
