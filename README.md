# Hokm

Multiplayer Hokm card game (MVP): Next.js client + Node/Socket.IO server.

## Setup

```bash
pnpm install
```

Build shared types (used by server and client):

```bash
pnpm run -F @hokm/shared build
```

## Start

**Web only** (client on http://localhost:3000):

```bash
pnpm run dev
# or
pnpm run dev:web
```

**Server only** (game server; builds shared first):

```bash
pnpm run dev:server
```

**Web + server in parallel** (one terminal):

```bash
pnpm run dev:all
```

Then open http://localhost:3000 and go to `/table`.

## Env vars

| Variable | Where | Default | Description |
|----------|--------|---------|-------------|
| `PORT` | Server | `3001` | Game server port. |
| `NEXT_PUBLIC_GAME_SERVER_URL` | Client | `http://localhost:4000` | Game server base URL (used by the client to talk to the Socket.IO server). |

Optional: create `.env.local` (client) and set `NEXT_PUBLIC_GAME_SERVER_URL` if the server runs elsewhere, e.g.:

```bash
NEXT_PUBLIC_GAME_SERVER_URL="https://my-hokm-game-server.example.com"
```

## Lint

```bash
pnpm run lint
```

Runs ESLint on the Next.js app (server and `packages/` are ignored).

## MVP features

- **Table & seats**: 4 seats, teams (0,2) vs (1,3), phase LOBBY → PLAYING when full, turn order.
- **Cards**: Server deals 13 cards per player; play card on your turn; current trick shown; hands sent privately.
- **Reconnect**: Player token stored in localStorage per table; rejoin with same token; 60s grace period after disconnect; only one active connection per player.
- **UI**: Lobby with seats/teams/turn; Pixi.js table (via @pixi/react) for hand and trick.
