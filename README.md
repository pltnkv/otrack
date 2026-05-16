# Personal Goals Tracker

Private single-user tracker with AI-assisted daily parsing.

## Stack

- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- Storage: JSON files (`server/data`)
- AI: OpenAI API from backend only

## Project Layout

- `client` - React frontend
- `server` - Express backend and JSON storage
- `client-dist` - production frontend build output

## Environment

Copy `.env.example` to `.env` and configure:

- `APP_ACCESS_KEY` - required login key
- `OPENAI_API_KEY` - required for `/api/ai/parse-day`
- `OPENAI_MODEL` - configurable model name
- `DATA_DIR` - JSON storage directory

## Local Development

1. Install dependencies:
   - `npm install`
2. Run backend and frontend:
   - `npm run dev`
3. Open:
   - [http://localhost:5173](http://localhost:5173)

## Build

- `npm run build`

This produces:

- Frontend build in `client-dist`
- Backend build in `server/dist`

## Run Production Server

- `npm run start`

Backend serves API and static frontend build if `client-dist/index.html` exists.

## PM2

Use `ecosystem.config.cjs` as a starting point:

```js
module.exports = {
  apps: [
    {
      name: "personal-goals-tracker",
      script: "./server/dist/index.js",
      cwd: "/opt/personal-goals-tracker/current",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        DATA_DIR: "./server/data"
      }
    }
  ]
};
```

## Notes

- All `/api/*` endpoints except login/logout/me require an auth cookie.
- Cookie is HTTP-only and SameSite=Lax (Secure in production).
- Data writes are atomic (temp file + rename).
- Completed goals are hidden from daily entry and AI parsing, but remain in history and analytics.
