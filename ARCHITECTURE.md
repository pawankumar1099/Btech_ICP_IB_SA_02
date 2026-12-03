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

## 3. Runtime and entry-point wiring

### Frontend startup and routes

1. [`frontend/index.html`](frontend/index.html) provides `#root` and loads `/src/main.jsx`.
2. [`frontend/src/main.jsx`](frontend/src/main.jsx) mounts React, wraps the router in React DnD's `DndProvider`, and renders a `react-hot-toast` toaster.
3. `main.jsx` imports the browser router from [`frontend/src/Router.jsx`](frontend/src/Router.jsx); this is the active route tree.
4. [`frontend/src/components/RootLayout.jsx`](frontend/src/components/RootLayout.jsx) is the active root route layout. It checks auth, mounts `SocketProvider`, and renders the selected child route.
5. [`frontend/src/components/PrivateRoute.jsx`](frontend/src/components/PrivateRoute.jsx) and `PublicRoute.jsx` gate route groups based on the Zustand auth store.

The active route tree includes:

| Route | Screen / access |
|---|---|
| `/` | Home |
| `/login`, `/signup` | Public-only authentication screens |
| `/menu` | Authenticated game menu |
| `/leaderboard` | Authenticated leaderboard |
| `/game/multiplayer` | Authenticated multiplayer chess (`MultiplayerGame1`) |
| `/profile` | Authenticated profile |
| `/friends/invite` | Authenticated invite/friends screen |
| `/game/matchmaking` | Authenticated matchmaking |
| `/game/lobby` | Authenticated chess lobby |
| `/test` | Add-friend/test screen |
| `*` | Not-found page |

[`frontend/src/App.jsx`](frontend/src/App.jsx) contains a separate `Routes` tree, but `main.jsx` does not import it. Treat it as an alternate/unused route implementation unless the entry-point wiring is changed. Similarly, [`frontend/src/context/AuthContext.jsx`](frontend/src/context/AuthContext.jsx) is not the active auth provider; the running route tree uses `store/authStore.js`.

### Backend startup

[`backend/server.js`](backend/server.js) imports the shared Express app and HTTP server from the Socket.IO module, loads dotenv, installs CORS, JSON/urlencoded parsing, and cookie parsing, mounts the API routers, serves `frontend/dist`, then starts listening and calls `connectDb()`.

The backend defaults to port `9000` (`PORT` overrides it). The Vite dev server is configured on port `3000`, proxies `/api` to `http://localhost:8000`, and the frontend Socket.IO provider also connects to `http://localhost:8000`. These configured ports do not currently agree by default.

The static frontend is served from `path.resolve()/frontend/dist`; this assumes the backend process is started with the repository root as its working directory and that the frontend has already been built into that location.

### Actual layering

The backend follows a lightweight route → controller → Mongoose model structure, with auth middleware applied at route declarations. There is no separate service or repository layer. The frontend is organized around route screens, reusable feature components, hooks for operations, Zustand stores for state, and utility modules. HTTP and Socket.IO are separate communication channels but share the same server process on the backend.

## 4. Frontend architecture

### Feature areas

- **Authentication and identity:** login/signup pages, cookie-backed session check, logout, protected/public routes.
- **Game selection and navigation:** home, game menu, matchmaking, lobby, invite flow, and active-game banner.
- **Chess gameplay:** board and piece UI, move selection, legality checks, castling/promotion/check/checkmate handling, move history, player info, controls, and game result UI.
- **Social play:** user search, friend requests, friend list, online presence, direct game requests/challenges, and notifications.
- **In-game communication:** room chat UI and persisted game messages.
- **Player profile and analytics:** profile, leaderboard, game history, charts, and admin analytics.
- **Preferences:** board theme, piece type, and sound settings.

### Client state

The client uses Zustand. Key stores include:

| Store | State area |
|---|---|
| `authStore.js` | Auth user, auth status, loading, `/api/auth/me` check |
| `chessStore.js` | Board, turn, move validation/state, notation, history, promotion, result, chess socket |
| `socketStore.js` | Socket, room, player color, live game listeners |
| `gameStore.js`, `gameDataStore.js`, `resultStore.js` | Game metadata, participants, result and matchmaking outcomes |
| `useFriendStore.js`, `notificationStore.js`, `onlineStore.js` | Friends, requests, notifications, online IDs |
| `messageStore.js` | Current chat messages |
| `settingStore.js` | User board, pieces, and sound preferences |
| Other stores | Search, toast, theme, responsive state, turn, admin, and related UI state |

