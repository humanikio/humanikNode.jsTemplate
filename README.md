# Zylo Node.js boilerplate

The starter cloned into a **`nodejs`** Zylo container. Express 5 + TypeScript
(ESM). Designed to clone → install → build → run with **zero per-container
config** on Humanik Cloud.

## Quick start
```bash
pnpm install
pnpm dev      # watch mode (nodemon → tsx src/index.ts)
pnpm build    # tsc → dist/
pnpm start    # node dist/index.js
```

## The runtime contract (must match `hos-api/src/phoenix/runtimes/nodejs.ts`)
Humanik Cloud runs these verbatim — keep them in sync:

| | value |
|---|---|
| install | `pnpm install` |
| build | `pnpm build` (→ `tsc`) |
| start | `node dist/index.js` |
| port | `4000` |
| health | `/health` |
| artifact | `dist` |

## Settings — what they are, and why

- **Entry is `src/index.ts` → `dist/index.js`** — the registry's start command is
  `node dist/index.js`, so the entry file is named `index`, not `server`. Rename
  both together if you change it.

- **Port: `process.env.PORT || 4000`** (`src/index.ts`) — always read `PORT` so the
  platform can assign one; `4000` is the registry default for local/dev.

- **`GET /health`** (`src/config/app.ts`) — returns `200 {status:'ok'}`. Container
  orchestration / health monitors probe this; it must stay at `/health`.

- **CORS is wide open** (`src/config/app.ts`) — `CORS_ORIGINS` env (comma-separated),
  **defaults to `*`**. This matches the platform's current posture (the gateway and
  humaBrowser runners use bare `cors()` = `*`). Tighten later via `CORS_ORIGINS`
  once we lock down origins.

- **ESM + `NodeNext`** (`"type": "module"`, `tsconfig.json`) — this is why local
  imports end in **`.js`** even though the files are `.ts` (e.g.
  `import app from './config/app.js'`). NodeNext resolves to the compiled output;
  keep the `.js` extension on relative imports.

- **`tsx` (dev) / `tsc` (build) / `node` (start)** — `tsx` runs TypeScript directly
  for fast dev (watched by `nodemon.json`); production is a plain `tsc` build run
  by Node. No ts-node at runtime.

- **`dotenv`** — `src/index.ts` loads `.env` first; secrets are injected by staging
  in production (you don't commit `.env`).

## Structure
```
src/index.ts        entry: load env + app.listen(PORT)
src/config/app.ts   express app: CORS, json, request log (dev), /health, routes
src/routes/         API routes, mounted under /api/v1
src/middleware/     e.g. requireAuth
src/auth/           auth helpers
```
