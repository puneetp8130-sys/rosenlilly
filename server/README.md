# Rosenlilly Backend

Express/MongoDB API for the Rosenlilly flower e-commerce application.

> **Status:** Customer authentication, catalogue, cart, wishlist, order,
> and admin API routes are implemented. The latest developer-reported
> backend automated test run passed 11 tests with 0 failures. Real
> MongoDB runtime verification, full browser end-to-end testing,
> payment-provider integration, and production deployment remain
> separate tasks.

## Stack

-   Node.js with ES modules
-   Express 4
-   MongoDB and Mongoose
-   bcryptjs and jsonwebtoken
-   cookie-parser, cors, helmet, morgan, dotenv
-   Node.js built-in test runner

## Structure

``` text
server/
├── .env.example
├── package.json
├── tests/
│   ├── auth.test.js
│   ├── shop.test.js
│   └── helpers/
└── src/
    ├── app.js
    ├── server.js
    ├── config/
    ├── controllers/
    ├── middlewares/
    ├── models/
    ├── routes/
    ├── seeds/
    └── utils/
```

## Requirements

-   Node.js compatible with the repository's dependencies.
-   npm.
-   MongoDB for local runtime and seed operations.

## Install

From the repository root:

``` powershell
cd server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` and provide a unique, high-entropy `JWT_SECRET`.
Never commit `.env` or paste secret values into documentation, issues,
or chat.

## Environment variables

  ---------------------------------------------------------------------------------------------
  Variable                     Purpose                 Default / requirement
  ---------------------------- ----------------------- ----------------------------------------
  `PORT`                       Server port             `5000`

  `NODE_ENV`                   Runtime mode            `development`

  `CLIENT_URL`                 CORS frontend origin    `http://localhost:5173`

  `MONGODB_URI`                MongoDB URI             `mongodb://127.0.0.1:27017/rosenlilly`

  `JWT_SECRET`                 JWT signing secret      Required

  `JWT_EXPIRES_IN`             Access-token lifetime   `7d`

  `REFRESH_TOKEN_SECRET`       Refresh-token signing   Currently falls back to `JWT_SECRET`;
                               secret                  set a separate secret before production

  `REFRESH_TOKEN_EXPIRES_IN`   Refresh-token lifetime  `30d`
  ---------------------------------------------------------------------------------------------

The frontend origin must match `CLIENT_URL` when credentialed
cross-origin requests are used. Production cookies must be configured
for the real HTTPS deployment topology.

## Commands

``` bash
npm install
npm run dev
npm start
npm run seed
npm test
```

-   `npm run dev`: starts the API with nodemon.
-   `npm start`: starts the API with Node.
-   `npm run seed`: seeds sample categories and products; use only with
    the intended database.
-   `npm test`: runs `node --test tests/*.test.js`.

## API base paths

-   Health: `/api/health`
-   Versioned API: `/api/v1`

### Health

  Method   Path            Access
  -------- --------------- --------
  GET      `/api/health`   Public

### Authentication and users

Base path: `/api/v1/users`

  Method   Path                 Access
  -------- -------------------- -------------------------------
  POST     `/register`          Public, rate-limited
  POST     `/login`             Public, rate-limited
  POST     `/logout`            Authenticated
  POST     `/refresh-token`     Refresh session, rate-limited
  POST     `/change-password`   Authenticated
  GET      `/current-user`      Authenticated
  PATCH    `/update-account`    Authenticated

### Catalogue

  Method   Path                           Access
  -------- ------------------------------ --------
  GET      `/api/v1/categories`           Public
  GET      `/api/v1/categories/:slug`     Public
  GET      `/api/v1/products`             Public
  GET      `/api/v1/products/:idOrSlug`   Public

### Cart

Base path: `/api/v1/cart`. All routes require authentication.

  Method   Path
  -------- ---------------------
  GET      `/`
  POST     `/items`
  PATCH    `/items/:productId`
  DELETE   `/items/:productId`
  DELETE   `/`

### Wishlist

Base path: `/api/v1/wishlist`. All routes require authentication.

  Method   Path
  -------- ----------------------
  GET      `/`
  POST     `/:productId`
  DELETE   `/:productId`
  POST     `/:productId/toggle`

### Orders

Base path: `/api/v1/orders`. All routes require authentication.

  Method   Path
  -------- --------------------
  POST     `/`
  GET      `/`
  GET      `/:orderId`
  POST     `/:orderId/cancel`

### Admin

Base path: `/api/v1/admin`. All routes require authentication and the
`admin` role.

  Method   Path
  -------- ---------------------------
  POST     `/products`
  PATCH    `/products/:id`
  DELETE   `/products/:id`
  POST     `/categories`
  GET      `/orders`
  PATCH    `/orders/:orderId/status`
  GET      `/users`

## Authentication behavior

-   Passwords are hashed server-side.
-   Protected endpoints use JWT verification middleware.
-   The auth middleware supports the access-token cookie and Bearer
    authorization header.
-   The frontend API client includes credentials and attempts
    access-token refresh after eligible 401 responses.
-   Authentication endpoints are rate-limited.
-   Admin endpoints additionally check the user's role.
-   API responses must not expose password hashes or refresh-token
    secrets.

## Order and payment behavior

Order creation calculates pricing on the server and validates/reserves
stock. Order ownership is enforced, and cancellation restores reserved
stock where the order is eligible.

A real payment provider and trusted webhook verification are not
implemented. Do not mark an online payment as paid based only on
client-submitted data or payment-method selection. Payment completion
must follow server-side verification with the payment provider.

## Testing

Run from `server/`:

``` bash
npm test
```

Latest reported output:

``` text
tests 11
suites 2
pass 11
fail 0
```

Coverage includes registration/login/session flows, protected account
endpoints, catalogue filtering/search/sort, cart and wishlist behavior,
stock validation, order creation/cancellation/ownership, and admin
authorization.

The automated test suite should be supplemented with a real MongoDB
runtime check and a complete browser-based shopper journey.

## Local verification checklist

1.  Confirm `.env` contains valid local configuration.
2.  Start MongoDB.
3.  Run `npm run dev`.
4.  Check `GET http://localhost:5000/api/health`.
5.  Run `npm test`.
6.  Run `npm run seed` only against the intended database.
7.  Exercise register/login, product browsing, cart, wishlist, order
    creation, cancellation, and admin permissions through the
    frontend/API.

## Security checklist

-   Keep `.env` out of version control.
-   Use distinct high-entropy access and refresh secrets in production.
-   Use HTTPS and deployment-appropriate secure cookie attributes.
-   Restrict CORS to the intended frontend origin.
-   Never store plaintext passwords.
-   Never trust client-submitted user IDs, roles, prices, discounts,
    stock, or order totals.
-   Verify payment provider events server-side before changing payment
    status.
-   Add monitoring, backups, and operational recovery before production.
