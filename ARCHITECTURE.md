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

## 12. From-scratch reconstruction brief

### Product identity and goal

Rebuild **ChessNerds**, a browser-based chess social and multiplayer product. A visitor can explore the landing page, register or sign in, then use an authenticated game menu to enter random matchmaking or invite/search for friends. The product also includes a player profile/history, Elo leaderboard, settings, and in-game chess/chat surfaces.

The application is a responsive web SPA backed by a JSON HTTP API, a realtime Socket.IO channel, and MongoDB. It is not a chess tutorial, a static mockup, a mobile-native app, or a single-player-only board demo.

### Fidelity rules for the implementation agent

1. Reproduce the active route tree and interactions in Sections 3–10. Do not copy the inactive `App.jsx` route tree as the application entry point.
2. Use the existing visual resources when they are available in the source workspace. Important assets include `frontend/src/assets/s1.png` (landing hero), `chess.png` (menu illustration), the piece/theme folders under `assets/`, and sound files under `sounds/`. Do not replace supplied chess artwork with unrelated stock images.
3. Keep the product's visual language: dark charcoal/brown surfaces, muted gray text, thin warm-gray borders, green chess/action accents, and compact card-like layouts. The active gameplay palette includes page `#161512`, panel `#262421`, secondary panel `#211f1c`, border `#312e2b`/`#3d3a35`, and primary green `#81b64c`; board colors are user-selectable.
4. Preserve responsive differences: landing navigation collapses to a hamburger on small screens; the invite sidebar/list adjusts at narrow widths; the chess screen changes from a board-plus-sidebar layout on desktop to vertically arranged content with fixed bottom controls on mobile.
5. Rebuild behavior, not just appearance. Buttons must invoke their described navigation, HTTP request, state update, or socket event. Include loading, empty, error, and confirmation states when they exist in the source behavior.
6. Preserve the existing request paths, event names, payload meaning, and MongoDB entity fields in the data/API sections. Do not silently rename fields or combine distinct existing persistence models.
7. Keep authentication based on the `jwtToken` HTTP-only cookie and hydrate auth state through `GET /api/auth/me`. Never put passwords or JWT secrets in browser storage.
8. Use one consistent API/socket base URL supplied by environment configuration. The source has a mismatch (Vite and client socket target port 8000, backend defaults to 9000); do not reproduce the mismatch as an accidental deployment failure. Document the selected local defaults.
9. Do not invent unfinished semantics. The source has empty game route handlers, placeholder/static UI content, and multiple overlapping request implementations. See Section 14 and make any necessary build choice explicit.
10. Build and verify incrementally. A faithful rebuild is not complete until the acceptance checklist in Section 15 passes.

### Page-by-page reconstruction requirements

