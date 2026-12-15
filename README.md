# BrainBites
- **Live Application:** https://brainbitesgames.vercel.app/
- **Video Demo:** https://youtu.be/q09zYPkPZJM?si=S9CJoMOfE1QNAUoX

BrainBites is a full-stack daily puzzle and brain-training web platform built with React, Vite, Express, and MongoDB. It features an interactive daily word challenge (**Heatword**), a playable puzzle archive (**Daily Brain Teaser**, **Logic Puzzles**, **Memory Match**, and **Word Scramble**), live category leaderboards, streak tracking, and role-based workspaces for **Players**, **Creators**, and **Administrators**.

---

## Key Features

- **Heatword:** Daily Heatword resets at local midnight. The server hashes each date with the BrainBites site salt and a private server key, then saves the selected word when the first round starts. A word already scheduled for the date takes precedence. Infinite Heatword offers unlimited rounds in the browser without saving results.
- **Puzzle Library & Archive:** Published puzzle catalog with search, category filtering, and interactive archive games.
- **Scoring, Streaks & Leaderboards:** Verified Daily Heatword wins earn ranked points and count toward streaks.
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

- **Node.js 24 LTS** and **npm**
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

3. **(Optional) Seed an empty demo database.** Set `MONGODB_URI` to a separate database whose name ends with `_demo` or `-demo`, then run:
   ```bash
   node server/seed.js --demo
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
   Vite proxies `/api` requests to `http://127.0.0.1:5000` (or `API_PROXY_TARGET`).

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
npm start
```

Before starting, set `NODE_ENV=production`, `APP_PUBLIC_URL` to the public HTTPS origin, `MONGODB_URI` to the deployment database, and `JWT_SECRET` to a random secret of at least 32 bytes. Express serves the built frontend and `/api` on the same origin. Leave `VITE_API_BASE_URL` unset for this deployment.

- **Direct TLS.** Set `TLS_CERT_FILE` and `TLS_KEY_FILE` to the certificate chain and private key. Set `HOST` and `PORT` to the address and port you intend to serve. For public use, the hostname on the certificate must match `APP_PUBLIC_URL`, and the certificate must be trusted by clients.
- **Reverse proxy.** Keep `HOST=127.0.0.1` and set `HTTPS_BEHIND_PROXY=true`. Terminate TLS at a proxy on the same host and overwrite incoming forwarded headers with the actual client address and HTTPS protocol. Configure plain HTTP to redirect to the fixed HTTPS origin at the proxy.
- **Verification.** Run `npm test` with local MongoDB on `127.0.0.1:27017`. Tests create and remove a disposable database. Run `npm audit` with registry access, verify `/api/health` over HTTPS, and test account recovery with the configured SMTP service if email is enabled. The built-in rate limits are per server process. Deploy a shared limiter at the proxy before scaling to multiple instances.

### Vercel

Import the repository root as a Vite project and select Node.js 24. `vercel.json` builds the frontend into `dist` and routes `/api/*` to the Express function on the same HTTPS origin. Vercel manages the certificate.

Set `MONGODB_URI` to a MongoDB server that the function can reach, and set a persistent random `JWT_SECRET` of at least 32 bytes. Configure these separately for Production and Preview, with a separate preview database. Keep Vercel system environment variables enabled so the function can select the right HTTPS URL. `APP_PUBLIC_URL` can override that URL, such as for password-reset links on a custom domain. If using account recovery, configure `SMTP_URL` and `SMTP_FROM` for that environment.

After deployment, verify `/api/health`, sign-in, and a ranked Heatword solve on the hosted URL. For a legacy database, run the existing workspace migration once through the standalone server before switching traffic. The built-in rate limits apply per function instance. Daily reminder emails need a separate scheduled job on Vercel.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB connection URI (`MONGO_URI` also accepted) |
| `JWT_SECRET` | Yes | — | Secret key used to sign session tokens |
| `JWT_EXPIRES_IN` | No | `1d` | Token & cookie lifetime (e.g., `30m`, `1d`, or seconds) |
| `PORT` | No | `5000` | Port for the Express API server |
| `HOST` | No | `127.0.0.1` | Address the server binds to |
| `TLS_CERT_FILE`, `TLS_KEY_FILE` | Direct TLS | | Certificate chain and private key paths |
| `HTTPS_BEHIND_PROXY` | Proxy TLS | `false` | Accept HTTPS forwarding from a loopback reverse proxy |
| `CORS_ORIGINS` | No | Localhost origins | Comma-separated allowed HTTP(S) origins |
| `SESSION_COOKIE_SAME_SITE` | No | `lax` | Cookie `SameSite` policy (`lax`, `strict`, `none`) |
| `API_PROXY_TARGET` | No | `http://127.0.0.1:5000` | Vite dev/preview proxy target for `/api` |
| `VITE_API_BASE_URL` | No | `""` | Base URL for API calls in separate-origin builds |
| `APP_PUBLIC_URL` | Production or SMTP | — | Public app URL. Use HTTPS in production. |
| `SMTP_URL` | No | — | SMTP relay connection URL for emails |
| `SMTP_FROM` | If SMTP set | — | Sender email address |
| `REMINDER_HOUR_UTC` | No | `9` | UTC hour (`0–23`) for daily opt-in player reminders |

---

## API Documentation

All endpoints are prefixed with `/api`. Protected routes authenticate via the HTTP-only session cookie issued on login. Error responses return JSON with an `error` or `message` field.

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
| `GET` | `/api/puzzles?page=1&limit=24` | Public | List published, non-blocked puzzle metadata. Also supports `type` and `search`. |
| `GET` | `/api/puzzles/:id` | Public | Get a published puzzle by ObjectId or slug |
| `POST` | `/api/puzzles/:id/answer` | Public | Check a published written puzzle answer |
| `POST` | `/api/puzzles` | `Creator`, `Administrator` | Create a new puzzle draft |
| `PATCH` | `/api/puzzles/:id` | `Creator` (owner), `Administrator` | Update puzzle details |
| `PATCH` | `/api/puzzles/:id/status` | `Creator` (owner), `Administrator` | Toggle puzzle `Draft` / `Published` status |
| `GET` | `/api/heatword/daily?timeZone=Asia/Riyadh` | Public | Get daily Heatword metadata for the local date, with the answer hidden |
| `POST` | `/api/heatword/attempts` | Public | Start or resume a daily attempt. Takes `timeZone` and, for guests resuming a round, `attemptId`. |
| `POST` | `/api/heatword/guess` | Public | Grade a guess against a daily attempt in the supplied `timeZone` |

**Example — Grade Heatword Guess (`POST /api/heatword/guess`)**

Request:
```json
{
  "guess": "PLANT",
  "attemptId": "ca411833-d923-4c21-9655-c7840dc36d2a",
  "expectedGuesses": 0
}
```

Response (`200 OK`):
```json
{
  "id": "ca411833-d923-4c21-9655-c7840dc36d2a",
  "maxGuesses": 3,
  "ranked": true,
  "guesses": [{ "word": "PLANT", "colors": ["cold", "warm", "exact", "present-hot", "cold"] }],
  "won": false,
  "finished": false,
  "answer": null,
  "timeSeconds": null
}
```

---

### Scores, Leaderboards & Dashboard (`/api/scores`, `/api/leaderboard`, `/api/dashboard`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/scores` | Authenticated | Record the caller's verified daily Heatword win. Retrying returns the same score. |
| `GET` | `/api/leaderboard?category=overall&limit=50` | Public | Ranked players by verified, unflagged scores |
| `GET` | `/api/dashboard/stats` | Authenticated | Personal stats, recent scores, and overview totals |

**Example — Submit Score (`POST /api/scores`)**

Request:
```json
{
  "attemptId": "ca411833-d923-4c21-9655-c7840dc36d2a"
}
```

Response (`200 OK`):
```json
{
  "score": {
    "_id": "665f2b3c4d5e6f7a8b9c0e1f",
    "category": "heatword",
    "points": 920
  },
  "stats": {
    "completedCount": 15,
    "currentStreak": 4,
    "longestStreak": 7,
    "scores": {
      "overall": 4250,
      "word": 0,
      "crossword": 0,
      "heatword": 4250
    }
  }
}
```

Historical score records remain available for audit. Public rankings and player streaks use verified scores recorded by the new attempt flow.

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
