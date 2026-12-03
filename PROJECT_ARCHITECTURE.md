    # Current MERN Project Architecture and Data Flow

## 1. Project Overview

This project is a MERN-style web application that uses:

- React and Vite for the browser interface
- React Router for frontend navigation
- Axios for HTTP communication
- Node.js and Express for the backend API
- MongoDB Atlas and Mongoose for database storage
- bcrypt for password hashing
- JSON Web Tokens (JWT) for authentication

The project currently implements public signup and login, JWT session restoration, role-protected frontend pages, donation management, administrator-managed calamity records, assistance-request review, pickup scheduling, and item-level receiving and distribution workflows.

It is also a starter project: several data models and folders exist, but not every planned feature has a route, controller, or frontend page.

## 2. Project Directory Structure

```text
MERN_CLEAN/
├── package.json
├── package-lock.json
├── README.md
├── PROJECT_ARCHITECTURE.md
├── .gitignore
│
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   ├── app.js
│   ├── AUTH_POSTMAN.md
│   ├── POSTMAN.md
│   │
│   ├── config/
│   │   ├── db.js
│   │   └── roles.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── assistanceRequestController.js
│   │   ├── calamityController.js
│   │   ├── donationController.js
│   │   ├── healthController.js
│   │   └── transactionController.js
│   │
│   ├── middleware/
│   │   ├── authenticate.js
│   │   ├── authorizeRoles.js
│   │   ├── errorHandler.js
│   │   └── requestLogger.js
│   │
│   ├── models/
│   │   ├── userModel.js
│   │   ├── calamityModel.js
│   │   ├── donationModel.js
│   │   ├── donationItemModel.js
│   │   └── transactionModel.js
│   │
│   ├── routes/
│   │   ├── assistanceRequestRoute.js
│   │   ├── authRoutes.js
│   │   ├── calamityRoutes.js
│   │   ├── donationRoutes.js
│   │   ├── healthRoutes.js
│   │   └── transactionRoutes.js
│   │
│   ├── services/
│   │   └── .gitkeep
│   │
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── auth.integration.test.js
│   │   ├── authorizeRoles.test.js
│   │   └── distributionController.test.js
│   │
│   └── utils/
│       ├── authToken.js
│       ├── generateDocumentId.js
│       └── .gitkeep
│
└── frontend/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    ├── index.html
    │
    ├── public/
    │   └── .gitkeep
    │
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── assets/.gitkeep
        │
        ├── components/
        │   ├── common/
        │   │   ├── Button.jsx
        │   │   ├── ErrorMessage.jsx
        │   │   ├── Form.jsx
        │   │   ├── InputField.jsx
        │   │   ├── LoadingIndicator.jsx
        │   │   ├── PageContainer.jsx
        │   │   └── ProtectedRoute.jsx
        │   └── layout/
        │       ├── AppLayout.jsx
        │       └── Navbar.jsx
        │
        ├── context/
        │   └── AuthContext.jsx
        ├── hooks/.gitkeep
        ├── utils/.gitkeep
        │
        ├── pages/
        │   ├── HomePage.jsx
        │   ├── LoginPage.jsx
        │   ├── SignupPage.jsx
        │   ├── DashboardPage.jsx
        │   └── NotFoundPage.jsx
        │
        ├── routes/
        │   └── AppRoutes.jsx
        │
        └── services/
            └── api.js
```

### Important file purposes

- `backend/server.js` loads environment variables, connects to MongoDB, and starts the HTTP server.
- `backend/app.js` creates the Express application and registers middleware and routes.
- `backend/config/db.js` connects Mongoose to MongoDB.
- `backend/config/roles.js` defines valid application roles.
- `backend/routes/` maps HTTP URLs and methods to controllers.
- `backend/controllers/` validates and processes requests.
- `backend/models/` defines MongoDB document structures.
- `backend/middleware/` performs authentication, authorization, logging, and error handling.
- `frontend/src/main.jsx` initializes React, routing, and authentication context.
- `frontend/src/routes/AppRoutes.jsx` defines page routes.
- `frontend/src/context/AuthContext.jsx` stores and restores authentication state.
- `frontend/src/services/api.js` creates the shared Axios client.

