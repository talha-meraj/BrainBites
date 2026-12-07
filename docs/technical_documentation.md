# BrainBites Technical Documentation

## 1. System Overview

BrainBites is a full-stack web application for daily word and logic puzzles, player progression tracking, community leaderboards, and role-based content moderation.

- **Frontend:** React 19 Single-Page Application bundled with Vite 8 and styled with CSS Modules + CSS custom properties (`src/`).
- **Backend:** Node.js + Express 5 REST API (`server/`).
- **Database:** MongoDB via Mongoose 9 (`server/models/`).
- **Authentication:** JWT-backed HTTP-only session cookies with server-side session revocation (`server/models/Session.js`, `server/middleware/authMiddleware.js`).

---

## 2. Architecture

### 2.1 High-Level Request Flow

1. **Client (`src/`):** Components invoke centralized fetch helpers in `src/api.js` (using relative `/api/...` paths in development/same-origin deployments or `VITE_API_BASE_URL` in split-origin builds).
2. **Proxy / CORS (`vite.config.js`, `server/app.js`):** Vite proxies `/api` to the Express server (`http://localhost:5000` by default). Express validates `Origin` headers on state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) against `CORS_ORIGINS` and the `Host` header.
3. **Middleware (`server/middleware/authMiddleware.js`):** Protected routes verify the HTTP-only JWT cookie, confirm the backing `Session` document is active and unrevoked, and check that `User.sessionVersion` and `User.active` match before attaching `req.user`.
4. **Controllers & Routes (`server/controllers/`, `server/routes/`):** Validate payloads, execute business logic (puzzle grading, score calculation, streak updates, moderation), and persist data via Mongoose models.

### 2.2 Backend Module Layout

