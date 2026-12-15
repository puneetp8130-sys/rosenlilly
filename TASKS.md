# Rosenlilly --- Master Task Tracker

Status meanings: - `[x]` Implemented and verified by the currently
available evidence. - `[~]` Implemented or partially implemented, but
verification or hardening remains. - `[ ]` Not implemented / not yet
completed.

## Current status snapshot

-   [x] React/Vite storefront and customer shopping screens.
-   [x] Express/MongoDB backend foundation and API routing.
-   [x] Backend authentication and protected routes.
-   [x] Frontend API client and integration for authentication,
    catalogue, cart, wishlist, profile, and orders.
-   [x] Backend catalogue, cart, wishlist, order, and admin APIs.
-   [x] Backend automated API tests: latest developer run reported 11
    passed, 0 failed.
-   \[\~\] Real MongoDB runtime verification and complete browser
    end-to-end testing.
-   \[\~\] Frontend lint/build verification for the latest working tree.
-   [ ] Real payment provider and verified webhook processing.
-   [ ] Backend production deployment and production operations.

## Frontend

-   [x] React/Vite storefront and shared layouts.
-   [x] Product catalogue, product details, search,
    category/occasion/offer filtering, and sorting.
-   [x] Login, registration, logout, profile, and route guards.
-   [x] Cart and wishlist customer flows.
-   [x] Checkout, order creation, order history, and order details
    screens.
-   [x] Central API client in `src/services/api.js`.
-   [x] API integration for auth, catalogue, cart, wishlist, profile,
    and orders.
-   [x] Browser-side UI state synchronization helpers.
-   [ ] Add frontend unit/component tests.
-   [ ] Add end-to-end shopper journey tests.
-   [ ] Verify loading, empty, error, and success states across all
    API-driven screens.
-   [ ] Complete accessibility and responsive-layout checks.
-   [ ] Run and record latest `npm run lint` and `npm run build`.
-   [ ] Review catalogue/search effect dependencies and eliminate
    redundant API requests where present.

## Backend foundation

-   [x] Express application and server entry point.
-   [x] Environment configuration loader.
-   [x] MongoDB/Mongoose connection layer.
-   [x] User, Category, Product, Cart, Wishlist, and Order models.
-   [x] Category/product seed scripts.
-   [x] Health endpoint.
-   [x] Centralized 404 and error handling.
-   [x] Request validation and sanitization in API handlers.
-   [x] API response/error and async-handler utilities.
-   [x] Backend automated test runner (`node --test`).

## Authentication and account APIs

-   [x] bcryptjs password hashing/comparison.
-   [x] JWT access and refresh token flow.
-   [x] Registration and login.
-   [x] Logout and refresh-token endpoint.
-   [x] Current-user endpoint.
-   [x] Account update and password change.
-   [x] JWT middleware for cookie/Bearer authentication.
-   [x] Admin role middleware.
-   [x] Authentication rate limiting.
-   [x] Automated tests for registration, duplicate details, invalid
    payload, login, protected routes, account update, password change,
    refresh, and logout.
-   [ ] Password recovery and account verification after email/OTP
    infrastructure is configured.
-   [ ] Configure a distinct mandatory refresh-token secret for
    production; current env loader falls back to `JWT_SECRET`.
-   [ ] Review production cookie settings and cross-origin session
    behavior.

## Catalogue, cart, and wishlist APIs

-   [x] Product list and detail APIs.
-   [x] Category list and detail APIs.
-   [x] Product search/filter/sort/pagination support.
-   [x] Authenticated cart read/add/update/remove/clear APIs.
-   [x] Authenticated wishlist read/add/remove/toggle APIs.
-   [x] Server-side quantity and stock validation.
-   [x] Ownership protection for shopper data.
-   [x] Automated tests for catalogue, cart, wishlist, and stock
    validation.

## Orders, inventory, and payments

