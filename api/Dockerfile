# syntax=docker/dockerfile:1.7
FROM node:24-slim AS builder
WORKDIR /repo
ENV COREPACK_ENABLE_STRICT=0 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json .npmrc ./
COPY packages/core/package.json packages/core/
COPY packages/contracts/package.json packages/contracts/
COPY packages/db/package.json packages/db/
COPY api/package.json api/

RUN pnpm install --frozen-lockfile --filter @tvastar/api...

COPY packages/core packages/core
COPY packages/contracts packages/contracts
COPY packages/db packages/db
COPY api api

RUN pnpm --filter @tvastar/api... build \
 && pnpm --filter @tvastar/api deploy --prod /out

FROM node:24-slim AS runtime
WORKDIR /app
ARG GIT_SHA=unknown
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3001 \
    GIT_SHA=${GIT_SHA}

COPY --from=builder --chown=node:node /out ./
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
