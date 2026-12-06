# BrainBites

BrainBites is a full-stack daily puzzle and brain-training web platform built with React, Vite, Express, and MongoDB. It features an interactive daily word challenge (**Heatword**), a playable puzzle archive (**Daily Brain Teaser**, **Logic Puzzles**, **Memory Match**, and **Word Scramble**), live category leaderboards, streak tracking, and role-based workspaces for **Players**, **Creators**, and **Administrators**.

---

## Key Features

- **Daily Heatword Challenge:** Server-graded 5-letter word deduction game with positional and alphabetical-temperature clues (`exact`, `present`, `present-hot`, `present-warm`, `hot`, `warm`, `cold`).
- **Puzzle Library & Archive:** Published puzzle catalog with search, category filtering, and interactive archive games.
- **Scoring, Streaks & Leaderboards:** Server-validated score calculation, daily UTC streak tracking, and live rankings across `overall`, `word`, `crossword`, and `heatword` categories.
- **Authentication & RBAC:** HTTP-only cookie + JWT session authentication, password reset via email, opt-in daily reminders, and role-based access control (`Guest`, `Player`, `Creator`, `Administrator`).
- **Creator Studio:** Draft, edit, preview, publish/unpublish puzzles, and review player feedback.
- **Admin Moderation & Audit:** User search/suspension/role management, puzzle moderation holds, and score flagging with automatic leaderboard adjustments.
- **Accessible Neo-Brutalist UI:** Light/dark theme persistence, keyboard-navigable game boards, and responsive layouts.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, CSS Modules, Lucide Icons |
| **Backend** | Node.js, Express 5, Mongoose 9 |
| **Database** | MongoDB (Atlas or local instance) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, HTTP-only cookies, CORS & origin checks |
| **Email (Optional)** | Nodemailer (password resets & daily player reminders) |

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)

### Installation & Local Development

1. **Install dependencies:**
   ```bash
   npm ci
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` in the repository root and fill in the required values:
   ```bash
   cp .env.example .env
   ```
   Generate a secure `JWT_SECRET`:
   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. **(Optional) Seed initial puzzles and leaderboard data:**
   ```bash
   node server/seed.js
   ```

4. **Start the backend API server:**
   ```bash
   npm run server
   ```
   The API listens on `PORT` (default `5000`). Verify connectivity at `GET /api/health`.

5. **Start the frontend development server** (in a second terminal):
   ```bash
   npm run dev
   ```
   Vite proxies `/api` requests to `http://localhost:5000` (or `API_PROXY_TARGET`).

### Provisioning the First Administrator

1. Start the API and frontend, then register a new account via the **Register** page.
2. Promote that account to `Administrator`:
   ```bash
   npm run admin:bootstrap -- you@example.com
   ```
3. Sign in with that account to access the **Administration** workspace. Repeat runs are no-ops once an administrator exists.

### Production Build

```bash
npm run build
npm run preview
```

For production deployments, set `NODE_ENV=production` behind HTTPS. If hosting the frontend and API on separate origins, configure `VITE_API_BASE_URL` at build time, list allowed origins in `CORS_ORIGINS`, and set `SESSION_COOKIE_SAME_SITE=none`.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB connection URI (`MONGO_URI` also accepted) |
| `JWT_SECRET` | Yes | — | Secret key used to sign session tokens |
| `JWT_EXPIRES_IN` | No | `1d` | Token & cookie lifetime (e.g., `30m`, `1d`, or seconds) |
| `PORT` | No | `5000` | Port for the Express API server |
| `CORS_ORIGINS` | No | Localhost origins | Comma-separated allowed HTTP(S) origins |
| `SESSION_COOKIE_SAME_SITE` | No | `lax` | Cookie `SameSite` policy (`lax`, `strict`, `none`) |
| `API_PROXY_TARGET` | No | `http://localhost:5000` | Vite dev/preview proxy target for `/api` |
| `VITE_API_BASE_URL` | No | `""` | Base URL for API calls in separate-origin builds |
| `APP_PUBLIC_URL` | If SMTP set | — | Public frontend URL for password reset links |
| `SMTP_URL` | No | — | SMTP relay connection URL for emails |
| `SMTP_FROM` | If SMTP set | — | Sender email address |
| `REMINDER_HOUR_UTC` | No | `9` | UTC hour (`0–23`) for daily opt-in player reminders |

---

## API Documentation

