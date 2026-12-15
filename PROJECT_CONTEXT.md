# Rosenlilly --- Project Context

This document is the technical source of truth for the current
repository architecture, runtime assumptions, API surface, and known
limitations. Update it whenever implementation or project decisions
change.

## 1. Current status

Rosenlilly is a full-stack flower e-commerce project.

-   The React/Vite storefront consumes the Express API for
    authentication, catalogue, cart, wishlist, profile, and order
    operations.
-   The Express backend uses MongoDB/Mongoose and exposes versioned
    customer and admin APIs.
-   The backend automated test command (`node --test tests/*.test.js`)
    was run by the developer and reported **11 passing tests, 0
    failures**.
-   The test result verifies the current automated test suite; it does
    not prove real MongoDB runtime behavior or full browser end-to-end
    behavior.
-   Frontend lint/build checks for the current working tree still need
    to be run and recorded.
-   Real payment-provider integration and production backend deployment
    are not complete.

## 2. Technology

### Frontend

-   React 19, Vite 8, JavaScript/JSX
-   React Router
-   Tailwind CSS 4
-   react-hot-toast
-   ESLint

### Backend

-   Node.js ES modules
-   Express 4
-   MongoDB and Mongoose
-   dotenv, cors, helmet, morgan
-   bcryptjs, jsonwebtoken, cookie-parser
-   Node.js built-in test runner

## 3. Repository structure

``` text
src/
  components/
  layouts/
  pages/
  routes/
  services/
    api.js
    shopActions.js
  data/
  utils/
server/
  src/
    config/
    controllers/
    middlewares/
    models/
    routes/
    seeds/
    utils/
  tests/
```

## 4. Frontend architecture

-   `src/main.jsx` mounts the React application and router.
-   `src/App.jsx` defines the application shell and global UI providers.
-   `src/routes/` contains route declarations and route guards.
-   `src/layouts/` contains shared page layouts.
-   `src/pages/` contains customer-facing pages.
-   `src/components/` contains reusable interface components.
-   `src/services/api.js` centralizes HTTP requests, API base URL, token
    handling, refresh retry, and API resource methods.
-   `src/services/shopActions.js` contains cart and wishlist actions
    that call the backend and synchronize browser-side UI state.
-   `src/data/` retains static catalogue data as fallback/reference
    data.
-   `src/utils/storage.js` contains browser-storage helpers and UI
    synchronization events.

### API base URL

`src/services/api.js` uses:

``` text
VITE_API_BASE_URL
```

If unset, it defaults to:

``` text
http://localhost:5000/api/v1
```

Set this variable in the frontend environment for a deployed backend. Do
not put secrets in Vite variables; Vite variables are exposed to the
browser.

### Client token behavior

The API client stores the access token in `sessionStorage` under
`rosenlilly_access_token`, sends it as a Bearer token, includes cookies
with requests, and attempts a refresh request after eligible 401
responses. The refresh request is sent to `/users/refresh-token`.

Do not store passwords or refresh tokens in browser storage. Keep
authentication changes consistent between the API client, backend token
issuance, cookie configuration, and logout behavior.

## 5. Customer-facing routes

The storefront includes the following documented page areas; confirm
exact route definitions in `src/routes/` when changing navigation:

  Path                            Purpose
  ------------------------------- -----------------------------
  `/`                             Home
  `/flowers`                      Product catalogue
  `/categories`                   Category landing page
  `/search?q=<query>`             Search
  `/product/:id`                  Product details
  `/login`, `/register`           Authentication
  `/cart`, `/wishlist`            Shopping
  `/profile`                      Account details
  `/orders`, `/orders/:orderId`   Order history/details
  `/checkout`, `/order-success`   Checkout/order confirmation

## 6. Backend architecture

-   `server/src/server.js` loads configuration, connects to MongoDB,
    starts the HTTP server, and handles shutdown.
-   `server/src/app.js` configures Helmet, CORS, Morgan, cookie parsing,
    body parsing, API routers, 404 handling, and centralized error
    handling.
-   `server/src/config/env.js` loads environment variables and exports
    the backend configuration.
-   `server/src/config/database.js` owns the Mongoose connection.

### Middleware and utilities

The backend includes authentication/role middleware, rate limiting,
centralized not-found/error handling, API error/response helpers, async
handler utilities, and upload-related middleware/utilities.

### Models

  -----------------------------------------------------------------------
  Model                               Purpose
  ----------------------------------- -----------------------------------
  User                                Customer/admin identity, password
                                      and token-related fields

  Category                            Product categories

  Product                             Product data, pricing, stock,
                                      images and catalogue metadata

  Cart                                User-owned cart and item quantities

  Wishlist                            User-owned saved products

  Order                               Order items, customer, delivery,
                                      pricing, payment and status history
  -----------------------------------------------------------------------

### Seed data

Seed scripts are located in `server/src/seeds/`. Run them only against
the intended MongoDB database:

``` bash
cd server
npm run seed
```

## 7. API route map

Health endpoint: - `GET /api/health`

User routes (`/api/v1/users`): - `POST /register` - `POST /login` -
`POST /logout` (authenticated) - `POST /refresh-token` -
`POST /change-password` (authenticated) - `GET /current-user`
(authenticated) - `PATCH /update-account` (authenticated)

