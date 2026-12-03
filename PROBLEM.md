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
