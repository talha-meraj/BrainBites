# AI Usage Declaration – SWE 363 Term Project

---

## Phase 4 use – Front-End

In Phase 4 (Front-End Web Prototype), generative AI tools were used for design harmonization, assisted component authoring, and documentation generation. All generated code and assets were reviewed, refined, and tested by team members.

### Summary of AI Tools Used & Files Affected

| Member | AI Tool & Model | Log ID | Contribution & Purpose | Files Affected |
| :--- | :--- | :--- | :--- | :--- |
| **Talha Meraj** | **Figma AI** *(ChatGPT 6.1-Sol)* | `C01` | Merging and refining divergent wireframe designs into the final prototype | `BrainBites Website Wireframe Prototype Figma/` |
| **Talha Meraj** | **Antigravity IDE** *(Gemini 3.8 Flash)* | `C02` | Architecture setup, foundational design tokens, reusable common components, layout, and primary screens | `src/main.jsx`<br>`src/App.jsx`<br>`src/index.css`<br>`src/components/common/*` (`BrandMark`, `Button`, `Field`, `Modal`, `Tag`)<br>`src/components/layout/*` (`Navbar`, `Footer`)<br>`src/components/sections/Home.*`<br>`src/components/sections/Login.*`<br>`src/components/sections/Register.*`<br>`src/components/sections/Help.*`<br>`src/data/initialPuzzles.js`<br>`src/data/mockUsers.js`<br>`public/favicon.svg`<br>`package.json`, `vite.config.js`, `.gitignore` |
| **Marwan Al-Hamdan** | **ChatGPT 5.6** | `C03` | Screen expansion, interactive game runner integration, workspace simulation, and cross-page consistency | `src/App.jsx`<br>`src/components/sections/Archive.*`<br>`src/components/sections/ArchiveGame.*`<br>`src/components/sections/Heatword.*`<br>`src/components/sections/Leaderboard.*`<br>`src/components/sections/WorkspaceDemo.*` |
| **Omar Ihab Atwah** | **ChatGPT** *(model not specified)* | `C04` | Technical documentation drafting, code review notes, and validation checks | `README.md`<br>`docs/TECHNICAL_DOCUMENTATION.md`<br>`C04_REVIEW_NOTES.md`<br>`OMAR_AI_DECLARATION.md` |
| **Mohammed Alibrahim** | *None* | N/A | Manual functional testing, quality assurance, and code review | None (manual work only) |

---

## Part A – Team Information

| Field | Value |
| :---- | :---- |
| **Team numbers** | 23 |
| **Section** | 02 |
| **Project title** | BrainBites |
| **Milestone (Phase)** | 4 – Front-End Web Prototype |
| **Submission date** | 14-November-2026 |

---

## Part B – Individual Declarations

### Member: Talha Meraj – 202436920 – Foundation, Help, Login, Register and Home pages

[x] **Option 1 – I used AI tools in this milestone.**

- **Tools and models:** Figma AI (ChatGPT 6.1-Sol), Antigravity IDE (Gemini 3.8 Flash)
- **Purposes:** Combining different designs and refining them in Figma; AI-assisted coding in Antigravity IDE.
- **Parts of the deliverable affected:** Figma Design Prototype, Front end of application.
- **Usage Log IDs (Part C):** `C01`, `C02`

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

**Signature:** *Talha Meraj* &nbsp;&nbsp;&nbsp;&nbsp; **Date:** 14-November-2026

---

### Member: Mohammed Alibrahim – 201934750 – Testing, and code review

[ ] **Option 1 – I used AI tools in this milestone.**

- **Tools and models:** 
- **Purposes:** 
- **Parts of the deliverable affected:** 
- **Usage Log IDs (Part C):** 

[x] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

**Signature:** *Mohammed Alibrahim* &nbsp;&nbsp;&nbsp;&nbsp; **Date:** 14-November-2026

---

### Member: Marwan Al-Hamdan – 202466720 – Webpage Expansion, Integration, Hole-Filling, UI-Improvement and Consistency

[x] **Option 1 – I used AI tools in this milestone.**

