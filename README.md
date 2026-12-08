# Calamity Donation Management and Pickup Scheduling System

A web application for coordinating in-kind donations during calamity response. The system lets donors submit goods, administrators organize donation pickups, volunteers record collection progress, and receivers confirm what was actually received.

## Features

- **Administrator:** Manage user roles and account activation, calamity records, donations, pickup schedules, receiving confirmations, and operational reports.
- **Donor:** Create donations, provide pickup details, and view donation and pickup status. Pending donations can be edited or deleted subject to existing business rules.
- **Volunteer:** View assigned pickups and update their progress from Scheduled to In Progress and Completed.
- **Receiver:** Review collected donations, record actual quantities, confirm receipt, and view receipt history.
- **Reports:** View donation, pickup, receiving, volunteer, and summary reports; filter by date, calamity, and category; export reports as CSV.
- **Authentication and access control:** JWT-based authentication with role-based API permissions. Inactive accounts cannot sign in or use protected API routes.

Public registration supports Donor, Volunteer, and Receiver roles. Administrator registration is not available on the public signup page.

The donation categories currently supported for new submissions are Food, Water, Clothing, Hygiene, Medical Supplies, Shelter Supplies, Cleaning Supplies, Baby Supplies, Emergency Supplies, Education Supplies, Livelihood Supplies, and Other. Financial Assistance is not a supported category. Historical records are retained.

Assistance requests and distribution management are not implemented in the current application.

## Technology

- **Frontend:** React, Vite, React Router, Axios
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (JWT), bcryptjs password hashing

## Project Structure

```text
.
├── backend/
│   ├── config/          # Database and role configuration
│   ├── controllers/     # Request handling and application logic
│   ├── middleware/      # Authentication, authorization, and error handling
│   ├── models/          # Mongoose models
│   ├── routes/          # REST API routes
│   └── tests/           # Backend tests
├── frontend/
│   └── src/
│       ├── components/  # Shared UI components
│       ├── context/     # Authentication context
│       ├── pages/       # Application pages
│       ├── routes/      # React Router configuration
│       └── services/    # API client
└── documentation/       # System design and implementation chapters
```

## Requirements

- Node.js and npm
- MongoDB Atlas or a MongoDB deployment configured as a replica set, since donation and receipt workflows use MongoDB transactions

## Setup

1. Install the root development dependency and each application's dependencies:

   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Create `backend/.env` with your own MongoDB connection string and a strong JWT secret:

   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
   JWT_SECRET=<long-random-secret>
   JWT_EXPIRES_IN=1d
   PORT=5000
   CLIENT_URL=http://localhost:5173
   ```

3. Optionally create `frontend/.env` to override the local API URL:

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

   The frontend uses `http://localhost:5000/api` by default.

4. Start the frontend and backend from the project root:

   ```bash
   npm run dev
   ```

   By default, Vite serves the frontend at `http://localhost:5173` and the API listens at `http://localhost:5000`.

Do not commit real `.env` files, database credentials, or JWT secrets. Public signup does not create Administrator accounts; provision an Administrator account using your project's approved secure setup process.

## Useful Commands

Run these from the project root unless noted:

```bash
# Start frontend and backend together
npm run dev

# Start only one service
npm run dev:frontend
npm run dev:backend

# Build the frontend for production
npm run build

# Run backend tests sequentially
cd backend
node --test --test-concurrency=1
```

## API Areas

The Express API is mounted under `/api`:

- `/api/auth` — signup, login, current-user lookup, user and role management, account activation
- `/api/calamities` — calamity records
- `/api/donations` — donation records and donated items
- `/api/transactions` — pickup schedules, pickup progress, receiving queue, and receipt history
- `/api/reports` — Administrator-only reports
- `/api/health` — API health check

Protected API requests require a bearer token. The backend checks the current user, account status, and permitted role before performing protected operations.

## Database Collections

- `users`
- `calamities`
- `donations`
- `donation_items`
- `transactions`

Donation items are stored separately and reference their donation. Pickup and receiving transactions reference donations; receiving transactions also store item snapshots and the quantities recorded at receipt.

## Documentation

- [Chapter 3 – System Design](documentation/Chapter_3_System_Design.md)
- [Chapter 4 – System Implementation](documentation/Chapter_4_System_Implementation.md)
- [Use Case Diagram source (PlantUML)](documentation/Use_Case_Diagram.puml)
- [Project Architecture notes](PROJECT_ARCHITECTURE.md)