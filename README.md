# 🎓 MyTutor — AI-Powered Online Tutoring & Tuition Marketplace

**MyTutor** is a full-stack tutoring marketplace and live online classroom platform that connects **students** looking for personalized academic help with **qualified tutors**. From posting tuition requirements and discovering AI-matched teachers to chatting in real time, paying securely via SSLCommerz, and attending live video classes with an interactive whiteboard — MyTutor handles the entire learning workflow in one place.

---

## 📖 Project Book & Documentation (PDF)

Read the full academic documentation and project overview directly from the repository:

| Document | Description | Link |
| :--- | :--- | :--- |
| **Project Abstract** | Concise overview, objectives, and key highlights of MyTutor | [📄 View Project Abstract (PDF)](./Md_Nahid_Hasan_MyTutor_Project_Abstract.pdf) |
| **Complete Project Report (Book)** | Detailed architecture, system design, implementation, and evaluation | [📘 View Project Report / Book (PDF)](./Md_Nahid_Hasan_MyTutor_Project_Report.pdf) |

---

## 🌟 What Does MyTutor Do?

1. **Students** create tuition posts specifying medium (*Bangla version*, *English version*, *English medium*), class level, subject, preferred schedule, and budget — with optional **AI-generated post descriptions**.
2. **Smart AI Matching** ranks the best-fit tutors based on subject, class, skills, education, location, and student ratings — both in the **Tutors Directory** and directly inside each **Tuition Post**.
3. **Teachers (Tutors)** browse open tuition requests, draft tailored applications using **AI Proposal Draft**, and connect with students.
4. **Real-Time Chat & Live Video Classes** let students and tutors coordinate via Socket.IO messaging (with **AI Summary** & **AI Reply** helpers), pay securely via **SSLCommerz**, and join live **ZegoCloud Video + SuperBoard Whiteboard** classrooms.
5. **24/7 MyTutor AI Chatbot** helps users navigate the platform, solves study questions (text & uploaded problem photos) in **English and Bangla**, and lets users **notify the platform Admin** directly if they need human support.

---

## 📸 Website Preview & Screenshots

### 🏠 Landing Page & Global AI Assistant
Clean landing experience introducing the platform, live platform statistics, and role-based onboarding, paired with a floating **MyTutor AI Assistant** accessible across every page.

| Landing Page | Bilingual AI Chatbot (Study & Platform Help) |
| :---: | :---: |
| ![MyTutor Landing Page](./docs/screenshots/01-landing-page.png) | ![MyTutor AI Chatbot](./docs/screenshots/02-ai-chatbot.png) |

---

### 🔐 Authentication & Tuition Feed
Role-based sign-in and sign-up flows (Student, Teacher, Admin) with email verification and Google OAuth, leading to a filterable feed of open tuition requests.

| Student Sign In | Tuition Posts Feed & Filters |
| :---: | :---: |
| ![Student Sign In](./docs/screenshots/03-student-signin.png) | ![Tuition Posts Home Feed](./docs/screenshots/04-home-feed.png) |

---

### ✨ AI Tutor Matching & Smart Post Creation
Describe what kind of tutor you need in natural language on `/tutors`, generate clear tuition descriptions in `/create-post`, and get AI-ranked tutor recommendations directly on `/post/[id]`.

| Smart AI Tutor Match (`/tutors`) | AI Post Description Generator (`/create-post`) |
| :---: | :---: |
| ![Smart AI Tutor Match](./docs/screenshots/05-tutors-ai-match.png) | ![AI Post Description Generator](./docs/screenshots/06-create-post-ai.png) |

---

### 🎯 Post Recommendations & Tutor Profiles
Students receive AI-ranked tutor matches with match percentages and reasons, and can inspect verified tutor profiles, education, skills, and student reviews before starting a chat or booking a session.

| AI Recommended Tutors on Post (`/post/[id]`) | Tutor Profile & Feedback (`/profile/[id]`) |
| :---: | :---: |
| ![AI Recommended Tutors](./docs/screenshots/07-post-detail-ai-match.png) | ![Tutor Profile Page](./docs/screenshots/08-tutor-profile.png) |

---

## 🚀 Core Features

### 🤖 AI-Powered Capabilities (Google Gemini + Smart Fallback)
* **Smart AI Tutor Match (`/tutors`):** Natural-language search in Bangla or English that scores and ranks tutors by skills, education, location, bio, and ratings.
* **AI Recommended Tutors (`/post/[id]`):** Suggests top-matching teachers for a student's tuition post with match percentages and explanations.
* **AI Writing Assistants:**
  * **Generate Post Description** in `/create-post` based on medium, class, subject, schedule, and budget.
  * **AI Draft Proposal** for teachers applying to a student's tuition post.
