# syntax=docker/dockerfile:1.7
FROM node:24-slim AS builder
WORKDIR /repo
ENV COREPACK_ENABLE_STRICT=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json .npmrc ./
COPY packages/core/package.json packages/core/
COPY packages/contracts/package.json packages/contracts/
COPY web/package.json web/

RUN pnpm install --frozen-lockfile --filter @tvastar/web...

COPY packages/core packages/core
COPY packages/contracts packages/contracts
COPY web web

ARG GIT_SHA=unknown
ENV VITE_GIT_SHA=${GIT_SHA}
RUN pnpm --filter @tvastar/web... build \
 && printf '{"ok":true,"service":"web","git_sha":"%s"}\n' "${GIT_SHA}" > /repo/web/dist/healthz-web.json

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /repo/web/dist /usr/share/nginx/html
EXPOSE 8080
