# Python backend on Vercel: implementation plan

## Goal

Add a minimal Python backend as a sibling of the existing Vite frontend and
deploy both in the same Vercel project. For this initial setup, the Python
service will have a **public** same-origin API path under `/api/`.

This is a public network endpoint, not a private service binding. Any future
endpoint that handles user or sensitive data must enforce authentication and
authorization in the backend; routing through Vercel does not provide those
controls.

## Current state

- The React/Vite application and its Vercel configuration are under
  `frontend/`.
- `frontend/vercel.json` supplies the Content Security Policy (CSP) header and
  rewrites `/locations` paths to the Vite app.
- Vercel deployment workflows run CLI commands from the repository root, while
  the production and preview workflows currently trigger only for
  `frontend/**`.
- The frontend is a static browser application. It has no server-side runtime
  that can consume a private service binding.

## Planned changes

### 1. Add a minimal Python service

Create a `backend/` sibling directory containing:

- `app/main.py` with a FastAPI application and a small health endpoint at
  `/api/health`.
- `pyproject.toml` with the service dependencies and Python version
  requirements. Use a lockfile if the selected Python package workflow
  supports one, so deployment dependencies are reproducible.
- Focused backend tests for the health endpoint and any behavior added later.

Keep this first version limited to a health check; do not add domain logic,
database access, authentication, or frontend API integration as part of the
placeholder.

### 2. Put the combined Vercel configuration at the repository root

Add a root `vercel.json` that declares:

- A frontend service rooted at `frontend/`.
- A Python/FastAPI service rooted at `backend/`, with its entry point set to
  `app.main:app`.
- An ordered top-level rewrite routing `/api/*` to the Python service before
  routing other public paths to the frontend service.

Vercel forwards the original path to the selected service, so the initial
FastAPI endpoint should include the `/api/` prefix. Do not add a service
binding: the chosen architecture deliberately exposes the API through the
public rewrite.

Remove the nested Vercel config only after its behavior has been carried over:

- Keep the existing CSP on frontend responses, rather than applying frontend
  security headers indiscriminately to API responses.
- Preserve direct navigation to `/locations` and `/locations/:sensorId` by
  retaining suitable frontend SPA rewrites.

### 3. Reconfigure the Vercel project and deployment triggers

- Change the Vercel project's Root Directory from `frontend/` to the repository
  root so the combined configuration is used.
- Confirm that the project's existing deployment credentials still point to
  the intended Vercel project; do not change or expose credentials in source.
- Update the production and preview workflow path filters to include
  `backend/**` and the root `vercel.json`, so backend-only changes can be
  checked and deployed.
- Add backend checks to CI while retaining the existing frontend lint, test,
  and build checks.

### 4. Update project documentation

- Update `docs/project_structure.md` with the backend layout and the location
  of the root Vercel configuration.
- Update `docs/DEV-README.md` with Python prerequisites, backend install/test
  commands, local run instructions, and the Vercel root-directory assumption.
- Update `docs/high_level_design.md` only to describe the API once it has
  behavior beyond the health placeholder.

## Validation and acceptance criteria

- Frontend lint, tests, and production build continue to pass.
- Backend dependencies install from its declared metadata, and backend tests
  pass.
- A local Vercel run can start both services and return a successful response
  from `/api/health`.
- A Vercel Preview deployment returns the health response at `/api/health` and
  still serves `/locations` and a direct `/locations/:sensorId` navigation.
- Frontend assets and CSP headers remain correct; API requests reach FastAPI
  and do not receive unintended frontend rewrites.
- CI runs for changes to either service or the root Vercel configuration.
- Verify the combined-services setup in Preview before relying on it for
  Production, including confirming that the Vite service builds and is routed
  as expected.

## References

- [Vercel Python backend guide](https://vercel.com/kb/guide/python-backend-on-vercel)
- [Vercel Services](https://vercel.com/docs/services)
- [Vercel Services routing](https://vercel.com/docs/services/routing)
- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
