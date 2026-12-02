# Production Deployment Runbook for Tvastar (`mohan-n-swamy/tvastar-public`)

Deploy `mohan-n-swamy/tvastar-public` (`main` branch) to `https://tvastar.ops.example.org` on the Mumbai (`ap-south-1`) `ops` EKS cluster as three services (`tvastar-api`, `tvastar-web`, `tvastar-worker`) and one migration job (`tvastar-migrator`).

Tvastar is responsive web only on desktop and phone browsers. There is no Android or iOS app to build or publish.

---

## 1. Quick Deployment Handoff (Copy and Send)

Hi DevOps team, Tvastar (`main` on `https://github.com/mohan-n-swamy/tvastar-public`) is ready for production setup on `https://tvastar.ops.example.org` in `ap-south-1` (`000000000000`, namespace `ops`).

1. **Images (build context must be repo root `.` with `--build-arg GIT_SHA=$GIT_SHA`):**
   - `api/Dockerfile` -> `tvastar-api` (port `3001`, `1024Mi` memory limit)
   - `web/Dockerfile` -> `tvastar-web` (port `8080`, `nginx-unprivileged`)
   - `worker/Dockerfile` -> `tvastar-worker` (port `3002` ClusterIP only, `replicas: 1`, `strategy: Recreate`, `1024Mi` memory limit)
   - `db/Dockerfile` -> `tvastar-migrator` (one-shot Kubernetes Job)
2. **RDS PostgreSQL 18 (`tvastar_prod`):**
   - Create `tvastar_migrator` (schema owner for the migration job only) and `tvastar_app` (`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS` for `tvastar-api` and `tvastar-worker`). Do not connect the app pods as superuser or DB owner because 70 tables enforce `FORCE ROW LEVEL SECURITY`.
3. **S3 (`s3://example-ops-bucket/tvastar/`) & Pod IAM (`tvastar-sa`):**
   - Apply `ops/k8s/iam-policy-reference.json` (`example-ops-bucket/tvastar/*` S3 prefix + Mumbai Bedrock inference profiles with a `$50/month` AWS Budget hard stop).
   - Add browser `PUT`/`GET`/`HEAD` CORS for `https://tvastar.ops.example.org` on `s3://example-ops-bucket` (browser uploads go straight to S3 via presigned `PUT`).
4. **Secrets (`ops/k8s/secret-template.yaml`):**
   - Google OAuth Web Client for `https://tvastar.ops.example.org/api/v1/auth/google/callback`
   - hrms_provider OAuth credentials (`hrms_provider_CLIENT_ID`, `hrms_provider_CLIENT_SECRET`, `hrms_provider_DATASET_KEY` — same NorthstarOps hrms_provider feed as TrainingAcademy/ITAM; `tvastar-worker` auto-provisions all internal staff roles on boot and every 24h)
   - SES Mumbai SMTPS credentials (`MAIL_TRANSPORT=ses`, `MAIL_CREDENTIALS_JSON`, `MAIL_FROM=noreply@ops.example.org`) for outside vendor 6-digit login OTPs
   - `SLACK_BOT_TOKEN` (`xoxb-...` with `chat:write` and `users:read.email`)
5. **Cutover & Verification:**
   - Run `ops/apply-migration.sh --all --env pilot --pitr-timestamp "$(date -u +%Y-%m-%dT%H:%M:%SZ)"`, roll out `tvastar-worker`, `tvastar-api`, `tvastar-web`, and `ops/k8s/ingress.yaml`, then run `bash ops/verify-deploy.sh https://tvastar.ops.example.org "$GIT_SHA"`. Full runbook is in `ops/DEVOPS-GO-LIVE-RUNBOOK.md`.

---

## 2. Repository, Host, and Topology

- **Repository:** `https://github.com/mohan-n-swamy/tvastar-public` (`main` branch)
- **AWS Account & Region:** `000000000000`, `ap-south-1` (the process exits with code `78` if `AWS_REGION` is not `ap-south-1`)
- **Public Host:** `https://tvastar.ops.example.org`
- **Kubernetes Manifests (`ops/k8s/`):**
  - `serviceaccount.yaml`, `iam-policy-reference.json`
  - `configmap.yaml`, `secret-template.yaml`
  - `migration-job.yaml`, `restore-drill-job.yaml`
  - `api-deployment.yaml`, `api-service.yaml`, `pdb.yaml`
  - `web-deployment.yaml`, `web-service.yaml`
  - `worker-deployment.yaml`, `worker-service.yaml`, `worker-networkpolicy.yaml`
  - `ingress.yaml`

---

## 3. Container Builds and ECR Push

Build all four images with the repository root (`.`) as the Docker or Kaniko build context:

```bash
GIT_SHA=$(git rev-parse HEAD)
ECR=000000000000.dkr.ecr.ap-south-1.amazonaws.com

docker build -f api/Dockerfile    --build-arg GIT_SHA="$GIT_SHA" -t "$ECR/tvastar-api:$GIT_SHA" .
docker build -f web/Dockerfile    --build-arg GIT_SHA="$GIT_SHA" -t "$ECR/tvastar-web:$GIT_SHA" .
docker build -f worker/Dockerfile --build-arg GIT_SHA="$GIT_SHA" -t "$ECR/tvastar-worker:$GIT_SHA" .
docker build -f db/Dockerfile     --build-arg GIT_SHA="$GIT_SHA" -t "$ECR/tvastar-migrator:$GIT_SHA" .

docker push "$ECR/tvastar-api:$GIT_SHA"
docker push "$ECR/tvastar-web:$GIT_SHA"
docker push "$ECR/tvastar-worker:$GIT_SHA"
docker push "$ECR/tvastar-migrator:$GIT_SHA"
```

Keep memory limits at `1024Mi` on `tvastar-api` and `tvastar-worker`. Both services watermark uploaded images and PDFs up to `32 MiB` in memory.

---

## 4. RDS PostgreSQL 18 Setup (Two-Role Least Privilege)

Tvastar enforces `FORCE ROW LEVEL SECURITY` on 70 tables and revokes `UPDATE` and `DELETE` on 51 append-only history tables in schema `tvastar`. Application pods must connect as `tvastar_app` (`NOBYPASSRLS`), never as database owner or superuser.

Run once on RDS PostgreSQL 18 (with 7-day automated backups and PITR enabled):

```sql
CREATE DATABASE tvastar_prod;
\c tvastar_prod

-- 1. Schema owner used only by tvastar-migrator Job
CREATE ROLE tvastar_migrator WITH LOGIN PASSWORD '<STRONG_MIGRATOR_PASSWORD>';
GRANT ALL PRIVILEGES ON DATABASE tvastar_prod TO tvastar_migrator;

-- 2. Runtime role used by tvastar-api and tvastar-worker
CREATE ROLE tvastar_app WITH LOGIN PASSWORD '<STRONG_APP_PASSWORD>'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
GRANT CONNECT ON DATABASE tvastar_prod TO tvastar_app;
```

Create a disposable `tvastar_scratch` database owned by `tvastar_migrator` if running `ops/k8s/restore-drill-job.yaml`.

---

## 5. S3 Prefix, Pod IRSA Policy, Bucket CORS, and Bedrock Cap

### 5.1 Pod IAM Role (`tvastar-sa`)
Attach `ops/k8s/iam-policy-reference.json` to the `tvastar-sa` IRSA role:
- `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject`, `s3:HeadObject` on `arn:aws:s3:::example-ops-bucket/tvastar/*`
- `s3:ListBucket` on `arn:aws:s3:::example-ops-bucket` conditioned on `"s3:prefix": ["tvastar/*"]`
- `bedrock:InvokeModel` and `bedrock:InvokeModelWithResponseStream` only on the two Mumbai inference profile ARNs, with explicit `Deny` on all other Bedrock resources

### 5.2 S3 CORS Rule on `s3://example-ops-bucket`
Browser uploads use a 3-step presigned `PUT` from `https://tvastar.ops.example.org` directly to S3. Add this CORS rule on `example-ops-bucket`:

```json
[
  {
    "AllowedHeaders": ["content-type", "x-amz-checksum-sha256", "x-amz-sdk-checksum-algorithm", "*"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedOrigins": ["https://tvastar.ops.example.org"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

### 5.3 AWS Budget `$50/month` Hard Stop
Create a `$50/month` AWS Budget on the two Tvastar Bedrock inference profile ARNs with alerts at `50%`, `75%`, and `90%`. At `100%`, detach or deny Bedrock invoke on `tvastar-sa`. When Bedrock returns `AccessDeniedException`, Tvastar switches document parsing to manual confirmation and keeps all store workflows open.

---

## 6. External Integrations (Google OAuth, hrms_provider, SES Mail, Slack)

1. **Google OAuth 2.0 Web Client:**
   - Authorized JavaScript origin: `https://tvastar.ops.example.org`
   - Authorized redirect URI: `https://tvastar.ops.example.org/api/v1/auth/google/callback`
   - Store Client ID in `GOOGLE_WEB_CLIENT_ID` and Client Secret in `GOOGLE_WEB_CLIENT_SECRET`.