- **Tools and models:** Figma AI (ChatGPT 5.6-Sol)
- **Purposes:** AI-assisted coding of the front-end.
- **Parts of the deliverable affected:** Front-end of Application.
- **Usage Log IDs (Part C):** `C03`

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

**Signature:** *Marwan Al-Hamdan* &nbsp;&nbsp;&nbsp;&nbsp; **Date:** 14-November-2026

---

### Member: Omar Ihab Atwah – 202272460 – Project Documentation and Front-End Code Review

[x] **Option 1 – I used AI tools in this milestone.**

- **Tools and models:** ChatGPT (exact model not specified).
- **Purposes:** Preparing the README and technical documentation, reviewing frontend navigation and registration validation, and preparing my AI declaration.
- **Parts of the deliverable affected:** `README.md`, `TECHNICAL_DOCUMENTATION.md`, `C04_REVIEW_NOTES.md`, supporting validation-check script, and AI declaration.
- **Usage Log IDs (Part C):** `C04`

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

**Signature:** *Omar Ihab Atwah* &nbsp;&nbsp;&nbsp;&nbsp; **Date:** 14-November-2026

---

## Part C – AI Usage Log

| ID | Member | Tool (model) | Date(s) | Purpose | Part of deliverable affected | What you changed and how you verified it | Evidence file |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **C01** | Talha Meraj | Figma AI *(ChatGPT 6.1 Sol)* | 13-Nov-2026 | Figma AI was used to combine two different Figma designs made earlier by teammates. After combining the designs by choosing the best parts from each, it was used to refine the prototype as per requirements. | Figma prototype | Changed parts of the prototype in the Figma design; verified by running the prototype in the Figma viewer and testing all flows. | `C01.md` / `C01.pdf` |
| **C02** | Talha Meraj | Antigravity IDE *(Gemini 3.8 Flash)* | 13-Nov-2026 / 14-Nov-2026 | Used Antigravity IDE to assist in generating code references and building foundational parts of the website. | Front-end: Home, Register, Login, Help pages, layout, and UI components. | Used generated code as reference while implementing. Verified by running the local Vite server and inspecting component behavior and responsive styles. | `C02.md` / `C02.pdf` |
| **C03** | Marwan Al-Hamdan | ChatGPT 5.6 | 14-Nov-2026 | Refactored existing code and created new screens to fill in all non-interactive features while maintaining visual homogeneity. | Front-end: page integration, navigation, transitioning data (`Archive`, `ArchiveGame`, `Heatword`, `WorkspaceDemo`, `Leaderboard`). | Verified against project requirements avoiding backend logic; scanned and tested all generated views through iterative manual testing. | `C03.md` / `C03.pdf` |
| **C04** | Omar Ihab Atwah | ChatGPT *(unspecified)* | 14-Nov-2026 | Project documentation, frontend code review, and registration-validation checks. | `README.md`, `TECHNICAL_DOCUMENTATION.md`, review notes, validation-check script, and AI declaration. | Inspected repository and source export, compared navigation targets with screen handling, and tested edge-case validation inputs. | `C04_REVIEW_NOTES.md` and accompanying chat log |

---

## Part D – Team Statement

> We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member Name | KFUPM ID | Signature | Date |
| :--- | :--- | :--- | :--- |
| **Talha Meraj** | 202436920 | *Talha Meraj* | 14-November-2026 |
| **Mohammed Alibrahim** | 201934750 | *Mohammed Alibrahim* | 14-November-2026 |
| **Marwan Al-Hamdan** | 202466720 | *Marwan Al-Hamdan* | 14-November-2026 |
| **Omar Ihab Atwah** | 202272460 | *Omar Ihab Atwah* | 14-November-2026 |

---

## Phase 5 – Back-End

## Part A – Team Information
| Field | Value |
|-------|-------|
| Team numbers | 23 |
| Section | 02 |
| Project title | BrainBites |
| Milestone (Phase) | 5 |
| Submission date | 5 December 2026 |

## Part B – Individual Declarations
*Each member completes one block and ticks one option. Repeat for every member.*

