# Chess Game Architecture and From-Scratch Rebuild Specification

> Source-grounded architecture and implementation brief for rebuilding this application from an empty workspace. The intended result is a faithful recreation of the active product described here, not a feature redesign. Treat observations and contracts below as the specification; where the existing source is incomplete or contradictory, the limitation is explicitly called out instead of being guessed.

## 1. Project at a glance

This is a full-stack multiplayer chess application with a React single-page frontend and an Express/Socket.IO backend. MongoDB is accessed through Mongoose. HTTP handles authentication, profiles, friendships, game records, settings, and chat persistence; Socket.IO handles live presence, matchmaking, game-room coordination, chess updates, and notifications.

```mermaid
flowchart LR
  Browser["React SPA<br/>Vite / React Router"]
  API["Express HTTP API<br/>REST + JWT cookie"]
  Realtime["Socket.IO<br/>presence / rooms / live game"]
  DB[("MongoDB<br/>Mongoose models")]

  Browser -->|"HTTP /api/*"| API
  Browser <-->|"Socket.IO events"| Realtime
  API --> DB
  Realtime -. "in-memory room and presence state" .-> Realtime
```

### Main runtime pieces

| Area | Responsibility | Main entry points |
|---|---|---|
| Frontend | Pages, chess UI and rules, client state, API calls, live event listeners | [`frontend/src/main.jsx`](frontend/src/main.jsx), [`frontend/src/Router.jsx`](frontend/src/Router.jsx) |
| HTTP backend | API middleware, route mounting, static frontend serving, server startup | [`backend/server.js`](backend/server.js) |
| Realtime backend | Socket connections, online users, matchmaking queue, game rooms, event relay | [`backend/socket/socket.js`](backend/socket/socket.js) |
| Persistence | MongoDB connection and document schemas | [`backend/db/connectDb.js`](backend/db/connectDb.js), [`backend/models/`](backend/models/) |

This repository is a two-part application, not a package-managed monorepo: `frontend/` has a `package.json`; there is no backend or root package manifest in the inspected root.

## 2. Source inventory

The counts below were computed from the current workspace tree. Frontend counts include non-code files in each directory; 138 files under `frontend/src` use `.js` or `.jsx`.

### Backend — 27 files

| Directory / layer | Files | Role |
|---|---:|---|
| `backend/server.js` | 1 | Express/HTTP startup and middleware |
| `backend/controllers/` | 6 | Request handling and persistence logic |
| `backend/db/` | 1 | MongoDB connection |
| `backend/middleware/` | 1 | JWT authentication |
| `backend/models/` | 10 | Mongoose schemas and models |
| `backend/routes/` | 6 | HTTP route declarations |
| `backend/socket/` | 1 | Socket.IO server and live state |
| `backend/utils/lib/` | 1 | JWT creation |

### Frontend — 205 files under `frontend/src`

| Directory / layer | Files | Role |
|---|---:|---|
| `components/` | 66 | Reusable UI, chess UI, lobby, profile, invite, dashboard, and design-system components |
| `pages/` | 16 | Route-level screens |
| `hooks/` | 13 | API workflows and feature-specific React hooks |
| `store/` | 17 | Zustand client state stores |
| `utils/` | 17 | Chess rules, FEN, notation, formatting, sound, and UI helpers |
| `context/` | 2 | Socket provider and an older auth context |
| `assets/` | 58 | Image, chess-piece, and board-theme resources |
| `test/` | 2 | Standalone chess/result UI test or demo components |
| `sounds/` | 7 | Sound assets |
| `lib/` | 1 | Shared component utility |
| `src/` root | 6 | App/router entry modules and global styles |

Notable component subdirectories are `components/chess`, `components/MutiplayerGame`, `components/InvitePage`, `components/landingPage`, `components/lobby`, `components/profile`, `components/dashboard`, and `components/ui`.
