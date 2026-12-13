# Rosenlilly Backend

Express/MongoDB backend for the Rosenlilly flower storefront.

> **Status:** Database foundation and health endpoint are present. Authentication/user routes are partial work and currently contain inconsistencies. Do not use them in production until the blockers in `../PROJECT_CONTEXT.md` are fixed and tests pass.

## Stack

- Node.js (ES modules)
- Express 4
- MongoDB + Mongoose
- dotenv, cors, helmet, morgan
- bcryptjs, jsonwebtoken, cookie-parser (installed; integration is unfinished)

## Requirements

- Node.js compatible with the project dependencies.
- npm.
- MongoDB local or remote instance.

## Structure

```text
server/
├── .env.example
├── package.json
└── src/
    ├── app.js
    ├── server.js
    ├── config/
    │   ├── env.js
    │   └── database.js
    ├── controllers/
    │   └── user.controller.js
    ├── middlewares/
    │   ├── auth.middleware.js
    │   ├── errorHandler.js
    │   ├── multer.middleware.js
    │   └── notFoundHandler.js
    ├── models/
    │   ├── User.model.js
    │   ├── Category.model.js
    │   ├── Product.model.js
    │   ├── Cart.model.js
    │   ├── Wishlist.model.js
    │   └── Order.model.js
    ├── routes/
    │   ├── index.js
    │   ├── health.routes.js
    │   └── user.route.js
    ├── seeds/
    │   ├── seed.js
    │   ├── categories.seed.js
    │   └── products.seed.js
    └── utils/
        ├── ApiError.js
        ├── ApiResponse.js
        ├── asyncHandler.js
        └── cloudinary.js
```

## Install

From the repository root:

```bash
cd server
npm install
```

## Environment

Create `.env` from the template:

```powershell
Copy-Item .env.example .env
```

Set a unique, high-entropy `JWT_SECRET` in the local `.env`. Generate it locally. Never commit `.env`, publish its contents, or use the example placeholder as a real secret.

| Variable | Purpose | Default / requirement |
| --- | --- | --- |
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `CLIENT_URL` | CORS frontend origin | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection | `mongodb://127.0.0.1:27017/rosenlilly` |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_EXPIRES_IN` | JWT expiry | `7d` |

## Run

```bash
npm run dev
```

Production start command:

```bash
npm start
```

Seed the database:

```bash
npm run seed
```

The seed runner is intended to seed 6 categories and 8 products idempotently.

## Current Endpoint

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | API and MongoDB connection status |

Example response when connected:

```json
{
  "success": true,
  "message": "Rosenlilly API is running",
  "environment": "development",
  "database": {
    "status": "connected"
  }
}
```

## Authentication Routes

`user.route.js` contains draft routes for registration, login, logout, refresh token, password change, current user, and account update. These routes are not documented as supported endpoints yet because current imports, schema field names, token configuration, middleware wiring, and response utility need to be reconciled and tested first.

## Verification Checklist

1. Confirm MongoDB is running and `.env` is configured.
2. Run `npm run dev`.
3. Request `GET http://localhost:5000/api/health`.
4. Run `npm run seed` against the intended database.
5. Before using auth routes, resolve the blockers listed in the root `PROJECT_CONTEXT.md`.
6. Add automated API tests before marking authentication complete.

## Security Notes

- Never commit `.env` or real secrets.
- Never store plaintext passwords.
- Never trust client-submitted role, user ID, stock, price, or order totals.
- Use server-side validation and authorization for protected operations.
- Configure CORS and cookie settings for the actual frontend/backend origins.
