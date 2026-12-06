# NuancedPolitics

## Project Overview

NuancedPolitics is a structured political debate platform. Users can browse, filter, create, and discuss topics across **global**, **national**, and **local** scopes. Each debate provides a split-view feed (**In Favor** vs **Against**), voting on arguments, and real-time AI synthesis powered by **headless `agy` (Antigravity CLI) or `claude` (Claude Code CLI)** on the backend.

### Key Features

- **Modern HTML5 Interface**
  - Semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<search>`, `<footer>`, `<time>`, `<figure>`)
  - Interactive **HTML5 `<canvas>`** semicircular debate balance gauge + semantic `<meter>` & `<progress>`
  - Native **HTML5 `<details>`/`<summary>`** accordions, **`<datalist>`** search/model autocomplete, **`<output>`** live counters, and **`<dialog>`** confirmation modals
  - **Light & Dark theme** with `prefers-color-scheme` auto-detection and `localStorage` persistence
  - **Auto-saved drafts** & persisted vote history via `localStorage`
  - **HTML5 Web Speech API** (voice dictation in the argument composer & read-aloud for AI summaries) and **Web Share / Clipboard API**
- **Headless CLI AI Backend (`agy` / `claude`)**
  - Spawns `agy --output-format json --json-schema ... --print=...` or `claude -p --output-format json --no-session-persistence --tools "" --json-schema ...` directly from Node.js without needing an OpenAI API key
  - Supports **`auto`** mode (automatically detects installed CLIs and falls back between `agy` and `claude`), per-task CLI provider selection, reasoning effort (`low`/`medium`/`high`), optional model override, and live CLI health/connection testing from the Admin Console
- **Authentication & Voting** — local email/password + Google OAuth 2.0, JWT sessions, thumbs-up/thumbs-down argument voting
- **Admin Console** — live CLI status & test panel, AI topic & argument generation, prompt/provider settings, and moderation tools

## Technologies

- **Backend:** Node.js, Express.js, `child_process` headless CLI runner (`agy` / `claude`)
- **Frontend:** React 18, React Router v6, React Bootstrap, custom HTML5 & CSS custom property design system
- **Database:** MongoDB with Mongoose ODM (via Docker Compose)
- **Auth:** JWT, bcrypt, Google Auth Library

## Installation & Setup

### Prerequisites

- Node.js (v18+)
- At least one authenticated headless AI CLI installed on the server host:
  - **Antigravity CLI (`agy`)**, and/or
  - **Claude Code CLI (`claude`)**
- Docker & Docker Compose (optional, for MongoDB user auth persistence)

### 1. Install dependencies

```sh
npm install
cd client && npm install && cd ..
```

### 2. Start MongoDB (optional for browsing/debates, required for user accounts)

```sh
docker compose up -d
```

### 3. Configure environment variables

Create a **root** `.env`:

```env
MONGO_URI=mongodb://blyfoten:blafiten@localhost:27017/NuancedPolitics?authSource=admin&retryWrites=true&w=majority
JWT_SECRET=<your-jwt-secret>
PORT=5000

# Optional headless CLI overrides (auto-detected by default)
AI_PROVIDER=auto            # auto | agy | claude
AI_CLI_TIMEOUT_MS=90000
# AGY_CLI_PATH=/home/user/.local/bin/agy
# CLAUDE_CLI_PATH=/home/user/.local/bin/claude

# Optional Google OAuth
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
```

Create a **client** `.env` at `client/.env`:

```env
REACT_APP_SOCKET_ENDPOINT=http://localhost:5000
REACT_APP_GOOGLE_CLIENT_ID=<your-google-client-id>
```

### 4. Run in development mode

```sh
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Endpoints

### Auth (`/api/auth`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/register` | Register with email/password |
| POST | `/login` | Login (returns JWT + user) |
| POST | `/google` | Google ID token auth |
| POST | `/set-username` | Set username (requires JWT) |

### Topics (`/api/topics`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/:scope` | List topics by scope |
| GET | `/:scope/:id` | Get single topic |
| POST | `/` | Create topic |
| POST | `/:scope/:id/arguments` | Post argument |
| POST | `/:scope/:id/arguments/:argId/vote` | Vote on argument |
| GET | `/:scope/:id/summary` | AI debate summary (via headless CLI) |

### Admin (`/api/admin`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/stats` | Dashboard stats |
| GET | `/ai-providers` | Detect installed `agy` / `claude` CLIs |
| POST | `/ai-providers/test` | Run a live headless CLI connectivity test |
| POST | `/generate-topics` | AI topic generation |
| POST | `/generate-arguments` | AI argument generation |
| GET/PUT | `/ai-config/:task` | Per-task CLI provider, effort, model & prompt config |
| POST | `/ai-config/:task/reset` | Reset task config to defaults |
| DELETE | `/topics/:scope/:id` | Delete topic |
| DELETE | `/topics/:scope/:id/arguments/:argId` | Delete argument |
| POST | `/topics/:scope/:id/re-summarize` | Force AI re-summary |

## License

MIT License.