## 3. System Architecture

### Frontend architecture

The frontend uses React 18, Vite, React Router, and Axios.

React application initialization happens in `frontend/src/main.jsx`:

1. React mounts the application in the HTML `root` element.
2. `BrowserRouter` enables URL-based navigation.
3. `AuthProvider` provides authentication state to the component tree.
4. `App` renders the route configuration.

The frontend uses React Context for authentication and local component state for forms and loading indicators. It does not currently use Redux or another external state-management library.

### Backend architecture

The backend follows a route, middleware, controller, and model structure:

```text
HTTP request
→ Express route
→ Middleware
→ Controller
→ Mongoose model
→ MongoDB
```

The backend does not currently contain implemented service modules. The `backend/services/` directory is empty apart from `.gitkeep`.

### Database architecture

Mongoose is connected through `backend/config/db.js` using `MONGODB_URI`.

The database contains or can represent these collections:

- `users`
- `calamities`
- `donations`
- `donation_items`
- `transactions`

The project generates custom string IDs by combining a prefix, the current year, and a random UUID portion. Examples include `USR`, `CAL`, `DON`, `DIT`, and `TRX` IDs.

## 4. Frontend Workflow

### Opening the frontend

The browser loads the Vite application. `main.jsx` mounts the React application and provides routing and authentication context.

The Home page performs `GET /health` when it is mounted. It shows loading, success, or API connection error state.

### Authentication initialization

`AuthContext.jsx` checks for `mern_auth_token` in `localStorage`.

- With no token, the user is not signed in.
- With a token, the context calls `GET /auth/me`.
- A valid response restores the user state.
- A failure removes the token and signs the user out.

### Frontend navigation

The routes in `frontend/src/routes/AppRoutes.jsx` are:

