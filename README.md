# Room Rental Management System

A complete web-based room rental management platform for managing daily, weekly, and
monthly room rentals across multiple locations. Manage rooms, customers, bookings,
payments, expenses, and business reports from a single modern dashboard.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Auth.js (NextAuth v5) with role-based access (Admin / Employee)
- **UI:** Tailwind CSS
- **Charts:** Recharts
- **Notifications:** SMS / WhatsApp via Twilio (optional)
- **Exports:** PDF (jsPDF) and Excel (ExcelJS)

## Features

- **Dashboard** — total/available/booked/maintenance rooms, today's bookings, monthly
  revenue & expenses, net profit, most rented room, occupancy rate, and charts.
- **Locations** — add / edit / delete / view, each with multiple rooms.
- **Rooms** — pricing (daily/weekly/monthly), description, status (Available / Booked /
  Maintenance) with inline status change.
- **Customers** — records with phone, national ID, notes, search, and booking history.
- **Bookings** — create / update / cancel / **checkout** / **change room**, daily/weekly/
  monthly types, automatic price calculation, payment tracking.
- **Checkout** — completes a booking and frees the room immediately so it can be rented
  again the same day.
- **Payments** — cash/card, paid / unpaid / partially paid with remaining balance.
- **Expenses** — categorized expense tracking per location/room.
- **Search** — by phone, customer name, room number, or booking number.
- **Reports** — room performance, monthly comparison, financial report, location
  performance, with charts and **PDF / Excel export** (Admin).
- **Notifications** — booking confirmation message via Twilio SMS/WhatsApp.
- **Roles** — Admins manage employees and exports; employees manage day-to-day operations.

## Getting Started

### 1. Prerequisites

- Node.js 18.18+ (tested on Node 22)
- A PostgreSQL database (local install, Docker, or a hosted provider such as Neon/Supabase)

### 2. Configure environment

The repo includes `.env.example`. Copy it and fill in your values:

```bash
cp .env.example .env
```

Set the values in `.env`:

- `DATABASE_URL` — your PostgreSQL connection string
- `AUTH_SECRET` — generate one with `openssl rand -base64 32`
- `NEXTAUTH_URL` — e.g. `http://localhost:3000`
- Twilio variables are optional. If omitted, booking messages are logged to the server
  console instead of being sent. To send via WhatsApp, prefix the number with `whatsapp:`.

### 3. Install dependencies

```bash
npm install
```

### 4. Set up the database

```bash
# Create the tables from the Prisma schema
npm run db:push

# Seed demo data (locations, rooms, customers, bookings, expenses, users)
npm run db:seed
```

`npm run db:reset` will wipe and recreate everything with fresh seed data.

### 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000.

### Demo accounts (created by the seed)

| Role     | Email                | Password      |
| -------- | -------------------- | ------------- |
| Admin    | admin@rental.com     | admin123      |
| Employee | employee@rental.com  | employee123   |

## Project Structure

```
prisma/
  schema.prisma          # Database models (users, locations, rooms, customers,
                         # bookings, expenses, payments)
  seed.ts                # Demo data seeder
src/
  auth.ts                # Full NextAuth instance (credentials + bcrypt + Prisma)
  auth.config.ts         # Edge-safe shared auth config (used by middleware)
  middleware.ts          # Route protection
  app/
    login/               # Login page + server action
    (dashboard)/         # Authenticated app shell + pages
      dashboard/         # Stats + charts
      locations/         # Location management
      rooms/             # Room management
      customers/         # Customer management + history
      bookings/          # Bookings, checkout, change room, payments
      expenses/          # Expense management
      search/            # Global search
      reports/           # Reports & analytics + export
      employees/         # User management (Admin only)
    api/                 # API routes for all resources
  components/            # UI + layout + dashboard components
  lib/                   # prisma, auth helpers, validation, stats, reports,
                         # notifications, export, utils
```

## Notes

- All monetary values are displayed in OMR.
- Revenue is derived from recorded **payments**; expenses from the expenses table.
  Net Profit = Revenue − Expenses.
- Booking totals are computed automatically from the room's price and the stay length,
  but can be overridden when creating a booking.

## Available Scripts

| Script             | Description                              |
| ------------------ | ---------------------------------------- |
| `npm run dev`      | Start the development server             |
| `npm run build`    | Generate Prisma client + production build|
| `npm run start`    | Start the production server              |
| `npm run db:push`  | Push the Prisma schema to the database   |
| `npm run db:seed`  | Seed demo data                           |
| `npm run db:reset` | Reset the database and reseed            |
