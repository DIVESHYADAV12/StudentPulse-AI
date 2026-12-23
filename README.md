# StudentPulse AI — Your AI-Powered Career Readiness Companion

> A unified, intelligent career readiness ecosystem helping college students benchmark skills, bridge career gaps, simulate mock interviews, and build personalized learning roadmaps.

---

## 🏗️ Architecture & Tech Stack

* **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Recharts.
  * *Theme:* Luxury EdTech / Emerald Green (`#064E3B`, `#059669`) & Warm Cream (`#FAF8F5`).
* **Backend:** Python FastAPI, Psycopg (Async PostgreSQL), Pydantic v2, Uvicorn.
* **Database:** PostgreSQL (JSONB domain tables).
* **AI Engine:** Google Gemini Flash (`gemini-2.5-flash`) via Google AI Studio (Free Tier).

---

## 📁 Repository Structure

```
StudentPulseAi/
├── client/                 # React + Vite Frontend Application
│   ├── src/
│   │   ├── App.jsx         # Main App & Diagnostics View
│   │   ├── main.jsx        # Entry point
│   │   └── index.css       # Tailwind CSS & custom design tokens
│   ├── index.html
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
│
├── server/                 # FastAPI Backend Application
│   ├── app/
│   │   ├── config.py       # Pydantic Settings & environment variables
│   │   ├── database.py     # Async PostgreSQL connection & record helpers
│   │   └── main.py         # FastAPI application, CORS, health checks
│   ├── run.py              # Python runner script
│   ├── requirements.txt    # Python dependencies
│   ├── .env.example        # Environment variable template
│   └── .env                # Local environment configuration
│
└── README.md
```

---

## 🚀 Getting Started

### 1. Backend Setup
1. Open a terminal in the root folder:
   ```bash
   cd server
   ```
2. Activate the virtual environment:
   ```bash
   source .venv/bin/activate
   ```
