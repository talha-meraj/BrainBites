# BrainBites

SWE 363 Term Project - Phase 4  
Team 23 | Section 02 | 14 November 2026

BrainBites is a web-based puzzle platform designed for short puzzle sessions. The integrated frontend supports puzzle discovery, interactive games, account-entry screens, leaderboards, and role-based demonstration workspaces for guests, players, creators, and administrators.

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
| **Creator** | Overview, My Puzzles, Create Puzzle, Feedback | Open workspace shortcuts; search and filter sample puzzles; publish/unpublish entries locally; enter a title and instructions, preview or save a draft; mark feedback reviewed or reopen it. |
| **Administrator** | Overview, Users, Puzzles, Score Audit | Search registered accounts, change roles, and suspend or restore accounts. Moderate sample puzzles and scores. |

Creator drafts, puzzle moderation, feedback, and score flags use temporary workspace state.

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

- Leaderboard results, workspace statistics, feedback, and puzzle moderation records use sample data.
- Gameplay state and workspace edits are not persisted as user progress across sessions.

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
