# AI Usage Declaration – SWE 363 Term Project

Use this template by fill it in, and export it as PDF. See the [AI Usage Guidelines](./0%20-%20AI%20Usage%20Guidelines.md) for the rules.

---

## Part A – Team Information

| Field | Value |
| :---- | :---- |
| Team numbers | 23 |
| Section | 02 |
| Project title | BrainBites |
| Milestone (Phase) | 5 |
| Submission date | 5 December 2026 |

Part B – Individual Declarations

*Each member completes one block and ticks one option. Repeat for every member.*

**Member: Mohammed Alibrahim – 201934750 – Backend Authentication, User Management, RBAC, and Frontend Authentication Integration**

\[✅\] **Option 1 – I used AI tools in this milestone.**

- Tools and models: ChatGPT (GPT-5.6-Sol)&nbsp;  
- Purposes: AI-assisted backend development, debugging, authentication and authorization implementation, frontend-backend integration, testing guidance, and Git workflow assistance  
- Parts of the deliverable affected: Backend authentication system, MongoDB integration, user model and management APIs, role-based access control (RBAC), registration and login integration, persistent authentication, and logout integration  
- Usage Log IDs (Part C):

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

\[ \] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: Mohammed Alibrahim Date: 5-12-2026

&nbsp;

**Member: Talha Meraj – 202436920 – Backend Player Data, Leaderboard, Puzzle Engine and Front End integration**

\[✅ \] **Option 1 – I used AI tools in this milestone.**

- Tools and models: Antigravity IDE, Gemini 4 Hydrogen  
- Purposes: Guided backend architecture, MongoDB/Mongoose setup, REST API routes, frontend API integration, and UI bug-fix guidance&nbsp;  
- Parts of the deliverable affected: src/api/client.js, Home.jsx, Leaderboard.jsx, Heatword.jsx, Archive.jsx, ArchiveGame.jsx, WorkspaceDemo.jsx, Login.jsx, Register.jsx, Navbar.module.css, server/\*  
- Usage Log IDs (Part C): C01

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

\[ \] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Talha Meraj*  Date: 5-Dec-2026

&nbsp;

**Member: Omar Atwah – 202272460 – Admin Users Frontend Integration and Testing&nbsp;**

\[✅ \] **Option 1 – I used AI tools in this milestone.**

* Tools and models: ChatGPT (Codex; confirm the exact model name from your chat record)  
* Purposes: Assisted with connecting the Admin Users screen to the backend APIs, removing demo role switching, debugging, testing guidance, and Git workflow.  
* Parts affected: AdminUsers.jsx, WorkspaceDemo.jsx, Navbar.jsx, and App.jsx.  
* Usage Log ID (Part C): C03  
* I declare that the Usage Log and attached evidence contain all of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

&nbsp;

\[ \] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Omar Ihab Atwah*  Date: 5-Dec-2026

&nbsp;

**Member: Marwan Al-Hamdan – 202467720 – Entire backend Audit, front-end/back-end integration, bugfixes, and functionality adjustments&nbsp;**

\[✅ \] **Option 1 – I used AI tools in this milestone.**

