<div align="center">

```
 ██████╗██╗  ██╗███████╗███████╗███████╗███╗   ██╗███████╗██████╗ ██████╗ ███████╗
██╔════╝██║  ██║██╔════╝██╔════╝██╔════╝████╗  ██║██╔════╝██╔══██╗██╔══██╗██╔════╝
██║     ███████║█████╗  ███████╗███████╗██╔██╗ ██║█████╗  ██████╔╝██║  ██║███████╗
██║     ██╔══██║██╔══╝  ╚════██║╚════██║██║╚██╗██║██╔══╝  ██╔══██╗██║  ██║╚════██║
╚██████╗██║  ██║███████╗███████║███████║██║ ╚████║███████╗██║  ██║██████╔╝███████║
 ╚═════╝╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝╚═════╝ ╚══════╝
```

### ♟️ Online Chess Arena — Real-Time Multiplayer & Adaptive Web Worker AI

**Full Stack Development · End-Term Examination · Group Project (PS 02)**

*Play rated chess against humans in real time over Socket.IO, challenge friends in live rooms, or train solo against a 6-level Web Worker AI.*

<p>
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Express-4.21-1f1f1f?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
</p>

<p>
  <a href="#-overview">Overview</a> •
  <a href="#-contributors">Contributors</a> •
  <a href="#-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-api--realtime-contract">API & Sockets</a> •
  <a href="#-local-setup">Local Setup</a> •
  <a href="#-deployment">Deployment</a>
</p>

</div>

---

## 🎯 Overview

**ChessNerds** is a full-stack MERN + Socket.IO chess platform built for **PS 02 — Online Chess Arena**. It delivers live multiplayer matches with persistent room chat and reload recovery, a social friend & challenge workflow, Elo leaderboards, and instant solo play modes (Web Worker AI & offline Pass & Play) with zero UI lag.




<img width="1390" height="675" alt="Screenshot 2026-12-03 200915" src="https://github.com/user-attachments/assets/a7ac8b44-3d53-4789-9a3b-3d03343c71aa" />


## 👥 Contributors

Built collaboratively by our 4-member team:

<table>
  <thead>
    <tr>
      <th align="left">Contributor</th>
      <th align="left">Role</th>
      <th align="left">Core Ownership</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Priya</strong></td>
      <td><code>Auth & Social UI</code></td>
      <td>Routing guards (<code>PrivateRoute</code> / <code>PublicRoute</code>), auth pages, friend invites, challenge &amp; notification APIs</td>
    </tr>
    <tr>
      <td><strong>Khush</strong></td>
      <td><code>Core Setup &amp; Auth API</code></td>
      <td>Database connection, <code>User</code> schema, JWT cookie signing, <code>protectedRoute</code> middleware, Vite &amp; Tailwind config</td>
    </tr>
    <tr>
      <td><strong>Sani</strong></td>
      <td><code>Realtime &amp; Multiplayer</code></td>
      <td>Express server, Socket.IO rooms &amp; matchmaking, Elo rating service, persisted room chat, <code>MultiplayerGame1</code></td>
    </tr>
    <tr>
      <td><strong>Pawan</strong></td>
      <td><code>Chess Engine, AI &amp; UI</code></td>
      <td>FIDE rules engine + tests, Web Worker 6-level AI, drag-and-drop board, solo modes, profile, leaderboard &amp; admin</td>
    </tr>
  </tbody>
</table>

---

## ✨ Features