2. **hrms_provider HR Connector:**
   - Endpoint: `https://NorthstarOps.hrms_provider.in` (`GET /oauth/v2token` + `POST /masterapi/employee`).
   - Store `hrms_provider_CLIENT_ID`, `hrms_provider_CLIENT_SECRET`, and `hrms_provider_DATASET_KEY` in both `tvastar-api-secrets` and `tvastar-worker-secrets`.
3. **Amazon SES Mumbai SMTPS (`ap-south-1`):**
   - Delivers 6-digit login OTPs to outside vendors, site supervisors, and design agencies.
   - Set `MAIL_TRANSPORT="ses"`, `MAIL_FROM="noreply@ops.example.org"`, and `MAIL_CREDENTIALS_JSON='{"host":"email-smtp.ap-south-1.amazonaws.com","port":465,"secure":true,"user":"<SES_SMTP_USER>","pass":"<SES_SMTP_PASS>"}'`.
4. **Slack Bot (`SLACK_BOT_TOKEN`):**
   - Bot token (`xoxb-...`) with `chat:write` and `users:read.email` for internal task notifications and escalations.

---

## 7. Complete ConfigMap and Secret Keys

### 7.1 `tvastar-config` (`ConfigMap`)
| Key | Value |
|---|---|
| `TVASTAR_ENV` | `"pilot"` (switch to `"production"` after pilot sign-off) |
| `APP_ORIGIN` | `"https://tvastar.ops.example.org"` (no trailing slash) |
| `APP_BASE_URL` | `"https://tvastar.ops.example.org"` |
| `AWS_REGION` | `"ap-south-1"` |
| `STORAGE_BACKEND` | `"s3"` |
| `S3_BUCKET` | `"example-ops-bucket"` |
| `S3_PREFIX` | `"tvastar/"` (trailing slash required) |
| `PGSSLMODE` | `"require"` |
| `BEDROCK_MODE` | `"aws"` |
| `BEDROCK_ALLOW_BASE_PROFILES` | `"false"` |
| `BEDROCK_HAIKU_PROFILE_ARN` | `arn:aws:bedrock:ap-south-1:000000000000:application-inference-profile/<HAIKU_ID>` |
| `BEDROCK_SONNET_PROFILE_ARN` | `arn:aws:bedrock:ap-south-1:000000000000:application-inference-profile/<SONNET_ID>` |
| `AI_MONTHLY_BUDGET_USD` | `"50"` |
| `AUTH_ALLOWED_DOMAINS` | `"ops.example.org,ops.example.net"` |
| `MAIL_TRANSPORT` | `"ses"` |
| `FINANCE_TRACKER_MODE` | `"manual"` |
| `WORKER_ASSISTANT_URL` | `"http://tvastar-worker.ops.svc.cluster.local:3002/internal/assistant"` |
| `WORKER_ENABLED_RELEASES` | `"R1,R2,R3"` |
| `EXPECTED_MIN_MIGRATION` | `"4"` |
| `LOG_LEVEL` | `"info"` |

### 7.2 `tvastar-migrator-secret`
- `MIGRATOR_DATABASE_URL`: `postgres://tvastar_migrator:<PASS>@<RDS_HOST>:5432/tvastar_prod?sslmode=require`
- `SCRATCH_DATABASE_URL`: `postgres://tvastar_migrator:<PASS>@<RDS_HOST>:5432/tvastar_scratch?sslmode=require`

### 7.3 `tvastar-api-secrets`
- `DATABASE_URL`: `postgres://tvastar_app:<PASS>@<RDS_HOST>:5432/tvastar_prod?sslmode=require`
- `SESSION_SIGNING_SECRET`: `<openssl rand -hex 32>`
- `TVASTAR_CSRF_SECRET`: `<openssl rand -hex 32>`
- `TVASTAR_OTP_PEPPER`: `<openssl rand -hex 32>`
- `TVASTAR_INTERNAL_WORKER_TOKEN`: `<openssl rand -hex 32>` (shared with `tvastar-worker-secrets`)
- `GOOGLE_WEB_CLIENT_ID`: `<GOOGLE_OAUTH_CLIENT_ID>.apps.googleusercontent.com`
- `GOOGLE_WEB_CLIENT_SECRET`: `<GOOGLE_OAUTH_CLIENT_SECRET>`
- `hrms_provider_CLIENT_ID`: `<NorthstarOps_hrms_provider_CLIENT_ID>`
- `hrms_provider_CLIENT_SECRET`: `<NorthstarOps_hrms_provider_CLIENT_SECRET>`
- `hrms_provider_DATASET_KEY`: `<NorthstarOps_hrms_provider_DATASET_KEY>`
- `TVASTAR_BOOTSTRAP_ADMIN_EMAIL`: optional fallback `<admin_email>:9020+9016`
- `MAIL_FROM`: `noreply@ops.example.org`
- `MAIL_CREDENTIALS_JSON`: `{"host":"email-smtp.ap-south-1.amazonaws.com","port":465,"secure":true,"user":"...","pass":"..."}`

