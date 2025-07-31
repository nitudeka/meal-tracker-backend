# WellVantage Backend

A Node.js backend application with Google OAuth authentication.

## Setup

1. Install dependencies:
```bash
yarn install
```

2. Set up environment variables in `.env`:
```env
DATABASE_URL="your_mongodb_connection_string"
GOOGLE_CLIENT_ID="your_google_oauth_client_id"
JWT_SECRET="your_jwt_secret_key"
PORT=3000
```

3. Generate Prisma client:
```bash
npx prisma generate
```

4. Run the server:
```bash
node index.js
```

## Authentication

### Google OAuth Sign In

**Endpoint:** `POST /auth/signin`

**Request Body:**
```json
{
  "idToken": "google_id_token_from_frontend"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

### How it works:

1. The frontend obtains an ID token from Google OAuth
2. Send the ID token to `/auth/signin`
3. Backend verifies the token with Google
4. If user doesn't exist, creates a new user
5. Returns a JWT token for subsequent authenticated requests

## Database Schema

The User model includes:
- `id`: Unique identifier (MongoDB ObjectId)
- `email`: User's email address (unique)
- `name`: User's display name
- `googleId`: Google's unique identifier for the user

## Environment Variables

- `DATABASE_URL`: MongoDB connection string
- `GOOGLE_CLIENT_ID`: Google OAuth client ID
- `JWT_SECRET`: Secret key for JWT token signing
- `PORT`: Server port (default: 3000) 