| Category | Capabilities |
| :--- | :--- |
| 🔐 **Auth & Security** | Signup, login, logout, `bcrypt` password hashing, HTTP-only `jwtToken` cookies, `GET /api/auth/me` hydration, role-gated `/admin` |
| ⚡ **Live Matchmaking** | Random queue pairing (`joinQueue` → `matchFound`), automatic colour assignment, 5-minute search timer, `"Play vs AI instead"` fallback |
| ♟️ **FIDE Chess Engine** | Legal move dots, path blocking, king-safety checks, castling (`O-O`, `O-O-O`), en passant, promotion modal, checkmate/stalemate/draw detection, SAN & FEN |
| 🤖 **Play Without Friends** | **Play vs AI** (6-level alpha-beta minimax in a Web Worker + hint highlighter + unrated `vsAI` stats) &amp; offline **Pass & Play** |
| 🤝 **Social & Invites** | Real-time `online_users` presence, username search, friend requests, direct match challenges, lobby readiness sync, inbox notifications |
| 💬 **Chat & Recovery** | Persisted room chat (`GameMessage` + Socket.IO relay), `localStorage` + `GameStatus` board/turn/notation recovery on refresh |
| 📊 **Stats & Themes** | Elo updates (`K = 32`), Chart.js rating progression, top-3 medal leaderboard, customizable board themes, piece styles &amp; Web Audio SFX |

---

## 🎨 Design System

<div align="center">