**Member: Mohammed Alibrahim – 201934750 – Backend Authentication, User Management, RBAC, and Frontend Authentication Integration**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: ChatGPT (GPT-5.6-Sol)
- Purposes: AI-assisted backend development, debugging, authentication and authorization implementation, frontend-backend integration, testing guidance, and Git workflow assistance.
- Parts of the deliverable affected: Backend authentication system, MongoDB integration, user model and management APIs, role-based access control (RBAC), registration and login integration, persistent authentication, and logout integration.
- Usage Log IDs (Part C): C02

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: Mohammed Alibrahim Date: 5-12-2026

**Member: Talha Meraj – 202436920 – Backend Player Data, Leaderboard, Puzzle Engine and Front End Integration**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: Antigravity IDE, Gemini 4 Hydrogen
- Purposes: Guided backend architecture, MongoDB/Mongoose setup, REST API routes, frontend API integration, and UI bug-fix guidance.
- Parts of the deliverable affected: `src/api.js`, `Home.jsx`, `Leaderboard.jsx`, `Heatword.jsx`, `Archive.jsx`, `ArchiveGame.jsx`, `WorkspaceDemo.jsx`, `Login.jsx`, `Register.jsx`, `Navbar.module.css`, `server/*`
- Usage Log IDs (Part C): C01

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Talha Meraj* Date: 5-Dec-2026

**Member: Omar Atwah – 202272460 – Admin Users Frontend Integration and Testing**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: ChatGPT (Codex; GPT 6 Sol)
- Purposes: Assisted with connecting the Admin Users screen to the backend APIs, removing demo role switching, debugging, testing guidance, and Git workflow.
- Parts of the deliverable affected: `AdminUsers.jsx`, `WorkspaceDemo.jsx`, `Navbar.jsx`, and `App.jsx`.
- Usage Log IDs (Part C): C03

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Omar Ihab Atwah* Date: 5-Dec-2026

**Member: Marwan Al-Hamdan – 202467720 – Entire Backend Audit, Front-End/Back-End Integration, Bugfixes, and Functionality Adjustments**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: ChatGPT (Codex; 6.2 Sol)
- Purposes: Assisted with parsing and scanning the repo for bug detection and automated error testing.
- Parts of the deliverable affected: `app.js`, `authController.js`, `userController.js`, `server.js`, `AdminUsers.jsx`, `api.js`, `authRoutes.js`, `vite.config.js`
- Usage Log IDs (Part C): C04

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Marwan Khalid Al-Hamdan* Date: 5-Dec-2026

## Part C – AI Usage Log
*One row per conversation (`C01`, `C02`, ...) or AI-generated artifact (`A01`, `A02`, ...).*

