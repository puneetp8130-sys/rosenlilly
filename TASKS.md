# Rosenlilly — Master Task Tracker

Keep this tracker aligned with the code. `[x]` means implemented and verified; `[~]` means work exists but is incomplete or not yet verified; `[ ]` means not started.

## Current Status Snapshot

- [x] React/Vite storefront foundation.
- [x] Local prototype shopping journey (catalogue, cart, wishlist, mock checkout/orders).
- [x] Express server foundation and MongoDB connection layer.
- [x] Mongoose models and category/product seed system.
- [x] Health endpoint and centralized 404/error middleware.
- [~] Backend authentication: files and dependencies exist, but implementation has blocking inconsistencies and is not verified.
- [ ] Frontend-to-backend integration.
- [ ] Production payment, inventory, and deployment of backend.

## Frontend — Existing Prototype

- [x] Build React/Vite storefront and shared layout.
- [x] Add static eight-product catalogue.
- [x] Add catalogue search, sorting, category/occasion/offer filters.
- [x] Add local prototype registration/login/logout and profile flows.
- [x] Add local cart and wishlist.
- [x] Add mock checkout, order creation, order history and details.
- [x] Add route guards for account/order pages.
- [x] Add shared browser storage helpers and custom events.
- [ ] Migrate catalogue and shopper data to backend APIs.
- [ ] Replace local prototype authentication with server-backed authentication.
- [ ] Remove unsafe local password persistence when backend auth is integrated.

## Backend — Foundation

- [x] Add Express application and server entry point.
- [x] Add environment configuration loader.
- [x] Add MongoDB/Mongoose connection.
- [x] Add User, Category, Product, Cart, Wishlist, and Order models.
- [x] Add category and product seed scripts.
- [x] Add `/api/health`.
- [x] Add centralized 404 and error handling.
- [ ] Add request validation and sanitization.
- [ ] Add automated backend test framework and API tests.

## Backend — Authentication (IN PROGRESS)

- [x] Add authentication dependencies (`bcryptjs`, `jsonwebtoken`, `cookie-parser`).
- [x] Add JWT environment variable template and required-secret check.
- [~] Reconcile User schema fields with controller payloads (`name` vs `fullname`, etc.).
- [~] Reconcile password hashing/comparison methods with controller usage.
- [~] Standardize token secret and expiry configuration.
- [~] Repair authentication middleware cookie/header parsing.
- [~] Repair controller imports and response utility.
- [~] Repair user route middleware imports and app route mounting.
- [ ] Implement registration with server-side validation and duplicate handling.
- [ ] Implement login with secure cookie/session behavior.
- [ ] Implement logout and token/session invalidation.
- [ ] Implement current-user endpoint.
- [ ] Add protected-route and role checks.
- [ ] Add authentication rate limiting.
- [ ] Add password recovery/account verification only after the base auth flow is secure.
- [ ] Add tests for register, login, logout, invalid credentials, expired tokens, and protected endpoints.
- [ ] Verify no password or token leaks in API responses/logs.

## Catalogue and Shopping APIs

- [ ] Add product list/detail APIs.
- [ ] Add category APIs.
- [ ] Add server-side search, filtering, sorting, and pagination.
- [ ] Add cart read/create/update/delete APIs.
- [ ] Add wishlist APIs.
- [ ] Enforce authenticated ownership for cart, wishlist, and orders.
- [ ] Validate product availability and quantity on the server.

## Orders, Inventory and Payments

- [ ] Add server-side order creation and order history.
- [ ] Calculate all prices, discounts, delivery charges, and totals on the server.
- [ ] Add inventory reservation and stock validation.
- [ ] Define order lifecycle and status history.
- [ ] Integrate a payment provider only after server-side order validation.
- [ ] Verify payment webhooks and prevent duplicate processing.
- [ ] Add cancellation/refund handling where supported.
- [ ] Add delivery-area, date, and slot validation.

## Admin

- [ ] Define admin roles and permissions.
- [ ] Add admin-only route protection.
- [ ] Add product/category management.
- [ ] Add order management and status updates.
- [ ] Add customer management.
- [ ] Add inventory, coupon, delivery and reporting tools.
- [ ] Add admin audit logs.

## Quality and Testing

- [ ] Add frontend unit/component tests.
- [ ] Add backend unit and integration tests.
- [ ] Add end-to-end tests for the shopper journey.
- [ ] Add authorization and ownership tests.
- [ ] Add accessibility and responsive-layout checks.
- [ ] Add API validation, error, and security tests.
- [ ] Keep `npm run lint` and `npm run build` passing.

## Deployment and Operations

- [x] Configure GitHub Pages workflow for frontend deployment.
- [ ] Choose and configure backend hosting.
- [ ] Configure production MongoDB.
- [ ] Configure production secrets and CORS.
- [ ] Configure frontend API base URL.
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

- [ ] Feature is implemented and manually verified.
- [ ] Relevant automated tests are added and passing.
- [ ] Authorization and ownership checks are enforced where applicable.
- [ ] Loading, empty, error, and success states are handled.
- [ ] `npm run lint` and `npm run build` pass.
- [ ] Backend checks pass where backend code changed.
- [ ] Documentation and this tracker are updated.
- [ ] No secrets or sensitive data are committed.
