# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json package-lock.json ./
# better-sqlite3 ships prebuilt binaries, so no compiler and no install scripts are needed.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 DATABASE_PATH=/data/kursturnier.db
# A new named volume copies this ownership, so the non-root user can write to it.
RUN mkdir -p /data/backups && chown -R node:node /data
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/node_modules/better-sqlite3 ./node_modules/better-sqlite3
COPY --from=build /app/scripts/backup.mjs ./scripts/backup.mjs
# Fail the build early if the native SQLite module cannot load in this image.
RUN node -e "const D=require('better-sqlite3'); new D(':memory:').close()"
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