`SocketProvider` creates a client connection when `authStore.authUser` exists, passes the user ID in the handshake query, and stores the socket in the socket/chess stores. The auth check uses `GET /api/auth/me`; login and signup set the in-memory auth store from API responses.

### Chess state and persistence

Chess move rules and board state are implemented on the frontend (`utils/chessLogic.js`, `store/chessStore.js`), not delegated to a server-side chess engine. The client transmits move data/FEN/notation through Socket.IO to the opponent. Game state is also cached in browser `localStorage` for reload recovery. The backend has `GameStatus` persistence and endpoints for save/load/reconnect; the active multiplayer page reads board, turn, room, color, history, and notation from local storage and re-joins the room.

### API and event integration

Feature hooks (for example `useFriend`, `useRequest`, `useMessage`, `useGame`, and `useMatchmaking`) make HTTP requests and update stores. Components subscribe to Socket.IO events through `SocketProvider` or feature-specific listeners. Some social/game request workflows exist both under `/api/friends` and `/api/users`, and notification-oriented alternatives exist under `/api/notifications`.

## 5. Backend HTTP API

All listed routes are mounted in `backend/server.js`. Unless otherwise noted, routes below have `protectedRoute` middleware and therefore require a valid `jwtToken` cookie.

### Authentication — `/api/auth`

| Method | Path | Purpose |
|---|---|---|
| GET | `/me` | Return the authenticated user |
| POST | `/signup` | Create user/settings and issue JWT cookie |
| POST | `/login` | Authenticate and issue JWT cookie |
| DELETE | `/logout` | Clear JWT cookie |

`/signup` and `/login` are public; `/me` is protected. Signup validates email/gender/password, hashes passwords with bcrypt, creates default settings, and returns a user summary. Login uses username/password. JWTs are signed for seven days and stored as an HTTP-only `jwtToken` cookie.

### Users — `/api/users`

| Method | Path | Purpose |
|---|---|---|
| GET | `/search?query=...` | Search usernames |
| GET | `/requests` | Get friend requests |
| POST | `/send/friend-request/:id` | Send friend request |
| POST | `/send/accept-request/:id` | Accept friend request |
| POST | `/send/deny-request/:id` | Decline friend request |
| GET | `/game/get` | Get game requests |
| POST | `/game/send/:id` | Send game request |
| POST | `/game/accept/:id` | Accept game request |
| POST | `/game/decline/:id` | Decline game request |
| GET | `/get/player/:id` | Get a player by ID |
| GET | `/profile` | Get profile and recent game history |
| GET | `/` | List users (excluding current user) |
| PUT | `/edit/profile` | Update profile/password |
| GET | `/leaderboard` | Get top players and current rank |
| POST | `/game/save` | Save completed game and update Elo/statistics |
| POST | `/game/players/details` | Get current and opponent player details |
| GET | `/friends` | Get populated friend list |
| PUT | `/notifications/read` | Mark notification types as read |
| POST | `/notification/read/:id` | Mark one notification as read |
| POST | `/game/reconnect` | Save game state for reload recovery |
| GET | `/game/check` | Check saved game state |
| GET | `/gameHistory` | Return chess analytics aggregates |
| GET | `/all` | List users without password |
| GET | `/notifications` | List all notifications |
| GET | `/games` | List all game history |
| GET | `/settings` | Read current user settings |
| POST | `/settings/change` | Update settings |
| POST | `/game/save-status` | Upsert game state by room and color |
| POST | `/game/load-status/:roomId` | Load saved game state |
| GET | `/admin` | Check admin status (username-based) |

The route file declares `GET /game/check` twice. User, game, notification, and social responsibilities are grouped here alongside their other dedicated route groups.

### Friends — `/api/friends`