| Route | Required visible structure and behavior |
|---|---|
| `/` | Shared top navigation with ChessNerds identity, home/profile/leaderboard links, responsive menu, and user/login affordance; full-width hero using the supplied `s1.png` with dark overlay, prominent chess-platform headline, descriptive copy, and “Get Started” action to `/login`; footer with developer/about links, social links, and copyright line. |
| `/login` | Centered dark card on the charcoal page, “Welcome Back” heading and helper text, username/password fields, password visibility toggle, link to signup, submit button with busy spinner, validation and API error feedback. Authenticated users should be sent to `/menu`. |
| `/signup` | Matching dark auth card with rook mark, username, gender selection (male/female/other), email, password with visibility toggle, link back to login, submit/busy states, and server validation feedback. Successful signup authenticates the user and navigates to `/menu`. |
| `/menu` | Full viewport dark game menu. Top-left controls expose profile, logout confirmation, and admin dashboard only when authorized. Hamburger reveals leaderboard/settings links. Main centered panel says “Ready to Play?”, with “Play Now” to `/game/matchmaking` and “Invite Friends” to `/friends/invite`; supplied chess illustration appears beside the panel at desktop widths. |
| `/game/matchmaking` | Dark centered matchmaking card with user avatar/Elo, opponent placeholder, VS indicator, changing search status, five-minute countdown, and Start action. Start joins the Socket.IO queue; matching receives room/color/opponent and proceeds toward the game. Existing source has a separate `startRandomGame` redirect to `/test`; make actual desired transition an explicit implementation decision rather than guessing. |
| `/friends/invite` | Dark full-screen social workspace with collapsible/responsive sidebar, top menu/search, list of user cards showing avatar, username and Elo, add/remove-friend action, inbox affordance/modal, request/challenge notifications, and online indicators where available. Search results replace the normal user list. Actions persist through authenticated APIs and notify recipients in realtime. |
| `/game/lobby` | Dark centered lobby card with two player avatar/status areas separated by VS, host-controlled-looking settings area, rated/casual choice, board/piece customization action, ready/start action, exit confirmation, and settings modal. The source time-control control is disabled and labeled “UNDER DEVELOPMENT”; do not present it as working. |
| `/game/multiplayer` | Responsive two-column desktop game surface: chessboard/player panels plus right sidebar tabs for moves/chat and bottom controls. On narrow screens, stack board and sidebar and keep controls reachable at the viewport bottom. Restore board, turn, room, color, history and notations from saved browser state when present; reconnect to the Socket.IO room. |
| `/profile` | Split layout with profile/sidebar navigation and main “Games” section. Fetch profile and recent history; show empty state when no games exist; otherwise render game cards with date, user Elo, and rating change. |
| `/leaderboard` | Back navigation, centered “Leaderboard” heading, ranked username/Elo table, medal treatment for the first three rows, highlight the current user, and a card with the user's current rank/Elo. Fetch from `/api/users/leaderboard`. |
| `/test` | Existing route points to an AddFriend/test screen and is used by some source matchmaking/game-start handlers. Keep it only if reproducing observed source navigation; it is not the normal intended destination for an active chess game. |
| `*` | Branded not-found screen with a clear way to return to the home or menu route. |

### Gameplay surface details

- Render an 8×8 alternating-color board with coordinate labels, the standard initial piece arrangement, and the player's perspective; black-player perspective reverses board rows.
- Render pieces from the selected piece set. Support click-to-select and drag-and-drop moves. Highlight selected legal destinations, indicate capture destinations, and update highlights on hover/drop.
- Keep current turn, player color, captures, notation, and move history synchronized in client state. Reject a move if it is not the local player's turn or fails the chess legality checks.
- Support move navigation to first, previous, next, and latest position using stored FEN/history; disable navigation controls at the history boundaries.
- Include promotion selection, check/checkmate/result states, draw request/accept actions, resign action, and game-end cleanup where those flows are wired in the source.
- Relay moves to the opponent with room, move coordinates/piece, resulting FEN, and notation; do not rely on HTTP polling for live board updates.
- The source implements chess rules in frontend utilities. Rebuilding the rules must account for normal pawn, rook, knight, bishop, queen, king movement, path blocking, check safety, castling rights, promotion, and check/checkmate as supported by those utilities. Confirm whether edge rules such as en passant are implemented before claiming complete FIDE-rule coverage.
- Persist chat messages over HTTP and use Socket.IO only to notify the other participant that a new persisted message is available. The visible current `ChatTab` contains hardcoded sample conversation data; a complete functional clone should connect it to the existing message API/store instead of treating those samples as real messages.

### Visual system to reproduce

- **Global style:** full-bleed viewport sections, dark chess-site aesthetic, rounded panels, subtle borders/shadows, and restrained transition/hover feedback.
- **Primary colors:** page background `#161512`; panel `#262421`; secondary panel `#211f1c`; green action/highlight `#81b64c`; warm gray borders `#312e2b`/`#3d3a35`; body text generally `#bababa` to white.
- **Auth cards:** narrow centered card, secondary surface, thin border, clear labels and inputs, green accent, centered headline and alternate-auth link.
- **Game board:** square responsive board, eight columns, board themes persisted per user; avoid fixed desktop-only sizing.
- **Typography:** bold uppercase micro-labels for game controls/settings, clear large page headings, muted helper copy.
- **Feedback:** use toast-style success/error notifications for asynchronous actions, spinners while submitting/loading, and confirmation dialogs for logout or leaving a game.
- **Accessibility:** semantic buttons/forms, labels associated with inputs, keyboard-operable controls and dialogs, visible focus states, and meaningful alt text for avatars/assets.

