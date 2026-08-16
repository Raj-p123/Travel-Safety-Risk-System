<<<<<<< HEAD
# Travel Safety Risk Prediction System

Production-ready web application for centralized travel safety intelligence, built phase by phase.

## Tech Stack

- Frontend: React.js, HTML5, CSS3, JavaScript, Bootstrap 5
- Backend: Node.js, Express.js
- Database: MongoDB Atlas, Mongoose ODM
- Authentication: JWT, bcrypt
- Deployment: Vercel for frontend, Render for backend
- Version Control: Git

## Phase 1 Scope

This phase includes:

- Complete folder structure
- React project initialization
- Express project initialization
- MongoDB Atlas connection setup
- Required package lists
- Environment variable examples
- Git initialization
- Folder explanation

Dashboards, travel risk workflows, alerts, notifications, and admin features are intentionally not implemented yet.

## Folder Structure

```text
travel-safety-risk-system
├── client
│   ├── src
│   │   ├── assets
│   │   ├── components
│   │   ├── context
│   │   ├── hooks
│   │   ├── layouts
│   │   ├── pages
│   │   └── services
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server
│   ├── config
│   ├── controllers
│   ├── middleware
│   ├── models
│   ├── routes
│   ├── services
│   ├── utils
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs
├── .gitignore
├── package.json
└── README.md
```

## Required npm Commands

Install root tooling:

```bash
npm install
```

Install all client and server dependencies:

```bash
npm run install:all
```

Run frontend only:

```bash
npm run dev:client
```

Run backend only:

```bash
npm run dev:server
```

Run frontend and backend together:

```bash
npm run dev
```

## Manual Initialization Commands

These are the equivalent initialization commands used for the project setup:

```bash
npm create vite@latest client -- --template react
cd client
npm install bootstrap react-router-dom axios
```

```bash
mkdir server
cd server
npm init -y
npm install express mongoose dotenv cors helmet morgan bcrypt jsonwebtoken nodemailer
npm install --save-dev nodemon
```

## Environment Setup

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/travelSafetyDB
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace_with_a_strong_secret_in_later_auth_phase
JWT_EXPIRES_IN=7d
```

Create `client/.env` from `client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## MongoDB Setup

The current development setup uses MongoDB Community Server on localhost:

```env
MONGO_URI=mongodb://localhost:27017/travelSafetyDB
```

The backend uses `server/config/db.js` to connect through Mongoose when `server/server.js` starts.

## Git Initialization

```bash
git init
git add .
git commit -m "Initialize phase 1 project structure"
```

## Folder Explanation

- `client/src/components`: Reusable UI components.
- `client/src/pages`: Route-level React pages.
- `client/src/services`: API clients and frontend service helpers.
- `client/src/hooks`: Reusable React hooks.
- `client/src/context`: React context providers.
- `client/src/layouts`: Shared page layouts.
- `client/src/assets`: Static frontend assets.
- `server/config`: Database and server configuration.
- `server/controllers`: Request handlers for MVC modules.
- `server/middleware`: Express middleware.
- `server/models`: Mongoose schemas and models.
- `server/routes`: Express route definitions.
- `server/services`: Business logic and integrations.
- `server/utils`: Shared backend utilities.
- `docs`: Architecture notes, setup guides, and future documentation.

## Deployment Notes

- Deploy `client` to Vercel.
- Deploy `server` to Render.
- Configure environment variables separately in each deployment provider.

## Phase 2 Authentication

Authentication is implemented with Mongoose, bcrypt, JWT, and httpOnly cookies.

### Backend Auth Files

- `server/models/User.js`: Defines the `users` collection with `name`, `email`, `password`, `role`, `createdAt`, and `updatedAt`. Passwords are hashed before save.
- `server/services/authService.js`: Contains reusable authentication business logic for registering, logging in, and loading users.
- `server/controllers/authController.js`: Handles HTTP requests for register, login, logout, and current user.
- `server/routes/authRoutes.js`: Defines `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me`.
- `server/middleware/authMiddleware.js`: Protects routes with JWT verification from an httpOnly cookie or bearer token.
- `server/middleware/validateRequest.js`: Converts express-validator results into consistent API errors.
- `server/utils/generateToken.js`: Signs JWT tokens using `JWT_SECRET`.
- `server/utils/asyncHandler.js`: Passes async controller errors to Express error middleware.
- `server/utils/appError.js`: Standard operational error class.