| Path | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/signup` | Signup | Public |
| `/login` | Login | Public |
| `/dashboard` | Dashboard | Frontend login required |
| `/admin/distributions` | Receiving and distribution management | Administrator |
| `/admin/pickups` | Donation pickup scheduling | Administrator |
| `/volunteer/distributions` | Assigned deliveries | Volunteer |
| `/volunteer/pickups` | Assigned pickups | Volunteer |
| `/receiver/my-requests` | Requests and delivery tracking | Receiver |
| `*` | Not Found | Public |

`ProtectedRoute.jsx` redirects unauthenticated browser users to `/login`. This is a frontend display check and does not replace backend authentication.

## 5. Backend Workflow

The backend starts in `backend/server.js`:

1. `dotenv/config` loads environment variables.
2. `connectDB()` attempts to connect to MongoDB.
3. Express listens on `PORT`, with `5000` as the fallback.

`backend/app.js` registers middleware and mounts:

- `/api/auth`
- `/api/donations`
- `/api/health`

## 6. Data Flow and Request Lifecycle

### Opening the application

1. The browser loads React.
2. `AuthProvider` checks local storage.
3. The Home page requests the health endpoint.
4. The backend returns the API status.

### Signing up

1. The user enters `first_name`, `last_name`, `email`, `password`, and role.
2. `SignupPage.jsx` sends `POST /auth/signup`.
3. CORS, JSON parsing, and request logging execute.
4. `signup` in `authController.js` validates the request.
5. The controller checks for an existing email.
6. bcrypt creates a password hash with 12 salt rounds.
7. `User` creates a MongoDB document.
8. The backend returns public user information with HTTP `201`.
9. The frontend redirects to the login page.

The signup response does not include a JWT. It does not automatically sign the user in.

### Logging in

1. The login page sends email and password to `POST /auth/login`.
2. The controller loads the user and password hash.
3. bcrypt compares the submitted password with the hash.
4. The account must also have `Active` status.
5. A successful login creates a JWT containing only the user ID as `sub`.
6. The backend returns public user data and the token.
7. `AuthContext.jsx` stores the token in `localStorage`.
8. The frontend navigates to the dashboard.

### Making an authenticated request

1. Axios reads the saved token.
2. Axios adds `Authorization: Bearer <token>`.
3. Express routes the request.
4. `authenticate` verifies the JWT.
5. The middleware reloads the user from MongoDB.
6. The middleware places a public user object in `req.user`.
7. Optional role authorization inspects `req.user.role`.
8. The controller processes the request and sends a JSON response.

## 7. API Communication

The shared Axios client is in `frontend/src/services/api.js`.

Its base URL is:

```text
VITE_API_URL or http://localhost:5000/api
```

Axios sends `Content-Type: application/json` for JSON requests and adds the bearer token when one exists in local storage.

### Implemented endpoints

#### Health check

- **Method:** `GET`
- **Endpoint:** `/health`
- **Purpose:** Check whether the API is running
- **Authentication:** No
- **Successful response:** `200` with `{ "success": true, "message": "API is running" }`

#### Signup

- **Method:** `POST`
- **Endpoint:** `/auth/signup`
- **Authentication:** No
- **Body:** `first_name`, `last_name`, `email`, `password`, optional `role`
- **Response:** `201` with public user information
- **Rules:** Public signup allows `Donor`, `Volunteer`, or `Receiver`; `Administrator` is rejected

#### Login

- **Method:** `POST`
- **Endpoint:** `/auth/login`
- **Authentication:** No
- **Body:** `email`, `password`
- **Response:** `200` with public user information and a JWT
- **Failure:** `401` for invalid credentials or an inactive account

#### Current user

- **Method:** `GET`
- **Endpoint:** `/auth/me`
- **Authentication:** Yes
- **Header:** `Authorization: Bearer <token>`
- **Response:** `200` with the current public user

#### Change user role

- **Method:** `PATCH`
- **Endpoint:** `/auth/users/:id/role`
- **Authentication:** Yes
- **Authorization:** Administrator only
- **Body:** `{ "role": "Administrator" | "Donor" | "Volunteer" | "Receiver" }`
- **Response:** `200` with the updated public user

#### Donations collection

- **Create:** `POST /donations`
- **Retrieve all:** `GET /donations`
- **Authentication:** No authentication middleware is currently attached

The create operation requires `donor_id` and validates that it references an existing user with the `Donor` role. It also validates an optional `calamity_id`.

#### Individual donation

- **Retrieve:** `GET /donations/:id`
- **Update:** `PUT /donations/:id`
- **Delete:** `DELETE /donations/:id`
- **Authentication:** No authentication middleware is currently attached

## 8. Authentication Workflow

### Password handling

The [user model](backend/models/userModel.js) stores `password_hash`, not the original password.

The hash field has `select: false`, so normal database queries do not expose it. Login explicitly requests it for password comparison.

Signup validation requires:

- Names
- A valid email address
- A password of at least eight characters
- A password of no more than 72 UTF-8 bytes

### JWT creation

`backend/utils/authToken.js` creates a signed token with:

```json
{
  "sub": "user-id"
}
```

The token stores the user ID only. It does not store the role or password.

The expiration is controlled by `JWT_EXPIRES_IN`, or it defaults to `1d`.

### JWT storage

After login, `AuthContext.jsx` stores the token under `localStorage["mern_auth_token"]`.

This keeps the session after a page refresh.

### JWT verification

The authentication middleware:

1. Reads the `Authorization` header.
2. Requires exactly `Bearer <token>`.
3. Checks the JWT signature and expiration.
4. Reads `payload.sub`.
5. Loads the current user from MongoDB.
6. Rejects missing users or users with `Inactive` status.
7. Places public user information in `req.user`.

The role is loaded from MongoDB rather than trusted from the JWT. Therefore, a role change takes effect for future authenticated requests.

### Logout

Logout is local-only:

- The token is removed from local storage.
- The React user state is set to `null`.

There is no backend logout endpoint or server-side token revocation.

## 9. Authorization and Role-Based Access Control

The role values are:

- `Administrator`
- `Donor`
- `Volunteer`
- `Receiver`

They are defined in `backend/config/roles.js` and restricted by the user Mongoose schema.

Public signup allows only `Donor`, `Volunteer`, and `Receiver`.

### Authentication versus authorization

- Authentication determines who the user is.
- Authorization determines what the authenticated user is allowed to do.

`authenticate.js` performs authentication. `authorizeRoles.js` performs authorization.

### Role middleware

`authorizeRoles(...permittedRoles)` returns a middleware function.

It produces:

- `401` if `req.user` is missing
- `403` if the user role is not permitted
- Normal request continuation if the role is permitted

The role-update route uses this sequence:

```text
authenticate
→ authorizeRoles(Administrator)
→ updateUserRole controller
```

This route is the only backend endpoint that currently applies role authorization.

### Frontend role handling

The frontend stores the role and displays it on the dashboard, but it does not implement role-specific frontend pages or role-based route restrictions.

The dashboard is protected only by login state.

## 10. Middleware and Security

### Middleware order

`backend/app.js` registers middleware in this order:

1. CORS
2. JSON body parsing
3. Request logging
4. Authentication routes
5. Donation routes
6. Health route
7. Not-found handling
8. Central error handling

### CORS

CORS accepts `CLIENT_URL` or `http://localhost:5173` by default.

