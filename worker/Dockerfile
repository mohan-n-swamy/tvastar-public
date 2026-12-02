# syntax=docker/dockerfile:1.7
FROM node:24-slim AS builder
WORKDIR /repo
ENV COREPACK_ENABLE_STRICT=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json .npmrc ./
COPY packages/core/package.json packages/core/
COPY packages/contracts/package.json packages/contracts/
COPY packages/db/package.json packages/db/
COPY packages/ai/package.json packages/ai/
COPY worker/package.json worker/

RUN pnpm install --frozen-lockfile --filter @tvastar/worker...

COPY packages/core packages/core
COPY packages/contracts packages/contracts
COPY packages/db packages/db
COPY packages/ai packages/ai
COPY worker worker

RUN pnpm --filter @tvastar/worker... build \
 && pnpm --filter @tvastar/worker deploy --prod /out

FROM node:24-slim AS runtime
WORKDIR /app
ARG GIT_SHA=unknown
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    WORKER_HEALTH_PORT=3002 \
    GIT_SHA=${GIT_SHA}

COPY --from=builder --chown=node:node /out ./
USER node
EXPOSE 3002
CMD ["node", "dist/main.js"]