| Method | Path | Purpose |
|---|---|---|
| DELETE | `/remove/:id` | Remove friendship |
| POST | `/request/:id` | Send friend request |
| POST | `/accept/:id` | Accept friend request |
| POST | `/decline/:id` | Decline friend request |

### Notifications — `/api/notifications`

| Method | Path | Purpose |
|---|---|---|
| GET | `/requests` | Fetch unread friend requests and challenges |
| DELETE | `/markAsRead/:id` | Mark/delete one notification/request |
| DELETE | `/markAsRead` | Mark all relevant notifications read |
| POST | `/send/friend-request/:id` | Send friend request via notification model |
| POST | `/send/accept-request/:id` | Accept friend request via notification model |
| POST | `/send/deny-request/:id` | Decline friend request via notification model |
| POST | `/game/send/:id` | Send game request |
| POST | `/game/accept/:id` | Accept game request |
| POST | `/game/decline/:id` | Decline game request |

### Games — `/api/game`

| Method | Path | Purpose |
|---|---|---|
| POST | `/new` | Create a `ChessGame` document |
| GET | `/players/:id` | Get current user and opponent |
| GET | `/:id` | Game lookup route; controller is currently an empty stub |
| POST | `/:id/move` | Move route; controller is currently an empty stub |
| POST | `/challenge/:id` | Create a player challenge |

### Game chat — `/api/game/messages`

| Method | Path | Purpose |
|---|---|---|
| GET | `/:roomId` | Fetch persisted room messages |
| POST | `/message/send/` | Persist a message in a room |

## 6. Realtime architecture

[`backend/socket/socket.js`](backend/socket/socket.js) creates an Express app, HTTP server, and Socket.IO server. It maintains in-memory `userSocketMap`, `userIdMap`, `gameRooms`, and `matchmakingQueue` state. This state exists only in the running process; it is separate from MongoDB documents.

### Event groups

| Capability | Client-to-server events | Server-to-client events / behavior |
|---|---|---|
| Presence | Connection includes `userId` query | `online_users` broadcast |
| Direct room join | `joinGame`, `joinGameOnReload` | `assignColor`, `startGame` |
| Random matchmaking | `joinQueue` | `matchFound`, `startRandomGame` |
| Chess moves | `movePiece`, `pawnPromotion`, `isCheckmated` | `updateBoard`, `updateBoardOnPawnPromotion`, `checkmate` |
| Game outcome | `resign`, `drawRequest`, `drawAccepted`, `gameOver` | `resigned`, `newDrawRequest`, `drawResult` |
| Friend actions | `send-friend-request`, `accept-friend-request`, `decline-friend-request`, `remove-friend` | `new-friend-request`, `hasAcceptRequest`, `decline-request`, `removedByfriend` |
| Game invitations | `game-request`, `challenge-player`, `accept-game-request`, `readyStatus` | `hasGameRequest`, `has-new-challenge`, `hasAccepted`, `statusChange` |
| Chat | `hasSendMessage` | `newMessage` to other room members |
| Reload signal | `reload` | `reloaded` broadcast |

Socket events relay game moves and message notifications; message contents are persisted separately through the HTTP chat API. Matchmaking and room membership are implemented in process memory, and disconnect handling removes a user's socket and room membership.

## 7. Data model

MongoDB connectivity is established by [`backend/db/connectDb.js`](backend/db/connectDb.js) using `MONGODB_URL`. Mongoose model definitions are in `backend/models/`. References below are `ObjectId` references where the schema declares `ref`; there are no SQL-style foreign keys or transaction boundaries declared in the inspected code.

