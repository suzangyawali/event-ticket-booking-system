# Event Ticket Booking System

This project is being built with the MERN stack: MongoDB, Express, React, and Node.js. The current working slice is account registration and login; event management, ticket bookings, and the rest of the assessment are still to be implemented.

## Requirements

- Node.js 20.19 or newer
- MongoDB running locally, or a MongoDB connection string

## Run locally

1. Start MongoDB.
2. In this directory, install backend dependencies and configure environment values:

   ```sh
   npm install
   cp .env.example .env
   ```

3. Edit `.env` and set a private, long random `JWT_SECRET`. Keep `.env` out of Git.
4. Start the API:

   ```sh
   npm run dev
   ```

   The API listens on port `5000` by default. `GET /health` checks that the server is responding.
5. In another terminal, install and start the React app:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

   Open the Vite URL (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend/.env.local` if the API runs at a different origin.

## Current API

- `POST /api/auth/register` — create a user account
- `POST /api/auth/login` — authenticate and receive a JWT
- `GET /api/auth/me` — verify a bearer token and read its user ID and role

The MongoDB user schema enforces unique email addresses. Password hashes are excluded from normal queries and public API responses. Registration always creates a `USER`; admin provisioning still needs to be added.

## Development History

TDD history starts with events: the event HTTP contract and service behavior are developed through red/green test cycles.

## Tests

Run backend tests with:

```sh
npm test -- --runInBand
```

The test suite includes unit tests for authentication rules and HTTP tests for the auth API. The API tests use an in-memory fake repository; production server startup requires the configured MongoDB connection.

## My AI Usage

I used Copilot Chat to review the assignment requirements and help convert the initial TypeScript authentication slice into JavaScript, scaffold the Express/Mongoose API and React authentication screen, and add tests. I am responsible for reviewing the generated changes, running the tests, and being able to explain the design and tradeoffs.

Before submitting, add the complete, unedited assessment-related AI conversation exports to `prompts/`, as the assignment requires. Do not replace those exports with a summary.
