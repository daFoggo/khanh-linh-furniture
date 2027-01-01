# syntax=docker/dockerfile:1
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS node

FROM node AS source
ENV CI=1
# Node 25 and later ship no corepack; it reads the pnpm version from package.json
RUN npm install -g corepack@0.37.0 && corepack enable
WORKDIR /repo
# .gitignore must be in the context: Tailwind skips what it lists, else it reads its own output
COPY . .

# Changes the database, once for each release: docker build --target ops -t ops .
FROM source AS ops-build
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter "@workspace/db..."
RUN --mount=type=cache,target=/pnpm/store pnpm --filter @workspace/db deploy --prod --legacy --ignore-scripts --store-dir=/pnpm/store /ops

FROM node AS ops
WORKDIR /app
COPY --from=ops-build /ops ./
COPY --chmod=0755 deploy/ ./deploy/
USER 1000:1000
CMD ["node", "scripts/migrate.ts"]

FROM source AS build
ARG APP=web
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter "$APP..."
# Web reads DASHBOARD_ORIGIN when it is built
ARG VITE_APP_TITLE DASHBOARD_ORIGIN
RUN pnpm --filter "$APP" build

FROM node
ARG APP=web
ENV NODE_ENV=production PORT=3000 APP=$APP
WORKDIR /app
COPY --from=build /repo/apps/$APP/.output ./
RUN mkdir -p /data && chown 1000:1000 /data
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s CMD wget -qO /dev/null "http://127.0.0.1:${PORT}$([ "$APP" = web ] || echo "/$APP")/api/health"
CMD ["node", "server/index.mjs"]
