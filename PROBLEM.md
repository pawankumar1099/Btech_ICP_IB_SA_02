# PS 02 — Online Chess Arena (AI Based)

> **W3Grads · Full Stack Development · End-Term Vibe Coding Examination · Team Round (2026)**
>
> *Play rated chess against humans in real time or against an AI that adapts to your level — then let an AI coach replay your game and explain every blunder in plain language.*

---

## Metadata Summary

| Attribute | Details |
| :--- | :--- |
| **Problem Statement** | 02 — Online Chess Arena (AI Based) |
| **Domain** | Gaming / EdTech |
| **Core Challenge** | Server-authoritative real-time game, clocks, engine analysis |
| **Difficulty** | Advanced |
| **Tech Stack** | MERN + Socket.io |
| **User Roles** | `Player` · `Admin` · `(Spectator)` |
| **Mode** | Team · Vibe coding |

> **IMPORTANT:** Every section of the specification is part of the evaluation. Pages, APIs, data models, and rules marked **P0 (Must Have)** are mandatory. During the viva, every team member will be asked to explain parts of the codebase (an API route, schema, component, or design decision). **AI-generated code that nobody on the team can explain earns no marks, and that feature is treated as not implemented.**

---

## Table of Contents

1. [Problem Overview & Objectives](#1-problem-overview--objectives)
2. [Exam Rules & Production-Grade Standards](#2-exam-rules--production-grade-standards)
3. [Key Concepts & Glossary](#3-key-concepts--glossary)
4. [User Roles & Permission Matrix](#4-user-roles--permission-matrix)
5. [End-to-End Walkthrough (Demo Scenario)](#5-end-to-end-walkthrough-demo-scenario)
6. [Functional Requirements (P0 / P1 / P2)](#6-functional-requirements-p0--p1--p2)
7. [User Flows & Game State Transitions](#7-user-flows--game-state-transitions)
8. [Pages & Screens](#8-pages--screens)
9. [API Specification (REST & Socket.io)](#9-api-specification-rest--socketio)
10. [Database Design (MongoDB)](#10-database-design-mongodb)
11. [Business Rules, Formulas & Edge Cases](#11-business-rules-formulas--edge-cases)
12. [UI / UX & Design System](#12-ui--ux--design-system)
13. [Authentication & Security](#13-authentication--security)
14. [Tech Stack, Suggested Folder Structure & Env Config](#14-tech-stack-suggested-folder-structure--env-config)
15. [Team Division, Milestones & Vibe Coding Playbook](#15-team-division-milestones--vibe-coding-playbook)
16. [Submission Format & Deliverables](#16-submission-format--deliverables)
17. [Evaluation Rubric (100 Marks + Bonus)](#17-evaluation-rubric-100-marks--bonus)
18. [Implementation Hints, Common Mistakes & FAQ](#18-implementation-hints-common-mistakes--faq)

---

## 1. Problem Overview & Objectives

Chess.com and Lichess showcase classic full-stack engineering challenges: real-time multiplayer, tamper-proof clocks, rating systems, matchmaking queues, and heavy compute (engine analysis) that must never freeze the browser UI.

### Core Product Capabilities
1. **Real-Time Rated Multiplayer:** Play rated/casual chess against human opponents with server-managed clocks and matchmaking.
2. **Adaptive AI Opponent:** Play against an AI opponent (Stockfish WASM in a Web Worker) across multiple difficulty levels without blocking the UI thread.
3. **Game Review & AI Coach:** Open any finished game in Game Review where an engine evaluates every position, classifies moves, computes accuracy, and an LLM coach explains key mistakes in plain language grounded in engine output.

### The Core Technical Challenge: Server Authority
> **The server is the referee.** The client only proposes moves — the server validates legality, owns the clock, detects checkmate/stalemate/draws/timeouts, and updates ratings. A client that edits its own clock or sends an illegal move over the socket **must not be able to cheat**. Evaluators will test this directly.

### What Is Being Tested

| Skill | How It Shows Up in This Problem |
| :--- | :--- |
| **Real-time systems** | Socket.io rooms per game, move broadcast, reconnection with full state restore, spectators. |
| **Server authority** | Move validation, clock ownership, game-end detection on the server. |
| **Algorithms** | Elo rating update, matchmaking with widening rating bands, move classification from engine evals. |
| **Compute offloading** | Stockfish in a Web Worker (client) or worker process (server) so nothing blocks. |
| **AI integration** | LLM coach that explains moves using structured engine data — not hallucinated chess. |
| **Data modelling** | Games, moves (PGN/FEN), ratings history, analysis cache. |

### Real-World References (For Inspiration)
- **Lichess** (open source — study its UX, not its code) and **Chess.com Game Review**
- **Stockfish** (engine), **chess.js** (rules), **chessground / react-chessboard** (board UI)
- **Elo** and **Glicko-2** rating systems

---

## 2. Exam Rules & Production-Grade Standards

### Allowed
- AI coding assistants (Cursor, Claude, ChatGPT, GitHub Copilot, Windsurf, v0, Bolt, Lovable, Gemini, etc.).
- Official documentation, npm packages, UI libraries (`shadcn/ui`, MUI, Chakra, Aceternity, Magic UI), icon packs, free stock media.
- Free-tier cloud services: MongoDB Atlas, Cloudinary, Vercel, Netlify, Render, Railway, Upstash Redis.
- Discussion within your own team.

### Not Allowed
- Cloning a complete existing project, GitHub repo, or paid template and submitting it as your own.
- Sharing code, prompts, or repositories with other teams.
- Committing secrets (API keys, DB passwords, JWT secrets) to the repository.
- Submitting a UI-only mock where the backend, database, or auth is faked.

### Team Working Rules
- Create **one GitHub repository** per team at the start and add every member as a collaborator.
- **Every member must commit from their own GitHub account** (commit history is verified).
- Commit early and often with meaningful messages (e.g. `feat(auth): add JWT refresh flow`), not `final`, `asdf`, or one giant commit.
- Use feature branches (`feature/auth`, `feature/dashboard`) and merge via PRs if time permits.
- Maintain a running `PROMPTS.md` file in the repo containing key prompts used by the team.

### Minimum "Production-Grade" Expectations

| Area | Minimum Expectation |
| :--- | :--- |
| **Authentication** | Signup, login, logout, protected routes, hashed passwords (`bcrypt`), JWT (access token; refresh token is a bonus), role-based access. |
| **Validation** | Client-side validation on every form and server-side validation on every API body (`Zod` / `Joi` / `express-validator`) with clear inline error messages. |
| **Error handling** | Central Express error middleware, consistent JSON error shape, no raw stack traces in responses, toast/inline errors on UI. |
| **UI states** | Loading (skeletons/spinners), empty states, error states, and success feedback on every data-driven screen. |
| **Responsiveness** | Works on mobile (`360px`), tablet, and desktop with zero horizontal scroll. |
| **Config** | All secrets in `.env`; complete `.env.example` committed; no hard-coded URLs. |
| **Code quality** | Sensible folder structure, reusable components, no dead code dumps, consistent naming, ESLint/Prettier. |
| **Security basics** | CORS configured, `helmet`, rate limiting on auth routes, input sanitisation, authorisation checks on every protected endpoint (not just hidden UI buttons). |
| **Data** | Seed script with realistic demo data (`6+` users across rating ranges, `20+` finished games with PGN) so evaluators can test immediately. |

---

## 3. Key Concepts & Glossary

| Term | Meaning in This Application |
| :--- | :--- |
| **FEN** | One-line text describing a full board position (e.g. after each move). Used to restore a game. |
| **PGN** | Standard text format of a whole game (moves + headers). Used for export/import and review. |
| **SAN / UCI** | Move notations: `Nf3` (SAN, human-readable) vs `g1f3` (UCI, engine-readable). |
| **Time control** | `base+increment`, e.g., `3+2` = 3 minutes each, +2 seconds added after every move. |
| **Elo rating** | Strength rating starting at `1200`; updates after each rated game by `K × (score − expected)`. |
| **Matchmaking queue** | Pool of players waiting for an opponent with the same time control and a similar rating. |
| **Centipawn (cp)** | Engine evaluation unit: `+100` ≈ one pawn advantage for White. Mate scores are separate. |
| **Move classification** | `Best` / `Excellent` / `Good` / `Inaccuracy` / `Mistake` / `Blunder`, based on eval loss. |
| **Accuracy %** | Single metric measuring how close a player's moves were to the engine's best moves. |
| **Abort / Resign / Draw offer** | **Abort:** no moves yet (or before move 2), unrated. **Resign:** immediate loss. **Draw offer:** opponent may accept. |

---

## 4. User Roles & Permission Matrix

### Roles
- **Player (registered user):** Plays rated/casual games vs humans, plays vs AI, views own history/stats, runs Game Review, chats in game, adds friends/sends challenges, reports players.
- **Spectator (anyone with a live game link):** Watches live games (read-only), sees clocks and moves, cannot chat with players.
- **Admin:** Views live games and platform KPIs/stats, bans/flags accounts, reviews cheat reports, voids games (reverting ratings).

### Permission Matrix

| Action | Admin | Player | Spectator |
| :--- | :---: | :---: | :---: |
| Join matchmaking / challenge a friend | — | ✓ | — |
| Play vs AI | — | ✓ | — |
| Make a move in a game | — | Own game, own turn | — |
| Resign / offer draw / abort | — | Own game | — |
| In-game chat | — | Own game | — |
| Watch live game | ✓ | ✓ | ✓ |
| Game Review + AI coach | ✓ | Any finished game | — |
| Report a player | — | ✓ | — |
| Ban user / void game | ✓ | — | — |

> **Rule — Server-side enforcement:** A move event from a socket that is not the player whose turn it is, or for a game that has ended, is rejected with an error event (`game:error`) — never applied. Ratings are only changed by the server.

---

## 5. End-to-End Walkthrough (Demo Scenario)

*(Follow this exact story when recording the 3–5 min demo video.)*

1. **Matchmaking:** Riya (`1200`) and Kabir (`1260`) both click **Play → Blitz 3+2**. They are matched within `3 s` (rating gap `60 ≤ 100`).
2. **Game Start:** Server creates the game, assigns colours randomly (Riya = White), and starts Riya's clock only after her first move (abort window `20 s`).
3. **Authoritative Moves:** Each move, client sends `{ gameId, uci, clientTs }` → server validates with `chess.js`, deducts elapsed time, adds increment, and broadcasts new FEN + clocks.
4. **Disconnect & Reconnect:** At move 18, Kabir's Wi-Fi drops. His clock keeps running on the server. He reconnects `8 s` later and the board, clocks, and move list are restored exactly.
5. **Game End & Elo:** Kabir blunders his queen and resigns at move 27. Result `1-0`. With Elo (`K = 32`): Riya `+19 → 1219`, Kabir `-19 → 1241`.
6. **Game Review:** Riya opens Game Review: sees eval graph, accuracy (`Riya 81.4%`, `Kabir 63.2%`), every move classified, and move 22 marked **Blunder (-5.8)**.
7. **AI Coach:** She clicks **"Explain"** on move 22 → AI coach explains why `Qd4??` loses the queen and what `Rd1` would have done, using the engine's best line (PV).
8. **Play vs AI:** Riya then plays the AI at **Level 4**, loses, and her **"vs AI"** record updates separately (AI games are unrated).

### Worked Elo Check (Evaluators Will Verify One Game by Hand)

| Item | Calculation / Value |
| :--- | :--- |
| **Expected score (Riya)** | `1 / (1 + 10^((1260 − 1200) / 400)) = 0.4145` |
| **Riya new rating** | `1200 + 32 × (1 − 0.4145) = 1218.7 → 1219` |
| **Kabir new rating** | `1260 + 32 × (0 − 0.5855) = 1241.3 → 1241` |
| **Check** | Rating changes are symmetric (`±18.7`, stored as `+19` / `-19`); store exact deltas on the game document and show them on the result screen. |

---

## 6. Functional Requirements (P0 / P1 / P2)

*`P0` = Must Have (mandatory for passing) · `P1` = Should Have (needed for high marks) · `P2` = Bonus*

| ID | Requirement | Priority |
| :--- | :--- | :---: |
| **AUTH-1** | Signup/login/logout, JWT, protected routes; socket connections authenticated with the same JWT. | **P0** |
| **PLAY-1** | Matchmaking for time controls (`1+0`, `3+2`, `5+0`, `10+0`); rating band `±100` widening by `50` every `10 s`. | **P0** |
| **PLAY-2** | Server-validated moves (`chess.js` on server), promotion, castling, en passant; illegal moves rejected. | **P0** |
| **PLAY-3** | Server-owned clocks with increment; timeout detection on the server even if the loser never sends anything. | **P0** |
| **PLAY-4** | Game end detection: checkmate, stalemate, threefold repetition, 50-move rule, insufficient material, resign, timeout, draw agreement, abort. | **P0** |
| **PLAY-5** | Reconnection: full state restore (FEN, move list, clocks, chat) after refresh or network drop. | **P0** |
| **PLAY-6** | Challenge a friend via link (casual or rated), with chosen time control and colour. | **P1** |
| **PLAY-7** | Draw offers, takeback requests (casual only), premoves. | **P2** |
| **AI-1** | Play vs AI: Stockfish (WASM in a Web Worker) with at least 6 levels (skill level + depth/movetime). | **P0** |
| **AI-2** | AI shows "thinking" state and never blocks the UI thread. | **P0** |
| **RATE-1** | Elo update per time category (`bullet` / `blitz` / `rapid`) after rated games; rating history stored. | **P0** |
| **REV-1** | Game Review: engine eval for every position, eval graph, move classification, accuracy % per side. | **P0** |
| **REV-2** | Analysis cached per game (computed once, reused). | **P1** |
| **COACH-1** | AI coach: explain a selected move in plain language using engine data (best move, eval before/after, PV). | **P1** |
| **COACH-2** | Post-game summary: 3 key moments + 1 thing to practise. | **P2** |
| **SPEC-1** | Spectate live games; live games list on home page. | **P1** |
| **PROF-1** | Profile: ratings per category, rating graph, W/L/D, recent games, PGN export. | **P0** |
| **CHAT-1** | In-game chat with basic profanity filter; can be disabled. | **P1** |
| **ADM-1** | Admin: live games count, users, reports queue, ban, void game (revert ratings). | **P1** |
| **CHEAT-1** | Basic cheat signal: flag accounts whose accuracy is `> 95%` over `5+` rated games for admin review. | **P2** |
| **PUZ-1** | Puzzles generated from your own blunders ("find the move you missed"). | **P2** |

---

## 7. User Flows & Game State Transitions

### Rated Game Flow
1. Choose time control → Join queue
2. Server finds opponent in rating band
3. Game room created, colours assigned
4. Moves: validate → update clock → broadcast
5. Game end detected on server
6. Ratings updated (inside a MongoDB transaction)
7. Result screen + rematch
8. Open Game Review

### Play vs AI Flow
1. Select AI level & colour
2. Engine runs in Web Worker
3. Moves validated & saved as unrated game
4. Game Review available after game

### Game Status State Machine

| From | To | Who | Condition |
| :--- | :--- | :--- | :--- |
| `WAITING` | `ACTIVE` | System | Both players joined; White's clock starts after White's first move. |
| `WAITING` | `ABORTED` | Player / System | No first move within `20 s`, or abort before move 2 — unrated. |
| `ACTIVE` | `FINISHED` | System | Checkmate / stalemate / draw rule / timeout / resign / draw agreed. |
| `FINISHED` | `VOIDED` | Admin | Cheating confirmed — rating deltas reverted. |

---

## 8. Pages & Screens

*(Route names are suggestions, but every screen and its contents must exist.)*

| Route | Page | Required Contents |
| :--- | :--- | :--- |
| `/` | **Home / Lobby** | Quick-pair buttons per time control, Play AI, Challenge friend, live games list, online players count, user's ratings. |
| `/login`, `/signup` | **Auth** | Form validation, show/hide password toggle. |
| `/game/:id` | **Game Room** | Board (drag + click moves, legal move dots, last-move highlight, check highlight), both clocks (low-time red), move list (SAN), resign/draw/abort, chat, connection indicator, result modal with rating change + rematch. |
| `/ai` | **Play vs AI** | Level slider (`1–8` or at least 6 levels), colour selector, time control; same board; engine "thinking…" indicator; hint button (P2). |
| `/review/:gameId` | **Game Review** | Board with navigation (`←`/`→` keys), eval bar, eval graph (click to jump), move list with classification icons, accuracy cards, "Explain this move" coach panel. |
| `/watch/:id` | **Spectate** | Read-only board and clocks, viewers count. |
| `/u/:username` | **Profile** | Rating cards per category, rating history chart, results donut, recent games table, PGN download. |
| `/leaderboard` | **Leaderboard** | Top players per category, paginated. |
| `/admin` | **Admin** | KPIs (online users, live games, games today), reports queue, users table with ban, void game. |

---

## 9. API Specification (REST & Socket.io)

### API Conventions (Apply to Every Endpoint)
- **Base URL:** `/api/v1` (JSON bodies unless uploading files via `multipart/form-data`).
- **Auth header:** `Authorization: Bearer <accessToken>` (or `httpOnly` cookie — pick one and stay consistent).
- **Success shape:** `{ success: true, data: ..., message?: string }`
- **Error shape:** `{ success: false, error: { code: 'VALIDATION_ERROR', message: '...', details?: [...] } }`
- **Status codes:** `200 OK`, `201 Created`, `400 Validation`, `401 Unauthenticated`, `403 Forbidden (wrong role)`, `404 Not found`, `409 Conflict`, `429 Too many requests`, `500 Server error`.
- **Pagination:** List endpoints support `?page=1&limit=20&sort=-createdAt&search=...` and return `{ items, page, limit, total, totalPages }`.

### REST Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` \| `/auth/login` | Public | Register / Login |
| `GET` | `/auth/me` | Auth | Current user + ratings |
| `GET` | `/games/:id` | Public | Game state (FEN, moves, clocks, players, result) |
| `GET` | `/games/:id/pgn` | Public | PGN download |
| `GET` | `/games/live` | Public | Live games list |
| `POST` | `/games/ai` | Player | Create AI game `{ level, colour, timeControl }` |
| `POST` | `/games/ai/:id/moves` | Player | Save AI-game moves (validated server-side) |
| `POST` | `/challenges` | Player | Create friend challenge link |
| `GET` | `/games/:id/analysis` | Player | Cached analysis or `404` |
| `POST` | `/games/:id/analysis` | Player | Store analysis computed by worker (validated) / or enqueue server analysis |
| `POST` | `/coach/explain` | Player | `{ gameId, ply }` → explanation text |
| `GET` | `/users/:username` \| `/users/:username/games` | Public | Profile + match history |
| `GET` | `/leaderboard?category=blitz` | Public | Top players |
| `POST` | `/reports` | Player | Report a player for a game |
| `GET` / `PATCH` | `/admin/reports` \| `/admin/users/:id` \| `/admin/games/:id/void` | Admin | Moderation (reports, ban/flag, void game & revert ratings) |

### Socket.io Events

| Direction | Event | Payload / Meaning |
| :--- | :--- | :--- |
| `C → S` | `queue:join` / `queue:leave` | `{ timeControl: "3+2", rated: true }` |
| `S → C` | `match:found` | `{ gameId, colour, opponent: { username, rating } }` |
| `C → S` | `game:join` | `{ gameId }` → server replies `game:state` (full snapshot) |
| `C → S` | `game:move` | `{ gameId, uci: "e2e4", promotion?: "q", moveNo }` |
| `S → C` | `game:moved` | `{ san, fen, clocks: { w, b }, turn, moveNo, serverTs }` |
| `S → C` | `game:error` | `{ code: "ILLEGAL_MOVE" \| "NOT_YOUR_TURN" \| "GAME_OVER" }` |
| `C → S` | `game:resign` \| `game:draw-offer` \| `game:draw-accept` \| `game:abort` | — |
| `S → C` | `game:over` | `{ result: "1-0", reason: "TIMEOUT", ratingDelta: { w: 19, b: -19 } }` |
| `S → C` | `opponent:status` | `{ connected: false, since }` (shows "opponent disconnected") |
| `both` | `chat:message` | `{ gameId, text }` |

---

## 10. Database Design (MongoDB)

### `users`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `username`, `email` | `String` | unique, indexed |
| `passwordHash` | `String` | `bcrypt`, `select: false` |
| `role` | `enum` | `PLAYER` \| `ADMIN` |
| `ratings` | `Object` | `{ bullet: 1200, blitz: 1200, rapid: 1200 }` |
| `stats` | `Object` | `{ wins, losses, draws }` per category + `vsAI` |
| `isBanned`, `flagged` | `Boolean` | Moderation & cheat flags |

### `games`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `white`, `black` | `ObjectId → users` \| `"AI"` | AI games store `aiLevel` |
| `timeControl` | `Object` | `{ baseMs: 180000, incMs: 2000, category: "blitz" }` |
| `rated`, `mode` | `Boolean`, `enum` | `mode`: `MATCHMAKING` \| `CHALLENGE` \| `AI` |
| `status` | `enum` | `WAITING` \| `ACTIVE` \| `FINISHED` \| `ABORTED` \| `VOIDED` |
| `moves` | `[Object]` | `{ san, uci, fen, by, timeLeftMs, at }` — append only |
| `fen`, `turn` | `String` | Current position (denormalised for fast restore) |
| `clocks` | `Object` | `{ wMs, bMs, lastMoveAt }` — source of truth on the server |
| `result`, `endReason` | `String`, `enum` | `1-0` \| `0-1` \| `½-½`; `CHECKMATE` \| `TIMEOUT` \| `RESIGN` \| `STALEMATE` \| `REPETITION` \| `FIFTY_MOVE` \| `INSUFFICIENT` \| `AGREEMENT` |
| `ratingBefore`, `ratingDelta` | `Object` | `{ w, b }` — needed to revert ratings when voiding games |

### Other Collections
| Collection | Key Fields |
| :--- | :--- |
| `analyses` | `gameId` (unique), `depth`, `evals[{ ply, cp \| mate, bestUci, pv[] }]`, `classifications[]`, `accuracy { w, b }`, `createdAt` |
| `ratinghistory` | `userId`, `category`, `rating`, `gameId`, `at` — for the profile rating chart |
| `challenges` | `from`, `to?`, `token`, `timeControl`, `rated`, `colour`, `expiresAt` (TTL) |
| `reports` | `reporterId`, `reportedId`, `gameId`, `reason`, `status`, `reviewedBy` |
| `chats` | `gameId`, `messages[{ userId, text, at }]` |

---

## 11. Business Rules, Formulas & Edge Cases

### Mathematical Formulas

```text
// Elo Rating
expected(A) = 1 / (1 + 10 ^ ((Rb - Ra) / 400))
newRating(A) = round(Ra + K * (score - expected(A)))   // score: 1 (win) / 0.5 (draw) / 0 (loss)
K = 40 if gamesPlayed < 30, else 20                    // (or 32 flat — document your choice)

// Clock (Server-Side)
elapsed = now - clocks.lastMoveAt
mover.timeLeft = mover.timeLeft - elapsed + incMs      // if (timeLeft - elapsed) <= 0 -> TIMEOUT
clocks.lastMoveAt = now

// Move Classification (eval loss from mover's point of view, in pawns)
loss = evalBefore(best) - evalAfter(played)
Best <= 0.05 | Excellent <= 0.2 | Good <= 0.5 | Inaccuracy <= 1.0 | Mistake <= 2.0 | Blunder > 2.0

// Accuracy per Move (Lichess-style, winning-chances based)
winPct(cp) = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)
moveAcc = 103.1668 * exp(-0.04354 * (winBefore - winAfter)) - 3.1669   // clamp 0..100
```

### Mandatory Business Rules
- **Server timestamps only:** The server never trusts client time (`clientTs` is ignored for deduction).
- **Background timeout ticker:** Run a server timer per active game (or a single ticker scanning `ACTIVE` games every `250 ms`) so a player who closes the tab still loses on time.
- **Per-game sequential processing:** Each move is processed sequentially per game (in-memory lock / async queue keyed by `gameId`) so two quick events cannot corrupt state.
- **Stale move guard:** A move includes `moveNo`; if it doesn't match the server's expected ply, reject as stale (protects against double-sends).
- **Atomic rating transactions:** Rating updates for both players happen in **one MongoDB transaction** together with setting the game status to `FINISHED`.
- **Insufficient material vs timeout:** If the player with time left cannot mate (e.g., lone king), a timeout results in a **draw**, not a win.
- **AI & Analysis rules:** AI games are always unrated. Analysis is computed once per game and cached.
- **Grounded AI coach:** The AI coach receives only structured facts (`FEN`, played move, best move, `PV`, eval before/after). Prompt it to **never invent moves not in the PV**.

### Edge Cases You Must Handle

| Scenario | Expected Behaviour |
| :--- | :--- |
| **Both players send a move at the same time** | Only the side to move is accepted; the other gets `NOT_YOUR_TURN`. |
| **Player refreshes mid-game** | `game:state` restores everything (board, moves, clocks, chat); clock kept running during the refresh. |
| **Opponent disconnected > 60 s** | Show countdown; on expiry the connected player can claim the win (`P1`) or the clock simply runs out. |
| **Same user opens the game in two tabs** | Both tabs stay in sync; moves from either tab are valid; no double-processing. |
| **Pawn reaches last rank without promotion piece** | Reject until promotion piece provided; UI shows promotion picker. |
| **Queue: one player waiting alone for 60 s** | Band widens to `±400`; offer "Play AI instead". |
| **Engine analysis of a 120-move game** | Runs in a worker with progress `%`, UI stays usable during analysis, result cached. |
| **Banned user tries to join queue** | `403` with message; socket disconnected. |

---

## 12. UI / UX & Design System

**Theme:** *Focused, wooden-modern.* Dark UI so the board pops; nothing animated near the board except the moved piece.

### Colour Palette

| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Background** | `#161512` | App shell |
| **Surface** | `#262421` | Panels, move list |
| **Light square** | `#EEEED2` | Board |
| **Dark square** | `#769656` | Board |
| **Accent** | `#F5A524` | Buttons, highlights |
| **Danger / low time** | `#E5484D` | Clock `< 10 s`, blunders |

### Component & Interaction Guidelines

| Element | Guideline |
| :--- | :--- |
| **Board** | Responsive square (min `320px`), drag & click-to-move, legal move dots, last move + check highlight, flip board, piece animation `150 ms`. |
| **Clocks** | Large tabular digits; tenths shown under `10 s`; active clock highlighted; low-time sound (toggle). |
| **Review** | Eval bar beside board, eval graph below, classification icons (`!!`, `!`, `?!`, `?`, `??`) with colours, keyboard navigation (`←`/`→`). |
| **Feedback** | Sounds for move, capture, check, game end (toggle). Toasts for draw offers. Connection badge (`green` / `amber` / `red`). |
| **Mobile** | Board full width, clocks above and below the board, move list collapsible. |

### Design Principles
- **Zero lag feeling:** Show the moved piece immediately (optimistic UI), roll back if the server rejects.
- **Time is sacred:** Clocks must never jump unexpectedly; sync from server timestamps.
- **Explain, don't just score:** The review must tell the player *why*, not only show numbers.
- **Accessibility:** Move list readable by screen readers; colour is never the only signal for move classifications.

---

## 13. Authentication & Security

- `bcrypt` password hashing + JWT; Socket.io handshake verifies the JWT (`io.use` middleware) and attaches `userId` to the socket.
- Every socket handler verifies: user is a player of this game, it is their turn, and game status is `ACTIVE`.
- Rate-limit socket events per connection (e.g., max `10` moves/s, `2` chat messages/s).
- Never leak hidden information (e.g., internal flags) in `game:state`.
- Chat text is escaped; profanity filter applied; mute option available.
- `helmet`, CORS locked to frontend origin, `express-rate-limit` on `/auth/*`.

---

## 14. Tech Stack, Suggested Folder Structure & Env Config

### Tech Stack & Libraries

| Layer | Required | Recommended Libraries |
| :--- | :--- | :--- |
| **Frontend** | React (Vite) or Next.js | `react-chessboard` or `chessground`, `chess.js`, Zustand/Redux, Tailwind, Recharts (eval graph), `howler` (sounds) |
| **Engine** | Stockfish | `stockfish` npm (WASM) in a Web Worker; optionally a server worker pool for analysis |
| **Backend** | Node.js + Express + Socket.io | `chess.js` (server validation), Mongoose, `zod`, socket.io rate limiter |
| **Realtime scale** | — | Redis adapter for Socket.io (`P2`, multiple instances) |
| **AI coach** | Any LLM API | Gemini / OpenAI / Groq / Claude |
| **Deploy** | — | Render/Railway (sockets need a long-running server — not serverless), Vercel/Netlify frontend, MongoDB Atlas |

### Suggested Repository Layout

```text
chess-arena/
├─ client/src/
│  ├─ components/    board/, clock/, movelist/, review/ (EvalBar, EvalGraph)
│  ├─ workers/       stockfish.worker.js
│  ├─ pages/         Lobby, Game, PlayAI, Review, Profile, Admin
│  └─ socket.js
└─ server/src/
   ├─ models/        User, Game, Analysis, RatingHistory, Report
   ├─ realtime/      index.js (io + auth), game.handlers.js, queue.handlers.js
   ├─ services/      game.service.js (applyMove, end detection), clock.service.js,
   │                 matchmaking.service.js, rating.service.js, coach.service.js
   ├─ routes/ controllers/ middlewares/ validators/
   └─ scripts/seed.js
```

### `server/.env.example`

```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/chess
JWT_SECRET=change_me
CLIENT_URL=http://localhost:5173
AI_API_KEY=
ELO_K=32
ABORT_WINDOW_MS=20000
```

---

## 15. Team Division, Milestones & Vibe Coding Playbook

### Suggested Role Ownership

| Role in Team | Owns |
| :--- | :--- |
| **Realtime lead** | Socket auth, game handlers, per-game lock, clocks, reconnection, spectating |
| **Game logic** | Matchmaking, end-condition detection, Elo + transactions, AI game saving |
| **Frontend lead** | Board UX, clocks, game room, lobby, sounds, mobile layout |
| **Analysis / AI** | Stockfish worker, review page, classification + accuracy, AI coach |
| **Everyone** | Edge cases, seed games, `README.md`, demo video |

### Milestones

| Phase | Time Share | Done When… |
| :--- | :---: | :--- |
| **0. Plan** | ~5% | `SPEC.md`, event list agreed |
| **1. Foundation** | ~15% | Auth, socket auth, board renders, `chess.js` on both sides |
| **2. Core game** | ~35% | Matchmaking → validated moves → server clocks → game end → ratings |
| **3. AI & review** | ~20% | Play vs AI, analysis worker, review page |
| **4. Polish** | ~15% | Reconnect, spectate, coach, profile charts |
| **5. Ship** | ~10% | Deploy, `README.md`, video |

### Vibe Coding Playbook
1. **Plan before you prompt:** Put schemas, APIs, and pages into `SPEC.md` so every AI session shares the same context.
2. **Scaffold first, features second:** Empty frontend + empty backend + MongoDB connected and deployed before adding features.
3. **One feature per prompt:** Schema → route → UI. Avoid giant "build the whole app" prompts.
4. **Give context:** Attach relevant files and `SPEC.md`, specifying stack, conventions, and folder layout.
5. **Review every diff:** Read, run, and test unhappy paths (wrong password, empty form, wrong role, network drop).
6. **Commit after every working step.**

---

## 16. Submission Format & Deliverables

| # | Deliverable | Details |
| :-: | :--- | :--- |
| 1 | **GitHub repository** | Public (or shared with evaluator). Default branch has final code; all team members in commit history. |
| 2 | **README.md** | Follows required template (Team, Live Links, Tech Stack, Features checklist, Architecture, Local Setup on a fresh machine, Test Credentials, API Documentation, Known Limitations). |
| 3 | **.env.example** | Every env var read by the app with a one-line comment; no real secrets. |
| 4 | **Live deployment** | Frontend + backend URLs (Vercel/Netlify + Render/Railway). If impossible, flawless local setup is mandatory. |
| 5 | **Demo video (3–5 min)** | Screen recording with voice-over covering every P0 feature end-to-end (YouTube unlisted / Google Drive). |
| 6 | **Test credentials** | One account per role listed in `README.md` (e.g., `admin@demo.com` / `Admin@123`). |
| 7 | **PROMPTS.md** | 10–20 most important prompts used, in order, with a one-line note on what each produced. |
| 8 | **Two-browser demo** | In the video, play a full blitz game between two browsers including mid-game disconnect + reconnect and a timeout loss. |
| 9 | **Anti-cheat proof** | Show an illegal move sent directly over the socket (dev tools) being rejected by the server. |
| 10 | **Postman / socket docs** | REST collection + table of every socket event with payloads. |

---

## 17. Evaluation Rubric (100 Marks + Bonus)

| Criterion | What Evaluators Check | Marks |
| :--- | :--- | :---: |
| **Real-time game engine** | Validated moves, sync between clients, all end conditions | **18** |
| **Clocks & server authority** | Server-owned clocks, increment, timeout without client, illegal/out-of-turn rejected | **15** |
| **Matchmaking & ratings** | Queue with widening band, Elo correct, transaction, history chart | **12** |
| **Play vs AI** | Levels feel different, worker (no UI freeze), saved games | **10** |
| **Game Review & coach** | Eval graph, classifications, accuracy, grounded explanations | **13** |
| **Reconnection & spectate** | Exact restore after refresh/drop, spectators read-only | **8** |
| **UI / UX quality** | Board feel, clocks, mobile, sounds, states | **8** |
| **Code, deploy & docs** | Structure, socket event docs, README, live links | **8** |
| **Viva & PROMPTS.md** | Every member can explain their part | **8** |
| **Bonus (max +10)** | Puzzles from blunders, premoves, Redis adapter, cheat flagging, post-game summary | **+10** |

---

## 18. Implementation Hints, Common Mistakes & FAQ

### Three Key Hints
1. **One function owns the truth:** Write `applyMove()` as the single way a game changes. Socket handlers, AI games, and unit tests should all call it so clocks and rules never disagree.
2. **Store timestamps, not ticking numbers:** Don't decrement clocks every second in MongoDB. Store `timeLeft` and `lastMoveAt`; remaining time is always `timeLeft − (now − lastMoveAt)` for the side to move. Clients render ticks locally from the last server snapshot.
3. **Engine at depth 12–14 is enough:** For Game Review, depth `12–14` per position runs in a few seconds per game in WASM. Analyse in a worker, post progress `%`, and cache the saved result.

### Common Mistakes to Avoid
- Validating moves only in the browser (anyone can emit arbitrary moves over the socket).
- Running clocks with client `setInterval` and trusting client-reported time.
- Running Stockfish on the main UI thread (freezes the board).
- Updating one player's rating and crashing before the other's (missing MongoDB transaction).
- Keeping game state only in React state (breaks on page refresh).
- Letting the LLM "analyse" a chess position by itself without Stockfish output (causes hallucinated moves).

### FAQ

| Question | Answer |
| :--- | :--- |
| **Can we use `chess.js` and a board library?** | Yes. Rules libraries and board UI libraries are allowed; server authority, clocks, and surrounding systems are what are evaluated. |
| **Server-side or client-side Stockfish?** | Client WASM Web Worker is fine for P0. A server worker pool is a strong P2 enhancement. |
| **Elo or Glicko-2?** | Elo is enough. Glicko-2 is a bonus if you can explain it in the viva. |
| **Can we deploy sockets on Vercel?** | **No** — Socket.io requires a long-running server (use Render, Railway, or Fly.io for backend; Vercel/Netlify for frontend). |
| **How much seed data is needed?** | `6+` users across rating ranges and `20+` finished games (with PGN) so profiles and reviews have rich content immediately. |