All endpoints are prefixed with `/api`. Protected routes authenticate via the HTTP-only session cookie issued on login/registration. Error responses return JSON with an `error` or `message` field and standard HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`, `503`).

### Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns API and MongoDB connection readiness |

---

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `Player` account |
| `POST` | `/api/auth/login` | Public | Authenticate and set HTTP-only session cookie |
| `POST` | `/api/auth/logout` | Public | Revoke active session and clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile and role |
| `POST` | `/api/auth/password-reset/request` | Public | Send a 30-minute password reset link |
| `POST` | `/api/auth/password-reset` | Public | Reset password using a valid token |
| `PATCH` | `/api/auth/preferences` | `Player` | Update daily email reminder opt-in |

**Example — Register (`POST /api/auth/register`)**

Request:
```json
{
  "username": "cipher_fox",
  "email": "fox@example.com",
  "password": "StrongPassword123!",
  "dailyReminder": true
}
```

Response (`201 Created`):
```json
{
  "success": true,
  "user": {
    "id": "665f1a2b3c4d5e6f7a8b9c0d",
    "username": "cipher_fox",
    "email": "fox@example.com",
    "role": "Player",
    "active": true
  }
}
```

---

### User Management (`/api/users`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users?search=&status=All` | `Administrator` | List/search users (`All`, `Active`, `Suspended`) |
| `PATCH` | `/api/users/:id/status` | `Administrator` | Suspend or restore a user account (`{ active }`) |
| `PATCH` | `/api/users/:id/role` | `Administrator` | Update a user's role (`{ role }`) |

---

### Puzzles & Daily Heatword (`/api/puzzles`, `/api/heatword`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/puzzles?type=&search=` | Public | List published, non-blocked puzzles |
| `GET` | `/api/puzzles/:id` | Public | Get a published puzzle by ObjectId or slug |
| `POST` | `/api/puzzles` | `Creator`, `Administrator` | Create a new puzzle draft |
| `PATCH` | `/api/puzzles/:id` | `Creator` (owner), `Administrator` | Update puzzle details |
| `PATCH` | `/api/puzzles/:id/status` | `Creator` (owner), `Administrator` | Toggle puzzle `Draft` / `Published` status |
| `GET` | `/api/heatword/daily?round=0` | Public | Get daily Heatword metadata (without answer) |
| `POST` | `/api/heatword/guess` | Public | Grade a 5-letter guess on the server |

**Example — Grade Heatword Guess (`POST /api/heatword/guess`)**

Request:
```json
{
  "guess": "PLANT",
  "attemptNumber": 1,
  "round": 0
}
```

Response (`200 OK`):
```json
{
  "guess": "PLANT",
  "colors": ["cold", "warm", "exact", "present-hot", "cold"],
  "won": false,
  "finished": false,
  "answer": null
}
```

---

### Scores, Leaderboards & Dashboard (`/api/scores`, `/api/leaderboard`, `/api/dashboard`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/scores` | Authenticated | Record a puzzle completion and update streaks |
| `GET` | `/api/leaderboard?category=overall&limit=50` | Public | Ranked players (`overall`, `word`, `crossword`, `heatword`) |
| `GET` | `/api/dashboard/stats` | Authenticated | Personal stats, recent scores, and overview totals |

**Example — Submit Score (`POST /api/scores`)**

Request:
```json
{
  "puzzleId": "heatword-daily",
  "category": "heatword",
  "guessesUsed": 2,
  "timeSeconds": 45,
  "completed": true
}
```

Response (`201 Created`):
```json
{
  "score": {
    "id": "665f2b3c4d5e6f7a8b9c0e1f",
    "category": "heatword",
    "points": 920
  },
  "playerStats": {
    "completedCount": 15,
    "currentStreak": 4,
    "longestStreak": 7,
    "scores": {
      "overall": 4250,
      "word": 1200,
      "crossword": 950,
      "heatword": 2100
    }
  }
}
```

---

### Feedback & Admin Audit (`/api/feedback`, `/api/admin/audit`, `/api/workspace`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/feedback` | `Creator`, `Administrator` | List player feedback for owned/all puzzles |
| `POST` | `/api/feedback` | Authenticated | Submit feedback on a published puzzle |
| `PATCH` | `/api/feedback/:id` | `Creator`, `Administrator` | Toggle feedback reviewed status |
| `GET` | `/api/admin/audit?flagged=` | `Administrator` | List recent score submissions |
| `PATCH` | `/api/admin/audit/:id/flag` | `Administrator` | Flag/unflag a score and adjust player totals |
| `GET/POST/PATCH` | `/api/workspace/*` | Authenticated (`Creator`/`Administrator`) | Workspace puzzle management, moderation, and audit |

---

## Project Structure

```text
BrainBites/
├── public/                 # Static assets
├── server/                 # Express API & MongoDB layer
│   ├── auth/               # Session token utilities
│   ├── config/             # Environment validation, DB connection & migrations
│   ├── controllers/        # Auth, password reset, and user controllers
│   ├── middleware/         # JWT authentication & RBAC guards
│   ├── models/             # Mongoose schemas (User, Session, Puzzle, Score, etc.)
│   ├── routes/             # REST API route handlers
│   ├── scripts/            # Admin bootstrap script
│   ├── services/           # Email & reminder scheduler
│   ├── utils/              # Server-side scoring & streak helpers
│   ├── app.js              # Express app configuration
│   ├── seed.js             # Sample data seeder
│   └── server.js           # Server entry point
├── src/                    # React frontend
│   ├── components/         # Common UI, layout, and page sections
│   ├── data/               # Fallback client fixtures
│   ├── api.js              # Centralized API client
│   ├── App.jsx             # Root router and auth/theme state
│   └── main.jsx            # React DOM entry point
├── .env.example            # Environment variable template
├── package.json            # Scripts and dependencies
└── vite.config.js          # Vite & API proxy configuration
```