| Directory / File | Responsibility |
| :--- | :--- |
| `server/server.js` | Loads environment config, connects to MongoDB, initializes indexes, runs workspace migrations, and starts HTTP + reminder scheduler |
| `server/app.js` | Configures Express middleware (CORS, origin guard, JSON error handler, cookies) and mounts all `/api/*` route modules |
| `server/config/env.js` | Validates `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, and optional SMTP settings at startup |
| `server/config/db.js` | Establishes the Mongoose connection |
| `server/config/workspaceMigration.js` | Aligns legacy workspace documents with current `Puzzle`, `Feedback`, and `Score` schemas |
| `server/auth/sessionToken.js` | Signs/verifies JWTs and manages HTTP-only session cookie options |
| `server/middleware/authMiddleware.js` | `authenticate` and `requireRole(...roles)` RBAC guards |
| `server/middleware/authStub.js` | Re-exports `authenticate` as `requireAuth` and `requireRole` for route modules |
| `server/controllers/` | `authController.js`, `passwordController.js`, `userController.js` |
| `server/routes/` | `authRoutes.js`, `userRoutes.js`, `puzzles.js`, `heatword.js`, `scores.js`, `leaderboard.js`, `dashboard.js`, `feedback.js`, `audit.js`, `workspaceRoutes.js` |
| `server/utils/scoring.js` | Server-side point calculation |
| `server/services/mail.js` | Nodemailer transport for password resets and scheduled daily opt-in player reminders |
| `server/scripts/bootstrapAdmin.js` | CLI utility to promote the first `Administrator` account |
| `server/seed.js` | Populates initial published puzzles, daily Heatword challenge, and sample leaderboard records |

---

## 3. Data Model (MongoDB / Mongoose)

| Model | Collection | Key Fields & Purpose |
| :--- | :--- | :--- |
| `User` | `users` | `username`, `email`, `passwordHash`, `role` (`Guest`, `Player`, `Creator`, `Administrator`), `active`, `sessionVersion`, `dailyReminder`, password reset token hash/expiry |
| `Session` | `sessions` | `userId`, `tokenId`, `expiresAt`, `revokedAt` — enables instant server-side session revocation on logout, password reset, or suspension |
| `Puzzle` | `puzzles` | `title`, `slug`, `type`, `level`, `meta`, `description`, `status` (`Draft` / `Published`), `blocked`, `moderationReason`, `creatorId`/`owner`, `plays`, `content`, `answer` (`select: false`) |
| `DailyChallenge` | `dailychallenges` | `date` (`YYYY-MM-DD`, unique), `puzzleId`, `answerWord` (5-letter uppercase), `maxGuesses` |
| `Score` | `scores` | `userId`/`player`, `username`, `puzzleId`/`puzzle`, `category` (`word`, `crossword`, `heatword`), `points`, `timeSeconds`, `guessesUsed`, `completed`, `flagged`, `flagReason`, `reference` |
| `PlayerStats` | `playerstats` | `userId` (unique), `username`, `active`, `completedCount`, `currentStreak`, `longestStreak`, `lastPlayedDate`, `bestTimeSeconds`, `scores` (`overall`, `word`, `crossword`, `heatword`) |
| `Feedback` | `feedbacks` | `puzzleId`/`puzzle`, `userId`/`author`, `owner`, `username`, `text`, `done`/`reviewed`, `decision` |

---

## 4. Security & Access Control

- **Password Storage:** Passwords are hashed using `bcryptjs` (`passwordHash` is excluded from standard user queries).
- **Session Lifecycle:** Login and registration issue an HTTP-only cookie (`SameSite=lax` by default, `Secure` in production). Logout revokes the `Session` record; suspending a user or resetting a password increments `User.sessionVersion`, invalidating all existing tokens.
- **Role-Based Access Control (RBAC):**
  - `Guest` / Public: Browse published puzzles, play unauthenticated demo rounds, view leaderboards, register/login.
  - `Player`: Submit scores, track personal dashboard stats/streaks, submit puzzle feedback, manage reminder preferences.
  - `Creator`: Create/edit owned puzzle drafts, publish/unpublish unblocked puzzles, review feedback on owned puzzles.
  - `Administrator`: Search/suspend/restore users, update roles, moderate/block puzzles, audit and flag/unflag scores.
- **Server-Side Game Integrity:**
  - `GET /api/heatword/daily` omits `answerWord`; `POST /api/heatword/guess` grades guesses on the server and only reveals `answer` once the round is won or exhausted.
  - Daily Heatword uses the player's local calendar date. Signed-in players have one server-recorded daily attempt, and `POST /api/scores` stores one verified win per player and date. Guests resume on the same browser.
  - Infinite Heatword grades with the same rules in the browser and keeps progress only in memory for the current round.
  - Leaderboards and player streaks are derived from verified score records. Flagging a score excludes it from the next rankings read. Historical unverified scores remain available for audit.

---

## 5. Frontend Architecture

### 5.1 State & Routing (`src/App.jsx`)

`App.jsx` manages:
- `screen` — active view key (`home`, `login`, `register`, `help`, `archive`, `archive-game`, `leaderboard`, `heatword`, `player-dashboard`, `creator-*`, `admin-*`).
- `user` / `role` — synchronized with `GET /api/auth/me` on mount and refreshed on workspace transitions.
- `theme` — `light` or `dark`, persisted in `localStorage` under `bb_theme` and applied via `data-theme` on `document.documentElement`.
- `selectedPuzzle` — identifier passed from `Archive` to `ArchiveGame`.

### 5.2 Key Screen Components (`src/components/sections/`)

| Component | Purpose |
| :--- | :--- |
| `Home.jsx` | Featured Heatword card, published puzzle library, and top-5 leaderboard preview |
| `Heatword.jsx` | Interactive 5-letter, 3-guess board with physical/on-screen keyboard, heat legend, and server grading + score submission |
| `Archive.jsx` & `ArchiveGame.jsx` | Historical puzzle catalog and interactive runners (`teaser`, `logic`, `memory`, `scramble`) |
| `Leaderboard.jsx` | Category-filtered (`overall`, `word`, `crossword`, `heatword`) podium and full rankings table |
| `Login.jsx`, `Register.jsx`, `PasswordRecovery.jsx` | Validated authentication, account creation, and token-based password reset |
| `WorkspaceDemo.jsx`, `WorkspacePanels.jsx`, `AdminUsers.jsx` | Role-tailored dashboards for Player progress, Creator studio/feedback, and Admin user/puzzle/score moderation |

---

## 6. Operations & Verification

- **Health Check:** `GET /api/health` returns `200` when MongoDB `readyState === 1` and `503` otherwise.
- **Database seeding:** Run `node server/seed.js --demo` against an empty database named with a `_demo` or `-demo` suffix.
- **Production Build:** `npm run build` outputs static assets to `dist/` for serving behind a reverse proxy or static host alongside the Express API.