| ID | Member | Tool (model) | Date(s) | Purpose | Part of deliverable affected | What you changed and how you verified it | Evidence file |
|----|--------|--------------|---------|---------|------------------------------|------------------------------------------|---------------|
| C01 | Talha Meraj | Antigravity IDE (Gemini 4 Hydrogen) | 3/12/2026 - 5/12/2026 | Step-by-step guidance for building the Express + MongoDB backend (models, seed script, streak/scoring logic, REST endpoints) and connecting the React frontend. | `src/api.js`, `Home.jsx`, `Leaderboard.jsx`, `Heatword.jsx`, `Archive.jsx`, `ArchiveGame.jsx`, `WorkspaceDemo.jsx`, `Login.jsx`, `Register.jsx`, `Navbar.module.css`, `server/*` | Implemented the Mongoose schemas, seed script, and API endpoints for scores, daily streaks, leaderboards, dashboard stats, puzzles, Heatword grading, feedback, and admin score auditing, wired the React pages to live APIs and fixed UI bugs. Verified via `npm run seed`, PowerShell `Invoke-RestMethod` API tests, Postman, running Vite dev server, and browser testing. | `C01.md` |
| C02 | Mohammed Alibrahim | ChatGPT (GPT-5.6-Sol) | 4-5 December 2026 | Assisted with the development and integration of the backend authentication and user-management system, Express + MongoDB setup, registration/login, password hashing, JWT authentication, RBAC, user-management APIs, and frontend auth integration. | Backend authentication and user management, MongoDB integration, registration and login frontend-backend integration, persistent authentication, logout, and RBAC. | Implemented the suggested code incrementally and reviewed each change before committing. Verified the MongoDB connection and API server, tested registration and confirmed the created user and hashed password in MongoDB Atlas, tested validation and duplicate-account handling, tested real login through the frontend, verified persistent auth across refresh, and verified logout session revocation. | `C02.md` |
| C03 | Omar Ihab Atwah | ChatGPT (Codex; GPT 6 Sol) | 5 December 2026 | Admin Users API integration, debugging, testing, and Git/PR guidance. | `AdminUsers.jsx`, `WorkspaceDemo.jsx`, `Navbar.jsx`, `App.jsx` | Connected Admin Users to the backend and removed demo role switching. Build passed; tested listing, search/filter, Suspend/Restore, and role changes with MongoDB. Test accounts were restored to Player/Active. | `C03.pdf` — complete conversation evidence |
| C04 | Marwan Khalid Al-Hamdan | ChatGPT (Codex; GPT 6.2 Sol) | 5th December 2026 | Auditing, front/back-end integration. | `.env.example`, `.gitignore`, `README.md`, `C04.md`, `package.json`, `package-lock.json`, `vite.config.js`, `app.js`, `server.js`, `sessionToken.js`, `db.js`, `env.js`, `authController.js`, `passwordController.js`, `userController.js`, `authMiddleware.js`, `Session.js`, `User.js`, `app.js`, `authRoutes.js`, `workspaceRoutes.js`, `bootstrapAdmin.js`, `mail.js`, `App.jsx`, `api.js`, `Navbar.jsx`, `AdminUsers.jsx`, `Login.jsx`, `PasswordRecovery.jsx`, `Register.jsx`, `WorkspaceDemo.jsx`, `WorkspaceDemo.module.css`, `WorkspacePanels.jsx` | Audited BrainBites' backend and frontend integration, turned the findings into a checklist, and implemented fixes. Made API configuration portable, validated startup settings, standardized request errors, and added safe first-administrator provisioning. Synchronized roles across the browser and server, aligned session expiry, and enabled revocation. Connected creator drafts, publishing, moderation, player feedback, and score flags to MongoDB. Added password resets, Remember me, and opt-in email reminders. Verified the workflows with production builds, HTTP and browser tests, and a local SMTP inbox. | `C04.md` |

## Part D – Team Statement
> We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member name | KFUPM ID | Signature | Date |
|-------------|----------|-----------|------|
| Talha Meraj | 202436920 | *Talha Meraj* | 5-12-2026 |
| Mohammed Alibrahim | 201934750 | *Mohammed Alibrahim* | 5-12-2026 |
| Omar Ihab Atwah | 202272460 | *Omar Ihab Atwah* | 5-Dec-2026 |
| Marwan Khalid Al-Hamdan | 202467720 | *Marwan Khalid Al-Hamdan* | 5-12-2026 |

## Phase 6 – Deployment

## Part A – Team Information

| Field | Value |
| :---- | :---- |
| Team numbers | 23 |
| Section | 02 |
| Project title | BrainBites |
| Milestone (Phase) | 6 |
| Submission date | 7 December 2026 |

## Part B – Individual Declarations

*Each member completes one block and ticks one option. Repeat for every member.*

**Member: Mohammed Alibrahim – 201934750 – Deployment Support & Verification**

[ ] **Option 1 – I used AI tools in this milestone.**
- Tools and models:
- Purposes:
- Parts of the deliverable affected:
- Usage Log IDs (Part C):

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[x] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Mohammed Alibrahim* Date: 7-12-2026

**Member: Talha Meraj – 202436920 – Vercel Deployment & Live Environment Verification**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: Antigravity IDE, Gemini 4 Hydrogen
- Purposes: Live Deployment and Testing
- Parts of the deliverable affected: Live Deployment, Vercel App
- Usage Log IDs (Part C): C06

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Talha Meraj* Date: 7-Dec-2026