* **Global AI Chatbot Widget (`AIChatbot`):**
  * Answers platform how-to questions and step-by-step academic doubts in Bangla & English.
  * Supports **image uploads** so students can attach photos of math/science problems.
  * Built-in **Notify Admin** workflow that saves inquiries into the database (`Notification` model) and alerts platform admins on `/dashboard`.
* **In-Chat AI Helpers (`/chats`):** One-click **AI Summary** of recent messages and **AI Reply** drafting inside 1-on-1 conversations.
* **Resilient Fallback Mode:** If `GEMINI_API_KEY` is not configured or rate-limited, all AI endpoints automatically switch to deterministic matching and template/guidance fallbacks so the app never breaks.

### 👥 User & Role Management
* **Three Roles:** `STUDENT`, `TEACHER`, and `ADMIN`.
* **Auth & Verification:** JWT + cookie-based sessions, email OTP/token verification, password reset, and Google OAuth.
* **Rich Profiles:** Profile & cover image uploads, bio, `#`-separated skills & education history, location, and public rating summaries.

### 📚 Tuition Marketplace & Booking Flow
* **Create, Edit & Manage Posts:** Students publish tuition requests with subject, class level, medium, fees, date, and duration.
* **Applications (`TutorRequest`):** Teachers express interest with personalized comments; students review applicants and start chats.
* **Booking & Payments (`SSLCommerz`):** Integrated SSLCommerz payment initiation, success/fail/cancel callbacks, IPN handling, and payment history.

### 💬 Real-Time Chat & Video Classroom
* **Socket.IO Messaging (`/chats`):** Instant text & image sharing, online presence tracking, typing indicators, delivery/read status, and message search.
* **Live Video & Whiteboard (`/meeting-room/[id]`):** Powered by **ZegoCloud UIKit** + **Zego SuperBoard** interactive whiteboard, with scheduled meeting reminders via `node-cron` and Nodemailer.

### 🛡️ Security & Admin Dashboard
* **Security Middleware:** Helmet-style security headers, input sanitization, XSS/SQLi detection, per-route rate limiters, and account status enforcement (`active` / `blocked`).
* **Admin Panel (`/dashboard`):** Platform analytics charts, user/post/payment management, and an **AI Chatbot Support Notifications** feed.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI, Chakra UI, MUI, Recharts, Lucide & React Icons |
| **Backend** | Node.js, Express.js, TypeScript, Zod validation, Winston logger, Multer, Nodemailer, `node-cron` |
| **Database** | PostgreSQL with Prisma ORM (`backend/prisma/schema.prisma`) |
| **AI Integration** | Google Gemini API (`@google/genai`, default `gemini-2.5-flash`) with built-in local fallback |
| **Real-Time & Video** | Socket.IO (Chat & Presence), ZegoCloud UIKit + Zego SuperBoard (Video + Whiteboard) |
| **Auth & Payments** | JWT, Express Session, Passport Google OAuth 2.0, SSLCommerz (`sslcommerz-lts`) |

---

## 📁 Project Structure

```text
MyTutor-App/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma         # PostgreSQL models (User, Post, TutorRequest, Chat, Meeting, Payment, Rating, Notification)
│   ├── src/
│   │   ├── config/               # Passport OAuth & Express rate limiters
│   │   ├── controllers/          # Route controllers (auth, post, porfile, chat, meeting, payment, rating, dashboard, admin, ai)
│   │   ├── middlewares/          # Auth, RBAC, route restrictions, security headers/sanitization, error handler
│   │   ├── routes/               # Express API routers mounted under /api
│   │   ├── services/             # AI (Gemini + fallback), email, Google auth, logger, meeting reminders, websocket
│   │   ├── utils/                # Auth helpers, Multer upload, OTP, ownership checks
│   │   ├── index.ts              # Express + Socket.IO server entrypoint
│   │   └── secrets.ts            # Environment variable loading & validation
│   ├── tests/                    # Auth & AI unit/security test scripts
│   └── .env.example              # Backend environment template
├── frontend/
│   ├── public/                   # Static SVG illustrations & default avatars
│   └── src/
│       ├── _lib/                 # Axios client (api.ts) & AI API client (aiApi.ts)
│       ├── app/
│       │   ├── (auth)/           # Sign in, sign up, admin login, password reset, email verification
│       │   ├── (root)/           # Home feed, tutors, create-post, post/[slug], chats, meeting, payment-history, profile/[slug]
│       │   ├── (dashboard)/      # Admin analytics dashboard & management pages
│       │   └── (meeting-room)/   # ZegoCloud live video + whiteboard room
│       ├── components/           # Navbar, Footer, AI Chatbot, Chat UI, RouteGuards, Admin components
│       ├── context/              # AuthProvider, ThemeProvider
│       └── hooks/                # useChat, useWebSocket, permission hooks
├── docs/
│   └── screenshots/              # Website UI screenshots used in this README
├── Md_Nahid_Hasan_MyTutor_Project_Abstract.pdf  # Project abstract PDF
├── Md_Nahid_Hasan_MyTutor_Project_Report.pdf    # Complete project report / book PDF
└── README.md
```

