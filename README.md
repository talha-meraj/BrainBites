# BrainBites

SWE 363 Term Project - Phase 4

Team 23 | Section 02 | 14 November 2026

BrainBites is a web-based puzzle platform designed for short puzzle sessions. The integrated frontend supports puzzle discovery, interactive games, account-entry screens, leaderboards, and role-based demonstration workspaces for guests, players, creators, and administrators.



## Team Members & Roles

| Member Name | KFUPM ID | Phase 4 Responsibilities & Role |
| :--- | :--- | :--- |
| **Talha Meraj** | 202436920 | **Lead Front-End Architect:** Foundation setup, design system tokens, common UI kit, layout (Navbar & Footer), core sections (Home, Login, Register, Help), and mock fixtures. |
| **Marwan Al-Hamdan** | 202466720 | **Interactive Game & Screen Integration:** Archive library, playable ArchiveGame runner, Heatword challenge engine, campus leaderboard, and role-based workspace simulation. |
| **Mohammed Alibrahim** | 201934750 | **Quality Assurance & Verification:** Functional testing, interactive flows validation, cross-browser consistency checks, responsive audit, and code review. |
| **Omar Ihab Atwah** | 202272460 | **Technical Documentation & Code Review:** Architecture documentation, technical specification, validation error edge-case checks, and AI declaration synthesis. |

## Technology

| Area | Implementation |
| --- | --- |
| UI | React 19 and React DOM |
| Development and build | Vite 8 with the React plugin |
| Language | JavaScript and JSX |
| Styling | CSS Modules and shared CSS variables |
| Icons | lucide-react |
| Persistent preference | Browser localStorage for the theme |
| Data | MongoDB for accounts and sessions. Puzzle and ranking fixtures in the browser. |

## Running the project

Install Node.js and npm compatible with the lockfile, and start a MongoDB instance. From the repository root, run `npm ci` and copy [`.env.example`](.env.example) to `.env`. Set `MONGODB_URI` and generate a value for `JWT_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

```bash
npm run server
```

In a second terminal, start Vite.

```bash
npm run dev
```

Vite proxies `/api` in development and preview. The target defaults to `http://localhost:5000`, follows `PORT` in the project environment, and can be overridden with `API_PROXY_TARGET`. Use the frontend URL printed by Vite. `GET /api/health` reports whether the API has a MongoDB connection.

The same API serves authentication, gameplay, rankings, and the creator and administrator workspaces. Existing installations can keep using `MONGO_URI` as an alias for `MONGODB_URI`. The API uses signed-in account roles for protected game and workspace operations.

### First administrator

1. Start the API and Vite, then use **Register** to create an account you control.
2. From the repository root, run the command with the same `MONGODB_URI` as the API. Replace the example address with the email you registered.

   ```bash
   npm run admin:bootstrap -- you@example.com
   ```

3. After the command prints `First administrator provisioned.`, sign in with the account's existing password and open **Users** in the administrator workspace to verify access.

Repeat runs leave accounts unchanged once an administrator exists or bootstrap has already succeeded. If the command cannot find an active account, check the registered email and confirm that the command and API use the same database.

## Production commands

```bash
npm run build
npm run preview
```

For production, run the API with `NODE_ENV=production` behind HTTPS and serve the built frontend. When both are on the same origin, forward `/api` to Express and preserve the original `Host` header or list the public origin in `CORS_ORIGINS`.

For a separately hosted API, set `VITE_API_BASE_URL` to its base URL before building and list the full frontend origins in the API's comma-separated `CORS_ORIGINS`. The default cookie setting is `lax`. If the frontend and API are on different sites, use `SESSION_COOKIE_SAME_SITE=none` with production HTTPS and a browser configuration that allows those cookies.

`JWT_EXPIRES_IN` accepts a duration such as `30m` or `1d`, or a number of seconds. The cookie and server session share that expiry. Logout revokes the current session, and suspending an account invalidates its existing sessions even after the account is restored. Sessions issued before this update require a fresh sign-in.

### Password resets and reminder email

