# Rosenlilly — Project Context

This file is the technical source of truth for the repository. Update it when architecture, persistence, API behavior, or project decisions change.

## 1. Current Project Status

Rosenlilly is a flower storefront project with two parts:

1. A React/Vite frontend that currently behaves as a client-side prototype.
2. An Express/MongoDB backend containing database infrastructure and partially developed user-authentication code.

**Verified from the repository source at the time this document was prepared:**
- Frontend source, routes, static catalogue, local storage helpers, and GitHub Pages workflow are present.
- Backend Express app, MongoDB connection, Mongoose models, seed scripts, health route, and centralized error/404 handlers are present.
- Authentication-related dependencies and files are present, but the implementation is inconsistent and must not be considered operational until repaired and tested.
- The frontend is not yet integrated with backend APIs.
- Real payment processing and production inventory management are not implemented.

## 2. Technology

### Frontend
- React 19
- Vite 8
- JavaScript / JSX
- React Router DOM
- Tailwind CSS 4
- react-hot-toast
- ESLint

### Backend
- Node.js with ES modules
- Express 4
- MongoDB + Mongoose
- dotenv, cors, helmet, morgan
- bcryptjs, jsonwebtoken, cookie-parser (dependencies are present; their integration needs verification)

## 3. Frontend Architecture

- `src/main.jsx` mounts the React application and configures `BrowserRouter` using Vite's base URL.
- `src/App.jsx` renders the route tree and toast provider.
- `src/routes/` contains route declarations and route guards.
- `src/layouts/MainLayout.jsx` provides the shared storefront shell.
- `src/pages/` contains catalogue, product, cart, checkout, authentication, profile, and order screens.
- `src/components/` contains reusable navigation, home, product, common, and authentication UI.
- `src/data/products.js` is the current static catalogue source.
- `src/utils/storage.js` contains shared browser-storage helpers and custom event dispatching.

### Frontend persistence

The current prototype stores shopper data in browser `localStorage`, including:
- `users`
- `currentUser`
- `cart_<userId>`
- `wishlist_<userId>`
- `orders`

Custom events include `authChange`, `userChange`, `cartChange`, `wishlistChange`, and `ordersChange`.

This is prototype persistence only. Browser storage is not a secure identity or transaction store. In particular, locally stored passwords must not be treated as secure credentials.

### Customer-facing routes

The route documentation/source currently describes these page paths:

| Path | Purpose |
| --- | --- |
| `/` | Home |
| `/flowers` | Product catalogue |
| `/categories` | Category landing page |
| `/search?q=<query>` | Search results |
| `/product/:id` | Product details |
| `/login`, `/register`, `/forgot-password` | Local prototype account flows |
| `/cart`, `/wishlist` | Cart and wishlist |
| `/profile`, `/orders`, `/orders/:orderId` | Account and order pages |
| `/checkout`, `/order-success` | Mock checkout and confirmation |

Catalogue query parameters include `category`, `occasion`, and `offer`.

## 4. Backend Architecture

Backend entry points:
- `server/src/server.js` — connects to MongoDB, starts the HTTP server, and handles graceful shutdown.
- `server/src/app.js` — configures Express middleware and mounts API routers.
- `server/src/config/env.js` — loads environment variables and exports configuration.
- `server/src/config/database.js` — connects Mongoose and exposes database connection status.

### Middleware and utilities
- `middlewares/notFoundHandler.js`
- `middlewares/errorHandler.js`
- `middlewares/auth.middleware.js` (authentication implementation requires repair)
- `utils/ApiError.js`
- `utils/ApiResponse.js` (inspect and repair before relying on it)
- `utils/asyncHandler.js`
- `utils/cloudinary.js`
- `middlewares/multer.middleware.js`

### Models

| Model file | Purpose |
| --- | --- |
| `User.model.js` | User identity and password/auth-related fields |
| `Category.model.js` | Product category |
| `Product.model.js` | Product catalogue, price, images, stock, flags and tags |
| `Cart.model.js` | One cart per user with product quantities |
| `Wishlist.model.js` | One wishlist per user |
| `Order.model.js` | Order items, customer, delivery, pricing, payment and status |

### Seed data
- `server/src/seeds/categories.seed.js`
- `server/src/seeds/products.seed.js`
- `server/src/seeds/seed.js`

The repository documentation states that the seed runner creates 6 categories and 8 products and is intended to be idempotent. Re-run only against the intended database.

### Current API
- `GET /api/health` is mounted through the API router.
- User/auth routes are present as partial work, but are not a stable supported API yet.

## 5. Authentication Work — Current Known Inconsistencies

The following issues were visible in the repository files reviewed for this update. They are implementation blockers, not merely documentation gaps:

1. `User.model.js` defines `name`, while the user controller creates/updates `fullname` and uses token properties such as `username`/`fullname`.
2. The controller imports `asyncHandler`, `ApiError`, `User`, and `ApiResponse` with inconsistent paths/extensions and imports `Mongoose` unnecessarily.
3. The controller references refresh-token methods/secrets and password methods that do not consistently match the environment configuration or model.
4. The environment configuration exposes `JWT_SECRET` and `JWT_EXPIRES_IN`, while current auth code references `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and related expiry variables.
5. The auth middleware reads a misspelled cookie name (`acessToken`) and uses a different token secret from `config`.
6. `user.route.js` references `verifyJWT` without importing it.
7. `app.js` mounts the user router at `api/v1/users` without a leading slash.
8. `ApiResponse.js` currently contains authentication middleware code instead of a clearly defined API response class.
9. The controller returns access/refresh tokens in the JSON response as well as setting cookies; the intended security contract needs to be decided and implemented consistently.
10. Cookie options and logout clearing options must match. Production `secure` and `sameSite` behavior must be configured for the actual deployment topology.

Do not mark authentication complete until the model, controller, middleware, route wiring, environment variables, cookie behavior, and API tests all agree.

## 6. Environment Configuration

Current backend variables:

| Name | Purpose |
| --- | --- |
| `PORT` | HTTP port |
| `NODE_ENV` | Environment mode |
| `CLIENT_URL` | Allowed frontend origin |
| `MONGODB_URI` | MongoDB connection |
| `JWT_SECRET` | JWT signing secret; required by current env loader |
| `JWT_EXPIRES_IN` | JWT expiry duration |

`server/.env.example` must contain placeholders only. The actual `.env` must remain untracked. Never paste production secrets into documentation, issues, commits, or chat.

## 7. Deployment

- `.github/workflows/deploy.yml` builds and deploys the frontend to GitHub Pages.
- The workflow uses Node.js 22 and root `npm ci` / `npm run build`.
- The workflow does not deploy the backend.
- The workflow does not provision MongoDB or backend environment secrets.
- The Vite base path is configured for the GitHub Pages project subpath.

## 8. Development Commands

### Frontend (repository root)

```bash
npm install
npm run dev
npm run lint
npm run build
npm run preview
```

### Backend (`server/`)

```bash
cd server
npm install
npm run seed
npm run dev
npm start
```

Backend startup requires a valid `.env`, a strong `JWT_SECRET`, and a reachable MongoDB instance.

## 9. Project Principles

- Preserve the existing visual design unless a task explicitly requests a design change.
- Work in small, verifiable phases.
- Do not connect frontend screens to APIs until the corresponding backend endpoints are stable and tested.
- Never trust client-provided price, discount, stock, order total, role, or user identity.
- Derive authenticated user identity from a verified server-side token/session.
- Never store plaintext passwords.
- Keep secrets out of Git.
- Update `TASKS.md` whenever task status changes.