* Tools and models: ChatGPT (Codex; 6.2 Sol)  
* Purposes: Assisted with parsing and scanning the repo for bug detection and automated error testing.  
* Parts affected: [app.js](http://app.js), [authController.js](http://authController.js), [userController.js](http://userController.js), [server.js](http://server.js), AdminUsers.jsx, [api.js](http://api.js), [authRoutes.js](http://authRoutes.js), vite.config.js  
* Usage Log ID (Part C): C04  
* I declare that the Usage Log and attached evidence contain all of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

&nbsp;

\[ \] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: *Marwan* Khalid Al-Hamdan  Date: 5-Dec-2026

&nbsp;

## Part C – AI Usage Log

*One row per conversation (`C01`, `C02`, ...) or AI-generated artifact (`A01`, `A02`, ...).*

| ID | Member | Tool (model) | Date(s) | Purpose | Part of deliverable affected | What you changed and how you verified it | Evidence file |
| :---- | :---- | :---- | :---- | :---- | :---- | :---- | :---- |
| C01 | Talha Meraj | Antigravity IDE (Gemini 4 Hydrogen) | 3/12/2026 \- 5/12/2026 | Step-by-step guidance for building the Express \+ MongoDB backend (models, seed script, streak/scoring logic, REST endpoints) and connecting the React frontend.&nbsp; | src/api/client.js, Home.jsx, Leaderboard.jsx, Heatword.jsx, Archive.jsx, ArchiveGame.jsx, WorkspaceDemo.jsx, Login.jsx, Register.jsx, Navbar.module.css, server/\*&nbsp; | Implemented the Mongoose schemas, seed script, and API endpoints for scores, daily streaks, leaderboards, dashboard stats, puzzles, Heatword grading, feedback, and admin score auditing, wired the React pages to live APIs and fixed UI bugs. Verified via npm run seed, PowerShell Invoke-RestMethod API tests, Postman, running vite dev server and browser testing. | C01.md&nbsp; |
| C02 | Mohammed Alibrahim | ChatGPT (GPT-5.6-Sol) | 4-5 December 2026 | I used ChatGPT to assist with the development and integration of the backend authentication and user-management system. It was used as guidance for setting up the Express server and MongoDB connection, implementing user registration and login, password hashing, JWT-based authentication, role-based access control, user-management APIs, and connecting the existing frontend authentication pages to the backend. It was also used to assist with debugging, testing, and Git commits.&nbsp; | Backend authentication and user management, MongoDB integration, registration and login frontend-backend integration, persistent authentication, logout, and role-based access control (RBAC).&nbsp; | I implemented the suggested code into the project incrementally and reviewed each change before committing it. I verified the MongoDB connection and API server, tested registration and confirmed the created user and hashed password in MongoDB Atlas, tested validation and duplicate-account handling, tested real login through the frontend, verified that authentication persisted after refreshing the page, and verified that logout cleared the session and remained logged out after refreshing. Changes were separated into multiple meaningful Git commits and pushed to the branch.&nbsp; | C02.md |
| C03 | Omar Ihab Atwah | ChatGPT (Codex; GPT 6 Sol)&nbsp; | 5 December 2026 | Admin Users API integration, debugging, testing, and Git/PR guidance | AdminUsers.jsx, WorkspaceDemo.jsx, Navbar.jsx, App.jsx&nbsp; | Connected Admin Users to the backend and removed demo role switching. Build passed; Mohammed and I tested listing, search/filter, Suspend/Restore, and role changes with MongoDB. Test accounts were restored to Player/Active.&nbsp; | C03.pdf — complete conversation evidence |
| C04 | Marwan Khalid Al-Hamdan | ChatGPT (Codex; GPT 6.2 Sol)&nbsp; | 5th December 2026 | Auditing, front/back-end integration | .env.example, .gitignore, README.md, C04.md, package.json, package-lock.json, vite.config.js, app.js, server.js, sessionToken.js, db.js, env.js, authController.js, passwordController.js, userController.js, authMiddleware.js, Session.js, User.js, Workspace.js, authRoutes.js, workspaceRoutes.js, bootstrapAdmin.js, mail.js, App.jsx, api.js, Navbar.jsx, AdminUsers.jsx, Login.jsx, PasswordRecovery.jsx, Register.jsx, WorkspaceDemo.jsx, WorkspaceDemo.module.css, WorkspacePanels.jsx&nbsp; | Audited BrainBites’ backend and frontend integration, turned the findings into a checklist, and implemented fixes. Made API configuration portable, validated startup settings, standardized request errors, and added safe first-administrator provisioning. Synchronized roles across the browser and server, aligned session expiry, and enabled revocation. Connected creator drafts, publishing, moderation, player feedback, and score flags to MongoDB.Added password resets, Remember me, and opt-in email reminders. Verified the workflows with production builds, HTTP and browser tests, and a local SMTP inbox. |  |

Part D – Team Statement

> We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member name | KFUPM ID | Signature | Date |
| :---- | :---- | :---- | :---- |
| Talha Meraj | 202436920 | *Talha Meraj* | 5-12-2026 |
| Mohammed Alibrahim | 201934750 | *Mohammed Alibrahim* | 5-12-2026 |
| Omar Ihab Atwah | 202272460 | *Omar Ihab Atwah* | 5-12-2026 |
| Marwan Khalid Al-Hamdan | 202467720 | *Marwan Khalid Al-Hamdan* | 5-12-2026 |

&nbsp;