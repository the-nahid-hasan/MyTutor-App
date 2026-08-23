# MyTutor

A tutoring marketplace connecting students and tutors across Bangladesh — post
tuition requests, chat in real time, hold online classes and pay securely.

## Monorepo

| App | Stack | Port |
|---|---|---|
| `backend/` | NestJS 11, Prisma 6, PostgreSQL, Socket.io, @nestjs/schedule, JWT-cookie auth, SSLCommerz | 3001 |
| `frontend/` | Next.js 15 (App Router), React 19, Tailwind, shadcn-style UI, sonner, next-themes | 3000 |

## Quick start

### Backend

```bash
cd backend
cp .env.example .env          # set DATABASE_URL, JWT_SECRET, email creds…
npm install
npx prisma migrate dev        # or: npm run db:generate for existing DB
npm run create-admin          # first-run admin account (interactive)
npm run dev                   # http://localhost:3001
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local   # API URL, Google + Zego keys
npm install
npm run dev                        # http://localhost:3000
```

## Features

- **Auth** — email/password with OTP verification, Google sign-in, admin
  console login, forgot/reset password, account lockout protection
- **Tuition posts** — students post requests (medium/class/subject/fee);
  tutors apply with a note; booking + SSLCommerz payment flow (sandbox)
- **Meetings** — schedule/reschedule/cancel, email reminders (cron, 30 min
  before start), Zego video rooms, post-session star ratings & reviews
- **Real-time chat** — socket.io conversations, online presence, typing
  indicators, read receipts, image sharing
- **Profiles** — cover/avatar upload, skills, education, tutor reviews
- **Admin console** — analytics dashboard, user/post/meeting/payment
  moderation, email-verification queue

## Backend module map

`auth` `posts` `profile` `meeting` `payment` `chat` (+ gateway) `rating`
`admin` (+ dashboard controller) `health` `prisma` `mail` — shared
infrastructure in `src/common` (guards, filters, decorators, utils).

API surface is mounted under `/api/*` and is contract-compatible with the
previous Express implementation.