## 13. Rebuild sequence for an AI coding agent

Implement in dependency order; finish and verify each phase before starting the next.

1. **Workspace and configuration:** create the frontend and backend package projects, wire development/build scripts, configure a single API/socket origin, environment loading, frontend aliasing, CSS/theme system, and static build serving.
2. **Persistence and backend shell:** create MongoDB connection, all ten Mongoose models using Section 7 fields, Express middleware, auth cookie handling, protected route middleware, route modules, and typed/validated response/error shapes.
3. **Auth and route skeleton:** create the active route hierarchy, root layout, public/private guards, auth hydration, login/signup, menu, not-found, and navigation.
4. **Social features:** implement search, friends, request/inbox state, friend/game challenge flows, notifications and online presence. Choose a single canonical flow per behavior while retaining the documented API/event contract.
5. **Chess domain:** implement board representation, movement validation, check detection, turn handling, castling/promotion, notation/FEN/history, player-side orientation, and focused rules tests before wiring realtime events.
6. **Realtime and multiplayer:** authenticate/connect Socket.IO clients, track presence, join/rejoin rooms, pair matchmaking players, relay legal move updates, negotiate draw/resign/game-over, and clean room state on disconnect.
7. **Game UI:** create matchmaking, lobby, chessboard, player information, move history, settings, chat, result dialog, mobile controls, and local recovery. Connect every interaction to its store/API/socket operation.
8. **Profile and ranking:** persist completed results, update Elo/rapid statistics consistently, render profile history/leaderboard, and implement admin analytics only for the authorized account.
9. **Visual matching and assets:** use existing artwork, piece sets, sounds and theme colors; tune desktop and narrow viewport layouts against each route's description above.
10. **Verification:** run frontend lint/build, backend startup/API smoke tests with a configured database, and end-to-end flows for signup/login, friend request, matchmaking, legal move relay, reload recovery, game result persistence, and logout.

## 14. Source fidelity boundaries and incomplete behavior

This rebuild target is based on the active source tree, but parts of the source are prototypes rather than complete behaviors. The implementation agent must distinguish these from confirmed product behavior.

| Source observation | Reconstruction instruction |
|---|---|
| `frontend/src/main.jsx` mounts `Router.jsx`; it does not mount `App.jsx`. | Use `Router.jsx` as the route source of truth. |
| `AuthContext.jsx` is not mounted by the active root layout; auth lives in Zustand `authStore`. Some older/alternate components still read the context. | Use the active Zustand auth flow consistently. Note any legacy screen that needs adaptation rather than silently assuming the context is populated. |
| `GET /api/game/:id` and `POST /api/game/:id/move` point to empty controller stubs. | Do not use these as implemented persistence contracts unless implementing them explicitly. |
| User/social and notification controllers contain overlapping implementations using different models. | Preserve entity distinctions; select one coherent implementation for each user-facing flow and document which endpoint is canonical. |
| The lobby's actual-exit handler is empty; rated/casual and readiness are mostly local UI state; time control is explicitly disabled. | Keep unimplemented actions visibly disabled or complete them with a defined contract; do not imply they work when they do not. |
| The current game chat component displays hardcoded example messages and its send control is not wired there. | Treat sample text as visual placeholder, not actual server data. Implement the described persisted/realtime chat flow. |
| The Socket.IO server has in-memory matchmaking and room tables, and some client/server event names or data shapes differ across older hooks. | Implement against one event contract derived from `backend/socket/socket.js` and the active screen/hook. Add integration tests for both sides of each event. |
| Some links use `/leaderBoard`, while the active route is `/leaderboard`; other older links point to routes not in `Router.jsx`. | Use the active route spelling and ensure all visible navigation links resolve. |
| Board recovery uses `localStorage`; backend also defines `GameStatus` save/load endpoints. | Document and implement a single recovery precedence rule. Never silently load another player's private state. |
| Board and results are client-driven; the server mainly relays moves and persists game summaries. | Preserve this trust boundary if doing a literal architecture clone; if adding server-authoritative validation, treat that as a deliberate behavior/security enhancement and update the contract. |

