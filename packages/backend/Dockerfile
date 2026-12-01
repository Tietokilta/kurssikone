# syntax=docker/dockerfile:1
# The Node major follows devEngines in the root package.json.
FROM node:24-alpine AS base

FROM base AS pnpm
# pnpm 12 is a native binary; keep this image on the packageManager version in
# the root package.json.
COPY --from=ghcr.io/pnpm/pnpm:12.25.1-alpine@sha256:19e526cf8380cd8327c4a4a63f552329b0c3f7d90b5d23708f5989729b426d7e /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/backend/package.json ./packages/backend/

# docker-compose.yml runs the dev server in this stage.
FROM pnpm AS builder
COPY packages/backend/tsconfig.json packages/backend/nodemon.json ./packages/backend/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter ./packages/backend --store-dir=/pnpm/store
COPY packages/backend/src ./packages/backend/src
RUN pnpm --filter ./packages/backend build

# The backend's production dependencies only, without pnpm or the workspace
FROM pnpm AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter ./packages/backend deploy --prod --frozen-lockfile --store-dir=/pnpm/store /prod/backend

FROM base
WORKDIR /app
COPY --from=prod-deps /prod/backend ./packages/backend
COPY --from=builder /app/packages/backend/dist ./packages/backend/dist

WORKDIR /app/packages/backend/dist
CMD ["node", "src/index.js"]