| Token | Hex | Preview | Usage |
| :--- | :---: | :---: | :--- |
| **App Background** | `#161512` | ![#161512](https://img.shields.io/badge/-%23161512-161512?style=flat-square) | Main dark charcoal viewport |
| **Primary Panel** | `#262421` | ![#262421](https://img.shields.io/badge/-%23262421-262421?style=flat-square) | Cards, player bars, sidebars |
| **Secondary Panel** | `#211f1c` | ![#211f1c](https://img.shields.io/badge/-%23211f1c-211f1c?style=flat-square) | Auth cards, inputs, headers |
| **Primary Accent** | `#81b64c` | ![#81b64c](https://img.shields.io/badge/-%2381b64c-81b64c?style=flat-square) | Action buttons, Elo badges, turn highlights |
| **Light Square** | `#eeeed2` | ![#eeeed2](https://img.shields.io/badge/-%23eeeed2-eeeed2?style=flat-square) | Default Classic Green light squares |
| **Dark Square** | `#769656` | ![#769656](https://img.shields.io/badge/-%23769656-769656?style=flat-square) | Default Classic Green dark squares |

</div>

---

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Client["frontend/ · React 18 + Vite + Tailwind"]
        UI["Pages & Drag-and-Drop Board"]
        Store["Zustand Stores<br/>(Auth · Chess · Socket · Social · Settings)"]
        Worker["Web Worker<br/>(chessAi.worker.js)"]
        SFX["Web Audio SFX"]
        UI <--> Store
        Store <--> Worker
        Store --> SFX
    end

    subgraph Server["backend/ · Node.js + Express + Socket.IO"]
        API["REST API (/api/*)<br/>JWT Cookies + CORS"]
        WS["Socket.IO Gateway<br/>Presence · Queue · Rooms · Chat"]
        Dist["Static SPA Serving<br/>(frontend/dist)"]
    end

    subgraph DB["MongoDB / Atlas"]
        Models[("10 Mongoose Models")]
    end

    UI <-->|"Axios + Credentials"| API
    Store <-->|"WebSocket / Polling"| WS
    API --> Models
    API -.->|"Unified Render Deploy"| Dist
```

<details>
<summary><strong>📁 Click to expand full Project Structure</strong></summary>

```text
fullStackExam/
├─ package.json                         # Monorepo scripts: install:all, build, start, seed, test, lint
├─ render.yaml                          # Render single-service deployment blueprint
├─ README.md
├─ ARCHITECTURE.md
├─ PROBLEM.md
│
├─ backend/
│  ├─ server.js                         # Express app, CORS, security headers, /api/health, static dist fallback
│  ├─ package.json
│  ├─ .env.example
│  ├─ db/connectDb.js                   # Mongoose connection
│  ├─ middleware/protectedRoute.js      # JWT cookie verification middleware
│  ├─ socket/socket.js                  # Socket.IO server, online users, matchmaking queue, rooms & chat
│  ├─ utils/lib/
│  │  ├─ generateToken.js               # JWT signing & cross-origin/local cookie options
│  │  └─ elo.js                         # Elo rating math (K = 32, min floor 100)
│  ├─ models/                           # user, game, chessGame, friendRequest, notification, challenge,
│  │                                    # gameMessage, gameMode, gameStatus, settings
│  ├─ controllers/                      # auth, user, friend, notification, game, message
│  ├─ routes/                           # Express route modules under /api/*
│  ├─ scripts/seed.js                   # Idempotent demo data seeder (7 users + 20 matches)
│  └─ tests/elo.test.js                 # Node unit tests for Elo calculation
│
└─ frontend/
   ├─ index.html
   ├─ package.json
   ├─ vercel.json                       # SPA fallback rewrites for Vercel
   ├─ vite.config.js                    # Vite dev server (:3000) + /api & /socket.io proxy (:8000)
   ├─ tailwind.config.js
   ├─ .env.example
   └─ src/
      ├─ main.jsx                       # DndProvider + RouterProvider + Toaster
      ├─ Router.jsx                     # Active route tree (PublicRoute / PrivateRoute)
      ├─ lib/utils.js                   # Axios client + API_BASE_URL / SOCKET_URL config
      ├─ context/SocketContext.jsx      # Socket.IO lifecycle & real-time toast notifications
      ├─ workers/chessAi.worker.js      # Off-thread chess AI search worker
      ├─ hooks/useChessAi.js            # Promise + cancellation hook around AI worker
      ├─ utils/
      │  ├─ chessLogic.js               # FIDE rules engine (moves, castling, en passant, SAN, FEN)
      │  ├─ chessAi.js                  # 6-level alpha-beta minimax + PST evaluation
      │  ├─ sounds.js                   # Web Audio API sound effects
      │  └─ __tests__/                  # Vitest suites (chessLogic.test.js, chessAi.test.js)
      ├─ store/                         # authStore, chessStore, socketStore, socialStore, gameMetaStore, settingStore
      ├─ components/                    # Navbar, RootLayout, Guards, ChessBoard, ChessPieces, SettingsModal
      └─ pages/                         # Home, Login, Signup, Menu, Matchmaking, Lobby, Multiplayer,
                                        # PlayAI, LocalPlay, Profile, Leaderboard, Admin, NotFound
```

</details>

---

## 🧭 Pages & Routes

| Route | Access | Screen | Highlights |
| :--- | :---: | :--- | :--- |
| `/` | Public | `HomePage` | Hero showcase, feature cards, quick launch to Login or Solo Play vs AI |
| `/ai`, `/game/ai` | Public / Auth | `PlayAIPage` | 6-level Web Worker AI, colour selector, `"Thinking..."` badge, hint button, saves `vsAI` stats |
| `/game/local` | Public / Auth | `LocalPlayPage` | Offline Pass &amp; Play two-player board with auto-flip toggle |
| `/login`, `/signup` | Public Only | `LoginPage`, `SignupPage` | Validated forms, password visibility toggle, busy spinners |
| `/menu` | Protected | `MenuPage` | Game hub, Elo badge, active-match reconnect banner, conditional Admin link |
| `/game/matchmaking` | Protected | `MatchmakingPage` | Live queue pairing, 5-minute countdown, `"Play vs AI instead"` button |
| `/game/lobby` | Protected | `LobbyPage` | Pre-game room, rated/casual toggle, board settings, ready status sync |
| `/game/multiplayer` | Protected | `MultiplayerGame1` | Drag-and-drop board, captured material, SAN list, room chat, draw/resign, Elo delta modal |
| `/friends/invite` | Protected | `InviteFriendsPage` | Player search, online indicators, friend requests, direct challenges, inbox modal |
| `/profile` | Protected | `ProfilePage` | Profile editor, Chart.js Elo timeline, rapid &amp; `vsAI` stats, recent game cards |
| `/leaderboard` | Protected | `LeaderboardPage` | Top 50 ranked players, top-3 medals, current user rank card |
| `/admin` | Admin | `AdminPage` | Platform KPIs (registered players, completed games, recent matches) |

---

## 📡 API & Realtime Contract

<details>
<summary><strong>🔌 REST API Endpoints (<code>/api/*</code>)</strong></summary>

| Group | Method &amp; Path | Purpose |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service &amp; MongoDB connection status |
| **Auth** | `POST /api/auth/signup` \| `POST /api/auth/login` \| `DELETE /api/auth/logout` \| `GET /api/auth/me` | Cookie-backed JWT authentication &amp; session check |
| **Users &amp; Stats** | `GET /api/users` \| `GET /api/users/search` \| `GET /api/users/profile` \| `PUT /api/users/edit/profile` \| `GET /api/users/leaderboard` \| `GET /api/users/gameHistory` \| `GET /api/users/admin` | Player directory, profile management, Elo timeline, leaderboard &amp; admin stats |
| **Games &amp; Recovery** | `POST /api/users/game/save` \| `POST /api/users/game/save-ai` \| `POST /api/users/game/save-status` \| `POST /api/users/game/load-status/:roomId` \| `GET /api/users/game/check` | Persist rated &amp; AI matches, save/restore mid-game state |
| **Settings &amp; Friends** | `GET /api/users/settings` \| `POST /api/users/settings/change` \| `GET /api/users/friends` | Board theme, piece set, sound toggle &amp; friends list |
| **Friend Actions** | `POST /api/friends/request/:id` \| `POST /api/friends/accept/:id` \| `POST /api/friends/decline/:id` \| `DELETE /api/friends/remove/:id` | Friend lifecycle management |
| **Notifications** | `GET /api/notifications/requests` \| `DELETE /api/notifications/markAsRead` \| `POST /api/notifications/game/send/:id` \| `POST /api/notifications/game/accept/:id` \| `POST /api/notifications/game/decline/:id` | Friend/game request inbox &amp; challenge responses |
| **Game &amp; Chat** | `POST /api/game/new` \| `GET /api/game/players/:id` \| `GET /api/game/:id` \| `POST /api/game/:id/move` \| `POST /api/game/challenge/:id` \| `GET /api/game/messages/:roomId` \| `POST /api/game/messages/message/send` | `ChessGame` persistence &amp; room chat history |

</details>

<details>
<summary><strong>⚡ Socket.IO Events</strong></summary>

| Feature | Client → Server | Server → Client |
| :--- | :--- | :--- |
| **Presence** | Query `?userId=...` | `online_users` |
| **Matchmaking** | `joinQueue`, `leaveQueue` | `matchFound`, `startRandomGame` |
| **Lobby &amp; Sync** | `joinGame`, `joinGameOnReload`, `readyStatus` | `assignColor`, `startGame`, `statusChange`, `reloaded` |
| **Moves &amp; End** | `movePiece`, `pawnPromotion`, `isCheckmated`, `resign`, `drawRequest`, `drawAccepted`, `gameOver` | `updateBoard`, `updateBoardOnPawnPromotion`, `checkmate`, `resigned`, `newDrawRequest`, `drawResult`, `gameOver` |
| **Social** | `send-friend-request`, `accept-friend-request`, `decline-friend-request`, `remove-friend`, `game-request`, `challenge-player`, `accept-game-request` | `new-friend-request`, `hasAcceptRequest`, `decline-request`, `removedByfriend`, `hasGameRequest`, `has-new-challenge`, `hasAccepted` |
| **Chat** | `hasSendMessage` | `newMessage` |

</details>

---

## 🧠 Chess AI & Elo Internals

### 6-Level Web Worker AI (`frontend/src/utils/chessAi.js`)
Offloaded to `chessAi.worker.js` with MVV-LVA capture ordering, promotion priority, and piece-square tables:

| Level | Tier | Approx. Elo | Search Strategy |
| :---: | :--- | :---: | :--- |
| `1` | Beginner | `~600` | Depth 1 + high noise |
| `2` | Casual | `~850` | Depth 1 + moderate noise |
| `3` | Club | `~1100` | Depth 2 + slight noise |
| `4` | Intermediate | `~1350` | Depth 2 deterministic |
| `5` | Advanced | `~1600` | Depth 3 alpha-beta pruning |
| `6` | Master | `~1850` | Depth 3 (`Depth 4` when `<= 12` pieces remain) |

### Elo Rating Calculation (`backend/utils/lib/elo.js`)

$$E_A = \frac{1}{1 + 10^{(R_B - R_A)/400}}, \qquad R'_A = \max\Big(100,\; \text{round}\big(R_A + 32 \cdot (S_A - E_A)\big)\Big)$$

---

## 💻 Local Setup

> **Prerequisites:** Node.js `>= 20.0.0` and MongoDB (local service or MongoDB Atlas URI).

```bash
# 1. Clone the repository
git clone https://github.com/pawankumar1099/chess.git
cd chess

# 2. Install backend & frontend packages
npm run install:all

# 3. Configure environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Update MONGODB_URL and JWT_SECRET inside backend/.env

# 4. Seed demo users & 20 sample matches (optional)
npm run seed

# 5. Start backend (http://localhost:8000) & frontend (http://localhost:3000)
cd backend && npm run dev
cd frontend && npm run dev
```

<details>
<summary><strong>🔑 Demo Test Credentials (from <code>npm run seed</code>)</strong></summary>

| Role | Username | Email | Password | Elo |
| :--- | :--- | :--- | :--- | :---: |
| **Admin** | `admin` | `admin@demo.com` | `Admin@123` | `1200` |
| **Player** | `riya` | `riya@demo.com` | `Player@123` | `1200` |
| **Player** | `kabir` | `kabir@demo.com` | `Player@123` | `1260` |
| **Player** | `meera` | `meera@demo.com` | `Player@123` | `1410` |
| **Player** | `arjun` | `arjun@demo.com` | `Player@123` | `980` |
| **Player** | `tara` | `tara@demo.com` | `Player@123` | `840` |
| **Player** | `dev` | `dev@demo.com` | `Player@123` | `620` |

</details>

---

## 🚀 Deployment

> [!TIP]
> Socket.IO requires a persistent Node.js server (**Render**, **Railway**, or **Fly.io**). Do not deploy `backend/` as serverless functions.

### Option A — Single Unified Service on Render (Recommended)
Uses [render.yaml](./render.yaml). Express serves `/api/*`, `/socket.io`, and the compiled `frontend/dist` bundle from one domain.

- **Build Command:** `npm run build`
- **Start Command:** `npm start`
- **Health Check:** `/api/health`
- **Env Vars:** `NODE_ENV=production`, `PORT=8000`, `MONGODB_URL`, `JWT_SECRET`, `CLIENT_URL=https://<your-app>.onrender.com`, `ADMIN_USERNAMES=admin`, `COOKIE_SAMESITE=lax`

### Option B — Split Deployment (Vercel Frontend + Render Backend)
- **Backend (Render):** Root `backend`, Build `npm install`, Start `npm start`, set `CLIENT_URL=https://<your-app>.vercel.app` and `COOKIE_SAMESITE=none` for cross-site HTTP-only JWT cookies.
- **Frontend (Vercel):** Root `frontend` (includes [frontend/vercel.json](./frontend/vercel.json) SPA rewrites), Build `npm run build`, Output `dist`, set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL.

---

## 🧪 Testing & Verification

```bash
npm run lint                  # ESLint across frontend/
npm test                      # Backend Elo tests + Frontend chess rules & AI tests
npm run build --prefix frontend   # Production Vite build -> frontend/dist/
```

---

## ⚠️ Known Limitations

- **Client-side rules in live multiplayer:** Move validation runs in `chessLogic.js` on the client and syncs via Socket.IO; moving validation + timed chess clocks to the server is the next planned milestone.
- **In-memory Socket.IO state:** Active rooms, online user maps, and matchmaking queues live in single-instance Node memory (horizontal scaling requires a Redis adapter).
- **Lobby custom time controls:** The time-control selector in `/game/lobby` is marked `UNDER DEVELOPMENT`.

---

<div align="center">

**Built with ♟️ by Priya, Khush, Sani & Pawan**

</div>