---

## ⚡ Getting Started

### Prerequisites
* **Node.js** 18+ (tested with Node 24)
* **PostgreSQL** 14+ (local or cloud, e.g., Neon / Supabase / local Postgres)
* **npm**

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/nahid515023/MyTutor-App.git
cd MyTutor-App
```

### 2️⃣ Setup & Run the Backend
```bash
cd backend
npm install

# Copy and configure environment variables
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL `DATABASE_URL`, `JWT_SECRET`, and optional integrations (`GEMINI_API_KEY`, `EMAIL`, `GOOGLE_CLIENT_ID`, `STORE_ID`, etc.):

```env
DATABASE_URL="postgresql://username:password@localhost:5432/mytutor_db"
JWT_SECRET="your-super-secret-jwt-key"
SESSION_SECRET="your-super-secret-session-key"
PORT=3001
NODE_ENV=development
CLIENT_URL="http://localhost:3000"
FRONTEND_URL="http://localhost:3000"

# Optional: Enable full Google Gemini AI responses (fallback works without a key)
GEMINI_API_KEY="your-google-gemini-api-key"
GEMINI_MODEL="gemini-2.5-flash"
```

Run Prisma and start the backend server:
```bash
npx prisma generate
npm run migrate
npm run dev
```
The backend API and Socket.IO server will run at `http://localhost:3001`.

### 3️⃣ Setup & Run the Frontend
```bash
cd ../frontend
npm install

# Create frontend/.env.local
```
Configure `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL="http://localhost:3001/api"
NEXT_PUBLIC_API_URL_IMAGE="http://localhost:3001"
NEXT_PUBLIC_SOCKET_URL="http://localhost:3001"
NEXT_PUBLIC_GOOGLE_CLIENT_ID="your-google-client-id"
NEXT_PUBLIC_APPID="your-zegocloud-app-id"
NEXT_PUBLIC_SERVER_SECRET="your-zegocloud-server-secret"
```

Start the Next.js development server:
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 📡 Key API Endpoints (`/api`)

| Module | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /signup`, `POST /login`, `POST /google`, `PUT /verify`, `POST /forgot-password`, `POST /reset-password/:ResetToken/:userId`, `GET /me`, `POST /logout` |
| **AI & Chatbot** | `/api/ai` | `GET /status`, `POST /chatbot`, `POST /notify-admin`, `POST /recommend-tutors`, `POST /generate-post-description`, `POST /generate-proposal`, `POST /chat-summary`, `POST /chat-suggest-reply`, `GET /admin-notifications` |
| **Profile** | `/api/profile` | `GET /allTutors`, `GET /:id`, `POST /update-profile`, `POST /update-image`, `POST /update-cover`, `POST /change-password/:userId`, `POST /change-email/:userId` |
| **Posts** | `/api/posts` | `GET /`, `GET /:id`, `POST /`, `PUT /updatePost/:id`, `DELETE /:id`, `GET /my-post/:userId`, `PUT /booked/:postId`, `GET /request/:postId`, `POST /request/:postId`, `DELETE /request/:postId` |
| **Chat** | `/api/chat` | `GET /users/connected/:userId`, `POST /users/connect/:contactUserId`, `DELETE /users/connect/:contactUserId`, `GET /chats/:connectedId`, `POST /chats`, `DELETE /chats/:id`, `POST /upload-image` |
| **Meetings** | `/api/meeting` | `GET /:postId`, `GET /get/:userId/:role`, `GET /upcoming/:userId`, `POST /create`, `PUT /:meetingId`, `DELETE /:postId`, `POST /send-notifications` |
| **Payments** | `/api/payment` | `POST /create`, `POST /success/:tran_id`, `POST /fail/:tran_id`, `POST /cancel/:tran_id`, `POST /ipn`, `GET /history/:userId` |
| **Ratings** | `/api/rating` | `POST /review`, `GET /:id`, `GET /allRatingByUser/:userId` |
| **Dashboard & Admin** | `/api/dashboard`, `/api/admin` | `GET /dashboard/public-stats`, `GET /dashboard/analytics`, `GET /admin/users`, `GET /admin/posts`, `GET /admin/payments`, `GET /admin/reports` |

---

## 🧪 Running Tests & Builds

```bash
# Backend TypeScript build & AI/security tests
cd backend
npm run build
npx ts-node --files tests/ai.test.ts

# Frontend ESLint & production build
cd ../frontend
npm run lint
npm run build
```

---

## 📄 License

This project is licensed under the **ISC License**.

## 👤 Author

* **Nahid** — [@nahid515023](https://github.com/nahid515023)
