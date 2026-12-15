# Rosenlilly 🌸

Rosenlilly is a full-stack flower e-commerce application with a
React/Vite storefront and an Express/MongoDB API.

> **Project status:** Core storefront and backend shopping APIs are
> implemented. The backend automated test suite currently passes (11
> tests). Frontend lint/build results and a complete real-MongoDB
> end-to-end run still need to be confirmed. Real payment processing and
> production backend deployment are not complete.

## Features

### Customer storefront

-   Browse products and categories.
-   Search, filter, sort, and view product details.
-   Register, log in, log out, and manage account details.
-   Browse and manage a server-backed cart and wishlist.
-   Create orders, view order history/details, and request cancellation.
-   Responsive React interface with client-side routing and toast
    notifications.

### Backend

-   Express API with MongoDB/Mongoose.
-   Password hashing and JWT-based authentication.
-   Access-token authentication through Bearer headers and cookies;
    refresh-token endpoint.
-   Product/category listing and product search/filter/sort.
-   Authenticated cart and wishlist operations.
-   Server-side order pricing and stock validation/reservation.
-   Order cancellation and stock restoration.
-   Admin-only product/category/order/customer management APIs.
-   Centralized error handling, request security middleware, and
    automated API tests.

## Technology

  Area              Technology
  ----------------- ---------------------------------------
  Frontend          React 19, Vite 8, JavaScript/JSX
  Routing           React Router
  Styling           Tailwind CSS 4
  Notifications     react-hot-toast
  Static checks     ESLint
  Backend           Node.js, Express 4, ES modules
  Database          MongoDB, Mongoose
  Authentication    bcryptjs, jsonwebtoken, cookie-parser
  Backend testing   Node.js built-in test runner

## Repository layout

``` text
rosenlilly/
├── .github/workflows/       # Frontend deployment workflow
├── public/
├── src/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   ├── services/            # API client and shopping actions
│   ├── data/                # Static fallback catalogue data
│   └── utils/                # Browser storage helpers
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seeds/
│   │   └── utils/
│   └── tests/
├── README.md
├── PROJECT_CONTEXT.md
└── TASKS.md
```

## Requirements

-   Node.js version compatible with Vite 8 (use Node.js 22 or the
    version specified by the deployment workflow).
-   npm.
-   MongoDB for local backend runtime and seed operations.

## Frontend setup

Run from the repository root:

``` bash
npm install
npm run dev
```

Available scripts:

``` bash
npm run lint
npm run build
npm run preview
```

The Vite development server normally runs at `http://localhost:5173`.

Configure the API origin with `VITE_API_BASE_URL`. The frontend defaults
to:

``` text
http://localhost:5000/api/v1
```

For a deployed frontend, set `VITE_API_BASE_URL` to the deployed
backend's `/api/v1` base URL before building.

## Backend setup

``` powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and provide a strong, unique `JWT_SECRET`. Keep
`.env` private and untracked.

  ---------------------------------------------------------------------------------------------
  Variable                     Purpose                 Default / requirement
  ---------------------------- ----------------------- ----------------------------------------
  `PORT`                       HTTP port               `5000`

  `NODE_ENV`                   Runtime mode            `development`

  `CLIENT_URL`                 Allowed frontend origin `http://localhost:5173`

  `MONGODB_URI`                MongoDB connection      `mongodb://127.0.0.1:27017/rosenlilly`

  `JWT_SECRET`                 Access-token signing    Required
                               secret                  

  `JWT_EXPIRES_IN`             Access-token lifetime   `7d`

  `REFRESH_TOKEN_SECRET`       Refresh-token signing   Currently falls back to `JWT_SECRET`;
                               secret                  configure a separate strong secret
                                                       before production

  `REFRESH_TOKEN_EXPIRES_IN`   Refresh-token lifetime  `30d`
  ---------------------------------------------------------------------------------------------

Start the backend:

``` bash
npm run dev
```

Other backend commands:

``` bash
npm start
npm run seed
npm test
```

Run `npm run seed` only after confirming that `MONGODB_URI` points to
the intended database. The seed runner is designed to seed the project's
sample categories and products.

## API overview