### JSON parsing

`express.json()` converts JSON request bodies into JavaScript objects.

### Request logging

`requestLogger.js` writes the method, URL, status code, and processing duration to the console.

### Authentication

`authenticate.js` validates bearer tokens and reloads the current user.

### Role authorization

`authorizeRoles.js` limits protected operations to explicitly permitted roles.

### Error handling

`errorHandler.js` handles:

- Duplicate MongoDB keys
- Mongoose validation and casting errors
- Invalid JSON
- Custom HTTP status errors
- Unmatched routes
- Generic internal server errors

## 11. Database Interaction

### User model

The user model stores personal details, email, password hash, role, account status, address fields, and timestamps.

The role and account status fields are restricted to allowed values.

### Calamity model

The calamity model stores calamity name, type, location, description, dates, and status.

### Donation model

The donation model stores:

- Donor reference
- Optional calamity reference
- Pickup address
- Donation date
- Donation status
- Remarks
- Timestamps

The donation controller populates selected donor and calamity fields when retrieving donations.

### Donation item model

The donation item model describes individual items with category, quantity, unit, and condition.

No donation-item route or controller is currently implemented.

### Transaction model

The transaction model records pickup, receiving, and distribution history. Administrators schedule or reschedule pickups and assign active volunteers. Volunteers change pickup transactions from `Scheduled` to `In Progress` and then `Completed`; completion changes the linked donation status to `Collected`.

Administrators confirm receipt of collected donations, which changes donation status to `Received`. They can then allocate received donation-item quantities to approved assistance-request items and schedule delivery with a volunteer. Allocations require matching category and unit, and active or completed distributions reserve stock and requested quantities. Volunteers update delivery progress. On completion, fulfilled quantities and request status are recalculated from completed distribution transactions. Cancelling a scheduled pickup returns the donation to `Pending`; cancelling a scheduled distribution releases its allocations.

The API is mounted at `/api/transactions`. Donors can read pickup history, receivers can read their distribution history, administrators manage pickup and distribution schedules, and volunteers can read and update their assigned work.

## 12. Existing Features

- React and Vite frontend
- React Router page navigation
- Shared Axios API client
- Express server
- MongoDB and Mongoose connection
- API health check
- Public signup
- Password hashing
- Login
- JWT generation and verification
- Session restoration with `/auth/me`
- Frontend protected dashboard
- Local logout
- JWT expiration
- Four-role data model
- Administrator-only role update endpoint
- Donation create, read, update, and delete endpoints
- Administrator-only calamity management and public calamity listing
- Receiver assistance request submission and history
- Administrator request approval/rejection with volunteer assignment
- Assigned-volunteer fulfillment progress and receiver-visible updates
- Administrator pickup scheduling, volunteer assignment, and rescheduling
- Volunteer pickup status progression and donor pickup tracking
- Administrator confirmation of received donations
- Item-level distribution allocations with stock/request quantity safeguards
- Volunteer delivery status updates and receiver-visible fulfillment totals
- Mongoose validation
- Request logging
- Central JSON error responses
- Unit tests for signup validation and JWT creation
- Unit tests for role authorization
- Integration tests for authentication against MongoDB