### Frontend Auth Files

- `client/src/services/api.js`: Axios instance configured with `withCredentials` for secure cookie sessions.
- `client/src/services/authService.js`: Frontend API wrapper for auth endpoints.
- `client/src/context/AuthContext.jsx`: Stores the authenticated user state and exposes register, login, logout, and refresh methods.
- `client/src/components/ProtectedRoute.jsx`: Guards private routes.
- `client/src/layouts/AuthLayout.jsx`: Shared layout for login and registration screens.
- `client/src/pages/Register.jsx`: Registration page.
- `client/src/pages/Login.jsx`: Login page.
- `client/src/pages/Account.jsx`: Minimal protected account session page for testing auth only.
- `client/src/pages/Home.jsx`: Phase 2 landing screen with auth navigation.

The JWT is stored in an httpOnly cookie by the backend. The React app stores only user profile data in memory.

## Phase 3 Destination Search And Risk Dashboard

Phase 3 adds protected destination search and risk intelligence screens using mock data stored in MongoDB.

### Backend Files

- `server/models/Destination.js`: Destination records in the `destinations` collection.
- `server/models/RiskAlert.js`: General risk alerts in the `riskAlerts` collection.
- `server/models/WeatherAlert.js`: Weather alerts in the `weatherAlerts` collection.
- `server/models/HealthAlert.js`: Health advisories in the `healthAlerts` collection.
- `server/models/PoliticalAlert.js`: Political alerts in the `politicalAlerts` collection.
- `server/services/sampleDataService.js`: Seeds sample mock destinations and alerts when the database is empty.
- `server/services/destinationService.js`: Destination search and detail lookup logic.
- `server/services/riskService.js`: Aggregates risk dashboard data.
- `server/controllers/destinationController.js`: Destination API request handlers.
- `server/controllers/riskController.js`: Risk dashboard API request handler.
- `server/routes/destinationRoutes.js`: Protected destination routes.
- `server/routes/riskRoutes.js`: Protected risk routes.

### API Endpoints

```text
GET /api/destinations?search=tokyo
GET /api/destinations/:id
GET /api/risks/:destinationId
```

These endpoints require authentication.

### Frontend Files

- `client/src/pages/DestinationSearch.jsx`: Search page with loading, empty, and error states.
- `client/src/pages/DestinationDetails.jsx`: Destination summary and risk score page.
- `client/src/pages/RiskDashboard.jsx`: Weather, health, political, and general risk alert dashboard.
- `client/src/services/destinationService.js`: API wrapper for destination and risk endpoints.
- `client/src/components/AppNavbar.jsx`: Authenticated app navigation.
- `client/src/components/RiskBadge.jsx`: Reusable risk level badge.
- `client/src/layouts/AppLayout.jsx`: Shared layout for protected app pages.

External weather, news, and health advisory APIs are intentionally deferred to the next phase.

## Phase 4 Dashboard Backend Integration

Phase 4 connects the premium dashboard UI to protected backend APIs and MongoDB data.

### Collections

- `users`: Authenticated users and profile metadata.
- `destinations`: Destination risk, image, weather, and popularity data.
- `recentSearches`: Per-user destination search history.
- `travelTips`: Active travel safety tips shown on the dashboard.

### Backend Files

- `server/models/RecentSearch.js`: Stores recent destination searches by user.
- `server/models/TravelTip.js`: Stores dashboard travel tips.
- `server/services/dashboardService.js`: Aggregates statistics, recent searches, popular destinations, travel tips, and profile data.
- `server/controllers/dashboardController.js`: Dashboard API handlers.
- `server/routes/dashboardRoutes.js`: Protected dashboard API routes.

### Dashboard API Endpoints

```text
GET /api/dashboard/overview
GET /api/dashboard/statistics
GET /api/dashboard/recent-searches
GET /api/dashboard/popular-destinations
GET /api/dashboard/travel-tip
GET /api/dashboard/profile
```

All dashboard endpoints require authentication.

### Frontend Files

- `client/src/services/dashboardService.js`: Axios API calls for dashboard data.
- `client/src/context/DashboardContext.jsx`: Shared dashboard state, loading state, and error state.
- `client/src/pages/Account.jsx`: Dashboard UI connected to live backend data.

Destination searches and destination detail views now create recent-search records for the logged-in user.
=======
# Travel-Safety-Risk-System
>>>>>>> 1973e7a122ba7b464528a4b053403471936ad0bc
