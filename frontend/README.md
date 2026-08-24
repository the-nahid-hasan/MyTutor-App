# MyTutor Frontend (v2 — redesigned)

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS.

## Stack

- **UI**: shadcn-style components on Radix primitives, lucide-react icons, sonner toasts, next-themes (light/dark)
- **Forms**: react-hook-form + zod
- **Charts**: recharts (admin dashboard)
- **Realtime**: socket.io-client (chats), ZegoUIKitPrebuilt (meeting rooms)

## Getting started

```bash
cp .env.local.example .env.local   # fill in API/Google/Zego values
npm install
npm run dev                        # http://localhost:3000
```

The backend is expected at `http://localhost:3001/api` (see `.env.local.example`).

## Structure

```
src/
├── app/
│   ├── (auth)/            # signin/signup (student, teacher), admin login,
│   │                      # verify-email, forgot-password, change email/password
│   ├── (root)/            # authenticated app: home feed, tutors, posts,
│   │                      # meetings, chats, payments, profile
│   ├── (dashboard)/       # admin console (/dashboard/*)
│   └── meeting-room/[id]/  # Zego video room (bare layout)
├── components/
│   ├── ui/                # design-system primitives (button, card, overlays…)
│   ├── auth/ admin/ layout/ post/ guards/
├── context/               # AuthProvider (cookie-backed) + Providers
├── hooks/                 # use-chat (socket.io)
├── lib/                   # api client, types, utils
└── middleware.ts          # edge cookie guard for protected routes
```

## Notes

- Auth uses httpOnly `token` + readable `user` cookies set by the backend; `AuthProvider` hydrates from them.
- All toasts go through `sonner`; theme through `next-themes` (single system).
- Removed legacy deps (Chakra, MUI, NextUI, flowbite, daisyui, FontAwesome, react-toastify, react-hot-toast, …).