- Set `SMTP_URL` to your SMTP relay connection URL, `SMTP_FROM` to the sender address, and `APP_PUBLIC_URL` to the URL users open in their browser. Production requires an HTTPS app URL and uses TLS for email transport. SMTP credentials belong in the server environment.
- **Forgot password?** sends a single-use reset link valid for 30 minutes. A successful reset signs the account out of its existing sessions. **Remember me** keeps the login cookie across browser restarts when checked. Both cookie modes expire on the server at the configured time.
- Players can opt in at registration and change the preference under **My progress**. With SMTP configured, the running API checks every five minutes and sends one reminder per opted-in active player per UTC day, starting at `REMINDER_HOUR_UTC` (default `9`). Failed deliveries are retried while the API is running.

## Features and navigation

- **Home:** Browse the featured puzzle, puzzle library, leaderboard preview, and archive entry points. The navbar highlights **Puzzles** while the puzzle-library section is in view and **Home** when returning to the top.
- **Puzzles:** Open Heatword from the home page and play directly in the browser.
- **Archive:** Select **Play puzzle** on any of four archived puzzle cards to open its interactive game. No account is required for these demo games.
- **Leaderboard:** Switch between **Overall**, **Word Games**, **Mini Crosswords**, and **Heatword** rankings; view the top-three podium and full rankings; return to puzzle selection. Rankings use sample data.
- **Help:** Read game guidance and expand available rules or instructions.
- **Login / Register** creates accounts in MongoDB and signs users in with an HTTP-only session cookie.
- **Appearance:** Switch between light and dark themes; the selected theme is saved in browser `localStorage`.
- **Role navigation** follows the signed-in account's current role.

## Playable puzzles

| Puzzle | Available actions |
| --- | --- |
| **Heatword** | Enter a five-letter guess using the physical or on-screen keyboard; submit or delete letters; use up to three guesses; view colored feedback; restart or move to the next sample word. |
| **Daily Brain Teaser** | Answer multiple-choice questions, receive explanations, view the round score, advance through questions, and play again. |
| **Logic Puzzles** | Answer Yes/No reasoning questions, view correctness and explanations, advance, and replay. |
| **Memory Match** | Flip cards to find matching symbol pairs, track moves, and restart with a shuffled deck. |
| **Word Scramble** | Rearrange letter tiles by selecting or dragging, check the word, continue to the next word, and restart. |

### Heatword feedback

Heatword uses five-letter answers and allows **three guesses** per round. Each tile provides positional or alphabetic-distance feedback:

| Feedback | Meaning |
| --- | --- |
| **Green** | Correct letter in the correct position. |
| **Yellow** | Guessed letter also occurs elsewhere in the answer. |
| **Red (hot)** | Guessed letter is one alphabet step from the answer letter at this position. |
| **Purple (warm)** | Guessed letter is two to five alphabet steps away at this position. |
| **Gray (cold)** | Guessed letter is farther away at this position. |
| **Diagonal yellow + red/purple** | Combines the **letter-present** clue with the **temperature** clue for this position. |

The on-screen keyboard uses uniformly sized, centered letter keys and reflects the game's feedback. Heatword currently rotates through a small built-in word list; it does not use a live daily-puzzle service or dictionary validation.

## Role-based pages

| Role | Pages | Available actions |
| --- | --- | --- |
| **Guest** | Home, Puzzles, Archive, Leaderboard, Help, Login, Register | Browse content, play demo puzzles, read instructions, inspect rankings, and open account forms. |
| **Player** | Player dashboard and shared puzzle pages | View sample progress statistics; use quick links to play Heatword and open the leaderboard. |
| **Creator** | Overview, My Puzzles, Create Puzzle, Feedback | Save and edit puzzle drafts with instructions and answers, publish or unpublish, and save feedback review decisions. |
| **Administrator** | Overview, Users, Puzzles, Score Audit | Manage registered accounts, place or clear puzzle moderation holds, and record and flag scores. |

Creator drafts, publication status, moderation, feedback, and score flags are stored in MongoDB. A moderation hold unpublishes a puzzle and prevents the creator from republishing it until an administrator clears the hold. Players can send feedback on published creator puzzles from **My progress**. Score Audit accepts an administrator-recorded score with a unique reference. Automatic gameplay results and live leaderboard integration are tracked separately under AUDIT1 item 4.

## Using the interface