-   [x] Authenticated order creation and order history.
-   [x] Server-side price and total calculation.
-   [x] Stock validation/reservation during order creation.
-   [x] Order ownership enforcement.
-   [x] Order cancellation and stock restoration.
-   [x] Order-related automated tests.
-   [ ] Review payment status transitions; never mark online payment
    paid without trusted provider verification.
-   [ ] Integrate a payment provider.
-   [ ] Implement and verify payment webhooks/idempotency.
-   [ ] Add delivery-area, date, and slot validation.
-   [ ] Add refund handling and payment reconciliation.

## Admin

-   [x] Admin role and route protection.
-   [x] Product create/update/delete APIs.
-   [x] Category creation API.
-   [x] Admin order listing and status update APIs.
-   [x] Admin customer listing API.
-   [x] Automated test for admin authorization.
-   [ ] Build and verify admin dashboard UI.
-   [ ] Add inventory, coupon, delivery, and reporting tools.
-   [ ] Add admin audit logs and safer destructive-action confirmation.

## Quality and testing

-   [x] Backend API tests for auth and shopping/admin APIs.
-   [x] Authorization and order ownership tests.
-   [x] Backend validation/error/security test coverage for tested
    flows.
-   [x] Latest reported backend result: 11 tests passed, 0 failed.
-   [ ] Run backend tests against a real MongoDB test database as a
    separate integration check.
-   [ ] Run frontend lint and production build for the current working
    tree.
-   [ ] Add frontend component tests.
-   [ ] Add browser end-to-end tests.
-   [ ] Perform accessibility and responsive checks.
-   [ ] Add CI checks for frontend lint/build and backend tests.

## Security and production readiness

-   [ ] Require separate access-token and refresh-token secrets in
    production.
-   [ ] Verify cookie `httpOnly`, `secure`, `sameSite`, domain, and path
    behavior for deployment.
-   [ ] Verify CORS allowlist and credential behavior against deployed
    origins.
-   [ ] Review payment status transitions and webhook trust boundary.
-   [ ] Review rate limits for auth and sensitive routes.
-   [ ] Verify secrets are excluded from Git and hosting logs.
-   [ ] Add monitoring, structured logs, backups, and recovery
    procedures.

## Deployment and operations

-   [x] GitHub Actions workflow for frontend GitHub Pages deployment.
-   [ ] Choose and configure backend hosting.
-   [ ] Configure production MongoDB.
-   [ ] Configure production environment variables/secrets.
-   [ ] Configure frontend `VITE_API_BASE_URL`.
-   [ ] Configure production CORS and cookie settings.
-   [ ] Add staging environment.
-   [ ] Add health monitoring, logs, database backups, and recovery
    plan.
-   [ ] Configure custom domain and HTTPS if required.

## Documentation

-   [x] Root README.
-   [x] Technical architecture/source-of-truth document.
-   [x] Master task tracker.
-   [x] Backend setup and endpoint reference.
-   [ ] Add API request/response examples for all public endpoints.
-   [ ] Document payment lifecycle after provider integration.
-   [ ] Document production deployment after backend hosting is
    selected.

## Recommended next sequence

1.  Run frontend `npm run lint` and `npm run build` from the repository
    root.
2.  Fix any frontend issues and inspect repeated API-fetch behavior.
3.  Test the backend against a real MongoDB database and manually
    exercise the full shopper flow.
4.  Review payment-state logic and refresh-token/cookie production
    security.
5.  Build the admin dashboard UI.
6.  Integrate a payment provider and webhook verification.
7.  Deploy the backend and configure production operations.

## Definition of done

A feature is complete only when: - \[ \] Implementation is finished. -
\[ \] Relevant automated tests pass. - \[ \] Authorization and ownership
checks are enforced. - \[ \] Loading, empty, error, and success states
are handled. - \[ \] Relevant lint/build checks pass. - \[ \] Manual or
end-to-end verification is complete where applicable. - \[ \]
Documentation and this tracker are updated. - \[ \] No secrets or
sensitive data are committed.
