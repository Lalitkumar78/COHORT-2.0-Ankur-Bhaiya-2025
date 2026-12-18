# AI Code Review Assistant

Enterprise-grade AI-powered web application that automatically reviews GitHub Pull Requests — detecting bugs, security vulnerabilities, performance issues, and code smells, then producing an overall code quality score and report.

> **Status:** Production-ready project scaffold. Core architecture, auth, GitHub integration, and AI review pipeline are implemented end-to-end for one vertical slice; several dashboard/admin sub-pages are stubbed as extension points (see `// plug in here` comments in `AppRoutes.jsx`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), SCSS, React Router, Axios, Context API, React Hook Form, Chart.js, Monaco Editor, Framer Motion |
| Backend | Node.js, Express, MVC + Repository + Service layers |
| Database | MongoDB Atlas (Mongoose) |
| Cache | Redis (session cache, AI response cache, rate limiting, repo cache) |
| Auth | JWT (access + refresh), GitHub OAuth, role-based access (admin / developer) |
| AI | Google Gemini via LangChain, prompt engineering, conversation memory |
| GitHub | Octokit (REST API) |
| Infra | Docker, Docker Compose, NGINX, PM2, AWS (EC2, S3, CloudFront, Route53), GitHub Actions CI/CD |

---

## Folder Structure

```
ai-code-review-assistant/
├── backend/
│   ├── src/
│   │   ├── config/        # env, db, redis, logger
│   │   ├── models/        # Mongoose schemas
│   │   ├── repositories/  # data-access layer (isolates Mongoose from services)
│   │   ├── services/      # business logic (auth, github, ai, review)
│   │   ├── controllers/   # thin HTTP handlers
│   │   ├── routes/        # Express routers
│   │   ├── middlewares/   # auth, RBAC, rate limiting, validation, error handling
│   │   ├── validators/    # Joi schemas
│   │   ├── utils/         # ApiError, ApiResponse, catchAsync, token helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── Dockerfile          # production (multi-stage)
│   ├── Dockerfile.dev       # hot-reload dev image
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/            # axios instance + refresh-token interceptor
│   │   ├── components/     # layout + shared UI
│   │   ├── context/        # AuthContext
│   │   ├── pages/          # auth pages, dashboards
│   │   ├── routes/         # AppRoutes, ProtectedRoute
│   │   ├── services/       # typed API call wrappers
│   │   ├── styles/         # SCSS variables/mixins/global
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   └── .env.example
├── nginx/                  # reverse proxy (prod)
├── .github/workflows/      # CI/CD pipeline
├── docker-compose.yml       # development stack
├── docker-compose.prod.yml  # production stack
└── ecosystem.config.js      # PM2 config (EC2 alternative to Docker)
```

---

## Local Development

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- MongoDB Atlas connection string
- Redis (local via Docker, or Redis Cloud)
- GitHub OAuth App credentials
- Google Gemini API key

### 1. Environment variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# fill in MONGO_URI, JWT secrets, GITHUB_CLIENT_ID/SECRET, GEMINI_API_KEY, etc.
```

### 2. Run with Docker Compose (recommended)
```bash
docker compose up --build
# frontend -> http://localhost:5173
# backend  -> http://localhost:5000/api/v1
```

### 3. Run without Docker
```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

---

## Production Deployment (AWS)

| Component | Service |
|---|---|
| Frontend static build | S3 + CloudFront |
| Backend API | EC2 (Docker or PM2) |
| Database | MongoDB Atlas |
| Cache | Redis Cloud |
| Reverse proxy / SSL | NGINX on EC2 (or ALB) |
| DNS | Route53 (optional) |
| CI/CD | GitHub Actions → Docker Hub → EC2 SSH deploy |

```bash
# On the EC2 instance
git clone <repo> /opt/ai-code-review-assistant
cd /opt/ai-code-review-assistant
cp backend/.env.example backend/.env   # fill in production secrets
docker compose -f docker-compose.prod.yml up -d --build
```

The GitHub Actions workflow (`.github/workflows/ci-cd.yml`) lints and builds both apps on every PR, then on merges to `main` builds/pushes Docker images and SSHes into EC2 to redeploy via `docker compose`.

Required repo secrets: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`, `VITE_API_BASE_URL`.

---

## Architecture Notes

- **Auth**: short-lived JWT access token (in memory on the client) + long-lived refresh token (httpOnly cookie, rotated on use). GitHub OAuth issues the same token pair after account linking.
- **Rate limiting**: Redis-backed (`rate-limit-redis`) so limits are correct across multiple horizontally-scaled backend instances, not just per-process.
- **AI review pipeline**: PR analysis is asynchronous — `POST /reviews/analyze` returns `202` immediately with a `queued` review record; a background task fetches the diff via Octokit, sends each changed file's patch to Gemini (via LangChain) with a strict JSON-output prompt, caches identical-diff results in Redis for 24h, and aggregates per-file results into an overall code score.
- **Repository pattern**: controllers never touch Mongoose directly — they call services, which call repositories. This keeps business logic testable and the data layer swappable.

---

## Next Steps (extension points)

- Wire remaining dashboard sub-pages (`/dashboard/repositories`, `/dashboard/reviews`, `/admin/users`, etc.) — controllers and API routes already exist.
- PDF/JSON/CSV report export endpoints.
- Swagger/OpenAPI spec + Postman collection.
- Email service (Nodemailer) wiring for verification/reset emails (hooks already left as `TODO` in `auth.controller.js`).
- Monaco Editor diff viewer for in-app code review.