1. Run the development server and open **Home**.
2. Scroll to **Puzzles** to launch **Heatword**, or open **Archive** to choose one of the four practice games.
3. Use **Help** to review instructions and **Leaderboard** to explore sample rankings.
4. Switch the theme with the navbar control.
5. Use **Register** to create a player account and **Login** to open its workspace.

## Source organization

| Path | Purpose |
| --- | --- |
| `src/main.jsx` | Mounts the React application |
| `src/App.jsx` | Owns theme, screen, selected-puzzle, and role state; selects the visible screen |
| `src/index.css` | Global reset, typography, colors, theme variables |
| `src/components/layout/` | Navbar and Footer |
| `src/components/common/` | Reusable Button, Field, Modal, Tag, and BrandMark components |
| `src/components/sections/` | Home, Help, Login, Register, Archive, ArchiveGame, Heatword, Leaderboard, and WorkspaceDemo pages |
| `src/data/` | Puzzle and account fixture data where used |
| `public/` | Static assets, including the favicon |
| `vite.config.js` | Vite React plugin and development-server configuration |

Interactive archive puzzles, Heatword answers, leaderboard records, and workspace demonstrations also contain local fixture data in their respective frontend components.

## Current implementation limitations

- Leaderboard results use sample data. The home catalog and archive still use built-in puzzles.
- Gameplay attempts do not yet persist as player progress.

## AUDIT1 backend checklist

1. **API configuration and startup**
   - [x] Centralize API URLs and configure Vite's dev and preview proxies.
   - [x] Configure allowed frontend origins for credentialed requests.
   - [x] Validate startup settings and report MongoDB readiness.

2. **Administrator setup and lockout prevention**
   - [x] [Provision the first administrator](#first-administrator).
   - [ ] Prevent suspending the last active administrator.
   - [ ] Prevent demoting the last active administrator.

3. **Puzzle catalog, daily challenge, and archive**
   - [ ] Store puzzles with stable IDs and expose the published catalog through the API.
   - [ ] Select the daily puzzle on the server and display it on Home.
   - [ ] Load past puzzles from the catalog and wire each Play button to its puzzle.

4. **Attempts, scoring, and rankings**
   - [ ] Validate answers on the server and support saving and resuming attempts.
   - [ ] Record completions, calculate scores and streaks, and prevent duplicate Word Scramble completions.
   - [ ] Load the player dashboard and leaderboards from recorded results.

5. **Creator tools and moderation**
   - [x] Save and edit owned puzzle drafts, including instructions and answers.
   - [x] Persist publication status and administrator moderation.
   - [x] Store feedback, review decisions, and score flags.

6. **Account recovery and preferences**
   - [x] Connect Forgot password to a time-limited reset flow.
   - [x] Make Remember me control session persistence.
   - [x] Store reminder preferences and send daily reminders to opted-in players.

7. **Role sync and session lifecycle**
   - [x] Refresh browser roles and redirect users when workspace access changes.
   - [x] Align cookie, JWT, and server session expiry.
   - [x] Revoke sessions on logout and account suspension.

8. **API input and error handling**
   - [x] Return JSON `400` errors for invalid request bodies and user IDs.
   - [x] Validate admin search parameters and treat punctuation literally.
   - [x] Return `409` for duplicate registrations, including concurrent requests.

## Historical review findings

An earlier inspection of the **GitHub snapshot**, before the integrated extension, identified these code-level issues:

- Several navigation actions targeted screens that `App.jsx` did not render, leaving the main content empty.
- Registration accepted a one-character username and matching one-character passwords, despite the interface describing longer minimums.
- The Login screen's Forgot password button had no action handler.

The integrated extension adds explicit routes for the archive games, Heatword, leaderboard, player dashboard, creator pages, and administrator pages. This addresses the earlier missing-screen coverage in the provided integrated `App.jsx`, but the historical findings should not be treated as a completed end-to-end verification of the final repository. Registration validation and password-recovery behavior were not reverified. See [C04_REVIEW_NOTES.md](C04_REVIEW_NOTES.md) for the original verification scope and reproduction details.

## Documentation

- [Technical documentation](TECHNICAL_DOCUMENTATION.md)
- [AI-assisted review record](C04_REVIEW_NOTES.md)
- [Omar's declaration additions](OMAR_AI_DECLARATION.md)

No backend service, database implementation, or production account system was included in the inspected GitHub snapshot.
