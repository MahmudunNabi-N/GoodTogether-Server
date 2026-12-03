# GoodTogether API

Express 5 + TypeScript REST API. It stores events and event registrations in MongoDB and validates bearer tokens issued by Better Auth using its public JWKS endpoint.

## Local development

1. Copy `.env.example` to `.env` and fill in your MongoDB connection string.
2. Keep `BETTER_AUTH_URL` equal to the Next.js client origin (`http://localhost:3000` locally).
3. Run `npm install`, then `npm run dev`.
4. Check `GET http://localhost:5000/api/health`.

## Routes

- `GET /api/events?limit=6` — upcoming events, date ascending, optional limit.
- `GET /api/events/:id` — public event details.
- `POST /api/events` — authenticated create.
- `GET /api/events/mine` — authenticated events created by the current user.
- `PATCH /api/events/:id` — authenticated creator-only update.
- `DELETE /api/events/:id` — authenticated creator-only delete.
- `POST /api/events/:id/join` — authenticated join; duplicate registrations return HTTP 409.
- `GET /api/events/joined` — authenticated joined events sorted by event date.

Protected routes require `Authorization: Bearer <Better Auth JWT>`. The API verifies the signature, issuer, audience and expiry using the JWKS endpoint at `${BETTER_AUTH_URL}/api/auth/jwks`. It does not trust a user ID or email sent in the request body.

## Deployment

Deploy this directory as a Node service. Set `MONGODB_URL`, `MONGODB_DB_NAME`, `BETTER_AUTH_URL`, `CLIENT_URL`, `PORT` and `NODE_ENV` in the provider dashboard. Replace the placeholder `GitHub repository URL` and `Live API URL` in this file after publishing.

- GitHub repository: `ADD_YOUR_SERVER_REPOSITORY_URL`
- Live API: `ADD_YOUR_API_URL`