## 15. Acceptance checklist for the from-scratch build

### Project and routing

- [ ] Frontend and backend can be installed and started independently; their package manifests and lockfiles agree.
- [ ] The SPA loads at `/` and supports direct browser navigation/refresh on every active route.
- [ ] Public and authenticated routes behave correctly after login, reload, and logout.
- [ ] No visible navigation link points to a missing or mis-cased route.
- [ ] API and Socket.IO use the same configured backend origin in development and production.

### Core user journeys

- [ ] A new user can sign up with username, email, password, and gender; password is hashed server-side and a settings record is created.
- [ ] Existing user can log in, remain authenticated after reload via the HTTP-only cookie, and log out.
- [ ] User can search/list users, send/accept/decline friend requests, view friends, and remove a friend.
- [ ] User can create/receive a direct challenge and enter a lobby or game.
- [ ] Two clients can join random matchmaking, receive distinct colors/opponents, and enter the same game room.
- [ ] Both clients see a legal move update in realtime; invalid and out-of-turn moves do not update the board.
- [ ] Reloading an active game restores the correct board/turn/history and rejoins the game room.
- [ ] Draw/resign/checkmate outcomes are communicated, the game ends for both players, and completed-game history/statistics update.
- [ ] Messages load from persistent room history, send successfully, and appear live to the opponent.
- [ ] Profile history, Elo leaderboard, and board settings load from API data rather than static placeholders.

### UI and quality

- [ ] The landing, auth, menu, invite, lobby, multiplayer, profile, and leaderboard surfaces follow the dark ChessNerds visual system above.
- [ ] Desktop and mobile layouts are usable; the chessboard stays square and controls remain reachable.
- [ ] Loading, empty, validation, API error, socket disconnect/reconnect, and confirmation states are visible and recoverable.
- [ ] Chess rule tests cover each implemented piece, path blocking, king safety, castling, promotion, and game-end detection; unsupported rules are explicitly disclosed.
- [ ] Frontend lint/build and backend startup/API smoke checks pass.
- [ ] No credentials, real user records, or secrets are copied into source/configuration.

## 16. Copyable instruction for a coding agent

Use the following as the task prompt when starting a clean-room implementation:

```text
Build a complete ChessNerds-style multiplayer chess web application from an empty project using this Architecture.md as the source-of-truth product and architecture specification.

First read this entire document. Implement the active routes and flows, visual style, data fields, HTTP endpoints, and Socket.IO event behavior described here. Use the original project's assets if they are available in the workspace. Do not copy inactive App.jsx routing, do not invent semantics for explicitly incomplete source behaviors, and do not leave buttons as decorative controls.

Build the React SPA, Express API, MongoDB persistence, and Socket.IO realtime service as a working end-to-end system. Keep API/socket configuration consistent, protect authenticated actions, hash passwords, and never expose secrets. Preserve the documented schema and response/event contracts unless this document explicitly labels the source as ambiguous or incomplete; record any deliberate choice for such cases.

Work in phases: scaffold/configuration; schemas and backend; auth/routing; social features; tested chess rules; realtime matchmaking and move relay; game UI/chat/recovery; profile/leaderboard/settings; responsive visual polish. After each phase, run the smallest relevant tests/build and fix regressions before continuing.

Before calling the project complete, execute every applicable item in Section 15. Report what is implemented, tests/builds run, and any remaining deviations. Do not claim exact visual or behavioral parity for a flow that was not exercised.
```