Catalogue: - `GET /api/v1/categories` - `GET /api/v1/categories/:slug` -
`GET /api/v1/products` - `GET /api/v1/products/:idOrSlug`

Cart (`/api/v1/cart`, authenticated): - `GET /` - `POST /items` -
`PATCH /items/:productId` - `DELETE /items/:productId` - `DELETE /`

Wishlist (`/api/v1/wishlist`, authenticated): - `GET /` -
`POST /:productId` - `DELETE /:productId` - `POST /:productId/toggle`

Orders (`/api/v1/orders`, authenticated): - `POST /` - `GET /` -
`GET /:orderId` - `POST /:orderId/cancel`

Admin (`/api/v1/admin`, authenticated and `admin` role): -
`POST /products` - `PATCH /products/:id` - `DELETE /products/:id` -
`POST /categories` - `GET /orders` - `PATCH /orders/:orderId/status` -
`GET /users`

## 8. Authentication and security contract

-   Registration and login are rate-limited.
-   Password hashing and password comparison are handled by backend
    authentication code.
-   Protected routes use `verifyJWT`; admin routes additionally use
    `requireRole('admin')`.
-   The auth middleware accepts the configured access-token cookie and
    Bearer authorization header.
-   The frontend includes credentials and can request access-token
    refresh.
-   API responses must not expose password hashes or refresh-token
    secrets.
-   User-owned cart, wishlist, and order access must be scoped to the
    authenticated user.
-   Never trust client-provided identity, role, price, discount, stock,
    or order total.

### Environment variables

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `PORT`                              HTTP port; defaults to `5000`

  `NODE_ENV`                          Runtime mode; defaults to
                                      `development`

  `CLIENT_URL`                        CORS-allowed frontend origin

  `MONGODB_URI`                       MongoDB connection string

  `JWT_SECRET`                        Required JWT signing secret

  `JWT_EXPIRES_IN`                    Access-token lifetime; defaults to
                                      `7d`

  `REFRESH_TOKEN_SECRET`              Refresh-token signing secret;
                                      current code falls back to
                                      `JWT_SECRET` if omitted

  `REFRESH_TOKEN_EXPIRES_IN`          Refresh-token lifetime; defaults to
                                      `30d`
  -----------------------------------------------------------------------

**Production requirement:** configure a separate high-entropy
`REFRESH_TOKEN_SECRET`, use HTTPS, set cookie attributes for the
deployment topology, restrict CORS to the real frontend origin, and
rotate secrets through the hosting provider's secret manager. Never
commit `.env`.

## 9. Orders, inventory, and payments

The order API is implemented with server-side price calculation, stock
validation/reservation, ownership enforcement, cancellation, and stock
restoration as covered by the current automated tests.

A real payment provider and verified payment webhook flow are not
complete. Do not treat a client-selected payment method or client
response as proof of successful payment. Payment status must only become
paid/completed after trusted server-side provider verification. Review
`server/src/controllers/order.controller.js` before enabling non-COD
payment in a public deployment.

Delivery-area/date/slot validation is also still a planned feature.

## 10. Testing and verification

### Backend

From `server/`:

``` bash
npm install
npm test
npm run dev
```

Latest reported automated test output:

``` text
tests 11
suites 2
pass 11
fail 0
```

The tests cover authentication, catalogue, cart, wishlist, order
creation/cancellation, ownership, stock validation, and admin
authorization. Re-run after backend changes. Also verify against a real
MongoDB database; an automated test environment is not equivalent to a
production database.

### Frontend

From repository root:

``` bash
npm install
npm run lint
npm run build
```

These current checks are pending confirmation for the latest working
tree.

### Manual end-to-end checklist

1.  Start MongoDB and backend; check `GET /api/health`.
2.  Register and log in.
3.  Refresh the browser and verify the session behavior.
4.  Browse/search/filter products and open product details.
5.  Add, update, remove, and clear cart items.
6.  Add and remove wishlist items.
7.  Create an order and verify server-calculated totals.
8.  Confirm users cannot read another user's order.
9.  Cancel an eligible order and verify stock restoration.
10. Confirm customer accounts cannot access admin endpoints.
11. Verify admin product/category/order/customer operations with an
    admin account.

## 11. Deployment

The repository's GitHub Actions workflow deploys the frontend to GitHub
Pages. It does not deploy the Express API or provision MongoDB.

Production deployment requires: - Backend hosting and process
configuration. - Production MongoDB and backup policy. - Separate
production access/refresh secrets. - Correct CORS and cookie settings. -
Frontend `VITE_API_BASE_URL` set to the deployed API. - HTTPS,
monitoring, logs, and recovery procedures. - Payment provider and
webhook verification before accepting online payments.

## 12. Engineering principles

-   Preserve the current visual design unless a task asks for a design
    change.
-   Make small changes and run relevant checks after each phase.
-   Keep API contracts and frontend services synchronized.
-   Enforce ownership and role checks on the server.
-   Calculate prices and validate stock on the server.
-   Never store plaintext passwords or commit secrets.
-   Update `TASKS.md` whenever implementation or verification status
    changes.
