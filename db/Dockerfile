# syntax=docker/dockerfile:1.7
# tvastar-migrator: runs ops/apply-migration.sh / check-applied.sh / restore-drill.sh / bootstrap-prod.sh
# Referenced by ops/k8s/migration-job.yaml and ops/k8s/restore-drill-job.yaml.
# Build from repo root: docker build -f db/Dockerfile --build-arg GIT_SHA=$(git rev-parse HEAD) .
FROM postgres:18-alpine
ARG GIT_SHA=unknown
ENV GIT_SHA=${GIT_SHA}

RUN apk add --no-cache bash coreutils python3

WORKDIR /repo
COPY db/migrations db/migrations
COPY ops/apply-migration.sh ops/check-applied.sh ops/restore-drill.sh ops/bootstrap-prod.sh ops/

USER 1000:1000
CMD ["bash", "ops/check-applied.sh"]
