# ServeEase — Full-Stack Local Service Booking Platform

ServeEase connects households with verified local service professionals across Electrical, Plumbing, Home Cleaning, Appliance Repair, Painting, and Garden Care.

Built with **React + Vite + Tailwind CSS**, **Node.js + Express**, **PostgreSQL + Prisma ORM**, **JWT (HttpOnly cookies) + bcrypt**, **Zod validation**, **Recharts**, **Jest + Supertest**, and **Vitest + React Testing Library**.

## Features Implemented (V1 Scope)

- **Public Website**: Home landing page, Browse Services, About, Contact (split navy/light layout matching reference screenshot with interactive FAQ accordion & DB-backed message form), Login, Register (Customer & Service Provider only — Admin self-registration blocked).
- **Customer Dashboard (`/customer`)**: Overview with active booking banner, live statistics, 6-month spending bar chart (`Recharts`), next visit progress timeline; Browse Services (search, category pills, area & price filters, pagination); Search Providers & Provider Profile (save/unsave pros, ratings, reviews); 5-step Booking Flow; My Bookings & History tabs; Booking Details (vertical status timeline, cancellation, one-per-booking review, raise complaint); Notifications; Profile Settings.
- **Service Provider Dashboard (`/provider`)**: Pending/Approved/Rejected banner, overview stats, Booking Requests (accept/reject with conflict protection), Active & Completed Jobs (`ACCEPTED → IN_PROGRESS → COMPLETED`), My Services CRUD, Availability Slot manager, Reviews, Notifications, Profile Settings.
- **Admin Console (`/admin`)**: Dashboard analytics, Users management (activate/deactivate), Providers & Approval Queue, Service Categories CRUD, Services catalog, All Bookings monitor, Complaints resolution, Notifications, Settings.
- **Double-Booking Prevention**: PostgreSQL transaction with `FOR UPDATE` row locks + overlapping window checks + partial unique index `bookings_one_active_per_slot_idx`.
- **Payment Method**: V1 strictly uses **Pay after service** (no online payment processing or live GPS tracking).

## Quick Setup (Local Development)

### 1. Start PostgreSQL

Using Docker Compose:
```bash
docker compose up -d
```
Or point `DATABASE_URL` in `backend/.env` to any running PostgreSQL 14+ instance (local, Neon, Supabase, Railway, or Render).

### 2. Configure Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Update `backend/.env` with your PostgreSQL `DATABASE_URL` and a strong random `JWT_SECRET`.

### 3. Install Dependencies, Migrate & Seed

```bash
npm run install:all
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

### 4. Run Backend & Frontend

In two terminals from the project root:
```bash
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:5173
```

## Development Seed Accounts (DEV ONLY — change before production!)

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@serveease.example` | `Admin@12345` |
| **Customer** | `ananya@serveease.example` | `Customer@12345` |
| **Customer** | `karthik@serveease.example` | `Customer@12345` |
| **Provider (Approved)** | `arjun@serveease.example` | `Provider@12345` |
| **Provider (Approved)** | `vikram@serveease.example` | `Provider@12345` |
| **Provider (Approved)** | `priya@serveease.example` | `Provider@12345` |
| **Provider (Pending)** | `rohan@serveease.example` | `Provider@12345` |

## Testing

```bash
npm run test:backend    # Jest + Supertest (Auth, RBAC, lifecycle, concurrency, reviews, validation)
npm run test:frontend   # Vitest + React Testing Library
npm run build:frontend  # Vite production build check
```

## Documentation

- Architecture & double-booking design: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- Postman collection: [`docs/ServeEase_API.postman_collection.json`](./docs/ServeEase_API.postman_collection.json)
- Deployment configs: `render.yaml` (Backend + Prisma) and `frontend/vercel.json` (SPA rewrite)