## 13. Incomplete Features and Current Limitations

### Environment configuration

The environment example files should not contain real credentials.

- `backend/.env.example` should contain safe placeholders for MongoDB and JWT configuration.
- `frontend/.env.example` should contain `VITE_API_URL`, not backend-only variables.
- Database passwords and JWT secrets in committed or published files should be treated as exposed.

### Authentication limitations

- Tokens are stored in `localStorage`.
- There is no refresh-token system.
- There is no server-side logout or token revocation.
- There is no password reset.
- There is no email verification.
- There is no login attempt limit or account lockout.

### Authorization limitations

- Donation listing and detail endpoints are currently public; review their data exposure before production use.
- Frontend role guards improve navigation but do not replace backend authorization.
- There is no centralized permission-management system.

### Donation and fulfillment limitations

- Item quantities must match by category and unit; unit conversion and substitutions are not supported.
- Inventory is modeled from received donation items; warehouse locations and stock transfers are not tracked.
- Distribution tracking does not handle returns, failed delivery attempts, or partial quantities delivered on one transaction line.

### Project structure limitations

- The `services`, `hooks`, `utils`, and `assets` directories contain no implementation apart from placeholders.
- Donation item records do not have a standalone API.
- Postman guides document the API but are not application features.

## 14. Overall System Flow Summary

```mermaid
flowchart TD
    A[React Frontend] --> B[Axios API Service]
    B --> C[Express Server]
    C --> D[Routes]
    D --> E[Middleware]
    E --> F[Controllers]
    F --> G[Mongoose Models]
    G --> H[MongoDB Atlas]

    C --> I[CORS]
    C --> J[JSON Parsing]
    C --> K[Request Logger]
    D --> L[Not Found Handler]
    E --> M[Error Handler]

    D --> N[Authentication Routes]
    D --> O[Donation Routes]
    D --> P[Health Route]
```

### Authentication flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React Page
    participant API as Axios
    participant Express as Express Route
    participant Controller as Auth Controller
    participant Model as User Model
    participant DB as MongoDB
    participant JWT as JWT Utility
    participant Context as Auth Context

    User->>UI: Submit signup or login form
    UI->>API: POST /api/auth/signup or /api/auth/login
    API->>Express: JSON HTTP request
    Express->>Controller: Call signup or login
    Controller->>Model: Query or create user
    Model->>DB: MongoDB operation
    DB-->>Model: Result
    Model-->>Controller: User document

    alt Signup
        Controller-->>API: 201 public user response
        API-->>UI: Redirect to login
    else Login
        Controller->>JWT: Create token
        JWT-->>Controller: Signed JWT
        Controller-->>API: User data and token
        API-->>Context: Store token in localStorage
        Context-->>UI: Set authenticated user
    end

    UI->>API: GET /api/auth/me
    API->>Express: Bearer token header
    Express->>JWT: Verify token
    JWT-->>Express: User ID subject
    Express->>Model: Reload current user
    Model->>DB: Find user
    DB-->>Model: Current user and role
    Model-->>Express: Public user
    Express-->>API: Current-user response
    API-->>Context: Restore user state
```

### Role authorization flow

```mermaid
flowchart TD
    A[PATCH /api/auth/users/:id/role] --> B[Authenticate middleware]
    B -->|Missing or invalid token| C[401 Unauthorized]
    B -->|Valid token| D[Reload user and role from MongoDB]
    D --> E[Authorize Administrator]
    E -->|Role is not Administrator| F[403 Forbidden]
    E -->|Role is Administrator| G[UpdateUserRole controller]
    G --> H[Update role in MongoDB]
    H --> I[200 Updated user]
```