3. (Optional) Add your credentials to `server/.env`:
   * **PostgreSQL:** Set `DATABASE_URL=postgresql://user:password@host:5432/studentpulse` in `server/.env`. Hosted PostgreSQL providers may require `?sslmode=require`.
   * **Gemini API Key:** Obtain free from [aistudio.google.com](https://aistudio.google.com/).
4. Start the backend:
   ```bash
   PYTHONPATH=. python run.py
   ```
   * Interactive Swagger API documentation will be available at: [http://localhost:8005/docs](http://localhost:8005/docs)

### 2. Frontend Setup
1. Open a second terminal in the root folder:
   ```bash
   cd client
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   * Open your browser at: [http://localhost:5173](http://localhost:5173)

---

## 🗺️ Roadmap & Current Status

- [x] **Phase 1: Project Foundation & Architecture Setup** *(Completed)*
- [x] **Phase 2: Authentication, Student Profile & GitHub Sync** *(Completed)*
- [x] **Phase 3: AI Skill Gap Analyzer & Student Dashboard** *(Completed)*
- [x] **Phase 4: AI Mock Interview Preparation & Action Plan Engine** *(Completed)*
- [x] **Phase 5: 24/7 AI Career Mentor & UI/UX Polish** *(Completed)*
# StudentPulse-AI


## PostgreSQL storage

Install backend dependencies with `python -m pip install -r requirements.txt`.
Set `DATABASE_URL` in `server/.env` to a PostgreSQL connection URL, then run the backend.
A service HTTP API key is not a database connection URL; use the provider's PostgreSQL connection string.
The database user needs permission to create the `studentpulse` schema and its tables on first startup.
`server/migrations/001_postgresql.sql` creates separate JSONB tables for users, profiles, analyses,
plans, interviews, chats, and quizzes, with primary keys, user indexes, and unique email/profile/plan indexes.
Application IDs remain text strings; no MongoDB or BSON runtime is required.

With no `DATABASE_URL`, development uses temporary in-memory storage and health reports
`database_backend: memory`. With a URL configured, connection/schema errors stop startup
instead of discarding persistence. `/api/health` reports `database_backend: postgresql`
and `database_connected: true` after successful initialization.
Never commit `server/.env` or share database passwords in chat.
Existing in-memory demo data is temporary; this change does not import data from an old MongoDB server.


## AI availability and retry behavior

Mentor chat uses plain-text Groq replies so ordinary Markdown/SQL answers do not
depend on JSON generation. If Groq fails or exceeds its eight-second mentor budget,
the same conversation automatically tries Gemini with a separate eight-second
budget. Both budgets include provider queue/retry time; these are upper wait bounds,
not guaranteed response times. If both providers fail, the unsent draft is retained
and a real availability error is shown. Other structured AI workflows retain JSON
validation. Greeting-only mentor messages use a short local welcome response.

AI requests use async HTTP with a 25-second total budget (including queue wait/backoff),
one short retry at most, and provider Retry-After cooldowns. Only the configured model is used.
`AI_REQUEST_TIMEOUT_SECONDS` and `AI_ANALYSIS_CACHE_SECONDS` can be set in server/.env.
Successful Gemini advice is schema-validated and cached for five minutes per owner/role/evidence;
changed skills or portfolio projects invalidate that cache.

When mentor or interview AI is unavailable the API returns HTTP 503 with a readable detail,
code, and retry_after; rate limits also include a Retry-After header. The mentor UI keeps your
message and shows a retry countdown. Interview provider errors do not count as zero grades;
if the final summary fails, accepted question grades are saved for a later retry.
Curated quizzes remain explicitly labelled by ai_generated=false. Deterministic skill analysis
is labelled ai_generated=false with an ai_notice. Provider quotas still apply.


## Deploy on Render with Neon PostgreSQL (native runtime)

### GitHub sync rate limits

Set an optional dedicated `GITHUB_TOKEN` in the server environment (Render service ->
Environment). Use minimal permissions for reading public GitHub metadata; never put
the token in a `VITE_*` variable, commit it, or paste it into screenshots. The token
is used only for server-to-GitHub API requests. No private repository access is needed.

Without a token, public requests share GitHub's IP-based unauthenticated quota with
other traffic from the hosting IP. Sync reuses successful public snapshots for five
minutes, coalesces concurrent requests, and respects GitHub Retry-After/reset headers.
A rate-limited refresh of the same previously synced account can show its saved
repositories with an explicit notice; it does not claim a fresh sync. Switching to
an uncached account still requires GitHub to be available and quota to remain.
In-process caching/cooldowns reset when the service restarts and are not shared
across multiple workers. Previously saved profile records remain in PostgreSQL.

This repository includes render.yaml and render-build.sh. Render uses its native Python
runtime; the build script installs backend dependencies and compiles the React client.
FastAPI serves client/dist and the API from one origin. Browser refreshes on /dashboard,
/skill-quiz and other React routes work without a separate frontend host.

1. Create a Neon Free PostgreSQL project and obtain its PostgreSQL connection URL.
   Use the URL supplied by Neon, including sslmode=require/channel_binding parameters.
   A laptop localhost connection URL will not work on Render.
2. Connect this GitHub repository to Render and create a Blueprint from render.yaml.
   Keep the service plan set to Free. No paid Render database is created by this file.
3. Supply DATABASE_URL (Neon), GROQ_API_KEY and GEMINI_API_KEY as secret environment
   variables. JWT_SECRET is generated automatically by the Blueprint. Never commit secrets.
4. Deploy main. The health-check path is /api/health. Verify database_backend=postgresql
   and database_connected=true, then register your own account in the hosted app.

Manual Render settings, if not using a Blueprint:

- Runtime: Python
- Root directory: leave empty (repository root)
- Build command: bash render-build.sh
- Start command: python server/run.py
- Plan: Free
- PYTHON_VERSION=3.12.10, NODE_VERSION=22
- ENVIRONMENT=production, SERVE_FRONTEND=true, ENABLE_DEMO_ACCOUNT=false
- JWT_SECRET: a fresh random value of at least 32 characters
- DATABASE_URL, GROQ_API_KEY, GEMINI_API_KEY: secret values from the providers

Render supplies PORT; the server binds to 0.0.0.0. No API URL needs to be compiled into
the client because it uses relative /api/v1 requests. VITE_ENABLE_DEMO_LOGIN=false is set
by the build script. Production rejects missing database/default JWT settings and disables
the development endpoints that change AI credentials.

Free-plan limits still apply. Render free web services sleep after idle periods and have
cold starts. Neon has storage/compute limits and can suspend idle compute. This deployment
uses Neon rather than Render's 30-day free database. Existing laptop database rows are not
copied automatically; the hosted database starts with fresh user data.

References: https://render.com/docs/free and https://neon.com/docs/introduction/plans
