# BrainBites Technical Documentation

## 1. System Overview

BrainBites is a full-stack daily puzzle website with saved results, Daily Heatword analytics, and role-based content moderation.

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
4. **Controllers & Routes (`server/controllers/`, `server/routes/`):** Validate payloads, grade puzzles, save results, moderate content, and persist data via Mongoose models.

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
| `server/routes/` | Authentication, users, puzzles, Heatword, Daily completions, feedback, and workspace routes |
| `server/utils/scoring.js` | Server-side point calculation |
| `server/services/mail.js` | Nodemailer transport for password resets and scheduled daily opt-in player reminders |
| `server/scripts/bootstrapAdmin.js` | CLI utility to promote the first `Administrator` account |
| `server/seed.js` | Populates demo puzzles, a Daily Heatword challenge, and feedback |

---

## 3. Data Model (MongoDB / Mongoose)

| Model | Collection | Key Fields & Purpose |
| :--- | :--- | :--- |
| `User` | `users` | `username`, `email`, `passwordHash`, `role` (`Guest`, `Player`, `Creator`, `Administrator`), `active`, `sessionVersion`, `dailyReminder`, password reset token hash/expiry |
| `Session` | `sessions` | `userId`, `tokenId`, `expiresAt`, `revokedAt` — enables instant server-side session revocation on logout, password reset, or suspension |
| `Puzzle` | `puzzles` | `title`, `slug`, `type`, `level`, `meta`, `description`, `status` (`Draft` / `Published`), `blocked`, `moderationReason`, `creatorId`/`owner`, `plays`, `content`, `answer` (`select: false`) |
| `DailyChallenge` | `dailychallenges` | `date` (`YYYY-MM-DD`, unique), `puzzleId`, `answerWord` (5-letter uppercase), `maxGuesses` |
| `Score` | `scores` | `userId`/`player`, `username`, `puzzleId`/`puzzle`, `category` (`word`, `crossword`, `heatword`), `points`, `timeSeconds`, `guessesUsed`, `completed`, `flagged`, `flagReason`, `reference` |
| `Feedback` | `feedbacks` | `puzzleId`/`puzzle`, `userId`/`author`, `owner`, `username`, `text`, `done`/`reviewed`, `decision` |

---

## 4. Security & Access Control

- **Password Storage:** Passwords are hashed using `bcryptjs` (`passwordHash` is excluded from standard user queries).
- **Session Lifecycle:** Login and registration issue an HTTP-only cookie (`SameSite=lax` by default, `Secure` in production). Logout revokes the `Session` record; suspending a user or resetting a password increments `User.sessionVersion`, invalidating all existing tokens.
- **Role-Based Access Control (RBAC):**
  - `Guest` / Public: Play daily and archived puzzles, register, and sign in.
  - `Player`: Save Daily results, view Heatword analytics, submit feedback, and manage reminders.
  - `Creator`: Create/edit owned puzzle drafts, publish/unpublish unblocked puzzles, review feedback on owned puzzles.
  - `Administrator`: Search, suspend, or restore users, update roles, and moderate puzzles.
- **Server-Side Game Integrity:**
  - `POST /api/heatword/attempts` supplies the solution so the browser can grade guesses. `PUT /api/heatword/complete` verifies the full guess sequence and records a finished round.
  - Daily Heatword uses the player’s local date. Signed-in players have one server-recorded attempt per date. In-progress guesses are stored in the browser, and completed results sync to the server. Guests resume on the same browser.
  - Infinite Heatword grades with the same rules in the browser and keeps progress only in memory for the current round.
  - Daily Heatword analytics use saved attempts that contain at least one guess. Legacy verified wins can also appear if their original attempt expired.

---

## 5. Frontend Architecture

### 5.1 State & Routing (`src/App.jsx`)

`App.jsx` manages:
- `route` — the current page parsed from the browser URL using `src/navigation.js`. Navigation updates browser history, and Back, Forward, and refresh restore the requested screen. Help opens in a dialog over the current view.
- `user` / `role` — synchronized with `GET /api/auth/me` on mount, focus, and periodic refresh. Protected routes wait for session verification and redirect unauthenticated visitors to sign in. Each workspace requires its assigned role.
- `theme` — `light` or `dark`, persisted in `localStorage` under `bb_theme` and applied via `data-theme` on `document.documentElement`.
- Archived puzzle identifiers are part of the `/archive/:puzzleId` path. Daily games have stable routes such as `/heatword` and `/crossword/mini`.

### 5.2 Key Screen Components (`src/components/sections/`)

| Component | Purpose |
| :--- | :--- |
| `Home.jsx` | Daily Heatword and crossword cards |
| `Heatword.jsx` | Five-letter puzzle with physical and on-screen keyboards, browser grading, results, and sharing |
| `Archive.jsx` & `ArchiveGame.jsx` | Historical puzzle catalog and interactive runners (`teaser`, `logic`, `memory`, `scramble`) |
| `Login.jsx`, `Register.jsx`, `PasswordRecovery.jsx` | Validated authentication, account creation, and token-based password reset |
| `WorkspaceDemo.jsx`, `WorkspacePanels.jsx`, `AdminUsers.jsx` | Player account tools, creator puzzle management, and administrator moderation |

---

## 6. Operations & Verification

- **Health Check:** `GET /api/health` returns `200` when MongoDB `readyState === 1` and `503` otherwise.
- **Database seeding:** Run `node server/seed.js --demo` against an empty database named with a `_demo` or `-demo` suffix.
- **Production Build:** `npm run build` outputs static assets to `dist/` for serving behind a reverse proxy or static host alongside the Express API.