**Member: Omar Atwah – 202272460 – Deployment Testing & Verification**

[ ] **Option 1 – I used AI tools in this milestone.**
- Tools and models:
- Purposes:
- Usage Log IDs (Part C):

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[x] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Omar Ihab Atwah* Date: 7-Dec-2026

**Member: Marwan Al-Hamdan – 202467720 – UI Polish, DB Management & Vercel Platform Integration**

[x] **Option 1 – I used AI tools in this milestone.**
- Tools and models: ChatGPT (Codex; GPT 6.2 Sol)
- Purposes: UI changes, DB management, and Vercel platform integration.
- Parts of the deliverable affected: `README.md`, `technical_documentation.md`, `app.js`, `db.js`, `DailyCrosswordCompletion.js`, `dailyCompletions.js`, `dashboard.js`, `heatword.js`, `scores.js`, `heatwordDate.js`, `rankedStats.js`, `App.jsx`, `api.js`, `CompletedPuzzleComponent.jsx`, `CompletedPuzzleComponent.module.css`, `PuzzleVictory.jsx`, `Navbar.jsx`, `Navbar.module.css`, `ArchiveGame.jsx`, `Heatword.jsx`, `Home.jsx`, `Home.module.css`, `MiniCrossword.jsx`, `WorkspaceDemo.jsx`, `WorkspacePanels.jsx`, `crosswords.js`, `index.css`, `useDailyCompletions.js`, `launch.test.js`, `vite.config.js`
- Usage Log IDs (Part C): C05

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Marwan Khalid Al-Hamdan* Date: 7-Dec-2026

## Part C – AI Usage Log

*One row per conversation (`C01`, `C02`, ...) or AI-generated artifact (`A01`, `A02`, ...).*

| ID | Member | Tool (model) | Date(s) | Purpose | Part of deliverable affected | What you changed and how you verified it | Evidence file |
|----|--------|--------------|---------|---------|------------------------------|------------------------------------------|---------------|
| C05 | Marwan Khalid Al-Hamdan | ChatGPT (Codex; GPT 6.2 Sol) | 5th December 2026 | Auditing, front/back-end integration, UI updates, DB management, and Vercel platform integration | `README.md`, `technical_documentation.md`, `app.js`, `db.js`, `DailyCrosswordCompletion.js`, `dailyCompletions.js`, `dashboard.js`, `heatword.js`, `scores.js`, `heatwordDate.js`, `rankedStats.js`, `App.jsx`, `api.js`, `CompletedPuzzleComponent.jsx`, `CompletedPuzzleComponent.module.css`, `PuzzleVictory.jsx`, `Navbar.jsx`, `Navbar.module.css`, `ArchiveGame.jsx`, `Heatword.jsx`, `Home.jsx`, `Home.module.css`, `MiniCrossword.jsx`, `WorkspaceDemo.jsx`, `WorkspacePanels.jsx`, `crosswords.js`, `index.css`, `useDailyCompletions.js`, `launch.test.js`, `vite.config.js` | Validated all files, modified UI and front-end, integrated with Vercel, and managed admin and creator views. Validated by user testing and scripts. | `C05.md` |
| C06 | Talha Meraj | Antigravity IDE (Gemini 4 Hydrogen) | 7th December 2026 | Live Deployment & Testing | Live Deployment, Vercel App | AI Guided me on how to host the website live, following its steps i completed the hosting and then tested the website manually | `C06.md` |

## Part D – Team Statement

> We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member name | KFUPM ID | Signature | Date |
|-------------|----------|-----------|------|
| Talha Meraj | 202436920 | *Talha Meraj* | 7-12-2026 |
| Mohammed Alibrahim | 201934750 | *Mohammed Alibrahim* | 7-12-2026 |
| Omar Ihab Atwah | 202272460 | *Omar Ihab Atwah* | 7-12-2026 |
| Marwan Khalid Al-Hamdan | 202467720 | *Marwan Khalid Al-Hamdan* | 7-12-2026 |
