# EduTrack — School Attendance Management System (Frontend)

Next.js (App Router) + React + TypeScript + Tailwind CSS frontend for the School Attendance Management System.

## Portals Included
- **Admin Portal**: KPI cards, 14-day attendance trend chart, class comparisons, low-attendance alerts (`<75%`), student/teacher/class/session CRUD, inline attendance edits with audit reasons, leave approvals, audit logs, and Excel/PDF exports.
- **Teacher Portal**: Daily attendance marking (`Present`, `Absent`, `Late`, `Half-Day`), duplicate submission protection, inline edits with reason, 15-minute classroom QR code generator, student attendance summary, class reports (Excel/PDF), and leave approvals.
- **Student Portal**: Personal attendance percentage, monthly breakdown, daily records, QR token check-in, leave applications, and notifications.
- **Parent Portal**: Child switcher, attendance stats, monthly reports (Excel/PDF), absence & low-attendance alerts, and leave requests.

## Local Setup

```bash
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` if your FastAPI backend is not on `http://127.0.0.1:8000/api`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/api npm run dev
```

Open `http://localhost:3000`.

## Production Build

```bash
npm run build
npm start
```

## Run with Docker

```bash
docker compose up --build
```
