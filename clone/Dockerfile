# Multi-stage build for the Match & Co. workspace app (Next.js standalone).
# Build context: the REPOSITORY ROOT (`docker build -f clone/Dockerfile .`)
# because clone/app/globals.css imports ../replica/design/tailwind.theme.js.
FROM node:22-slim AS build
WORKDIR /app/clone

RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY clone/package-lock.json clone/package.json ./
RUN npm ci

COPY clone/ ./
COPY replica/ ../replica/

RUN npm run build

# Runtime -----------------------------------------------------------------------
FROM node:22-slim AS run
WORKDIR /app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    AUTO_SEED=false

# standalone server + static assets + migrations (applied on boot by lib/db.ts)
COPY --from=build /app/clone/.next/standalone ./
COPY --from=build /app/clone/.next/static ./.next/static
COPY --from=build /app/clone/public ./public
COPY --from=build /app/clone/migrations ./migrations

VOLUME /data
ENV DATABASE_PATH=/data/workspace.db
EXPOSE 3000
CMD ["node", "server.js"]
