# WorkCalendar

A full-stack leave and work hours scheduling web app built with Next.js, Supabase, and the Anthropic Claude API.

## Features

- **Monthly calendar** — view all employees' hours and leave in a color-coded grid
- **Edit modal** — click any cell to set hours (0–12) or mark as leave type
- **Leave requests** — approve/reject with AI-powered conflict analysis
- **AI Chat** — ask plain-English questions about your team schedule
- **Smart date suggestions** — AI picks the best leave dates for any employee
- **Auto-schedule** — AI distributes hours across the team based on a target

## Tech Stack

- **Next.js 14** (App Router, JavaScript)
- **Supabase** (PostgreSQL + Auth + RLS)
- **Anthropic Claude API** (`claude-sonnet-4-6`)
- **Tailwind CSS** (dark theme)

---

## Setup

### 1. Clone & install

```bash
git clone <repo>
cd leave-scheduler
npm install
```

### 2. Supabase setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the full contents of `supabase-schema.sql`
3. Go to **Authentication → Users → Add User** and create:
   - Email: `alex@workcalendar.dev`
   - Password: anything you want
   - (This is the boss account)

### 3. Environment variables

Copy `.env.local.example` to `.env.local` and fill in your values:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ANTHROPIC_API_KEY=sk-ant-...
```

Find your Supabase URL and anon key in **Project Settings → API**.

### 4. Seed the database

After setting up env vars and running the schema, seed sample data:

```bash
curl -X POST http://localhost:3000/api/seed
```

Or visit `http://localhost:3000/api/seed` and POST from a tool like Postman / Insomnia.

This creates 5 employees and 3 months of sample work hours data.

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

**Login credentials:**
- Email: `alex@workcalendar.dev`
- Password: whatever you set in Supabase Auth

---

## Deploy to Vercel

1. Push to GitHub
2. Import project in [vercel.com](https://vercel.com)
3. Add the 3 environment variables in Vercel project settings
4. Deploy — Vercel auto-detects Next.js

---

## Project Structure

```
/app
  /login/page.jsx               — Login page
  /dashboard/page.jsx           — Calendar dashboard (boss only)
  /dashboard/DashboardClient.jsx
  /dashboard/requests/page.jsx  — Leave requests list
  /dashboard/ai/page.jsx        — AI assistant page
  /api/ai/chat/route.js         — Chat with Claude
  /api/ai/analyze-leave/route.js — Conflict analysis per request
  /api/ai/suggest-dates/route.js — Smart date suggestions
  /api/ai/schedule-hours/route.js — Auto-schedule hours
  /api/seed/route.js            — Database seeder

/components
  Navbar.jsx         — Top navigation bar
  Calendar.jsx       — Monthly calendar grid
  EditModal.jsx      — Hours/leave edit modal
  RequestCard.jsx    — Leave request card with AI badge
  AiChat.jsx         — Chat interface
  ConflictBadge.jsx  — AI conflict status badge
  SuggestionsPanel.jsx    — Smart date suggestions UI
  ScheduleHoursPanel.jsx  — Auto-schedule UI

/lib
  supabase.js    — Supabase client (browser + server)
  anthropic.js   — Anthropic client
  helpers.js     — Date, color, and context utilities
```

---

## Database Schema

```sql
employees       — id, name, email, department, role, avatar_initials, color_hex
leave_requests  — id, employee_id, type, start_date, end_date, status, note
work_hours      — id, employee_id, date, hours, leave_type  (UNIQUE employee+date)
```

Row Level Security ensures bosses see all data; employees only see their own.