### 7.4 `tvastar-worker-secrets`
- `DATABASE_URL`: same `tvastar_app` URL as `tvastar-api-secrets`
- `TVASTAR_INTERNAL_WORKER_TOKEN`: same shared hex token as `tvastar-api-secrets`
- `SLACK_BOT_TOKEN`: `xoxb-...`
- `hrms_provider_CLIENT_ID`: same as `tvastar-api-secrets`
- `hrms_provider_CLIENT_SECRET`: same as `tvastar-api-secrets`
- `hrms_provider_DATASET_KEY`: same as `tvastar-api-secrets`
- `MAIL_FROM`: `noreply@ops.example.org`
- `MAIL_CREDENTIALS_JSON`: same JSON as `tvastar-api-secrets`

---

## 8. User Provisioning: Staff (hrms_provider) and Vendors (Company -> Employee -> Email OTP)

### 8.1 Internal Staff (Automatic hrms_provider Sync + Google Sign-In)
- On boot and every 24 hours, `tvastar-worker` pulls the active NorthstarOps employee feed from hrms_provider and syncs `tvastar.app_user`, `tvastar.user_role_grant`, canonical cities (`BLR`, `HYD`, `MUM`, `PNQ`, `GGN`, `NCR`), and `reporting_manager_id`.
- Admins can also trigger an immediate sync via `POST /api/v1/admin/hrms_provider/sync` or `node ops/hrms_provider-sync.mjs`.
- Staff sign in with Google OAuth (`@ops.example.org`). Exited employees in hrms_provider are automatically deactivated and their sessions are revoked.

### 8.2 Outside Vendors & Agencies (4-Level Hierarchy + 6-Digit Email OTP)
Outside users never use Google OAuth and never see unallocated stores or NorthstarOps internal commercial totals:
1. **Company (`tvastar.vendor_company`):** Build Vendor (`9731`) or Design Agency (`9732`), scoped by city and PO trade (`91xx`) in `/settings/vendors`.
2. **Employee (`tvastar.app_user` with `is_outside = true`):** Linked by database `CHECK` constraint to `vendor_company_id`, keyed by `email_ci` (any vendor domain or personal email).
3. **Outside Role (`tvastar.user_role_grant`):** Design Agency (`9018`), Build Vendor (`9019`), Vendor Site Supervisor (`9021`), or External Party (`9022`).
4. **Store Access (`tvastar.user_store_assignment`):** Granted automatically when a vendor company is allocated to a store in Chapter 2, nominated by a Build Vendor (`9019`) for their Site Supervisor (`9021`) via `/tasks`, or assigned/revoked directly on `/assignments` (`POST /api/v1/admin/assignments/stores/:storeId/outside-people`).
5. **Login Gate:** A vendor employee receives a 6-digit Email OTP at `/login` only when all four levels above are active. Revoking their last store assignment or deactivating `vendor_company` blocks login and revokes live sessions immediately.

---

## 9. Cutover Sequence and Post-Deploy Verification

1. **Apply Migrations (`0001..0004`) via `tvastar-migrator` Job:**
   `ops/apply-migration.sh` requires a fresh UTC `--pitr-timestamp` within the last 15 minutes confirming RDS PITR readiness:
   ```bash
   PITR_TS=$(date -u +%Y-%m-%dT%H:%M:%SZ)
   bash ops/apply-migration.sh --all --env pilot --pitr-timestamp "$PITR_TS"
   ```
2. **Roll Out Services and Ingress:**
   - Apply `ops/k8s/worker-deployment.yaml`, `worker-service.yaml`, and `worker-networkpolicy.yaml` (`:3002` reachable only from `tvastar-api`).
   - Apply `ops/k8s/api-deployment.yaml`, `api-service.yaml`, `pdb.yaml`, `web-deployment.yaml`, `web-service.yaml`, and `ingress.yaml` (`/api`, `/healthz`, `/readyz` -> `tvastar-api:3001`; `/` -> `tvastar-web:8080`).
3. **Run Live Smoke Verification:**
   ```bash
   bash ops/verify-deploy.sh https://tvastar.ops.example.org "$GIT_SHA"
   ```
   Confirm `GET /healthz` and `GET /healthz-web` return `200` with matching `"git_sha": "$GIT_SHA"`, and `GET /readyz` returns `200` confirming PostgreSQL 18 schema `>= 4` and S3 `example-ops-bucket/tvastar/` access.
