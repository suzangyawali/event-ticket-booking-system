# Event Ticket Booking System

This repository is organized as a small monorepo:

- `backend/` — Express, MongoDB, API source, and backend tests
- `frontend/` — React and Vite single-page application
- `prompts/` — assessment-related AI conversation exports

## Requirements

- Node.js 20.19 or newer
- MongoDB running locally, or a MongoDB connection string

## Run locally

1. Start MongoDB.
2. Configure and start the backend:

   ```sh
   cd backend
   npm ci
   cp .env.example .env
   ```

   Set a private, long random `JWT_SECRET` in `backend/.env`. The example connects
   to a local MongoDB database and uses port `5000` by default. Keep `.env` out of
   Git.

   ```sh
   npm run dev
   ```

   `GET http://localhost:5000/health` checks that the API is responding.
3. In another terminal, configure and start the frontend:

   ```sh
   cd frontend
   npm ci
   cp .env.example .env.local
   npm run dev
   ```

   Open the Vite URL (normally `http://localhost:5173`). Set `VITE_API_URL` in
   `frontend/.env.local` if the API runs at a different origin.

## Tests and production build

Run backend tests:

```sh
cd backend
npm test -- --runInBand
```

Build the frontend for production:

```sh
cd frontend
npm run build
```

The backend tests include unit and HTTP coverage. HTTP tests use an in-memory
MongoDB instance; running the API itself uses the MongoDB connection configured
in `backend/.env`.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`,
  `GET /api/auth/me` — account and session management
- `GET /api/events`, `GET /api/events/search` — event discovery
- `POST /api/events` and admin event routes — event management
- `POST /api/events/:id/book` — create a booking
- `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` — booking management

Authentication uses an HttpOnly cookie. Registration creates a `USER`; admin
accounts must be provisioned by an administrator.

## Development notes

Keep the backend and frontend dependencies independent: run package-manager
commands from the corresponding directory. The root `.gitignore` applies to
generated dependencies, build output, coverage, and local environment files in
both projects.

Before submitting, keep the complete, unedited assessment-related AI
conversation exports in `prompts/`; do not replace them with a summary.
