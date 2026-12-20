# ServeEase System Architecture

## Overview

ServeEase is a three-tier full-stack local service booking platform with strict role separation across **Customer**, **Service Provider**, and **Admin** experiences.

```
┌──────────────────────────────────────────────────────────────────────┐
│                     React + Vite Frontend (Tailwind)                 │
│  Public Site (/ , /services, /about, /contact, /login, /register)    │
│  Customer Dashboard (/customer/*)                                    │
│  Provider Dashboard (/provider/*)                                    │
│  Admin Console (/admin/*)                                            │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ Axios (HttpOnly JWT Cookie / JSON)
┌─────────────────────────────────▼────────────────────────────────────┐
│                    Node.js + Express REST API                        │
│  Helmet • CORS • Cookie Parser • Centralized Error Handler           │
│  Pipeline: JWT Auth -> Role Guard -> Ownership Check -> Zod Validate │
│  Business Services: Auth, Catalog, Providers, Bookings, Reviews,     │
│                     Notifications, Complaints, Contact, Admin        │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ Prisma ORM (Transactions + SQL)
┌─────────────────────────────────▼────────────────────────────────────┐
│                        PostgreSQL Database                           │
│  10 Core Entities: users, provider_profiles, categories, services,   │
│  availability, bookings, status_history, reviews, notifications,     │
│  complaints  +  contact_messages, saved_providers                    │
└──────────────────────────────────────────────────────────────────────┘
```

## Booking State Machine

```
REQUESTED ──(accept)──► ACCEPTED ──(start)──► IN_PROGRESS ──(finish)──► COMPLETED
    │                      │                                             (unlocks
    ├──(reject)─► REJECTED └──(cancel)─► CANCELLED                       1 review)
    └──(cancel)─► CANCELLED
```

- **Terminal states**: `COMPLETED`, `REJECTED`, `CANCELLED`
- **Audit trail**: Every transition appends a row to `status_history` and inserts a persistent `notifications` record for the counterparty.

## Double-Booking Prevention Strategy

ServeEase defends against race conditions at **two layers**:

1. **Application Transaction Layer (`backend/src/services/bookingService.js`)**
   - Opens a Prisma `$transaction`.
   - Acquires PostgreSQL row locks (`SELECT ... FOR UPDATE`) on both the target `bookings` row and its `availability` slot row.
   - Verifies slot is unbooked and checks for any overlapping active/completed booking (`startA < endB && startB < endA`) for the same provider & date.
   - Atomically sets `availability.is_booked = true` and `bookings.status = 'ACCEPTED'`.
2. **Database Constraint Layer (`backend/prisma/migrations/20261219000000_init/migration.sql`)**
   - Partial unique index:
     ```sql
     CREATE UNIQUE INDEX "bookings_one_active_per_slot_idx"
       ON "bookings"("provider_id", "slot_id")
       WHERE "status" IN ('ACCEPTED', 'IN_PROGRESS', 'COMPLETED');
     ```
   - Guarantees even if two transactions somehow bypassed app checks, PostgreSQL rejects the second write with `23505`/`P2002`, which the API maps cleanly to `409 Conflict`.

## Security Controls

- `bcryptjs` password hashing (never stores or returns plain passwords or `password_hash`).
- JWT secret loaded strictly from `process.env.JWT_SECRET` (no hardcoded fallback).
- Session stored in `HttpOnly`, `SameSite` cookie (`secure` in production). Also accepts `Authorization: Bearer <token>` for API testing/Postman.
- Public registration allows only `CUSTOMER` and `SERVICE_PROVIDER`; `ADMIN` creation via `/api/auth/register` is rejected with `400`.
- Unapproved (`PENDING` / `REJECTED`) providers are filtered out of public service/provider endpoints and cannot receive bookings.
