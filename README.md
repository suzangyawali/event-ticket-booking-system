# Event Ticket Booking System

A full-stack event ticket booking application built for the  TDD Kata assessment. Users can discover upcoming events, search and filter listings, book tickets, review their bookings, and cancel eligible bookings. Administrators can create, update, delete, and add seats to events.

## Live application

- Frontend: [event-ticket-booking-frontend.onrender.com](https://event-ticket-booking-frontend-qw8w.onrender.com)
- Backend API: [event-ticket-booking-system-dgiq.onrender.com](https://event-ticket-booking-system-dgiq.onrender.com)
- Health check: [GET /health](https://event-ticket-booking-system-dgiq.onrender.com/health)
- Repository: [github.com/suzangyawali/event-ticket-booking-system](https://github.com/suzangyawali/event-ticket-booking-system)

## Features

### Users

- Register, log in, log out, and restore the current session.
- Browse upcoming events.
- Search by event name and filter by category, venue, date range, and price range.
- View event details and available seats.
- Book one or more tickets when capacity is available.
- View personal booking history.
- Cancel an owned booking before the event starts.

### Administrators

- Create events with a unique event code, name, venue, category, date/time, ticket price, and seat capacity.
- Update or delete events.
- Add seats to an existing event.
- Manage event availability through the admin interface.

### Booking rules

- Event codes are unique.
- Ticket quantities must be whole numbers of at least one and cannot exceed available seats.
- Past events cannot be booked.
- A booking stores the user, event, ticket count, booking-time total price, booking time, and status.
- Only the booking owner can cancel a booking.
- Cancellation is allowed only before the event starts, restores the seats, and cannot be performed twice.

## Technology stack

- Frontend: React, React Router, Vite, JavaScript, HTML5, CSS3, Tailwind CSS, Axios
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, cookie-parser
- Testing: Jest, Supertest, Vitest, React Testing Library, MongoDB Memory Server
- Delivery: GitHub Actions CI and Render deployment

## Repository structure

```text
.
├── backend/
│   ├── src/
│   │   ├── adapters/       # Password hashing and JWT services
│   │   ├── errors/         # Application error types
│   │   ├── middleware/     # Authentication, admin checks, logging
│   │   ├── models/         # Mongoose schemas
│   │   ├── repositories/   # MongoDB persistence
│   │   ├── routes/         # HTTP route handlers
│   │   └── services/       # Business rules and use cases
│   └── tests/              # Unit and HTTP tests
├── frontend/
│   ├── public/             # Public images
│   ├── src/
│   │   ├── api/            # Axios clients
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Authentication state
│   │   ├── pages/          # Application screens
│   │   └── test/           # Vitest and RTL tests
│   └── package.json
├── prompts/                # Complete exported AI conversation history
├── .github/workflows/ci.yml
└── README.md
```

## Requirements

- Node.js 20 or newer
- npm
- MongoDB locally or a MongoDB Atlas connection
- Git

## Run locally

### 1. Clone and install

```bash
git clone https://github.com/suzangyawali/event-ticket-booking-system.git
cd event-ticket-booking-system
```

Install dependencies in each application directory:

```bash
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

### 2. Configure the backend

Create `backend/.env` from the example:

```bash
cp backend/.env.example backend/.env
```

Set values appropriate for your environment:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/event-ticket-booking
JWT_SECRET=replace-with-a-long-random-secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

Start the API:

```bash
cd backend
npm run dev
```

The API runs at `http://localhost:5000`. Check it with `GET http://localhost:5000/health`.

### 3. Configure and start the frontend

Create `frontend/.env.local`:

```bash
cp frontend/.env.example frontend/.env.local
```

The default value is:

```env
VITE_API_URL=http://localhost:5000
```

Start the Vite development server in a second terminal:

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

Authentication uses a JWT stored in an HttpOnly cookie. Do not commit `.env`, `.env.local`, database credentials, or JWT secrets. New registrations receive the `USER` role; an administrator must provision an account with the `ADMIN` role in the database before using admin routes.

### Demo accounts

The following accounts are available for assessment/demo verification:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `test.sujan2@example.com` | `Test@98765` |
| User | `Ramesh@gmail.com` | `Ramesh1234` |

These are demo credentials only. Change or remove them before using the application with real users or production data.

## API overview

All event and booking routes require authentication. Admin-only routes additionally require the `ADMIN` role.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in and set the HttpOnly auth cookie |
| POST | `/api/auth/logout` | Clear the auth cookie |
| GET | `/api/auth/me` | Get the current user |
| GET | `/api/events` | List upcoming events |
| GET | `/api/events/:id` | Get event details |
| GET | `/api/events/search` | Search and filter events |
| POST | `/api/events` | Create an event; admin only |
| PUT | `/api/events/:id` | Update an event; admin only |
| DELETE | `/api/events/:id` | Delete an event; admin only |
| POST | `/api/events/:id/add-seats` | Add seats; admin only |
| POST | `/api/events/:id/book` | Book tickets |
| GET | `/api/bookings/me` | List the current user's bookings |
| POST | `/api/bookings/:id/cancel` | Cancel an owned eligible booking |

## Testing and build

Run backend tests:

```bash
cd backend
npm test -- --runInBand
```

Run backend tests with coverage:

```bash
npm run test:cov
```

Run frontend tests:

```bash
cd ../frontend
npm test
```

Create a production frontend build:

```bash
npm run build
```

GitHub Actions runs the backend Jest suite, frontend Vitest suite, and frontend production build on pushes and pull requests to `main`. The workflow is defined in `.github/workflows/ci.yml`.

### Test statistics

The repository currently contains the following verified test inventory:

| Area | Test files | Executed tests | Scope |
| --- | ---: | ---: | --- |
| Backend | 18 | 117 | Unit, HTTP/API, models, services, repositories, and middleware |
| Frontend | 13 | 96 | React component, page, navigation, API, and interaction tests |
| **Total** | **31** | **213** | **Full application test inventory** |

The table below records the latest successful local verification run on 13 December 2026.

| Check | Result | Time | Notes |
| --- | --- | ---: | --- |
| Backend Jest | **18/18 suites passed; 117/117 tests passed** | 9.761s wall-clock | Jest reported 8.767s; no snapshots |
| Frontend Vitest | **13/13 suites passed; 96/96 tests passed** | 5.457s wall-clock | Vitest reported 4.69s; no snapshots |
| Frontend production build | **Passed** | 1.229s wall-clock | Vite build reported 0.907s; 119 modules transformed successfully |

Combined test result: **31/31 suites passed and 213/213 tests passed**.

To reproduce the report:

```bash
cd backend
npm ci
time npm test -- --runInBand

cd ../frontend
npm ci
time npm test
time npm run build
```

For an attractive GitHub README presentation, keep the total suites, passed/failed/skipped counts, build result, and elapsed time visible together. The values above come from the attached local terminal output and can be refreshed whenever the test suite changes.

## Screenshots

The final application screenshots are already present in the docs/screenshots/ directory, covering the following flows:
1. Landing page
2. Registration or login
3. Event discovery with search and filters
4. Event details and ticket booking
5. My Bookings and cancellation
6. Admin event management



## Development approach

The backend is organized into routes, services, repositories, models, adapters, and middleware so HTTP concerns, business rules, and persistence remain separate. Tests cover authentication, event creation/update/deletion/search, booking and cancellation rules, repositories, services, middleware, and frontend user flows.

The project follows a Red-Green-Refactor TDD workflow for backend features, with descriptive commits documenting the implementation history. Commits that used AI assistance include an AI co-author trailer as required by the assessment.

## My AI Usage

### Tools used

- GitHub Copilot/antigravity: used for assessment-related implementation support, test development, debugging, refactoring suggestions, and frontend design iterations.
- ChatGPT/Codex: Used to review and understand the assignment requirements, discuss architecture and implementation approaches, inspect repository changes, troubleshoot issues, and verify implementation details. ChatGPT was also used to generate and refine prompts for GitHub Copilot, helping break down larger tasks into focused implementation steps and testing requirements. Additionally, it assisted in preparing and reviewing this README.


### How AI was used

AI assistance was used to brainstorm and refine API contracts, generate and improve unit and HTTP test cases, reason through authentication and booking edge cases, troubleshoot implementation issues, and iterate on UI behavior and accessibility. The implementation, validation, and final decisions were reviewed against the assignment and the running code.

The complete exported AI conversation history is preserved in `prompts/`. It has not been replaced with a summary; credentials and other sensitive local information should be redacted before a public submission if any are present.

### Reflection

AI shortened feedback loops and helped surface edge cases and test scenarios earlier. It was most useful as a review and pairing tool: requirements still had to be translated into explicit business rules, generated suggestions had to be checked against the existing architecture, and tests and CI were used to validate the resulting behavior. This kept responsibility for the design, code review, and final changes with the developer.

## Deployment

The deployed application uses Render for the frontend and backend, with MongoDB Atlas as the database. The frontend is configured with the deployed backend URL through `VITE_API_URL`; the backend uses `CLIENT_URL` for CORS and `MONGODB_URI` for the database connection.
