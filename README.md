# Motobond Industries: Inventory Management System (MERN), version 2

Company website, Employee console and Admin console in one project. Both consoles open without a login, as the brief asks.

## Run locally
Needs Node 18+ and MongoDB (local or Atlas).
```bash
cd server && npm install && cp .env.example .env     # on Windows: copy .env.example .env
npm run seed      # 200 items, 8 suppliers, about 500 rolls with history
npm start         # http://localhost:5000
# new terminal
cd client && npm install && npm run dev               # http://localhost:5173
```
Pages: `/` website, `/employee` employee console, `/admin` admin console.

## Deploy as one service (Render)
1. Push this folder to GitHub. Never commit `server/.env`.
2. Render, New Web Service. Build Command: `npm run build`. Start Command: `npm start`. Root directory: leave blank.
3. Add the environment variable `MONGO_URI` (end it with `/motobond_v2`). Run `npm run seed` once from `server/` on your laptop against the same database.
4. The server serves the built website, so one link covers site, portals and API.

## Inventory rules (server/server.js)
- Every roll gets a unique code (RL-000001 and so on) from an atomic counter.
- Each roll stores its start length and remaining length. Cutting 35 m from 100 m leaves the same roll with 65 m.
- A cut only succeeds while enough tape is on the roll, even with two people cutting at once.
- Receipts, cuts, corrections and write-offs are all stored in the ledger with before and after lengths.
- Damaged and used-up rolls are left out of every available-stock figure.
- Low stock means available metres are below the item's minimum.

## Before submitting
Replace the Analytics ID, Search Console token and example domain in `client/index.html`, `public/sitemap.xml` and `public/robots.txt`.