| Model / collection model name | Main fields and relationships |
|---|---|
| `User` | `username`, `email`, password hash, `profileImg`, `gender`, `elo` (default 400), rapid win/loss/draw counters, and `friends[]` referencing `User`; timestamps enabled |
| `Games` (`game.model.js`) | Completed game record: white/black users, `won`, board, turn, moves, room ID, notation, max time, before/after ratings, usernames, and result type (`checkmate`, `resign`, `draw`, `timeout`); timestamps enabled |
| `ChessGame` | Participants (`players.white/black`), current FEN, status, move history with move/FEN/analytics metadata, final analytics, and required `ranked` flag; timestamps and player index |
| `FriendRequest` | `from`/`to` User refs, type (`send`, `accept`, `decline`, `remove`), `isRead`, timestamps |
| `Notification` | `from`/`to` User refs, optional `gameId`, message, type for friend/game request lifecycle, `isRead`, timestamps |
| `Challenge` | Host/guest User refs and embedded host/guest display objects, status lifecycle, guest-ready flag, time-control/color/mode config, expiry, read flag, timestamps |
| `GameMessage` | Room ID, sender User ref, message content and type (`text` or `image`), timestamps |
| `GameMode` | White/black User refs, board, turn, notation by participant, player color, room ID |
| `GameStatus` | White/black User refs, board, turn, notation, player color, room ID, timestamps; used for saving/reloading state |
| `Settings` | User ref, sound, board color name and tile colors, piece type |

### Relationships and persistence behavior

- Users link to friends through a self-referencing `friends` array.
- Requests, notifications, game messages, challenges, game history, game state, and settings link to users through Mongoose references.
- Settings are created for a user at signup, keyed by `userId`; the schema does not declare this field unique.
- Completed-game persistence updates both users' Elo/rapid statistics and creates a `Games` record in `saveGameDetails`.
- Live board and turn state can be saved as `GameStatus`; `GameMode` and `ChessGame` also describe game-state/history concepts.
- No explicit multi-document MongoDB transaction/session usage is present in the inspected controllers.

## 8. Configuration and dependencies

### Frontend

[`frontend/package.json`](frontend/package.json) defines:

- Scripts: `dev` (Vite), `build` (Vite build), `lint` (ESLint), `preview` (Vite preview).
- Runtime: React `^18.3.1`, React DOM `^18.3.1`, React Router DOM `^7.2.0`, Vite `^6.0.5`, Socket.IO client `^4.8.1`, Zustand `^5.0.3`, Axios `^1.8.2`.
- UI and supporting libraries include Radix UI packages, Tailwind CSS `^3.4.17`, `tailwindcss-animate`, `lucide-react`, `react-icons`, `react-hot-toast`, Framer Motion, Chart.js / react-chartjs-2, React DnD, and `xlsx`.
- Development tooling includes ESLint `^9.17.0`, the Vite React plugin, PostCSS, Autoprefixer, and React ESLint plugins.

Relevant configuration:

| File | Role |
|---|---|
| `frontend/vite.config.js` | React plugin, `@` alias to `src`, dev port 3000, `/api` proxy to port 8000 |
| `frontend/tailwind.config.js` | Tailwind content paths, class-based dark mode, theme tokens, animation plugin |
| `frontend/postcss.config.js` | PostCSS build configuration |
| `frontend/eslint.config.js` | ESLint flat config for JS/JSX, React, hooks, and refresh |
| `frontend/jsconfig.json` | Editor/module alias mapping for `@/*` |
| `frontend/components.json` | shadcn/ui generator style, aliases, Tailwind/CSS paths, Lucide icon config |
| `frontend/index.html` | Browser document title and app mount/script |

### Backend and environment

The backend source imports Express, Socket.IO, Mongoose, dotenv, cookie-parser, cors, bcryptjs, and jsonwebtoken. No backend `package.json`, lockfile, engine declaration, or explicit version pins were found, so exact backend dependency versions and Node runtime requirements cannot be established from the repository.

Backend environment variables referenced in source:

| Variable | Use |
|---|---|
| `PORT` | HTTP/Socket.IO server port; default `9000` |
| `MONGODB_URL` | Mongoose connection URI |
| `JWT_SECRET` | Sign and verify authentication tokens |
| `NODE_ENV` | Controls JWT cookie `secure` setting |

`frontend/.env` and root `.env` are ignored by Git via `.gitignore`; no values are documented here. The Vite config calls `dotenv.config()` but has no explicit environment variable controlling the API proxy or Socket.IO URL.

## 9. Important implementation boundaries and observed caveats

These are source observations that affect how the current architecture should be understood:

