# syntax=docker/dockerfile:1
# The Node major follows devEngines in the root package.json.
FROM node:24-alpine AS builder

# pnpm 12 is a native binary; keep this image on the packageManager version in
# the root package.json.
COPY --from=ghcr.io/pnpm/pnpm:12.25.1-alpine@sha256:19e526cf8380cd8327c4a4a63f552329b0c3f7d90b5d23708f5989729b426d7e /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm

WORKDIR /app

# Only the web app and the workspace packages it depends on
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/web/package.json ./packages/web/

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter kurssikone-web... --store-dir=/pnpm/store

COPY packages/shared ./packages/shared
COPY packages/web ./packages/web

ARG VITE_API_URL=https://api.kurssikone.com/api
ENV VITE_API_URL=$VITE_API_URL

RUN pnpm --filter kurssikone-web build

FROM nginx:alpine

COPY packages/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/packages/web/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
