# Lil Rippers Cloud Server

Production dedicated server providing:
- Embedded SQLite WAL database (`node:sqlite`, zero external DB dependency)
- Account identity & optional Steam Web API ticket verification (`POST /net/auth`)
- Deterministic single-player progression receipt verification (`POST /net/progress`)
- `Full Power` ranked loadout anti-cheat clamping & `security_audit` logging
- Warm `node:worker_threads` battle replay pool (`replay.mjs`, 5s watchdog timeout)
- Authoritative auto-sharded Open World lobbies (`POST /net/lobby`) and private `world`/`cup`/`duel` rooms (`POST /net/host`)
- High-capacity WebSocket relay (`/net/relay`) with monotonic host `term` epoch validation
- Health (`/healthz`) and non-PII stats (`/stats`) endpoints

## Quick Start (Local)

```bash
node server/index.mjs
```

Configure using environment variables (see `.env.example`).

## Deploy with Fly.io

1. Create app and persistent volume (run from repo root):
   ```bash
   fly apps create lil-rippers-server
   fly volumes create rip_data --region sea --size 3
   ```
2. Set secrets (optional Steam auth):
   ```bash
   fly secrets set STEAM_WEB_API_KEY="YOUR_STEAM_WEB_API_KEY" STEAM_APP_ID="YOUR_APP_ID"
   ```
3. Deploy:
   ```bash
   fly deploy -c server/fly.toml
   ```

## Deploy with Docker Compose

```bash
cp server/.env.example server/.env
docker compose -f server/docker-compose.yml up -d --build
```

## SQLite WAL Backups

Because the server uses SQLite in WAL mode, **do not copy `rip.db` alone while running**. Use SQLite's safe backup command or checkpoint first:

```bash
# Safe online snapshot using sqlite3 CLI inside container/host:
sqlite3 /data/rip.db ".backup '/backups/rip-$(date +%F).db'"

# Or via Node v24:
node -e "import { DatabaseSync } from 'node:sqlite'; const db = new DatabaseSync('/data/rip.db'); db.exec(\"VACUUM INTO '/backups/rip-backup.db'\"); db.close();"
```

The server automatically runs `PRAGMA wal_checkpoint(TRUNCATE)` on graceful `SIGTERM`/`SIGINT` shutdown.

## Steam Web API Key Setup

1. Create a publisher/developer Web API key in Steamworks (`Users & Permissions -> Manage Groups -> Web API Key`).
2. Set `STEAM_WEB_API_KEY` and `STEAM_APP_ID` in the server environment.
3. On desktop builds, the client calls `window.desktop.getAuthTicket()` and sends it to `POST /net/auth`.
4. Valve's `ISteamUserAuth/AuthenticateUserTicket/v1` endpoint verifies ownership, VAC/publisher ban status, and returns the player's canonical `steamid`.
5. Without `STEAM_WEB_API_KEY`, the server runs cleanly with browser/local key identity.

## Endpoints

- `GET /healthz` — liveness probe (`{ ok: true, uptimeSec }`)
- `GET /stats` — non-PII counts (rooms, shards, players, relay connections, seekers, DB row counts)
- `POST /net/hello` — server capabilities and relay flag
- `POST /net/auth` — account registration, Steam ticket binding, ban check
- `POST /net/progress` — deterministic single-player battle receipt redemption
- `POST /net/lobby` — join fullest shared-world shard (<20 players) or spawn a new shard
- `POST /net/host` — create authoritative private room (`world`, `cup`, `duel`)
- `POST /net/join` — join room by code
- `POST /net/ranked`, `/net/profile`, `/net/seek`, `/net/unseek`, `/net/moves` — ranked matchmaking & replay-verified adjudication
- `WS /net/relay` — authenticated multiplexed binary/JSON relay
