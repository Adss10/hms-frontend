# HMS · Hospital Admin Dashboard

A React (Vite + Tailwind) frontend for the Hospital Admin role, styled after
the Medcare reference dashboard and wired directly to the `hms-doctor-module`
Spring Boot backend.

## Run it

1. Start the backend (`hms-doctor-module`) — it listens on `PORT=8087` per its
   `.env`, with all APIs under `/api/v1`.
2. Make sure the backend's `FRONTEND_URL` env var matches wherever this app
   runs (`http://localhost:5173` by default) so CORS allows it.
3. In this folder:
   ```
   cp .env.example .env
   npm install
   npm run dev
   ```
4. Open http://localhost:5173 and log in with a user that has an
   ADMIN/HOSPITAL_ADMIN-type role.

## What's wired to the backend

- **Auth** — `POST /auth/login`, `POST /auth/select-hospital` (multi-hospital
  users), `POST /auth/refresh-token` (automatic on 401), `GET /user/me` +
  `GET /user/me/permissions` (session rehydration on refresh), `POST /auth/log-out`.
- **Dashboard** — every number and list on the Hospital Admin dashboard comes
  from real endpoints: `/patient`, `/doctor`, `/staff`, `/appointment`. There's
  no dedicated `/dashboard/stats`-style endpoint in this backend, so:
  - Stat card counts come from a page's `totalElements`.
  - The 6-month trend chart, department breakdown, and today's status
    breakdown are computed client-side by paging through the relevant list
    endpoint and bucketing the results — reasonable at hospital scale, not
    meant for very large datasets.
  - There's no billing/revenue or bed-occupancy data in this backend, so the
    "Balance" and "Room occupancy" panels from the reference image were
    swapped for panels backed by real data instead (appointment status
    breakdown, department load) rather than being faked.

## What's scaffolded but not built out

The sidebar links to Patients, Doctors, Staff, Departments, Appointments,
Queue, and Medical Records — these render a placeholder page for now. The
API modules for patients/doctors/staff/appointments already exist under
`src/lib/api/`, so building out each list/detail screen is mostly UI work
from here.

## Structure

```
src/
  lib/            axios client, auth calls, per-resource API modules
  context/        AuthContext (login, hospital selection, session)
  components/     Sidebar, Topbar, layout shell, shared UI (Card, StatCard)
  hooks/          useDashboardData — aggregates all dashboard data fetching
  pages/
    dashboard/    AdminDashboard + its widgets
    Login.jsx, SelectHospital.jsx, ComingSoon.jsx
```
