# Rosenlilly 🌸

Rosenlilly is a flower e-commerce storefront project. It currently contains a React/Vite customer-facing frontend and an Express/MongoDB backend foundation. The frontend supports a local prototype shopping journey; the backend has database models, seed data, health checks, and unfinished authentication work.

> **Project status:** Frontend prototype + backend foundation. The backend authentication code currently needs fixes and runtime verification. Do not treat the backend as production-ready.

## Current Features

### Frontend
- Browse a static flower catalogue and product details.
- Search, category/occasion/offer filtering, and sorting.
- Local prototype registration/login and profile flows.
- Browser-persisted cart and wishlist.
- Mock checkout, order creation, order history, and order details.
- Responsive React UI with client-side routing and toast notifications.

### Backend foundation
- Node.js + Express API using ES modules.
- MongoDB connection through Mongoose.
- Mongoose models for User, Category, Product, Cart, Wishlist, and Order.
- Seed scripts for 6 categories and 8 products.
- Health endpoint at `GET /api/health`.
- Centralized 404 and error-handler middleware.
- Partial authentication-related files exist, but they are not yet verified as a working API.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript/JSX |
| Routing | React Router DOM |
| Styling | Tailwind CSS 4 |
| Notifications | react-hot-toast |
| Static checks | ESLint |
| Backend | Node.js, Express 4, ES modules |
| Database | MongoDB, Mongoose |
| Backend utilities | dotenv, cors, helmet, morgan |
| Auth dependencies present | bcryptjs, jsonwebtoken, cookie-parser |

## Repository Structure

```text
rosenlilly/
├── .github/workflows/deploy.yml
├── public/
├── src/                       # React frontend
│   ├── components/
│   ├── data/products.js       # Static frontend catalogue
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   └── utils/storage.js       # Browser storage helpers
├── server/                    # Express + MongoDB backend
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middlewares/
│       ├── models/
│       ├── routes/
│       ├── seeds/
│       └── utils/
├── PROJECT_CONTEXT.md
├── TASKS.md
├── package.json
└── README.md
```

## Prerequisites

- Node.js compatible with the installed Vite version (Node.js 22 is used by the GitHub Pages workflow).
- npm.
- MongoDB for backend development (local MongoDB or a configured remote connection).

## Frontend Setup

From the repository root:

```bash
npm install
npm run dev
```

Other commands:

```bash
npm run lint
npm run build
npm run preview
```

The Vite development server normally runs at `http://localhost:5173`. The GitHub Pages deployment uses the `/rosenlilly/` base path.

## Backend Setup

From the `server/` directory:

```bash
cd server
npm install
```

Create a local `.env` file from `.env.example`, then set a strong, unique `JWT_SECRET`. Generate it locally; never commit it or share it in chat. Keep `.env` out of version control.

Example local setup command (PowerShell):

```powershell
Copy-Item .env.example .env
```

Required/current environment variables:

| Variable | Purpose | Current behavior |
| --- | --- | --- |
| `PORT` | HTTP port | Defaults to `5000` |
| `NODE_ENV` | Runtime mode | Defaults to `development` |
| `CLIENT_URL` | Allowed frontend origin for CORS | Defaults to `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection string | Defaults to local `rosenlilly` database |
| `JWT_SECRET` | JWT signing secret | Required by `server/src/config/env.js` |
| `JWT_EXPIRES_IN` | JWT expiry duration | Defaults to `7d` |

Start the backend:

```bash
npm run dev
```

Seed categories and products:

```bash
npm run seed
```

The seed command is intended to be idempotent. Run it only when a MongoDB connection is available.

## Current API Surface

| Method | Endpoint | Status |
| --- | --- | --- |
| GET | `/api/health` | Implemented health check; verify database status at runtime |
| Other API routes | Not yet considered stable | Authentication/user route work is incomplete and requires repair/testing |

The `user.route.js` file contains planned register/login/logout/account endpoints, but the current backend has import, model-field, token-secret, and route-wiring inconsistencies. Do not rely on those endpoints until the relevant tasks in `TASKS.md` are completed and tested.

## Data and Persistence Boundaries

- The customer-facing frontend currently uses `localStorage` for local accounts, cart, wishlist, and mock orders.
- The frontend catalogue is currently static in `src/data/products.js`.
- MongoDB models and seed data exist in the backend, but the frontend has not been migrated to API-driven data.
- The current checkout/payment flow is a prototype. No real payment provider is integrated.
- Stock, delivery promises, and pricing must be validated on the server before production use.

## Verification

Frontend:

```bash
npm run lint
npm run build
```

Backend (from `server/`):

```bash
npm run dev
npm run seed
```

Manually verify `GET http://localhost:5000/api/health` while the server and MongoDB are running. Backend authentication and user routes need dedicated tests before being described as working.

## Deployment

The repository contains a GitHub Actions workflow that builds and deploys the **frontend** to GitHub Pages when changes are pushed to `main`. The current workflow does not deploy the Express backend or provision MongoDB.

A production release therefore still requires:
1. A backend hosting provider.
2. A production MongoDB database.
3. Secure production environment variables.
4. Frontend API configuration and CORS alignment.
5. A production-safe authentication/session design.
6. Automated tests and end-to-end verification.

## Documentation

- [Project context and architecture](PROJECT_CONTEXT.md)
- [Master task tracker and roadmap](TASKS.md)
- [Backend setup and API notes](server/README.md)
