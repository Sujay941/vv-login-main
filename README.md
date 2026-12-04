# VV Login

VV Login is split into two workspace apps: a React frontend and an Express/MongoDB backend. The backend uses Bun for its runtime and password hashing.

## Project layout

```text
vv-login/
├── frontend/
│   ├── public/             # RCB images and shared styles
│   └── src/                # React pages, UI state, and API calls
├── backend/
│   ├── models/             # Mongoose models
│   ├── routes/             # Authentication and account APIs
│   ├── shared/             # Backend API types
│   └── server.ts           # Express API server
├── .env                    # Local secrets (not committed)
└── package.json            # Workspace commands
```

## Requirements

- Node.js and npm
- [Bun](https://bun.sh)
- A MongoDB Atlas connection string

## Setup

1. Install workspace dependencies from the project root:

   ```sh
   npm install
   ```

2. Set up the backend environment in the project root. Copy `.env.example` to `.env` and replace the MongoDB placeholder:

   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
   BACKEND_PORT=3001
   FRONTEND_ORIGIN=http://localhost:5173
   ```

3. Start the backend and frontend in separate terminals, from the project root:

   ```sh
   npm run dev:backend
   ```

   ```sh
   npm run dev:frontend
   ```

4. Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the backend at `http://localhost:3001`.

## Available commands

- `npm run dev:frontend` — start the React/Vite development server
- `npm run dev:backend` — start the Bun/Express API server
- `npm run build:frontend` — type-check and build the frontend
- `npm run typecheck` — type-check both apps

The API provides signup, login, profile update, and account deletion endpoints. Passwords are hashed with Bun before being saved.
