# Khelba — Bengali HSC learning + competitive quiz

## What it does
- MCQ academy (practice / wrong review / chapter browse)
- Live 1v1 battles (Redis-backed state, WebSocket, bot fallback)
- Chapter notes
- Friends + chat
- Leaderboard + streaks

## Stack
- Backend: Node.js, Express, MongoDB, Redis, BullMQ, Socket.IO (in `/src`, `app.js`, `server.js`)
- Frontend: Next.js App Router, Tailwind (in `/frontend`)
- Real-time battle orchestration: see `/docs/battle-architecture.md`

## Local setup
Backend:
  cp .env.example .env   # fill in
  npm install
  npm run dev
Frontend:
  cd frontend && cp .env.example .env.local
  npm install && npm run dev

### Backend with PM2 on Windows

Install PM2 globally and start Docker Desktop, then set `REDIS_URL=redis://127.0.0.1:6379` in the root `.env`. Run `npm run pm2:start`; PM2 starts the existing Compose Redis service, waits for Redis to answer `PING`, then starts the API and worker. Redis data stays in the Compose `redis-data` volume. Use `pm2 status` and `pm2 logs` to inspect services.

## Design docs
See `/docs` for API endpoints, battle state model, and report schema.

## Badge-system migration
Run `npm run migrate:badges` to preview legacy style-field removal and duplicate badge-owner cleanup. The migration is read-only by default. After reviewing the output and taking a database backup, run `npm run migrate:badges -- --apply` to apply the changes; this requires MongoDB transaction support.