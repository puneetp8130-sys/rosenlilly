# Rosenlilly — Master Task Tracker

Keep this tracker aligned with the code. `[x]` means implemented and verified; `[~]` means work exists but is incomplete or not yet verified; `[ ]` means not started.

## Current Status Snapshot

- [x] React/Vite storefront foundation.
- [x] Local prototype shopping journey (catalogue, cart, wishlist, mock checkout/orders).
- [x] Express server foundation and MongoDB connection layer.
- [x] Mongoose models and category/product seed system.
- [x] Health endpoint and centralized 404/error middleware.
- [x] Backend authentication: repaired, standardized, and verified with automated API tests.
- [x] Frontend-to-backend integration (auth, catalogue, cart, wishlist, orders, profile).
- [ ] Production payment, inventory, and deployment of backend.

## Frontend — Existing Prototype & Integration

- [x] Build React/Vite storefront and shared layout.
- [x] Add static eight-product catalogue (retained as offline fallback).
- [x] Add catalogue search, sorting, category/occasion/offer filters.
- [x] Add registration/login/logout and profile flows.
- [x] Add cart and wishlist.
- [x] Add checkout, order creation, order history and details.
- [x] Add route guards for account/order pages.
- [x] Add shared browser storage helpers and custom events.
- [x] Migrate catalogue and shopper data to backend APIs (`src/services/api.js`, `src/services/shopActions.js`).
- [x] Replace local prototype authentication with server-backed authentication.
- [x] Remove unsafe local password persistence (`users` localStorage collection removed).

## Backend — Foundation

- [x] Add Express application and server entry point.
- [x] Add environment configuration loader.
- [x] Add MongoDB/Mongoose connection.
- [x] Add User, Category, Product, Cart, Wishlist, and Order models.
- [x] Add category and product seed scripts.
- [x] Add `/api/health`.
- [x] Add centralized 404 and error handling (including ValidationError, CastError, duplicate key).
- [x] Add request validation and sanitization in controllers.
- [x] Add automated backend test framework (`node --test`) and API tests.

## Backend — Authentication

- [x] Add authentication dependencies (`bcryptjs`, `jsonwebtoken`, `cookie-parser`).
- [x] Add JWT environment variable template and required-secret check.
- [x] Reconcile User schema fields with controller payloads (`name`, `email`, `phone`, `role`).
- [x] Reconcile password hashing/comparison methods with controller usage.
- [x] Standardize token secret and expiry configuration (`config.jwtSecret`, `config.refreshTokenSecret`).
- [x] Repair authentication middleware cookie/header parsing (`accessToken` + `Bearer` token).
- [x] Repair controller imports and `ApiResponse` utility.
- [x] Repair user route middleware imports and app route mounting (`/api/v1/users`).
- [x] Implement registration with server-side validation and duplicate handling.
- [x] Implement login with secure cookie/session behavior.
- [x] Implement logout and token/session invalidation.
- [x] Implement current-user endpoint.
- [x] Add protected-route and role checks (`verifyJWT`, `requireRole`).
- [x] Add authentication rate limiting (`rateLimiter.middleware.js`).
- [ ] Add password recovery/account verification only after email/OTP infrastructure is configured.
- [x] Add tests for register, login, logout, invalid credentials, token refresh, and protected endpoints.
- [x] Verify no password or token leaks in API responses/logs.

## Catalogue and Shopping APIs

- [x] Add product list/detail APIs (`/api/v1/products`, `/api/v1/products/:idOrSlug`).
- [x] Add category APIs (`/api/v1/categories`, `/api/v1/categories/:slug`).
- [x] Add server-side search, filtering, sorting, and pagination.
- [x] Add cart read/create/update/delete APIs (`/api/v1/cart`).
- [x] Add wishlist APIs (`/api/v1/wishlist`).
- [x] Enforce authenticated ownership for cart, wishlist, and orders.
- [x] Validate product availability and quantity on the server.

## Orders, Inventory and Payments

- [x] Add server-side order creation and order history (`/api/v1/orders`).
- [x] Calculate all prices, discounts, delivery charges, and totals on the server.
- [x] Add atomic inventory reservation, stock validation, and rollback on failure.
- [x] Define order lifecycle and status history (`statusHistory` on `Order.model.js`).
- [ ] Integrate a payment provider only after server-side order validation.
- [ ] Verify payment webhooks and prevent duplicate processing.
- [x] Add order cancellation with stock restoration (`/api/v1/orders/:orderId/cancel`).
- [ ] Add delivery-area, date, and slot validation.

## Admin

- [x] Define admin roles and permissions (`role: 'admin'`, `requireRole('admin')`).
- [x] Add admin-only route protection (`/api/v1/admin/*`).
- [x] Add product/category management APIs.
- [x] Add order management and status updates APIs.
- [x] Add customer listing API (`/api/v1/admin/users`).
- [ ] Add inventory, coupon, delivery and reporting UI tools.
- [ ] Add admin audit logs.

## Quality and Testing

- [ ] Add frontend unit/component tests.
- [x] Add backend API integration tests (`server/tests/*.test.js`).
- [ ] Add end-to-end tests for the shopper journey.
- [x] Add authorization and ownership tests.
- [ ] Add accessibility and responsive-layout checks.
- [x] Add API validation, error, and security tests.
- [x] Keep `npm run lint` and `npm run build` passing.

## Deployment and Operations

- [x] Configure GitHub Pages workflow for frontend deployment.
- [ ] Choose and configure backend hosting.
- [ ] Configure production MongoDB.
- [ ] Configure production secrets and CORS.
- [ ] Configure frontend API base URL (`VITE_API_BASE_URL`).
- [ ] Add CI checks for lint, build, and tests.
- [ ] Add staging environment.
- [ ] Add monitoring, logging, backups, and recovery plan.
- [ ] Configure custom domain and HTTPS where required.

## Documentation

- [x] Root README covers project overview and setup.
- [x] Maintain `PROJECT_CONTEXT.md` as technical source of truth.
- [x] Maintain this task tracker.
- [x] Backend README documents current backend setup and known limitations.
- [ ] Document stable API endpoints after implementation.
- [ ] Document authentication/session architecture after tests pass.
- [ ] Document admin permissions and order/payment lifecycle.
- [ ] Document production deployment after backend hosting is configured.

## Definition of Done

- [x] Feature is implemented and verified.
- [x] Relevant automated tests are added and passing.
- [x] Authorization and ownership checks are enforced where applicable.
- [x] Loading, empty, error, and success states are handled.
- [x] `npm run lint` and `npm run build` pass.
- [x] Backend checks pass where backend code changed.
- [x] Documentation and this tracker are updated.
- [x] No secrets or sensitive data are committed.
