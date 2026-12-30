FROM node:24-slim

WORKDIR /app

# Copy server, shared root modules, and deterministic game sim/catalogue modules required by replay.mjs
COPY package.json rooms.mjs relay.mjs ladder.mjs press.mjs replay.mjs ./
COPY server ./server
COPY game/js ./game/js

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=5190
ENV DATA_DIR=/data
ENV DB_PATH=/data/rip.db
ENV GAME_DIR=/app/game
ENV TRUST_PROXY=1

RUN mkdir -p /data && chown -R node:node /app /data
USER node

VOLUME ["/data"]
EXPOSE 5190

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5190) + '/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/index.mjs"]