All versioned endpoints use the `/api/v1` prefix, except the health
endpoint.

  ------------------------------------------------------------------------------------------------------
  Method            Endpoint                                 Access            Purpose
  ----------------- ---------------------------------------- ----------------- -------------------------
  GET               `/api/health`                            Public            API/database health

  POST              `/api/v1/users/register`                 Public,           Register
                                                             rate-limited      

  POST              `/api/v1/users/login`                    Public,           Login
                                                             rate-limited      

  POST              `/api/v1/users/refresh-token`            Refresh session,  Refresh access token
                                                             rate-limited      

  POST              `/api/v1/users/logout`                   Authenticated     Logout

  GET               `/api/v1/users/current-user`             Authenticated     Current user

  PATCH             `/api/v1/users/update-account`           Authenticated     Update account

  POST              `/api/v1/users/change-password`          Authenticated     Change password

  GET               `/api/v1/categories`                     Public            List categories

  GET               `/api/v1/categories/:slug`               Public            Category details

  GET               `/api/v1/products`                       Public            List/search/filter/sort
                                                                               products

  GET               `/api/v1/products/:idOrSlug`             Public            Product details

  GET               `/api/v1/cart`                           Authenticated     Read cart

  POST              `/api/v1/cart/items`                     Authenticated     Add cart item

  PATCH             `/api/v1/cart/items/:productId`          Authenticated     Update quantity

  DELETE            `/api/v1/cart/items/:productId`          Authenticated     Remove item

  DELETE            `/api/v1/cart`                           Authenticated     Clear cart

  GET               `/api/v1/wishlist`                       Authenticated     Read wishlist

  POST              `/api/v1/wishlist/:productId`            Authenticated     Add wishlist item

  DELETE            `/api/v1/wishlist/:productId`            Authenticated     Remove wishlist item

  POST              `/api/v1/wishlist/:productId/toggle`     Authenticated     Toggle wishlist item

  POST              `/api/v1/orders`                         Authenticated     Create order

  GET               `/api/v1/orders`                         Authenticated     List own orders

  GET               `/api/v1/orders/:orderId`                Authenticated     Read own order

  POST              `/api/v1/orders/:orderId/cancel`         Authenticated     Cancel eligible order

  POST              `/api/v1/admin/products`                 Admin             Create product

  PATCH             `/api/v1/admin/products/:id`             Admin             Update product

  DELETE            `/api/v1/admin/products/:id`             Admin             Delete product

  POST              `/api/v1/admin/categories`               Admin             Create category

  GET               `/api/v1/admin/orders`                   Admin             List orders

  PATCH             `/api/v1/admin/orders/:orderId/status`   Admin             Update order status

  GET               `/api/v1/admin/users`                    Admin             List customers
  ------------------------------------------------------------------------------------------------------

Product listing supports query-based search/filter/sort/pagination.
Check the relevant controller for accepted query parameter names and
allowed values.

## Authentication and security notes

-   Passwords are hashed on the server; plaintext passwords must never
    be stored in browser storage.
-   Protected APIs require a verified access token.
-   The frontend sends credentials and can retry a request after
    attempting token refresh.
-   Cart, wishlist, and order ownership are enforced on the server.
-   The server calculates order totals and validates product
    availability rather than trusting client totals.
-   Admin routes require an authenticated user with the `admin` role.
-   Configure a separate `REFRESH_TOKEN_SECRET` before production; do
    not rely on the development fallback to `JWT_SECRET`.
-   Configure secure cookie attributes and CORS for the actual deployed
    frontend/backend origins.
-   Never commit `.env`, private keys, database credentials, or real
    tokens.

## Testing and verification

Backend tests (from `server/`):

``` bash
npm test
```

Latest user-reported result: **11 tests passed, 0 failed**. These tests
cover authentication, catalogue, cart, wishlist, orders, ownership,
stock validation, and admin authorization. This is not a substitute for
testing against a real MongoDB instance or testing the complete browser
journey.

Frontend checks (from repository root):

``` bash
npm run lint
npm run build
```

Also manually verify the health endpoint at
`http://localhost:5000/api/health` while the backend and MongoDB are
running.

## Known work remaining

-   Run and record current frontend lint/build results.
-   Verify runtime behavior against a real MongoDB database.
-   Fix and verify any outstanding frontend request/effect issues found
    during review.
-   Review order payment-state handling; no payment provider/webhook
    integration is documented as complete.
-   Add automated end-to-end tests and accessibility/responsive checks.
-   Build/verify the admin dashboard UI.
-   Configure and deploy the backend, production database, environment
    secrets, CORS, and frontend API URL.
-   Add monitoring, backups, and operational recovery procedures.

## Deployment

The repository contains a GitHub Actions workflow for deploying the
frontend to GitHub Pages. It does not deploy the Express backend or
provision MongoDB. A production release requires separate backend
hosting, a production database, secure environment configuration, and a
frontend API URL pointing to that backend.

## Project documentation

-   [Technical architecture and decisions](PROJECT_CONTEXT.md)
-   [Master task tracker and roadmap](TASKS.md)
-   [Backend setup and API reference](server/README.md)
