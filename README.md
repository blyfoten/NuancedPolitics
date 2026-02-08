# NuancedPolitics

## Project Overview

NuancedPolitics is a web platform designed for structured political debate. Users can browse, create, and discuss topics at **global**, **national**, and **local** levels. Each topic features a split-view debate feed (arguments **in favor** vs **against**), real-time AI-generated summaries with a verdict bar, and a voting system with thumbs-up / thumbs-down on individual arguments.

### Key Features

- **Scope-based topics** — browse and create debate topics across global, national, and local scopes
- **Split debate feeds** — two-column Twitter-like layout separating "In Favor" and "Against" arguments
- **AI debate analysis** — OpenAI-powered summaries with bullet points for each side and a 0–100% verdict bar, auto-refreshed on new posts
- **Authentication** — local email/password registration and **Google Sign-In** (OAuth 2.0) with unique username selection for Google users
- **Voting** — logged-in users can thumbs-up or thumbs-down any argument; vote counts displayed on each card
- **Admin console** — AI-powered topic and argument generation, model/prompt configuration per task, moderation tools (delete topics/arguments, force re-summarize)
- **Professional UI** — custom design system built on Bootstrap 5 with React Bootstrap

## Technologies

- **Backend:** Node.js, Express.js
- **Frontend:** React.js, React Router v6, React Bootstrap
- **Database:** MongoDB with Mongoose ODM (via Docker Compose)
- **Auth:** JSON Web Tokens (JWT), bcrypt, Google Auth Library (`google-auth-library`)
- **AI:** OpenAI API (`openai` SDK v4, `gpt-4o-mini`)
- **Real-time:** Socket.io
- **Dev tools:** nodemon, concurrently, Docker Compose

## Installation & Setup

### Prerequisites

- Node.js (v16+)
- Docker & Docker Compose (for MongoDB)

### 1. Clone & install

```sh
git clone <repo-url>
cd NuancedPolitics
npm install
cd client && npm install && cd ..
```

### 2. Start MongoDB

```sh
docker compose up -d
```

This starts a `mongo:7` container on port 27017 with the credentials configured in `docker-compose.yml`.

### 3. Configure environment variables

Create a **root** `.env`:

```
MONGO_URI=mongodb://blyfoten:blafiten@localhost:27017/NuancedPolitics?authSource=admin&retryWrites=true&w=majority
JWT_SECRET=<your-jwt-secret>
OPENAI_API_KEY=<your-openai-api-key>
PORT=5000
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
```

Create a **client** `.env` at `client/.env`:

```
REACT_APP_SOCKET_ENDPOINT=http://localhost:5000
REACT_APP_GOOGLE_CLIENT_ID=<your-google-client-id>
```

### 4. Run in development mode

```sh
npm run dev
```

This starts both the backend (port 5000) and the React dev server (port 3000) concurrently.

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Project Structure

```
NuancedPolitics/
├── index.js                  # Express server entry point
├── package.json              # Backend deps & scripts
├── docker-compose.yml        # MongoDB container
├── config/
│   └── db.js                 # Mongoose connection
├── middleware/
│   └── auth.js               # JWT auth middleware
├── models/
│   ├── User.js               # User schema (local + Google auth)
│   └── Topic.js              # Topic schema
├── routes/
│   ├── authRoutes.js         # Register, login, Google auth, set-username
│   ├── topicRoutes.js        # Topics CRUD, arguments, voting, AI summary
│   ├── adminRoutes.js        # Admin: AI generation, config, moderation
│   └── protectedRoutes.js    # Protected route examples
├── utils/
│   ├── summarizer.js         # OpenAI debate summarization
│   ├── aiGenerator.js        # AI topic & argument generation
│   └── aiConfig.js           # Persisted AI model/prompt config
├── data/
│   └── topicsStore.js        # In-memory topic data store
├── client/
│   ├── public/index.html     # HTML shell (includes Google GIS script)
│   ├── src/
│   │   ├── App.js            # Routes & AuthProvider
│   │   ├── index.css         # Full design system
│   │   ├── context/
│   │   │   └── AuthContext.js # Global auth state
│   │   └── components/
│   │       ├── HomePage.js
│   │       ├── TopicPage.js          # Debate view with voting
│   │       ├── TopicList.js
│   │       ├── AdminPage.js          # Admin console
│   │       ├── NavigationBar.js      # Auth-aware navbar
│   │       ├── LoginPage.js          # Local + Google sign-in
│   │       ├── RegistrationPage.js   # Local + Google sign-up
│   │       ├── ChooseUsernamePage.js  # Username prompt for Google users
│   │       ├── ProfilePage.js
│   │       ├── ScopeSelector.js
│   │       ├── AddTopicForm.js
│   │       └── ArgumentList.js
│   └── package.json
└── .gitignore
```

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
| GET | `/:scope/:id/summary` | AI debate summary |

### Admin (`/api/admin`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/stats` | Dashboard stats |
| POST | `/generate-topics` | AI topic generation |
| POST | `/generate-arguments` | AI argument generation |
| GET/PUT | `/ai-config/:task` | AI config management |
| DELETE | `/topics/:scope/:id` | Delete topic |
| DELETE | `/topics/:scope/:id/arguments/:argId` | Delete argument |
| POST | `/topics/:scope/:id/re-summarize` | Force AI re-summary |

## Usage

1. Start MongoDB and the dev server as described above
2. Visit http://localhost:3000
3. Register a local account or sign in with Google
4. Browse topics by scope, click into a topic to view the debate
5. Post arguments (in favor / against) and vote on others' arguments
6. Visit `/admin` for AI generation and moderation tools

## Contributions

To contribute, please fork the repo, make your changes, and submit a pull request with a clear description.

## License

This project is released under the MIT License.