1. **Port alignment:** Vite proxies API traffic to port `8000`; the Socket.IO client also targets `8000`; backend startup defaults to `9000`. An environment override or external process configuration is needed for these to communicate as configured.
2. **Alternative route/auth code:** `App.jsx` defines routes but is not mounted by `main.jsx`. The active tree is `Router.jsx` → `RootLayout.jsx`. Active authentication state is in Zustand `authStore`, not `AuthContext.jsx`.
3. **Overlapping request implementations:** Friend and game request flows appear in both `/api/friends` and `/api/users`, and a separate notification-centric implementation is mounted at `/api/notifications`. The associated controller/model paths differ (`FriendRequest`/`Challenge` versus `Notification`).
4. **Different game-state records:** `Games`, `ChessGame`, `GameMode`, and `GameStatus` represent completed results, richer game/history state, and save/reload state. The live multiplayer client also stores current board data in `localStorage`.
5. **Incomplete game API handlers:** `checkGameExists` and `playedMove` in `game.controllers.js` are empty functions, although their routes are mounted.
6. **Route duplication:** `GET /api/users/game/check` is declared twice in `user.routes.js`.
7. **Backend package metadata:** The backend has no package manifest or lockfile in the repository root/backend directory, so backend installation and runtime versions are not reproducible from this repository alone.
8. **Operational scope:** No deployment manifests or backend-specific test runner/configuration were present in the inspected source inventory. Frontend scripts provide build and lint commands; `src/test/` contains two JSX test/demo components rather than a configured test script.

## 10. Typical user and game flows

### Authentication

```text
Login/signup form
  -> POST /api/auth/login or /api/auth/signup
  -> backend validates credentials/input and writes JWT cookie
  -> frontend sets Zustand auth state
  -> RootLayout reconnects Socket.IO with userId
```

On page load, `RootLayout` calls `authStore.checkAuth()` when the client has no authenticated user. The backend verifies the cookie, loads the user, and returns the user document without the password field.

### Friend request and challenge

```text
Client hook
  -> authenticated HTTP request creates request/notification
  -> client emits Socket.IO event for immediate recipient update
  -> recipient SocketProvider receives event and updates toast/request state
  -> accept/decline endpoint changes persistence
```

### Multiplayer game

```text
Matchmaking or invitation
  -> Socket.IO room / match assignment and player color
  -> client chess store applies a locally validated move
  -> movePiece event relays move/FEN/notation to other room member
  -> client maintains board and localStorage recovery state
  -> completed-game HTTP save updates player statistics and Games history
```

### In-game chat

```text
GET /api/game/messages/:roomId
  -> load persisted room chat
POST /api/game/messages/message/send
  -> persist GameMessage
  -> hasSendMessage event
  -> newMessage event to the other room member
```

## 11. Where to start reading

| If you need to understand… | Start here |
|---|---|
| App startup and active routes | [`frontend/src/main.jsx`](frontend/src/main.jsx), [`frontend/src/Router.jsx`](frontend/src/Router.jsx), [`frontend/src/components/RootLayout.jsx`](frontend/src/components/RootLayout.jsx) |
| Backend wiring and endpoint mounting | [`backend/server.js`](backend/server.js), [`backend/routes/`](backend/routes/) |
| Authentication | [`backend/controllers/auth.controllers.js`](backend/controllers/auth.controllers.js), [`backend/middleware/protectedRoute.js`](backend/middleware/protectedRoute.js), [`frontend/src/store/authStore.js`](frontend/src/store/authStore.js) |
| Live game protocol | [`backend/socket/socket.js`](backend/socket/socket.js), [`frontend/src/store/chessStore.js`](frontend/src/store/chessStore.js), [`frontend/src/pages/MultiplayerGame1.jsx`](frontend/src/pages/MultiplayerGame1.jsx) |
| Friends and notifications | [`backend/controllers/friend.controllers.js`](backend/controllers/friend.controllers.js), [`backend/controllers/notification.controllers.js`](backend/controllers/notification.controllers.js), [`frontend/src/hooks/useRequest.js`](frontend/src/hooks/useRequest.js) |
| Persistence/schema | [`backend/models/`](backend/models/), [`backend/controllers/user.controllers.js`](backend/controllers/user.controllers.js) |
| Build and frontend tooling | [`frontend/package.json`](frontend/package.json), [`frontend/vite.config.js`](frontend/vite.config.js) |
