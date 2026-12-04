# GoodTogether API

A RESTful backend API for **GoodTogether**, a community-driven platform that helps people discover, create, and participate in social impact events.

Built with Express.js, TypeScript, MongoDB, and Better Auth JWT authentication.

## Live Links

- **Live API:** https://goodtogether-server.onrender.com
- **API Health Check:** https://goodtogether-server.onrender.com/api/health
- **Client Application:** https://good-together-client.vercel.app
- **GitHub Repository:** https://github.com/MahmudunNabi-N/GoodTogether-Server

## Features

- RESTful API architecture using Express 5.
- MongoDB database integration.
- Create, read, update, and delete community events.
- Discover upcoming events.
- Join events and manage registrations.
- Prevent duplicate event registrations.
- User-specific event management.
- Secure JWT verification using Better Auth JWKS.
- Protected API routes.
- Request validation with Zod.
- CORS configuration for the frontend application.
- Security headers with Helmet.
- Centralized error handling.
- Database health monitoring.

## Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | Backend framework |
| TypeScript | Type safety |
| MongoDB | Database |
| MongoDB Node.js Driver | Database connection |
| Better Auth | Authentication provider |
| jose | JWT verification |
| Zod | Request validation |
| Helmet | Security headers |
| CORS | Cross-origin resource sharing |
| dotenv | Environment variables |

## Project Structure

```text
GoodTogether-Server/
│
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   └── env.ts
│   │
│   ├── controllers/
│   │   └── events.controller.ts
│   │
│   ├── middleware/
│   │   ├── error-handler.ts
│   │   ├── not-found.ts
│   │   └── require-auth.ts
│   │
│   ├── routes/
│   │   └── events.routes.ts
│   │
│   ├── types/
│   │
│   └── index.ts
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js 20 or later
- npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MahmudunNabi-N/GoodTogether-Server.git
```

### 2. Navigate to the Project

```bash
cd GoodTogether-Server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

Copy the contents of `.env.example` and provide your own configuration.

```env
MONGODB_URL=your_mongodb_connection_string
MONGODB_DB_NAME=goodtogether

BETTER_AUTH_URL=http://localhost:3000

CLIENT_URL=http://localhost:3000

PORT=5000
NODE_ENV=development
```

**Important:** Never commit your actual `.env` file or expose database credentials and other secrets publicly.

### 5. Run the Development Server

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:5000
```

### 6. Build for Production

```bash
npm run build
```

### 7. Start the Production Server

```bash
npm start
```

## Environment Variables

| Variable | Description |
|---|---|
| `MONGODB_URL` | MongoDB connection string |
| `MONGODB_DB_NAME` | MongoDB database name |
| `BETTER_AUTH_URL` | Base URL of the Better Auth application |
| `CLIENT_URL` | Allowed frontend origin for CORS |
| `PORT` | Server port |
| `NODE_ENV` | Application environment |

### Production Configuration

For the deployed application, configure the following values in your hosting provider:

```env
MONGODB_URL=your_mongodb_connection_string
MONGODB_DB_NAME=goodtogether

BETTER_AUTH_URL=https://good-together-client.vercel.app
CLIENT_URL=https://good-together-client.vercel.app

NODE_ENV=production
```

The hosting provider supplies the `PORT` environment variable.

**CORS Note:** `CLIENT_URL` must exactly match the deployed frontend origin. Do not add a trailing slash.

## API Endpoints

Base URL:

```text
https://goodtogether-server.onrender.com/api
```

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API and database health |

### Events

| Method | Endpoint | Authentication | Description |
|---|---|---|---|
| GET | `/events` | Public | Get upcoming events |
| GET | `/events?limit=6` | Public | Get a limited number of upcoming events |
| GET | `/events/:id` | Public | Get event details |
| POST | `/events` | Required | Create a new event |
| GET | `/events/mine` | Required | Get events created by the current user |
| PATCH | `/events/:id` | Required | Update an event |
| DELETE | `/events/:id` | Required | Delete an event |
| POST | `/events/:id/join` | Required | Join an event |
| GET | `/events/joined` | Required | Get events joined by the current user |

### Event Types

The API supports the following event categories:

- Cleanup
- Plantation
- Donation
- Food Drive
- Education
- Animal Welfare
- Other

### Create Event Example

**POST** `/api/events`

Request body:

```json
{
  "title": "Community Cleanup Day",
  "description": "Join our community to make the neighborhood cleaner and greener.",
  "eventType": "Cleanup",
  "imageUrl": "https://example.com/event-image.jpg",
  "location": "Dhaka, Bangladesh",
  "eventDate": "2027-01-15"
}
```

The event date must be a valid future date in `YYYY-MM-DD` format.

## Authentication & Security

GoodTogether uses **Better Auth** for user authentication.

The backend validates access tokens using the JSON Web Key Set (JWKS) endpoint provided by Better Auth.

JWKS endpoint:

```text
${BETTER_AUTH_URL}/api/auth/jwks
```

Protected routes require a valid JWT in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The server verifies:

- JWT signature
- Token issuer
- Token audience
- Token expiration
- Required user information

User identity is obtained from the verified token rather than trusting user information submitted in the request body.

## Validation & Error Handling

- Zod validates event creation and update requests.
- Invalid event data returns HTTP `400`.
- Missing or invalid authentication returns HTTP `401`.
- Unauthorized event modifications return HTTP `403`.
- Missing resources return HTTP `404`.
- Duplicate event registrations return HTTP `409`.
- Unexpected server errors return HTTP `500`.

## Database

GoodTogether uses MongoDB to store event and participant information.

Main collections:

| Collection | Purpose |
|---|---|
| `events` | Stores community events |
| `event_participants` | Stores event registrations |

The application creates database indexes during startup to support event queries and prevent duplicate registrations.

## Deployment

The backend is deployed on **Render**.

### Render Configuration

| Setting | Value |
|---|---|
| Runtime | Node |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Configure the production environment variables in the Render dashboard before deploying.

### CORS Configuration

The backend allows requests from the origin configured through `CLIENT_URL`.

For the production frontend:

```env
CLIENT_URL=https://good-together-client.vercel.app
```

If the frontend origin changes, update this environment variable and redeploy the backend.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with automatic reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Start compiled production server |
| `npm run typecheck` | Check TypeScript types |

## Future Improvements

- Pagination and advanced event filtering.
- Rate limiting and API request throttling.
- Automated API testing.
- Expanded event management features.
- Improved monitoring and logging.

## Author

**Mahmudun Nabi Nahid**

- GitHub: https://github.com/MahmudunNabi-N

---

Made with care for the GoodTogether community.
