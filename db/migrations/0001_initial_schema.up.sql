-- =============================================================================
-- Tvastar Low-Level Design — Migration 0001: Canonical Unified Schema
-- Status:        READY FOR BUILD — PRD locked 2026-11-24 (DM-W261); screen
--                designs locked 2026-11-27 (DM-W444, canvas v27 across Slices
--                004 to 013); Release 1 Pilot = Shared + Ch 1–5 (DM-W455, full
--                unified schema lands upfront).
-- Target engine: PostgreSQL 18 on Amazon RDS (ap-south-1) (DM-W435)
-- Web host:      https://tvastar.ops.example.org (DM-W443); SQL schema
--                tvastar.* and S3 prefix tvastar/ stay unchanged.
-- Schema:        tvastar (155 tables + 1 view across Slices 004 to 013: 150 R1 + 5 R2/3)
-- Binding rules: E1, E1a, E2, E3, E4, E5, E6, E11, E12, E14, E16, E17, E18,
--                E19, E20, E21, D3, D6, D13, D16, A1
-- Latest rulings: DM-W428 to DM-W460 (26–27 Nov 2026)
-- API contract:  specs/015-tvastra-lld/16-api-conventions-and-offline.md
--                (api_idempotency + optimistic version on all mutable tables)
-- Merged slices: 20-shared.md through 29-reports.md (+ 13/14/15/16 alignment)
--
-- Portal boundary (DM-W428 to DM-W431):
--   Tvastar never generates, numbers, issues, or sends POs or commercial
--   documents. po_number_pool and place 85 are retired. External POs enter
--   as uploaded item-wise Excel files (uploaded_po, uploaded_po_commercial,
--   uploaded_po_line). Verified PIs and ratified bills pass through
--   finance_tracker_handoff with no payment promises.
--
-- Migration ledger note:
--   ops/apply-migration.sh computes this file's SHA-256 and inserts row
--   (1, '0001_initial_schema', '<sha256>', now()) into tvastar.migration
--   inside the same transaction. Do not hard-code a placeholder hash here.
-- =============================================================================

BEGIN;

CREATE SCHEMA tvastar;
SET LOCAL search_path = tvastar, public;

-- =============================================================================
-- SECTION 0: SUBSTRATE, IMMUTABILITY TRIGGER, STATE CODES, STATE TRANSITIONS
-- =============================================================================

-- Shared immutability trigger for append-only history and version tables (E5).
CREATE FUNCTION append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only: corrections must insert a new row (E5)', TG_TABLE_NAME
    USING ERRCODE = '55000';
END $$;

-- Table 1: migration (append-only applied migration ledger, D3, D14)
CREATE TABLE migration (
  number     INTEGER     PRIMARY KEY CHECK (number > 0),
  name       TEXT        NOT NULL,
  sha256     TEXT        NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER migration_append_only BEFORE UPDATE OR DELETE ON migration
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 2: state_codes (E1, E1a lookup table; HLD draft name: code_alias)
-- Place is explicit STORED so PostgreSQL 18 VIRTUAL default does not apply.
CREATE TABLE state_codes (
  code           SMALLINT    PRIMARY KEY CHECK (code BETWEEN 1000 AND 9999),
  place          SMALLINT    GENERATED ALWAYS AS (code / 100) STORED,
  vocabulary     TEXT        NOT NULL,
  alias          TEXT        NOT NULL,
  meaning        TEXT        NOT NULL,
  sort_order     INTEGER     NOT NULL,
  active         BOOLEAN     NOT NULL DEFAULT true,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX state_codes_vocab_alias_live
  ON state_codes (vocabulary, lower(alias)) WHERE active;
CREATE INDEX state_codes_place_active ON state_codes (place, sort_order) WHERE active;

CREATE FUNCTION state_codes_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.code <> OLD.code THEN
    RAISE EXCEPTION 'state_codes: codes are permanent; retire with active = false (E1)'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER state_codes_guard BEFORE UPDATE OR DELETE ON state_codes
  FOR EACH ROW EXECUTE FUNCTION state_codes_guard();

-- Table 3: state_transition (E12 legal transitions per place with allowed actors)
-- from_code = 0 represents row creation into an initial state.
CREATE TABLE state_transition (
  from_code          SMALLINT   NOT NULL CHECK (from_code = 0 OR from_code BETWEEN 1000 AND 9999),
  to_code            SMALLINT   NOT NULL REFERENCES state_codes(code),
  guard_key          TEXT,                                  -- NULL = no extra deterministic guard in packages/core
  allowed_role_codes SMALLINT[] NOT NULL DEFAULT '{}',      -- 90xx role codes permitted to execute this move
  PRIMARY KEY (from_code, to_code),
  CHECK (from_code = 0 OR from_code / 100 = to_code / 100), -- same place only (E1a)
  CHECK (cardinality(allowed_role_codes) > 0)
);
CREATE INDEX state_transition_to_code ON state_transition (to_code);

-- Table 3a: role_policy (DB-driven role permissions replacing hardcoded TS role maps, DM-W459, DM-W460)
-- Seeded in Section 15D for all canonical roles 9001..9025; renaming, cloning, adjusting, or adding a role takes zero code redeploy.
CREATE TABLE role_policy (
  role_code          SMALLINT    PRIMARY KEY REFERENCES state_codes(code) CHECK (role_code BETWEEN 9001 AND 9099),
  scope_kind_code    SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (scope_kind_code BETWEEN 9881 AND 9888),
  commercial_allowed BOOLEAN     NOT NULL DEFAULT false,
  settings_keeper    BOOLEAN     NOT NULL DEFAULT false,
  allowed_screens    TEXT[]      NOT NULL DEFAULT '{}',
  allowed_actions    TEXT[]      NOT NULL DEFAULT '{}',
  extra_fields_json  JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- SECTION 1: ZONES, CITIES, CLUSTERS, VENDORS, USERS, AUTHENTICATION, PACK READERS
-- =============================================================================

-- Table 4a: zone (open top-level geography above city for zone-scoped Retail Heads 9005, DM-W460)
CREATE TABLE zone (
  id                BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  zone_code         TEXT    NOT NULL UNIQUE CHECK (length(btrim(zone_code)) BETWEEN 1 AND 32),
  name              TEXT    NOT NULL,
  active            BOOLEAN NOT NULL DEFAULT true,
  extra_fields_json JSONB   NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  version           INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX zone_name_live ON zone (lower(btrim(name))) WHERE active;

-- Table 4: city (md_55; holds locked per-city counters for property_ref and store_code, DM-W341, DM-W459, DM-W460)
CREATE TABLE city (
  id                BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  zone_id           BIGINT  REFERENCES zone(id),                            -- optional Zone grouping (DM-W460)
  city_code         TEXT    NOT NULL CHECK (city_code ~ '^[A-Z]{2,4}$'),
  name              TEXT    NOT NULL,
  next_property_seq INTEGER NOT NULL DEFAULT 1 CHECK (next_property_seq > 0),
  next_store_seq    INTEGER NOT NULL DEFAULT 1 CHECK (next_store_seq > 0),
  active            BOOLEAN NOT NULL DEFAULT true,
  extra_fields_json JSONB   NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W459
  version           INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX city_code_live ON city (city_code) WHERE active;
CREATE UNIQUE INDEX city_name_live ON city (lower(btrim(name))) WHERE active;
CREATE INDEX city_zone_live ON city (zone_id) WHERE zone_id IS NOT NULL AND active;

-- Table 5: vendor_company (single master for build vendors 9731 and design agencies 9732, DM-W273, DM-W459)
CREATE TABLE vendor_company (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind_code         SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (kind_code IN (9731, 9732)),
  legal_name        TEXT        NOT NULL,
  gstin             TEXT        CHECK (gstin IS NULL OR gstin ~ '^[0-9A-Z]{15}$'), -- NULL when unregistered/not supplied yet
  active            BOOLEAN     NOT NULL DEFAULT true,
  extra_fields_json JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W459
  version           INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX vendor_company_name_live ON vendor_company (lower(btrim(legal_name))) WHERE active;

-- Table 6: app_user (mutable PII table referenced by ID from immutable audit_event, E2, E19, DM-W459)
CREATE TABLE app_user (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email_ci             TEXT        NOT NULL CHECK (email_ci = lower(btrim(email_ci))),
  display_name         TEXT        NOT NULL,
  phone                TEXT,                                                -- Tool admin lockout contact (DM-W381, 20-shared)
  slack_user_id        TEXT,                                                -- cached Slack member ID resolved from email_ci (14-worker)
  is_outside           BOOLEAN     NOT NULL DEFAULT false,
  vendor_company_id    BIGINT      REFERENCES vendor_company(id),           -- NULL for internal staff
  reporting_manager_id BIGINT      REFERENCES app_user(id),                 -- NULL for top execs or outside users (DM-W314)
  ooo_active           BOOLEAN     NOT NULL DEFAULT false,                  -- true while user declared away (DM-W4, 13-auth)
  ooo_from             DATE,                                                -- scheduled away start date IST (20-shared)
  ooo_until            DATE,                                                -- NULL when in office or manual return (DM-W4, DM-W213)
  ooo_set_at           TIMESTAMPTZ,                                         -- when current absence began (13-auth)
  failed_otp_window_at TIMESTAMPTZ,                                         -- start of rolling 60m OTP lockout window (13-auth)
  voided_otp_count     SMALLINT    NOT NULL DEFAULT 0 CHECK (voided_otp_count >= 0),
  locked_until         TIMESTAMPTZ,                                         -- NULL when unlocked; UTC instant when lock lifts (13-auth)
  active               BOOLEAN     NOT NULL DEFAULT true,
  last_login_at        TIMESTAMPTZ,                                         -- NULL until first login (DM-W235)
  extra_fields_json    JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W459
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  deactivated_at       TIMESTAMPTZ,                                         -- NULL while active
  CHECK (is_outside OR vendor_company_id IS NULL),
  CHECK (NOT is_outside OR vendor_company_id IS NOT NULL),
  CHECK (ooo_from IS NULL OR ooo_until IS NULL OR ooo_until >= ooo_from),
  CHECK (active = (deactivated_at IS NULL)),
  CHECK (reporting_manager_id IS NULL OR reporting_manager_id <> id)
);
CREATE UNIQUE INDEX app_user_email_live ON app_user (email_ci) WHERE active;
CREATE INDEX app_user_vendor ON app_user (vendor_company_id) WHERE vendor_company_id IS NOT NULL;
CREATE INDEX app_user_manager ON app_user (reporting_manager_id) WHERE reporting_manager_id IS NOT NULL;
CREATE INDEX app_user_ooo_return ON app_user (ooo_until) WHERE ooo_active AND ooo_until IS NOT NULL;

-- Table 6a: cluster (city-scoped store cluster with 1 Store Manager 9014 covering its stores, DM-W460)
CREATE TABLE cluster (
  id                    BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  city_id               BIGINT  NOT NULL REFERENCES city(id),
  cluster_code          TEXT    NOT NULL CHECK (length(btrim(cluster_code)) BETWEEN 1 AND 32),
  name                  TEXT    NOT NULL,
  store_manager_user_id BIGINT  REFERENCES app_user(id),                    -- 1 Store Manager (9014) per cluster covering all stores in this cluster (DM-W460)
  active                BOOLEAN NOT NULL DEFAULT true,
  extra_fields_json     JSONB   NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  version               INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (city_id, cluster_code)
);
CREATE UNIQUE INDEX cluster_city_name_live ON cluster (city_id, lower(btrim(name))) WHERE active;
CREATE INDEX cluster_store_manager_live ON cluster (store_manager_user_id) WHERE store_manager_user_id IS NOT NULL AND active;

-- Table 7: user_google_identity (staff Google RS256 subject binding, E2, DM-W396)
CREATE TABLE user_google_identity (
  id         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT      NOT NULL UNIQUE REFERENCES app_user(id),
  google_sub TEXT        NOT NULL UNIQUE CHECK (length(google_sub) BETWEEN 1 AND 255),
  bound_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 7a: auth_oauth_state (web Google OAuth PKCE/state/nonce; hard-deleted after expiry, 13-auth, 20-shared, E17)
CREATE TABLE auth_oauth_state (
  state_hash    TEXT        PRIMARY KEY CHECK (state_hash ~ '^[0-9a-f]{64}$'),
  code_verifier TEXT        NOT NULL,
  nonce         TEXT        NOT NULL,
  redirect_path TEXT        NOT NULL DEFAULT '/tasks',                      -- validated relative path only
  reauth_for    BIGINT      REFERENCES app_user(id),                        -- non-NULL on sensitive-action re-auth (DM-W47)
  expires_at    TIMESTAMPTZ NOT NULL,
  consumed_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX auth_oauth_state_expiry ON auth_oauth_state (expires_at);

-- Table 8: user_role_grant (role and optional zone/city/cluster scope per user, DM-W3, DM-W460)
-- Multiple Retail Heads (9005) may hold overlapping or separate zone_id/city_id grants (or NULL/NULL/NULL for all-India).
-- A Store Manager (9014) may be granted cluster_id (or cluster.store_manager_user_id), with per-store user_store_assignment kept open.
CREATE TABLE user_role_grant (
  id         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT      NOT NULL REFERENCES app_user(id),
  role_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (role_code BETWEEN 9001 AND 9099),
  zone_id    BIGINT      REFERENCES zone(id),                               -- NULL = not zone-scoped (DM-W460)
  city_id    BIGINT      REFERENCES city(id),                               -- NULL = central/all-city, zone-scoped, or store/cluster-assigned role
  cluster_id BIGINT      REFERENCES cluster(id),                            -- NULL = not cluster-scoped (DM-W460)
  granted_by BIGINT      REFERENCES app_user(id),                           -- NULL only for initial bootstrap seed
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,                                                   -- NULL = live grant
  version    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX user_role_grant_live
  ON user_role_grant (user_id, role_code, COALESCE(zone_id, 0), COALESCE(city_id, 0), COALESCE(cluster_id, 0)) WHERE revoked_at IS NULL;
CREATE INDEX user_role_grant_role_live ON user_role_grant (role_code, zone_id, city_id, cluster_id) WHERE revoked_at IS NULL;

-- Table 9: auth_otp (hashed short-lived OTP for outside users; hard-deleted after expiry, DM-W212, 13-auth, E17)
CREATE TABLE auth_otp (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT      NOT NULL REFERENCES app_user(id),
  code_hash       TEXT        NOT NULL CHECK (code_hash ~ '^[0-9a-f]{64}$'), -- HMAC-SHA-256 hex, never plaintext
  purpose_code    SMALLINT    NOT NULL DEFAULT 9494 REFERENCES state_codes(code) CHECK (purpose_code BETWEEN 9494 AND 9496), -- 9494 login, 9495 reauth, 9496 email_change (E1)
  target_email_ci TEXT        CHECK (target_email_ci IS NULL OR target_email_ci = lower(btrim(target_email_ci))), -- non-NULL for 9496 only
  attempts        SMALLINT    NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at      TIMESTAMPTZ NOT NULL,
  consumed_at     TIMESTAMPTZ,                                              -- NULL until redeemed
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((purpose_code = 9496) = (target_email_ci IS NOT NULL))
);
CREATE INDEX auth_otp_user_time ON auth_otp (user_id, created_at DESC);
CREATE INDEX auth_otp_expiry ON auth_otp (expires_at);

-- Table 9a: auth_rate_limit (PostgreSQL-backed OTP/burst throttle; zero Redis, hard-deleted past window, 13-auth, E17)
CREATE TABLE auth_rate_limit (
  bucket_key   TEXT        PRIMARY KEY,                                     -- 'otp:email:<sha256>' or 'otp:ip:<sha256>' (zero PII, E13)
  hit_count    INTEGER     NOT NULL DEFAULT 1 CHECK (hit_count > 0),
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_hit_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX auth_rate_limit_window ON auth_rate_limit (window_start);

-- Table 10: auth_session (web cookie + mobile bearer + 30-day trusted devices; hard-deleted after retention, DM-W332, 13-auth, 20-shared)
CREATE TABLE auth_session (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id           BIGINT      NOT NULL REFERENCES app_user(id),
  token_hash        TEXT        NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  csrf_token_hash   TEXT        CHECK (csrf_token_hash IS NULL OR csrf_token_hash ~ '^[0-9a-f]{64}$'), -- NULL for mobile bearer
  session_kind_code SMALLINT    NOT NULL DEFAULT 9871 REFERENCES state_codes(code) CHECK (session_kind_code IN (9871, 9872)), -- 9871 web cookie, 9872 mobile bearer
  client_kind_code  SMALLINT    NOT NULL DEFAULT 9497 REFERENCES state_codes(code) CHECK (client_kind_code BETWEEN 9497 AND 9499), -- 9497 web, 9498 android, 9499 ios
  device_id         TEXT,                                                   -- NULL for web browser sessions
  device_label      TEXT,                                                   -- NULL when device label unavailable
  is_trusted        BOOLEAN     NOT NULL DEFAULT false,                     -- true for 30-day outside trusted device (DM-W332)
  trusted_until     TIMESTAMPTZ,                                            -- 30-day outside trusted device window (DM-W332)
  reauth_at         TIMESTAMPTZ NOT NULL DEFAULT now(),                     -- last verified Google/OTP check (DM-W47)
  idle_expires_at   TIMESTAMPTZ,                                            -- NULL for outside trusted devices; sliding for staff
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at        TIMESTAMPTZ NOT NULL,
  last_seen_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at        TIMESTAMPTZ                                             -- NULL while live; immediate revoke clears all rows
);
CREATE INDEX auth_session_user_live ON auth_session (user_id) WHERE revoked_at IS NULL;
CREATE INDEX auth_session_expiry ON auth_session (expires_at);

-- Table 10a: user_push_token (Expo push tokens bound to user/device/session; E1 platform_code, DM-W20, DM-W332, 14-worker, 20-shared)
CREATE TABLE user_push_token (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT      NOT NULL REFERENCES app_user(id),
  auth_session_id BIGINT      REFERENCES auth_session(id) ON DELETE CASCADE, -- NULL only if pre-session registration
  device_id       TEXT        NOT NULL,
  expo_push_token TEXT        NOT NULL,
  platform_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (platform_code IN (9873, 9874)), -- 9873 Android, 9874 iOS (E1)
  active          BOOLEAN     NOT NULL DEFAULT true,
  registered_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at      TIMESTAMPTZ,
  version         INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (user_id, device_id)
);
CREATE UNIQUE INDEX user_push_token_live ON user_push_token (expo_push_token) WHERE active AND revoked_at IS NULL;
CREATE INDEX user_push_token_user ON user_push_token (user_id) WHERE active AND revoked_at IS NULL;

-- Table 10b: api_idempotency (single-tx Idempotency-Key store, 7-day transport cache, 16-api §8.2, I5, E17)
CREATE TABLE api_idempotency (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id         BIGINT      NOT NULL REFERENCES app_user(id),
  idempotency_key TEXT        NOT NULL CHECK (length(idempotency_key) BETWEEN 16 AND 128),
  http_method     TEXT        NOT NULL CHECK (http_method IN ('POST', 'PATCH', 'DELETE')), -- external HTTP standard (E1 scope)
  route_path      TEXT        NOT NULL,
  request_sha256  TEXT        NOT NULL CHECK (request_sha256 ~ '^[0-9a-f]{64}$'),
  http_status     SMALLINT,                                                 -- NULL while in-flight inside tx
  response_json   JSONB,                                                    -- stored 2xx body for replay
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX api_idempotency_expiry ON api_idempotency (expires_at);

-- Table 11: pack_reader (weekly Monday and 1st-of-month programme pack readers, DM-W400, DM-W401, DM-W423)
CREATE TABLE pack_reader (
  id         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    BIGINT      NOT NULL REFERENCES app_user(id),
  added_by   BIGINT      NOT NULL REFERENCES app_user(id),
  added_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  removed_at TIMESTAMPTZ,                                                   -- NULL = active reader
  version    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX pack_reader_live ON pack_reader (user_id) WHERE removed_at IS NULL;

CREATE FUNCTION pack_reader_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.removed_at IS NULL AND EXISTS (
    SELECT 1 FROM app_user u WHERE u.id = NEW.user_id AND (u.is_outside OR NOT u.active)
  ) THEN
    RAISE EXCEPTION 'pack_reader: only active internal company staff may read programme packs (DM-W401)'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER pack_reader_guard BEFORE INSERT OR UPDATE ON pack_reader
  FOR EACH ROW EXECUTE FUNCTION pack_reader_guard();

-- =============================================================================
-- SECTION 2: MASTER VERSION HEADER, STORE SPINE, STORE ASSIGNMENTS, AUDIT LOG
-- =============================================================================

-- Table 12: master_version (shared append-only version header for all Settings lists, H15, DM-W153, 28-master)
-- sub_key differentiates multiple lists sharing one kind_code (e.g. 9 checklist lists under 9708 or scalar cards under 9733..9735).
CREATE TABLE master_version (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind_code           SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (kind_code BETWEEN 9701 AND 9730 OR kind_code BETWEEN 9733 AND 9735 OR kind_code IN (9738, 9739, 9740, 9745, 9750)),
  sub_key             TEXT        NOT NULL DEFAULT '',                      -- '' for single-list kinds; checklist/card key otherwise (28-master)
  version_no          INTEGER     NOT NULL CHECK (version_no > 0),
  keeper_role_code    SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (keeper_role_code BETWEEN 9001 AND 9099),
  effective_from      TIMESTAMPTZ NOT NULL,
  effective_to        TIMESTAMPTZ,                                          -- NULL = open-ended active version
  change_reason       TEXT        NOT NULL,
  replaces_version_id BIGINT      REFERENCES master_version(id),            -- NULL on version 1
  payload_json        JSONB,                                                -- scalar/small Settings payloads (md_14, md_41, etc.); NULL for child-table lists
  changed_by          BIGINT      REFERENCES app_user(id),                  -- NULL only on migration seed
  recorded_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kind_code, sub_key, version_no),
  UNIQUE (kind_code, sub_key, effective_from),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
CREATE INDEX master_version_kind_eff ON master_version (kind_code, sub_key, effective_from DESC);
CREATE TRIGGER master_version_append_only BEFORE UPDATE OR DELETE ON master_version
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Enforce DM-W446/DM-W447 ServiceHub & non-ServiceHub schedule bounds (<=16d ServiceHub cap, hold points Days 1,6,12,14,16 or template stage days) and DM-W451 qr_recheck interval (1..365d)
CREATE FUNCTION master_version_config_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_is_occ   BOOLEAN;
  v_cap      INTEGER;
  v_qr       INTEGER;
  v_stage_el INTEGER;
  v_prev_day INTEGER;
  v_idx      INTEGER;
BEGIN
  IF NEW.kind_code = 9707 AND NEW.payload_json IS NOT NULL THEN
    v_is_occ := (NEW.sub_key = '')
      OR coalesce((NEW.payload_json->>'is_occ_store')::boolean, false)
      OR coalesce((NEW.payload_json->>'project_type_code')::integer, 0) = 9736;
    IF NEW.payload_json ? 'max_duration_days' THEN
      v_cap := (NEW.payload_json->>'max_duration_days')::integer;
      IF v_cap < 1 THEN
        RAISE EXCEPTION 'master_version (9707): max_duration_days must be >= 1 (DM-W446)'
          USING ERRCODE = '23514';
      END IF;
      IF v_is_occ AND v_cap > 16 THEN
        RAISE EXCEPTION 'master_version (9707): ServiceHub store schedule max_duration_days cannot exceed 16 calendar days (DM-W446)'
          USING ERRCODE = '23514';
      END IF;
    END IF;
    IF v_is_occ AND NEW.payload_json ? 'quality_stage_days'
       AND NEW.payload_json->'quality_stage_days' <> '[1,6,12,14,16]'::jsonb THEN
      RAISE EXCEPTION 'master_version (9707): ServiceHub quality hold points must be on Days 1, 6, 12, 14, and 16 (DM-W447)'
        USING ERRCODE = '23514';
    END IF;
    IF NOT v_is_occ AND NEW.payload_json ? 'quality_stage_days' THEN
      IF jsonb_typeof(NEW.payload_json->'quality_stage_days') <> 'array'
         OR jsonb_array_length(NEW.payload_json->'quality_stage_days') <> 5 THEN
        RAISE EXCEPTION 'master_version (9707): non-ServiceHub quality_stage_days must be a 5-element integer array (DM-W447)'
          USING ERRCODE = '23514';
      END IF;
      v_prev_day := 0;
      FOR v_idx IN 0..4 LOOP
        v_stage_el := (NEW.payload_json->'quality_stage_days'->>v_idx)::integer;
        IF v_stage_el IS NULL OR v_stage_el < 1 OR v_stage_el <= v_prev_day THEN
          RAISE EXCEPTION 'master_version (9707): non-ServiceHub quality_stage_days must be strictly ascending positive integers (DM-W447)'
            USING ERRCODE = '23514';
        END IF;
        IF v_cap IS NOT NULL AND v_stage_el > v_cap THEN
          RAISE EXCEPTION 'master_version (9707): non-ServiceHub quality_stage_days element (%) exceeds max_duration_days (%) (DM-W446, DM-W447)', v_stage_el, v_cap
            USING ERRCODE = '23514';
        END IF;
        v_prev_day := v_stage_el;
      END LOOP;
    END IF;
  END IF;

  IF NEW.kind_code = 9735 AND NEW.sub_key = 'qr_recheck' THEN
    IF NEW.payload_json IS NULL OR NOT (NEW.payload_json ? 'qr_verification_interval_days') THEN
      RAISE EXCEPTION 'master_version (9735/qr_recheck): payload_json must include qr_verification_interval_days (DM-W451)'
        USING ERRCODE = '23514';
    END IF;
    v_qr := (NEW.payload_json->>'qr_verification_interval_days')::integer;
    IF v_qr < 1 OR v_qr > 365 THEN
      RAISE EXCEPTION 'master_version (9735/qr_recheck): qr_verification_interval_days must be between 1 and 365 (DM-W451)'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER master_version_config_guard BEFORE INSERT ON master_version
  FOR EACH ROW EXECUTE FUNCTION master_version_config_guard();

-- Table 13: store (single lifecycle spine from shortlist 1001 through live upkeep and closure 1008/1009, DM-W459, DM-W460)
-- No store_mgr column: store_mgr (9014) maps via cluster.store_manager_user_id (1 per cluster) and/or many-to-many user_store_assignment override; opening_team (9025) stays in user_store_assignment (DM-W421, DM-W437, DM-W460).
CREATE TABLE store (
  id                           BIGINT         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  property_ref                 TEXT           NOT NULL UNIQUE,              -- '<CITY>-P-<4-digit>' e.g. 'BLR-P-0001' minted under city FOR UPDATE (DM-W80, 16 §3)
  store_code                   TEXT,                                        -- '<CITY><4-digit>' e.g. 'BLR0001' set once at 2.A (DM-W341); NULL until 2.A
  project_type_code            SMALLINT       NOT NULL DEFAULT 9736 REFERENCES state_codes(code) CHECK (project_type_code IN (9736, 9737)),
  city_id                      BIGINT         NOT NULL REFERENCES city(id),
  cluster_id                   BIGINT         REFERENCES cluster(id),       -- optional Cluster within city_id; maps store to cluster Store Manager 9014 (DM-W460)
  name                         TEXT           NOT NULL,
  address                      TEXT           NOT NULL DEFAULT '',
  address_source_code          SMALLINT       REFERENCES state_codes(code) CHECK (address_source_code IS NULL OR address_source_code BETWEEN 9470 AND 9472), -- 21-ch1
  city_source_code             SMALLINT       REFERENCES state_codes(code) CHECK (city_source_code IS NULL OR city_source_code BETWEEN 9470 AND 9472), -- 21-ch1
  maps_url                     TEXT,                                        -- plain Maps link, no API call (DM-W402)
  gps_lat_e6                   INTEGER        CHECK (gps_lat_e6 IS NULL OR gps_lat_e6 BETWEEN -90000000 AND 90000000),
  gps_lng_e6                   INTEGER        CHECK (gps_lng_e6 IS NULL OR gps_lng_e6 BETWEEN -180000000 AND 180000000),
  carpet_area_sqft             NUMERIC(10,2)  CHECK (carpet_area_sqft IS NULL OR carpet_area_sqft > 0), -- NULL until TDD A/scout entered
  template_sqft                SMALLINT       CHECK (template_sqft IS NULL OR template_sqft IN (100, 200, 300)), -- nearest template (DM-W301)
  fitment_score                NUMERIC(6,2),                                -- DM-W93, DM-W304 (21-ch1; matches tdd_assessment.fitment_score)
  monthly_rent_paise           BIGINT         CHECK (monthly_rent_paise IS NULL OR monthly_rent_paise >= 0), -- E3 integer paise; NULL until Part A
  currency_code                CHAR(3)        NOT NULL DEFAULT 'INR',
  broker_name                  TEXT,                                        -- NULL when direct landlord deal
  landlord_name                TEXT,                                        -- NULL until entered in Part A
  normalized_address           TEXT           GENERATED ALWAYS AS (lower(regexp_replace(btrim(coalesce(address, '')), '\s+', ' ', 'g'))) STORED,
  normalized_landlord          TEXT           GENERATED ALWAYS AS (lower(regexp_replace(btrim(coalesce(landlord_name, '')), '\s+', ' ', 'g'))) STORED,
  status_code                  SMALLINT       NOT NULL DEFAULT 1001 REFERENCES state_codes(code) CHECK (status_code / 100 = 10),
  prior_status_code            SMALLINT       REFERENCES state_codes(code) CHECK (prior_status_code IS NULL OR prior_status_code / 100 = 10), -- 1007 freeze / 1008-1009 1-day undo (DM-W438, 14-worker, 20-shared)
  board_health_code            SMALLINT       NOT NULL DEFAULT 8001 REFERENCES state_codes(code) CHECK (board_health_code / 100 = 80),
  pm_user_id                   BIGINT         REFERENCES app_user(id),      -- NULL until Project Head assigns PM
  day_limits_version_id        BIGINT         NOT NULL REFERENCES master_version(id), -- pinned at creation (DM-W336)
  rent_free_start_date         DATE,                                        -- NULL until Part A / Agreement
  rent_free_days               SMALLINT       CHECK (rent_free_days IS NULL OR rent_free_days >= 0),
  rent_start_date              DATE,                                        -- confirmed at M2 (DM-W311, DM-W363)
  committed_handover_date      DATE,                                        -- set at M2 (1202)
  m2_emitted_at                TIMESTAMPTZ,                                 -- M2 agreement milestone timestamp (DM-W95, DM-W440, 21-ch1)
  effective_handover_date      DATE,                                        -- claimed date T once PM confirms 1402 (DM-W348)
  design_accepted_date         DATE,                                        -- Retail Coordinator accepts final design 2004 (DM-W367)
  design_ready_date            DATE,                                        -- PM accepts Design Pack 2204 (DM-W369)
  construction_start_date      DATE,                                        -- Day 1 of InfraLead 16-day Ch 4 schedule (DM-W433)
  construction_end_date        DATE,                                        -- Day-16 PM sign-off 4.L date (DM-W433)
  retail_handover_date           DATE,                                        -- Retail takeover 5.2 server receipt IST date (DM-W345)
  admin_takeover_wait_started_at TIMESTAMPTZ,                                 -- wait charged to Admin when Retail 5.2 arrives before Admin 5.1 (DM-W58, 25-ch5 M50)
  admin_takeover_wait_ended_at   TIMESTAMPTZ,                                 -- ends once Admin takeover 5.1 is submitted (DM-W58, 25-ch5 M50)
  go_live_date                   DATE,                                        -- NULL until 5104 Live (or nullable for H16 historical import)
  document_custodian_role_code SMALLINT       NOT NULL DEFAULT 9002 REFERENCES state_codes(code) CHECK (document_custodian_role_code IN (9002, 9012, 9013)),
  next_asset_seq               INTEGER        NOT NULL DEFAULT 1 CHECK (next_asset_seq > 0), -- locked under store FOR UPDATE for asset_tag_code (26-ch6)
  commercial_closed_at         TIMESTAMPTZ,                                 -- Ch 6 commercial closure derived timestamp (26-ch6)
  technical_closed_at          TIMESTAMPTZ,                                 -- Ch 6 technical closure derived timestamp (26-ch6)
  lessons_reviewed_by          BIGINT         REFERENCES app_user(id),      -- Project Head closure lessons review (26-ch6)
  lessons_reviewed_at          TIMESTAMPTZ,
  is_historical_import         BOOLEAN        NOT NULL DEFAULT false,       -- H16 existing live store entering at Ch 7
  drop_or_reject_reason        TEXT,                                        -- required on 1006 Rejected (DM-W7, 21-ch1)
  cancel_or_close_reason       TEXT,                                        -- required when status_code IN (1008, 1009)
  cancelled_or_closed_at       TIMESTAMPTZ,                                 -- UTC instant of 1008/1009 mark (DM-W420, 14-worker, 20-shared)
  cancelled_or_closed_by       BIGINT         REFERENCES app_user(id),
  cancelled_or_closed_event_id BIGINT,                                      -- FK to audit_event added after Table 15
  undo_window_closed_at        TIMESTAMPTZ,                                 -- stamped by Job 11 once 1-calendar-day IST window closes (14-worker)
  extra_fields_json            JSONB          NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W459
  version                      INTEGER        NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic concurrency (16 §7.1)
  created_by                   BIGINT         NOT NULL REFERENCES app_user(id), -- hunter who added property; owns 1.7.refused (DM-W427)
  created_at                   TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CHECK (status_code NOT IN (1008, 1009) OR cancel_or_close_reason IS NOT NULL)
);
CREATE UNIQUE INDEX store_code_norm_uniq ON store (lower(btrim(store_code))) WHERE store_code IS NOT NULL;
CREATE INDEX store_city_status ON store (city_id, status_code);
CREATE INDEX store_cluster_status ON store (cluster_id, status_code) WHERE cluster_id IS NOT NULL;
CREATE INDEX store_pm_status ON store (pm_user_id, status_code) WHERE pm_user_id IS NOT NULL;
CREATE INDEX store_go_live ON store (go_live_date DESC) WHERE go_live_date IS NOT NULL;
CREATE INDEX store_rejected_norm_address ON store (normalized_address) WHERE status_code = 1006 AND normalized_address <> '';
CREATE INDEX store_rejected_norm_landlord ON store (normalized_landlord) WHERE status_code = 1006 AND normalized_landlord <> '';
CREATE INDEX store_undo_pending ON store (cancelled_or_closed_at) WHERE status_code IN (1008, 1009) AND undo_window_closed_at IS NULL;
CREATE INDEX store_retail_handover_clock_idx ON store (retail_handover_date DESC, city_id, pm_user_id) WHERE retail_handover_date IS NOT NULL;
CREATE INDEX store_health_status_city_idx ON store (status_code, board_health_code, city_id, pm_user_id) WHERE status_code NOT IN (1006, 1008, 1009);

CREATE FUNCTION store_cluster_city_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_cluster_city_id BIGINT;
BEGIN
  IF NEW.cluster_id IS NOT NULL THEN
    SELECT city_id INTO v_cluster_city_id FROM tvastar.cluster WHERE id = NEW.cluster_id;
    IF v_cluster_city_id IS DISTINCT FROM NEW.city_id THEN
      RAISE EXCEPTION 'store: cluster_id (%) belongs to city_id (%), not store.city_id (%) (DM-W460)',
        NEW.cluster_id, v_cluster_city_id, NEW.city_id
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_cluster_city_guard_trg BEFORE INSERT OR UPDATE OF city_id, cluster_id ON store
  FOR EACH ROW EXECUTE FUNCTION store_cluster_city_guard();

-- Table 14: user_store_assignment (many-to-many store and optional package assignments, DM-W3, DM-W321, DM-W421, DM-W437)
CREATE TABLE user_store_assignment (
  id           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      BIGINT      NOT NULL REFERENCES app_user(id),
  store_id     BIGINT      NOT NULL REFERENCES store(id),
  role_code    SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (role_code BETWEEN 9001 AND 9099),
  po_type_code SMALLINT    REFERENCES state_codes(code) CHECK (po_type_code IS NULL OR (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112)), -- NULL = whole-store role; non-NULL = package-scoped vendor/supervisor
  assigned_by  BIGINT      REFERENCES app_user(id),
  assigned_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at   TIMESTAMPTZ,                                                 -- NULL = active assignment
  version      INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX user_store_assignment_live
  ON user_store_assignment (user_id, store_id, role_code, COALESCE(po_type_code, 0)) WHERE revoked_at IS NULL;
CREATE INDEX user_store_assignment_store_live ON user_store_assignment (store_id, role_code) WHERE revoked_at IS NULL;

-- Table 15: audit_event (single append-only history & store timeline, E5, E18, E19, E21)
-- Zero PII in delta_json: IDs, codes, dates, and integer amounts only (E19).
CREATE TABLE audit_event (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  schema_version  SMALLINT    NOT NULL DEFAULT 1 CHECK (schema_version > 0),
  store_id        BIGINT      REFERENCES store(id),                         -- NULL for global Settings/user/pack events
  actor_user_id   BIGINT      REFERENCES app_user(id),                      -- NULL when system worker acts (origin 9902/9903)
  origin_code     SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (origin_code BETWEEN 9901 AND 9909),
  event_type_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (event_type_code BETWEEN 9910 AND 9999),
  subject_table   TEXT        NOT NULL,
  subject_id      TEXT        NOT NULL,                                     -- BIGINT::text or UUIDv7::text
  from_code       SMALLINT    CHECK (from_code IS NULL OR from_code = 0 OR from_code BETWEEN 1000 AND 9999),
  to_code         SMALLINT    REFERENCES state_codes(code),                 -- NULL for non-transition events
  delta_json      JSONB       NOT NULL DEFAULT '{}'::jsonb,
  effective_at    TIMESTAMPTZ NOT NULL,                                     -- world time (E18)
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),                       -- system record time (E18)
  CHECK (origin_code <> 9901 OR actor_user_id IS NOT NULL)
);
CREATE INDEX audit_event_store_time ON audit_event (store_id, recorded_at DESC, id DESC);
CREATE INDEX audit_event_subject ON audit_event (subject_table, subject_id, id DESC);
CREATE INDEX audit_event_type_time ON audit_event (event_type_code, recorded_at DESC);
CREATE TRIGGER audit_event_append_only BEFORE UPDATE OR DELETE ON audit_event
  FOR EACH ROW EXECUTE FUNCTION append_only();

ALTER TABLE store
  ADD CONSTRAINT store_cancelled_or_closed_event_fk
  FOREIGN KEY (cancelled_or_closed_event_id) REFERENCES audit_event(id);

-- =============================================================================
-- SECTION 3: CROSS-CUTTING SUBSTRATE (FILES, AI, PARSING, HANDOFFS, TASKS, JOBS)
-- =============================================================================

-- Table 16: file_blob (UUIDv7 mobile-offline PK, S3 key s3://example-ops-bucket/tvastar/<sha[0:2]>/<sha>, append-only)
CREATE TABLE file_blob (
  id                  UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  sha256              TEXT        NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  mime                TEXT        NOT NULL,                                 -- server-sniffed magic-byte MIME, external standard (E1)
  size_bytes          BIGINT      NOT NULL CHECK (size_bytes > 0),
  original_filename   TEXT        NOT NULL DEFAULT 'file',                  -- sanitized basename, max 180 chars (15-files)
  upload_key          UUID        UNIQUE,                                   -- Idempotency-Key for safe replay (I5, 15-files)
  artifact_kind_code  SMALLINT    NOT NULL DEFAULT 9335 REFERENCES state_codes(code) CHECK (artifact_kind_code BETWEEN 9301 AND 9399), -- always-commercial kinds force is_commercial = true (DM-W77, DM-W307)
  capture_source_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (capture_source_code IN (9301, 9302)),
  captured_at         TIMESTAMPTZ,                                          -- device capture UTC instant; NULL for non-camera uploads
  gps_lat_e6          INTEGER     CHECK (gps_lat_e6 IS NULL OR gps_lat_e6 BETWEEN -90000000 AND 90000000),
  gps_lng_e6          INTEGER     CHECK (gps_lng_e6 IS NULL OR gps_lng_e6 BETWEEN -180000000 AND 180000000),
  gps_accuracy_m      INTEGER     CHECK (gps_accuracy_m IS NULL OR gps_accuracy_m >= 0),
  store_id            BIGINT      REFERENCES store(id),                     -- NULL for global Settings master-list files
  city_id             BIGINT      REFERENCES city(id),                      -- NULL for store-scoped or all-India files; owning city for null-store city-scoped commercial files (9311, 9313; DM-W307 RLS)
  is_commercial       BOOLEAN     NOT NULL DEFAULT false,                   -- MUST be true for 9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345 & priced 9318/9372 (DM-W77, DM-W307 RLS)
  vendor_company_id   BIGINT      REFERENCES vendor_company(id),            -- owning vendor for commercial files
  uploaded_by         BIGINT      NOT NULL REFERENCES app_user(id),
  received_at         TIMESTAMPTZ NOT NULL DEFAULT now(),                   -- server receipt clock (DM-W19)
  CHECK (capture_source_code <> 9301 OR (captured_at IS NOT NULL AND gps_lat_e6 IS NOT NULL AND gps_lng_e6 IS NOT NULL)),
  CHECK (artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345) OR is_commercial = true)
);
CREATE INDEX file_blob_sha ON file_blob (sha256);
CREATE INDEX file_blob_store_time ON file_blob (store_id, received_at DESC);
CREATE INDEX file_blob_city_time ON file_blob (city_id, received_at DESC) WHERE city_id IS NOT NULL;
CREATE TRIGGER file_blob_append_only BEFORE UPDATE OR DELETE ON file_blob
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 17: store_file_link (append-only versioned links binding file_blob to domain records, DM-W153, 15-files, 27-ch7)
CREATE TABLE store_file_link (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file_id            UUID        NOT NULL REFERENCES file_blob(id),
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  artifact_kind_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (artifact_kind_code BETWEEN 9301 AND 9399),
  photo_slot_code    SMALLINT    REFERENCES state_codes(code) CHECK (photo_slot_code IS NULL OR photo_slot_code BETWEEN 9381 AND 9384), -- typed Ch 7 photo slot: 9381 before, 9382 after, 9383 paint, 9384 pest_report (E1 fix for 27-ch7)
  subject_table      TEXT        NOT NULL,
  subject_id         TEXT        NOT NULL,                                  -- BIGINT::text or UUIDv7::text
  version_no         INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  replaces_link_id   BIGINT      REFERENCES store_file_link(id),            -- NULL on version 1
  linked_by          BIGINT      NOT NULL REFERENCES app_user(id),
  linked_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (file_id, subject_table, subject_id)
);
CREATE INDEX store_file_link_subject ON store_file_link (subject_table, subject_id);
CREATE INDEX store_file_link_version ON store_file_link (store_id, artifact_kind_code, version_no DESC);
CREATE UNIQUE INDEX store_file_link_one_successor
  ON store_file_link (replaces_link_id) WHERE replaces_link_id IS NOT NULL;
CREATE FUNCTION store_file_link_commercial_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
DECLARE
  v_is_comm BOOLEAN;
BEGIN
  IF NEW.artifact_kind_code IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345) THEN
    SELECT is_commercial INTO v_is_comm FROM tvastar.file_blob WHERE id = NEW.file_id;
    IF v_is_comm IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'store_file_link: always-commercial artifact_kind_code (%) requires file_blob.is_commercial = true (DM-W77, DM-W307)', NEW.artifact_kind_code
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_file_link_commercial_guard_trg BEFORE INSERT ON store_file_link
  FOR EACH ROW EXECUTE FUNCTION store_file_link_commercial_guard();
CREATE TRIGGER store_file_link_append_only BEFORE UPDATE OR DELETE ON store_file_link
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 17a: file_upload_session (transient presigned S3 PUT tracker; hard-deleted 24h after expiry, 15-files, E17, RLS)
CREATE TABLE file_upload_session (
  upload_id           UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(upload_id::text, 15, 1) = '7'),
  file_id             UUID        NOT NULL CHECK (substr(file_id::text, 15, 1) = '7'),
  idempotency_key     UUID        NOT NULL UNIQUE,
  uploaded_by         BIGINT      NOT NULL REFERENCES app_user(id),
  store_id            BIGINT      REFERENCES store(id),
  city_id             BIGINT      REFERENCES city(id),                      -- NULL for store-scoped or all-India uploads; owning city for null-store city-scoped commercial uploads (9311, 9313; DM-W307 RLS)
  artifact_kind_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (artifact_kind_code BETWEEN 9301 AND 9399),
  is_commercial       BOOLEAN     NOT NULL DEFAULT false,
  vendor_company_id   BIGINT      REFERENCES vendor_company(id),
  declared_mime       TEXT        NOT NULL,
  declared_size_bytes BIGINT      NOT NULL CHECK (declared_size_bytes > 0),
  declared_sha256     TEXT        CHECK (declared_sha256 IS NULL OR declared_sha256 ~ '^[0-9a-f]{64}$'),
  original_filename   TEXT        NOT NULL,
  capture_source_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (capture_source_code IN (9301, 9302)),
  captured_at         TIMESTAMPTZ,
  gps_lat_e6          INTEGER     CHECK (gps_lat_e6 IS NULL OR gps_lat_e6 BETWEEN -90000000 AND 90000000),
  gps_lng_e6          INTEGER     CHECK (gps_lng_e6 IS NULL OR gps_lng_e6 BETWEEN -180000000 AND 180000000),
  gps_accuracy_m      INTEGER     CHECK (gps_accuracy_m IS NULL OR gps_accuracy_m >= 0),
  expires_at          TIMESTAMPTZ NOT NULL,
  completed_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345) OR is_commercial = true)
);
CREATE INDEX file_upload_session_expiry ON file_upload_session (expires_at);

-- Table 18: ai_run (append-only advisory Bedrock call record & raw output, I9, A13, A24, DM-W22, DM-W419, DM-W436, 15-files)
-- Written once when the Bedrock call finishes (or fails / hits $50 budget hard stop).
CREATE TABLE ai_run (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      REFERENCES store(id),                -- NULL for global Settings parses or cross-store assistant/pack runs
  feature_kind_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (feature_kind_code BETWEEN 9841 AND 9869),
  bedrock_profile_arn      TEXT        NOT NULL,                            -- India profile ARN from BEDROCK_HAIKU/SONNET_PROFILE_ARN
  prompt_version           TEXT        NOT NULL,
  status_code              SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (status_code / 100 = 89),
  stop_reason              TEXT,                                            -- Bedrock stop_reason (external standard, A12)
  compared_against_json    JSONB       NOT NULL DEFAULT '{}'::jsonb,        -- H3 evidence refs compared against
  raw_response_json        JSONB       NOT NULL DEFAULT '{}'::jsonb,        -- I9 verbatim provider output or error payload
  parsed_output_json       JSONB,                                           -- NULL when failed (8930), budget-stopped (8940), or refused (8950)
  input_tokens             INTEGER     NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens            INTEGER     NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  cache_read_input_tokens  INTEGER     NOT NULL DEFAULT 0 CHECK (cache_read_input_tokens >= 0),
  cache_write_input_tokens INTEGER     NOT NULL DEFAULT 0 CHECK (cache_write_input_tokens >= 0),
  estimated_cost_microusd  BIGINT      NOT NULL DEFAULT 0 CHECK (estimated_cost_microusd >= 0), -- integer micro-USD, never float (A24)
  latency_ms               INTEGER     NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  error_code               TEXT,                                            -- e.g. 'AccessDeniedException' on $50 hard stop (DM-W436)
  error_text               TEXT,                                            -- NULL on 8910/8920; non-NULL on 8930/8940/8950
  created_by               BIGINT      REFERENCES app_user(id),             -- NULL for scheduled worker summaries
  started_at               TIMESTAMPTZ NOT NULL,
  recorded_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code IN (8910, 8920)) = (error_text IS NULL))
);
CREATE INDEX ai_run_store_feature_time ON ai_run (store_id, feature_kind_code, recorded_at DESC);
CREATE INDEX ai_run_status_time ON ai_run (status_code, recorded_at DESC);
CREATE TRIGGER ai_run_append_only BEFORE UPDATE OR DELETE ON ai_run
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 19: parsed_document (two-track upload-parse-confirm staging, place 87, DM-W429, A1, DM-W436, DM-W457)
-- Track A (.xlsx/.xls/.csv): deterministic TypeScript code parser first (9810, ai_run_id IS NULL); when headers/layout
-- differ from known aliases, falls back to Bedrock Haiku (9820, ai_run_id IS NOT NULL, feature_kind_code = 9858) for
-- column/row mapping while arithmetic, unit normalization, and integer paise conversion remain in deterministic code (A1, E3).
-- Track B (PDF/image): Bedrock Haiku/Sonnet (9820/9830, ai_run_id IS NOT NULL).
-- Confirming (8730) a Template BOQ (9312) or Vendor Rate Card (9311) Excel flags unknown item_codes in preview and
-- auto-upserts them into item_catalogue inside the confirm transaction (DM-W457).
CREATE TABLE parsed_document (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      REFERENCES store(id),                      -- NULL for global Settings master-list uploads
  city_id            BIGINT      REFERENCES city(id),                       -- NULL for store-scoped or all-India parses; owning city for null-store city-scoped commercial parses (9311, 9313; DM-W307 RLS)
  file_id            UUID        NOT NULL REFERENCES file_blob(id),
  document_kind_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (document_kind_code BETWEEN 9311 AND 9379),
  is_commercial      BOOLEAN     NOT NULL DEFAULT false,                    -- true for rate_card, uploaded_po, pi, final_bill, jmr (DM-W307 RLS)
  vendor_company_id  BIGINT      REFERENCES vendor_company(id),             -- owning vendor for commercial parses
  parser_kind_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (parser_kind_code IN (9810, 9820, 9830)),
  ai_run_id          BIGINT      REFERENCES ai_run(id),                     -- NULL iff 9810 deterministic Excel/CSV code parser; non-NULL for 9820/9830 incl. Haiku Excel fallback (A1, DM-W457)
  status_code        SMALLINT    NOT NULL DEFAULT 8710 REFERENCES state_codes(code) CHECK (status_code / 100 = 87),
  extracted_json     JSONB       NOT NULL DEFAULT '{}'::jsonb,              -- draft headers, rows, totals, flagged cells shown beside source file
  error_text         TEXT,                                                  -- non-NULL on 8740 Parse failed (incl. $50 budget pause notice)
  confirmed_by       BIGINT      REFERENCES app_user(id),                   -- non-NULL iff 8730 Confirmed by human
  confirmed_at       TIMESTAMPTZ,
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 8730) = (confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL)),
  CHECK (parser_kind_code <> 9810 OR ai_run_id IS NULL),
  CHECK (parser_kind_code NOT IN (9820, 9830) OR ai_run_id IS NOT NULL),
  CHECK (document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345) OR is_commercial = true)
);
CREATE INDEX parsed_document_store_status ON parsed_document (store_id, status_code, created_at DESC);
CREATE INDEX parsed_document_city_status ON parsed_document (city_id, status_code, created_at DESC) WHERE city_id IS NOT NULL;
CREATE INDEX parsed_document_file ON parsed_document (file_id);

CREATE FUNCTION parsed_document_commercial_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
DECLARE
  v_blob_comm     BOOLEAN;
  v_blob_store_id BIGINT;
  v_blob_city_id  BIGINT;
BEGIN
  SELECT is_commercial, store_id, city_id
    INTO v_blob_comm, v_blob_store_id, v_blob_city_id
    FROM tvastar.file_blob
   WHERE id = NEW.file_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;
  IF v_blob_comm IS DISTINCT FROM NEW.is_commercial THEN
    RAISE EXCEPTION 'parsed_document: is_commercial (%) must match file_blob.is_commercial (%) for file_id % (DM-W77, DM-W307)',
      NEW.is_commercial, v_blob_comm, NEW.file_id
      USING ERRCODE = '23514';
  END IF;
  IF v_blob_store_id IS DISTINCT FROM NEW.store_id OR v_blob_city_id IS DISTINCT FROM NEW.city_id THEN
    RAISE EXCEPTION 'parsed_document: scope (store_id=%, city_id=%) must match file_blob (store_id=%, city_id=%) for file_id % (DM-W307)',
      NEW.store_id, NEW.city_id, v_blob_store_id, v_blob_city_id, NEW.file_id
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER parsed_document_commercial_guard_trg BEFORE INSERT OR UPDATE OF file_id, document_kind_code, is_commercial, store_id, city_id ON parsed_document
  FOR EACH ROW EXECUTE FUNCTION parsed_document_commercial_guard();

-- Table 20: finance_tracker_handoff (idempotent pass-through to Finance's payment tracker, place 88, DM-W431, I5, 14-worker)
-- Zero payment-date commitment columns.
CREATE TABLE finance_tracker_handoff (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idempotency_key      TEXT        NOT NULL UNIQUE,                         -- e.g. 'fin:pi:<id>' or 'fin:bill:<id>'
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id    BIGINT      REFERENCES vendor_company(id),           -- owning vendor for DM-W307 RLS read-back
  handoff_kind_code    SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (handoff_kind_code BETWEEN 9797 AND 9799),
  subject_table        TEXT        NOT NULL,                                -- 'po_advance_pi' or 'final_bill'
  subject_id           BIGINT      NOT NULL,
  status_code          SMALLINT    NOT NULL DEFAULT 8810 REFERENCES state_codes(code) CHECK (status_code / 100 = 88),
  external_tracker_ref TEXT,                                                -- row/ref ID in Finance's payment tracker; NULL until 8820
  utr_ref              TEXT,                                                -- bank UTR read back from Finance tracker; NULL until 8830
  paid_on              DATE,                                                -- IST payment date read back; NULL until 8830
  attempt_count        SMALLINT    NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at        TIMESTAMPTZ,                                         -- worker backoff retry timestamp (14-worker)
  last_error_text      TEXT,                                                -- NULL when no error
  passed_at            TIMESTAMPTZ,                                         -- NULL until 8820
  synced_at            TIMESTAMPTZ,                                         -- NULL until first tracker sync
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status_code <> 8830 OR (utr_ref IS NOT NULL AND paid_on IS NOT NULL))
);
CREATE INDEX finance_tracker_handoff_store ON finance_tracker_handoff (store_id, status_code);
CREATE INDEX finance_tracker_handoff_subject ON finance_tracker_handoff (subject_table, subject_id);
CREATE INDEX finance_tracker_handoff_due ON finance_tracker_handoff (next_retry_at) WHERE status_code IN (8810, 8840);

-- Table 21: job_run (scheduled worker heartbeat and deadman stamp, D6, D16, DM-W416, 14-worker)
CREATE TABLE job_run (
  id               BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_name         TEXT        NOT NULL,
  run_trigger_code SMALLINT    NOT NULL DEFAULT 9491 REFERENCES state_codes(code) CHECK (run_trigger_code BETWEEN 9491 AND 9493), -- 9491 schedule, 9492 manual, 9493 replay (E1 fix for 14-worker)
  pod_hostname     TEXT,
  items_processed  INTEGER     NOT NULL DEFAULT 0 CHECK (items_processed >= 0),
  items_failed     INTEGER     NOT NULL DEFAULT 0 CHECK (items_failed >= 0),
  started_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at      TIMESTAMPTZ,                                             -- NULL while running
  ok               BOOLEAN,                                                 -- NULL while running
  error_text       TEXT,                                                    -- NULL on success or while running
  version          INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX job_run_name_time ON job_run (job_name, started_at DESC);
CREATE INDEX job_run_last_ok ON job_run (job_name, finished_at DESC) WHERE ok = true;

-- Table 22: task (My Tasks queue place 83 + open-item handover place 82, DM-W176, DM-W314, DM-W421, DM-W437, DM-W438, 14-worker, 20-shared, 21-ch1)
CREATE TABLE task (
  id                               BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                         BIGINT      REFERENCES store(id),        -- NULL for global admin/user/pack-reader tasks
  step_key                         TEXT        NOT NULL,                    -- e.g. '1.3', '1.7.refused', '3.6', 'ucr', 'pack_reader_req'
  cycle_no                         INTEGER     NOT NULL DEFAULT 1 CHECK (cycle_no > 0),
  subject_table                    TEXT,                                    -- NULL when store-level generic task
  subject_id                       TEXT,                                    -- BIGINT::text or UUIDv7::text
  target_screen_id                 TEXT        NOT NULL,                    -- e.g. 's_ch1_site_handover'
  title_summary                    TEXT,                                    -- plain-English card title (20-shared)
  blocked_summary                  TEXT,                                    -- blocker line shown on card (20-shared)
  owner_user_id                    BIGINT      NOT NULL REFERENCES app_user(id),
  original_owner_user_id           BIGINT      NOT NULL REFERENCES app_user(id),
  escalation_manager_id            BIGINT      REFERENCES app_user(id),     -- NULL when owner has no reporting manager (DM-W314)
  status_code                      SMALLINT    NOT NULL DEFAULT 8310 REFERENCES state_codes(code) CHECK (status_code / 100 = 83),
  no_limit                         BOOLEAN     NOT NULL DEFAULT false,      -- true on 5 no-limit steps & closed-store asset task (DM-W356, DM-W372)
  waits_if_ooo                     BOOLEAN     NOT NULL DEFAULT false,      -- true on 1.7.refused (DM-W427, 21-ch1)
  is_money_limit_approval          BOOLEAN     NOT NULL DEFAULT false,      -- true on 3.4 & 7.H cost (DM-W213, 14-worker)
  due_at                           TIMESTAMPTZ,                             -- NULL when no_limit = true
  reminder_every_days              SMALLINT    CHECK (reminder_every_days IS NULL OR reminder_every_days > 0),
  last_reminded_at                 TIMESTAMPTZ,
  remind_count                     INTEGER     NOT NULL DEFAULT 0 CHECK (remind_count >= 0),
  escalated_at                     TIMESTAMPTZ,                             -- NULL until first escalation
  handover_offered_to_user_id      BIGINT      REFERENCES app_user(id),     -- store_mgr (9014) or opening_team (9025) prefilled at takeover
  handover_status_code             SMALLINT    REFERENCES state_codes(code) CHECK (handover_status_code IS NULL OR handover_status_code / 100 = 82),
  handover_decline_reason          TEXT,                                    -- reason when recipient declines 8203 (20-shared)
  handover_due_at                  TIMESTAMPTZ,                             -- deadline on offered open item (20-shared)
  cancelled_by_store_mark_event_id BIGINT      REFERENCES audit_event(id),  -- set when cancelled by 1008/1009 so 1-day undo reopens only these rows (DM-W438)
  completed_by                     BIGINT      REFERENCES app_user(id),
  completed_at                     TIMESTAMPTZ,
  version                          INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at                       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 8330) = (completed_at IS NOT NULL)),
  CHECK ((handover_offered_to_user_id IS NULL) = (handover_status_code IS NULL))
);
CREATE INDEX task_owner_open ON task (owner_user_id, status_code, due_at) WHERE status_code IN (8310, 8320);
CREATE INDEX task_store_status ON task (store_id, status_code);
CREATE INDEX task_handover_offered ON task (handover_offered_to_user_id, handover_status_code) WHERE handover_offered_to_user_id IS NOT NULL;
CREATE INDEX task_due_sweep ON task (due_at) WHERE status_code IN (8310, 8320) AND due_at IS NOT NULL AND NOT no_limit;
CREATE INDEX task_open_nolimit ON task (last_reminded_at, created_at) WHERE status_code = 8310 AND no_limit;
CREATE INDEX task_store_mark_event ON task (cancelled_by_store_mark_event_id) WHERE cancelled_by_store_mark_event_id IS NOT NULL;
CREATE INDEX task_open_step_due_idx ON task (step_key, due_at) WHERE status_code IN (8310, 8320);

-- Enforce DM-W437: Opening team member (9025) never creates tasks and may only accept/decline offered handovers (8201 -> 8202|8203)
-- and complete (8330) open items handed to them (handover_status_code = 8202 AND handover_offered_to_user_id = actor AND owner_user_id = actor).
CREATE FUNCTION task_opening_team_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_role_codes  SMALLINT[];
  v_session_uid BIGINT;
  v_actor_id    BIGINT;
  v_is_9025_only BOOLEAN := false;
BEGIN
  v_role_codes := coalesce(
    string_to_array(nullif(current_setting('app.role_codes', true), ''), ',')::smallint[],
    '{}'::smallint[]
  );
  v_session_uid := nullif(current_setting('app.user_id', true), '')::bigint;

  IF 9025::smallint = ANY (v_role_codes)
     AND NOT EXISTS (SELECT 1 FROM unnest(v_role_codes) r WHERE r <> 9025) THEN
    v_is_9025_only := true;
  ELSIF cardinality(v_role_codes) = 0 AND TG_OP = 'UPDATE' AND NEW.completed_by IS NOT NULL THEN
    -- Fallback check when direct DB updates run without session GUCs
    IF (
      EXISTS (SELECT 1 FROM tvastar.user_role_grant g WHERE g.user_id = NEW.completed_by AND g.role_code = 9025 AND g.revoked_at IS NULL)
      OR EXISTS (SELECT 1 FROM tvastar.user_store_assignment a WHERE a.user_id = NEW.completed_by AND a.store_id = NEW.store_id AND a.role_code = 9025 AND a.revoked_at IS NULL)
    )
    AND NOT EXISTS (SELECT 1 FROM tvastar.user_role_grant g WHERE g.user_id = NEW.completed_by AND g.role_code <> 9025 AND g.revoked_at IS NULL)
    AND NOT EXISTS (SELECT 1 FROM tvastar.user_store_assignment a WHERE a.user_id = NEW.completed_by AND a.store_id = NEW.store_id AND a.role_code <> 9025 AND a.revoked_at IS NULL) THEN
      v_is_9025_only := true;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF v_is_9025_only THEN
      RAISE EXCEPTION 'task: opening_team (9025) cannot create tasks (DM-W437)'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- Accepting a handover offer (8202) always requires prior offer (8201) and ownership transfer to recipient
  IF NEW.handover_status_code = 8202 AND OLD.handover_status_code IS DISTINCT FROM 8202 THEN
    IF OLD.handover_status_code IS DISTINCT FROM 8201
       OR NEW.handover_offered_to_user_id IS NULL
       OR NEW.owner_user_id IS DISTINCT FROM NEW.handover_offered_to_user_id THEN
      RAISE EXCEPTION 'task: accepting handover (8202) requires prior 8201 offer and owner_user_id = handover_offered_to_user_id (DM-W437)'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF v_is_9025_only THEN
    v_actor_id := coalesce(v_session_uid, NEW.completed_by);
    IF NEW.status_code = 8330 AND OLD.status_code IS DISTINCT FROM 8330 THEN
      IF NEW.handover_status_code IS DISTINCT FROM 8202
         OR NEW.handover_offered_to_user_id IS NULL
         OR (v_actor_id IS NOT NULL AND (NEW.handover_offered_to_user_id <> v_actor_id OR NEW.owner_user_id <> v_actor_id)) THEN
        RAISE EXCEPTION 'task: opening_team (9025) may complete only open items handed to them and accepted (handover_status_code = 8202) (DM-W437)'
          USING ERRCODE = '42501';
      END IF;
    ELSIF OLD.handover_status_code = 8201 AND NEW.handover_status_code IN (8202, 8203) THEN
      IF v_actor_id IS NOT NULL AND OLD.handover_offered_to_user_id IS DISTINCT FROM v_actor_id THEN
        RAISE EXCEPTION 'task: opening_team (9025) may respond only to handovers offered to them (DM-W437)'
          USING ERRCODE = '42501';
      END IF;
    ELSE
      RAISE EXCEPTION 'task: opening_team (9025) may only accept/decline offered handovers or complete accepted 8202 items (DM-W437)'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER task_opening_team_guard_trg BEFORE INSERT OR UPDATE ON task
  FOR EACH ROW EXECUTE FUNCTION task_opening_team_guard();

-- Table 23: notification_outbox (per-recipient per-channel store-then-send outbox; 8440 is dead-letter, D16, I5, DM-W20, 14-worker, 20-shared)
CREATE TABLE notification_outbox (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dedupe_key          TEXT        NOT NULL UNIQUE,                          -- <store>:<step>:<cycle>:<kind>:<ist_date>:<recipient>:<channel>
  task_id             BIGINT      REFERENCES task(id),                      -- NULL for informational alerts (e.g. CEO capex alert, weekly pack)
  store_id            BIGINT      REFERENCES store(id),                     -- NULL for global/account notices
  recipient_user_id   BIGINT      NOT NULL REFERENCES app_user(id),
  channel_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (channel_code BETWEEN 9751 AND 9754),
  notice_kind_code    SMALLINT    NOT NULL DEFAULT 9525 REFERENCES state_codes(code) CHECK (notice_kind_code BETWEEN 9525 AND 9527), -- 9525 task/reminder, 9526 escalation/exception, 9527 pack/summary (20-shared)
  step_key            TEXT,                                                 -- supports DM-W425 proc_head exception filter (20-shared)
  target_screen_id    TEXT        NOT NULL,
  parent_outbox_id    BIGINT      REFERENCES notification_outbox(id),       -- links 9753 backup email to 9752 Expo push (14-worker)
  provider_message_id TEXT,                                                 -- Slack ts / Expo ticket / SES MessageId (14-worker)
  status_code         SMALLINT    NOT NULL DEFAULT 8410 REFERENCES state_codes(code) CHECK (status_code / 100 = 84),
  attempt_count       SMALLINT    NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at          TIMESTAMPTZ,                                          -- worker claim timestamp (14-worker)
  payload_json        JSONB       NOT NULL,                                 -- deep link + 3-line stage summary, never commercial amounts or PII (DM-W307)
  last_error_text     TEXT,                                                 -- NULL when no delivery error
  sent_at             TIMESTAMPTZ,                                          -- NULL until 8420 Sent
  read_at             TIMESTAMPTZ,                                          -- NULL until opened in-app
  version             INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 8420) = (sent_at IS NOT NULL))
);
CREATE INDEX notification_outbox_due ON notification_outbox (next_retry_at) WHERE status_code IN (8410, 8430);
CREATE INDEX notification_outbox_recipient ON notification_outbox (recipient_user_id, created_at DESC, id DESC);
CREATE INDEX notification_outbox_dead_letter ON notification_outbox (created_at DESC) WHERE status_code = 8440;
CREATE INDEX notification_outbox_backup_scan ON notification_outbox (sent_at) WHERE channel_code = 9752 AND status_code = 8420 AND read_at IS NULL;

-- Table 24: user_change_request (reporting manager requests add/remove/role change, place 86, DM-W379, DM-W380)
CREATE TABLE user_change_request (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (kind_code BETWEEN 9794 AND 9796),
  target_email_ci TEXT        NOT NULL CHECK (target_email_ci = lower(btrim(target_email_ci))),
  role_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (role_code BETWEEN 9001 AND 9099),
  city_id         BIGINT      REFERENCES city(id),                          -- NULL = not city scoped
  requested_by    BIGINT      NOT NULL REFERENCES app_user(id),
  requested_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_on          DATE        NOT NULL,                                     -- 1 calendar day IST; same day if open work blocked
  task_id         BIGINT      NOT NULL REFERENCES task(id),
  status_code     SMALLINT    NOT NULL DEFAULT 8610 REFERENCES state_codes(code) CHECK (status_code / 100 = 86),
  decided_by      BIGINT      REFERENCES app_user(id),
  decided_at      TIMESTAMPTZ,
  decision_note   TEXT,                                                     -- optional note on approve/decline
  version         INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 8610) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE INDEX user_change_request_open ON user_change_request (due_on) WHERE status_code = 8610;
CREATE INDEX user_change_request_requester ON user_change_request (requested_by, requested_at DESC);

-- Table 24a: pending_assignment_transfer (departure/role-change transfer awaiting Tool admin grants, place 75, 20-shared)
CREATE TABLE pending_assignment_transfer (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_user_id          BIGINT      NOT NULL REFERENCES app_user(id),
  to_user_id            BIGINT      NOT NULL REFERENCES app_user(id),
  role_code             SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (role_code BETWEEN 9001 AND 9099),
  city_id               BIGINT      REFERENCES city(id),
  store_ids             BIGINT[]    NOT NULL CHECK (cardinality(store_ids) > 0),
  missing_grant_summary TEXT        NOT NULL,
  reason                TEXT        NOT NULL,
  requested_by          BIGINT      NOT NULL REFERENCES app_user(id),
  task_id               BIGINT      NOT NULL REFERENCES task(id),
  status_code           SMALLINT    NOT NULL DEFAULT 7510 REFERENCES state_codes(code) CHECK (status_code / 100 = 75),
  completed_by          BIGINT      REFERENCES app_user(id),
  completed_at          TIMESTAMPTZ,
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 7510) = (completed_at IS NULL))
);
CREATE INDEX pending_assignment_transfer_open ON pending_assignment_transfer (to_user_id) WHERE status_code = 7510;

-- Table 24b: event_dispute (disputed store timeline events reviewed by Project Head only, place 76, 20-shared)
CREATE TABLE event_dispute (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  audit_event_id     BIGINT      NOT NULL REFERENCES audit_event(id),
  reported_by        BIGINT      NOT NULL REFERENCES app_user(id),
  reported_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason             TEXT        NOT NULL,
  proof_file_id      UUID        REFERENCES file_blob(id),
  status_code        SMALLINT    NOT NULL DEFAULT 7610 REFERENCES state_codes(code) CHECK (status_code / 100 = 76),
  decided_by         BIGINT      REFERENCES app_user(id),
  decided_at         TIMESTAMPTZ,
  decision_note      TEXT,
  correction_task_id BIGINT      REFERENCES task(id),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 7610) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE UNIQUE INDEX event_dispute_one_open ON event_dispute (audit_event_id) WHERE status_code = 7610;
CREATE INDEX event_dispute_open_store ON event_dispute (store_id, reported_at) WHERE status_code = 7610;

-- Table 24c: pack_reader_request (programme pack reader join/leave requests, place 78, DM-W411, 20-shared)
CREATE TABLE pack_reader_request (
  id          BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT      NOT NULL REFERENCES app_user(id),
  action_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (action_code IN (9879, 9880)), -- 9879 join, 9880 leave
  reason      TEXT,
  task_id     BIGINT      NOT NULL REFERENCES task(id),
  status_code SMALLINT    NOT NULL DEFAULT 7810 REFERENCES state_codes(code) CHECK (status_code / 100 = 78),
  decided_by  BIGINT      REFERENCES app_user(id),
  decided_at  TIMESTAMPTZ,
  version     INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 7810) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE UNIQUE INDEX pack_reader_request_one_open ON pack_reader_request (user_id) WHERE status_code = 7810;

-- Table 24d: pm_measures_notice_ack (append-only PM measures definition notice ack, DM-W23, DM-W415, 20-shared)
CREATE TABLE pm_measures_notice_ack (
  user_id           BIGINT      NOT NULL REFERENCES app_user(id),
  master_version_id BIGINT      NOT NULL REFERENCES master_version(id),
  shown_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, master_version_id)
);
CREATE TRIGGER pm_measures_notice_ack_append_only BEFORE UPDATE OR DELETE ON pm_measures_notice_ack
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- =============================================================================
-- SECTION 4: MASTER DATA & SETTINGS TABLES (GROUP 1 + PAST BOQ BENCHMARK)
-- =============================================================================

-- Table 25: day_limit_row (versioned calendar-day limits md_73 + md_37 + 1.7.refused, append-only, DM-W336)
CREATE TABLE day_limit_row (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  step_key          TEXT     NOT NULL,                                      -- e.g. '1.3', '1.7', '1.7.refused', '3.6', '6.I', 'plan_43', 'site_to_retail_30'
  work_kind_code    SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (work_kind_code IN (9410, 9420, 9430)),
  usual_days        SMALLINT CHECK (usual_days IS NULL OR usual_days >= 0), -- NULL on single-limit or no-limit steps
  max_days          SMALLINT CHECK (max_days IS NULL OR max_days >= 0),     -- NULL on the 5 no-limit steps (DM-W356)
  remind_every_days SMALLINT CHECK (remind_every_days IS NULL OR remind_every_days > 0),
  UNIQUE (master_version_id, step_key),
  CHECK (usual_days IS NULL OR max_days IS NULL OR usual_days <= max_days)
);
CREATE TRIGGER day_limit_row_append_only BEFORE UPDATE OR DELETE ON day_limit_row
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 26: house_rule_row (versioned house rules md_75 H1-H27 for shared Rules drawer, append-only, DM-W366, DM-W426)
CREATE TABLE house_rule_row (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT NOT NULL REFERENCES master_version(id),
  rule_key          TEXT   NOT NULL,                                        -- 'H1' to 'H27'
  rule_text         TEXT   NOT NULL,
  screen_ids        TEXT[] NOT NULL CHECK (cardinality(screen_ids) > 0),    -- '{"*"}' = every screen
  UNIQUE (master_version_id, rule_key)
);
CREATE TRIGGER house_rule_row_append_only BEFORE UPDATE OR DELETE ON house_rule_row
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 27: delay_reason (delay causes 92xx + whose-delay flag, DM-W340, DM-W394, lead 26 Nov)
CREATE TABLE delay_reason (
  code             SMALLINT PRIMARY KEY REFERENCES state_codes(code) CHECK (code / 100 = 92),
  whose_delay_code SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (whose_delay_code BETWEEN 9791 AND 9793),
  note_required    BOOLEAN  NOT NULL DEFAULT false,
  active           BOOLEAN  NOT NULL DEFAULT true,
  version          INTEGER  NOT NULL DEFAULT 1 CHECK (version >= 1)
);

-- Table 28: watched_threshold_row (versioned md_61 thresholds across all 16 measures, append-only, DM-W296)
CREATE TABLE watched_threshold_row (
  id                BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT        NOT NULL REFERENCES master_version(id),
  measure_key       TEXT          NOT NULL,                                 -- model.json measure id or watched threshold key
  amber_at          NUMERIC(14,4),                                          -- NULL = no amber colour (DM-W296)
  red_at            NUMERIC(14,4),                                          -- NULL = no red colour (DM-W296)
  unit              TEXT          NOT NULL DEFAULT 'count',
  UNIQUE (master_version_id, measure_key),
  CHECK (amber_at IS NULL OR red_at IS NULL OR amber_at <= red_at)
);
CREATE TRIGGER watched_threshold_row_append_only BEFORE UPDATE OR DELETE ON watched_threshold_row
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 29: opening_target (versioned quarterly store opening targets by city md_59, append-only, DM-W292)
CREATE TABLE opening_target (
  id                BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT  NOT NULL REFERENCES master_version(id),
  city_id           BIGINT  NOT NULL REFERENCES city(id),
  quarter_start     DATE    NOT NULL CHECK (EXTRACT(DAY FROM quarter_start) = 1 AND EXTRACT(MONTH FROM quarter_start) IN (1, 4, 7, 10)),
  target_count      INTEGER NOT NULL CHECK (target_count >= 0),
  is_baseline       BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (master_version_id, city_id, quarter_start)
);
CREATE TRIGGER opening_target_append_only BEFORE UPDATE OR DELETE ON opening_target
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 30: vendor_company_scope (cities and trades 91xx served per vendor, DM-W273, DM-W274, 28-master, RLS)
CREATE TABLE vendor_company_scope (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vendor_company_id BIGINT   NOT NULL REFERENCES vendor_company(id),
  city_id           BIGINT   NOT NULL REFERENCES city(id),
  po_type_code      SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  active            BOOLEAN  NOT NULL DEFAULT true,
  version           INTEGER  NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX vendor_company_scope_live
  ON vendor_company_scope (vendor_company_id, city_id, po_type_code) WHERE active;
CREATE INDEX vendor_company_scope_city_trade ON vendor_company_scope (city_id, po_type_code) WHERE active;

-- Table 31: item_catalogue (md_56: 4 fields only — item_code, default_po_type_code, unit, specification, lead 26 Nov, 28-master, DM-W457, DM-W458)
-- Confirming (8730) a Template BOQ (9312) or Vendor Rate Card (9311) Excel auto-upserts unknown item_codes here (by lower(btrim(item_code))) instead of rejecting (DM-W457).
CREATE TABLE item_catalogue (
  id                   BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_code            TEXT     NOT NULL,
  default_po_type_code SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (default_po_type_code BETWEEN 9101 AND 9149 AND default_po_type_code <> 9112),
  unit                 TEXT     NOT NULL,                                   -- canonical spelling (sqft, nos, rmt, rft, set, ls)
  specification        TEXT     NOT NULL,
  active               BOOLEAN  NOT NULL DEFAULT true,
  extra_fields_json    JSONB    NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  version              INTEGER  NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX item_catalogue_code_live ON item_catalogue (lower(btrim(item_code))) WHERE active;

-- Table 32: rate_contract_version (per-vendor, per-city versioned rate card header, DM-W285, DM-W335, DM-W429, RLS)
CREATE TABLE rate_contract_version (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vendor_company_id   BIGINT      NOT NULL REFERENCES vendor_company(id),
  city_id             BIGINT      NOT NULL REFERENCES city(id),
  version_no          INTEGER     NOT NULL CHECK (version_no > 0),
  start_date          DATE        NOT NULL,                                 -- goes live automatically on start_date (DM-W285)
  end_date            DATE,                                                 -- optional; soft-expiry past end_date (DM-W335, DM-W407)
  source_file_id      UUID        REFERENCES file_blob(id),                 -- NULL only for initial bootstrap seed
  parsed_document_id  BIGINT      REFERENCES parsed_document(id),           -- NULL only for initial bootstrap seed
  change_reason       TEXT        NOT NULL,
  replaces_version_id BIGINT      REFERENCES rate_contract_version(id),     -- NULL on version 1
  created_by          BIGINT      NOT NULL REFERENCES app_user(id),
  version             INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (vendor_company_id, city_id, version_no),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE INDEX rate_contract_version_lookup ON rate_contract_version (vendor_company_id, city_id, start_date DESC);

-- Table 33: rate_contract_line (append-only pre-tax rates in integer paise, E3, E5, DM-W458, RLS)
CREATE TABLE rate_contract_line (
  id                       BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rate_contract_version_id BIGINT  NOT NULL REFERENCES rate_contract_version(id),
  item_id                  BIGINT  NOT NULL REFERENCES item_catalogue(id),
  rate_paise               BIGINT  NOT NULL CHECK (rate_paise >= 0),
  tax_bp                   INTEGER NOT NULL DEFAULT 0 CHECK (tax_bp BETWEEN 0 AND 10000), -- GST basis points kept separate (E3)
  currency_code            CHAR(3) NOT NULL DEFAULT 'INR',
  extra_fields_json        JSONB   NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  UNIQUE (rate_contract_version_id, item_id)
);
CREATE TRIGGER rate_contract_line_append_only BEFORE UPDATE OR DELETE ON rate_contract_line
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 34: checklist_template (versioned fill-in & what-to-check checklists, append-only, DM-W322, DM-W323, DM-W365)
CREATE TABLE checklist_template (
  id                  BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id   BIGINT   NOT NULL REFERENCES master_version(id),
  checklist_key       TEXT     NOT NULL,                                    -- e.g. 'tdd_a', 'tdd_a_docs', 'tdd_b', 'tdd_c', '3d_cl', 'quality_5s', 'takeover_admin', 'takeover_retail', 'section_k', 'fm_30d'
  checklist_kind_code SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (checklist_kind_code IN (9501, 9502)),
  owner_role_code     SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (owner_role_code BETWEEN 9001 AND 9099),
  stage_or_gate_key   TEXT     NOT NULL,
  camera_first        BOOLEAN  NOT NULL DEFAULT false,                      -- strict camera-first gate (DM-W309)
  UNIQUE (master_version_id, checklist_key)
);
CREATE TRIGGER checklist_template_append_only BEFORE UPDATE OR DELETE ON checklist_template
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 35: checklist_template_item (versioned items inside a checklist, append-only, DM-W407, 21-ch1)
CREATE TABLE checklist_template_item (
  id                     BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  checklist_template_id  BIGINT   NOT NULL REFERENCES checklist_template(id),
  item_code              TEXT     NOT NULL,                                 -- e.g. 'A1'..'A35', 'C1'..'C58', 'PC1'..'PC44', 'ADM-001', 'RTL-01', 'K1', 'VIS-01'
  section                TEXT     NOT NULL,
  zone                   TEXT,                                              -- NULL when checklist is not zone-grouped
  prompt                 TEXT     NOT NULL,
  severity_code          SMALLINT REFERENCES state_codes(code) CHECK (severity_code IS NULL OR severity_code BETWEEN 9511 AND 9514),
  is_critical            BOOLEAN  NOT NULL DEFAULT false,
  is_blocker_item        BOOLEAN  NOT NULL DEFAULT false,                   -- TDD Part B hard blocker flag (21-ch1)
  requires_photo         BOOLEAN  NOT NULL DEFAULT false,
  na_allowed             BOOLEAN  NOT NULL DEFAULT false,                   -- whether 4103 NA is valid (21-ch1)
  cost_or_problem_impact TEXT     NOT NULL DEFAULT '',                      -- G-ch1-29 (21-ch1)
  filled_by_hint         TEXT     NOT NULL DEFAULT '',                      -- Part C PC1..PC44 hint (21-ch1)
  threshold_json         JSONB,                                             -- e.g. {"min_kw": 5, "min_height_ft": 10}; NULL if qualitative
  how_to_json            JSONB,                                             -- quality SOP instructions/tools/pass_when; NULL if absent
  extra_fields_json      JSONB    NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  sort_order             INTEGER  NOT NULL CHECK (sort_order > 0),
  UNIQUE (checklist_template_id, item_code)
);
CREATE INDEX checklist_template_item_order ON checklist_template_item (checklist_template_id, sort_order);
CREATE TRIGGER checklist_template_item_append_only BEFORE UPDATE OR DELETE ON checklist_template_item
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 36: boq_template_line (versioned 100/200/300 sq ft template BOQs md_13, append-only, DM-W278, DM-W429, DM-W458, 22-ch2)
CREATE TABLE boq_template_line (
  id                 BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id  BIGINT        NOT NULL REFERENCES master_version(id),
  nominal_sqft       SMALLINT      NOT NULL CHECK (nominal_sqft IN (100, 200, 300)),
  source_file_id     UUID          REFERENCES file_blob(id),
  parsed_document_id BIGINT        REFERENCES parsed_document(id),
  package_code       SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (package_code BETWEEN 9151 AND 9159), -- 9151..9159 incl. 9158 Services & 9159 Washroom work (BOQ-FORMAT.md)
  work_category      TEXT          NOT NULL,
  item_code          TEXT          NOT NULL,
  title              TEXT          NOT NULL,
  specification      TEXT          NOT NULL,
  size_spec          TEXT,                                                  -- Furniture/fixtures size; NULL for other packages
  finish_spec        TEXT,                                                  -- Furniture/fixtures finish; NULL for other packages
  where_to_buy       TEXT,                                                  -- Bought-out items source/link; NULL for other packages
  unit               TEXT          NOT NULL,                                -- canonical unit spelling
  unit_code          SMALLINT      REFERENCES state_codes(code) CHECK (unit_code IS NULL OR unit_code BETWEEN 9161 AND 9174), -- canonical unit code (22-ch2)
  default_qty        NUMERIC(12,3) NOT NULL CHECK (default_qty >= 0),
  scaling_kind_code  SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (scaling_kind_code BETWEEN 9541 AND 9543),
  image_file_id      UUID          REFERENCES file_blob(id),                -- extracted .xlsx row image; NULL if no image
  extra_fields_json  JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  sort_order         INTEGER       NOT NULL CHECK (sort_order > 0),
  UNIQUE (master_version_id, nominal_sqft, sort_order)
);
CREATE INDEX boq_template_line_size ON boq_template_line (master_version_id, nominal_sqft, package_code);
CREATE TRIGGER boq_template_line_append_only BEFORE UPDATE OR DELETE ON boq_template_line
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 37: schedule_template_item (ServiceHub 16-day hard-cap 39-activity template + non-ServiceHub per-project-type templates md_16, append-only, DM-W433, DM-W446, DM-W447, DM-W458, 24-ch4, 28-master)
-- ServiceHub templates (master_version kind_code=9707, sub_key='' or project_type_code=9736) enforce <= 16 calendar days hard cap (DM-W446)
-- and quality hold points on Days 1, 6, 12, 14, and 16 (DM-W447). Non-ServiceHub project types (sub_key='project_type:<code_int>')
-- enforce payload_json.max_duration_days and payload_json.quality_stage_days.
CREATE TABLE schedule_template_item (
  id                        BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id         BIGINT   NOT NULL REFERENCES master_version(id),
  source_file_id            UUID     REFERENCES file_blob(id),
  parsed_document_id        BIGINT   REFERENCES parsed_document(id),
  activity_code             TEXT     NOT NULL,                              -- '1' to '39' on ServiceHub baseline
  phase                     TEXT     NOT NULL,
  title                     TEXT     NOT NULL,
  responsible_role_code     SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (responsible_role_code BETWEEN 9001 AND 9099),
  po_type_code              SMALLINT REFERENCES state_codes(code) CHECK (po_type_code IS NULL OR (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112)), -- 24-ch4
  depends_on_activity_codes TEXT[]   NOT NULL DEFAULT '{}',                 -- predecessor activity_codes (24-ch4)
  start_day                 SMALLINT NOT NULL CHECK (start_day >= 1),       -- ServiceHub hard cap <= 16 enforced by trigger; non-ServiceHub per template cap (DM-W446)
  end_day                   SMALLINT NOT NULL CHECK (end_day >= 1),         -- ServiceHub hard cap <= 16 enforced by trigger; non-ServiceHub per template cap (DM-W446)
  is_hold_point             BOOLEAN  NOT NULL DEFAULT false,
  quality_stage_no          SMALLINT CHECK (quality_stage_no IS NULL OR quality_stage_no BETWEEN 1 AND 5),
  extra_fields_json         JSONB    NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  sort_order                INTEGER  NOT NULL CHECK (sort_order > 0),
  UNIQUE (master_version_id, activity_code),
  CHECK (end_day >= start_day),
  CHECK (is_hold_point = (quality_stage_no IS NOT NULL))
);
CREATE FUNCTION schedule_template_item_cap_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_mv           RECORD;
  v_is_occ       BOOLEAN;
  v_cap          INTEGER;
  v_expected_day INTEGER;
BEGIN
  SELECT kind_code, sub_key, payload_json
    INTO v_mv
    FROM tvastar.master_version
   WHERE id = NEW.master_version_id;

  IF NOT FOUND OR v_mv.kind_code <> 9707 THEN
    RAISE EXCEPTION 'schedule_template_item: master_version_id % must reference kind_code 9707', NEW.master_version_id
      USING ERRCODE = '23514';
  END IF;

  v_is_occ := (v_mv.sub_key = '')
    OR coalesce((v_mv.payload_json->>'is_occ_store')::boolean, false)
    OR coalesce((v_mv.payload_json->>'project_type_code')::integer, 0) = 9736;
  v_cap := CASE
    WHEN v_mv.payload_json IS NOT NULL AND v_mv.payload_json ? 'max_duration_days'
      THEN (v_mv.payload_json->>'max_duration_days')::integer
    WHEN v_is_occ THEN 16
    ELSE NULL
  END;

  IF v_is_occ AND NEW.end_day > least(16, coalesce(v_cap, 16)) THEN
    RAISE EXCEPTION 'schedule_template_item: ServiceHub store schedule duration exceeds 16-day hard cap (end_day=%) (DM-W446)', NEW.end_day
      USING ERRCODE = '23514';
  END IF;

  IF NOT v_is_occ AND v_cap IS NOT NULL AND NEW.end_day > v_cap THEN
    RAISE EXCEPTION 'schedule_template_item: end_day (%) exceeds project-type template max_duration_days (%) (DM-W446)', NEW.end_day, v_cap
      USING ERRCODE = '23514';
  END IF;

  IF v_is_occ AND NEW.is_hold_point AND NOT (
    (NEW.quality_stage_no = 1 AND NEW.end_day = 1)
    OR (NEW.quality_stage_no = 2 AND NEW.end_day = 6)
    OR (NEW.quality_stage_no = 3 AND NEW.end_day = 12)
    OR (NEW.quality_stage_no = 4 AND NEW.end_day = 14)
    OR (NEW.quality_stage_no = 5 AND NEW.end_day = 16)
  ) THEN
    RAISE EXCEPTION 'schedule_template_item: ServiceHub quality hold-point stage % must fall on Days 1, 6, 12, 14, or 16 (got end_day=%) (DM-W447)',
      NEW.quality_stage_no, NEW.end_day
      USING ERRCODE = '23514';
  END IF;

  IF NOT v_is_occ AND NEW.is_hold_point THEN
    IF v_mv.payload_json IS NOT NULL
       AND v_mv.payload_json ? 'quality_stage_days'
       AND jsonb_typeof(v_mv.payload_json->'quality_stage_days') = 'array'
       AND jsonb_array_length(v_mv.payload_json->'quality_stage_days') >= NEW.quality_stage_no THEN
      v_expected_day := (v_mv.payload_json->'quality_stage_days'->>(NEW.quality_stage_no - 1))::integer;
      IF NEW.end_day IS DISTINCT FROM v_expected_day THEN
        RAISE EXCEPTION 'schedule_template_item: non-ServiceHub quality hold-point stage % end_day (%) must match template quality_stage_days value (%) (DM-W447)',
          NEW.quality_stage_no, NEW.end_day, v_expected_day
          USING ERRCODE = '23514';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER schedule_template_item_cap_guard BEFORE INSERT ON schedule_template_item
  FOR EACH ROW EXECUTE FUNCTION schedule_template_item_cap_guard();
CREATE TRIGGER schedule_template_item_append_only BEFORE UPDATE OR DELETE ON schedule_template_item
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 38: sdr_format_template (List 9 SDR format file, append-only, lead 26 Nov, 22-ch2)
CREATE TABLE sdr_format_template (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT NOT NULL UNIQUE REFERENCES master_version(id),
  file_id           UUID   NOT NULL REFERENCES file_blob(id),
  notes             TEXT   NOT NULL DEFAULT ''
);
CREATE TRIGGER sdr_format_template_append_only BEFORE UPDATE OR DELETE ON sdr_format_template
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 39: layout_template (List 58 layout templates 100/200/300 sq ft, append-only, lead 26 Nov)
CREATE TABLE layout_template (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  template_sqft     SMALLINT NOT NULL CHECK (template_sqft IN (100, 200, 300)),
  file_id           UUID     NOT NULL REFERENCES file_blob(id),
  UNIQUE (master_version_id, template_sqft)
);
CREATE TRIGGER layout_template_append_only BEFORE UPDATE OR DELETE ON layout_template
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 40: handover_doc_slot (List 42 handover document contents & Ch 6 templates, append-only, lead 26 Nov)
CREATE TABLE handover_doc_slot (
  id                 BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id  BIGINT   NOT NULL REFERENCES master_version(id),
  slot_name          TEXT     NOT NULL,
  supplier_role_code SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (supplier_role_code BETWEEN 9001 AND 9099),
  template_file_id   UUID     NOT NULL REFERENCES file_blob(id),
  sort_order         INTEGER  NOT NULL CHECK (sort_order > 0),
  UNIQUE (master_version_id, slot_name)
);
CREATE TRIGGER handover_doc_slot_append_only BEFORE UPDATE OR DELETE ON handover_doc_slot
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 41: store_review_section (List 43 store review section templates, append-only, lead 26 Nov)
CREATE TABLE store_review_section (
  id                BIGINT  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT  NOT NULL REFERENCES master_version(id),
  section_name      TEXT    NOT NULL,
  source_link       TEXT    NOT NULL,                                       -- table/view or screen reference key
  sort_order        INTEGER NOT NULL CHECK (sort_order > 0),
  UNIQUE (master_version_id, section_name)
);
CREATE TRIGGER store_review_section_append_only BEFORE UPDATE OR DELETE ON store_review_section
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42: past_boq_benchmark (md_15 go-live load of historical BOQs/estimates/rates by city, DM-W325, DM-W458, 23-ch3, 28-master, RLS)
CREATE TABLE past_boq_benchmark (
  id                   BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id    BIGINT        NOT NULL REFERENCES master_version(id),
  city_id              BIGINT        NOT NULL REFERENCES city(id),
  reference_store_name TEXT          NOT NULL,
  carpet_area_sqft     NUMERIC(10,2) CHECK (carpet_area_sqft IS NULL OR carpet_area_sqft > 0), -- nullable for 10-col List 15 uploads (28-master)
  package_code         SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (package_code BETWEEN 9151 AND 9159), -- 9151..9159 incl. 9158 Services & 9159 Washroom work (BOQ-FORMAT.md)
  item_code            TEXT          NOT NULL,
  specification        TEXT          NOT NULL,
  unit                 TEXT          NOT NULL,
  quantity             NUMERIC(12,3) NOT NULL CHECK (quantity >= 0),
  rate_paise           BIGINT        NOT NULL CHECK (rate_paise >= 0),
  total_paise          BIGINT        NOT NULL CHECK (total_paise >= 0),
  currency_code        CHAR(3)       NOT NULL DEFAULT 'INR',
  vendor_name          TEXT          NOT NULL,
  source_file_id       UUID          REFERENCES file_blob(id),
  parsed_document_id   BIGINT        REFERENCES parsed_document(id),
  loaded_by            BIGINT        NOT NULL REFERENCES app_user(id),
  loaded_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
  extra_fields_json    JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  version              INTEGER       NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX past_boq_benchmark_city_pkg ON past_boq_benchmark (city_id, package_code);
CREATE INDEX past_boq_benchmark_item_lookup ON past_boq_benchmark (lower(item_code), loaded_at DESC, id DESC);

-- Table 42a: design_rule_book_row (Design Rule Book rows md_75/9719, append-only, DM-W112..114, DM-W458, 20-shared, 22-ch2, 28-master, RLS)
CREATE TABLE design_rule_book_row (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  rule_code         TEXT     NOT NULL,
  title             TEXT     NOT NULL DEFAULT '',
  category_code     SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (category_code BETWEEN 9544 AND 9550), -- E1
  rule_text         TEXT     NOT NULL,
  rationale         TEXT     NOT NULL DEFAULT '',
  active            BOOLEAN  NOT NULL DEFAULT true,
  extra_fields_json JSONB    NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  UNIQUE (master_version_id, rule_code)
);
CREATE TRIGGER design_rule_book_row_append_only BEFORE UPDATE OR DELETE ON design_rule_book_row
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42b: design_rule_proposal (agency architect design rule proposals, place 77, DM-W112, 20-shared, 28-master, RLS)
CREATE TABLE design_rule_proposal (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  proposed_by        BIGINT      NOT NULL REFERENCES app_user(id),
  target_rule_code   TEXT,
  category_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (category_code BETWEEN 9544 AND 9550), -- E1
  proposed_text      TEXT        NOT NULL,
  rationale          TEXT        NOT NULL,
  store_id           BIGINT      REFERENCES store(id),
  status_code        SMALLINT    NOT NULL DEFAULT 7710 REFERENCES state_codes(code) CHECK (status_code / 100 = 77),
  decided_by         BIGINT      REFERENCES app_user(id),
  decided_at         TIMESTAMPTZ,
  decision_note      TEXT,
  applied_version_id BIGINT      REFERENCES master_version(id),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((status_code = 7710) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE INDEX design_rule_proposal_open ON design_rule_proposal (created_at DESC) WHERE status_code = 7710;

-- Table 42c: design_rule_exception (append-only Retail Head per-store design rule exceptions, DM-W114, 20-shared, 28-master, RLS)
CREATE TABLE design_rule_exception (
  id          BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id    BIGINT      NOT NULL REFERENCES store(id),
  rule_code   TEXT        NOT NULL,
  reason      TEXT        NOT NULL,
  approved_by BIGINT      NOT NULL REFERENCES app_user(id),                 -- retail_head (9005)
  approved_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER design_rule_exception_append_only BEFORE UPDATE OR DELETE ON design_rule_exception
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42d: hr_legal_review_memo (append-only pilot-entry HR/Legal review memo, DM-W29, DM-W154, E1, 20-shared, 28-master, RLS)
CREATE TABLE hr_legal_review_memo (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  file_id           UUID        NOT NULL REFERENCES file_blob(id),
  review_scope_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (review_scope_code BETWEEN 9385 AND 9387), -- 9385 HR, 9386 Legal, 9387 HR & Legal (E1 fix)
  approved_on       DATE        NOT NULL,
  note              TEXT        NOT NULL,
  uploaded_by       BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER hr_legal_review_memo_append_only BEFORE UPDATE OR DELETE ON hr_legal_review_memo
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42e: work_category_po_map (append-only BOQ work-category to PO-type mapping, DM-W288, 28-master, RLS)
CREATE TABLE work_category_po_map (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  boq_tab_name      TEXT     NOT NULL,
  work_category     TEXT     NOT NULL,
  po_type_code      SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  map_rule_note     TEXT     NOT NULL,
  UNIQUE (master_version_id, boq_tab_name, work_category)
);
CREATE TRIGGER work_category_po_map_append_only BEFORE UPDATE OR DELETE ON work_category_po_map
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42f: file_policy_row (append-only Settings upload caps & retention policy, kind_code 9722, E14, 15-files, 28-master, RLS)
CREATE TABLE file_policy_row (
  id                     BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id      BIGINT   NOT NULL REFERENCES master_version(id),
  document_kind_code     SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (document_kind_code BETWEEN 9311 AND 9379),
  max_size_bytes         BIGINT   NOT NULL CHECK (max_size_bytes > 0),
  allowed_mimes          TEXT[]   NOT NULL CHECK (cardinality(allowed_mimes) > 0),
  max_video_seconds      INTEGER  CHECK (max_video_seconds IS NULL OR max_video_seconds > 0),
  photo_max_long_edge_px INTEGER  CHECK (photo_max_long_edge_px IS NULL OR photo_max_long_edge_px > 0),
  retention_days         INTEGER  NOT NULL CHECK (retention_days > 0),
  UNIQUE (master_version_id, document_kind_code)
);
CREATE TRIGGER file_policy_row_append_only BEFORE UPDATE OR DELETE ON file_policy_row
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 42g: agency_points_config (append-only versioned agency & vendor point values md_31/md_46, DM-W339, DM-W392, 22-ch2)
CREATE TABLE agency_points_config (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  rule_key          TEXT     NOT NULL,
  points_delta      SMALLINT NOT NULL,
  UNIQUE (master_version_id, rule_key)
);
CREATE TRIGGER agency_points_config_append_only BEFORE UPDATE OR DELETE ON agency_points_config
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- =============================================================================
-- SECTION 5: SHARED CHECKLIST EXECUTION & APPROVAL ENGINES (ALL CHAPTERS)
-- =============================================================================

-- Table 43: checklist_run (one store's filled instance of a pinned checklist_template, H15, 21-ch1, 25-ch5)
CREATE TABLE checklist_run (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  checklist_template_id BIGINT      NOT NULL REFERENCES checklist_template(id), -- pinned on first open (H15)
  context_table         TEXT,                                               -- e.g. 'quality_stage', 'fm_visit', 'tdd_assessment'; NULL for standalone
  context_id            TEXT,                                               -- BIGINT::text or UUIDv7::text
  version_no            INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  assigned_user_id      BIGINT      REFERENCES app_user(id),                -- NULL until assigned
  authorised_by         BIGINT      REFERENCES app_user(id),                -- G-ch5-20 pre-authorise takeover (25-ch5)
  authorised_at         TIMESTAMPTZ,
  submitted_by          BIGINT      REFERENCES app_user(id),                -- NULL while draft
  submitted_at          TIMESTAMPTZ,                                        -- phone clock; NULL while draft
  server_received_at    TIMESTAMPTZ,                                        -- authoritative server receipt clock (DM-W19); NULL while draft
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((submitted_by IS NULL) = (server_received_at IS NULL))
);
CREATE INDEX checklist_run_store_tpl ON checklist_run (store_id, checklist_template_id, version_no DESC);
CREATE INDEX checklist_run_context ON checklist_run (context_table, context_id) WHERE context_table IS NOT NULL;

-- Table 44: checklist_item_answer (UUIDv7 mobile-offline PK, place 41, DM-W309 camera-first, 21-ch1, 25-ch5)
CREATE TABLE checklist_item_answer (
  id                 UUID          PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  checklist_run_id   BIGINT        NOT NULL REFERENCES checklist_run(id),
  template_item_id   BIGINT        NOT NULL REFERENCES checklist_template_item(id),
  result_code        SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (result_code / 100 = 41),
  numeric_value      NUMERIC(12,3),                                         -- TDD Part B / takeover readings; NULL when non-numeric
  remark             TEXT,                                                  -- NULL when no remark
  fix_needed_text    TEXT,                                                  -- DM-W91 (21-ch1)
  root_cause_text    TEXT,                                                  -- DM-W87 (21-ch1)
  critical_flagged   BOOLEAN       NOT NULL DEFAULT false,                  -- 21-ch1
  snag_category_code SMALLINT      REFERENCES state_codes(code) CHECK (snag_category_code IS NULL OR snag_category_code BETWEEN 9531 AND 9539), -- 25-ch5
  snag_is_critical   BOOLEAN,                                               -- 25-ch5
  photo_file_id      UUID          REFERENCES file_blob(id),                -- NOT NULL enforced by API when camera_first or requires_photo (DM-W309)
  answered_by        BIGINT        NOT NULL REFERENCES app_user(id),
  answered_at        TIMESTAMPTZ   NOT NULL,                                -- device capture time
  server_received_at TIMESTAMPTZ   NOT NULL DEFAULT now(),                  -- server receipt time (DM-W19)
  version            INTEGER       NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (checklist_run_id, template_item_id)
);
CREATE INDEX checklist_item_answer_run ON checklist_item_answer (checklist_run_id, result_code);

-- Table 45: approval_cycle (shared header for multi-approver or single-approver gates across all chapters, H9, 21-ch1, 22-ch2, 26-ch6, 27-ch7)
CREATE TABLE approval_cycle (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  kind_code                 SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (kind_code BETWEEN 9771 AND 9780 OR kind_code BETWEEN 9783 AND 9785),
  subject_table             TEXT        NOT NULL,
  subject_id                BIGINT      NOT NULL,
  subject_version           INTEGER     NOT NULL DEFAULT 1 CHECK (subject_version > 0),
  cycle_no                  INTEGER     NOT NULL CHECK (cycle_no > 0),
  round_no                  SMALLINT    NOT NULL DEFAULT 1 CHECK (round_no > 0), -- 21-ch1 partial reopen rounds
  what_to_check_template_id BIGINT      REFERENCES checklist_template(id),  -- NULL if no what-to-check list loaded (DM-W365)
  direction_note            TEXT,                                           -- Project Head direction after 2 revisions (21-ch1)
  direction_by              BIGINT      REFERENCES app_user(id),
  direction_at              TIMESTAMPTZ,
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  opened_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at                 TIMESTAMPTZ,                                    -- NULL while open
  UNIQUE (store_id, kind_code, subject_id, cycle_no)
);
CREATE INDEX approval_cycle_store_open ON approval_cycle (store_id, kind_code) WHERE closed_at IS NULL;

-- Table 46: approval_turn (one approver's independent decision inside a cycle/round, place 11; frozen once decided; 21-ch1, 22-ch2, 27-ch7)
-- No outside_understanding_rely column (withdrawn by DM-W362). due_at nullable for no-limit steps (7.H per DM-W356).
CREATE TABLE approval_turn (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  approval_cycle_id    BIGINT      NOT NULL REFERENCES approval_cycle(id),
  round_no             SMALLINT    NOT NULL DEFAULT 1 CHECK (round_no > 0), -- 21-ch1
  sequence_order       SMALLINT    NOT NULL DEFAULT 1 CHECK (sequence_order IN (1, 2)), -- 27-ch7 M74 sequential CPO->CEO
  approver_role_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (approver_role_code BETWEEN 9001 AND 9099),
  assigned_user_id     BIGINT      REFERENCES app_user(id),                 -- NULL when any holder of role in city/scope may act
  status_code          SMALLINT    NOT NULL DEFAULT 1101 REFERENCES state_codes(code) CHECK (status_code / 100 = 11),
  due_at               TIMESTAMPTZ,                                         -- NULL on no-limit gates such as 7.H (DM-W356, 27-ch7 M74)
  decided_by           BIGINT      REFERENCES app_user(id),                 -- NULL while 1101 Waiting
  decided_at           TIMESTAMPTZ,                                         -- NULL while 1101 Waiting; freezes row once set
  justification        TEXT,                                                -- required for 1104 Overruled; optional/used for 1105 Rejected & 1.C
  rejection_reason     TEXT,                                                -- required with or instead of justification on 1105 Rejected (DM-W7, 21-ch1)
  overruled_turn_id    BIGINT      REFERENCES approval_turn(id),            -- Retail Head override target (DM-W34)
  overruled_by         BIGINT      REFERENCES app_user(id),                 -- Retail Head overrule actor (21-ch1)
  overruled_at         TIMESTAMPTZ,
  part_scope_key       TEXT,                                                -- returned part key for partial re-review (DM-W31)
  replaces_turn_id     BIGINT      REFERENCES approval_turn(id),            -- 21-ch1
  carried_from_turn_id BIGINT      REFERENCES approval_turn(id),            -- DM-W31 unaffected approval provenance (21-ch1)
  tdd_a_version_no     INTEGER,                                             -- 21-ch1
  tdd_b_version_no     INTEGER,                                             -- 21-ch1
  design_rule_id       BIGINT      REFERENCES design_rule_book_row(id),     -- 22-ch2 design rule citation
  no_rule_written      BOOLEAN     NOT NULL DEFAULT false,                  -- 22-ch2
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (approval_cycle_id, round_no, approver_role_code),
  CHECK ((status_code = 1101) = (decided_at IS NULL AND decided_by IS NULL)),
  CHECK (status_code <> 1104 OR (justification IS NOT NULL AND overruled_by IS NOT NULL AND overruled_at IS NOT NULL)),
  CHECK (status_code <> 1105 OR (justification IS NOT NULL OR rejection_reason IS NOT NULL))
);
CREATE INDEX approval_turn_waiting ON approval_turn (assigned_user_id, due_at) WHERE status_code = 1101;
CREATE INDEX approval_turn_cycle_round ON approval_turn (approval_cycle_id, round_no);

CREATE FUNCTION approval_turn_freeze_decided() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'approval_turn: decisions cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF OLD.decided_at IS NOT NULL THEN
    RAISE EXCEPTION 'approval_turn: a decided turn is frozen; open a new cycle/round for re-review (DM-W26, E5)'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER approval_turn_freeze_decided BEFORE UPDATE OR DELETE ON approval_turn
  FOR EACH ROW EXECUTE FUNCTION approval_turn_freeze_decided();

-- Table 47: revision_point (point-by-point return comments and replies H4/DM-W31/DM-W32, 20-shared, 21-ch1, 22-ch2)
CREATE TABLE revision_point (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  approval_turn_id      BIGINT      REFERENCES approval_turn(id),           -- NULL for Finance returns / non-cycle returns
  round_no              SMALLINT    NOT NULL DEFAULT 1 CHECK (round_no > 0), -- 21-ch1
  subject_table         TEXT        NOT NULL,
  subject_id            TEXT        NOT NULL,                               -- BIGINT::text or UUIDv7::text
  target_part_code      SMALLINT    REFERENCES state_codes(code) CHECK (target_part_code IS NULL OR target_part_code IN (9761, 9762, 9528, 9529, 9530)), -- 21-ch1
  part_ref              TEXT        NOT NULL DEFAULT '',                    -- section/item/drawing reference
  design_rule_ref       TEXT,                                               -- governing design rule code (DM-W112, 20-shared)
  design_rule_id        BIGINT      REFERENCES design_rule_book_row(id),    -- 22-ch2
  no_rule_written       BOOLEAN     NOT NULL DEFAULT false,                 -- 22-ch2
  needs_rule_exception  BOOLEAN     NOT NULL DEFAULT false,                 -- 22-ch2
  exception_approved_by BIGINT      REFERENCES app_user(id),                -- 22-ch2 Retail Head exception
  point_text            TEXT        NOT NULL,
  requires_new_photo    BOOLEAN     NOT NULL DEFAULT false,                 -- physical-fix snag revision points needing fresh 9301 photo (DM-W32, 25-ch5 M50)
  raised_by             BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  reply_text            TEXT,                                               -- NULL until answered; blocks resubmit while NULL (DM-W32)
  reply_file_id         UUID        REFERENCES file_blob(id),               -- optional proof attachment
  replied_by            BIGINT      REFERENCES app_user(id),
  replied_at            TIMESTAMPTZ,
  resolved_at           TIMESTAMPTZ,                                        -- NULL until accepted/closed
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((reply_text IS NULL AND reply_file_id IS NULL) = (replied_at IS NULL))
);
CREATE INDEX revision_point_turn ON revision_point (approval_turn_id) WHERE approval_turn_id IS NOT NULL;
CREATE INDEX revision_point_subject ON revision_point (store_id, subject_table, subject_id);
CREATE INDEX revision_point_open ON revision_point (store_id, subject_table, subject_id) WHERE resolved_at IS NULL;

-- =============================================================================
-- SECTION 6: CHAPTER 1 — PROPERTY HUNT TO SITE HANDOVER (SLICE 005)
-- =============================================================================

-- Table 48: store_stage_plan (one-time PM-confirmed baseline start dates; planned_days fixed, DM-W291, DM-W364)
CREATE TABLE store_stage_plan (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id        BIGINT      NOT NULL REFERENCES store(id),
  stage_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (stage_code IN (9741, 9742, 9743, 9744)),
  planned_days    SMALLINT    NOT NULL CHECK (planned_days > 0),            -- 10 design, 5 procurement, 16 construction, 7 snag (PRD H22/H24 draft; NEW-14)
  proposed_start  DATE        NOT NULL,
  confirmed_start DATE,                                                     -- NULL until PM confirms baseline once
  confirmed_by    BIGINT      REFERENCES app_user(id),
  confirmed_at    TIMESTAMPTZ,
  version         INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),      -- optimistic lock (16 §7.1)
  UNIQUE (store_id, stage_code),
  CHECK ((confirmed_start IS NULL) = (confirmed_at IS NULL)),
  CHECK ((confirmed_by IS NULL) = (confirmed_at IS NULL))
);

CREATE FUNCTION store_stage_plan_once() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'store_stage_plan: baseline rows cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF OLD.confirmed_at IS NOT NULL THEN
    RAISE EXCEPTION 'store_stage_plan: the baseline is confirmed once (DM-W291, E5)' USING ERRCODE = '55000';
  END IF;
  IF NEW.planned_days <> OLD.planned_days THEN
    RAISE EXCEPTION 'store_stage_plan: planned_days stay fixed (DM-W364)' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_stage_plan_once BEFORE UPDATE OR DELETE ON store_stage_plan
  FOR EACH ROW EXECUTE FUNCTION store_stage_plan_once();

-- Table 48a: tdd_draft (UUIDv7 mobile-offline pre-submit TDD drafts without premature store rows, DM-W133, 21-ch1)
CREATE TABLE tdd_draft (
  id                   UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id             BIGINT      REFERENCES store(id),                    -- NULL before first Part A submit
  part_code            SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (part_code IN (9761, 9762)),
  owner_user_id        BIGINT      NOT NULL REFERENCES app_user(id),
  payload_json         JSONB       NOT NULL DEFAULT '{}'::jsonb,
  pm_risk_confirmed_by BIGINT      REFERENCES app_user(id),
  pm_risk_confirmed_at TIMESTAMPTZ,
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at         TIMESTAMPTZ
);
CREATE UNIQUE INDEX tdd_draft_active_store_part
  ON tdd_draft (store_id, part_code) WHERE store_id IS NOT NULL AND submitted_at IS NULL;

-- Table 49: tdd_assessment (append-only versioned TDD Part A 9761 & Part B 9762 submissions, 21-ch1)
CREATE TABLE tdd_assessment (
  id                      BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT       NOT NULL REFERENCES store(id),
  part_code               SMALLINT     NOT NULL REFERENCES state_codes(code) CHECK (part_code IN (9761, 9762)),
  version_no              INTEGER      NOT NULL CHECK (version_no > 0),
  template_version_id     BIGINT       REFERENCES master_version(id),       -- 21-ch1
  doc_template_version_id BIGINT       REFERENCES master_version(id),       -- 21-ch1
  checklist_run_id        BIGINT       REFERENCES checklist_run(id),        -- nullable for draft/doc-only Part A (21-ch1)
  fitment_score           NUMERIC(6,2),                                     -- NULL on Part A or if not scored
  has_risk                BOOLEAN      NOT NULL DEFAULT false,              -- triggers CFO on Part C when true (DM-W34, DM-W439)
  risk_summary            TEXT,                                             -- NULL when has_risk = false
  risk_summary_json       JSONB        NOT NULL DEFAULT '{}'::jsonb,        -- 21-ch1 structured risk breakdown
  photo_report_file_id    UUID         REFERENCES file_blob(id),            -- 21-ch1 deterministic Part B photo PDF (9376)
  pm_risk_confirmed_by    BIGINT       REFERENCES app_user(id),             -- PM risk confirmation (DM-W138)
  pm_risk_confirmed_at    TIMESTAMPTZ,
  pm_risk_note            TEXT,
  submitted_by            BIGINT       NOT NULL REFERENCES app_user(id),
  submitted_at            TIMESTAMPTZ  NOT NULL,                            -- phone clock, shown only
  server_received_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),              -- authoritative clock (DM-W19)
  answers_json            JSONB        NOT NULL DEFAULT '{}'::jsonb,        -- snapshot of readings/flags
  UNIQUE (store_id, part_code, version_no),
  CHECK (NOT has_risk OR risk_summary IS NOT NULL)
);
CREATE TRIGGER tdd_assessment_append_only BEFORE UPDATE OR DELETE ON tdd_assessment
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 49a: tdd_risk_note_confirmation (append-only PM online risk-note attestations, DM-W138, E5, 21-ch1)
CREATE TABLE tdd_risk_note_confirmation (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  tdd_assessment_id       BIGINT      NOT NULL REFERENCES tdd_assessment(id),
  risk_treatment_text     TEXT        NOT NULL,
  remaining_exposure_text TEXT        NOT NULL,
  confirmed_by            BIGINT      NOT NULL REFERENCES app_user(id),
  confirmed_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER tdd_risk_note_confirmation_append_only BEFORE UPDATE OR DELETE ON tdd_risk_note_confirmation
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 49b: accepted_risk_entry (append-only ledger of accepted risks, overrides & settlements, E1/E5, 21-ch1)
CREATE TABLE accepted_risk_entry (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  entry_kind_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (entry_kind_code BETWEEN 9391 AND 9398), -- E1 fix (replaces TEXT entry_kind)
  subject_table        TEXT        NOT NULL,
  subject_id           BIGINT      NOT NULL,
  item_ref             TEXT,
  relied_facts_json    JSONB       NOT NULL DEFAULT '[]'::jsonb,
  justification        TEXT        NOT NULL,
  decided_by           BIGINT      NOT NULL REFERENCES app_user(id),
  decided_by_role_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (decided_by_role_code BETWEEN 9001 AND 9099),
  decided_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX accepted_risk_entry_store ON accepted_risk_entry (store_id, decided_at DESC);
CREATE TRIGGER accepted_risk_entry_append_only BEFORE UPDATE OR DELETE ON accepted_risk_entry
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 50: hard_blocker (project freeze, deviation approval, head-accepted release, place 15, DM-W305, 21-ch1 OQ #4 fix)
CREATE TABLE hard_blocker (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  source_item_ref       TEXT,                                               -- TDD item code if raised from TDD; NULL if ad-hoc
  raised_by             BIGINT      NOT NULL REFERENCES app_user(id),
  submitter_user_id     BIGINT      REFERENCES app_user(id),                -- passes to PM on Ch 4 Day 1 (G-ch1-06, 21-ch1)
  description           TEXT        NOT NULL,
  status_code           SMALLINT    NOT NULL DEFAULT 1510 REFERENCES state_codes(code) CHECK (status_code / 100 = 15),
  evidence_file_id      UUID        REFERENCES file_blob(id),               -- photo/doc proving blocker
  deviation_version_no  INTEGER     NOT NULL DEFAULT 0 CHECK (deviation_version_no >= 0), -- 21-ch1
  deviation_text        TEXT,                                               -- 21-ch1
  deviation_cost_paise  BIGINT      CHECK (deviation_cost_paise IS NULL OR deviation_cost_paise >= 0), -- E3 (21-ch1)
  currency_code         CHAR(3)     NOT NULL DEFAULT 'INR',                 -- E3 currency paired with deviation_cost_paise
  deviation_cycle_id    BIGINT      REFERENCES approval_cycle(id),          -- Retail Head + Project Head deviation gate
  removal_evidence_note TEXT,                                               -- PM removal proof note
  removal_file_id       UUID        REFERENCES file_blob(id),               -- PM removal proof file
  evidence_submitted_by BIGINT      REFERENCES app_user(id),
  evidence_submitted_at TIMESTAMPTZ,
  re_raise_reason       TEXT,                                               -- 21-ch1
  opened_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  released_by           BIGINT      REFERENCES app_user(id),                -- Retail Head or Project Head (DM-W305)
  released_at           TIMESTAMPTZ,
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((status_code IN (1520, 1540)) = (released_at IS NOT NULL AND released_by IS NOT NULL)), -- 21-ch1 OQ #4 fix: both 1520 & 1540 lift freeze
  CHECK (status_code <> 1530 OR (evidence_submitted_by IS NOT NULL AND evidence_submitted_at IS NOT NULL))
);
CREATE INDEX hard_blocker_open ON hard_blocker (store_id) WHERE status_code IN (1510, 1530);

-- Table 51: handover_condition (PM conditions, Hunting ack, 4 shortfall cases, Retail Head understanding, place 13, 21-ch1)
CREATE TABLE handover_condition (
  id                           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                     BIGINT      NOT NULL REFERENCES store(id),
  source_tdd_ref               TEXT,                                        -- TDD Part B item ref; NULL if added manually
  ai_run_id                    BIGINT      REFERENCES ai_run(id),           -- R1 advisory draft; NULL if written manually
  written_by                   BIGINT      NOT NULL REFERENCES app_user(id),
  condition_text               TEXT        NOT NULL,
  root_cause                   TEXT        NOT NULL DEFAULT '',             -- DM-W87 (21-ch1)
  cost_or_problem_impact       TEXT,                                        -- 21-ch1
  status_code                  SMALLINT    NOT NULL DEFAULT 1301 REFERENCES state_codes(code) CHECK (status_code / 100 = 13),
  pm_confirmed_by              BIGINT      REFERENCES app_user(id),         -- 21-ch1
  pm_confirmed_at              TIMESTAMPTZ,
  shortfall_case_code          SMALLINT    REFERENCES state_codes(code) CHECK (shortfall_case_code IS NULL OR shortfall_case_code BETWEEN 9765 AND 9768),
  clause_ref                   TEXT,                                        -- 21-ch1
  clause_file_id               UUID        REFERENCES file_blob(id),        -- 21-ch1
  clause_exception_status_code SMALLINT    REFERENCES state_codes(code) CHECK (clause_exception_status_code IS NULL OR clause_exception_status_code BETWEEN 9465 AND 9467), -- 21-ch1
  melento_carry_confirmed_by   BIGINT      REFERENCES app_user(id),         -- 21-ch1
  melento_carry_confirmed_at   TIMESTAMPTZ,
  outside_deadline_date        DATE,                                        -- deadline when shortfall_case_code = 9767
  outside_terms_text           TEXT,                                        -- 21-ch1
  acknowledged_by              BIGINT      REFERENCES app_user(id),
  acknowledged_at              TIMESTAMPTZ,
  is_outside_understanding     BOOLEAN     NOT NULL DEFAULT false,
  understanding_code           SMALLINT    REFERENCES state_codes(code) CHECK (understanding_code IS NULL OR understanding_code IN (9781, 9782)),
  decided_by                   BIGINT      REFERENCES app_user(id),         -- Retail Head alone (DM-W362)
  decided_at                   TIMESTAMPTZ,
  go_ahead_status_code         SMALLINT    REFERENCES state_codes(code) CHECK (go_ahead_status_code IS NULL OR go_ahead_status_code BETWEEN 9481 AND 9484), -- 21-ch1 §12.2 (9484 DM-W97)
  go_ahead_reason              TEXT,
  go_ahead_by                  BIGINT      REFERENCES app_user(id),
  go_ahead_at                  TIMESTAMPTZ,
  risk_accepted_by             BIGINT      REFERENCES app_user(id),         -- DM-W360
  proj_head_eval_code          SMALLINT    REFERENCES state_codes(code) CHECK (proj_head_eval_code IS NULL OR proj_head_eval_code IN (9475, 9476)), -- 21-ch1
  proj_head_eval_reason        TEXT,
  proj_head_eval_by            BIGINT      REFERENCES app_user(id),
  proj_head_eval_at            TIMESTAMPTZ,
  vp_settle_code               SMALLINT    REFERENCES state_codes(code) CHECK (vp_settle_code IS NULL OR vp_settle_code BETWEEN 9477 AND 9479), -- 21-ch1
  vp_settle_reason             TEXT,
  vp_settle_by                 BIGINT      REFERENCES app_user(id),
  vp_settle_at                 TIMESTAMPTZ,
  pm_risk_rating_code          SMALLINT    REFERENCES state_codes(code) CHECK (pm_risk_rating_code IS NULL OR pm_risk_rating_code IN (9475, 9476)), -- 21-ch1
  pm_risks_and_fixes_text      TEXT,
  landlord_proof_file_id       UUID        REFERENCES file_blob(id),        -- 21-ch1
  landlord_proof_status_code   SMALLINT    REFERENCES state_codes(code) CHECK (landlord_proof_status_code IS NULL OR landlord_proof_status_code BETWEEN 9461 AND 9463), -- 21-ch1
  landlord_proof_review_note   TEXT,
  landlord_proof_reviewed_by   BIGINT      REFERENCES app_user(id),
  landlord_proof_reviewed_at   TIMESTAMPTZ,
  org_estimate_approved_id  BIGINT,                                      -- FK to unmet_condition_estimate added below
  not_met_by_hunting           BOOLEAN     NOT NULL DEFAULT false,          -- DM-W85 (21-ch1)
  pm_flag_note                 TEXT,
  unmet_estimate_paise         BIGINT      CHECK (unmet_estimate_paise IS NULL OR unmet_estimate_paise >= 0), -- 1.C Org cost transfer (E3)
  currency_code                CHAR(3)     NOT NULL DEFAULT 'INR',
  version                      INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (understanding_code IS NULL OR is_outside_understanding),
  CHECK ((understanding_code IS NULL) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE INDEX handover_condition_store_status ON handover_condition (store_id, status_code);

-- Table 51a: unmet_condition_estimate (append-only versioned 1.C Org cost-transfer estimates, E3, E5, 21-ch1)
CREATE TABLE unmet_condition_estimate (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  handover_condition_id   BIGINT      NOT NULL REFERENCES handover_condition(id),
  version_no              INTEGER     NOT NULL CHECK (version_no > 0),
  lines_json              JSONB       NOT NULL,                             -- [{ description, amount_paise, tax_paise }]
  subtotal_paise          BIGINT      NOT NULL CHECK (subtotal_paise >= 0),
  tax_paise               BIGINT      NOT NULL CHECK (tax_paise >= 0),
  total_paise             BIGINT      NOT NULL CHECK (total_paise = subtotal_paise + tax_paise),
  currency_code           CHAR(3)     NOT NULL DEFAULT 'INR',
  timing_consequence_note TEXT,
  approval_cycle_id       BIGINT      REFERENCES approval_cycle(id),
  submitted_by            BIGINT      NOT NULL REFERENCES app_user(id),
  server_received_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (handover_condition_id, version_no)
);
CREATE TRIGGER unmet_condition_estimate_append_only BEFORE UPDATE OR DELETE ON unmet_condition_estimate
  FOR EACH ROW EXECUTE FUNCTION append_only();

ALTER TABLE handover_condition
  ADD CONSTRAINT handover_condition_estimate_fk
  FOREIGN KEY (org_estimate_approved_id) REFERENCES unmet_condition_estimate(id);

-- Table 52: agreement_record (append-only versioned Melento signing & rent dates, place 12, DM-W311, DM-W363, 21-ch1)
CREATE TABLE agreement_record (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  version_no              INTEGER     NOT NULL CHECK (version_no > 0),
  status_code             SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (status_code / 100 = 12),
  signed_file_id          UUID        REFERENCES file_blob(id),             -- NULL while 1201 Not signed
  is_signed_confirmed     BOOLEAN     NOT NULL DEFAULT false,               -- DM-W56 (21-ch1)
  signed_on               DATE,                                             -- NULL while 1201
  committed_handover_date DATE,                                             -- NULL while 1201
  rent_free_start_date    DATE,
  rent_free_days          SMALLINT    CHECK (rent_free_days IS NULL OR rent_free_days >= 0),
  rent_start_date         DATE,
  handover_source_clause  TEXT,                                             -- 21-ch1
  rent_source_clause      TEXT,
  melento_ref             TEXT,                                             -- external Melento reference (A14)
  rent_confirmed_by       BIGINT      REFERENCES app_user(id),
  rent_confirmed_at       TIMESTAMPTZ,
  finance_seen_by         BIGINT      REFERENCES app_user(id),              -- DM-W94 (21-ch1)
  finance_seen_at         TIMESTAMPTZ,
  finance_returned_by     BIGINT      REFERENCES app_user(id),              -- 21-ch1
  finance_returned_at     TIMESTAMPTZ,
  finance_returned_reason TEXT,
  recorded_by             BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  correction_reason       TEXT,                                             -- required when version_no > 1 unless Finance seen/returned (DM-W363)
  UNIQUE (store_id, version_no),
  CHECK (version_no = 1 OR correction_reason IS NOT NULL OR finance_seen_at IS NOT NULL OR finance_returned_at IS NOT NULL),
  CHECK (status_code <> 1202 OR (signed_file_id IS NOT NULL AND is_signed_confirmed = true AND signed_on IS NOT NULL AND committed_handover_date IS NOT NULL))
);
CREATE TRIGGER agreement_record_append_only BEFORE UPDATE OR DELETE ON agreement_record
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 53: site_handover_claim (landlord handover claim T, PM confirm T+k holding T, or refuse, place 14, 21-ch1, 29-reports)
-- No impact-notes column (DM-W424); refusal routes to store.created_by (DM-W393, DM-W427).
CREATE TABLE site_handover_claim (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  claim_no             SMALLINT    NOT NULL CHECK (claim_no > 0),
  claimed_by           BIGINT      NOT NULL REFERENCES app_user(id),
  claimed_by_role_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (claimed_by_role_code IN (9001, 9004, 9005)),
  claimed_date         DATE        NOT NULL,                                -- T; never overwritten on confirm (DM-W348, E18)
  claimed_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  claim_note           TEXT,                                                -- 21-ch1
  pm_due_usual_at      TIMESTAMPTZ NOT NULL,
  pm_due_max_at        TIMESTAMPTZ NOT NULL,
  status_code          SMALLINT    NOT NULL DEFAULT 1401 REFERENCES state_codes(code) CHECK (status_code / 100 = 14),
  decided_by           BIGINT      REFERENCES app_user(id),                 -- assigned PM
  decided_at           TIMESTAMPTZ,                                         -- T+k server receipt; freezes row once set
  refusal_reason       TEXT,                                                -- required on 1403 Refused
  returned_to_user_id  BIGINT      REFERENCES app_user(id),                 -- store.created_by on 1403 (DM-W427)
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, claim_no),
  CHECK (status_code <> 1403 OR (refusal_reason IS NOT NULL AND returned_to_user_id IS NOT NULL)),
  CHECK ((status_code = 1401) = (decided_at IS NULL AND decided_by IS NULL))
);
CREATE UNIQUE INDEX site_handover_claim_one_live
  ON site_handover_claim (store_id) WHERE status_code IN (1401, 1402);
CREATE INDEX site_handover_claim_refused_idx
  ON site_handover_claim (store_id, claim_no DESC) WHERE status_code = 1403;

CREATE FUNCTION site_handover_claim_freeze_decided() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'site_handover_claim: claims cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF OLD.decided_at IS NOT NULL THEN
    RAISE EXCEPTION 'site_handover_claim: decided claim is frozen; insert claim_no + 1 (DM-W348, E5)'
      USING ERRCODE = '55000';
  END IF;
  IF NEW.claimed_date <> OLD.claimed_date THEN
    RAISE EXCEPTION 'site_handover_claim: claimed_date T cannot be overwritten (DM-W348, E18)'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER site_handover_claim_freeze_decided BEFORE UPDATE OR DELETE ON site_handover_claim
  FOR EACH ROW EXECUTE FUNCTION site_handover_claim_freeze_decided();

-- Table 53a: store_city_correction (append-only Project Head city-correction reason ledger outside audit_event.delta_json, E5, E19, 21-ch1 §12.1, RLS)
CREATE TABLE store_city_correction (
  id               BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id         BIGINT      NOT NULL REFERENCES store(id),
  previous_city_id BIGINT      NOT NULL REFERENCES city(id),
  new_city_id      BIGINT      NOT NULL REFERENCES city(id),
  reason           TEXT        NOT NULL CHECK (length(btrim(reason)) >= 5),
  corrected_by     BIGINT      NOT NULL REFERENCES app_user(id),
  corrected_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (new_city_id <> previous_city_id)
);
CREATE INDEX store_city_correction_store ON store_city_correction (store_id, corrected_at DESC);
CREATE TRIGGER store_city_correction_append_only BEFORE UPDATE OR DELETE ON store_city_correction
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- =============================================================================
-- SECTION 7: CHAPTER 2 — DESIGN (SLICE 006)
-- =============================================================================

CREATE SEQUENCE design_bundle_seq START 1;

-- Table 54: design_deliverable (versioned SDR & clubbed 3D+GFC+BOQ submissions, place 20, DM-W351, DM-W365, DM-W440, DM-W441, RLS)
CREATE TABLE design_deliverable (
  id                           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                     BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id            BIGINT      REFERENCES vendor_company(id),   -- design agency company (22-ch2)
  deliverable_kind_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (deliverable_kind_code BETWEEN 9746 AND 9749),
  submission_bundle_id         BIGINT,                                      -- shared bundle token from design_bundle_seq linking clubbed 3D+GFC+BOQ (DM-W351); NULL for SDR
  version_no                   INTEGER     NOT NULL CHECK (version_no > 0),
  status_code                  SMALLINT    NOT NULL DEFAULT 2001 REFERENCES state_codes(code) CHECK (status_code / 100 = 20),
  template_version_id          BIGINT      REFERENCES master_version(id),
  started_from_sqft            SMALLINT    CHECK (started_from_sqft IS NULL OR started_from_sqft IN (100, 200, 300)),
  file_id                      UUID        REFERENCES file_blob(id),        -- NULL only while 2001 Not started
  parsed_document_id           BIGINT      REFERENCES parsed_document(id),  -- non-NULL for parsed SDR / unpriced BOQ Excel (DM-W429)
  reused_from_tdd_id           BIGINT      REFERENCES tdd_assessment(id),   -- 22-ch2 SDR photo reuse provenance
  revision_count               SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0),
  approval_cycle_id            BIGINT      REFERENCES approval_cycle(id),
  occupied_access_requested_at TIMESTAMPTZ,                                 -- occupied-store SDR access clock (1d PM confirm, DM-W377)
  occupied_access_confirmed_by BIGINT      REFERENCES app_user(id),
  occupied_access_confirmed_at TIMESTAMPTZ,
  submitted_by                 BIGINT      REFERENCES app_user(id),
  submitted_at                 TIMESTAMPTZ,
  acked_by                     BIGINT      REFERENCES app_user(id),         -- PM SDR ack (22-ch2)
  acked_at                     TIMESTAMPTZ,
  agency_design_days           SMALLINT    CHECK (agency_design_days IS NULL OR agency_design_days >= 0), -- pause-adjusted agency clock on 2.3 approval (DM-W226, DM-W343, 22-ch2 M20)
  version                      INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, deliverable_kind_code, version_no),
  CHECK (status_code = 2001 OR (file_id IS NOT NULL AND submitted_by IS NOT NULL AND submitted_at IS NOT NULL))
);
CREATE INDEX design_deliverable_store_status ON design_deliverable (store_id, deliverable_kind_code, status_code);
CREATE INDEX design_deliverable_bundle ON design_deliverable (store_id, submission_bundle_id) WHERE submission_bundle_id IS NOT NULL;

-- Table 54a: sdr_rfi (SDR questions & upload replies, place 26, 22-ch2, RLS)
CREATE TABLE sdr_rfi (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  sdr_deliverable_id         BIGINT      NOT NULL REFERENCES design_deliverable(id),
  status_code                SMALLINT    NOT NULL DEFAULT 2610 REFERENCES state_codes(code) CHECK (status_code / 100 = 26),
  question_text              TEXT        NOT NULL,
  asked_by                   BIGINT      NOT NULL REFERENCES app_user(id),
  asked_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
  answer_text                TEXT,
  answered_by                BIGINT      REFERENCES app_user(id),
  answered_at                TIMESTAMPTZ,
  answered_by_deliverable_id BIGINT      REFERENCES design_deliverable(id),
  closed_at                  TIMESTAMPTZ,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX sdr_rfi_store ON sdr_rfi (store_id, status_code);

-- Table 54b: sdr_access_request (occupied-store SDR access request & 1d PM confirm, place 27, DM-W377, 22-ch2, RLS)
CREATE TABLE sdr_access_request (
  id           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id     BIGINT      NOT NULL REFERENCES store(id),
  status_code  SMALLINT    NOT NULL DEFAULT 2710 REFERENCES state_codes(code) CHECK (status_code / 100 = 27),
  note         TEXT        NOT NULL,
  requested_by BIGINT      NOT NULL REFERENCES app_user(id),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_at       TIMESTAMPTZ NOT NULL,
  confirmed_by BIGINT      REFERENCES app_user(id),
  confirmed_at TIMESTAMPTZ,
  access_date  DATE,
  version      INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 2720) = (confirmed_at IS NOT NULL))
);
CREATE UNIQUE INDEX sdr_access_request_one_open ON sdr_access_request (store_id) WHERE status_code = 2710;

-- Table 54c: sdr_missing_input (missing SDR inputs owed by an internal role, DM-W196, 22-ch2, RLS)
CREATE TABLE sdr_missing_input (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  input_label        TEXT        NOT NULL,
  owed_by_role_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (owed_by_role_code BETWEEN 9001 AND 9099),
  asked_by           BIGINT      NOT NULL REFERENCES app_user(id),
  asked_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_by        BIGINT      REFERENCES app_user(id),
  resolved_at        TIMESTAMPTZ,
  resolution_note    TEXT,
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX sdr_missing_input_store ON sdr_missing_input (store_id) WHERE resolved_at IS NULL;

-- Table 55: design_pack (versioned 2.F release & 2.G PM review, place 22; NO Design PO fee, DM-W428, DM-W432, DM-W441, RLS)
CREATE TABLE design_pack (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  version_no            INTEGER     NOT NULL CHECK (version_no > 0),
  status_code           SMALLINT    NOT NULL DEFAULT 2201 REFERENCES state_codes(code) CHECK (status_code / 100 = 22),
  started_from_sqft     SMALLINT    CHECK (started_from_sqft IS NULL OR started_from_sqft IN (100, 200, 300)),
  render_deliverable_id BIGINT      NOT NULL REFERENCES design_deliverable(id),
  gfc_deliverable_id    BIGINT      NOT NULL REFERENCES design_deliverable(id),
  boq_deliverable_id    BIGINT      NOT NULL REFERENCES design_deliverable(id),
  released_by           BIGINT      REFERENCES app_user(id),                -- Retail Coordinator
  released_at           TIMESTAMPTZ,
  reviewed_by           BIGINT      REFERENCES app_user(id),                -- assigned PM
  accepted_at           TIMESTAMPTZ,
  site_visit_date       DATE,                                               -- 22-ch2
  change_request_note   TEXT,                                               -- required on 2203 Change requested
  approval_cycle_id     BIGINT      REFERENCES approval_cycle(id),
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, version_no),
  CHECK ((status_code IN (2202, 2203, 2204)) = (released_by IS NOT NULL AND released_at IS NOT NULL)),
  CHECK (status_code <> 2203 OR change_request_note IS NOT NULL),
  CHECK ((status_code = 2204) = (reviewed_by IS NOT NULL AND accepted_at IS NOT NULL))
);
CREATE INDEX design_pack_store_status ON design_pack (store_id, status_code);

-- Table 55a: design_pack_vm_file (append-only bindings for 5 named VM print slots, DM-W277, E5, 22-ch2, RLS)
CREATE TABLE design_pack_vm_file (
  id             BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id       BIGINT      NOT NULL REFERENCES store(id),
  design_pack_id BIGINT      NOT NULL REFERENCES design_pack(id),
  vm_slot_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (vm_slot_code BETWEEN 9515 AND 9519),
  file_id        UUID        NOT NULL REFERENCES file_blob(id),
  link_id        BIGINT      NOT NULL REFERENCES store_file_link(id),
  uploaded_by    BIGINT      NOT NULL REFERENCES app_user(id),
  uploaded_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (design_pack_id, vm_slot_code, link_id)
);
CREATE INDEX design_pack_vm_file_pack_slot_latest
  ON design_pack_vm_file (design_pack_id, vm_slot_code, id DESC);
CREATE TRIGGER design_pack_vm_file_append_only BEFORE UPDATE OR DELETE ON design_pack_vm_file
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 55b: design_pack_issue (2.G pack discrepancies & site change requests, place 25, 22-ch2, RLS)
CREATE TABLE design_pack_issue (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  design_pack_id        BIGINT      NOT NULL REFERENCES design_pack(id),
  client_issue_uuid     UUID        UNIQUE,                                 -- offline phone dedupe
  issue_kind_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (issue_kind_code IN (9523, 9524)),
  status_code           SMALLINT    NOT NULL DEFAULT 2510 REFERENCES state_codes(code) CHECK (status_code / 100 = 25),
  note                  TEXT        NOT NULL,
  site_photo_file_id    UUID        REFERENCES file_blob(id),
  captured_at           TIMESTAMPTZ,
  raised_by             BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  answer_text           TEXT,
  answered_by           BIGINT      REFERENCES app_user(id),
  answered_at           TIMESTAMPTZ,
  returned_to_bundle_id BIGINT,
  resolved_in_pack_id   BIGINT      REFERENCES design_pack(id),
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX design_pack_issue_pack ON design_pack_issue (design_pack_id, status_code);

-- Table 56: design_deviation (zero-rupee design change request, place 23 Proposal, DM-W9, DM-W77: cost_delta_paise isolated in design_deviation_commercial, 22-ch2, RLS)
CREATE TABLE design_deviation (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  version_no              INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0), -- 22-ch2
  supersedes_deviation_id BIGINT      REFERENCES design_deviation(id),      -- 22-ch2
  status_code             SMALLINT    NOT NULL DEFAULT 2310 REFERENCES state_codes(code) CHECK (status_code / 100 = 23),
  requested_by            BIGINT      NOT NULL REFERENCES app_user(id),
  requested_by_role_code  SMALLINT    NOT NULL DEFAULT 9002 REFERENCES state_codes(code) CHECK (requested_by_role_code BETWEEN 9001 AND 9099), -- 22-ch2
  requested_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  description             TEXT        NOT NULL,
  affected_drawing_refs   TEXT,                                             -- NULL until PM/requester lists drawing sheet refs
  days_delta              SMALLINT,                                         -- signed days; NULL until PM assesses impact
  pm_assessed_by          BIGINT      REFERENCES app_user(id),
  pm_assessed_at          TIMESTAMPTZ,
  approval_cycle_id       BIGINT      REFERENCES approval_cycle(id),
  version                 INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1) -- optimistic lock (16 §7.1)
);
CREATE INDEX design_deviation_store_time ON design_deviation (store_id, requested_at DESC);

-- Table 56a: design_deviation_commercial (commercial-only cost delta for design_deviation behind DM-W77 / DM-W307 FORCE RLS, 22-ch2 M25)
CREATE TABLE design_deviation_commercial (
  design_deviation_id BIGINT      PRIMARY KEY REFERENCES design_deviation(id),
  store_id            BIGINT      NOT NULL REFERENCES store(id),
  cost_delta_paise    BIGINT      NOT NULL,                                 -- signed integer paise (E3)
  currency_code       CHAR(3)     NOT NULL DEFAULT 'INR',
  assessed_by         BIGINT      NOT NULL REFERENCES app_user(id),
  assessed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  version             INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)   -- optimistic lock (16 §7.1)
);
CREATE INDEX design_deviation_commercial_store ON design_deviation_commercial (store_id);

-- Table 57: vendor_allocation (store vendor selection per package for 2.B GC PI & 3.1 rate-card matching; no PO pool, DM-W428, DM-W432, 22-ch2)
CREATE TABLE vendor_allocation (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  po_type_code         SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  vendor_company_id    BIGINT      NOT NULL REFERENCES vendor_company(id),
  proposal_status_code SMALLINT    NOT NULL DEFAULT 2920 REFERENCES state_codes(code) CHECK (proposal_status_code IN (2910, 2920)), -- E1a fix: place 29 (2910 proposed, 2920 confirmed)
  selected_by          BIGINT      NOT NULL REFERENCES app_user(id),
  selected_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  active               BOOLEAN     NOT NULL DEFAULT true,
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)  -- optimistic lock (16 §7.1)
);
CREATE UNIQUE INDEX vendor_allocation_store_pkg_live
  ON vendor_allocation (store_id, po_type_code) WHERE active;

-- =============================================================================
-- SECTION 8: CHAPTER 3 — TENDERING & PROCUREMENT (SLICE 007; DM-W428 TO DM-W431)
-- =============================================================================

-- Table 58: store_boq_line (zero-rupee parsed unpriced 2.3 BOQ lines; all rates & amounts live in RLS-gated store_boq_line_commercial, DM-W77, DM-W307, DM-W429, DM-W430, DM-W458, 22-ch2, 23-ch3, RLS)
CREATE TABLE store_boq_line (
  id                    BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT        NOT NULL REFERENCES store(id),
  boq_version_no        INTEGER       NOT NULL CHECK (boq_version_no > 0),
  line_no               INTEGER       NOT NULL CHECK (line_no > 0),
  source_file_id        UUID          NOT NULL REFERENCES file_blob(id),
  parsed_document_id    BIGINT        NOT NULL REFERENCES parsed_document(id),
  started_from_sqft     SMALLINT      CHECK (started_from_sqft IS NULL OR started_from_sqft IN (100, 200, 300)),
  package_code          SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (package_code BETWEEN 9151 AND 9159), -- 9151..9159 incl. 9158 Services & 9159 Washroom work (BOQ-FORMAT.md)
  work_category         TEXT          NOT NULL,
  item_code             TEXT,                                               -- NULL for one-off bespoke items
  po_type_code          SMALLINT      NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  title                 TEXT          NOT NULL,
  specification         TEXT          NOT NULL,
  size_spec             TEXT,
  finish_spec           TEXT,
  where_to_buy          TEXT,
  image_file_id         UUID          REFERENCES file_blob(id),             -- extracted .xlsx row image (BOQ-FORMAT.md)
  unit                  TEXT          NOT NULL,
  unit_code             SMALLINT      REFERENCES state_codes(code) CHECK (unit_code IS NULL OR unit_code BETWEEN 9161 AND 9174), -- canonical unit code (22-ch2)
  quantity              NUMERIC(12,3) NOT NULL CHECK (quantity >= 0),
  store_remarks         TEXT,                                               -- per-store remarks (e.g. 'incl. 5% wastage')
  is_no_rc              BOOLEAN       NOT NULL DEFAULT false,               -- routes to 3.B Procurement 2-day pricing (DM-W430)
  rate_expired_on       DATE,                                               -- non-NULL when matched RC end_date passed (DM-W335)
  flag_codes_json       JSONB         NOT NULL DEFAULT '[]'::jsonb,         -- 23-ch3 deterministic check flags
  gfc_qty               NUMERIC(12,3) CHECK (gfc_qty IS NULL OR gfc_qty >= 0),
  gfc_match_status_code SMALLINT      REFERENCES state_codes(code) CHECK (gfc_match_status_code IS NULL OR gfc_match_status_code BETWEEN 9551 AND 9555),
  qty_variance_pct      NUMERIC(7,2),
  extra_fields_json     JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  version               INTEGER       NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT now(),
  UNIQUE (store_id, boq_version_no, line_no)
);
CREATE INDEX store_boq_line_store_ver_pkg ON store_boq_line (store_id, boq_version_no, package_code);
CREATE INDEX store_boq_line_no_rc ON store_boq_line (store_id, boq_version_no) WHERE is_no_rc;

-- Table 58a: store_boq_line_commercial (1:1 Ch 3 rate-contract match, rates, taxes & line amounts behind DM-W77 / DM-W307 FORCE RLS, zero vendor arm, 22-ch2 M25, 23-ch3)
CREATE TABLE store_boq_line_commercial (
  store_boq_line_id        BIGINT       PRIMARY KEY REFERENCES store_boq_line(id),
  store_id                 BIGINT       NOT NULL REFERENCES store(id),
  rate_contract_version_id BIGINT       REFERENCES rate_contract_version(id),
  rate_contract_line_id    BIGINT       REFERENCES rate_contract_line(id),  -- NULL when is_no_rc = true or unpriced
  rc_rate_paise            BIGINT       CHECK (rc_rate_paise IS NULL OR rc_rate_paise >= 0),
  rc_amount_paise          BIGINT       CHECK (rc_amount_paise IS NULL OR rc_amount_paise >= 0),
  matched_rate_paise       BIGINT       CHECK (matched_rate_paise IS NULL OR matched_rate_paise >= 0),
  effective_rate_paise     BIGINT       CHECK (effective_rate_paise IS NULL OR effective_rate_paise >= 0),
  tax_bp                   INTEGER      NOT NULL DEFAULT 1800 CHECK (tax_bp BETWEEN 0 AND 10000),
  line_amount_paise        BIGINT       CHECK (line_amount_paise IS NULL OR line_amount_paise >= 0),
  line_tax_paise           BIGINT       CHECK (line_tax_paise IS NULL OR line_tax_paise >= 0),
  quoted_rate_paise        BIGINT       CHECK (quoted_rate_paise IS NULL OR quoted_rate_paise >= 0),
  quoted_amount_paise      BIGINT       CHECK (quoted_amount_paise IS NULL OR quoted_amount_paise >= 0),
  currency_code            CHAR(3)      NOT NULL DEFAULT 'INR',
  rate_variance_pct        NUMERIC(7,2),
  rate_overridden          BOOLEAN      NOT NULL DEFAULT false,
  override_reason          TEXT,
  no_rc_priced_by          BIGINT       REFERENCES app_user(id),
  no_rc_priced_at          TIMESTAMPTZ,
  priced_by                BIGINT       REFERENCES app_user(id),
  priced_at                TIMESTAMPTZ,
  version                  INTEGER      NOT NULL DEFAULT 1 CHECK (version >= 1) -- optimistic lock (16 §7.1)
);
CREATE INDEX store_boq_line_commercial_store ON store_boq_line_commercial (store_id);

-- Table 59: store_estimate (package-wise capex estimate 3.3/3.4, place 30; zero auto-PO generation DM-W428, 23-ch3, RLS)
CREATE TABLE store_estimate (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  version_no                INTEGER     NOT NULL CHECK (version_no > 0),
  boq_version_no            INTEGER     NOT NULL CHECK (boq_version_no > 0),
  status_code               SMALLINT    NOT NULL DEFAULT 3001 REFERENCES state_codes(code) CHECK (status_code / 100 = 30),
  started_from_sqft         SMALLINT    CHECK (started_from_sqft IS NULL OR started_from_sqft IN (100, 200, 300)),
  boq_total_paise           BIGINT      NOT NULL CHECK (boq_total_paise >= 0),
  outside_boq_total_paise   BIGINT      NOT NULL DEFAULT 0 CHECK (outside_boq_total_paise >= 0),
  grand_total_paise         BIGINT      NOT NULL CHECK (grand_total_paise >= 0),
  tax_paise                 BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  currency_code             CHAR(3)     NOT NULL DEFAULT 'INR',
  pinned_rate_versions_json JSONB       NOT NULL DEFAULT '[]'::jsonb,       -- rate_contract_version IDs pinned at 3.1 (H15)
  priced_boq_file_id        UUID        REFERENCES file_blob(id),           -- 23-ch3
  capex_limit_version_id    BIGINT      NOT NULL REFERENCES master_version(id),
  approver_role_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (approver_role_code IN (9016, 9017)), -- cpo (<12L) or ceo (>=12L)
  approval_cycle_id         BIGINT      REFERENCES approval_cycle(id),
  revision_count            SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0), -- 23-ch3
  submitted_by              BIGINT      REFERENCES app_user(id),
  submitted_at              TIMESTAMPTZ,
  approved_by               BIGINT      REFERENCES app_user(id),            -- 23-ch3
  approved_at               TIMESTAMPTZ,
  proj_head_direction_note  TEXT,                                           -- 23-ch3
  proj_head_direction_by    BIGINT      REFERENCES app_user(id),
  proj_head_direction_at    TIMESTAMPTZ,
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, version_no),
  CHECK (grand_total_paise = boq_total_paise + outside_boq_total_paise),
  CHECK (status_code <> 3003 OR approved_at IS NOT NULL)
);
CREATE INDEX store_estimate_store_status ON store_estimate (store_id, status_code);

-- Table 59a: store_estimate_package (fixed-rate outside-BOQ packages 3.2: AC, IT, OSNE 9113, Signage, 23-ch3, commercial RLS)
CREATE TABLE store_estimate_package (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  store_estimate_id        BIGINT      NOT NULL REFERENCES store_estimate(id),
  po_type_code             SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  package_label            TEXT        NOT NULL CHECK (length(btrim(package_label)) BETWEEN 2 AND 120),
  vendor_company_id        BIGINT      REFERENCES vendor_company(id),
  rate_contract_version_id BIGINT      REFERENCES rate_contract_version(id),
  source_parsed_doc_id     BIGINT      REFERENCES parsed_document(id),
  base_amount_paise        BIGINT      NOT NULL CHECK (base_amount_paise >= 0),
  tax_paise                BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  currency_code            CHAR(3)     NOT NULL DEFAULT 'INR',
  active                   BOOLEAN     NOT NULL DEFAULT true,
  note                     TEXT,
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX store_estimate_package_est ON store_estimate_package (store_estimate_id) WHERE active = true;

-- Table 60: uploaded_po (non-commercial header for external POs uploaded at 3.6, place 31, DM-W428, DM-W430, 23-ch3, 29-reports, RLS)
-- Readable by all store-scoped roles + owning vendor (number, date, status only: zero amounts, rates, or commercial advance terms; held_advance_paise, is_zero_advance, and advance_terms_note live on uploaded_po_commercial per DM-W307 & DM-W415(d)).
CREATE TABLE uploaded_po (
  id                             BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                       BIGINT      NOT NULL REFERENCES store(id),
  po_number                      TEXT,                                      -- external commercial PO number; NULL while 3101 Requested
  po_type_code                   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  vendor_company_id              BIGINT      REFERENCES vendor_company(id), -- NULL allowed while 3101 Requested (23-ch3)
  source_file_id                 UUID        REFERENCES file_blob(id),      -- uploaded item-wise PO Excel; NULL while 3101
  parsed_document_id             BIGINT      REFERENCES parsed_document(id), -- NULL while 3101
  status_code                    SMALLINT    NOT NULL DEFAULT 3101 REFERENCES state_codes(code) CHECK (status_code / 100 = 31),
  requested_by                   BIGINT      NOT NULL REFERENCES app_user(id),
  requested_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),        -- starts 3-calendar-day md_37 upload clock (DM-W430)
  issued_date                    DATE,                                      -- external PO issue date parsed from Excel
  passed_by                      BIGINT      REFERENCES app_user(id),       -- 23-ch3
  passed_at                      TIMESTAMPTZ,
  uploaded_by                    BIGINT      REFERENCES app_user(id),
  uploaded_at                    TIMESTAMPTZ,
  confirmed_by                   BIGINT      REFERENCES app_user(id),
  confirmed_at                   TIMESTAMPTZ,
  expected_delivery_date         DATE,
  delivered_at                   TIMESTAMPTZ,
  advance_recorded_at            TIMESTAMPTZ,                               -- 23-ch3 (3103 Advance paid)
  ch2_gc_advance_pi_id           BIGINT,                                    -- FK to po_advance_pi added below (23-ch3 Ch 2 GC Rs 6L credit)
  cancelled_by                   BIGINT      REFERENCES app_user(id),       -- 23-ch3
  cancelled_at                   TIMESTAMPTZ,
  cancel_reason                  TEXT,                                      -- required on 3104 Cancelled (DM-W269)
  unadjusted_advance_flag        BOOLEAN     NOT NULL DEFAULT false,        -- DM-W374, DM-W375 (non-commercial boolean flag)
  advance_adjusted_by            BIGINT      REFERENCES app_user(id),
  advance_adjusted_at            TIMESTAMPTZ,
  advance_adjusted_note          TEXT,                                      -- 23-ch3
  advance_adjusted_proof_file_id UUID        REFERENCES file_blob(id),      -- 23-ch3
  is_carryover_import            BOOLEAN     NOT NULL DEFAULT false,        -- DM-W295 go-live carryover load
  version                        INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at                     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status_code IN (3101, 3104) OR (po_number IS NOT NULL AND vendor_company_id IS NOT NULL AND source_file_id IS NOT NULL AND parsed_document_id IS NOT NULL)),
  CHECK (status_code <> 3104 OR (cancelled_at IS NOT NULL AND cancel_reason IS NOT NULL))
);
CREATE UNIQUE INDEX uploaded_po_store_number_live
  ON uploaded_po (store_id, lower(btrim(po_number))) WHERE po_number IS NOT NULL AND status_code <> 3104;
CREATE UNIQUE INDEX uploaded_po_one_ch2_gc_credit
  ON uploaded_po (ch2_gc_advance_pi_id) WHERE ch2_gc_advance_pi_id IS NOT NULL AND status_code <> 3104;
CREATE INDEX uploaded_po_store_type_status ON uploaded_po (store_id, po_type_code, status_code);
CREATE INDEX uploaded_po_vendor ON uploaded_po (vendor_company_id, status_code) WHERE vendor_company_id IS NOT NULL;
CREATE INDEX uploaded_po_cancelled_unadj_idx
  ON uploaded_po (store_id, vendor_company_id) WHERE status_code = 3104 AND unadjusted_advance_flag AND advance_adjusted_at IS NULL;

-- Table 61: uploaded_po_commercial (restricted money, held advance, advance terms & retention terms behind DM-W307/DM-W415(d) RLS; no PO terms snapshot)
CREATE TABLE uploaded_po_commercial (
  uploaded_po_id     BIGINT      PRIMARY KEY REFERENCES uploaded_po(id),
  base_amount_paise  BIGINT      NOT NULL CHECK (base_amount_paise >= 0),   -- pre-tax (E3)
  tax_paise          BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  held_advance_paise BIGINT      NOT NULL DEFAULT 0 CHECK (held_advance_paise >= 0), -- DM-W307 fix: held advance stays behind commercial RLS (23-ch3)
  is_zero_advance    BOOLEAN     NOT NULL DEFAULT false,                    -- DM-W307/DM-W415(d) fix: commercial advance terms behind commercial RLS (23-ch3)
  advance_terms_note TEXT,                                                  -- DM-W307/DM-W415(d) fix: commercial advance terms behind commercial RLS (23-ch3)
  currency_code      CHAR(3)     NOT NULL DEFAULT 'INR',
  retention_bps      SMALLINT    NOT NULL DEFAULT 500 CHECK (retention_bps BETWEEN 0 AND 10000), -- 500 = 5%
  retention_months   SMALLINT    NOT NULL DEFAULT 12 CHECK (retention_months >= 0),              -- 6 or 12 months (md_41)
  source_file_id     UUID        NOT NULL REFERENCES file_blob(id),
  version_no         INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),   -- optimistic lock (16 §7.1)
  updated_by         BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Table 62: uploaded_po_line (parsed item-wise PO Excel lines linked to store_boq_line, DM-W430, DM-W458, DM-W307 RLS)
CREATE TABLE uploaded_po_line (
  id                BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  uploaded_po_id    BIGINT        NOT NULL REFERENCES uploaded_po(id),
  store_boq_line_id BIGINT        REFERENCES store_boq_line(id),            -- NULL for outside-BOQ fixed package items
  line_no           INTEGER       NOT NULL CHECK (line_no > 0),
  item_code         TEXT,
  description       TEXT          NOT NULL,
  unit              TEXT          NOT NULL,
  quantity          NUMERIC(12,3) NOT NULL CHECK (quantity >= 0),
  rate_paise        BIGINT        NOT NULL CHECK (rate_paise >= 0),
  tax_bp            INTEGER       NOT NULL DEFAULT 1800 CHECK (tax_bp BETWEEN 0 AND 10000), -- 23-ch3
  amount_paise      BIGINT        NOT NULL CHECK (amount_paise >= 0),
  currency_code     CHAR(3)       NOT NULL DEFAULT 'INR',
  extra_fields_json JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  version           INTEGER       NOT NULL DEFAULT 1 CHECK (version >= 1),  -- optimistic lock (16 §7.1)
  UNIQUE (uploaded_po_id, line_no)
);
CREATE INDEX uploaded_po_line_boq ON uploaded_po_line (store_boq_line_id) WHERE store_boq_line_id IS NOT NULL;
CREATE INDEX uploaded_po_line_po ON uploaded_po_line (uploaded_po_id);

-- Table 62a: boq_line_po_coverage (non-commercial derived projection refreshed in same tx as uploaded_po_line, DM-W430, DM-W307, 23-ch3, RLS)
CREATE TABLE boq_line_po_coverage (
  id                BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id          BIGINT   NOT NULL REFERENCES store(id),
  store_boq_line_id BIGINT   NOT NULL UNIQUE REFERENCES store_boq_line(id),
  po_type_code      SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112),
  uploaded_po_id    BIGINT   NOT NULL REFERENCES uploaded_po(id),
  po_number         TEXT     NOT NULL,
  po_status_code    SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (po_status_code IN (3102, 3103))
);
CREATE INDEX boq_line_po_coverage_store ON boq_line_po_coverage (store_id, uploaded_po_id);

-- Table 62b: po_site_instruction (zero-rupee PM written site instructions & extra-work status visible to store staff + owning vendor; extra-work paise live in RLS-gated po_site_instruction_commercial, place 32, DM-W199, DM-W234, DM-W307, 23-ch3, RLS)
CREATE TABLE po_site_instruction (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id     BIGINT      NOT NULL REFERENCES uploaded_po(id),
  vendor_company_id  BIGINT      NOT NULL REFERENCES vendor_company(id),
  status_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (status_code IN (3210, 3220, 3230)),
  instruction_text   TEXT        NOT NULL,
  attachment_file_id UUID        REFERENCES file_blob(id),
  created_by         BIGINT      NOT NULL REFERENCES app_user(id),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_by        BIGINT      REFERENCES app_user(id),
  approved_at        TIMESTAMPTZ,
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX po_site_instruction_po ON po_site_instruction (uploaded_po_id, created_at DESC);

-- Table 62d: po_site_instruction_commercial (1:1 extra-work paise estimate behind DM-W307 FORCE RLS: 8 commercial roles + owning vendor only, E3, E20)
CREATE TABLE po_site_instruction_commercial (
  po_site_instruction_id BIGINT      PRIMARY KEY REFERENCES po_site_instruction(id),
  store_id               BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id      BIGINT      NOT NULL REFERENCES vendor_company(id),
  estimated_extra_paise  BIGINT      NOT NULL CHECK (estimated_extra_paise >= 0), -- E3 integer paise
  currency_code          CHAR(3)     NOT NULL DEFAULT 'INR',
  version                INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX po_site_instruction_commercial_store ON po_site_instruction_commercial (store_id);

-- Table 62c: procurement_exception_note (append-only Procurement Head disagreement & cause-and-fix notes, DM-W180, DM-W258, 20-shared, commercial RLS)
CREATE TABLE procurement_exception_note (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id       BIGINT      REFERENCES uploaded_po(id),
  step_key             TEXT        NOT NULL,
  note_kind_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (note_kind_code IN (9875, 9876)),
  attributed_role_code SMALLINT    REFERENCES state_codes(code) CHECK (attributed_role_code IS NULL OR attributed_role_code BETWEEN 9001 AND 9099),
  note_text            TEXT        NOT NULL,
  owner_user_id        BIGINT      REFERENCES app_user(id),
  fix_by_date          DATE,
  created_by           BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX procurement_exception_note_store ON procurement_exception_note (store_id, recorded_at DESC);
CREATE TRIGGER procurement_exception_note_append_only BEFORE UPDATE OR DELETE ON procurement_exception_note
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 63: po_advance_pi (Ch 2 Rs 6L GC advance PI 2.B-2.E & Ch 3 package advance PIs 3.7, place 21, DM-W431, DM-W432, 22-ch2, RLS)
-- Zero payment-date commitment columns (DM-W431).
CREATE TABLE po_advance_pi (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id             BIGINT      REFERENCES uploaded_po(id),        -- NULL for Ch 2 GC Rs 6L early advance PI before Ch 3 PO upload
  vendor_company_id          BIGINT      NOT NULL REFERENCES vendor_company(id),
  version_no                 INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0), -- 22-ch2
  replaces_pi_id             BIGINT      REFERENCES po_advance_pi(id),      -- 22-ch2
  status_code                SMALLINT    NOT NULL DEFAULT 2101 REFERENCES state_codes(code) CHECK (status_code / 100 = 21),
  source_file_id             UUID        REFERENCES file_blob(id),          -- NULL while 2101 PI requested or zero-advance
  parsed_document_id         BIGINT      REFERENCES parsed_document(id),    -- NULL while 2101 or zero-advance
  pi_number                  TEXT,                                          -- parsed from uploaded PI
  pi_date                    DATE,                                          -- 22-ch2
  pi_amount_paise            BIGINT      CHECK (pi_amount_paise IS NULL OR pi_amount_paise >= 0),
  tax_paise                  BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  currency_code              CHAR(3)     NOT NULL DEFAULT 'INR',
  is_zero_advance            BOOLEAN     NOT NULL DEFAULT false,            -- 22-ch2 Finance-confirmed zero-advance path
  confirmed_terms_note       TEXT,                                          -- 22-ch2
  rejection_reason           TEXT,                                          -- 22-ch2
  rejected_at                TIMESTAMPTZ,                                   -- 22-ch2
  requested_by               BIGINT      NOT NULL REFERENCES app_user(id),
  requested_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  pi_uploaded_by             BIGINT      REFERENCES app_user(id),
  pi_uploaded_at             TIMESTAMPTZ,
  finance_tracker_handoff_id BIGINT      REFERENCES finance_tracker_handoff(id), -- non-NULL from 2103 onward unless zero-advance (DM-W431)
  discrepancy_note           TEXT,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status_code = 2101 OR is_zero_advance OR (source_file_id IS NOT NULL AND parsed_document_id IS NOT NULL AND pi_amount_paise IS NOT NULL)),
  CHECK (status_code NOT IN (2103, 2104) OR is_zero_advance OR finance_tracker_handoff_id IS NOT NULL)
);
CREATE INDEX po_advance_pi_store_status ON po_advance_pi (store_id, status_code);
CREATE INDEX po_advance_pi_po ON po_advance_pi (uploaded_po_id) WHERE uploaded_po_id IS NOT NULL;

ALTER TABLE uploaded_po
  ADD CONSTRAINT uploaded_po_ch2_gc_advance_pi_fk
  FOREIGN KEY (ch2_gc_advance_pi_id) REFERENCES po_advance_pi(id);

-- Table 63a: advance_discrepancy (advance payment discrepancy tracking, place 28, DM-W49, 22-ch2, commercial RLS)
CREATE TABLE advance_discrepancy (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id          BIGINT      NOT NULL REFERENCES store(id),
  po_advance_pi_id  BIGINT      NOT NULL REFERENCES po_advance_pi(id),
  vendor_company_id BIGINT      NOT NULL REFERENCES vendor_company(id),
  status_code       SMALLINT    NOT NULL DEFAULT 2810 REFERENCES state_codes(code) CHECK (status_code / 100 = 28),
  note              TEXT        NOT NULL,
  is_build_waiting  BOOLEAN     NOT NULL DEFAULT false,
  due_at            TIMESTAMPTZ NOT NULL,
  raised_by         BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_by       BIGINT      REFERENCES app_user(id),
  resolved_at       TIMESTAMPTZ,
  resolution_note   TEXT,
  version           INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 2820) = (resolved_at IS NOT NULL))
);
CREATE INDEX advance_discrepancy_pi ON advance_discrepancy (po_advance_pi_id, status_code);

-- =============================================================================
-- SECTION 9: CHAPTER 4 — CONSTRUCTION (SLICE 008; DM-W433)
-- =============================================================================

-- Table 64: schedule_activity (ServiceHub <=16-day hard cap 39-activity schedule & non-ServiceHub per-project-type schedule, place 40, DM-W433, DM-W446, DM-W447, 24-ch4)
CREATE TABLE schedule_activity (
  id                         BIGINT   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT   NOT NULL REFERENCES store(id),
  schedule_master_version_id BIGINT   NOT NULL REFERENCES master_version(id),
  activity_code              TEXT     NOT NULL,
  phase                      TEXT     NOT NULL,
  title                      TEXT     NOT NULL,
  responsible_role_code      SMALLINT NOT NULL REFERENCES state_codes(code) CHECK (responsible_role_code BETWEEN 9001 AND 9099),
  po_type_code               SMALLINT REFERENCES state_codes(code) CHECK (po_type_code IS NULL OR (po_type_code BETWEEN 9101 AND 9149 AND po_type_code <> 9112)), -- 24-ch4
  assigned_vendor_company_id BIGINT   REFERENCES vendor_company(id),        -- NULL for PM-owned activities
  assigned_user_id           BIGINT   REFERENCES app_user(id),              -- 24-ch4
  start_day                  SMALLINT NOT NULL CHECK (start_day >= 1),      -- ServiceHub hard cap <= 16 enforced by trigger; non-ServiceHub per template cap (DM-W446)
  end_day                    SMALLINT NOT NULL CHECK (end_day >= 1),        -- ServiceHub hard cap <= 16 enforced by trigger; non-ServiceHub per template cap (DM-W446)
  planned_start_date         DATE     NOT NULL,                             -- locked once Day 1 is active
  planned_end_date           DATE     NOT NULL,                             -- locked once Day 1 is active
  forecast_start_date        DATE     NOT NULL,                             -- 24-ch4
  forecast_end_date          DATE     NOT NULL,
  actual_start_date          DATE,                                          -- NULL while 4001 Not started
  actual_end_date            DATE,                                          -- NULL until 4003 Done
  depends_on_activity_codes  TEXT[]   NOT NULL DEFAULT '{}',                -- 24-ch4 dependency slack
  is_hold_point              BOOLEAN  NOT NULL DEFAULT false,
  quality_stage_no           SMALLINT CHECK (quality_stage_no IS NULL OR quality_stage_no BETWEEN 1 AND 5),
  status_code                SMALLINT NOT NULL DEFAULT 4001 REFERENCES state_codes(code) CHECK (status_code / 100 = 40),
  sort_order                 INTEGER  NOT NULL CHECK (sort_order > 0),
  version                    INTEGER  NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, activity_code),
  CHECK (end_day >= start_day),
  CHECK (planned_end_date >= planned_start_date),
  CHECK (forecast_end_date >= forecast_start_date),
  CHECK (is_hold_point = (quality_stage_no IS NOT NULL)),
  CHECK (status_code <> 4003 OR actual_end_date IS NOT NULL)
);
CREATE INDEX schedule_activity_store_order ON schedule_activity (store_id, sort_order);
CREATE INDEX schedule_activity_store_vendor_pkg ON schedule_activity (store_id, assigned_vendor_company_id, po_type_code);

-- Enforce DM-W446 per-project-type max duration cap (16-day hard cap on ServiceHub stores) and DM-W447 hold-point days (ServiceHub: 1, 6, 12, 14, 16; non-ServiceHub: schedule template stage days)
CREATE FUNCTION schedule_activity_cap_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_project_type SMALLINT;
  v_mv           RECORD;
  v_cap          INTEGER;
  v_expected_day INTEGER;
BEGIN
  SELECT project_type_code INTO v_project_type FROM tvastar.store WHERE id = NEW.store_id;
  SELECT kind_code, sub_key, payload_json
    INTO v_mv
    FROM tvastar.master_version
   WHERE id = NEW.schedule_master_version_id;

  IF NOT FOUND OR v_mv.kind_code <> 9707 THEN
    RAISE EXCEPTION 'schedule_activity: schedule_master_version_id % must reference kind_code 9707', NEW.schedule_master_version_id
      USING ERRCODE = '23514';
  END IF;

  IF v_project_type = 9736 THEN
    IF NEW.end_day > 16 THEN
      RAISE EXCEPTION 'schedule_activity: ServiceHub store schedule duration exceeds 16-day hard cap (end_day=%) (DM-W446)', NEW.end_day
        USING ERRCODE = '23514';
    END IF;
    IF NEW.is_hold_point AND NOT (
      (NEW.quality_stage_no = 1 AND NEW.end_day = 1)
      OR (NEW.quality_stage_no = 2 AND NEW.end_day = 6)
      OR (NEW.quality_stage_no = 3 AND NEW.end_day = 12)
      OR (NEW.quality_stage_no = 4 AND NEW.end_day = 14)
      OR (NEW.quality_stage_no = 5 AND NEW.end_day = 16)
    ) THEN
      RAISE EXCEPTION 'schedule_activity: ServiceHub quality hold-point stage % must fall on Days 1, 6, 12, 14, or 16 (got end_day=%) (DM-W447)',
        NEW.quality_stage_no, NEW.end_day
        USING ERRCODE = '23514';
    END IF;
  ELSE
    IF v_mv.payload_json IS NOT NULL AND v_mv.payload_json ? 'max_duration_days' THEN
      v_cap := (v_mv.payload_json->>'max_duration_days')::integer;
      IF NEW.end_day > v_cap THEN
        RAISE EXCEPTION 'schedule_activity: end_day (%) exceeds project-type template max_duration_days (%) (DM-W446)', NEW.end_day, v_cap
          USING ERRCODE = '23514';
      END IF;
    END IF;
    IF NEW.is_hold_point THEN
      SELECT sti.end_day
        INTO v_expected_day
        FROM tvastar.schedule_template_item sti
       WHERE sti.master_version_id = NEW.schedule_master_version_id
         AND sti.is_hold_point = true
         AND sti.quality_stage_no = NEW.quality_stage_no
       LIMIT 1;
      IF v_expected_day IS NULL
         AND v_mv.payload_json IS NOT NULL
         AND v_mv.payload_json ? 'quality_stage_days'
         AND jsonb_typeof(v_mv.payload_json->'quality_stage_days') = 'array'
         AND jsonb_array_length(v_mv.payload_json->'quality_stage_days') >= NEW.quality_stage_no THEN
        v_expected_day := (v_mv.payload_json->'quality_stage_days'->>(NEW.quality_stage_no - 1))::integer;
      END IF;
      IF v_expected_day IS NULL THEN
        RAISE EXCEPTION 'schedule_activity: non-ServiceHub project type % requires hold-point stage % day on schedule template master_version % (DM-W447)',
          v_project_type, NEW.quality_stage_no, NEW.schedule_master_version_id
          USING ERRCODE = '23514';
      END IF;
      IF NEW.end_day IS DISTINCT FROM v_expected_day THEN
        RAISE EXCEPTION 'schedule_activity: non-ServiceHub quality hold-point stage % must fall on template Day % (got end_day=%) (DM-W447)',
          NEW.quality_stage_no, v_expected_day, NEW.end_day
          USING ERRCODE = '23514';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER schedule_activity_cap_guard BEFORE INSERT ON schedule_activity
  FOR EACH ROW EXECUTE FUNCTION schedule_activity_cap_guard();

-- Allow PM Day-1 correction with reason ONLY before first submitted/confirmed daily report or signed stage (G-c3, DM-W433, 24-ch4)
CREATE FUNCTION schedule_activity_lock_plan() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'schedule_activity: baseline schedule rows cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF NEW.start_day <> OLD.start_day OR NEW.end_day <> OLD.end_day THEN
    RAISE EXCEPTION 'schedule_activity: baseline day offsets stay fixed (DM-W433)'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.planned_start_date <> OLD.planned_start_date OR NEW.planned_end_date <> OLD.planned_end_date THEN
    IF current_setting('app.allow_day1_correction', true) IS DISTINCT FROM 'on'
       OR EXISTS (SELECT 1 FROM tvastar.daily_update du WHERE du.store_id = OLD.store_id AND du.status_code IN (4402, 4403))
       OR EXISTS (SELECT 1 FROM tvastar.quality_stage qs WHERE qs.store_id = OLD.store_id AND qs.status_code = 4203) THEN
      RAISE EXCEPTION 'schedule_activity: planned dates stay fixed once Day 1 is active (DM-W433)'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER schedule_activity_lock_plan BEFORE UPDATE OR DELETE ON schedule_activity
  FOR EACH ROW EXECUTE FUNCTION schedule_activity_lock_plan();

-- Table 65: daily_update (UUIDv7 mobile-offline PK, one report per vendor/PM per store per day, place 44, 24-ch4, 29-reports)
CREATE TABLE daily_update (
  id                     UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id               BIGINT      NOT NULL REFERENCES store(id),
  report_date            DATE        NOT NULL,
  vendor_company_id      BIGINT      REFERENCES vendor_company(id),         -- NULL for PM-owned activities (DM-W11)
  status_code            SMALLINT    NOT NULL DEFAULT 4401 REFERENCES state_codes(code) CHECK (status_code / 100 = 44),
  version_no             INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0), -- 24-ch4
  source_kind_code       SMALLINT    NOT NULL DEFAULT 9503 REFERENCES state_codes(code) CHECK (source_kind_code IN (9503, 9504)), -- 9503 field report, 9504 PM desk (24-ch4)
  source_record_ref      TEXT,                                              -- 24-ch4
  manpower_count         SMALLINT    CHECK (manpower_count IS NULL OR manpower_count >= 0),
  hindrance_note         TEXT,
  submitted_by           BIGINT      REFERENCES app_user(id),
  submitted_at           TIMESTAMPTZ,                                       -- phone capture clock
  server_received_at     TIMESTAMPTZ,                                       -- 22:00 IST cutoff clock (DM-W19)
  received_late          BOOLEAN     NOT NULL DEFAULT false,                -- 24-ch4
  confirmation_due_at    TIMESTAMPTZ,                                       -- 24-ch4 (12:00 IST next day)
  confirmed_by           BIGINT      REFERENCES app_user(id),               -- assigned PM
  confirmed_at           TIMESTAMPTZ,
  correction_note        TEXT,
  revision_count         SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0), -- 24-ch4
  returned_at            TIMESTAMPTZ,                                       -- 24-ch4
  vendor_held_seconds    INTEGER     NOT NULL DEFAULT 0 CHECK (vendor_held_seconds >= 0), -- 24-ch4
  consecutive_miss_count SMALLINT    NOT NULL DEFAULT 0 CHECK (consecutive_miss_count >= 0),
  version                INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK (status_code <> 4402 OR (submitted_by IS NOT NULL AND server_received_at IS NOT NULL)),
  CHECK (status_code <> 4403 OR (confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL))
);
CREATE UNIQUE INDEX daily_update_store_date_vendor
  ON daily_update (store_id, report_date, COALESCE(vendor_company_id, 0));
CREATE INDEX daily_update_store_date ON daily_update (store_id, report_date DESC);
CREATE INDEX daily_update_pm_queue
  ON daily_update (store_id, status_code, confirmation_due_at)
  WHERE vendor_company_id IS NOT NULL AND status_code IN (4402, 4410);
CREATE INDEX daily_update_date_store_status_idx
  ON daily_update (report_date DESC, store_id, status_code);

-- Table 66: daily_update_item (UUIDv7 mobile-offline PK, per-activity lines inside a daily_update, 24-ch4)
CREATE TABLE daily_update_item (
  id                            UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  daily_update_id               UUID        NOT NULL REFERENCES daily_update(id),
  schedule_activity_id          BIGINT      NOT NULL REFERENCES schedule_activity(id),
  reported_status_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (reported_status_code / 100 = 40),
  confirmed_status_code         SMALLINT    REFERENCES state_codes(code) CHECK (confirmed_status_code IS NULL OR confirmed_status_code / 100 = 40),
  manpower_override             SMALLINT    CHECK (manpower_override IS NULL OR manpower_override >= 0), -- 24-ch4
  is_pm_confirmed               BOOLEAN     NOT NULL DEFAULT false,         -- 24-ch4
  confirmed_at                  TIMESTAMPTZ,                                -- 24-ch4
  vendor_delay_cause_code       SMALLINT    REFERENCES delay_reason(code),  -- 24-ch4
  vendor_delay_note             TEXT,                                       -- 24-ch4
  pm_corrected_delay_cause_code SMALLINT    REFERENCES delay_reason(code),  -- 24-ch4
  pm_corrected_delay_note       TEXT,                                       -- 24-ch4
  note                          TEXT,
  version                       INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (daily_update_id, schedule_activity_id)
);

-- Table 66a: daily_update_photo_link (append-only shared-photo tick attestation & quality link, DM-W65, E5, 24-ch4)
CREATE TABLE daily_update_photo_link (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  daily_update_id          UUID        NOT NULL REFERENCES daily_update(id),
  daily_update_item_id     UUID        NOT NULL REFERENCES daily_update_item(id),
  file_id                  UUID        NOT NULL REFERENCES file_blob(id),
  is_shared_capture        BOOLEAN     NOT NULL DEFAULT false,
  visibly_ticked_by        BIGINT      NOT NULL REFERENCES app_user(id),
  ticked_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  linked_quality_answer_id UUID        REFERENCES checklist_item_answer(id),
  UNIQUE (daily_update_item_id, file_id)
);
CREATE INDEX daily_update_photo_link_update ON daily_update_photo_link (daily_update_id);
CREATE TRIGGER daily_update_photo_link_append_only BEFORE UPDATE OR DELETE ON daily_update_photo_link
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 66b: daily_update_version (append-only DPR version snapshots, DM-W26, E5, 24-ch4)
CREATE TABLE daily_update_version (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  daily_update_id UUID        NOT NULL REFERENCES daily_update(id),
  version_no      INTEGER     NOT NULL CHECK (version_no > 0),
  snapshot_json   JSONB       NOT NULL,
  change_reason   TEXT,
  recorded_by     BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (daily_update_id, version_no)
);
CREATE TRIGGER daily_update_version_append_only BEFORE UPDATE OR DELETE ON daily_update_version
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 66c: daily_update_direction (append-only Project Head directions after 2 returns, DM-W62, E5, 24-ch4)
CREATE TABLE daily_update_direction (
  id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id        BIGINT      NOT NULL REFERENCES store(id),
  daily_update_id UUID        NOT NULL REFERENCES daily_update(id),
  directed_by     BIGINT      NOT NULL REFERENCES app_user(id),
  direction_text  TEXT        NOT NULL CHECK (length(btrim(direction_text)) >= 5),
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX daily_update_direction_update ON daily_update_direction (daily_update_id, recorded_at DESC);
CREATE TRIGGER daily_update_direction_append_only BEFORE UPDATE OR DELETE ON daily_update_direction
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 67: quality_stage (5 hold-point quality stages: ServiceHub Days 1, 6, 12, 14, 16; non-ServiceHub template stage days + 4.L PM sign-off, place 42, DM-W433, DM-W446, DM-W447, 24-ch4)
CREATE TABLE quality_stage (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  schedule_master_version_id BIGINT      REFERENCES master_version(id),       -- pinned schedule template version (9707) for non-ServiceHub stage-day validation (DM-W447)
  stage_no                   SMALLINT    NOT NULL CHECK (stage_no BETWEEN 1 AND 5),
  baseline_day               SMALLINT    NOT NULL CHECK (baseline_day >= 1),  -- ServiceHub: 1, 6, 12, 14, 16; non-ServiceHub: template stage days enforced by trigger (DM-W447)
  status_code                SMALLINT    NOT NULL DEFAULT 4201 REFERENCES state_codes(code) CHECK (status_code / 100 = 42),
  checklist_run_id           BIGINT      REFERENCES checklist_run(id),
  first_time_pass_eligible   BOOLEAN     NOT NULL DEFAULT true,
  opened_at                  TIMESTAMPTZ,                                     -- 24-ch4
  due_at                     TIMESTAMPTZ,                                     -- 24-ch4
  signed_complete_at         TIMESTAMPTZ,                                     -- 24-ch4
  vendor_signed_by           BIGINT      REFERENCES app_user(id),
  vendor_signed_at           TIMESTAMPTZ,
  pm_signed_by               BIGINT      REFERENCES app_user(id),
  pm_signed_at               TIMESTAMPTZ,
  pm_handover_signed_by      BIGINT      REFERENCES app_user(id),             -- 4.L Day-16 PM sign-off on stage_no = 5 (DM-W433)
  pm_handover_signed_at      TIMESTAMPTZ,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, stage_no),
  CHECK (stage_no = 5 OR pm_handover_signed_at IS NULL),
  CHECK (status_code <> 4203 OR (pm_signed_by IS NOT NULL AND pm_signed_at IS NOT NULL))
);
CREATE FUNCTION quality_stage_day_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_project_type SMALLINT;
  v_mv_id        BIGINT;
  v_payload      JSONB;
  v_cap          INTEGER;
  v_expected_day INTEGER;
BEGIN
  SELECT project_type_code INTO v_project_type FROM tvastar.store WHERE id = NEW.store_id;
  IF v_project_type = 9736 THEN
    IF NOT (
      (NEW.stage_no = 1 AND NEW.baseline_day = 1)
      OR (NEW.stage_no = 2 AND NEW.baseline_day = 6)
      OR (NEW.stage_no = 3 AND NEW.baseline_day = 12)
      OR (NEW.stage_no = 4 AND NEW.baseline_day = 14)
      OR (NEW.stage_no = 5 AND NEW.baseline_day = 16)
    ) THEN
      RAISE EXCEPTION 'quality_stage: ServiceHub stage % must sit on InfraLead hold-point Days 1, 6, 12, 14, or 16 (got baseline_day=%) (DM-W447)',
        NEW.stage_no, NEW.baseline_day
        USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  -- Non-ServiceHub project types take quality stage days from their pinned/active schedule template (kind_code 9707, DM-W447)
  v_mv_id := NEW.schedule_master_version_id;
  IF v_mv_id IS NULL THEN
    SELECT sa.schedule_master_version_id
      INTO v_mv_id
      FROM tvastar.schedule_activity sa
     WHERE sa.store_id = NEW.store_id
     LIMIT 1;
  END IF;
  IF v_mv_id IS NULL THEN
    SELECT mv.id
      INTO v_mv_id
      FROM tvastar.master_version mv
     WHERE mv.kind_code = 9707
       AND (
         mv.sub_key = 'project_type:' || v_project_type::text
         OR (mv.payload_json IS NOT NULL AND coalesce((mv.payload_json->>'project_type_code')::integer, 0) = v_project_type)
       )
     ORDER BY mv.effective_from DESC, mv.version_no DESC
     LIMIT 1;
  END IF;

  IF v_mv_id IS NULL THEN
    RAISE EXCEPTION 'quality_stage: non-ServiceHub project type % requires a configured schedule template (kind_code 9707) for stage % (DM-W447)',
      v_project_type, NEW.stage_no
      USING ERRCODE = '23514';
  END IF;

  SELECT payload_json INTO v_payload FROM tvastar.master_version WHERE id = v_mv_id AND kind_code = 9707;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'quality_stage: schedule_master_version_id % must reference kind_code 9707 (DM-W447)', v_mv_id
      USING ERRCODE = '23514';
  END IF;

  IF v_payload IS NOT NULL AND v_payload ? 'max_duration_days' THEN
    v_cap := (v_payload->>'max_duration_days')::integer;
    IF NEW.baseline_day > v_cap THEN
      RAISE EXCEPTION 'quality_stage: baseline_day (%) exceeds project-type template max_duration_days (%) (DM-W446)', NEW.baseline_day, v_cap
        USING ERRCODE = '23514';
    END IF;
  END IF;

  SELECT sti.end_day
    INTO v_expected_day
    FROM tvastar.schedule_template_item sti
   WHERE sti.master_version_id = v_mv_id
     AND sti.is_hold_point = true
     AND sti.quality_stage_no = NEW.stage_no
   LIMIT 1;

  IF v_expected_day IS NULL
     AND v_payload IS NOT NULL
     AND v_payload ? 'quality_stage_days'
     AND jsonb_typeof(v_payload->'quality_stage_days') = 'array'
     AND jsonb_array_length(v_payload->'quality_stage_days') >= NEW.stage_no THEN
    v_expected_day := (v_payload->'quality_stage_days'->>(NEW.stage_no - 1))::integer;
  END IF;

  IF v_expected_day IS NULL THEN
    RAISE EXCEPTION 'quality_stage: non-ServiceHub schedule template master_version % does not define hold-point day for stage % (DM-W447)',
      v_mv_id, NEW.stage_no
      USING ERRCODE = '23514';
  END IF;

  IF NEW.baseline_day IS DISTINCT FROM v_expected_day THEN
    RAISE EXCEPTION 'quality_stage: non-ServiceHub stage % baseline_day (%) must match schedule template day % (DM-W447)',
      NEW.stage_no, NEW.baseline_day, v_expected_day
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER quality_stage_day_guard BEFORE INSERT OR UPDATE OF stage_no, baseline_day, schedule_master_version_id ON quality_stage
  FOR EACH ROW EXECUTE FUNCTION quality_stage_day_guard();

-- Table 67a: quality_stage_signature (multi-signer slots for Stages 1-5; frozen once signed, E5, 24-ch4)
CREATE TABLE quality_stage_signature (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  quality_stage_id      BIGINT      NOT NULL REFERENCES quality_stage(id),
  signer_role_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (signer_role_code IN (9002, 9019)),
  vendor_company_id     BIGINT      REFERENCES vendor_company(id),          -- NULL for PM slot
  covered_po_type_codes SMALLINT[]  NOT NULL DEFAULT '{}',
  authorises_completion BOOLEAN     NOT NULL DEFAULT false,                 -- true only for PM slot on Stage 5 (4.L)
  signed_by             BIGINT      REFERENCES app_user(id),
  signed_at             TIMESTAMPTZ,
  sign_note             TEXT,
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((signed_by IS NULL) = (signed_at IS NULL))
);
CREATE UNIQUE INDEX quality_stage_signature_slot_uniq
  ON quality_stage_signature (quality_stage_id, signer_role_code, COALESCE(vendor_company_id, 0));
CREATE INDEX quality_stage_signature_stage ON quality_stage_signature (quality_stage_id);

CREATE FUNCTION quality_stage_signature_freeze() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'quality_stage_signature: signatures cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF OLD.signed_at IS NOT NULL THEN
    RAISE EXCEPTION 'quality_stage_signature: recorded signature is immutable (E5)' USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER quality_stage_signature_freeze BEFORE UPDATE OR DELETE ON quality_stage_signature
  FOR EACH ROW EXECUTE FUNCTION quality_stage_signature_freeze();

-- Table 67b: quality_check_correction (Not OK findings, package-owner fix & 2-round PM retest tracking, place 45, 24-ch4)
CREATE TABLE quality_check_correction (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  quality_stage_id           BIGINT      NOT NULL REFERENCES quality_stage(id),
  checklist_item_answer_id   UUID        NOT NULL UNIQUE REFERENCES checklist_item_answer(id),
  status_code                SMALLINT    NOT NULL DEFAULT 4510 REFERENCES state_codes(code) CHECK (status_code / 100 = 45),
  assigned_vendor_company_id BIGINT      REFERENCES vendor_company(id),
  assigned_po_type_code      SMALLINT    REFERENCES state_codes(code) CHECK (assigned_po_type_code IS NULL OR (assigned_po_type_code BETWEEN 9101 AND 9149 AND assigned_po_type_code <> 9112)),
  finding_note               TEXT        NOT NULL,
  reassigned_by              BIGINT      REFERENCES app_user(id),
  reassigned_reason          TEXT,
  fix_note                   TEXT,
  fix_photo_file_id          UUID        REFERENCES file_blob(id),
  fix_submitted_by           BIGINT      REFERENCES app_user(id),
  fix_submitted_at           TIMESTAMPTZ,
  retest_round               SMALLINT    NOT NULL DEFAULT 0 CHECK (retest_round >= 0),
  last_retest_photo_file_id  UUID        REFERENCES file_blob(id),
  last_retest_by             BIGINT      REFERENCES app_user(id),
  last_retest_at             TIMESTAMPTZ,
  escalated_at               TIMESTAMPTZ,
  opened_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX quality_check_correction_stage_status ON quality_check_correction (quality_stage_id, status_code);

-- Table 67c: quality_check_retest_log (append-only PM retest log per correction round, E5, 24-ch4)
CREATE TABLE quality_check_retest_log (
  id            BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  correction_id BIGINT      NOT NULL REFERENCES quality_check_correction(id),
  retest_round  SMALLINT    NOT NULL CHECK (retest_round > 0),
  result_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (result_code IN (4530, 4540)),
  photo_file_id UUID        NOT NULL REFERENCES file_blob(id),
  note          TEXT        NOT NULL,
  tested_by     BIGINT      NOT NULL REFERENCES app_user(id),
  tested_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (correction_id, retest_round)
);
CREATE TRIGGER quality_check_retest_log_append_only BEFORE UPDATE OR DELETE ON quality_check_retest_log
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 68: delay_claim (vendor delay reasons & 2-day PM decisions, place 43; 4302 weather auto-approve parked R1, DM-W306, DM-W402, 24-ch4)
CREATE TABLE delay_claim (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id        BIGINT      NOT NULL REFERENCES vendor_company(id),
  schedule_activity_id     BIGINT      REFERENCES schedule_activity(id),    -- NULL if store-wide delay
  linked_daily_update_id   UUID        REFERENCES daily_update(id),         -- 24-ch4
  missed_date              DATE        NOT NULL,
  delay_cause_code         SMALLINT    NOT NULL REFERENCES delay_reason(code),
  vendor_reason_text       TEXT        NOT NULL,
  pm_corrected_cause_code  SMALLINT    REFERENCES delay_reason(code),       -- keeps original vendor cause beside PM override
  pm_corrected_reason_text TEXT,
  days_claimed             SMALLINT    NOT NULL CHECK (days_claimed > 0),
  days_approved            SMALLINT    CHECK (days_approved IS NULL OR days_approved >= 0),
  status_code              SMALLINT    NOT NULL DEFAULT 4301 REFERENCES state_codes(code) CHECK (status_code / 100 = 43),
  version_no               INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0), -- 24-ch4
  revision_count           SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0), -- 24-ch4
  pm_decision_note         TEXT,                                            -- 24-ch4
  rejection_reason         TEXT,                                            -- required on 4304 Not approved (24-ch4)
  submitted_by             BIGINT      NOT NULL REFERENCES app_user(id),
  submitted_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_at                   TIMESTAMPTZ NOT NULL,                            -- 2 calendar days for PM decision (DM-W306)
  decided_by               BIGINT      REFERENCES app_user(id),             -- assigned PM (DM-W129, DM-W306)
  decided_at               TIMESTAMPTZ,
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((status_code IN (4301, 4310)) = (decided_at IS NULL)),
  CHECK (status_code <> 4304 OR rejection_reason IS NOT NULL)
);
CREATE INDEX delay_claim_store_date ON delay_claim (store_id, missed_date DESC);

-- Table 68a: delay_claim_version (append-only snapshots on vendor revision/resubmit, E5, 24-ch4)
CREATE TABLE delay_claim_version (
  id             BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  delay_claim_id BIGINT      NOT NULL REFERENCES delay_claim(id),
  version_no     INTEGER     NOT NULL CHECK (version_no > 0),
  snapshot_json  JSONB       NOT NULL,
  recorded_by    BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (delay_claim_id, version_no)
);
CREATE TRIGGER delay_claim_version_append_only BEFORE UPDATE OR DELETE ON delay_claim_version
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 69: score_event (append-only agency & vendor point ledger, E5, DM-W337, DM-W422, 22-ch2, 24-ch4, commercial RLS)
CREATE TABLE score_event (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id        BIGINT      NOT NULL REFERENCES vendor_company(id),
  subject_kind_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (subject_kind_code IN (9786, 9787)),
  source_audit_event_id    BIGINT      NOT NULL REFERENCES audit_event(id),
  rule_key                 TEXT        NOT NULL,
  dedupe_key               TEXT,                                            -- 24-ch4 idempotent sweep dedupe
  scored_for_date          DATE,                                            -- 22-ch2 daily -2 agency deduction dedupe
  subject_table            TEXT,                                            -- 24-ch4 drill-down target table
  subject_id               TEXT,                                            -- 24-ch4 drill-down target ID
  linked_delay_claim_id    BIGINT      REFERENCES delay_claim(id),          -- 24-ch4
  points_delta             SMALLINT    NOT NULL CHECK (points_delta <> 0),
  points_config_version_id BIGINT      NOT NULL REFERENCES master_version(id),
  reason                   TEXT        NOT NULL,
  reverses_score_event_id  BIGINT      REFERENCES score_event(id),          -- non-NULL when Project Head overturns deduction (DM-W422)
  recorded_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX score_event_vendor_time ON score_event (vendor_company_id, recorded_at DESC);
CREATE INDEX score_event_store_time ON score_event (store_id, recorded_at DESC);
CREATE UNIQUE INDEX score_event_dedupe_uniq ON score_event (dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE UNIQUE INDEX score_event_daily_dedupe
  ON score_event (store_id, vendor_company_id, rule_key, scored_for_date)
  WHERE scored_for_date IS NOT NULL AND reverses_score_event_id IS NULL;
CREATE INDEX score_event_subject ON score_event (subject_table, subject_id) WHERE subject_table IS NOT NULL;
CREATE TRIGGER score_event_append_only BEFORE UPDATE OR DELETE ON score_event
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 69a: score_challenge (agency/vendor point deduction challenge, place 24, DM-W259, DM-W422, 22-ch2, commercial RLS)
CREATE TABLE score_challenge (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  vendor_company_id        BIGINT      NOT NULL REFERENCES vendor_company(id),
  score_event_id           BIGINT      NOT NULL UNIQUE REFERENCES score_event(id),
  status_code              SMALLINT    NOT NULL DEFAULT 2410 REFERENCES state_codes(code) CHECK (status_code / 100 = 24),
  reason                   TEXT        NOT NULL,
  proof_file_id            UUID        REFERENCES file_blob(id),
  challenged_by            BIGINT      NOT NULL REFERENCES app_user(id),
  challenged_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_at                   TIMESTAMPTZ NOT NULL,
  decided_by               BIGINT      REFERENCES app_user(id),
  decided_at               TIMESTAMPTZ,
  decision_note            TEXT,
  reversing_score_event_id BIGINT      REFERENCES score_event(id),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 2410) = (decided_at IS NULL)),
  CHECK ((status_code = 2430) = (reversing_score_event_id IS NOT NULL))
);
CREATE INDEX score_challenge_vendor ON score_challenge (vendor_company_id, status_code);

-- =============================================================================
-- SECTION 10: CHAPTER 5 — TAKEOVER, COMPLIANCE & GO-LIVE (SLICE 009)
-- =============================================================================

-- Table 70: snag (UUIDv7 mobile-offline PK, Admin/Retail takeover snags, place 50, DM-W13, DM-W38, DM-W131, DM-W320, 25-ch5, RLS)
CREATE TABLE snag (
  id                         UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  source_answer_id           UUID        REFERENCES checklist_item_answer(id), -- NULL if raised manually
  source_kind_code           SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (source_kind_code IN (9521, 9522)),
  zone                       TEXT        NOT NULL,
  category_code              SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (category_code BETWEEN 9531 AND 9539),
  caption                    TEXT        NOT NULL,
  is_critical                BOOLEAN     NOT NULL DEFAULT false,            -- Retail critical snags block Fit (DM-W13)
  protected_critical         BOOLEAN     NOT NULL DEFAULT false,            -- 25-ch5 cannot downgrade protected critical snag
  status_code                SMALLINT    NOT NULL DEFAULT 5001 REFERENCES state_codes(code) CHECK (status_code / 100 = 50),
  issue_photo_file_id        UUID        NOT NULL REFERENCES file_blob(id),
  rectified_photo_file_id    UUID        REFERENCES file_blob(id),
  assigned_vendor_company_id BIGINT      REFERENCES vendor_company(id),
  raised_by                  BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at                  TIMESTAMPTZ NOT NULL,                          -- device time
  server_received_at         TIMESTAMPTZ NOT NULL DEFAULT now(),            -- starts 7-day non-critical clock (DM-W19, DM-W320)
  verified_by                BIGINT      REFERENCES app_user(id),           -- PM verification (5004)
  verified_at                TIMESTAMPTZ,
  rectified_by               BIGINT      REFERENCES app_user(id),           -- Vendor rectification (5002)
  rectified_at               TIMESTAMPTZ,
  fix_confirmed_by           BIGINT      REFERENCES app_user(id),           -- PM fix confirmation (5005, DM-W131, 25-ch5)
  fix_confirmed_at           TIMESTAMPTZ,
  returned_to_raiser_at      TIMESTAMPTZ,                                   -- PM return to raiser (5006, 25-ch5)
  return_to_raiser_reason    TEXT,
  attribution_flagged_by     BIGINT      REFERENCES app_user(id),           -- 25-ch5
  attribution_flagged_at     TIMESTAMPTZ,
  attribution_flag_note      TEXT,
  replacement_closer_user_id BIGINT      REFERENCES app_user(id),           -- Project Head names if raiser left (DM-W38)
  closed_by                  BIGINT      REFERENCES app_user(id),           -- original raiser, OOO manager, or replacement (5003)
  closed_at                  TIMESTAMPTZ,
  reopen_count               SMALLINT    NOT NULL DEFAULT 0 CHECK (reopen_count >= 0),
  reopen_reason              TEXT,                                          -- 25-ch5
  due_at                     TIMESTAMPTZ,                                   -- 7 calendar days for non-critical; NULL for critical (DM-W320)
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK (status_code <> 5002 OR (rectified_photo_file_id IS NOT NULL AND rectified_by IS NOT NULL AND rectified_at IS NOT NULL)),
  CHECK (status_code <> 5003 OR (closed_by IS NOT NULL AND closed_at IS NOT NULL)),
  CHECK (status_code <> 5004 OR (verified_by IS NOT NULL AND verified_at IS NOT NULL AND assigned_vendor_company_id IS NOT NULL)),
  CHECK (status_code <> 5005 OR (fix_confirmed_by IS NOT NULL AND fix_confirmed_at IS NOT NULL)),
  CHECK (status_code <> 5006 OR (returned_to_raiser_at IS NOT NULL AND return_to_raiser_reason IS NOT NULL))
);
CREATE INDEX snag_store_status_crit ON snag (store_id, status_code, is_critical);
CREATE INDEX snag_store_crit_rec_id ON snag (store_id, is_critical DESC, server_received_at DESC, id DESC); -- keyset pagination (D13, 25-ch5 M50)
CREATE INDEX snag_store_due_id ON snag (store_id, (due_at IS NULL) ASC, due_at ASC, id ASC);                 -- keyset pagination (D13, 25-ch5 M50)
CREATE INDEX snag_store_raised_id ON snag (store_id, raised_at DESC, id DESC);                              -- keyset pagination (D13, 25-ch5 M50)

-- Table 70a: checklist_zone_photo (UUIDv7 mobile-offline PK; Tier 1 camera-first zone unlock gate for 5.1/5.2, DM-W309, 25-ch5, RLS)
CREATE TABLE checklist_zone_photo (
  id                 UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  checklist_run_id   BIGINT      NOT NULL REFERENCES checklist_run(id),
  zone               TEXT        NOT NULL,
  file_id            UUID        NOT NULL REFERENCES file_blob(id),
  captured_by        BIGINT      NOT NULL REFERENCES app_user(id),
  captured_at        TIMESTAMPTZ NOT NULL,
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (checklist_run_id, zone)
);
CREATE INDEX checklist_zone_photo_store ON checklist_zone_photo (store_id, checklist_run_id);

-- Table 70b: snag_detail_version (append-only snag detail correction versions, DM-W26, E5, E19, 25-ch5 M51, RLS)
CREATE TABLE snag_detail_version (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  snag_id                   UUID        NOT NULL REFERENCES snag(id),
  version_no                INTEGER     NOT NULL CHECK (version_no > 0),
  prior_zone                TEXT        NOT NULL,
  prior_category_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (prior_category_code BETWEEN 9531 AND 9539),
  prior_caption             TEXT        NOT NULL,
  prior_is_critical         BOOLEAN     NOT NULL,
  prior_issue_photo_file_id UUID        NOT NULL REFERENCES file_blob(id),
  correction_reason         TEXT        NOT NULL CHECK (length(btrim(correction_reason)) >= 5),
  corrected_by              BIGINT      NOT NULL REFERENCES app_user(id),
  corrected_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (snag_id, version_no)
);
CREATE INDEX snag_detail_version_snag ON snag_detail_version (snag_id, version_no DESC);
CREATE TRIGGER snag_detail_version_append_only BEFORE UPDATE OR DELETE ON snag_detail_version
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 71: walkthrough_capture (guided walkthrough video & matched 3D-angle photos, place 53, 5.3/5.4/5.5, 25-ch5)
CREATE TABLE walkthrough_capture (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  version_no                 INTEGER     NOT NULL CHECK (version_no > 0),
  status_code                SMALLINT    NOT NULL DEFAULT 5310 REFERENCES state_codes(code) CHECK (status_code / 100 = 53), -- 25-ch5
  video_file_id              UUID        REFERENCES file_blob(id),          -- NULL while 5310 Draft; camera-first video on >= 5320 (DM-W309)
  video_duration_sec         SMALLINT    CHECK (video_duration_sec IS NULL OR video_duration_sec BETWEEN 1 AND 60), -- 25-ch5
  render_deliverable_id      BIGINT      NOT NULL REFERENCES design_deliverable(id), -- current approved 3D version (DM-W153)
  captured_by                BIGINT      NOT NULL REFERENCES app_user(id),
  captured_at                TIMESTAMPTZ,                                   -- NULL while 5310 Draft; device clock on >= 5320
  server_received_at         TIMESTAMPTZ NOT NULL DEFAULT now(),            -- server receipt clock (DM-W19)
  proj_head_video_watched_by BIGINT      REFERENCES app_user(id),           -- DM-W136 (25-ch5)
  proj_head_video_watched_at TIMESTAMPTZ,
  ai_run_id                  BIGINT      REFERENCES ai_run(id),             -- R3 AI design check; NULL in R1/R2 or manual
  ai_cleared_by              BIGINT      REFERENCES app_user(id),           -- PM clears AI comments / manual compare
  ai_cleared_at              TIMESTAMPTZ,
  clearance_note             TEXT,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, version_no),
  CHECK (status_code = 5310 OR (video_file_id IS NOT NULL AND video_duration_sec IS NOT NULL AND captured_at IS NOT NULL))
);

-- Table 71a: walkthrough_photo_pair (UUIDv7 mobile-offline PK; one row per 3D view for 5.3/5.4, place 54, 25-ch5, RLS)
CREATE TABLE walkthrough_photo_pair (
  id                      UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  walkthrough_capture_id  BIGINT      NOT NULL REFERENCES walkthrough_capture(id),
  view_key                TEXT        NOT NULL,
  view_label              TEXT        NOT NULL,
  sort_order              INTEGER     NOT NULL CHECK (sort_order > 0),
  render_file_id          UUID        NOT NULL REFERENCES file_blob(id),
  site_photo_file_id      UUID        REFERENCES file_blob(id),
  reused_from_source      BOOLEAN     NOT NULL DEFAULT false,
  pair_status_code        SMALLINT    NOT NULL DEFAULT 5410 REFERENCES state_codes(code) CHECK (pair_status_code / 100 = 54),
  ai_run_id               BIGINT      REFERENCES ai_run(id),
  ai_comment_text         TEXT,
  clearance_kind_code     SMALLINT    REFERENCES state_codes(code) CHECK (clearance_kind_code IS NULL OR clearance_kind_code BETWEEN 9505 AND 9507), -- 9505 rectified, 9506 false positive, 9507 referred deviation
  clearance_note          TEXT,
  rectified_photo_file_id UUID        REFERENCES file_blob(id),
  design_deviation_id     BIGINT      REFERENCES design_deviation(id),
  cleared_by              BIGINT      REFERENCES app_user(id),
  cleared_at              TIMESTAMPTZ,
  manual_compared_by      BIGINT      REFERENCES app_user(id),
  manual_compared_at      TIMESTAMPTZ,
  version                 INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (walkthrough_capture_id, view_key),
  CHECK (pair_status_code <> 5430 OR (ai_run_id IS NOT NULL AND manual_compared_at IS NULL)), -- G-ch5-22: manual never AI clean
  CHECK (pair_status_code <> 5460 OR (manual_compared_by IS NOT NULL AND manual_compared_at IS NOT NULL)),
  CHECK (pair_status_code <> 5470 OR (clearance_kind_code IS NOT NULL AND cleared_by IS NOT NULL AND cleared_at IS NOT NULL))
);
CREATE INDEX walkthrough_photo_pair_capture ON walkthrough_photo_pair (walkthrough_capture_id, sort_order);
CREATE INDEX walkthrough_photo_pair_pending_ai ON walkthrough_photo_pair (pair_status_code) WHERE pair_status_code = 5420;

-- Table 71b: walkthrough_video_watch (server-verified Project Head video playback sessions, DM-W136, 25-ch5 M51, RLS)
CREATE TABLE walkthrough_video_watch (
  id                     UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  store_id               BIGINT      NOT NULL REFERENCES store(id),
  walkthrough_capture_id BIGINT      NOT NULL REFERENCES walkthrough_capture(id),
  viewer_user_id         BIGINT      NOT NULL REFERENCES app_user(id),
  file_id                UUID        NOT NULL REFERENCES file_blob(id),
  started_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  bytes_served_at        TIMESTAMPTZ,
  bytes_served_total     BIGINT      NOT NULL DEFAULT 0 CHECK (bytes_served_total >= 0),
  completed_at           TIMESTAMPTZ
);
CREATE INDEX walkthrough_video_watch_capture ON walkthrough_video_watch (walkthrough_capture_id, viewer_user_id);

-- Table 72: go_live_record (append-only City Head Fit/Unfit/Live decisions at 5.6, place 51, E5, DM-W13, DM-W449)
-- DM-W449: Early-Unfit shortcut dropped; City Head (9004) records Fit (5102/5104) or Unfit (5103) at 5.6 ONLY after
-- Admin takeover (5.1), Retail takeover (5.2), physical walkthrough (5.3), and virtual sign-off (5.5, 5340) all complete.
CREATE TABLE go_live_record (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  decision_no        SMALLINT    NOT NULL CHECK (decision_no > 0),
  status_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (status_code / 100 = 51),
  decided_by         BIGINT      NOT NULL REFERENCES app_user(id),          -- City Head (9004)
  decided_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  go_live_date       DATE,                                                  -- required for 5102 Fit / 5104 Live
  reason             TEXT,                                                  -- required for 5103 Unfit
  snag_snapshot_json JSONB       NOT NULL DEFAULT '{}'::jsonb,              -- Admin/Retail snag counts at decision instant
  recovery_owner_id  BIGINT      REFERENCES app_user(id),                   -- Project Head / CPO on 5103 Unfit (DM-W382)
  UNIQUE (store_id, decision_no),
  CHECK (status_code NOT IN (5102, 5104) OR go_live_date IS NOT NULL),
  CHECK (status_code <> 5103 OR reason IS NOT NULL)
);
CREATE TRIGGER go_live_record_append_only BEFORE UPDATE OR DELETE ON go_live_record
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 72a: unfit_recovery_action (5.C Project Head / CPO recovery directions & PM replies, place 55, DM-W382, 25-ch5, RLS)
CREATE TABLE unfit_recovery_action (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id            BIGINT      NOT NULL REFERENCES store(id),
  go_live_record_id   BIGINT      REFERENCES go_live_record(id),            -- NULL when raised from s_ch5_snag direction
  snag_id             UUID        REFERENCES snag(id),
  directed_to_user_id BIGINT      NOT NULL REFERENCES app_user(id),
  action_text         TEXT        NOT NULL,
  check_date           DATE,
  due_at               TIMESTAMPTZ,
  blocks_next_fit_look BOOLEAN     NOT NULL DEFAULT false,                  -- deterministic same-day vs 2-day recovery deadline basis (DM-W310, 25-ch5 M50)
  status_code          SMALLINT    NOT NULL DEFAULT 5510 REFERENCES state_codes(code) CHECK (status_code / 100 = 55),
  decline_reason      TEXT,
  pm_reply_text       TEXT,
  pm_reply_file_id    UUID        REFERENCES file_blob(id),
  pm_replied_at       TIMESTAMPTZ,
  created_by          BIGINT      NOT NULL REFERENCES app_user(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  version             INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (status_code <> 5530 OR decline_reason IS NOT NULL)
);
CREATE INDEX unfit_recovery_action_store ON unfit_recovery_action (store_id, status_code, created_at DESC);

-- Table 73: licence_record (Central FM licences; 5203 Refused freezes go-live until 5204 Resolved with doc, DM-W330, DM-W398, DM-W399, 25-ch5)
CREATE TABLE licence_record (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  licence_type_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (licence_type_code BETWEEN 9451 AND 9460),
  status_code        SMALLINT    NOT NULL DEFAULT 5201 REFERENCES state_codes(code) CHECK (status_code / 100 = 52),
  applied_on         DATE        NOT NULL,
  expected_on        DATE,                                                  -- applied and past expected_on flags risk (DM-W330)
  received_on        DATE,                                                  -- set on 5202 Received
  expiry_on          DATE,                                                  -- tracks 90/60/30-day renewal windows (m_compliance_and_licences)
  document_file_id   UUID        REFERENCES file_blob(id),                  -- application receipt or received licence file
  parsed_document_id BIGINT      REFERENCES parsed_document(id),            -- 25-ch5 Bedrock licence parse link
  refusal_reason     TEXT,                                                  -- required on 5203 Refused
  resolved_file_id   UUID        REFERENCES file_blob(id),                  -- required on 5204 Resolved (DM-W399)
  resolved_kind_code SMALLINT    REFERENCES state_codes(code) CHECK (resolved_kind_code IS NULL OR resolved_kind_code BETWEEN 9303 AND 9305),
  resolved_by        BIGINT      REFERENCES app_user(id),                   -- Central FM (9013)
  resolved_at        TIMESTAMPTZ,
  recorded_by        BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),   -- optimistic lock (16 §7.1)
  CHECK (status_code <> 5202 OR received_on IS NOT NULL),
  CHECK (status_code <> 5203 OR refusal_reason IS NOT NULL),
  CHECK ((status_code = 5204) = (resolved_file_id IS NOT NULL AND resolved_kind_code IS NOT NULL AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL)),
  CHECK ((resolved_file_id IS NULL) = (resolved_kind_code IS NULL))
);
CREATE INDEX licence_record_store_status ON licence_record (store_id, status_code);
CREATE INDEX licence_record_applied_late ON licence_record (expected_on) WHERE status_code = 5201 AND expected_on IS NOT NULL;
CREATE INDEX licence_record_expiry ON licence_record (expiry_on) WHERE status_code IN (5202, 5204) AND expiry_on IS NOT NULL;

-- Table 73a: compliance_item_state (Section K conditional attestation & Central FM accept/invalid review, DM-W225, 25-ch5, RLS)
CREATE TABLE compliance_item_state (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  checklist_run_id   BIGINT      NOT NULL REFERENCES checklist_run(id),
  template_item_id   BIGINT      NOT NULL REFERENCES checklist_template_item(id),
  is_conditional     BOOLEAN     NOT NULL DEFAULT false,
  attested_by        BIGINT      REFERENCES app_user(id),
  attested_at        TIMESTAMPTZ,
  review_status_code SMALLINT    NOT NULL DEFAULT 9508 REFERENCES state_codes(code) CHECK (review_status_code BETWEEN 9508 AND 9510), -- 9508 pending, 9509 accepted, 9510 invalid
  reviewed_by        BIGINT      REFERENCES app_user(id),
  reviewed_at        TIMESTAMPTZ,
  review_note        TEXT,
  linked_licence_id  BIGINT      REFERENCES licence_record(id),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (checklist_run_id, template_item_id),
  CHECK ((attested_by IS NULL) = (attested_at IS NULL)),
  CHECK (review_status_code <> 9510 OR review_note IS NOT NULL)
);
CREATE INDEX compliance_item_state_store_review ON compliance_item_state (store_id, review_status_code);

-- Table 73b: compliance_gap_flag (Q60 Central FM compliance gap flags -> same-day City Head & PM tasks, place 56, 25-ch5, RLS)
CREATE TABLE compliance_gap_flag (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  title              TEXT        NOT NULL,
  detail_text        TEXT        NOT NULL,
  licence_record_id  BIGINT      REFERENCES licence_record(id),
  template_item_id   BIGINT      REFERENCES checklist_template_item(id),
  attachment_file_id UUID        REFERENCES file_blob(id),
  status_code        SMALLINT    NOT NULL DEFAULT 5610 REFERENCES state_codes(code) CHECK (status_code / 100 = 56),
  raised_by          BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_by          BIGINT      REFERENCES app_user(id),
  closed_at          TIMESTAMPTZ,
  resolution_note    TEXT,
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 5620) = (closed_by IS NOT NULL AND closed_at IS NOT NULL AND resolution_note IS NOT NULL))
);
CREATE INDEX compliance_gap_flag_store ON compliance_gap_flag (store_id, status_code);


-- =============================================================================
-- SECTION 11: CHAPTER 6 — CLOSURE, FINAL BILLS, HANDOVER, ASSETS (SLICE 010)
-- =============================================================================

-- Table 74: final_bill (parsed uploaded Final Bill + JMR side-by-side vs PO, place 60, DM-W431, DM-W434, 26-ch6, 29-reports, RLS)
CREATE TABLE final_bill (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id             BIGINT      NOT NULL REFERENCES uploaded_po(id),
  vendor_company_id          BIGINT      NOT NULL REFERENCES vendor_company(id),
  bill_no                    TEXT        NOT NULL,                          -- external vendor invoice number parsed from file
  version_no                 INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  bill_file_id               UUID        NOT NULL REFERENCES file_blob(id),
  bill_parsed_document_id    BIGINT      NOT NULL REFERENCES parsed_document(id),
  jmr_file_id                UUID        REFERENCES file_blob(id),          -- NULL for supply-only POs without JMR
  jmr_parsed_document_id     BIGINT      REFERENCES parsed_document(id),
  ai_run_id                  BIGINT      REFERENCES ai_run(id),             -- R2 AI bill check run (26-ch6)
  revision_count             SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0), -- 26-ch6
  billed_base_paise          BIGINT      NOT NULL CHECK (billed_base_paise >= 0), -- pre-tax (E3)
  billed_tax_paise           BIGINT      NOT NULL DEFAULT 0 CHECK (billed_tax_paise >= 0),
  payable_base_paise         BIGINT      CHECK (payable_base_paise IS NULL OR payable_base_paise >= 0), -- PM ratified pre-tax
  payable_tax_paise          BIGINT      CHECK (payable_tax_paise IS NULL OR payable_tax_paise >= 0),
  advance_deducted_paise     BIGINT      NOT NULL DEFAULT 0 CHECK (advance_deducted_paise >= 0), -- 26-ch6
  retention_held_paise       BIGINT      NOT NULL DEFAULT 0 CHECK (retention_held_paise >= 0), -- 26-ch6
  due_now_paise              BIGINT      CHECK (due_now_paise IS NULL OR due_now_paise >= 0), -- 26-ch6
  po_variance_paise          BIGINT,                                        -- signed paise vs uploaded_po_commercial.base_amount_paise
  currency_code              CHAR(3)     NOT NULL DEFAULT 'INR',
  all_lines_checked          BOOLEAN     NOT NULL DEFAULT false,            -- 26-ch6
  is_supply_only_no_jmr      BOOLEAN     NOT NULL DEFAULT false,            -- 26-ch6 OQ-CH6-13
  is_over_po                 BOOLEAN     NOT NULL DEFAULT false,            -- triggers 6.G / 6.3 over-PO approval (DM-W14)
  over_po_cycle_id           BIGINT      REFERENCES approval_cycle(id),
  status_code                SMALLINT    NOT NULL DEFAULT 6001 REFERENCES state_codes(code) CHECK (status_code / 100 = 60),
  finance_tracker_handoff_id BIGINT      REFERENCES finance_tracker_handoff(id), -- non-NULL from 6006 onward (DM-W431)
  submitted_by               BIGINT      NOT NULL REFERENCES app_user(id),
  submitted_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  pm_ratified_by             BIGINT      REFERENCES app_user(id),
  pm_ratified_at             TIMESTAMPTZ,
  finance_verified_by        BIGINT      REFERENCES app_user(id),
  finance_verified_at        TIMESTAMPTZ,
  return_note                TEXT,                                          -- required on 6003 Returned
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (uploaded_po_id, version_no),
  CHECK (status_code NOT IN (6006, 6007, 6008) OR finance_tracker_handoff_id IS NOT NULL),
  CHECK (status_code <> 6003 OR return_note IS NOT NULL)
);
CREATE INDEX final_bill_store_status ON final_bill (store_id, status_code);
CREATE INDEX final_bill_po_ver ON final_bill (uploaded_po_id, version_no DESC);
CREATE INDEX final_bill_vendor ON final_bill (vendor_company_id, status_code);
CREATE INDEX final_bill_over_po_open_idx
  ON final_bill (store_id, submitted_at)
  WHERE is_over_po AND status_code IN (6001, 6002, 6004, 6005, 6006);

-- Table 75: final_bill_line (item-wise parsed bill & JMR lines vs uploaded_po_line, DM-W434, 26-ch6, RLS)
CREATE TABLE final_bill_line (
  id                    BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  final_bill_id         BIGINT        NOT NULL REFERENCES final_bill(id),
  uploaded_po_line_id   BIGINT        REFERENCES uploaded_po_line(id),      -- NULL for extra uncontracted line items
  line_no               INTEGER       NOT NULL CHECK (line_no > 0),
  item_code             TEXT,
  description           TEXT          NOT NULL,
  unit                  TEXT          NOT NULL,
  po_qty                NUMERIC(12,3) CHECK (po_qty IS NULL OR po_qty >= 0),
  jmr_qty               NUMERIC(12,3) CHECK (jmr_qty IS NULL OR jmr_qty >= 0),
  billed_qty            NUMERIC(12,3) NOT NULL CHECK (billed_qty >= 0),
  ratified_qty          NUMERIC(12,3) CHECK (ratified_qty IS NULL OR ratified_qty >= 0),
  po_rate_paise         BIGINT        CHECK (po_rate_paise IS NULL OR po_rate_paise >= 0),
  billed_rate_paise     BIGINT        NOT NULL CHECK (billed_rate_paise >= 0),
  ratified_rate_paise   BIGINT        CHECK (ratified_rate_paise IS NULL OR ratified_rate_paise >= 0),
  ratified_amount_paise BIGINT        CHECK (ratified_amount_paise IS NULL OR ratified_amount_paise >= 0),
  currency_code         CHAR(3)       NOT NULL DEFAULT 'INR',
  flag_code             SMALLINT      REFERENCES state_codes(code) CHECK (flag_code IS NULL OR flag_code BETWEEN 9561 AND 9564),
  ai_flag_reason        TEXT,                                               -- 26-ch6
  manual_checked        BOOLEAN       NOT NULL DEFAULT false,               -- G-ch6-17 (26-ch6)
  manual_checked_by     BIGINT        REFERENCES app_user(id),
  manual_checked_at     TIMESTAMPTZ,
  pm_note               TEXT,
  extra_fields_json     JSONB         NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'), -- DM-W458
  version               INTEGER       NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (final_bill_id, line_no)
);
CREATE INDEX final_bill_line_bill ON final_bill_line (final_bill_id);

-- Table 76: retention_record (6/12-month retention hold per final bill, place 63, md_41, 26-ch6, RLS)
CREATE TABLE retention_record (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id            BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id      BIGINT      NOT NULL REFERENCES uploaded_po(id),
  final_bill_id       BIGINT      NOT NULL UNIQUE REFERENCES final_bill(id),
  vendor_company_id   BIGINT      NOT NULL REFERENCES vendor_company(id),
  held_amount_paise   BIGINT      NOT NULL CHECK (held_amount_paise >= 0),
  currency_code       CHAR(3)     NOT NULL DEFAULT 'INR',
  retention_months    SMALLINT    NOT NULL CHECK (retention_months > 0),
  held_from_date      DATE        NOT NULL,
  release_due_date    DATE        NOT NULL,
  status_code         SMALLINT    NOT NULL DEFAULT 6301 REFERENCES state_codes(code) CHECK (status_code / 100 = 63),
  hold_reason         TEXT,                                                 -- required on 6303 Held for defect
  terms_conflict_flag BOOLEAN     NOT NULL DEFAULT false,                   -- 26-ch6
  terms_resolved_by   BIGINT      REFERENCES app_user(id),
  terms_resolved_at   TIMESTAMPTZ,
  release_flagged_by  BIGINT      REFERENCES app_user(id),                  -- 26-ch6
  release_flagged_at  TIMESTAMPTZ,
  release_flag_reason TEXT,
  released_by         BIGINT      REFERENCES app_user(id),
  released_at         TIMESTAMPTZ,
  released_payment_id BIGINT,                                               -- FK to payment_record added below
  version             INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),  -- optimistic lock (16 §7.1)
  CHECK (release_due_date >= held_from_date),
  CHECK (status_code <> 6303 OR hold_reason IS NOT NULL),
  CHECK ((status_code = 6304) = (released_at IS NOT NULL AND released_by IS NOT NULL))
);
CREATE INDEX retention_record_due ON retention_record (release_due_date) WHERE status_code IN (6301, 6302, 6303);
CREATE INDEX retention_record_store ON retention_record (store_id, status_code);

-- Table 77: payment_record (append-only bank UTR ledger reflected from Finance tracker, E3, E5, DM-W431, 22-ch2, 26-ch6, RLS)
CREATE TABLE payment_record (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id             BIGINT      REFERENCES uploaded_po(id),        -- NULL for Ch 2 GC Rs 6L early advance
  vendor_company_id          BIGINT      NOT NULL REFERENCES vendor_company(id),
  payment_kind_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (payment_kind_code BETWEEN 9571 AND 9574),
  po_advance_pi_id           BIGINT      REFERENCES po_advance_pi(id),
  final_bill_id              BIGINT      REFERENCES final_bill(id),
  retention_record_id        BIGINT      REFERENCES retention_record(id),
  finance_tracker_handoff_id BIGINT      REFERENCES finance_tracker_handoff(id),
  amount_paise               BIGINT      NOT NULL CHECK (amount_paise > 0),
  tax_paise                  BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  currency_code              CHAR(3)     NOT NULL DEFAULT 'INR',
  utr_ref                    TEXT        NOT NULL,
  paid_on                    DATE        NOT NULL,
  proof_file_id              UUID        REFERENCES file_blob(id),
  is_reversal                BOOLEAN     NOT NULL DEFAULT false,            -- OQ-CH6-12 reversal preserves amount_paise > 0 (26-ch6)
  reverses_payment_id        BIGINT      REFERENCES payment_record(id),     -- 22-ch2, 26-ch6
  recorded_by                BIGINT      REFERENCES app_user(id),           -- NULL when synced by worker
  recorded_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (utr_ref, payment_kind_code, store_id, vendor_company_id),
  CHECK (is_reversal = (reverses_payment_id IS NOT NULL)),
  CHECK (
    (po_advance_pi_id IS NOT NULL)::integer
    + (final_bill_id IS NOT NULL)::integer
    + (retention_record_id IS NOT NULL)::integer = 1
  )
);
CREATE UNIQUE INDEX payment_record_handoff_utr_uniq
  ON payment_record (finance_tracker_handoff_id, lower(btrim(utr_ref)))
  WHERE finance_tracker_handoff_id IS NOT NULL AND reverses_payment_id IS NULL;
CREATE INDEX payment_record_store_date ON payment_record (store_id, paid_on DESC);
CREATE INDEX payment_record_vendor_date ON payment_record (vendor_company_id, paid_on DESC);
CREATE TRIGGER payment_record_append_only BEFORE UPDATE OR DELETE ON payment_record
  FOR EACH ROW EXECUTE FUNCTION append_only();

ALTER TABLE retention_record
  ADD CONSTRAINT retention_record_released_payment_fk
  FOREIGN KEY (released_payment_id) REFERENCES payment_record(id);

-- Table 78: ndc_record (No Dues Certificate per PO / vendor, 6.F/6.5, DM-W16, DM-W450, 26-ch6 M60)
-- DM-W450: Pre-payment / provisional NDC upload is retired. Signed NDC upload and verification require Finance Paid
-- status on final_bill (6007 in canonical 8-code place 60; PRD 5-code shorthand 6004 -> 6005).
CREATE TABLE ndc_record (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id          BIGINT      NOT NULL REFERENCES store(id),
  uploaded_po_id    BIGINT      NOT NULL UNIQUE REFERENCES uploaded_po(id),
  vendor_company_id BIGINT      NOT NULL REFERENCES vendor_company(id),
  version_no        INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),  -- 26-ch6
  is_provisional    BOOLEAN     NOT NULL DEFAULT false CONSTRAINT ndc_record_no_provisional CHECK (is_provisional = false), -- DM-W450: pre-payment/provisional NDC retired (26-ch6 M60)
  template_file_id  UUID        REFERENCES file_blob(id),
  signed_file_id    UUID        REFERENCES file_blob(id),
  signed_on         DATE,
  mismatch_note     TEXT,                                                   -- 26-ch6
  uploaded_by       BIGINT      REFERENCES app_user(id),
  uploaded_at       TIMESTAMPTZ,
  verified_by       BIGINT      REFERENCES app_user(id),
  verified_at       TIMESTAMPTZ,
  version           INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),    -- optimistic lock (16 §7.1)
  CHECK ((signed_file_id IS NULL) = (uploaded_at IS NULL)),
  CHECK (verified_at IS NULL OR signed_file_id IS NOT NULL)
);
CREATE INDEX ndc_record_store ON ndc_record (store_id);

CREATE FUNCTION ndc_record_requires_paid_bill() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_provisional THEN
    RAISE EXCEPTION 'ndc_record: pre-payment provisional NDC is retired (DM-W450)'
      USING ERRCODE = '23514';
  END IF;
  IF (NEW.signed_file_id IS NOT NULL OR NEW.verified_at IS NOT NULL) AND NOT EXISTS (
    SELECT 1
      FROM tvastar.final_bill fb
     WHERE fb.uploaded_po_id = NEW.uploaded_po_id
       AND fb.status_code IN (6007, 6008)
  ) THEN
    RAISE EXCEPTION 'ndc_record: signed NDC upload/verification requires Finance Paid final_bill (6007 / PRD 6004) (DM-W450)'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ndc_record_requires_paid_bill BEFORE INSERT OR UPDATE ON ndc_record
  FOR EACH ROW EXECUTE FUNCTION ndc_record_requires_paid_bill();

-- Table 79: handover_document (zero-PO-value store handover dossier PM -> City FM, place 61; 6104 RETIRED per DM-W434; PO commercial snapshot isolated in handover_document_po_snapshot per DM-W307, 26-ch6)
CREATE TABLE handover_document (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  version_no              INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  slot_master_version_id  BIGINT      NOT NULL REFERENCES master_version(id),
  compiled_file_id        UUID        REFERENCES file_blob(id),
  status_code             SMALLINT    NOT NULL DEFAULT 6101 REFERENCES state_codes(code) CHECK (status_code IN (6101, 6102, 6103)),
  first_submitted_at      TIMESTAMPTZ,                                      -- anchors 3d City FM clock (DM-W37, 26-ch6)
  revision_count          SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0), -- 26-ch6
  empty_register_declared BOOLEAN     NOT NULL DEFAULT false,               -- G-ch6-12 (26-ch6)
  pack_manifest_json      JSONB       NOT NULL DEFAULT '{}'::jsonb,         -- 26-ch6
  snapshot_sha256         TEXT        CHECK (snapshot_sha256 IS NULL OR snapshot_sha256 ~ '^[0-9a-f]{64}$'), -- 26-ch6
  keys_and_utilities_json JSONB       NOT NULL DEFAULT '{}'::jsonb,         -- 26-ch6
  submitted_by            BIGINT      REFERENCES app_user(id),
  submitted_at            TIMESTAMPTZ,
  signoff_due_at          TIMESTAMPTZ,                                      -- 3 calendar days; escalates to Central FM, never auto-transfers (DM-W434)
  signed_off_by           BIGINT      REFERENCES app_user(id),              -- City FM (9012) or Central FM (9013)
  signed_off_at           TIMESTAMPTZ,
  return_note             TEXT,
  version                 INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, version_no),
  CHECK (status_code <> 6102 OR (submitted_by IS NOT NULL AND submitted_at IS NOT NULL AND signoff_due_at IS NOT NULL)),
  CHECK ((status_code = 6103) = (signed_off_by IS NOT NULL AND signed_off_at IS NOT NULL))
);
CREATE INDEX handover_document_store_status ON handover_document (store_id, status_code);

-- Table 79a: handover_supplier_slot (per-slot supplier/PM uploads inside handover_document, place 66, 26-ch6)
CREATE TABLE handover_supplier_slot (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  handover_document_id       BIGINT      NOT NULL REFERENCES handover_document(id),
  handover_doc_slot_id       BIGINT      NOT NULL REFERENCES handover_doc_slot(id),
  assigned_vendor_company_id BIGINT      REFERENCES vendor_company(id),     -- NULL when PM supplies directly
  status_code                SMALLINT    NOT NULL DEFAULT 6610 REFERENCES state_codes(code) CHECK (status_code / 100 = 66),
  file_id                    UUID        REFERENCES file_blob(id),
  store_file_link_id         BIGINT      REFERENCES store_file_link(id),
  supplied_by                BIGINT      REFERENCES app_user(id),
  supplied_at                TIMESTAMPTZ,
  return_note                TEXT,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (handover_document_id, handover_doc_slot_id),
  CHECK (status_code <> 6620 OR (file_id IS NOT NULL AND supplied_at IS NOT NULL)),
  CHECK (status_code <> 6630 OR return_note IS NOT NULL)
);
CREATE INDEX handover_supplier_slot_doc ON handover_supplier_slot (handover_document_id, status_code);

-- Table 79b: handover_admin_gap (blocking vs post-sign administrative gaps on handover_document, G-ch6-13, 26-ch6)
CREATE TABLE handover_admin_gap (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  handover_document_id BIGINT      NOT NULL REFERENCES handover_document(id),
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  gap_kind_code        SMALLINT    NOT NULL DEFAULT 9354 REFERENCES state_codes(code) CHECK (gap_kind_code BETWEEN 9311 AND 9379),
  is_blocking          BOOLEAN     NOT NULL DEFAULT false,                  -- true = identity/custody/safety/financial; false = admin
  description          TEXT        NOT NULL,
  owner_user_id        BIGINT      NOT NULL REFERENCES app_user(id),
  task_id              BIGINT      REFERENCES task(id),
  resolved_file_id     UUID        REFERENCES file_blob(id),
  resolved_by          BIGINT      REFERENCES app_user(id),
  resolved_at          TIMESTAMPTZ,
  created_by           BIGINT      NOT NULL REFERENCES app_user(id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX handover_admin_gap_open ON handover_admin_gap (handover_document_id) WHERE resolved_at IS NULL;

-- Table 79c: handover_document_po_snapshot (1:1 frozen sanitized PO value snapshot for FM & commercial roles behind DM-W307 FORCE RLS, 10-data-model.md sync, E3, E20)
CREATE TABLE handover_document_po_snapshot (
  handover_document_id     BIGINT      PRIMARY KEY REFERENCES handover_document(id),
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  po_summary_snapshot_json JSONB       NOT NULL DEFAULT '[]'::jsonb,        -- integer *_paise & currency_code per PO; zero PO PDF links
  currency_code            CHAR(3)     NOT NULL DEFAULT 'INR',
  frozen_by                BIGINT      NOT NULL REFERENCES app_user(id),
  frozen_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE INDEX handover_document_po_snapshot_store ON handover_document_po_snapshot (store_id);

-- Table 80: asset (store and company physical asset register, place 62, optional ITAM link 06-reuse-itam.md, DM-W344, DM-W372, DM-W451, DM-W452, 26-ch6 M60)
-- DM-W452: asset_tag_code (PRD asset_code) uses immutable, never-reused '<store_code>-<category_code>-<running_number>'
-- (e.g. 'BLR0001-HVAC-001' or 'BLR-0042-HVAC-001'), enforced by CHECK + BEFORE UPDATE OR DELETE immutability trigger.
CREATE TABLE asset (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  asset_tag_code            TEXT        NOT NULL UNIQUE CONSTRAINT asset_tag_code_format_chk CHECK (asset_tag_code ~ '^[A-Z0-9]+(-[A-Z0-9]+)*-[A-Z]{2,6}-[0-9]{3,}$'), -- DM-W452: '<store_code>-<category_code>-<running_number>' immutable, never reused (PRD asset_code)
  category_code             SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (category_code BETWEEN 9581 AND 9590),
  name                      TEXT        NOT NULL,
  make_model                TEXT,
  serial_no                 TEXT,
  invoice_no                TEXT,                                           -- 26-ch6
  cost_paise                BIGINT      CHECK (cost_paise IS NULL OR cost_paise >= 0), -- pre-tax (E3, PRD 6.J, 26-ch6)
  currency_code             CHAR(3)     NOT NULL DEFAULT 'INR',             -- E3 currency paired with cost_paise
  location_text             TEXT,                                           -- 26-ch6
  custodian_user_id         BIGINT      REFERENCES app_user(id),            -- 26-ch6
  photo_file_id             UUID        REFERENCES file_blob(id),           -- 26-ch6
  uploaded_po_id            BIGINT      REFERENCES uploaded_po(id),         -- NULL for historical import / landlord fixture
  vendor_company_id         BIGINT      REFERENCES vendor_company(id),
  status_code               SMALLINT    NOT NULL DEFAULT 6201 REFERENCES state_codes(code) CHECK (status_code / 100 = 62),
  commissioned_on           DATE,
  warranty_expiry_on        DATE,
  warranty_doc_file_id      UUID        REFERENCES file_blob(id),
  is_confirmed              BOOLEAN     NOT NULL DEFAULT false,             -- 26-ch6
  confirmed_by              BIGINT      REFERENCES app_user(id),
  confirmed_at              TIMESTAMPTZ,
  first_tag_scan_at         TIMESTAMPTZ,                                    -- G-ch6-12 tag application evidence (26-ch6)
  last_qr_check_at          TIMESTAMPTZ,                                    -- DM-W138/DM-W451 periodic QR verification (Settings 9735/qr_recheck, default 180d)
  next_qr_check_due_on      DATE,                                           -- driven by Settings qr_verification_interval_days (default 180d, DM-W451)
  transferred_from_asset_id BIGINT      REFERENCES asset(id),               -- 26-ch6
  moved_to_store_id         BIGINT      REFERENCES store(id),               -- set on 6202 Moved/Transferred
  disposition_note          TEXT,                                           -- required on 6202 / 6203
  disposition_at            TIMESTAMPTZ,
  disposition_by            BIGINT      REFERENCES app_user(id),
  itam_asset_id             UUID,                                           -- optional ITAM bridge for 9110 IT assets (06-reuse-itam.md)
  itam_asset_tag            TEXT,
  created_by                BIGINT      NOT NULL REFERENCES app_user(id),
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by                BIGINT      REFERENCES app_user(id),            -- 26-ch6
  updated_at                TIMESTAMPTZ,
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK (status_code <> 6202 OR (moved_to_store_id IS NOT NULL AND moved_to_store_id <> store_id AND disposition_note IS NOT NULL AND disposition_at IS NOT NULL)),
  CHECK (status_code <> 6203 OR (disposition_note IS NOT NULL AND disposition_at IS NOT NULL))
);
CREATE INDEX asset_store_status ON asset (store_id, status_code);
CREATE INDEX asset_warranty_due ON asset (warranty_expiry_on) WHERE status_code = 6201 AND warranty_expiry_on IS NOT NULL;
CREATE INDEX asset_qr_due ON asset (next_qr_check_due_on) WHERE status_code = 6201 AND next_qr_check_due_on IS NOT NULL;
CREATE INDEX asset_itam_link ON asset (itam_asset_id) WHERE itam_asset_id IS NOT NULL;

CREATE FUNCTION asset_immutable_tag_code() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'asset: rows cannot be deleted so asset_tag_code is never reused; retire with status_code 6203 (DM-W452, E5)'
      USING ERRCODE = '55000';
  END IF;
  IF NEW.asset_tag_code IS DISTINCT FROM OLD.asset_tag_code THEN
    RAISE EXCEPTION 'asset.asset_tag_code is immutable once minted (DM-W452)'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER asset_immutable_tag_code_trg BEFORE UPDATE OR DELETE ON asset
  FOR EACH ROW EXECUTE FUNCTION asset_immutable_tag_code();

-- Table 80a: asset_change_request (asset transfer 6202 / disposal 6203 request & dual camera proof, place 64, DM-W15, 26-ch6)
CREATE TABLE asset_change_request (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  asset_id                  BIGINT      NOT NULL REFERENCES asset(id),
  is_transfer               BOOLEAN     NOT NULL,                           -- true = transfer (6202), false = disposal (6203)
  target_store_id           BIGINT      REFERENCES store(id),               -- NOT NULL iff is_transfer
  reason                    TEXT        NOT NULL,
  status_code               SMALLINT    NOT NULL DEFAULT 6410 REFERENCES state_codes(code) CHECK (status_code / 100 = 64),
  approval_cycle_id         BIGINT      REFERENCES approval_cycle(id),
  revision_count            SMALLINT    NOT NULL DEFAULT 0 CHECK (revision_count >= 0),
  origin_proof_file_id      UUID        REFERENCES file_blob(id),           -- camera 9301
  origin_proof_by           BIGINT      REFERENCES app_user(id),
  origin_proof_at           TIMESTAMPTZ,
  destination_proof_file_id UUID        REFERENCES file_blob(id),           -- camera 9301
  destination_proof_by      BIGINT      REFERENCES app_user(id),
  destination_proof_at      TIMESTAMPTZ,
  exception_note            TEXT,
  requested_by              BIGINT      NOT NULL REFERENCES app_user(id),
  requested_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at              TIMESTAMPTZ,
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (NOT is_transfer OR (target_store_id IS NOT NULL AND target_store_id <> store_id)),
  CHECK (is_transfer OR target_store_id IS NULL)
);
CREATE UNIQUE INDEX asset_change_request_one_open
  ON asset_change_request (asset_id) WHERE status_code IN (6410, 6420, 6430, 6440);

-- Table 80b: asset_verification_round (initial handover & 180-day QR verification rounds, place 65, DM-W138, 26-ch6)
CREATE TABLE asset_verification_round (
  id                     BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id               BIGINT      NOT NULL REFERENCES store(id),
  round_no               INTEGER     NOT NULL CHECK (round_no > 0),
  is_initial_handover    BOOLEAN     NOT NULL DEFAULT false,
  due_on                 DATE        NOT NULL,
  status_code            SMALLINT    NOT NULL DEFAULT 6510 REFERENCES state_codes(code) CHECK (status_code / 100 = 65),
  expected_asset_ids     BIGINT[]    NOT NULL DEFAULT '{}',                 -- frozen expected set (DM-W138)
  expected_snapshot_json JSONB       NOT NULL DEFAULT '[]'::jsonb,
  not_found_json         JSONB       NOT NULL DEFAULT '[]'::jsonb,
  variance_report_json   JSONB,
  completed_at           TIMESTAMPTZ,
  resolved_by            BIGINT      REFERENCES app_user(id),               -- Central FM (9013) on 6540
  resolved_at            TIMESTAMPTZ,
  version                INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, round_no)
);
CREATE INDEX asset_verification_round_store ON asset_verification_round (store_id, status_code);

-- Table 80c: asset_verification_scan (UUIDv7 mobile-offline PK; append-only QR scan log, E5, DM-W18, DM-W138, 26-ch6)
CREATE TABLE asset_verification_scan (
  id                 UUID        PRIMARY KEY DEFAULT uuidv7() CHECK (substr(id::text, 15, 1) = '7'),
  round_id           BIGINT      NOT NULL REFERENCES asset_verification_round(id),
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  asset_id           BIGINT      REFERENCES asset(id),                      -- NULL if foreign/unregistered QR scanned
  scanned_tag_code   TEXT        NOT NULL,
  is_expected        BOOLEAN     NOT NULL,
  photo_file_id      UUID        NOT NULL REFERENCES file_blob(id),         -- camera-only 9301 enforced by API
  gps_lat_e6         INTEGER     NOT NULL CHECK (gps_lat_e6 BETWEEN -90000000 AND 90000000),
  gps_lng_e6         INTEGER     NOT NULL CHECK (gps_lng_e6 BETWEEN -180000000 AND 180000000),
  gps_accuracy_m     INTEGER     NOT NULL CHECK (gps_accuracy_m >= 0),
  condition_note     TEXT,
  scanned_by         BIGINT      NOT NULL REFERENCES app_user(id),
  scanned_at         TIMESTAMPTZ NOT NULL,                                  -- phone clock
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT now(),                    -- authoritative clock (DM-W19)
  UNIQUE (round_id, scanned_tag_code)
);
CREATE TRIGGER asset_verification_scan_append_only BEFORE UPDATE OR DELETE ON asset_verification_scan
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 81: asset_tag_print (append-only QR/barcode tag print audit log, 6.B, E5)
CREATE TABLE asset_tag_print (
  id                BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  asset_id          BIGINT      NOT NULL REFERENCES asset(id),
  store_id          BIGINT      NOT NULL REFERENCES store(id),
  print_batch_no    INTEGER     NOT NULL CHECK (print_batch_no > 0),
  label_format_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (label_format_code IN (9591, 9592)),
  pdf_file_id       UUID        REFERENCES file_blob(id),
  printed_by        BIGINT      NOT NULL REFERENCES app_user(id),
  printed_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX asset_tag_print_asset ON asset_tag_print (asset_id, printed_at DESC);
CREATE TRIGGER asset_tag_print_append_only BEFORE UPDATE OR DELETE ON asset_tag_print
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- =============================================================================
-- SECTION 12: CHAPTER 7 — LIVE UPKEEP, REMINDERS, MODIFICATIONS (SLICE 011)
-- =============================================================================

-- Table 82: fm_visit (recurring 30-day City FM upkeep visit, place 70: 7001 Due, 7002 Visited, 7003 Overdue, 7004 Declined, 7005 Closed; DM-W5, DM-W68, DM-W191, DM-W345, 27-ch7)
CREATE TABLE fm_visit (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  visit_no                INTEGER     NOT NULL CHECK (visit_no > 0),
  due_on                  DATE        NOT NULL,                             -- go_live_date + 30d, then every 30d (DM-W5, DM-W191)
  status_code             SMALLINT    NOT NULL DEFAULT 7001 REFERENCES state_codes(code) CHECK (status_code / 100 = 70),
  delegation_id           BIGINT,                                           -- FK to fm_visit_delegation added below (27-ch7)
  scheduled_for_at        TIMESTAMPTZ,                                      -- 27-ch7
  checklist_run_id        BIGINT      REFERENCES checklist_run(id),
  visited_by              BIGINT      REFERENCES app_user(id),              -- City FM (9012) or delegated Store Manager (9014)
  submitted_at            TIMESTAMPTZ,                                      -- phone clock
  server_received_at      TIMESTAMPTZ,                                      -- authoritative receipt clock (DM-W19)
  declined_by             BIGINT      REFERENCES app_user(id),              -- delegated Store Manager on 7004 (27-ch7)
  declined_at             TIMESTAMPTZ,
  decline_reason          TEXT,
  rescheduled_by          BIGINT      REFERENCES app_user(id),              -- 27-ch7
  rescheduled_at          TIMESTAMPTZ,
  catch_up_visit_id       BIGINT      REFERENCES fm_visit(id),              -- 27-ch7
  has_unresolved_conflict BOOLEAN     NOT NULL DEFAULT false,               -- 27-ch7 offline dual-submission flag
  reviewed_by             BIGINT      REFERENCES app_user(id),              -- Central FM (9013) optional audit review
  reviewed_at             TIMESTAMPTZ,
  review_note             TEXT,
  version                 INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, visit_no),
  CHECK (status_code <> 7002 OR (visited_by IS NOT NULL AND server_received_at IS NOT NULL)), -- fixed per model.json & 27-ch7 OQ #3
  CHECK (status_code <> 7004 OR (declined_by IS NOT NULL AND declined_at IS NOT NULL AND decline_reason IS NOT NULL))
);
CREATE INDEX fm_visit_store_due ON fm_visit (store_id, due_on DESC);
CREATE INDEX fm_visit_open_due ON fm_visit (due_on) WHERE status_code IN (7001, 7003, 7004);
CREATE INDEX fm_visit_store_conflict ON fm_visit (store_id) WHERE has_unresolved_conflict = true;

-- Table 82a: fm_visit_delegation (one-visit or recurring Store Manager visit delegation, 13-auth §8.2, 27-ch7 M71)
CREATE TABLE fm_visit_delegation (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  city_fm_user_id    BIGINT      NOT NULL REFERENCES app_user(id),
  store_mgr_user_id  BIGINT      NOT NULL REFERENCES app_user(id),
  scope_code         SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (scope_code IN (9593, 9594)), -- 9593 one_visit, 9594 recurring
  fm_visit_id        BIGINT      REFERENCES fm_visit(id),
  granted_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at         TIMESTAMPTZ,
  revoked_by         BIGINT      REFERENCES app_user(id),
  revoke_reason_code SMALLINT    REFERENCES state_codes(code) CHECK (revoke_reason_code IS NULL OR revoke_reason_code BETWEEN 9595 AND 9599),
  version            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((scope_code = 9593) = (fm_visit_id IS NOT NULL)),
  CHECK ((revoked_at IS NULL) = (revoke_reason_code IS NULL))
);
CREATE UNIQUE INDEX fm_visit_delegation_live_recurring
  ON fm_visit_delegation (store_id, store_mgr_user_id) WHERE revoked_at IS NULL AND scope_code = 9594;
CREATE UNIQUE INDEX fm_visit_delegation_live_one_visit
  ON fm_visit_delegation (fm_visit_id, store_mgr_user_id) WHERE revoked_at IS NULL AND scope_code = 9593;
CREATE INDEX fm_visit_delegation_mgr_live
  ON fm_visit_delegation (store_mgr_user_id, store_id) WHERE revoked_at IS NULL;

ALTER TABLE fm_visit
  ADD CONSTRAINT fm_visit_delegation_fk
  FOREIGN KEY (delegation_id) REFERENCES fm_visit_delegation(id);

-- Table 82b: fm_visit_conflict_submission (preserves competing offline visit evidence sets, G-ch7-25, 27-ch7 M71)
CREATE TABLE fm_visit_conflict_submission (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fm_visit_id               BIGINT      NOT NULL REFERENCES fm_visit(id),
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  submitted_by              BIGINT      NOT NULL REFERENCES app_user(id),
  submitted_at              TIMESTAMPTZ NOT NULL,
  server_received_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  answers_snapshot_json     JSONB       NOT NULL,                           -- [{template_item_id, result_code, photo_file_id, remark}]
  resolved_by               BIGINT      REFERENCES app_user(id),
  resolved_at               TIMESTAMPTZ,
  resolution_note           TEXT,
  resolved_checklist_run_id BIGINT      REFERENCES checklist_run(id),
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((resolved_at IS NULL) = (resolved_by IS NULL AND resolved_checklist_run_id IS NULL))
);
CREATE INDEX fm_visit_conflict_open ON fm_visit_conflict_submission (fm_visit_id) WHERE resolved_at IS NULL;

-- Table 83: upkeep_event (periodic upkeep events: 180d deep clean/paint/pest & 1yr/2yr painting, place 72: 7201 Due, 7202 Marked done, 7203 Closed; E1, DM-W328, 27-ch7 M73)
CREATE TABLE upkeep_event (
  id                   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id             BIGINT      NOT NULL REFERENCES store(id),
  event_kind_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (event_kind_code BETWEEN 9601 AND 9610 OR event_kind_code IN (9619, 9620, 9630, 9635)),
  occurrence_no        INTEGER     NOT NULL DEFAULT 1 CHECK (occurrence_no > 0), -- 27-ch7 M73
  status_code          SMALLINT    NOT NULL DEFAULT 7201 REFERENCES state_codes(code) CHECK (status_code / 100 = 72),
  due_on               DATE        NOT NULL,
  opt_in_booked        BOOLEAN     NOT NULL DEFAULT false,                  -- 9635 90d optional pest midpoint (27-ch7)
  booked_by            BIGINT      REFERENCES app_user(id),
  booked_at            TIMESTAMPTZ,
  paint_choice_code    SMALLINT    REFERENCES state_codes(code) CHECK (paint_choice_code IS NULL OR paint_choice_code BETWEEN 9611 AND 9615),
  decided_by           BIGINT      REFERENCES app_user(id),
  decided_at           TIMESTAMPTZ,
  completed_on         DATE,
  server_received_at   TIMESTAMPTZ,                                         -- 27-ch7 M73
  confirmed_by         BIGINT      REFERENCES app_user(id),
  confirmed_at         TIMESTAMPTZ,
  proof_file_id        UUID        REFERENCES file_blob(id),
  estimated_cost_paise BIGINT      CHECK (estimated_cost_paise IS NULL OR estimated_cost_paise >= 0),
  currency_code        CHAR(3)     NOT NULL DEFAULT 'INR',
  note                 TEXT,
  version              INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  UNIQUE (store_id, event_kind_code, occurrence_no),
  CHECK (status_code <> 7202 OR (completed_on IS NOT NULL AND server_received_at IS NOT NULL)) -- fixed per model.json & 27-ch7 OQ #3
);
CREATE INDEX upkeep_event_store_due ON upkeep_event (store_id, due_on DESC);
CREATE INDEX upkeep_event_open_due ON upkeep_event (due_on) WHERE status_code = 7201;

-- Table 83a: fm_action_executor_default (Central FM standing action-item executor defaults by city/global, DM-W48, 27-ch7 M72)
CREATE TABLE fm_action_executor_default (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  city_id                    BIGINT      REFERENCES city(id),               -- NULL = all-cities fallback
  default_executor_role_code SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (default_executor_role_code IN (9012, 9014, 9021)),
  default_vendor_company_id  BIGINT      REFERENCES vendor_company(id),
  active                     BOOLEAN     NOT NULL DEFAULT true,
  set_by                     BIGINT      NOT NULL REFERENCES app_user(id),
  set_at                     TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);
CREATE UNIQUE INDEX fm_action_executor_default_live
  ON fm_action_executor_default (COALESCE(city_id, 0)) WHERE active;

-- Table 84: fm_action_item (repair actions from 30d visits or upkeep events, place 71: 7101 Open, 7102 Closed by CFM, 7103 Fix awaits SM, 7104 Reopened, 7105 SM confirmed; DM-W17, DM-W339, 27-ch7 M72)
CREATE TABLE fm_action_item (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  fm_visit_id                BIGINT      REFERENCES fm_visit(id),
  upkeep_event_id            BIGINT      REFERENCES upkeep_event(id),
  source_answer_id           UUID        REFERENCES checklist_item_answer(id),
  asset_id                   BIGINT      REFERENCES asset(id),
  applied_default_id         BIGINT      REFERENCES fm_action_executor_default(id), -- 27-ch7 M72
  title                      TEXT        NOT NULL,
  description                TEXT        NOT NULL,
  severity_code              SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (severity_code BETWEEN 9511 AND 9514),
  status_code                SMALLINT    NOT NULL DEFAULT 7101 REFERENCES state_codes(code) CHECK (status_code / 100 = 71),
  assigned_to_user_id        BIGINT      REFERENCES app_user(id),
  assigned_vendor_company_id BIGINT      REFERENCES vendor_company(id),
  due_on                     DATE        NOT NULL,
  promised_visit_at          TIMESTAMPTZ,                                   -- DM-W189 (27-ch7)
  sm_escalated_at            TIMESTAMPTZ,                                   -- 27-ch7
  sm_confirmed_by            BIGINT      REFERENCES app_user(id),           -- 7105 Store Manager confirm (DM-W231, 27-ch7)
  sm_confirmed_at            TIMESTAMPTZ,
  return_count               SMALLINT    NOT NULL DEFAULT 0 CHECK (return_count >= 0), -- 27-ch7
  return_reason              TEXT,
  reopen_count               SMALLINT    NOT NULL DEFAULT 0 CHECK (reopen_count >= 0), -- 27-ch7
  reopen_reason              TEXT,
  issue_photo_file_id        UUID        REFERENCES file_blob(id),
  closure_photo_file_id      UUID        REFERENCES file_blob(id),
  external_ticket_ref        TEXT,                                          -- optional osTicket ID (05-reuse-cpo-ticketing.md)
  raised_by                  BIGINT      NOT NULL REFERENCES app_user(id),
  raised_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_by                  BIGINT      REFERENCES app_user(id),           -- Central FM (9013) on 7102
  closed_at                  TIMESTAMPTZ,
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((status_code = 7102) = (closed_by IS NOT NULL AND closed_at IS NOT NULL)), -- fixed per model.json & 27-ch7 OQ #3
  CHECK (status_code <> 7105 OR (sm_confirmed_by IS NOT NULL AND sm_confirmed_at IS NOT NULL))
);
CREATE INDEX fm_action_item_store_status ON fm_action_item (store_id, status_code, due_on);
CREATE INDEX fm_action_item_executor_open ON fm_action_item (assigned_to_user_id, due_on) WHERE status_code <> 7102;
CREATE INDEX fm_action_item_vendor_open ON fm_action_item (assigned_vendor_company_id, due_on) WHERE status_code <> 7102 AND assigned_vendor_company_id IS NOT NULL;

-- Table 85: upkeep_reminder (recurring asset/store preventive service reminders 7.F, place 72, 27-ch7 M73)
CREATE TABLE upkeep_reminder (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  asset_id                   BIGINT      REFERENCES asset(id),              -- NULL for store-wide AMC
  service_kind_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (service_kind_code BETWEEN 9621 AND 9626 OR service_kind_code IN (9640, 9650, 9660, 9670)),
  status_code                SMALLINT    NOT NULL DEFAULT 7201 REFERENCES state_codes(code) CHECK (status_code / 100 = 72), -- 27-ch7 M73
  interval_days              SMALLINT    NOT NULL CHECK (interval_days > 0),
  interval_months            SMALLINT    CHECK (interval_months IS NULL OR interval_months > 0), -- 24-month inverter battery (27-ch7)
  last_serviced_on           DATE,
  next_due_on                DATE        NOT NULL,
  vendor_company_id          BIGINT      REFERENCES vendor_company(id),
  last_proof_file_id         UUID        REFERENCES file_blob(id),
  control_evidence_kind_code SMALLINT    REFERENCES state_codes(code) CHECK (control_evidence_kind_code IS NULL OR control_evidence_kind_code BETWEEN 9688 AND 9690), -- 27-ch7
  control_evidence_reason    TEXT,
  active                     BOOLEAN     NOT NULL DEFAULT true,
  updated_by                 BIGINT      REFERENCES app_user(id),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                    INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((control_evidence_kind_code IS NULL) = (control_evidence_reason IS NULL))
);
CREATE INDEX upkeep_reminder_due_live ON upkeep_reminder (next_due_on) WHERE active;
CREATE INDEX upkeep_reminder_store_live ON upkeep_reminder (store_id) WHERE active;

-- Table 85a: upkeep_reminder_completion (append-only 7.F rolling service completion log, E5, 27-ch7 M73)
CREATE TABLE upkeep_reminder_completion (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  upkeep_reminder_id BIGINT      NOT NULL REFERENCES upkeep_reminder(id),
  store_id           BIGINT      NOT NULL REFERENCES store(id),
  service_kind_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (service_kind_code BETWEEN 9621 AND 9626 OR service_kind_code IN (9640, 9650, 9660, 9670)),
  original_due_on    DATE        NOT NULL,
  service_date       DATE        NOT NULL,
  days_late          INTEGER     NOT NULL CHECK (days_late >= 0),
  next_due_on        DATE        NOT NULL,
  evidence_file_id   UUID        REFERENCES file_blob(id),
  note               TEXT,
  completed_by       BIGINT      NOT NULL REFERENCES app_user(id),
  server_received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX upkeep_reminder_completion_rem ON upkeep_reminder_completion (upkeep_reminder_id, server_received_at DESC);
CREATE TRIGGER upkeep_reminder_completion_append_only BEFORE UPDATE OR DELETE ON upkeep_reminder_completion
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 86: asset_modification (non-commercial modification header & parallel scope/cost review 7.G/7.H, place 73; zero money columns — all cost estimates live exclusively in RLS-gated asset_modification_estimate per DM-W64, DM-W77, DM-W307, DM-W437, 27-ch7 M74)
CREATE TABLE asset_modification (
  id                                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                           BIGINT      NOT NULL REFERENCES store(id),
  asset_id                           BIGINT      REFERENCES asset(id),      -- NULL for civil/layout store change
  kind_code                          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (kind_code BETWEEN 9631 AND 9634),
  urgency_code                       SMALLINT    NOT NULL DEFAULT 9681 REFERENCES state_codes(code) CHECK (urgency_code IN (9681, 9682)), -- 27-ch7 M74
  title                              TEXT        NOT NULL,
  justification                      TEXT        NOT NULL,
  external_ticket_ref                TEXT,                                  -- 27-ch7 M74
  status_code                        SMALLINT    NOT NULL DEFAULT 7310 REFERENCES state_codes(code) CHECK (status_code / 100 = 73),
  approval_cycle_id                  BIGINT      REFERENCES approval_cycle(id),
  scope_approval_cycle_id            BIGINT      REFERENCES approval_cycle(id), -- 27-ch7 M74
  cost_approval_cycle_id             BIGINT      REFERENCES approval_cycle(id), -- 27-ch7 M74
  cancellation_cycle_id              BIGINT      REFERENCES approval_cycle(id), -- 27-ch7 M74
  current_estimate_version_no        INTEGER     NOT NULL DEFAULT 0 CHECK (current_estimate_version_no >= 0),
  scope_revision_count               SMALLINT    NOT NULL DEFAULT 0 CHECK (scope_revision_count >= 0),
  cost_revision_count                SMALLINT    NOT NULL DEFAULT 0 CHECK (cost_revision_count >= 0),
  escalation_direction_note          TEXT,
  escalation_directed_by             BIGINT      REFERENCES app_user(id),
  escalation_directed_at             TIMESTAMPTZ,
  executor_user_id                   BIGINT      REFERENCES app_user(id),
  executor_vendor_company_id         BIGINT      REFERENCES vendor_company(id),
  execution_due_at                   TIMESTAMPTZ,
  execution_proof_received_at        TIMESTAMPTZ,
  proof_file_id                      UUID        REFERENCES file_blob(id),
  asset_outcome_code                 SMALLINT    REFERENCES state_codes(code) CHECK (asset_outcome_code IS NULL OR asset_outcome_code IN (9685, 9686, 9687)),
  asset_outcome_recorded_by          BIGINT      REFERENCES app_user(id),
  asset_outcome_recorded_at          TIMESTAMPTZ,
  withdrawal_reason                  TEXT,
  withdrawal_no_commitment_confirmed BOOLEAN,
  requested_by                       BIGINT      NOT NULL REFERENCES app_user(id), -- store_mgr (9014), city_fm (9012), central_fm (9013), never opening_team (9025)
  requested_at                       TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_by                       BIGINT      REFERENCES app_user(id),
  completed_at                       TIMESTAMPTZ,
  version                            INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((status_code = 7360) = (completed_by IS NOT NULL AND completed_at IS NOT NULL)) -- fixed per 27-ch7 M74 (7360 = Complete)
);
CREATE INDEX asset_modification_store_status ON asset_modification (store_id, status_code, requested_at DESC);
CREATE INDEX asset_modification_executor_open ON asset_modification (executor_user_id, execution_due_at) WHERE status_code IN (7340, 7350);

-- Table 86a: asset_modification_estimate (append-only versioned pre-tax paise estimates; commercial RLS DM-W307/DM-W64, 27-ch7 M74)
CREATE TABLE asset_modification_estimate (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  asset_modification_id   BIGINT      NOT NULL REFERENCES asset_modification(id),
  store_id                BIGINT      NOT NULL REFERENCES store(id),
  version_no              INTEGER     NOT NULL CHECK (version_no > 0),
  pre_tax_amount_paise    BIGINT      NOT NULL CHECK (pre_tax_amount_paise >= 0),
  tax_paise               BIGINT      NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  currency_code           CHAR(3)     NOT NULL DEFAULT 'INR',
  capex_limit_version_id  BIGINT      NOT NULL REFERENCES master_version(id),
  crossed_threshold       BOOLEAN     NOT NULL DEFAULT false,
  approver_sequence_codes SMALLINT[]  NOT NULL CHECK (cardinality(approver_sequence_codes) BETWEEN 1 AND 2),
  breakdown_json          JSONB       NOT NULL DEFAULT '[]'::jsonb,
  source_file_id          UUID        REFERENCES file_blob(id),
  submitted_by            BIGINT      NOT NULL REFERENCES app_user(id),
  submitted_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (asset_modification_id, version_no)
);
CREATE INDEX asset_mod_estimate_mod ON asset_modification_estimate (asset_modification_id, version_no DESC);
CREATE TRIGGER asset_mod_estimate_append_only BEFORE UPDATE OR DELETE ON asset_modification_estimate
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 86b: asset_modification_asset_link (append-only junction linking affected assets on execution, E5, 27-ch7 M74)
CREATE TABLE asset_modification_asset_link (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  asset_modification_id BIGINT      NOT NULL REFERENCES asset_modification(id),
  asset_id              BIGINT      NOT NULL REFERENCES asset(id),
  linked_by             BIGINT      NOT NULL REFERENCES app_user(id),
  linked_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (asset_modification_id, asset_id)
);
CREATE TRIGGER asset_mod_asset_link_append_only BEFORE UPDATE OR DELETE ON asset_modification_asset_link
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- =============================================================================
-- SECTION 13: RELEASE 2 & 3 — MIS PACKS, STORE REVIEWS, LESSONS, KAIZEN
-- =============================================================================

-- Table 87: mis_pack_snapshot (append-only weekly Monday & 1st-of-month executive packs, DM-W400, DM-W423, 20-shared, R2)
CREATE TABLE mis_pack_snapshot (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cadence_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (cadence_code IN (9641, 9642)),
  period_key         TEXT,                                                  -- e.g. '2026-W48' or '2026-11' (20-shared)
  period_start       DATE        NOT NULL,
  period_end         DATE        NOT NULL,
  data_as_of         TIMESTAMPTZ NOT NULL DEFAULT now(),                    -- 20-shared
  metrics_json       JSONB       NOT NULL,                                  -- SQL percentile_cont snapshot, never AVG()
  ai_run_id          BIGINT      REFERENCES ai_run(id),
  narrative_markdown TEXT,
  pdf_file_id        UUID        REFERENCES file_blob(id),
  replaces_pack_id   BIGINT      REFERENCES mis_pack_snapshot(id),          -- 20-shared
  sent_at            TIMESTAMPTZ,                                           -- 20-shared
  generated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cadence_code, period_start, period_end),
  CHECK (period_end >= period_start)
);
CREATE UNIQUE INDEX mis_pack_snapshot_cadence_key
  ON mis_pack_snapshot (cadence_code, period_key) WHERE period_key IS NOT NULL;
CREATE INDEX mis_pack_snapshot_cadence_time ON mis_pack_snapshot (cadence_code, period_end DESC);
CREATE TRIGGER mis_pack_snapshot_append_only BEFORE UPDATE OR DELETE ON mis_pack_snapshot
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 88: store_review (append-only post-closure store review, 6.F/6.L, md_43, 20-shared, R2/R3)
CREATE TABLE store_review (
  id                         BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                   BIGINT      NOT NULL REFERENCES store(id),
  version_no                 INTEGER     NOT NULL DEFAULT 1 CHECK (version_no > 0),
  sections_master_version_id BIGINT      NOT NULL REFERENCES master_version(id),
  sections_json              JSONB       NOT NULL,
  source_refs_json           JSONB       NOT NULL DEFAULT '[]'::jsonb,      -- 20-shared
  overall_summary            TEXT        NOT NULL,
  ai_run_id                  BIGINT      REFERENCES ai_run(id),
  recorded_by                BIGINT      NOT NULL REFERENCES app_user(id),
  recorded_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (store_id, version_no)
);
CREATE TRIGGER store_review_append_only BEFORE UPDATE OR DELETE ON store_review
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 89: lesson_learnt (captured store lessons; trigger freezes original_finding_text, 20-shared, R2)
CREATE TABLE lesson_learnt (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id              BIGINT      NOT NULL REFERENCES store(id),
  store_review_id       BIGINT      REFERENCES store_review(id),
  chapter_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (chapter_code BETWEEN 9651 AND 9657),
  element_tag           TEXT        NOT NULL DEFAULT '',                    -- 20-shared
  city_id               BIGINT      REFERENCES city(id),                    -- 20-shared
  vendor_company_id     BIGINT      REFERENCES vendor_company(id),          -- 20-shared
  original_finding_text TEXT        NOT NULL,                               -- immutable once captured
  follow_up_action_text TEXT,
  tags                  TEXT[]      NOT NULL DEFAULT '{}',
  is_recurring          BOOLEAN     NOT NULL DEFAULT false,                 -- 20-shared
  replaces_lesson_id    BIGINT      REFERENCES lesson_learnt(id),           -- 20-shared
  reviewed_by           BIGINT      REFERENCES app_user(id),                -- 20-shared
  reviewed_at           TIMESTAMPTZ,
  captured_by           BIGINT      NOT NULL REFERENCES app_user(id),
  captured_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by            BIGINT      REFERENCES app_user(id),
  updated_at            TIMESTAMPTZ,
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1) -- optimistic lock (16 §7.1)
);
CREATE INDEX lesson_learnt_store_ch ON lesson_learnt (store_id, chapter_code);
CREATE INDEX lesson_learnt_city_chapter ON lesson_learnt (city_id, chapter_code) WHERE city_id IS NOT NULL;

CREATE FUNCTION lesson_learnt_preserve_finding() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'lesson_learnt: captured findings cannot be deleted (E5)' USING ERRCODE = '55000';
  END IF;
  IF NEW.original_finding_text <> OLD.original_finding_text
     OR NEW.store_id <> OLD.store_id
     OR NEW.captured_by <> OLD.captured_by
     OR NEW.captured_at <> OLD.captured_at THEN
    RAISE EXCEPTION 'lesson_learnt: original finding and provenance are immutable; edit follow_up_action_text or tags only (E5)'
      USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lesson_learnt_preserve_finding BEFORE UPDATE OR DELETE ON lesson_learnt
  FOR EACH ROW EXECUTE FUNCTION lesson_learnt_preserve_finding();

-- Table 89a: lesson_comment (append-only PM comments on lessons learnt, DM-W28, E5, 20-shared, R2)
CREATE TABLE lesson_comment (
  id           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lesson_id    BIGINT      NOT NULL REFERENCES lesson_learnt(id),
  author_id    BIGINT      NOT NULL REFERENCES app_user(id),
  comment_text TEXT        NOT NULL,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX lesson_comment_lesson ON lesson_comment (lesson_id, recorded_at DESC);
CREATE TRIGGER lesson_comment_append_only BEFORE UPDATE OR DELETE ON lesson_comment
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- Table 90: kaizen_suggestion (improvement proposals with Accept & Apply link to master_version, place 81, 20-shared, R3)
CREATE TABLE kaizen_suggestion (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lesson_learnt_id          BIGINT      REFERENCES lesson_learnt(id),
  target_master_kind_code   SMALLINT    REFERENCES state_codes(code) CHECK (target_master_kind_code IS NULL OR target_master_kind_code BETWEEN 9701 AND 9730 OR target_master_kind_code BETWEEN 9733 AND 9735 OR target_master_kind_code IN (9738, 9739, 9740, 9745, 9750)),
  gate_key                  TEXT,                                           -- 20-shared
  title                     TEXT        NOT NULL,
  proposal_text             TEXT        NOT NULL,
  evidence_json             JSONB       NOT NULL DEFAULT '{}'::jsonb,       -- 20-shared
  settings_diff_json        JSONB       NOT NULL DEFAULT '{}'::jsonb,       -- 20-shared
  before_after_json         JSONB,                                          -- 20-shared
  ai_run_id                 BIGINT      REFERENCES ai_run(id),
  status_code               SMALLINT    NOT NULL DEFAULT 8101 REFERENCES state_codes(code) CHECK (status_code / 100 = 81),
  proposed_by               BIGINT      REFERENCES app_user(id),            -- NULL when AI-proposed
  proposed_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_by                BIGINT      REFERENCES app_user(id),            -- VP of Projects (9016)
  decided_at                TIMESTAMPTZ,
  decision_note             TEXT,
  applied_master_version_id BIGINT      REFERENCES master_version(id),
  version                   INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1), -- optimistic lock (16 §7.1)
  CHECK ((status_code = 8101) = (decided_by IS NULL AND decided_at IS NULL)),
  CHECK (status_code <> 8103 OR decision_note IS NOT NULL)
);
CREATE INDEX kaizen_suggestion_status_time ON kaizen_suggestion (status_code, proposed_at DESC);

-- =============================================================================
-- SECTION 14: ROW-LEVEL SECURITY (70 SENSITIVE TABLES) & BRIDGE HELPERS
-- =============================================================================
-- API and worker connect as non-owner role tvastar_app and SET LOCAL the eight
-- app.* GUCs at transaction start (E11, E20, DM-W307, DM-W421, DM-W437, 13-auth).

CREATE FUNCTION app_scope_all() RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT coalesce(current_setting('app.scope_all', true), '') = 'on' $$;

CREATE FUNCTION app_commercial_allowed() RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT coalesce(current_setting('app.commercial_allowed', true), '') = 'on' $$;

CREATE FUNCTION app_settings_keeper() RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT coalesce(current_setting('app.settings_keeper', true), '') = 'on' $$;

CREATE FUNCTION app_store_ids() RETURNS bigint[] LANGUAGE sql STABLE AS
  $$ SELECT coalesce(string_to_array(nullif(current_setting('app.store_ids', true), ''), ',')::bigint[], '{}'::bigint[]) $$;

CREATE FUNCTION app_city_ids() RETURNS bigint[] LANGUAGE sql STABLE AS
  $$ SELECT coalesce(string_to_array(nullif(current_setting('app.city_ids', true), ''), ',')::bigint[], '{}'::bigint[]) $$;

CREATE FUNCTION app_zone_ids() RETURNS bigint[] LANGUAGE sql STABLE AS
  $$ SELECT coalesce(string_to_array(nullif(current_setting('app.zone_ids', true), ''), ',')::bigint[], '{}'::bigint[]) $$;

CREATE FUNCTION app_cluster_ids() RETURNS bigint[] LANGUAGE sql STABLE AS
  $$ SELECT coalesce(string_to_array(nullif(current_setting('app.cluster_ids', true), ''), ',')::bigint[], '{}'::bigint[]) $$;

CREATE FUNCTION app_vendor_id() RETURNS bigint LANGUAGE sql STABLE AS
  $$ SELECT nullif(current_setting('app.vendor_company_id', true), '')::bigint $$;

CREATE FUNCTION app_user_id() RETURNS bigint LANGUAGE sql STABLE AS
  $$ SELECT nullif(current_setting('app.user_id', true), '')::bigint $$;

CREATE FUNCTION app_role_codes() RETURNS smallint[] LANGUAGE sql STABLE AS
  $$ SELECT coalesce(string_to_array(nullif(current_setting('app.role_codes', true), ''), ',')::smallint[], '{}'::smallint[]) $$;

CREATE FUNCTION app_has_role(p_role_code SMALLINT) RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT p_role_code = ANY (tvastar.app_role_codes()) $$;

CREATE FUNCTION app_is_internal_user() RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT tvastar.app_vendor_id() IS NULL
        AND (tvastar.app_scope_all()
             OR EXISTS (SELECT 1 FROM unnest(tvastar.app_role_codes()) r WHERE r NOT IN (9018, 9019, 9021, 9022))) $$;

CREATE FUNCTION app_can_see_store(p_store_id BIGINT) RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT tvastar.app_scope_all()
        OR p_store_id = ANY (tvastar.app_store_ids())
        OR EXISTS (
          SELECT 1
            FROM tvastar.store s
            LEFT JOIN tvastar.city c ON c.id = s.city_id
            LEFT JOIN tvastar.cluster cl ON cl.id = s.cluster_id
           WHERE s.id = p_store_id
             AND (
               s.city_id = ANY (tvastar.app_city_ids())
               OR (c.zone_id IS NOT NULL AND c.zone_id = ANY (tvastar.app_zone_ids()))
               OR (s.cluster_id IS NOT NULL AND (
                 s.cluster_id = ANY (tvastar.app_cluster_ids())
                 OR (tvastar.app_user_id() IS NOT NULL AND cl.active AND cl.store_manager_user_id = tvastar.app_user_id())
               ))
             )
        ) $$;

-- RLS 1/68: store (open Zone -> City -> Cluster -> Store scope, DM-W460)
ALTER TABLE store ENABLE ROW LEVEL SECURITY;
ALTER TABLE store FORCE ROW LEVEL SECURITY;
CREATE POLICY store_scope ON store FOR ALL
  USING (
    app_scope_all()
    OR id = ANY (app_store_ids())
    OR city_id = ANY (app_city_ids())
    OR EXISTS (SELECT 1 FROM city c WHERE c.id = store.city_id AND c.zone_id = ANY (app_zone_ids()))
    OR (cluster_id IS NOT NULL AND (
      cluster_id = ANY (app_cluster_ids())
      OR EXISTS (SELECT 1 FROM cluster cl WHERE cl.id = store.cluster_id AND cl.active AND cl.store_manager_user_id = app_user_id())
    ))
  )
  WITH CHECK (
    app_scope_all()
    OR id = ANY (app_store_ids())
    OR city_id = ANY (app_city_ids())
    OR EXISTS (SELECT 1 FROM city c WHERE c.id = store.city_id AND c.zone_id = ANY (app_zone_ids()))
    OR (cluster_id IS NOT NULL AND (
      cluster_id = ANY (app_cluster_ids())
      OR EXISTS (SELECT 1 FROM cluster cl WHERE cl.id = store.cluster_id AND cl.active AND cl.store_manager_user_id = app_user_id())
    ))
  );

-- RLS 2/68: file_blob (fail-closed commercial kinds 9311/9313/9319..9322/9333/9345; city-scoped null-store commercial gate; zero agency 9018 commercial access DM-W77/DM-W307)
ALTER TABLE file_blob ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_blob FORCE ROW LEVEL SECURITY;
CREATE POLICY file_blob_scope ON file_blob FOR ALL
  USING (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_blob.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_blob.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  )
  WITH CHECK (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_blob.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_blob.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  );

-- RLS 3/68: store_file_link
ALTER TABLE store_file_link ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_file_link FORCE ROW LEVEL SECURITY;
CREATE POLICY store_file_link_scope ON store_file_link FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM file_blob b
       WHERE b.id = store_file_link.file_id
         AND (
           (NOT b.is_commercial
            AND b.artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
            AND store_file_link.artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
            AND app_can_see_store(store_file_link.store_id))
           OR (b.is_commercial AND (
             (app_commercial_allowed() AND (app_scope_all() OR store_file_link.store_id = ANY (app_store_ids())))
             OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND b.vendor_company_id = app_vendor_id() AND store_file_link.store_id = ANY (app_store_ids()))
           ))
         )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM file_blob b
       WHERE b.id = store_file_link.file_id
         AND (
           (NOT b.is_commercial
            AND b.artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
            AND store_file_link.artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
            AND app_can_see_store(store_file_link.store_id))
           OR (b.is_commercial AND (
             (app_commercial_allowed() AND (app_scope_all() OR store_file_link.store_id = ANY (app_store_ids())))
             OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND b.vendor_company_id = app_vendor_id() AND store_file_link.store_id = ANY (app_store_ids()))
           ))
         )
    )
  );

-- RLS 4/68: file_upload_session (15-files; city-scoped null-store commercial gate; DM-W77, DM-W307)
ALTER TABLE file_upload_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_upload_session FORCE ROW LEVEL SECURITY;
CREATE POLICY file_upload_session_scope ON file_upload_session FOR ALL
  USING (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       uploaded_by = app_user_id()
       OR (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_upload_session.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_upload_session.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  )
  WITH CHECK (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       uploaded_by = app_user_id()
       OR (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_upload_session.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_upload_session.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  );

-- RLS 5/68: parsed_document (fail-closed commercial kinds 9311/9313/9319..9322/9333/9345; city-scoped null-store commercial gate; zero agency 9018 commercial access DM-W77/DM-W307)
ALTER TABLE parsed_document ENABLE ROW LEVEL SECURITY;
ALTER TABLE parsed_document FORCE ROW LEVEL SECURITY;
CREATE POLICY parsed_document_scope ON parsed_document FOR ALL
  USING (
    (NOT is_commercial
     AND document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND document_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = parsed_document.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = parsed_document.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  )
  WITH CHECK (
    (NOT is_commercial
     AND document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND document_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = parsed_document.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = parsed_document.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  );

-- RLS 6/68: finance_tracker_handoff
ALTER TABLE finance_tracker_handoff ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_tracker_handoff FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_tracker_handoff_scope ON finance_tracker_handoff FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 7/68: vendor_company_scope
ALTER TABLE vendor_company_scope ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_company_scope FORCE ROW LEVEL SECURITY;
CREATE POLICY vendor_company_scope_scope ON vendor_company_scope FOR ALL
  USING (
    (app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = vendor_company_scope.city_id AND s.id = ANY (app_store_ids()))
    ))
    OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id()
        AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = vendor_company_scope.city_id AND s.id = ANY (app_store_ids())))
  )
  WITH CHECK (
    (app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = vendor_company_scope.city_id AND s.id = ANY (app_store_ids()))
    ))
    OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id()
        AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = vendor_company_scope.city_id AND s.id = ANY (app_store_ids())))
  );

-- RLS 8/68: rate_contract_version
ALTER TABLE rate_contract_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_contract_version FORCE ROW LEVEL SECURITY;
CREATE POLICY rate_contract_version_scope ON rate_contract_version FOR ALL
  USING (
    (app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = rate_contract_version.city_id AND s.id = ANY (app_store_ids()))
    ))
    OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id()
        AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = rate_contract_version.city_id AND s.id = ANY (app_store_ids())))
  )
  WITH CHECK (
    (app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = rate_contract_version.city_id AND s.id = ANY (app_store_ids()))
    ))
    OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id()
        AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = rate_contract_version.city_id AND s.id = ANY (app_store_ids())))
  );

-- RLS 9/68: rate_contract_line
ALTER TABLE rate_contract_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_contract_line FORCE ROW LEVEL SECURITY;
CREATE POLICY rate_contract_line_scope ON rate_contract_line FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM rate_contract_version v
       WHERE v.id = rate_contract_line.rate_contract_version_id
         AND (
           (app_commercial_allowed() AND (
             app_scope_all()
             OR v.city_id = ANY (app_city_ids())
             OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = v.city_id AND s.id = ANY (app_store_ids()))
           ))
           OR (app_vendor_id() IS NOT NULL AND v.vendor_company_id = app_vendor_id()
               AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = v.city_id AND s.id = ANY (app_store_ids())))
         )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM rate_contract_version v
       WHERE v.id = rate_contract_line.rate_contract_version_id
         AND (
           (app_commercial_allowed() AND (
             app_scope_all()
             OR v.city_id = ANY (app_city_ids())
             OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = v.city_id AND s.id = ANY (app_store_ids()))
           ))
           OR (app_vendor_id() IS NOT NULL AND v.vendor_company_id = app_vendor_id()
               AND EXISTS (SELECT 1 FROM store s WHERE s.city_id = v.city_id AND s.id = ANY (app_store_ids())))
         )
    )
  );

-- RLS 10/68: past_boq_benchmark (commercial roles only, no vendor arm; Proposal extension of DM-W307)
ALTER TABLE past_boq_benchmark ENABLE ROW LEVEL SECURITY;
ALTER TABLE past_boq_benchmark FORCE ROW LEVEL SECURITY;
CREATE POLICY past_boq_benchmark_scope ON past_boq_benchmark FOR ALL
  USING (
    app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = past_boq_benchmark.city_id AND s.id = ANY (app_store_ids()))
    )
  )
  WITH CHECK (
    app_commercial_allowed() AND (
      app_scope_all()
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = past_boq_benchmark.city_id AND s.id = ANY (app_store_ids()))
    )
  );

-- RLS 11/68: store_estimate (commercial roles only, no vendor arm)
ALTER TABLE store_estimate ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_estimate FORCE ROW LEVEL SECURITY;
CREATE POLICY store_estimate_scope ON store_estimate FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

-- RLS 12/68: store_estimate_package (commercial roles only, no vendor arm; 23-ch3)
ALTER TABLE store_estimate_package ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_estimate_package FORCE ROW LEVEL SECURITY;
CREATE POLICY store_estimate_package_scope ON store_estimate_package FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

-- RLS 13/68: uploaded_po (non-commercial header: internal store-scoped roles + owning vendor on assigned store only; rival vendors, agency & outside 9022 denied; DM-W307, 13-auth §7.2, 23-ch3)
ALTER TABLE uploaded_po ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_po FORCE ROW LEVEL SECURITY;
CREATE POLICY uploaded_po_scope ON uploaded_po FOR ALL
  USING ((app_is_internal_user() AND app_can_see_store(store_id)) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_is_internal_user() AND app_can_see_store(store_id)) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 14/68: uploaded_po_commercial
ALTER TABLE uploaded_po_commercial ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_po_commercial FORCE ROW LEVEL SECURITY;
CREATE POLICY uploaded_po_commercial_scope ON uploaded_po_commercial FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM uploaded_po p
       WHERE p.id = uploaded_po_commercial.uploaded_po_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR p.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND p.vendor_company_id = app_vendor_id() AND p.store_id = ANY (app_store_ids())))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM uploaded_po p
       WHERE p.id = uploaded_po_commercial.uploaded_po_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR p.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND p.vendor_company_id = app_vendor_id() AND p.store_id = ANY (app_store_ids())))
    )
  );

-- RLS 15/68: uploaded_po_line
ALTER TABLE uploaded_po_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_po_line FORCE ROW LEVEL SECURITY;
CREATE POLICY uploaded_po_line_scope ON uploaded_po_line FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM uploaded_po p
       WHERE p.id = uploaded_po_line.uploaded_po_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR p.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND p.vendor_company_id = app_vendor_id() AND p.store_id = ANY (app_store_ids())))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM uploaded_po p
       WHERE p.id = uploaded_po_line.uploaded_po_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR p.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND p.vendor_company_id = app_vendor_id() AND p.store_id = ANY (app_store_ids())))
    )
  );

-- RLS 16/68: boq_line_po_coverage (non-commercial derived coverage; outside vendors see own POs on assigned stores only; 23-ch3)
ALTER TABLE boq_line_po_coverage ENABLE ROW LEVEL SECURITY;
ALTER TABLE boq_line_po_coverage FORCE ROW LEVEL SECURITY;
CREATE POLICY boq_line_po_coverage_scope ON boq_line_po_coverage FOR ALL
  USING (
    (app_is_internal_user() AND app_can_see_store(store_id))
    OR (
      app_vendor_id() IS NOT NULL
      AND store_id = ANY (app_store_ids())
      AND EXISTS (
        SELECT 1 FROM uploaded_po p
         WHERE p.id = boq_line_po_coverage.uploaded_po_id
           AND p.vendor_company_id = app_vendor_id()
      )
    )
  )
  WITH CHECK (
    (app_is_internal_user() AND app_can_see_store(store_id))
    OR (
      app_vendor_id() IS NOT NULL
      AND store_id = ANY (app_store_ids())
      AND EXISTS (
        SELECT 1 FROM uploaded_po p
         WHERE p.id = boq_line_po_coverage.uploaded_po_id
           AND p.vendor_company_id = app_vendor_id()
      )
    )
  );

-- RLS 17/68: po_site_instruction (zero-rupee instruction header: internal store-scoped roles + owning vendor on assigned store only; 13-auth §7.2, 23-ch3)
ALTER TABLE po_site_instruction ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_site_instruction FORCE ROW LEVEL SECURITY;
CREATE POLICY po_site_instruction_scope ON po_site_instruction FOR ALL
  USING ((app_is_internal_user() AND app_can_see_store(store_id)) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_is_internal_user() AND app_can_see_store(store_id)) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 17a/68: po_site_instruction_commercial (commercial roles + owning vendor only; DM-W307, E20)
ALTER TABLE po_site_instruction_commercial ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_site_instruction_commercial FORCE ROW LEVEL SECURITY;
CREATE POLICY po_site_instruction_commercial_scope ON po_site_instruction_commercial FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 18/68: procurement_exception_note (commercial roles only, no vendor arm; 20-shared)
ALTER TABLE procurement_exception_note ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement_exception_note FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_exception_note_scope ON procurement_exception_note FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

-- RLS 19/68: po_advance_pi (Proposal extension of DM-W307; holds PI amounts)
ALTER TABLE po_advance_pi ENABLE ROW LEVEL SECURITY;
ALTER TABLE po_advance_pi FORCE ROW LEVEL SECURITY;
CREATE POLICY po_advance_pi_scope ON po_advance_pi FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 20/68: advance_discrepancy (commercial roles + owning vendor; 22-ch2)
ALTER TABLE advance_discrepancy ENABLE ROW LEVEL SECURITY;
ALTER TABLE advance_discrepancy FORCE ROW LEVEL SECURITY;
CREATE POLICY advance_discrepancy_scope ON advance_discrepancy FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 21/68: final_bill
ALTER TABLE final_bill ENABLE ROW LEVEL SECURITY;
ALTER TABLE final_bill FORCE ROW LEVEL SECURITY;
CREATE POLICY final_bill_scope ON final_bill FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 22/68: final_bill_line
ALTER TABLE final_bill_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE final_bill_line FORCE ROW LEVEL SECURITY;
CREATE POLICY final_bill_line_scope ON final_bill_line FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM final_bill fb
       WHERE fb.id = final_bill_line.final_bill_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR fb.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND fb.vendor_company_id = app_vendor_id() AND fb.store_id = ANY (app_store_ids())))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM final_bill fb
       WHERE fb.id = final_bill_line.final_bill_id
         AND ((app_commercial_allowed() AND (app_scope_all() OR fb.store_id = ANY (app_store_ids())))
              OR (app_vendor_id() IS NOT NULL AND fb.vendor_company_id = app_vendor_id() AND fb.store_id = ANY (app_store_ids())))
    )
  );

-- RLS 23/68: payment_record
ALTER TABLE payment_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_record FORCE ROW LEVEL SECURITY;
CREATE POLICY payment_record_scope ON payment_record FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 24/68: retention_record
ALTER TABLE retention_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE retention_record FORCE ROW LEVEL SECURITY;
CREATE POLICY retention_record_scope ON retention_record FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 25/68: score_event
ALTER TABLE score_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_event FORCE ROW LEVEL SECURITY;
CREATE POLICY score_event_scope ON score_event FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 26/68: score_challenge (commercial roles + owning vendor; 22-ch2)
ALTER TABLE score_challenge ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_challenge FORCE ROW LEVEL SECURITY;
CREATE POLICY score_challenge_scope ON score_challenge FOR ALL
  USING ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())))
  WITH CHECK ((app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids()))) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids())));

-- RLS 27/68: asset_modification_estimate (commercial roles only, no vendor/FM/SM rate access; DM-W307, DM-W64, 27-ch7)
ALTER TABLE asset_modification_estimate ENABLE ROW LEVEL SECURITY;
ALTER TABLE asset_modification_estimate FORCE ROW LEVEL SECURITY;
CREATE POLICY asset_modification_estimate_scope ON asset_modification_estimate FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

-- RLS 28/68 to 39/68: Chapter 2 store-scoped design tables, commercial companion tables & Ch 6 PO snapshot (22-ch2, 10-data-model sync)
ALTER TABLE design_deliverable ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_deliverable FORCE ROW LEVEL SECURITY;
CREATE POLICY design_deliverable_scope ON design_deliverable FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE sdr_rfi ENABLE ROW LEVEL SECURITY;
ALTER TABLE sdr_rfi FORCE ROW LEVEL SECURITY;
CREATE POLICY sdr_rfi_scope ON sdr_rfi FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE sdr_access_request ENABLE ROW LEVEL SECURITY;
ALTER TABLE sdr_access_request FORCE ROW LEVEL SECURITY;
CREATE POLICY sdr_access_request_scope ON sdr_access_request FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE sdr_missing_input ENABLE ROW LEVEL SECURITY;
ALTER TABLE sdr_missing_input FORCE ROW LEVEL SECURITY;
CREATE POLICY sdr_missing_input_scope ON sdr_missing_input FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE store_boq_line ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_boq_line FORCE ROW LEVEL SECURITY;
CREATE POLICY store_boq_line_scope ON store_boq_line FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- Commercial-only companion table for BOQ rates & amounts (DM-W77, DM-W307, E20, zero vendor arm; 22-ch2 M25/M28)
ALTER TABLE store_boq_line_commercial ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_boq_line_commercial FORCE ROW LEVEL SECURITY;
CREATE POLICY store_boq_line_commercial_scope ON store_boq_line_commercial FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

ALTER TABLE design_pack ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_pack FORCE ROW LEVEL SECURITY;
CREATE POLICY design_pack_scope ON design_pack FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE design_pack_vm_file ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_pack_vm_file FORCE ROW LEVEL SECURITY;
CREATE POLICY design_pack_vm_file_scope ON design_pack_vm_file FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE design_pack_issue ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_pack_issue FORCE ROW LEVEL SECURITY;
CREATE POLICY design_pack_issue_scope ON design_pack_issue FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE design_deviation ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_deviation FORCE ROW LEVEL SECURITY;
CREATE POLICY design_deviation_scope ON design_deviation FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- Commercial-only companion table for design deviation cost delta (DM-W77, DM-W307, E20, zero vendor arm; 22-ch2 M25/M28)
ALTER TABLE design_deviation_commercial ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_deviation_commercial FORCE ROW LEVEL SECURITY;
CREATE POLICY design_deviation_commercial_scope ON design_deviation_commercial FOR ALL
  USING (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())))
  WITH CHECK (app_commercial_allowed() AND (app_scope_all() OR store_id = ANY (app_store_ids())));

-- Handover document PO commercial snapshot (DM-W307: commercial roles + 9012 City FM + 9013 Central FM read; commercial roles write; 10-data-model sync)
ALTER TABLE handover_document_po_snapshot ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_document_po_snapshot FORCE ROW LEVEL SECURITY;
CREATE POLICY handover_document_po_snapshot_read ON handover_document_po_snapshot FOR SELECT
  USING (app_can_see_store(store_id) AND (app_commercial_allowed() OR app_has_role(9012::smallint) OR app_has_role(9013::smallint)));
CREATE POLICY handover_document_po_snapshot_ins ON handover_document_po_snapshot FOR INSERT
  WITH CHECK (app_can_see_store(store_id) AND app_commercial_allowed());
CREATE POLICY handover_document_po_snapshot_upd ON handover_document_po_snapshot FOR UPDATE
  USING (app_can_see_store(store_id) AND app_commercial_allowed())
  WITH CHECK (app_can_see_store(store_id) AND app_commercial_allowed());

-- RLS 40/68: snag (store-scoped + vendor isolation; ENABLE & FORCE fixed from 25-ch5)
ALTER TABLE snag ENABLE ROW LEVEL SECURITY;
ALTER TABLE snag FORCE ROW LEVEL SECURITY;
CREATE POLICY snag_scope ON snag FOR ALL
  USING (app_can_see_store(store_id) AND (app_vendor_id() IS NULL OR assigned_vendor_company_id = app_vendor_id()))
  WITH CHECK (app_can_see_store(store_id) AND (app_vendor_id() IS NULL OR assigned_vendor_company_id = app_vendor_id()));

-- RLS 41/68 to 46/68: Chapter 5 store-scoped tables (25-ch5)
ALTER TABLE checklist_zone_photo ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_zone_photo FORCE ROW LEVEL SECURITY;
CREATE POLICY checklist_zone_photo_scope ON checklist_zone_photo FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE walkthrough_photo_pair ENABLE ROW LEVEL SECURITY;
ALTER TABLE walkthrough_photo_pair FORCE ROW LEVEL SECURITY;
CREATE POLICY walkthrough_photo_pair_scope ON walkthrough_photo_pair FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE unfit_recovery_action ENABLE ROW LEVEL SECURITY;
ALTER TABLE unfit_recovery_action FORCE ROW LEVEL SECURITY;
CREATE POLICY unfit_recovery_action_scope ON unfit_recovery_action FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE compliance_item_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_item_state FORCE ROW LEVEL SECURITY;
CREATE POLICY compliance_item_state_scope ON compliance_item_state FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE compliance_gap_flag ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_gap_flag FORCE ROW LEVEL SECURITY;
CREATE POLICY compliance_gap_flag_scope ON compliance_gap_flag FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- Ch 5 support tables added via 25-ch5 M51 (FORCE RLS; snag_detail_version inherits vendor isolation from snag)
ALTER TABLE snag_detail_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE snag_detail_version FORCE ROW LEVEL SECURITY;
CREATE POLICY snag_detail_version_scope ON snag_detail_version FOR ALL
  USING (
    (app_is_internal_user() AND app_can_see_store(store_id))
    OR (
      app_vendor_id() IS NOT NULL
      AND store_id = ANY (app_store_ids())
      AND EXISTS (
        SELECT 1 FROM snag s
         WHERE s.id = snag_detail_version.snag_id
           AND s.assigned_vendor_company_id = app_vendor_id()
      )
    )
  )
  WITH CHECK (app_is_internal_user() AND app_can_see_store(store_id));

ALTER TABLE walkthrough_video_watch ENABLE ROW LEVEL SECURITY;
ALTER TABLE walkthrough_video_watch FORCE ROW LEVEL SECURITY;
CREATE POLICY walkthrough_video_watch_scope ON walkthrough_video_watch FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- RLS 47/68 to 52/68: Settings & Design Rule Book keeper-gated tables (28-master; FORCE RLS, 'on' GUC, 9020 tool_admin, explicit ::smallint for PG 18)
ALTER TABLE design_rule_book_row ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_rule_book_row FORCE ROW LEVEL SECURITY;
CREATE POLICY drb_read ON design_rule_book_row FOR SELECT
  USING (app_is_internal_user() OR app_has_role(9018::smallint));
CREATE POLICY drb_write ON design_rule_book_row FOR INSERT
  WITH CHECK (app_has_role(9005::smallint) AND app_settings_keeper());

ALTER TABLE design_rule_proposal ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_rule_proposal FORCE ROW LEVEL SECURITY;
CREATE POLICY drp_read ON design_rule_proposal FOR SELECT
  USING (app_is_internal_user() OR (app_has_role(9018::smallint) AND proposed_by = app_user_id()));
CREATE POLICY drp_ins ON design_rule_proposal FOR INSERT
  WITH CHECK (app_has_role(9018::smallint) AND proposed_by = app_user_id());
CREATE POLICY drp_upd ON design_rule_proposal FOR UPDATE
  USING (app_has_role(9005::smallint) AND app_settings_keeper())
  WITH CHECK (app_has_role(9005::smallint) AND app_settings_keeper());

ALTER TABLE design_rule_exception ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_rule_exception FORCE ROW LEVEL SECURITY;
CREATE POLICY dre_read ON design_rule_exception FOR SELECT
  USING (app_is_internal_user() OR app_has_role(9018::smallint));
CREATE POLICY dre_write ON design_rule_exception FOR INSERT
  WITH CHECK (app_has_role(9005::smallint) AND app_settings_keeper());

ALTER TABLE hr_legal_review_memo ENABLE ROW LEVEL SECURITY;
ALTER TABLE hr_legal_review_memo FORCE ROW LEVEL SECURITY;
CREATE POLICY hlm_read ON hr_legal_review_memo FOR SELECT
  USING (app_is_internal_user());
CREATE POLICY hlm_write ON hr_legal_review_memo FOR INSERT
  WITH CHECK ((app_has_role(9016::smallint) OR app_has_role(9003::smallint)) AND app_settings_keeper());

ALTER TABLE work_category_po_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_category_po_map FORCE ROW LEVEL SECURITY;
CREATE POLICY wcm_read ON work_category_po_map FOR SELECT
  USING (app_is_internal_user());
CREATE POLICY wcm_write ON work_category_po_map FOR INSERT
  WITH CHECK ((app_has_role(9008::smallint) OR app_has_role(9009::smallint)) AND app_settings_keeper());

ALTER TABLE file_policy_row ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_policy_row FORCE ROW LEVEL SECURITY;
CREATE POLICY fpr_read ON file_policy_row FOR SELECT
  USING (app_is_internal_user());
CREATE POLICY fpr_write ON file_policy_row FOR INSERT
  WITH CHECK (app_has_role(9020::smallint) OR (app_has_role(9016::smallint) AND app_settings_keeper())); -- fixed from 28-master 9015 CFO typo to 9020 tool_admin / 9016 CPO

-- RLS 53/68 to 68/68: Chapter 1 & shared execution tables (21-ch1 §12.3, E20; DM-W77 internal-only gate on cost-bearing Ch 1 tables)
ALTER TABLE checklist_run ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_run FORCE ROW LEVEL SECURITY;
CREATE POLICY checklist_run_scope ON checklist_run FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE checklist_item_answer ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_item_answer FORCE ROW LEVEL SECURITY;
CREATE POLICY checklist_item_answer_scope ON checklist_item_answer FOR ALL
  USING (EXISTS (SELECT 1 FROM checklist_run cr WHERE cr.id = checklist_item_answer.checklist_run_id AND app_can_see_store(cr.store_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM checklist_run cr WHERE cr.id = checklist_item_answer.checklist_run_id AND app_can_see_store(cr.store_id)));

ALTER TABLE approval_cycle ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_cycle FORCE ROW LEVEL SECURITY;
CREATE POLICY approval_cycle_scope ON approval_cycle FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE approval_turn ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_turn FORCE ROW LEVEL SECURITY;
CREATE POLICY approval_turn_scope ON approval_turn FOR ALL
  USING (EXISTS (SELECT 1 FROM approval_cycle ac WHERE ac.id = approval_turn.approval_cycle_id AND app_can_see_store(ac.store_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM approval_cycle ac WHERE ac.id = approval_turn.approval_cycle_id AND app_can_see_store(ac.store_id)));

ALTER TABLE revision_point ENABLE ROW LEVEL SECURITY;
ALTER TABLE revision_point FORCE ROW LEVEL SECURITY;
CREATE POLICY revision_point_scope ON revision_point FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE store_stage_plan ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_stage_plan FORCE ROW LEVEL SECURITY;
CREATE POLICY store_stage_plan_scope ON store_stage_plan FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE tdd_draft ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdd_draft FORCE ROW LEVEL SECURITY;
CREATE POLICY tdd_draft_scope ON tdd_draft FOR ALL
  USING ((store_id IS NULL AND owner_user_id = app_user_id()) OR (store_id IS NOT NULL AND app_can_see_store(store_id)))
  WITH CHECK ((store_id IS NULL AND owner_user_id = app_user_id()) OR (store_id IS NOT NULL AND app_can_see_store(store_id)));

ALTER TABLE tdd_assessment ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdd_assessment FORCE ROW LEVEL SECURITY;
CREATE POLICY tdd_assessment_scope ON tdd_assessment FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE tdd_risk_note_confirmation ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdd_risk_note_confirmation FORCE ROW LEVEL SECURITY;
CREATE POLICY tdd_risk_note_confirmation_scope ON tdd_risk_note_confirmation FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE accepted_risk_entry ENABLE ROW LEVEL SECURITY;
ALTER TABLE accepted_risk_entry FORCE ROW LEVEL SECURITY;
CREATE POLICY accepted_risk_entry_scope ON accepted_risk_entry FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- Cost-bearing Ch 1 tables: internal store-scoped staff only (Retail Head/PM/PH/Hunting allowed; outside agency 9018 & vendors denied per DM-W77)
ALTER TABLE hard_blocker ENABLE ROW LEVEL SECURITY;
ALTER TABLE hard_blocker FORCE ROW LEVEL SECURITY;
CREATE POLICY hard_blocker_scope ON hard_blocker FOR ALL
  USING (app_is_internal_user() AND app_can_see_store(store_id))
  WITH CHECK (app_is_internal_user() AND app_can_see_store(store_id));

ALTER TABLE handover_condition ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_condition FORCE ROW LEVEL SECURITY;
CREATE POLICY handover_condition_scope ON handover_condition FOR ALL
  USING (app_is_internal_user() AND app_can_see_store(store_id))
  WITH CHECK (app_is_internal_user() AND app_can_see_store(store_id));

ALTER TABLE unmet_condition_estimate ENABLE ROW LEVEL SECURITY;
ALTER TABLE unmet_condition_estimate FORCE ROW LEVEL SECURITY;
CREATE POLICY unmet_condition_estimate_scope ON unmet_condition_estimate FOR ALL
  USING (app_is_internal_user() AND app_can_see_store(store_id))
  WITH CHECK (app_is_internal_user() AND app_can_see_store(store_id));

ALTER TABLE agreement_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_record FORCE ROW LEVEL SECURITY;
CREATE POLICY agreement_record_scope ON agreement_record FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE site_handover_claim ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_handover_claim FORCE ROW LEVEL SECURITY;
CREATE POLICY site_handover_claim_scope ON site_handover_claim FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

ALTER TABLE store_city_correction ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_city_correction FORCE ROW LEVEL SECURITY;
CREATE POLICY store_city_correction_scope ON store_city_correction FOR ALL
  USING (app_can_see_store(store_id))
  WITH CHECK (app_can_see_store(store_id));

-- -----------------------------------------------------------------------------
-- NON-COMMERCIAL SECURITY DEFINER BRIDGE HELPERS (5 FUNCTIONS; DM-W307)
-- -----------------------------------------------------------------------------

-- Bridge 1/5: BOQ-to-PO coverage helper (Proposal; DM-W307 + DM-W430).
-- Returns zero money columns so non-commercial store-scoped roles can see whether
-- each BOQ line is covered by a live uploaded PO without exposing uploaded_po_line rates.
-- Outside callers (app_vendor_id() IS NOT NULL) see ONLY their own company's POs.
CREATE FUNCTION get_boq_po_coverage(p_store_id BIGINT, p_boq_version_no INTEGER)
RETURNS TABLE (
  store_boq_line_id BIGINT,
  po_uploaded       BOOLEAN,
  uploaded_po_ids   BIGINT[],
  po_numbers        TEXT[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = tvastar, pg_catalog
AS $$
BEGIN
  IF NOT (
    (tvastar.app_is_internal_user() AND tvastar.app_can_see_store(p_store_id))
    OR (tvastar.app_vendor_id() IS NOT NULL AND p_store_id = ANY (tvastar.app_store_ids()))
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT b.id AS store_boq_line_id,
         (count(p.id) > 0) AS po_uploaded,
         coalesce(array_agg(DISTINCT p.id) FILTER (WHERE p.id IS NOT NULL), '{}'::bigint[]) AS uploaded_po_ids,
         coalesce(array_agg(DISTINCT p.po_number) FILTER (WHERE p.po_number IS NOT NULL), '{}'::text[]) AS po_numbers
    FROM tvastar.store_boq_line b
    LEFT JOIN tvastar.uploaded_po_line pl ON pl.store_boq_line_id = b.id
    LEFT JOIN tvastar.uploaded_po p
      ON p.id = pl.uploaded_po_id
     AND p.status_code <> 3104
     AND (tvastar.app_is_internal_user() OR (tvastar.app_vendor_id() IS NOT NULL AND p.vendor_company_id = tvastar.app_vendor_id()))
   WHERE b.store_id = p_store_id
     AND b.boq_version_no = p_boq_version_no
   GROUP BY b.id;
END $$;

-- Bridge 2/5: Non-commercial city live-rate readiness check (28-master §5.9, DM-W307).
-- Internal callers only; returns NULL outside caller's city/Settings scope.
CREATE FUNCTION city_has_live_rates(p_city_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = tvastar, pg_catalog
AS $$
BEGIN
  IF NOT tvastar.app_is_internal_user() THEN
    RAISE EXCEPTION 'city_has_live_rates: internal callers only (DM-W307)'
      USING ERRCODE = '42501';
  END IF;

  IF NOT (
    tvastar.app_scope_all()
    OR tvastar.app_commercial_allowed()
    OR tvastar.app_settings_keeper()
    OR tvastar.app_has_role(9020::smallint)
    OR p_city_id = ANY (tvastar.app_city_ids())
    OR EXISTS (SELECT 1 FROM tvastar.store s WHERE s.city_id = p_city_id AND s.id = ANY (tvastar.app_store_ids()))
  ) THEN
    RETURN NULL;
  END IF;

  RETURN (
    WITH latest_in_force AS (
      SELECT rcv.id
        FROM (
          SELECT DISTINCT ON (vendor_company_id, city_id) id, start_date, end_date
            FROM tvastar.rate_contract_version
           WHERE city_id = p_city_id
           ORDER BY vendor_company_id, city_id, version_no DESC
        ) rcv
       WHERE rcv.start_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date
         AND (rcv.end_date IS NULL OR rcv.end_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date)
    )
    SELECT NOT EXISTS (
      SELECT 1 FROM tvastar.state_codes pt
       WHERE pt.vocabulary = 'po_type'
         AND pt.active = true
         AND pt.code IN (9101, 9102, 9103, 9104, 9105, 9106, 9107, 9108, 9109, 9110, 9113)
         AND NOT EXISTS (
           SELECT 1 FROM latest_in_force lif
           JOIN tvastar.rate_contract_line rcl ON rcl.rate_contract_version_id = lif.id
           JOIN tvastar.item_catalogue ic ON ic.id = rcl.item_id AND ic.active = true AND ic.default_po_type_code = pt.code
         )
    )
  );
END $$;

-- Bridge 3/5: Non-commercial vendor-city-package live-rate check (28-master §5.1, DM-W307).
-- Internal callers only (blocks outside vendors from probing rival vendors' rate cards); returns NULL outside city/Settings scope; checks latest version IN FORCE.
CREATE FUNCTION vendor_city_has_live_rate(p_vendor_id BIGINT, p_city_id BIGINT, p_po_type SMALLINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = tvastar, pg_catalog
AS $$
BEGIN
  IF NOT tvastar.app_is_internal_user() THEN
    RAISE EXCEPTION 'vendor_city_has_live_rate: internal callers only (DM-W307)'
      USING ERRCODE = '42501';
  END IF;

  IF NOT (
    tvastar.app_scope_all()
    OR tvastar.app_commercial_allowed()
    OR tvastar.app_settings_keeper()
    OR tvastar.app_has_role(9020::smallint)
    OR p_city_id = ANY (tvastar.app_city_ids())
    OR EXISTS (SELECT 1 FROM tvastar.store s WHERE s.city_id = p_city_id AND s.id = ANY (tvastar.app_store_ids()))
  ) THEN
    RETURN NULL;
  END IF;

  RETURN (
    WITH latest_rcv AS (
      SELECT id, start_date, end_date
        FROM tvastar.rate_contract_version
       WHERE vendor_company_id = p_vendor_id
         AND city_id = p_city_id
       ORDER BY version_no DESC
       LIMIT 1
    )
    SELECT EXISTS (
      SELECT 1 FROM latest_rcv rcv
      JOIN tvastar.rate_contract_line rcl ON rcl.rate_contract_version_id = rcv.id
      JOIN tvastar.item_catalogue ic ON ic.id = rcl.item_id AND ic.active = true AND ic.default_po_type_code = p_po_type
     WHERE rcv.start_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date
       AND (rcv.end_date IS NULL OR rcv.end_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date)
    )
  );
END $$;

-- Bridge 4/5: Zero-rupee over-PO bill risk metadata for s_rep_risks (29-reports M81, DM-W303 + DM-W307)
-- Permitted internal roles only: 9003 (proj_head), 9005 (retail_head), 9015 (cfo), 9016 (cpo), 9017 (ceo), 9024 (vp_retail).
CREATE FUNCTION get_over_po_bill_risks()
RETURNS TABLE (
  final_bill_id     BIGINT,
  store_id          BIGINT,
  uploaded_po_id    BIGINT,
  vendor_company_id BIGINT,
  status_code       SMALLINT,
  submitted_at      TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = tvastar, pg_catalog
AS $$
BEGIN
  IF NOT tvastar.app_is_internal_user() THEN
    RETURN;
  END IF;

  IF NOT (
    tvastar.app_has_role(9003::smallint)
    OR tvastar.app_has_role(9005::smallint)
    OR tvastar.app_has_role(9015::smallint)
    OR tvastar.app_has_role(9016::smallint)
    OR tvastar.app_has_role(9017::smallint)
    OR tvastar.app_has_role(9024::smallint)
  ) THEN
    RETURN;
  END IF;

  IF NOT tvastar.app_scope_all()
     AND cardinality(tvastar.app_store_ids()) = 0
     AND cardinality(tvastar.app_city_ids()) = 0
     AND cardinality(tvastar.app_zone_ids()) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT fb.id, fb.store_id, fb.uploaded_po_id, fb.vendor_company_id,
         fb.status_code, fb.submitted_at
    FROM tvastar.final_bill fb
    JOIN tvastar.store s ON s.id = fb.store_id
    LEFT JOIN tvastar.city c ON c.id = s.city_id
   WHERE fb.is_over_po = true
     AND fb.status_code IN (6001, 6002, 6004, 6005, 6006)
     AND s.status_code NOT IN (1006, 1008, 1009)
     AND (
       tvastar.app_scope_all()
       OR s.id = ANY (tvastar.app_store_ids())
       OR s.city_id = ANY (tvastar.app_city_ids())
       OR (c.zone_id IS NOT NULL AND c.zone_id = ANY (tvastar.app_zone_ids()))
     );
END $$;

-- Bridge 5/5: Zero-rupee existence/status of store_estimate & final_bill for s_rep_documents (29-reports M81, DM-W333 + DM-W307)
-- Permitted internal roles only: 9002 (pm), 9003 (proj_head), 9012 (city_fm), 9013 (central_fm).
-- Always returns 2 rows for a visible store (exists_flag = false, status_code = NULL when absent).
CREATE FUNCTION get_store_document_commercial_status(p_store_id BIGINT)
RETURNS TABLE (
  slot_key       TEXT,
  exists_flag    BOOLEAN,
  latest_version INTEGER,
  status_code    SMALLINT,
  actor_user_id  BIGINT,
  recorded_at    TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = tvastar, pg_catalog
AS $$
BEGIN
  IF NOT tvastar.app_is_internal_user() THEN
    RETURN;
  END IF;

  IF NOT (
    tvastar.app_has_role(9002::smallint)
    OR tvastar.app_has_role(9003::smallint)
    OR tvastar.app_has_role(9012::smallint)
    OR tvastar.app_has_role(9013::smallint)
  ) THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM tvastar.store s
     WHERE s.id = p_store_id
       AND (
         tvastar.app_scope_all()
         OR s.id = ANY (tvastar.app_store_ids())
         OR s.city_id = ANY (tvastar.app_city_ids())
       )
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT slots.slot_key,
         (se.id IS NOT NULL) AS exists_flag,
         se.version_no AS latest_version,
         se.status_code,
         se.submitted_by AS actor_user_id,
         coalesce(se.approved_at, se.submitted_at, se.created_at) AS recorded_at
    FROM (VALUES ('store_estimate'::text)) AS slots(slot_key)
    LEFT JOIN LATERAL (
      SELECT e.id, e.version_no, e.status_code, e.submitted_by, e.approved_at, e.submitted_at, e.created_at
        FROM tvastar.store_estimate e
       WHERE e.store_id = p_store_id
       ORDER BY e.version_no DESC
       LIMIT 1
    ) se ON true
  UNION ALL
  SELECT slots.slot_key,
         (fb.id IS NOT NULL) AS exists_flag,
         fb.version_no AS latest_version,
         fb.status_code,
         fb.submitted_by AS actor_user_id,
         fb.submitted_at AS recorded_at
    FROM (VALUES ('final_bill'::text)) AS slots(slot_key)
    LEFT JOIN LATERAL (
      SELECT b.id, b.version_no, b.status_code, b.submitted_by, b.submitted_at
        FROM tvastar.final_bill b
       WHERE b.store_id = p_store_id
       ORDER BY b.version_no DESC
       LIMIT 1
    ) fb ON true;
END $$;

-- DM-W454: Stakeholder scorecard access gate & read-only view (20-shared §3.10, 29-reports §2.2).
-- Restricted strictly to Project Head (9003) and VP of Projects / CPO (9016) ONLY.
-- Explicitly excludes CEO (9017), CFO (9015), Compliance Manager (9011), and every other role.
CREATE FUNCTION app_can_read_stakeholder_scorecard() RETURNS boolean LANGUAGE sql STABLE AS
  $$ SELECT tvastar.app_is_internal_user()
        AND (tvastar.app_has_role(9003::smallint) OR tvastar.app_has_role(9016::smallint)) $$;

CREATE VIEW v_stakeholder_scorecard_turns
WITH (security_invoker = true) AS
SELECT at.id AS approval_turn_id,
       ac.store_id,
       s.city_id,
       s.pm_user_id,
       at.approver_role_code AS role_code,
       sc.alias AS role_alias,
       ac.kind_code AS gate_code,
       at.status_code,
       ac.opened_at,
       at.due_at,
       at.decided_at,
       ((at.decided_at AT TIME ZONE 'Asia/Kolkata')::date
         - (ac.opened_at AT TIME ZONE 'Asia/Kolkata')::date) AS response_days
  FROM tvastar.approval_turn at
  JOIN tvastar.approval_cycle ac ON ac.id = at.approval_cycle_id
  JOIN tvastar.store s ON s.id = ac.store_id
  JOIN tvastar.state_codes sc ON sc.code = at.approver_role_code
 WHERE tvastar.app_can_read_stakeholder_scorecard()
   AND at.status_code IN (1102, 1103)
   AND at.decided_at IS NOT NULL
   AND ac.opened_at IS NOT NULL;


-- =============================================================================
-- SECTION 15A: CANONICAL SEED DATA — state_codes (E1, E1a; ALL PLACES 10-99)
-- =============================================================================
-- Place 85 (PO number pool) is permanently retired and omitted (DM-W428).
-- Codes 4302 (parked R1 weather auto-approve, DM-W402), 6104 (DM-W434), and
-- 9112 (DM-W428, DM-W432) are seeded with active = false so their integer slots
-- stay permanently reserved under E1.

INSERT INTO state_codes (code, vocabulary, alias, meaning, sort_order, active) VALUES
-- Place 10: store.status_code (model.json + DM-W420, DM-W438)
(1001, 'store_status', 'Shortlisted', 'Property added by Hunting; TDD Part A not yet submitted', 1001, true),
(1002, 'store_status', 'TDD Part A filled', 'Commercial & site details submitted; awaiting PM TDD Part B', 1002, true),
(1003, 'store_status', 'TDD Part B filled', 'PM technical due diligence submitted; ready for Part C sign-off', 1003, true),
(1004, 'store_status', 'With approvers (Part C)', 'Part C approval cycle open with parallel approvers', 1004, true),
(1005, 'store_status', 'Signed off (M1)', 'M1 signed off; store proceeds through Chapters 1 to 7', 1005, true),
(1006, 'store_status', 'Rejected, kept for analytics', 'Property rejected in TDD/Part C; terminal, read-only for analytics', 1006, true),
(1007, 'store_status', 'Frozen by a hard blocker', 'Open hard blocker halts downstream release until head releases', 1007, true),
(1008, 'store_status', 'Cancelled', 'Cancelled pre-live by Retail Head with reason (1-day IST undo only)', 1008, true),
(1009, 'store_status', 'Closed', 'Live store closed by Retail Head with reason (1-day IST undo only)', 1009, true),

-- Place 11: approval_turn.status_code (model.json)
(1101, 'approval_turn_status', 'Waiting', 'Approver turn is open and awaiting decision', 1101, true),
(1102, 'approval_turn_status', 'Approved', 'Approver approved this cycle turn', 1102, true),
(1103, 'approval_turn_status', 'Sent for revision', 'Approver returned submission with numbered revision points', 1103, true),
(1104, 'approval_turn_status', 'Overruled with justification', 'Retail Head overruled a prior turn with written justification', 1104, true),
(1105, 'approval_turn_status', 'Rejected', 'Approver rejected submission with written justification', 1105, true),

-- Place 12: agreement_record.status_code (model.json)
(1201, 'agreement_status', 'Not signed', 'Lease agreement drafted or with Melento, not yet signed', 1201, true),
(1202, 'agreement_status', 'Signed, handover date committed (M2)', 'Signed PDF uploaded, M2 reached, handover & rent dates recorded', 1202, true),

-- Place 13: handover_condition.status_code (model.json)
(1301, 'handover_condition_status', 'Written by the PM', 'PM recorded landlord handover condition from TDD Part B', 1301, true),
(1302, 'handover_condition_status', 'Acknowledged by the Hunting team', 'Hunting acknowledged condition for landlord negotiation', 1302, true),
(1303, 'handover_condition_status', 'Met', 'PM verified condition met at site handover', 1303, true),
(1304, 'handover_condition_status', 'Not met', 'PM flagged condition unmet; requires shortfall handling', 1304, true),

-- Place 14: site_handover_claim.status_code (model.json + DM-W348, DM-W427)
(1401, 'site_handover_status', 'Claimed: Hunting or Retail says the landlord is ready', 'Landlord possession claimed for date T; awaiting assigned PM check', 1401, true),
(1402, 'site_handover_status', 'Confirmed by the assigned PM', 'Assigned PM confirmed handover holding effective date T', 1402, true),
(1403, 'site_handover_status', 'Refused by the assigned PM, with the reason', 'PM refused handover; 2-day task routes to store.created_by', 1403, true),

-- Place 15: hard_blocker.status_code (00-HLD.md §12.2 + DM-W305)
(1510, 'hard_blocker_status', 'Hard blocker open', 'Active blocker freezing store progression', 1510, true),
(1520, 'hard_blocker_status', 'Deviation approved', 'Retail Head and Project Head approved deviation to proceed', 1520, true),
(1530, 'hard_blocker_status', 'Removal proof submitted', 'PM submitted removal evidence awaiting head release', 1530, true),
(1540, 'hard_blocker_status', 'Released by the head', 'Retail Head or Project Head accepted proof and unfroze store', 1540, true),

-- Place 20: design_deliverable.status_code (model.json + DM-W351, DM-W440, 22-ch2)
(2001, 'design_deliverable_status', 'Not started', 'Deliverable slot opened at M2; agency has not yet uploaded', 2001, true),
(2002, 'design_deliverable_status', 'Submitted', 'Deliverable uploaded (SDR or clubbed 3D+GFC+BOQ) awaiting review', 2002, true),
(2003, 'design_deliverable_status', 'Sent back for revision', 'Returned to Design Agency with numbered revision points', 2003, true),
(2004, 'design_deliverable_status', 'Accepted', 'Deliverable accepted by Retail Coordinator / approvers', 2004, true),
(2005, 'design_deliverable_status', 'Escalated after 2 revisions', 'Escalated to Project Head after two revision cycles (22-ch2)', 2005, true),
(2006, 'design_deliverable_status', 'SDR acknowledged by PM', 'Assigned PM acknowledged SDR (deliverable_kind_code = 9746) with zero open RFIs; opens 2.3 (22-ch2 M20)', 2006, true),

-- Place 21: po_advance_pi.status_code (model.json + DM-W431, DM-W432)
(2101, 'advance_pi_status', 'PI requested', 'Advance proforma invoice requested from vendor', 2101, true),
(2102, 'advance_pi_status', 'PI uploaded, awaiting check', 'Uploaded PI parsed and awaiting PM/Procurement/Finance check', 2102, true),
(2103, 'advance_pi_status', 'Verified, passed to Finance tracker', 'Checked PI passed to Finance payment tracker with no date promise', 2103, true),
(2104, 'advance_pi_status', 'Paid, UTR reflected', 'Bank UTR and paid date read back from Finance tracker', 2104, true),
(2105, 'advance_pi_status', 'PI returned for correction', 'Discrepancy found; returned to vendor for revised PI upload', 2105, true),

-- Place 22: design_pack.status_code (model.json + DM-W369, DM-W441)
(2201, 'design_pack_status', 'Not released', 'Approved deliverables assembled; not yet released to PM', 2201, true),
(2202, 'design_pack_status', 'Released to PM', 'Retail Coordinator released Design Pack to PM for review (2.F)', 2202, true),
(2203, 'design_pack_status', 'Change requested', 'PM requested changes to released Design Pack (2.G)', 2203, true),
(2204, 'design_pack_status', 'Accepted by PM', 'PM accepted Design Pack (design_ready_date set)', 2204, true),

-- Place 23: design_deviation.status_code (22-ch2, DM-W9)
(2310, 'design_deviation_status', 'Requested awaiting PM impacts', 'Site or design change requested; awaiting PM cost/days assessment', 2310, true),
(2320, 'design_deviation_status', 'In parallel review', 'PM attached cost/days delta; parallel turns open with Retail Coord & Project Head', 2320, true),
(2330, 'design_deviation_status', 'Correction requested', 'Returned by reviewer for corrected drawing or impact estimate', 2330, true),
(2340, 'design_deviation_status', 'Approved ready for release', 'Both design and cost/days approved on same version', 2340, true),
(2350, 'design_deviation_status', 'Refused', 'Deviation refused; original approved Design Pack stands', 2350, true),
(2360, 'design_deviation_status', 'Superseded by newer version', 'Replaced by an approved subsequent deviation version', 2360, true),

-- Place 24: score_challenge.status_code (22-ch2, DM-W259, DM-W422)
(2410, 'score_challenge_status', 'Challenge open', 'Agency or vendor challenged a score event; awaiting Project Head review', 2410, true),
(2420, 'score_challenge_status', 'Challenge upheld (score stands)', 'Project Head reviewed challenge and kept original score event', 2420, true),
(2430, 'score_challenge_status', 'Challenge overturned (reversing entry posted)', 'Project Head reversed score event via compensating append-only row', 2430, true),

-- Place 25: design_pack_issue.status_code (22-ch2)
(2510, 'design_pack_issue_status', 'Pack issue open', 'PM flagged missing or mismatched file inside released Design Pack', 2510, true),
(2520, 'design_pack_issue_status', 'Returned to Design Agency', 'Retail Coordinator routed pack issue back to Design Agency', 2520, true),
(2530, 'design_pack_issue_status', 'Fixed by Retail Coordinator', 'Replacement file attached by Retail Coordinator; awaiting PM check', 2530, true),
(2540, 'design_pack_issue_status', 'Cleared by PM', 'PM verified corrected pack file and cleared issue', 2540, true),

-- Place 26: sdr_rfi.status_code (22-ch2)
(2610, 'sdr_rfi_status', 'RFI open', 'PM or Retail Coordinator raised clarification query on SDR', 2610, true),
(2620, 'sdr_rfi_status', 'RFI answered', 'Design Agency or Coordinator answered clarification query', 2620, true),
(2630, 'sdr_rfi_status', 'RFI closed', 'PM acknowledged SDR clarification and closed RFI', 2630, true),

-- Place 27: sdr_access_request.status_code (22-ch2, DM-W377)
(2710, 'sdr_access_status', 'Site access requested', 'Agency requested occupied-property site access for SDR visit', 2710, true),
(2720, 'sdr_access_status', 'Site access confirmed', 'PM confirmed occupied-property access date/window', 2720, true),

-- Place 28: advance_discrepancy.status_code (22-ch2, DM-W49)
(2810, 'advance_discrepancy_status', 'Advance discrepancy open', 'Discrepancy flagged on GC or package advance PI amount/terms', 2810, true),
(2820, 'advance_discrepancy_status', 'Advance discrepancy resolved', 'Finance resolved discrepancy and closed hold', 2820, true),

-- Place 29: vendor_allocation.proposal_status_code (E1a fix moved from colliding 2110/2120)
(2910, 'vendor_allocation_proposal_status', 'Vendor proposed by PM', 'PM proposed package vendor; awaiting Project Head confirmation', 2910, true),
(2920, 'vendor_allocation_proposal_status', 'Vendor allocation confirmed', 'Active confirmed package vendor for store', 2920, true),

-- Place 30: store_estimate.status_code (model.json + DM-W428)
(3001, 'store_estimate_status', 'Draft', 'Estimate computed from priced store_boq_line; not yet submitted', 3001, true),
(3002, 'store_estimate_status', 'Submitted for capex approval', 'Submitted to CPO (<12L) or CEO (>=12L) for capex sign-off', 3002, true),
(3003, 'store_estimate_status', 'Approved', 'Capex approved; Procurement requests external POs (no auto-PO)', 3003, true),
(3004, 'store_estimate_status', 'Returned for revision', 'Returned to PM/Procurement with numbered revision points', 3004, true),
(3005, 'store_estimate_status', 'Rejected', 'Estimate rejected by CPO or CEO', 3005, true),

-- Place 31: uploaded_po.status_code (model.json + DM-W428, DM-W430, 23-ch3)
(3101, 'uploaded_po_status', 'PO requested (awaiting external PO upload)', 'Capex approved; 3-calendar-day clock running for Procurement upload', 3101, true),
(3102, 'uploaded_po_status', 'PO uploaded and confirmed', 'External item-wise PO Excel parsed and confirmed by Procurement', 3102, true),
(3103, 'uploaded_po_status', 'Advance paid', 'Advance UTR reflected, zero-advance confirmed, or Ch 2 GC advance credited', 3103, true),
(3104, 'uploaded_po_status', 'Cancelled', 'PO cancelled with reason (DM-W269); advance flag checked', 3104, true),

-- Place 32: po_site_instruction.status_code (23-ch3, DM-W199, DM-W234)
(3210, 'po_site_instruction_status', 'Recorded within PO scope', 'PM logged site instruction covered within uploaded PO scope', 3210, true),
(3220, 'po_site_instruction_status', 'Extra work awaiting Project Head', 'PM logged out-of-scope instruction awaiting Project Head approval', 3220, true),
(3230, 'po_site_instruction_status', 'Extra work approved by Project Head', 'Project Head approved extra-work instruction for final-bill reference', 3230, true),

-- Place 40: schedule_activity.status_code (model.json + DM-W433)
(4001, 'schedule_activity_status', 'Not started', 'Activity has not begun yet', 4001, true),
(4002, 'schedule_activity_status', 'In progress', 'Activity is underway on site', 4002, true),
(4003, 'schedule_activity_status', 'Done', 'Activity finished and confirmed', 4003, true),
(4004, 'schedule_activity_status', 'Blocked', 'Activity halted by hindrance, hold point, or hard blocker', 4004, true),

-- Place 41: checklist_item_answer.result_code (model.json value set)
(4101, 'checklist_answer_result', 'Pass / Yes / Met', 'Item passed or condition satisfied', 4101, true),
(4102, 'checklist_answer_result', 'Fail / No / Not met', 'Item failed; triggers snag, rework, or risk flag', 4102, true),
(4103, 'checklist_answer_result', 'Not applicable', 'Item does not apply to this site or visit', 4103, true),
(4104, 'checklist_answer_result', 'Conditional / observation', 'Conditional observation or measurement logged without binary fail', 4104, true),

-- Place 42: quality_stage.status_code (model.json + DM-W433, 24-ch4)
(4201, 'quality_stage_status', 'Locked', 'Prior hold point not yet signed; stage locked', 4201, true),
(4202, 'quality_stage_status', 'Open', 'Hold point unlocked for inspection, rework, and sign-off', 4202, true),
(4203, 'quality_stage_status', 'Signed', 'All required checks passed and signed off; unlocks next stage', 4203, true),

-- Place 43: delay_claim.status_code (model.json + DM-W129, DM-W306, DM-W402, 24-ch4)
(4301, 'delay_claim_status', 'Requested', 'Vendor logged delay cause; 2-calendar-day PM decision clock open', 4301, true),
(4302, 'delay_claim_status', 'Auto-approved by weather API (parked R1, DM-W402)', 'Parked for R1 under DM-W402; integer slot permanently reserved', 4302, false),
(4303, 'delay_claim_status', 'Approved by PM', 'PM excused delay (Project Head has read-only visibility)', 4303, true),
(4304, 'delay_claim_status', 'Not approved (vendor delay stands)', 'PM rejected excuse with reason; vendor score deduction applies', 4304, true),
(4310, 'delay_claim_status', 'Returned for correction', 'PM returned delay claim with numbered revision points', 4310, true),

-- Place 44: daily_update.status_code (model.json + DM-W11, DM-W19, 24-ch4)
(4401, 'daily_update_status', 'Due / draft', 'Daily report open for capture before 22:00 IST cutoff', 4401, true),
(4402, 'daily_update_status', 'Submitted, awaiting PM confirmation', 'Vendor submitted daily update; awaiting PM check', 4402, true),
(4403, 'daily_update_status', 'Confirmed by PM', 'PM confirmed or corrected daily report', 4403, true),
(4404, 'daily_update_status', 'Missed (past 22:00 IST cutoff)', 'No server receipt by 22:00 IST; miss streak incremented', 4404, true),
(4410, 'daily_update_status', 'Returned for correction', 'PM returned daily report with numbered revision points', 4410, true),

-- Place 45: quality_check_correction.status_code (24-ch4)
(4510, 'quality_check_correction_status', 'Correction open', 'Quality check marked Not OK; vendor rework pending', 4510, true),
(4520, 'quality_check_correction_status', 'Vendor fix recorded', 'Vendor uploaded corrective photo; awaiting PM retest', 4520, true),
(4530, 'quality_check_correction_status', 'Retest passed by PM', 'PM retested with fresh camera photo and cleared check', 4530, true),
(4540, 'quality_check_correction_status', 'Retest failed by PM', 'PM retested with fresh camera photo; further rework needed', 4540, true),

-- Place 50: snag.status_code (model.json + DM-W13, DM-W38, DM-W131, DM-W320, 25-ch5)
(5001, 'snag_status', 'Raised', 'Snag raised during Admin or Retail takeover; awaiting PM verification', 5001, true),
(5002, 'snag_status', 'Rectified photo uploaded', 'Vendor uploaded rectification proof photo; awaiting PM check', 5002, true),
(5003, 'snag_status', 'Closed by raiser', 'Original raiser (or OOO manager / Project Head replacement) closed snag', 5003, true),
(5004, 'snag_status', 'Verified by PM', 'PM verified snag and routed to responsible vendor for rectification', 5004, true),
(5005, 'snag_status', 'Fix confirmed by PM', 'PM confirmed vendor fix; routed to original raiser for final close', 5005, true),
(5006, 'snag_status', 'Returned to raiser', 'PM returned unclear or duplicate snag to original raiser', 5006, true),

-- Place 51: go_live_record.status_code (model.json + DM-W13, DM-W382, DM-W449)
(5101, 'go_live_status', 'Pending City Head decision', 'Takeovers (5.1, 5.2), walkthrough (5.3), and virtual sign-off (5.5, 5340) complete; ready for City Head 5.6 Fit/Unfit decision (DM-W449)', 5101, true),
(5102, 'go_live_status', 'Fit to go live (date set)', 'City Head declared store Fit at 5.6 after 5.1/5.2/5.3/5.5 completed and set planned go-live date (DM-W13, DM-W449)', 5102, true),
(5103, 'go_live_status', 'Unfit — recovery required', 'City Head declared store Unfit at 5.6 after 5.1/5.2/5.3/5.5 completed; recovery owner assigned (DM-W382, DM-W449)', 5103, true),
(5104, 'go_live_status', 'Live', 'Store opened for patients after 5.1/5.2/5.3/5.5 completed and zero 5203 licence refusals present (DM-W13, DM-W398, DM-W449)', 5104, true),

-- Place 52: licence_record.status_code (00-HLD.md §12.2 + DM-W398, DM-W399)
(5201, 'licence_status', 'Licence applied', 'Application submitted to authority; expected_on tracked for risk', 5201, true),
(5202, 'licence_status', 'Licence received', 'Active licence certificate uploaded with received_on and expiry_on', 5202, true),
(5203, 'licence_status', 'Licence refused, freezes go-live', 'Authority refused licence; blocks 5104 Live until 5204 Resolved', 5203, true),
(5204, 'licence_status', 'Licence refusal resolved, document attached', 'Central FM resolved refusal with 9303-9305 document attached', 5204, true),

-- Place 53: walkthrough_capture.status_code (25-ch5)
(5310, 'walkthrough_status', 'Walkthrough in progress', 'PM capturing walkthrough video and matched 3D-angle photos', 5310, true),
(5320, 'walkthrough_status', 'Submitted for virtual sign-off', 'Walkthrough complete; awaiting virtual sign-off reviewers', 5320, true),
(5330, 'walkthrough_status', 'Returned for re-capture', 'Virtual reviewer returned walkthrough with numbered points', 5330, true),
(5340, 'walkthrough_status', 'Virtually signed off', 'All required virtual sign-off reviewers approved walkthrough', 5340, true),

-- Place 54: walkthrough_photo_pair.status_code (25-ch5)
(5410, 'walkthrough_pair_status', 'Render angle seeded', '3D render reference frame seeded; awaiting matched site photo', 5410, true),
(5420, 'walkthrough_pair_status', 'Site photo uploaded', 'Matched site camera photo uploaded; awaiting check', 5420, true),
(5430, 'walkthrough_pair_status', 'AI check matched', 'Advisory AI comparison found no material design difference', 5430, true),
(5440, 'walkthrough_pair_status', 'AI check flagged difference', 'Advisory AI comparison flagged difference for PM clearance', 5440, true),
(5450, 'walkthrough_pair_status', 'AI check failed or skipped', 'AI unavailable or hit $50 cap; manual PM check path open', 5450, true),
(5460, 'walkthrough_pair_status', 'Manually cleared as matching', 'PM manually verified photo matches approved 3D render', 5460, true),
(5470, 'walkthrough_pair_status', 'Difference resolved or referred', 'PM cleared flagged difference (rectified, false positive, or deviation)', 5470, true),

-- Place 55: unfit_recovery_action.status_code (25-ch5)
(5510, 'unfit_recovery_status', 'Recovery action assigned', 'Project Head or CPO assigned recovery action after Unfit decision', 5510, true),
(5520, 'unfit_recovery_status', 'Recovery acknowledged', 'Assigned owner acknowledged recovery action and due date', 5520, true),
(5530, 'unfit_recovery_status', 'Recovery disputed', 'Assigned owner disputed recovery action assignment or scope', 5530, true),
(5540, 'unfit_recovery_status', 'Recovery marked done', 'Owner marked recovery item done with proof; awaiting re-review', 5540, true),
(5550, 'unfit_recovery_status', 'Closed on store Fit', 'Store declared Fit; recovery action closed', 5550, true),

-- Place 56: compliance_gap_flag.status_code (25-ch5)
(5610, 'compliance_gap_status', 'Compliance gap open', 'Central FM flagged missing or expired statutory compliance item', 5610, true),
(5620, 'compliance_gap_status', 'Compliance gap closed', 'Central FM closed compliance gap with verified resolution', 5620, true),

-- Place 60: final_bill.status_code (model.json + DM-W431, DM-W434, 26-ch6)
(6001, 'final_bill_status', 'Uploaded', 'Vendor uploaded Final Bill & JMR; parsed side-by-side vs PO', 6001, true),
(6002, 'final_bill_status', 'Checking', 'PM actively checking billed quantities and rates against PO & JMR', 6002, true),
(6003, 'final_bill_status', 'Returned', 'PM or approver returned bill with numbered revision points to vendor', 6003, true),
(6004, 'final_bill_status', 'Awaiting over-PO approval', 'Ratified payable amount exceeds PO; awaiting 6.3 approval chain', 6004, true),
(6005, 'final_bill_status', 'Ratified', 'Payable bill ratified (within PO or over-PO approved); ready for Finance', 6005, true),
(6006, 'final_bill_status', 'Passed to Finance', 'Bill passed to Finance payment tracker with zero payment-date promise', 6006, true),
(6007, 'final_bill_status', 'Paid', 'Due-now payable amount settled (net of retention); bank UTR and paid_on reflected (PRD 5-code shorthand 6004; unlocks post-payment NDC per DM-W450)', 6007, true),
(6008, 'final_bill_status', 'NDC received', 'Signed vendor No Dues Certificate uploaded and verified strictly after Finance Paid 6007 (PRD 5-code shorthand 6005, DM-W450)', 6008, true),

-- Place 61: handover_document.status_code (model.json + DM-W434: 6104 RETIRED)
(6101, 'handover_document_status', 'Draft / compiling', 'PM assembling mandatory handover document slots (md_42)', 6101, true),
(6102, 'handover_document_status', 'Submitted to City FM (3-day sign-off clock)', 'Submitted to City FM; escalates to Central FM past 3 days', 6102, true),
(6103, 'handover_document_status', 'Signed off by FM (custody transferred)', 'City FM or Central FM signed off; store custody moved from PM', 6103, true),
(6104, 'handover_document_status', 'Auto-transferred on Day 7 (retired, DM-W434)', 'Retired by DM-W434; no automatic custody transfer ever happens', 6104, false),

-- Place 62: asset.status_code (model.json + DM-W372)
(6201, 'asset_status', 'Active at store', 'Physical asset installed and active at store_id', 6201, true),
(6202, 'asset_status', 'Moved to another store', 'Asset relocated to moved_to_store_id with audit note', 6202, true),
(6203, 'asset_status', 'Written off', 'Asset retired/scrapped with disposition note', 6203, true),

-- Place 63: retention_record.status_code (model.json + md_41)
(6301, 'retention_status', 'Held (within defect liability period)', 'Retention money held until release_due_date', 6301, true),
(6302, 'retention_status', 'Due for release', 'Defect liability window elapsed; awaiting FM/PM clearance', 6302, true),
(6303, 'retention_status', 'Held for open defect', 'Release paused due to unresolved defect recorded in hold_reason', 6303, true),
(6304, 'retention_status', 'Released and paid', 'Retention cleared and paid via payment_record', 6304, true),

-- Place 64: asset_change_request.status_code (26-ch6)
(6410, 'asset_change_status', 'Asset change requested', 'FM requested asset transfer or disposal; awaiting Project Head approval', 6410, true),
(6420, 'asset_change_status', 'Asset change approved', 'Project Head approved change; awaiting proof of movement or disposal', 6420, true),
(6430, 'asset_change_status', 'Asset change returned', 'Project Head returned asset change request for clarification', 6430, true),
(6440, 'asset_change_status', 'Proof exception awaiting Central FM', 'FM requested proof waiver; awaiting Central FM review', 6440, true),
(6450, 'asset_change_status', 'Asset change completed', 'Movement or disposal proof confirmed and asset status updated', 6450, true),
(6460, 'asset_change_status', 'Asset change rejected or cancelled', 'Request rejected by Project Head or withdrawn before execution', 6460, true),

-- Place 65: asset_verification_round.status_code (26-ch6)
(6510, 'asset_verification_status', 'Verification round open', 'Periodic or initial store asset QR audit round open for scanning', 6510, true),
(6520, 'asset_verification_status', 'Verified complete match', 'All active store assets scanned and matched on site', 6520, true),
(6530, 'asset_verification_status', 'Incomplete / variance flagged', 'Missing or unexpected assets declared for Central FM reconciliation', 6530, true),
(6540, 'asset_verification_status', 'Variance reconciled and closed', 'Central FM resolved all flagged asset verification variances', 6540, true),

-- Place 66: handover_supplier_slot.status_code (26-ch6)
(6610, 'handover_slot_status', 'Slot pending supplier upload', 'Handover dossier supplier slot awaits document upload', 6610, true),
(6620, 'handover_slot_status', 'Slot file uploaded', 'Supplier or PM uploaded file to handover dossier slot', 6620, true),
(6630, 'handover_slot_status', 'Slot returned by PM', 'PM returned supplier slot for replacement file', 6630, true),
(6640, 'handover_slot_status', 'Slot marked not applicable', 'PM marked optional supplier slot not applicable to this store', 6640, true),

-- Place 70: fm_visit.status_code (model.json + DM-W68, DM-W345, 27-ch7)
(7001, 'fm_visit_status', 'Due', '30-day City FM visit scheduled for due_on', 7001, true),
(7002, 'fm_visit_status', 'Visited', 'City FM or Store Manager submitted completed checklist with photos', 7002, true),
(7003, 'fm_visit_status', 'Overdue', 'Visit not received on server by due_on', 7003, true),
(7004, 'fm_visit_status', 'Declined by Store Manager', 'Delegated Store Manager declined visit; returned to City FM', 7004, true),
(7005, 'fm_visit_status', 'Cancelled (store closed)', 'Visit cancelled when store reached 1009 Closed', 7005, true),

-- Place 71: fm_action_item.status_code (model.json + 27-ch7)
(7101, 'fm_action_status', 'Open', 'Maintenance action logged and pending repair', 7101, true),
(7102, 'fm_action_status', 'Closed by Central FM', 'Central FM verified completion and closed action item', 7102, true),
(7103, 'fm_action_status', 'Fix recorded awaits Store Manager', 'City FM recorded repair proof; awaiting Store Manager confirmation', 7103, true),
(7104, 'fm_action_status', 'Reopened by Store Manager', 'Store Manager rejected repair proof and reopened item', 7104, true),
(7105, 'fm_action_status', 'Store Manager confirmed awaits Central FM', 'Store Manager confirmed fix; awaiting final Central FM close', 7105, true),

-- Place 72: upkeep_event.status_code & upkeep_reminder.status_code (model.json + DM-W328, 27-ch7)
(7201, 'upkeep_event_status', 'Due', 'Periodic upkeep event or service reminder due for completion', 7201, true),
(7202, 'upkeep_event_status', 'Marked done', 'Upkeep event or service reminder completed with required proof/choice', 7202, true),
(7203, 'upkeep_event_status', 'Cancelled (store closed)', 'Cancelled when store reached 1009 Closed', 7203, true),

-- Place 73: asset_modification.status_code (27-ch7 M74, DM-W437)
(7310, 'asset_modification_status', 'Requested', 'Store Manager or City FM raised modification request', 7310, true),
(7320, 'asset_modification_status', 'In review', 'Central FM / Project Head / CPO approval cycle open', 7320, true),
(7330, 'asset_modification_status', 'Revision requested', 'Reviewer returned request for revised scope or cost detail', 7330, true),
(7340, 'asset_modification_status', 'Approved ready to execute', 'Modification approved; work authorized on site', 7340, true),
(7350, 'asset_modification_status', 'Partial execution recorded', 'Part of approved modification executed; remaining work open', 7350, true),
(7360, 'asset_modification_status', 'Complete', 'Modification finished with proof and asset register updated', 7360, true),
(7370, 'asset_modification_status', 'Withdrawn', 'Requester withdrew modification before commitments', 7370, true),
(7380, 'asset_modification_status', 'Cancellation pending Project Head', 'Post-approval cancellation awaiting Project Head sign-off', 7380, true),
(7390, 'asset_modification_status', 'Cancelled with commitments', 'Cancelled after approval with vendor commitment disposition recorded', 7390, true),

-- Place 75: pending_assignment_transfer.status_code (20-shared)
(7510, 'assignment_transfer_status', 'Transfer proposed', 'User assignment transfer proposed awaiting Tool admin grants', 7510, true),
(7520, 'assignment_transfer_status', 'Transfer confirmed', 'Tool admin fulfilled grants and confirmed assignment transfer', 7520, true),
(7530, 'assignment_transfer_status', 'Transfer declined', 'Assignment transfer declined; current owner remains', 7530, true),

-- Place 76: event_dispute.status_code (20-shared)
(7610, 'event_dispute_status', 'Dispute open', 'User disputed a recorded store audit_event; awaiting Project Head review', 7610, true),
(7620, 'event_dispute_status', 'Dispute upheld', 'Project Head upheld audit-event dispute and opened correction task', 7620, true),
(7630, 'event_dispute_status', 'Dispute dismissed', 'Project Head dismissed dispute; original audit event stands', 7630, true),

-- Place 77: design_rule_proposal.status_code (28-master)
(7710, 'design_rule_proposal_status', 'Rule proposed', 'Design Agency proposed an addition or change to Design Rule Book', 7710, true),
(7720, 'design_rule_proposal_status', 'Rule accepted', 'Retail Head accepted proposal into new Design Rule Book version', 7720, true),
(7730, 'design_rule_proposal_status', 'Rule declined', 'Retail Head declined design rule proposal with reason', 7730, true),

-- Place 78: pack_reader_request.status_code (20-shared, DM-W411)
(7810, 'pack_reader_request_status', 'Reader request open', 'User requested join/leave on programme pack reader group', 7810, true),
(7820, 'pack_reader_request_status', 'Reader request fulfilled', 'Tool admin updated pack_reader membership per request', 7820, true),
(7830, 'pack_reader_request_status', 'Reader request declined', 'Tool admin declined pack reader request with reason', 7830, true),

-- Place 80: store.board_health_code (model.json derived projection + DM-W296)
(8001, 'board_health', 'Green', 'Store is on schedule with zero blocking escalations', 8001, true),
(8002, 'board_health', 'Amber', 'Store crossed an amber watched threshold or usual-day warning', 8002, true),
(8003, 'board_health', 'Red', 'Store crossed a red threshold, max-day SLA, or hard blocker freeze', 8003, true),
(8004, 'board_health', 'Neutral', 'Threshold intentionally unconfigured or metric not applicable (DM-W296)', 8004, true),

-- Place 81: kaizen_suggestion.status_code (model.json R3)
(8101, 'kaizen_status', 'Proposed', 'Improvement proposal awaiting VP of Projects review', 8101, true),
(8102, 'kaizen_status', 'Accepted and applied', 'VP of Projects accepted and applied to new master_version', 8102, true),
(8103, 'kaizen_status', 'Declined', 'VP of Projects declined proposal with note', 8103, true),

-- Place 82: task.handover_status_code (00-HLD.md §12.2)
(8201, 'handover_offer_status', 'Open item offered', 'Post-takeover open task offered to Store Manager or Opening Team', 8201, true),
(8202, 'handover_offer_status', 'Open item accepted', 'Offered open item accepted by recipient', 8202, true),
(8203, 'handover_offer_status', 'Open item declined', 'Recipient declined open item; stays with original owner', 8203, true),

-- Place 83: task.status_code (00-HLD.md §12.2 + DM-W438)
(8310, 'task_status', 'Task open', 'Active action item in owner queue within due_at', 8310, true),
(8320, 'task_status', 'Task overdue', 'Past due_at; escalated to escalation_manager_id', 8320, true),
(8330, 'task_status', 'Task completed', 'Action finished; completed_by and completed_at recorded', 8330, true),
(8340, 'task_status', 'Task cancelled', 'Cancelled by workflow bypass or store cancel/close (undoable 1d)', 8340, true),

-- Place 84: notification_outbox.status_code (00-HLD.md §12.2)
(8410, 'outbox_status', 'Outbox pending', 'Queued in transaction for worker dispatch', 8410, true),
(8420, 'outbox_status', 'Outbox sent', 'Delivered to channel provider', 8420, true),
(8430, 'outbox_status', 'Outbox retrying', 'Transient failure; scheduled for exponential backoff retry', 8430, true),
(8440, 'outbox_status', 'Outbox dead-letter', 'Exhausted retries; awaits Tool admin inspection and replay', 8440, true),

-- Place 86: user_change_request.status_code (00-HLD.md §12.2)
(8610, 'user_change_request_status', 'User change requested', 'Manager requested add/remove/role change; Tool admin task open', 8610, true),
(8620, 'user_change_request_status', 'User change done', 'Tool admin fulfilled change; requester notified once', 8620, true),
(8630, 'user_change_request_status', 'User change declined', 'Tool admin declined request; requester notified once', 8630, true),

-- Place 87: parsed_document.status_code (00-HLD.md §12.2 + DM-W429, DM-W436)
(8710, 'parsed_document_status', 'Parse queued', 'File uploaded; deterministic Excel or Bedrock parser queued', 8710, true),
(8720, 'parsed_document_status', 'Parsed, awaiting human confirmation', 'Extracted rows/fields shown beside source file for confirmation', 8720, true),
(8730, 'parsed_document_status', 'Confirmed by human', 'Human confirmed or corrected values; domain rows written', 8730, true),
(8740, 'parsed_document_status', 'Parse failed, manual path', 'Parser errored or AI hit $50 hard stop; manual entry active', 8740, true),

-- Place 88: finance_tracker_handoff.status_code (00-HLD.md §12.2 + DM-W431)
(8810, 'finance_handoff_status', 'Finance handoff queued', 'Verified PI or ratified bill queued for Finance payment tracker', 8810, true),
(8820, 'finance_handoff_status', 'Passed to Finance tracker', 'Accepted by Finance payment tracker; awaiting bank UTR sync', 8820, true),
(8830, 'finance_handoff_status', 'Paid, UTR reflected', 'UTR and paid_on synced back read-only from Finance tracker', 8830, true),
(8840, 'finance_handoff_status', 'Finance handoff failed', 'Connector delivery failed; queued for retry or operator action', 8840, true),

-- Place 89: ai_run.status_code (15-files, DM-W436)
(8910, 'ai_run_status', 'AI run running', 'Bedrock India profile invocation started and in flight', 8910, true),
(8920, 'ai_run_status', 'AI run succeeded', 'Bedrock India profile returned valid structured output', 8920, true),
(8930, 'ai_run_status', 'AI run failed', 'Bedrock returned transport/model error; manual path used', 8930, true),
(8940, 'ai_run_status', 'AI run stopped at $50 monthly budget hard stop', 'AWS IAM denied InvokeModel at $50 monthly cap (DM-W436)', 8940, true),
(8950, 'ai_run_status', 'AI run refused or invalid schema', 'Model refused request or failed strict JSON schema validation', 8950, true),

-- Place 90: roles (00-HLD.md §12.2; 9001-9024 model.json order + 9025 DM-W437)
(9001, 'role', 'Hunting team', 'Property scout / hunter (city-scoped)', 9001, true),
(9002, 'role', 'Project Manager (PM)', 'Store-assigned build PM; commercial access on assigned stores', 9002, true),
(9003, 'role', 'Project Head', 'All-store project leadership & commercial access', 9003, true),
(9004, 'role', 'City Head (Retail)', 'City-scoped Retail leader; fit/live decisions & store assignments', 9004, true),
(9005, 'role', 'Retail Head', 'Zone/city-scoped or all-India Retail leadership (multiple allowed); non-commercial; cancel/close owner (DM-W460)', 9005, true),
(9006, 'role', 'Retail Coordinator (Central)', 'Central design & store-ID coordinator; non-commercial', 9006, true),
(9007, 'role', 'Retail representative', 'Store-assigned retail handover & takeover rep; non-commercial', 9007, true),
(9008, 'role', 'Procurement team', 'All-store commercial pricing, rate cards & PO Excel uploads', 9008, true),
(9009, 'role', 'Procurement Head', 'All-store procurement leadership & over-PO approver', 9009, true),
(9010, 'role', 'Finance', 'All-store PI/bill checks & Finance tracker handoff owner', 9010, true),
(9011, 'role', 'Compliance Manager', 'All-store compliance oversight; non-commercial', 9011, true),
(9012, 'role', 'City FM / Admin representative', 'City-scoped Admin takeover, handover sign-off & 30d visits', 9012, true),
(9013, 'role', 'Central FM', 'All-store licences, FM review & upkeep oversight; non-commercial', 9013, true),
(9014, 'role', 'Store manager (Retail Ops)', 'Cluster- or store-assigned live store ops (1 per cluster + per-store override, non-commercial, DM-W421, DM-W460)', 9014, true),
(9015, 'role', 'CFO', 'All-store commercial & risk-flagged Part C approver', 9015, true),
(9016, 'role', 'VP of Projects (CPO)', 'All-store commercial, <12L capex & Settings keeper', 9016, true),
(9017, 'role', 'CEO', 'All-store executive & >=12L capex approver', 9017, true),
(9018, 'role', 'Design agency', 'Outside user: store-assigned SDR, 3D, GFC, unpriced BOQ', 9018, true),
(9019, 'role', 'Build vendors', 'Outside user: own company POs, daily updates, bills & delays', 9019, true),
(9020, 'role', 'Tool admin', 'Users, roles, pack readers & dead-letter replay; zero store/commercial data', 9020, true),
(9021, 'role', 'Vendor site supervisor', 'Outside user: site daily updates & snag photos for own vendor', 9021, true),
(9022, 'role', 'Brokers, landlords, GC vendor for PI', 'Non-login external party referenced in workflow records', 9022, true),
(9023, 'role', 'Tvastar (the tool itself)', 'System actor for automated worker sweeps & rule transitions (DM-W443)', 9023, true),
(9024, 'role', 'VP of Retail', 'All-store Retail executive; non-commercial', 9024, true),
(9025, 'role', 'Opening team member', 'Store-assigned read and handed-item helper; never Store Mgr rights (DM-W437)', 9025, true),

-- Place 91: PO package types (9101-9113; 9112 retired), BOQ packages (9151-9159), canonical units (9161-9174)
(9101, 'po_type', 'Civil and interiors', 'Main GC civil, partition, ceiling, flooring & painting package', 9101, true),
(9102, 'po_type', 'CCTV', 'CCTV cameras, NVR and cabling package', 9102, true),
(9103, 'po_type', 'HVAC', 'Air-conditioning supply and installation package', 9103, true),
(9104, 'po_type', 'Signage and visual merchandising', 'External/internal signage and VM package', 9104, true),
(9105, 'po_type', 'Stationery', 'Opening store stationery supply', 9105, true),
(9106, 'po_type', 'Water dispenser', 'Water dispenser / RO unit supply', 9106, true),
(9107, 'po_type', 'UPS', 'Power backup UPS and battery package', 9107, true),
(9108, 'po_type', 'Blood mixer', 'Clinical blood mixer equipment', 9108, true),
(9109, 'po_type', 'Clinical chemicals', 'Initial diagnostic consumables and reagents', 9109, true),
(9110, 'po_type', 'IT assets: tabs, computer, printer and the like', 'IT hardware bridged optionally to ITAM', 9110, true),
(9111, 'po_type', 'Upkeep, raised against a live store', 'Post-go-live maintenance and repair work', 9111, true),
(9112, 'po_type', 'Design (retired, DM-W428, DM-W432)', 'Retired; Design PO is never generated or tracked in Tvastar', 9112, false),
(9113, 'po_type', 'OSNE (Operating Supplies and Equipment)', 'Operating supplies and small store equipment', 9113, true),
(9151, 'boq_package', 'Civil & interior', 'BOQ tab/group: Civil & Interior works', 9151, true),
(9152, 'boq_package', 'Electrical', 'BOQ tab/group: Electrical works', 9152, true),
(9153, 'boq_package', 'Plumbing', 'BOQ tab/group: Plumbing works', 9153, true),
(9154, 'boq_package', 'HVAC', 'BOQ tab/group: HVAC works', 9154, true),
(9155, 'boq_package', 'Signage & VM', 'BOQ tab/group: Signage and visual merchandising', 9155, true),
(9156, 'boq_package', 'Furniture & fixtures', 'BOQ tab/group: Loose furniture and fixed joinery', 9156, true),
(9157, 'boq_package', 'Bought-out & other', 'BOQ tab/group: Bought-out items and miscellaneous', 9157, true),
(9158, 'boq_package', 'Services', 'BOQ tab/group: Services (electrical, UPS, lighting, HVAC, CCTV, fire extinguishers; BOQ-FORMAT.md)', 9158, true),
(9159, 'boq_package', 'Washroom work', 'BOQ tab/group: Washroom work (BOQ-FORMAT.md)', 9159, true),
(9161, 'unit_code', 'Sq.ft', 'Square feet (canonical BOQ unit)', 9161, true),
(9162, 'unit_code', 'Rft', 'Running feet (canonical BOQ unit)', 9162, true),
(9163, 'unit_code', 'Nos', 'Numbers / count (canonical BOQ unit)', 9163, true),
(9164, 'unit_code', 'LS', 'Lump sum (canonical BOQ unit)', 9164, true),
(9165, 'unit_code', 'Lot', 'Lot (canonical BOQ unit)', 9165, true),
(9166, 'unit_code', 'Set', 'Set (canonical BOQ unit)', 9166, true),
(9167, 'unit_code', 'Kg', 'Kilograms (canonical BOQ unit)', 9167, true),
(9168, 'unit_code', 'Cu.ft', 'Cubic feet (canonical BOQ unit)', 9168, true),
(9169, 'unit_code', 'Points', 'Electrical/plumbing points (canonical BOQ unit)', 9169, true),
(9170, 'unit_code', 'Days', 'Calendar/man days (canonical BOQ unit)', 9170, true),
(9171, 'unit_code', 'Sq.m', 'Square metres (canonical BOQ unit)', 9171, true),
(9172, 'unit_code', 'Rmt', 'Running metres (canonical BOQ unit)', 9172, true),
(9173, 'unit_code', 'Pair', 'Pair (canonical BOQ unit)', 9173, true),
(9174, 'unit_code', 'Each', 'Each / individual unit (canonical BOQ unit)', 9174, true),

-- Place 92: delay_reason codes (00-HLD.md §12.2 + DM-W394)
(9201, 'delay_reason', 'Material not delivered on time', 'Vendor-owned material supply delay', 9201, true),
(9202, 'delay_reason', 'Not enough workers on site', 'Vendor-owned manpower shortfall', 9202, true),
(9203, 'delay_reason', 'Rework after a failed quality check', 'Vendor-owned rework after failed hold point', 9203, true),
(9204, 'delay_reason', 'Site not available (landlord, mall or society stopped work)', 'External access stoppage; not vendor fault', 9204, true),
(9205, 'delay_reason', 'Drawing or BOQ changed after start', 'Scope change after construction start; not vendor fault', 9205, true),
(9206, 'delay_reason', 'Decision or approval from our side was late', 'Internal approval delay; not vendor fault', 9206, true),
(9207, 'delay_reason', 'Payment from our side was late', 'Internal payment delay; not vendor fault', 9207, true),
(9208, 'delay_reason', 'Another vendor''s work was not finished', 'Dependency on another vendor; not claiming vendor fault', 9208, true),
(9209, 'delay_reason', 'Weather', 'Force majeure weather stoppage; not vendor fault', 9209, true),
(9210, 'delay_reason', 'Other (note required)', 'Unlisted cause; mandatory written note, PM decides fault', 9210, true),

-- Place 93: capture sources (9301-9302), licence resolution proofs (9303-9305), document/artifact kinds (9311-9335 Proposal)
(9301, 'capture_source', 'Camera capture', 'Captured live in mobile app camera with timestamp & GPS (DM-W309)', 9301, true),
(9302, 'capture_source', 'Uploaded file', 'Uploaded from device or desktop storage', 9302, true),
(9303, 'licence_resolution_kind', 'Resolving document: received licence', 'Late-received licence clearing a 5203 refusal (DM-W399)', 9303, true),
(9304, 'licence_resolution_kind', 'Resolving document: authority''s letter', 'Official authority letter clearing a 5203 refusal (DM-W399)', 9304, true),
(9305, 'licence_resolution_kind', 'Resolving document: written waiver', 'Written compliance waiver clearing a 5203 refusal (DM-W399)', 9305, true),
(9311, 'document_kind', 'Rate card', 'Vendor city rate card file (md_12)', 9311, true),
(9312, 'document_kind', 'Template BOQ', '100/200/300 sq ft template BOQ Excel (md_13)', 9312, true),
(9313, 'document_kind', 'Past BOQ benchmark', 'Historical city BOQ benchmark Excel (md_15)', 9313, true),
(9314, 'document_kind', 'Schedule template', 'InfraLead 16-day construction schedule template Excel (md_16)', 9314, true),
(9315, 'document_kind', 'Item catalogue', 'Master item catalogue Excel (md_56)', 9315, true),
(9316, 'document_kind', 'Checklist template', 'Master checklist upload file', 9316, true),
(9317, 'document_kind', 'SDR report', 'Site Data Report uploaded by Design Agency', 9317, true),
(9318, 'document_kind', 'Store BOQ Excel', 'Per-store unpriced (2.3) or priced (3.1/3.B) BOQ workbook', 9318, true),
(9319, 'document_kind', 'Uploaded external PO Excel', 'Item-wise external PO Excel uploaded at 3.6 (DM-W430)', 9319, true),
(9320, 'document_kind', 'Proforma invoice (advance PI)', 'GC Rs 6L or package advance PI PDF/image', 9320, true),
(9321, 'document_kind', 'Vendor final bill', 'Vendor final invoice PDF/Excel/image (DM-W434)', 9321, true),
(9322, 'document_kind', 'Joint measurement record (JMR)', 'Signed measurement sheet uploaded beside final bill', 9322, true),
(9323, 'document_kind', 'Signed lease agreement PDF', 'Executed Melento lease PDF', 9323, true),
(9324, 'document_kind', '3D render set', 'Store 3D visual renders', 9324, true),
(9325, 'document_kind', 'GFC drawing set', 'Good-For-Construction CAD/PDF drawings', 9325, true),
(9326, 'document_kind', 'Walkthrough video', 'Guided site walkthrough video (5.3)', 9326, true),
(9327, 'document_kind', 'Walkthrough matched photo', 'Site photo matched to 3D render camera angle (5.3/5.4)', 9327, true),
(9328, 'document_kind', 'Signed NDC PDF', 'Signed vendor No Dues Certificate (6.5)', 9328, true),
(9329, 'document_kind', 'Handover dossier / slot file', 'As-built drawings, manuals, or compiled handover dossier', 9329, true),
(9330, 'document_kind', 'Licence application or certificate', 'Statutory receipt, licence PDF, or refusal resolution file', 9330, true),
(9331, 'document_kind', 'Asset warranty or manual', 'Warranty card or invoice tied to an asset', 9331, true),
(9332, 'document_kind', 'Field evidence photo', 'Site handover, checklist, quality, snag, or FM visit photo', 9332, true),
(9333, 'document_kind', 'Payment UTR remittance advice', 'Bank remittance proof for a payment_record', 9333, true),
(9334, 'document_kind', 'MIS executive pack PDF', 'Rendered weekly or monthly programme pack PDF', 9334, true),
(9335, 'document_kind', 'General supporting attachment', 'Blocker proof, revision reply attachment, or modification sketch', 9335, true),
(9336, 'document_kind', 'TDD Part A site photo or sketch', 'Hunting property exterior, road, or layout photo', 9336, true),
(9337, 'document_kind', 'TDD Part B technical inspection photo', 'PM structural, electrical, plumbing, or HVAC inspection photo', 9337, true),
(9338, 'document_kind', 'Hard blocker evidence photo', 'Proof of blocking defect or clearance evidence (1.5)', 9338, true),
(9339, 'document_kind', 'Landlord condition proof file', 'Photo or letter confirming landlord handover condition (1.6)', 9339, true),
(9340, 'document_kind', 'Site handover camera photo', 'Timestamped GPS camera photo taken at site handover (1.7)', 9340, true),
(9341, 'document_kind', 'Unmet condition Org estimate sheet', 'PM 1.C cost-transfer estimate supporting sheet', 9341, true),
(9342, 'document_kind', 'Design Rule Book reference sheet', 'Visual standard or specification sheet in Design Rule Book', 9342, true),
(9343, 'document_kind', 'VM artwork file', 'Visual merchandising print-ready artwork attached to Design Pack', 9343, true),
(9344, 'document_kind', 'Design deviation revised drawing', 'Updated CAD/PDF drawing supporting a 2.8 design deviation', 9344, true),
(9345, 'document_kind', 'Procurement exception note file', 'Supporting quote or justification for procurement exception', 9345, true),
(9346, 'document_kind', 'PO site instruction attachment', 'Sketch or photo attached to a PO site instruction', 9346, true),
(9347, 'document_kind', 'Daily progress report photo', 'Site progress camera photo linked to a daily_update', 9347, true),
(9348, 'document_kind', 'Quality stage hold-point photo', 'Camera photo taken during ServiceHub Days 1/6/12/14/16 or template quality gate (DM-W447)', 9348, true),
(9349, 'document_kind', 'Quality retest verification photo', 'Fresh camera photo proving quality check correction', 9349, true),
(9350, 'document_kind', 'Delay claim supporting proof', 'Site hindrance, stoppage, or authority notice for 4.G delay claim', 9350, true),
(9351, 'document_kind', 'Admin takeover zone photo', 'Zone overview photo captured during 5.1 Admin takeover', 9351, true),
(9352, 'document_kind', 'Retail takeover zone photo', 'Zone overview photo captured during 5.2 Retail takeover', 9352, true),
(9353, 'document_kind', 'Snag rectification photo', 'Camera photo proving snag defect or rectification', 9353, true),
(9354, 'document_kind', 'Handover dossier gap file', 'Missing handover slot gap documentation or follow-up file (26-ch6)', 9354, true),
(9355, 'document_kind', 'As-built architectural drawing', 'Final as-built floor plan & MEP drawing for handover dossier', 9355, true),
(9356, 'document_kind', 'Electrical & earthing test report', 'Electrical load, DB schedule, and earthing test certificate', 9356, true),
(9357, 'document_kind', 'HVAC commissioning report', 'AC commissioning parameters and handover test sheet', 9357, true),
(9358, 'document_kind', 'CCTV & NVR handover sheet', 'Camera map, NVR serials, and storage handover record', 9358, true),
(9359, 'document_kind', 'Fire & safety handover certificate', 'Extinguisher install, smoke detector, and fire test record', 9359, true),
(9360, 'document_kind', 'Asset transfer or disposal proof', 'Challan, receiving photo, or scrap receipt for 6.B asset change', 9360, true),
(9361, 'document_kind', 'Asset QR verification photo', 'Site QR scan proof photo during periodic asset verification', 9361, true),
(9362, 'document_kind', 'FM 30-day visit checklist photo', 'Live store upkeep inspection photo during 7.1 FM visit', 9362, true),
(9363, 'document_kind', 'FM action repair proof photo', 'Before/after repair photo closing a 7.3 FM action item', 9363, true),
(9364, 'document_kind', 'Upkeep periodic event proof', 'Paint assessment, deep clean, or pest control proof (7.4)', 9364, true),
(9365, 'document_kind', 'Service & AMC visit proof', 'Preventive AC, inverter, or AMC service challan/photo (7.6)', 9365, true),
(9366, 'document_kind', 'Asset modification scope & proof', 'Layout sketch, quote, or completion photo for 7.G/7.H', 9366, true),
(9367, 'document_kind', 'HR or Legal review memo PDF', 'Signed HR/Legal compliance review memo stored in Settings', 9367, true),
(9368, 'document_kind', 'Store review attachment', 'Post-closure store review annexure or lessons file', 9368, true),
(9370, 'document_kind', 'Section K statutory checklist proof', 'Evidence uploaded against Section K compliance checklist', 9370, true),
(9371, 'document_kind', 'Unfit store recovery proof', 'Evidence uploaded to clear a 5.6 Unfit recovery action', 9371, true),
(9372, 'document_kind', 'Carryover historical import workbook', 'Legacy in-flight store or PO carryover import file (DM-W295)', 9372, true),
(9373, 'document_kind', 'Extracted BOQ row image', 'Anchored product photo extracted from .xlsx Furniture/Signage/Bought-out rows (15-files)', 9373, true),
(9374, 'document_kind', 'TDD Part A 15-document file', 'Landlord document uploaded in TDD Part A 15-doc list (DM-W429, 15-files, 21-ch1)', 9374, true),
(9375, 'document_kind', 'Settings master list workbook', 'Master list Excel/CSV upload without a narrower 9311-9316 code (15-files)', 9375, true),
(9376, 'document_kind', 'TDD Part B photo report PDF', 'Auto-built deterministic Part B photo report PDF (21-ch1 §12.2, non-colliding slot)', 9376, true),
(9377, 'document_kind', 'Handover condition draft clause doc', 'Draft lease document carrying step 1.5 clause matches (21-ch1 §12.2, non-colliding slot)', 9377, true),
(9378, 'document_kind', 'People roster Excel', 'Bulk People & Access Excel roster upload on s_settings_people (DM-W459)', 9378, true),
(9379, 'document_kind', 'Geography hierarchy Excel', 'Bulk Zone / City / Cluster Excel upload in Settings (DM-W460)', 9379, true),
(9381, 'photo_slot', 'Before photo', 'Pre-work condition photo on Ch 7 upkeep/action (E1)', 9381, true),
(9382, 'photo_slot', 'After photo', 'Post-work completion photo on Ch 7 upkeep/action (E1)', 9382, true),
(9383, 'photo_slot', 'Paint condition photo', 'Wall/fascia paint condition photo for 180d/1yr/2yr review (E1)', 9383, true),
(9384, 'photo_slot', 'Pest control report', 'Pest treatment service report / proof photo (E1)', 9384, true),
(9385, 'review_scope', 'HR review', 'HR policy & staff PII review memo (28-master, E1)', 9385, true),
(9386, 'review_scope', 'Legal review', 'Legal & lease/statutory review memo (28-master, E1)', 9386, true),
(9387, 'review_scope', 'HR and Legal review', 'Joint HR and Legal compliance review memo (28-master, E1)', 9387, true),
(9391, 'accepted_risk_kind', 'TDD Part A risk', 'Commercial or property risk accepted from TDD Part A (21-ch1, E1)', 9391, true),
(9392, 'accepted_risk_kind', 'TDD Part B risk', 'Technical site risk accepted from TDD Part B (21-ch1, E1)', 9392, true),
(9393, 'accepted_risk_kind', 'Part C approval risk', 'Risk noted and accepted during Part C M1 sign-off (E1)', 9393, true),
(9394, 'accepted_risk_kind', 'Hard blocker deviation', 'Deviation approved on a store hard blocker (1.5, E1)', 9394, true),
(9395, 'accepted_risk_kind', 'Handover shortfall waiver', 'Unmet landlord condition waived by Retail Head (1.6/1.7, E1)', 9395, true),
(9396, 'accepted_risk_kind', 'Over-PO bill approval risk', 'Approved final bill variance above uploaded PO (6.3, E1)', 9396, true),
(9397, 'accepted_risk_kind', 'Compliance gap waiver', 'Written compliance waiver recorded on a store licence/gap (E1)', 9397, true),
(9398, 'accepted_risk_kind', 'Live store modification risk', 'Accepted risk on live-store modification or cancellation (E1)', 9398, true),

-- Place 94: work_kind, licence_type, Ch 1 condition/location codes, worker triggers, OTP & client kinds
(9410, 'work_kind', 'Visit step', 'Step requiring physical site visit', 9410, true),
(9420, 'work_kind', 'Desk step', 'Office review, upload, or approval step', 9420, true),
(9430, 'work_kind', 'System step', 'Automated Tvastar background or sync step', 9430, true),
(9451, 'licence_type', 'Shops and Establishment', 'State Shops & Commercial Establishments registration', 9451, true),
(9452, 'licence_type', 'Trade licence', 'Municipal trade licence', 9452, true),
(9453, 'licence_type', 'Biomedical waste authorization', 'State PCB biomedical waste disposal authorization', 9453, true),
(9454, 'licence_type', 'Clinical Establishment Act (CEA)', 'Clinical establishment / collection centre registration', 9454, true),
(9455, 'licence_type', 'Fire NOC / safety certificate', 'Fire safety compliance or extinguisher NOC', 9455, true),
(9456, 'licence_type', 'Signage / municipal display permit', 'External signboard municipal permission', 9456, true),
(9457, 'licence_type', 'Pollution Control Board consent', 'PCB consent where required locally', 9457, true),
(9458, 'licence_type', 'FSSAI / pantry registration', 'Local registration where applicable', 9458, true),
(9459, 'licence_type', 'Landlord / society / mall NOC', 'Property owner or RWA operating clearance', 9459, true),
(9460, 'licence_type', 'Other statutory licence', 'City-specific statutory permit not listed above', 9460, true),
(9461, 'landlord_proof_status', 'Proof not required', 'No landlord proof file needed for this handover condition (21-ch1)', 9461, true),
(9462, 'landlord_proof_status', 'Proof pending upload', 'Landlord proof file awaited before condition clears (21-ch1)', 9462, true),
(9463, 'landlord_proof_status', 'Proof verified', 'Landlord proof file uploaded and verified by PM (21-ch1)', 9463, true),
(9465, 'clause_match_status', 'Matches agreement clause', 'Condition reflected verbatim in signed lease agreement (21-ch1)', 9465, true),
(9466, 'clause_match_status', 'Clause exception raised', 'Condition differs from or omitted in lease agreement (21-ch1)', 9466, true),
(9467, 'clause_match_status', 'Clause exception accepted', 'Retail Head accepted lease clause exception (21-ch1)', 9467, true),
(9470, 'location_source', 'Manual entry', 'Store address or city entered manually by Hunting (21-ch1)', 9470, true),
(9471, 'location_source', 'Google Maps URL parsed', 'Location extracted from pasted Google Maps URL (21-ch1)', 9471, true),
(9472, 'location_source', 'Device GPS pin', 'Location captured from mobile device GPS fix (21-ch1)', 9472, true),
(9475, 'shortfall_eval', 'Acceptable / low risk', 'Project Head or PM rated shortfall impact acceptable (21-ch1)', 9475, true),
(9476, 'shortfall_eval', 'High risk / escalate', 'Project Head or PM flagged high cost/time shortfall risk (21-ch1)', 9476, true),
(9477, 'vp_settlement', 'Proceed with Org cost transfer', 'VP settled shortfall by transferring work to the company (21-ch1)', 9477, true),
(9478, 'vp_settlement', 'Hold for landlord completion', 'VP required landlord completion before possession (21-ch1)', 9478, true),
(9479, 'vp_settlement', 'Drop property', 'VP dropped property (store moves to 1006, 21-ch1)', 9479, true),
(9481, 'go_ahead_status', 'Go-ahead pending', 'Awaiting Retail Head go-ahead on outside understanding (21-ch1)', 9481, true),
(9482, 'go_ahead_status', 'Go-ahead granted', 'Retail Head granted go-ahead to proceed with possession (21-ch1)', 9482, true),
(9483, 'go_ahead_status', 'Go-ahead refused', 'Retail Head refused go-ahead; possession blocked (21-ch1)', 9483, true),
(9484, 'go_ahead_status', 'Go-ahead taken back', 'Retail Head withdrew a prior uncovered go-ahead (DM-W97, 21-ch1 §12.2)', 9484, true),
(9491, 'job_run_trigger', 'Scheduled cron', 'Worker job launched by scheduled cron timer (14-worker, E1)', 9491, true),
(9492, 'job_run_trigger', 'Manual operator run', 'Worker job triggered manually by Tool admin / operator (E1)', 9492, true),
(9493, 'job_run_trigger', 'Dead-letter replay', 'Worker job re-run from dead-letter / failed queue replay (E1)', 9493, true),
(9494, 'otp_purpose', 'Outside user login', '6-digit email OTP for standard outside-user sign-in (E1)', 9494, true),
(9495, 'otp_purpose', 'Sensitive action re-auth', 'Step-up OTP verification for sensitive account action (E1)', 9495, true),
(9496, 'otp_purpose', 'Email change verification', 'OTP verifying updated email address (E1)', 9496, true),
(9497, 'client_kind', 'Web browser', 'Session originated from Next.js web application (E1)', 9497, true),
(9498, 'client_kind', 'Android app', 'Session originated from Expo Android mobile app (E1)', 9498, true),
(9499, 'client_kind', 'iOS app', 'Session originated from Expo iOS mobile app (E1)', 9499, true),

-- Place 95: checklist, daily source, design check, Section K, severity, VM slots, snag, notices, revision parts, BOQ/GFC/bill/payment/asset/FM delegation
(9501, 'checklist_kind', 'Fill-in checklist', 'Interactive checklist captured into checklist_run & answers', 9501, true),
(9502, 'checklist_kind', 'What-to-check reference list', 'Read-only reviewer guidance shown beside approval gate (DM-W365)', 9502, true),
(9503, 'daily_update_source_kind', 'Field mobile report', 'Daily update submitted from field by vendor or site supervisor (24-ch4)', 9503, true),
(9504, 'daily_update_source_kind', 'PM desk entry', 'Daily update recorded directly by assigned PM (24-ch4)', 9504, true),
(9505, 'design_check_clearance', 'Rectified on site', 'Design check difference fixed physically with fresh photo (25-ch5)', 9505, true),
(9506, 'design_check_clearance', 'False positive (matches render)', 'PM confirmed AI flag was lighting/angle artifact (25-ch5)', 9506, true),
(9507, 'design_check_clearance', 'Referred to design deviation', 'PM linked difference to a formal 2.8 design_deviation (25-ch5)', 9507, true),
(9508, 'section_k_review', 'Review pending', 'Section K statutory compliance check awaiting review (25-ch5)', 9508, true),
(9509, 'section_k_review', 'Accepted by Compliance', 'Section K compliance proof reviewed and accepted (25-ch5)', 9509, true),
(9510, 'section_k_review', 'Marked invalid / re-upload needed', 'Section K compliance proof invalid; replacement required (25-ch5)', 9510, true),
(9511, 'severity', 'Critical', 'Blocks go-live or demands immediate safety/compliance action', 9511, true),
(9512, 'severity', 'High', 'Major functional defect requiring priority resolution', 9512, true),
(9513, 'severity', 'Medium', 'Standard defect or finish issue within normal SLA', 9513, true),
(9514, 'severity', 'Low', 'Minor cosmetic observation', 9514, true),
(9515, 'vm_slot', 'Main fascia & exterior signage', 'VM artwork slot: exterior signboard and fascia (22-ch2)', 9515, true),
(9516, 'vm_slot', 'Glass facade & frostings', 'VM artwork slot: entrance glass vinyls and branding (22-ch2)', 9516, true),
(9517, 'vm_slot', 'Reception & backdrop wall', 'VM artwork slot: interior logo wall and reception graphics (22-ch2)', 9517, true),
(9518, 'vm_slot', 'Clinical bay & patient signage', 'VM artwork slot: phlebotomy room & wayfinding graphics (22-ch2)', 9518, true),
(9519, 'vm_slot', 'Statutory & rate display boards', 'VM artwork slot: mandatory clinic & statutory display artwork (22-ch2)', 9519, true),
(9521, 'snag_source_kind', 'Admin takeover (City FM)', 'Snag raised during 5.1 Admin takeover checklist', 9521, true),
(9522, 'snag_source_kind', 'Retail takeover (Retail Rep / Store Mgr)', 'Snag raised during 5.2 Retail takeover checklist', 9522, true),
(9523, 'pack_issue_kind', 'Missing file or slot', 'Design Pack missing a required drawing, BOQ, or VM file (22-ch2)', 9523, true),
(9524, 'pack_issue_kind', 'File mismatch or discrepancy', 'Released Design Pack file conflicts with approved deliverable (22-ch2)', 9524, true),
(9525, 'notice_kind', 'Task or reminder', 'Standard workflow action or deadline notification (20-shared)', 9525, true),
(9526, 'notice_kind', 'Escalation or exception', 'SLA breach, hard blocker, refusal, or exception alert (20-shared)', 9526, true),
(9527, 'notice_kind', 'Pack or digest summary', 'Scheduled weekly/monthly pack or digest notice (20-shared)', 9527, true),
(9528, 'revision_target_part', 'Commercial terms & rent', 'Revision targeted at lease/commercial part of submission (21-ch1)', 9528, true),
(9529, 'revision_target_part', 'Technical & site inspection', 'Revision targeted at PM technical/physical site section (21-ch1)', 9529, true),
(9530, 'revision_target_part', 'Risk note or blocker evidence', 'Revision targeted at risk note, conditions, or blocker proof (21-ch1)', 9530, true),
(9531, 'snag_category', 'Civil & finishing', 'Flooring, walls, paint, doors, glass, ceiling', 9531, true),
(9532, 'snag_category', 'Electrical & lighting', 'Wiring, DB, switches, lights, earthing', 9532, true),
(9533, 'snag_category', 'Plumbing & water', 'Taps, sink, drain, seepage, water supply', 9533, true),
(9534, 'snag_category', 'HVAC / AC', 'Cooling, drain pipe, outdoor unit mounting', 9534, true),
(9535, 'snag_category', 'Signage & branding', 'Main board, acrylic logos, vinyls, lighting', 9535, true),
(9536, 'snag_category', 'Furniture & fixtures', 'Phlebotomy chair, reception desk, cabinetry', 9536, true),
(9537, 'snag_category', 'CCTV & security', 'Camera angle, NVR recording, access locks', 9537, true),
(9538, 'snag_category', 'IT & UPS', 'UPS backup, LAN points, printer/PC setup', 9538, true),
(9539, 'snag_category', 'Cleaning & other', 'Deep clean, debris removal, miscellaneous', 9539, true),
(9541, 'boq_scaling_kind', 'Area-scaled', 'Template quantity scales with carpet_area_sqft (DM-W278)', 9541, true),
(9542, 'boq_scaling_kind', 'Fixed per store', 'Template quantity stays constant across store sizes', 9542, true),
(9543, 'boq_scaling_kind', 'Special / site-specific', 'Quantity entered per site condition only', 9543, true),
(9544, 'design_rule_category', 'Layout & zoning', 'Design Rule Book category: floor plan, patient flow, and room dimensions (E1)', 9544, true),
(9545, 'design_rule_category', 'Branding & facade', 'Design Rule Book category: exterior signage, fascia, and brand elements (E1)', 9545, true),
(9546, 'design_rule_category', 'MEP & lighting', 'Design Rule Book category: electrical, HVAC, plumbing, and lighting specs (E1)', 9546, true),
(9547, 'design_rule_category', 'Materials & finishes', 'Design Rule Book category: flooring, paint, ceiling, and joinery finishes (E1)', 9547, true),
(9548, 'design_rule_category', 'Fixtures & furniture', 'Design Rule Book category: counters, seating, phlebotomy chairs, and storage (E1)', 9548, true),
(9549, 'design_rule_category', 'Safety & compliance', 'Design Rule Book category: fire, accessibility, biomedical, and statutory rules (E1)', 9549, true),
(9550, 'design_rule_category', 'General & other', 'Design Rule Book category: cross-cutting or uncategorized design standards (E1)', 9550, true),
(9551, 'gfc_match_status', 'Matches GFC', 'BOQ quantity agrees with GFC drawing takeoff', 9551, true),
(9552, 'gfc_match_status', 'Over GFC quantity', 'BOQ quantity exceeds GFC drawing takeoff', 9552, true),
(9553, 'gfc_match_status', 'Under GFC quantity', 'BOQ quantity is below GFC drawing takeoff', 9553, true),
(9554, 'gfc_match_status', 'Missing from GFC', 'BOQ item not located on GFC drawings', 9554, true),
(9555, 'gfc_match_status', 'Not checked / manual', 'AI check skipped or paused; verified manually', 9555, true),
(9561, 'bill_line_flag', 'Matches PO and JMR', 'Billed quantity and rate match PO and measured JMR', 9561, true),
(9562, 'bill_line_flag', 'Quantity exceeds PO or JMR', 'Billed quantity higher than uploaded PO or JMR', 9562, true),
(9563, 'bill_line_flag', 'Rate exceeds PO rate', 'Billed unit rate higher than uploaded PO line rate', 9563, true),
(9564, 'bill_line_flag', 'Extra uncontracted item', 'Line item absent from uploaded PO lines', 9564, true),
(9571, 'payment_kind', 'Ch 2 GC early advance', 'Rs 6L early advance against GC PI (2.B-2.E)', 9571, true),
(9572, 'payment_kind', 'Ch 3 package advance', 'Advance payment against uploaded PO PI (3.7)', 9572, true),
(9573, 'payment_kind', 'Final bill settlement', 'Final bill payout after ratification & retention hold (6.4)', 9573, true),
(9574, 'payment_kind', 'Retention release', 'Post-DLP retention money payout (6.6)', 9574, true),
(9581, 'asset_category', 'HVAC / AC unit', 'Split/cassette AC indoor & outdoor sets', 9581, true),
(9582, 'asset_category', 'UPS & inverter', 'Online UPS, inverter and battery bank', 9582, true),
(9583, 'asset_category', 'CCTV & NVR', 'Cameras, NVR and storage unit', 9583, true),
(9584, 'asset_category', 'Signage & illuminated board', 'Main fascia and lollipop glow signs', 9584, true),
(9585, 'asset_category', 'Water dispenser & RO', 'Drinking water dispenser and purifier', 9585, true),
(9586, 'asset_category', 'Blood mixer & clinical equipment', 'Collection centre clinical hardware', 9586, true),
(9587, 'asset_category', 'IT hardware (tab/PC/printer)', 'IT assets optionally linked to NorthstarOps ITAM', 9587, true),
(9588, 'asset_category', 'Fire safety equipment', 'Extinguishers, smoke detectors and safety kits', 9588, true),
(9589, 'asset_category', 'Furniture & cabinetry', 'Phlebotomy chairs, counters and storage', 9589, true),
(9590, 'asset_category', 'Other fixed asset', 'Tracked store equipment outside categories 9581-9589', 9590, true),
(9591, 'label_format', 'A4 QR + text label sheet', 'Batch A4 sheet of store asset QR tags', 9591, true),
(9592, 'label_format', 'Single thermal QR label', 'Single adhesive thermal QR tag re-print', 9592, true),
(9593, 'fm_delegation_scope', 'One visit only', 'City FM delegated a single 30-day visit to Store Manager (27-ch7)', 9593, true),
(9594, 'fm_delegation_scope', 'Recurring visits', 'City FM delegated recurring 30-day visits until revoked (27-ch7)', 9594, true),
(9595, 'fm_delegation_revoke', 'Revoked by City FM', 'City FM took back visit execution (27-ch7)', 9595, true),
(9596, 'fm_delegation_revoke', 'Revoked by Central FM', 'Central FM cancelled delegation (27-ch7)', 9596, true),
(9597, 'fm_delegation_revoke', 'Declined by Store Manager', 'Delegated Store Manager declined visit assignment (27-ch7)', 9597, true),
(9598, 'fm_delegation_revoke', 'Store Manager reassigned', 'Store Manager assignment changed or user deactivated (27-ch7)', 9598, true),
(9599, 'fm_delegation_revoke', 'Store closed (1009)', 'Delegation ended when live store closed (27-ch7)', 9599, true),

-- Place 96: Ch 7 upkeep, reminders, modifications, MIS cadence, chapters
(9601, 'upkeep_event_kind', '1-year painting review', 'First-anniversary paint inspection (DM-W328)', 9601, true),
(9602, 'upkeep_event_kind', '2-year painting review', 'Second-anniversary paint inspection (DM-W328)', 9602, true),
(9603, 'upkeep_event_kind', 'Annual electrical safety audit', 'Yearly earthing, load and DB thermography check', 9603, true),
(9604, 'upkeep_event_kind', 'Annual fire safety refill & check', 'Yearly extinguisher refill and audit', 9604, true),
(9605, 'upkeep_event_kind', 'Deep cleaning cycle', 'Scheduled full-store deep clean', 9605, true),
(9606, 'upkeep_event_kind', 'HVAC seasonal overhaul', 'Pre-summer AC gas and coil servicing', 9606, true),
(9607, 'upkeep_event_kind', 'Signage & facade check', 'Annual signboard lighting and frame inspection', 9607, true),
(9608, 'upkeep_event_kind', 'Plumbing & waterproofing check', 'Pre-monsoon waterproofing and drain check', 9608, true),
(9609, 'upkeep_event_kind', 'Pest control review', 'Periodic pest control treatment review', 9609, true),
(9610, 'upkeep_event_kind', '180-day deep clean', 'Half-yearly mandatory store deep clean cycle (27-ch7)', 9610, true),
(9611, 'paint_choice', 'Full repaint', 'Repaint entire store interior/exterior (DM-W328)', 9611, true),
(9612, 'paint_choice', 'Touch-up only', 'Spot touch-up of scuffed walls (DM-W328)', 9612, true),
(9613, 'paint_choice', 'Not needed now', 'Store paint in good condition; defer cycle (DM-W328)', 9613, true),
(9614, 'paint_choice', 'OK', '180-day paint assessment acceptable (PRD 7.D, 27-ch7 M70)', 9614, true),
(9615, 'paint_choice', 'Repaint needed', '180-day paint assessment needs repaint; spawns 7d 7.B action (PRD 7.D, 27-ch7 M70)', 9615, true),
(9619, 'upkeep_event_kind', 'Other periodic upkeep event', 'Custom recurring upkeep milestone', 9619, true),
(9620, 'upkeep_event_kind', '180-day paint assessment', 'Half-yearly paint condition photo assessment (27-ch7)', 9620, true),
(9621, 'service_kind', 'AC preventive servicing', 'Periodic AC filter and coil service', 9621, true),
(9622, 'service_kind', 'UPS battery check', 'Periodic UPS battery voltage & backup test', 9622, true),
(9623, 'service_kind', 'Fire extinguisher service', 'Pressure check and annual refill', 9623, true),
(9624, 'service_kind', 'Signage lighting check', 'Power supply and LED module check', 9624, true),
(9625, 'service_kind', 'CCTV & NVR health check', 'Camera feed, hard disk and retention check', 9625, true),
(9626, 'service_kind', 'General AMC visit', 'Other recurring preventive service visit', 9626, true),
(9630, 'upkeep_event_kind', '180-day compulsory pest control', 'Half-yearly mandatory pest control treatment (27-ch7)', 9630, true),
(9631, 'modification_kind', 'Layout or civil modification', 'Partition, counter, electrical, or civil alteration', 9631, true),
(9632, 'modification_kind', 'Add new asset', 'Request to install additional tracked asset', 9632, true),
(9633, 'modification_kind', 'Replace existing asset', 'Request to replace worn or failed asset', 9633, true),
(9634, 'modification_kind', 'Relocate or retire asset', 'Request to move or write off existing asset', 9634, true),
(9635, 'upkeep_event_kind', '90-day optional pest midpoint', 'Optional 90-day midpoint pest control check (27-ch7)', 9635, true),
(9640, 'service_kind', '90-day AC servicing', 'Quarterly AC filter & coil preventive servicing (27-ch7)', 9640, true),
(9641, 'mis_cadence', 'Weekly Monday pack', 'Monday morning programme pack to pack_reader group (DM-W400)', 9641, true),
(9642, 'mis_cadence', 'Monthly 1st-of-month pack', '1st-of-month executive pack to pack_reader group (DM-W423)', 9642, true),
(9650, 'service_kind', '90-day inverter water top-up', 'Quarterly inverter/UPS battery distilled water top-up (27-ch7)', 9650, true),
(9651, 'chapter', 'Chapter 1: Hunt to handover', 'Property hunt, TDD, M1, M2, site handover', 9651, true),
(9652, 'chapter', 'Chapter 2: Design', 'SDR, 3D/GFC/BOQ, Design Pack, GC advance PI', 9652, true),
(9653, 'chapter', 'Chapter 3: Tendering & procurement', 'BOQ pricing, capex approval, uploaded PO Excel', 9653, true),
(9654, 'chapter', 'Chapter 4: Construction', '16-day schedule, daily updates, 5 quality stages, delays', 9654, true),
(9655, 'chapter', 'Chapter 5: Takeover & go-live', 'Admin/Retail takeovers, snags, walkthrough, licences, go-live', 9655, true),
(9656, 'chapter', 'Chapter 6: Closure & assets', 'Final bills, Finance handoff, NDC, retention, FM handover, assets', 9656, true),
(9657, 'chapter', 'Chapter 7: Live upkeep', '30-day FM visits, actions, periodic events, service, modifications', 9657, true),
(9660, 'service_kind', '24-month inverter battery replacement', '24-month inverter/UPS battery lifecycle check & replacement (27-ch7)', 9660, true),
(9670, 'service_kind', '180-day asset QR re-check', 'Half-yearly store asset QR physical verification (27-ch7)', 9670, true),
(9681, 'mod_urgency', 'Standard modification', 'Routine planned store or asset modification (27-ch7)', 9681, true),
(9682, 'mod_urgency', 'Urgent / safety modification', 'Priority store modification for patient/staff safety or ops continuity (27-ch7)', 9682, true),
(9685, 'mod_asset_outcome', 'Retained / upgraded in place', 'Linked asset modified or upgraded and remains active at store (27-ch7)', 9685, true),
(9686, 'mod_asset_outcome', 'Replaced, moved, or retired', 'Linked asset replaced, transferred, or written off on completion (27-ch7)', 9686, true),
(9687, 'mod_asset_outcome', 'No register change', 'Explicit no asset register change on 7.H completion (G-ch7-22, 27-ch7 M70)', 9687, true),
(9688, 'service_control_kind', 'Service slip / challan photo', 'Vendor preventive service slip photo attached (27-ch7)', 9688, true),
(9689, 'service_control_kind', 'Before & after equipment photo', 'Camera photos of equipment before and after service (27-ch7)', 9689, true),
(9690, 'service_control_kind', 'QR audit verification batch', 'Completed asset_verification_round linked as control proof (27-ch7)', 9690, true),

-- Place 97: master kinds, vendor/project/stage/deliverable/channel/tdd/shortfall/approval/understanding/score/delay/ucr/handoff
(9701, 'master_kind', 'Master: day limits', 'Calendar-day limits (md_73, md_37, 1.7.refused)', 9701, true),
(9702, 'master_kind', 'Master: watched thresholds', 'Amber/red thresholds across 16 measures (md_61)', 9702, true),
(9703, 'master_kind', 'Master: rate contract', 'Rate contract configuration metadata (md_12)', 9703, true),
(9704, 'master_kind', 'Master: opening targets', 'Quarterly city store opening targets (md_59)', 9704, true),
(9705, 'master_kind', 'Master: house rules', 'House rules H1-H27 shown in Rules drawer (md_75)', 9705, true),
(9706, 'master_kind', 'Master: BOQ templates', '100/200/300 sq ft BOQ templates (md_13)', 9706, true),
(9707, 'master_kind', 'Master: schedule template', 'ServiceHub 16-day hard-cap schedule (hold points Days 1, 6, 12, 14, 16) and per-project-type non-ServiceHub schedule templates (md_16, DM-W446, DM-W447)', 9707, true),
(9708, 'master_kind', 'Master: checklist templates', 'Fill-in and what-to-check checklists (md_1..23)', 9708, true),
(9709, 'master_kind', 'Master: SDR format', 'SDR template file (md_9)', 9709, true),
(9710, 'master_kind', 'Master: layout templates', '100/200/300 sq ft layout templates (md_58)', 9710, true),
(9711, 'master_kind', 'Master: handover doc slots', 'Handover dossier slot definitions & templates (md_42)', 9711, true),
(9712, 'master_kind', 'Master: store review sections', 'Post-closure store review sections (md_43)', 9712, true),
(9713, 'master_kind', 'Master: past BOQ benchmark', 'Historical city BOQ benchmarks (md_15)', 9713, true),
(9714, 'master_kind', 'Master: capex approval threshold', 'Scalar CPO/CEO capex threshold (md_14; default Rs 12L)', 9714, true),
(9715, 'master_kind', 'Master: retention policy', 'Scalar default retention bps and 6/12-month periods (md_41)', 9715, true),
(9716, 'master_kind', 'Master: agency & vendor score rules', 'Scalar points table for agency & vendor scoring (md_46)', 9716, true),
(9717, 'master_kind', 'Master: upkeep cadence & painting schedule', 'Scalar 30-day visit and 1yr/2yr paint schedule (md_54)', 9717, true),
(9718, 'master_kind', 'Master: GC advance cap', 'Scalar Ch 2 GC early advance cap (default Rs 6L, DM-W432)', 9718, true),
(9719, 'master_kind', 'Master: Design Rule Book', 'Retail Head versioned design standards & rules (28-master)', 9719, true),
(9720, 'master_kind', 'Master: HR and Legal review memos', 'HR/Legal compliance review records in Settings (28-master)', 9720, true),
(9721, 'master_kind', 'Master: work-category to PO map', 'Procurement mapping from BOQ work categories to PO types (28-master)', 9721, true),
(9722, 'master_kind', 'Master: file upload policies', 'Per-document MIME, size, and retention limits for file_policy_row (15-files, 28-master)', 9722, true),
(9723, 'master_kind', 'Master: agency points table', 'Typed Design Agency scoring rules table (22-ch2, 28-master)', 9723, true),
(9724, 'master_kind', 'Master: vendor points table', 'Typed Build Vendor scoring rules table (28-master)', 9724, true),
(9725, 'master_kind', 'Master: store ID and code rules', 'City property_ref and store_code numbering rules (15-files, 28-master)', 9725, true),
(9726, 'master_kind', 'Master: licence checklist master', 'City-wise statutory licence requirements (28-master)', 9726, true),
(9727, 'master_kind', 'Master: NDC and compliance templates', 'Standard vendor NDC and statutory letter templates (28-master)', 9727, true),
(9728, 'master_kind', 'Master: asset categories and QR rules', 'Store asset category definitions and tag rules (28-master)', 9728, true),
(9729, 'master_kind', 'Master: notification templates', 'Slack, Expo push, and SES message templates (28-master)', 9729, true),
(9730, 'master_kind', 'Master: historical carryover config', 'Carryover import mapping and validation rules (28-master)', 9730, true),
(9731, 'vendor_kind', 'Build vendor company', 'Contractor or equipment supplier', 9731, true),
(9732, 'vendor_kind', 'Design agency company', 'Architectural / interior design agency', 9732, true),
(9733, 'master_kind', 'Master: BOQ, Kaizen, health & fitment scalars', 'Scalar Settings keyed by sub_key: boq_thresholds, kaizen_window, health_rules, fitment_scale (md_35, md_51, md_50, md_4; 28-master)', 9733, true),
(9734, 'master_kind', 'Master: calendar clocks & delivery policy', 'Scalar Settings keyed by sub_key: returns_limit, eng_limits, pack_schedule, delivery_retries, reminder_ladder, ooo_waits (28-master)', 9734, true),
(9735, 'master_kind', 'Master: upkeep QR, paint & repeat-fault scalars', 'Scalar Settings keyed by sub_key: qr_recheck (md_44, qr_verification_interval_days default 180, DM-W451), paint_and_photos, repeat_fault (28-master)', 9735, true),
(9736, 'project_type', 'New store build-out', 'Greenfield NorthstarOps store opening', 9736, true),
(9737, 'project_type', 'Store relocation or renovation', 'Relocation or major retrofit of existing store', 9737, true),
(9738, 'master_kind', 'Master: design file kinds', 'Editable design file kinds list (md_29, s_settings_design, 28-master §5.2)', 9738, true),
(9739, 'master_kind', 'Master: item catalogue snapshot', 'Version audit trail for List 56 (item_catalogue, 28-master §5.2)', 9739, true),
(9740, 'master_kind', 'Master: vendors snapshot', 'Version audit trail for List 33 (vendor_company + vendor_company_scope, 28-master §5.2)', 9740, true),
(9741, 'plan_stage', 'Plan stage: design', 'Stage baseline: Ch 2 Design (10d draft)', 9741, true),
(9742, 'plan_stage', 'Plan stage: construction', 'Stage baseline: Ch 4 Construction (16d InfraLead, DM-W433)', 9742, true),
(9743, 'plan_stage', 'Plan stage: snag', 'Stage baseline: Ch 5 Takeover & snags (7d draft)', 9743, true),
(9744, 'plan_stage', 'Plan stage: procurement', 'Stage baseline: Ch 3 Tendering & PO upload (5d draft)', 9744, true),
(9745, 'master_kind', 'Master: delay reasons snapshot', 'Version audit trail for delay_reason (md_18, 28-master §5.2)', 9745, true),
(9746, 'deliverable_kind', 'Deliverable: SDR report', 'Site Data Report (2.1)', 9746, true),
(9747, 'deliverable_kind', 'Deliverable: 3D render set', '3D visual renders in clubbed 2.3 bundle', 9747, true),
(9748, 'deliverable_kind', 'Deliverable: GFC drawings', 'Good-For-Construction drawings in clubbed 2.3 bundle', 9748, true),
(9749, 'deliverable_kind', 'Deliverable: unpriced BOQ', 'Unpriced BOQ workbook in clubbed 2.3 bundle', 9749, true),
(9750, 'master_kind', 'Master: GFC legend categories', 'GFC drawing review legend categories (md_36, s_settings_checklists, 28-master §5.2)', 9750, true),
(9751, 'notification_channel', 'Channel: Slack', 'Direct message or channel alert via Slack bot', 9751, true),
(9752, 'notification_channel', 'Channel: Expo push', 'Mobile push notification via Expo Push API', 9752, true),
(9753, 'notification_channel', 'Channel: email', 'Transactional email via Amazon SES (ap-south-1)', 9753, true),
(9754, 'notification_channel', 'Channel: in-app inbox', 'Tvastar in-app notification drawer row', 9754, true),
(9761, 'tdd_part', 'TDD part A', 'Hunting commercial & site screening part', 9761, true),
(9762, 'tdd_part', 'TDD part B', 'PM physical & technical site inspection part', 9762, true),
(9765, 'shortfall_case', 'Landlord finishes before handover', 'Shortfall stays with landlord prior to possession', 9765, true),
(9766, 'shortfall_case', 'Agreement clause (Melento)', 'Condition carried as clause in Melento lease agreement (DM-W99, 21-ch1 §12.2)', 9766, true),
(9767, 'shortfall_case', 'Landlord finishes after handover by agreed date', 'Possession proceeds with outside_deadline_date tracked', 9767, true),
(9768, 'shortfall_case', 'Retail Head accepts risk / waives', 'Retail Head formally waives unmet condition (DM-W360)', 9768, true),
(9771, 'approval_kind', 'Approval: property sign-off (Part C)', 'Parallel Part C sign-off for M1 (CFO added when has_risk)', 9771, true),
(9772, 'approval_kind', 'Approval: hard blocker deviation', 'Retail Head + Project Head deviation gate on hard blocker', 9772, true),
(9773, 'approval_kind', 'Approval: Org cost transfer (1.C)', 'Retail Head approval with written cost justification (DM-W102)', 9773, true),
(9774, 'approval_kind', 'Approval: clubbed design (2.3/2.4)', 'Retail Coordinator review of clubbed 3D+GFC+BOQ', 9774, true),
(9775, 'approval_kind', 'Approval: design deviation (2.8)', 'Retail Coordinator (design) + Project Head (cost/days) (DM-W9)', 9775, true),
(9776, 'approval_kind', 'Approval: capex estimate (3.4)', 'CPO (<12L) or CEO (>=12L) capex sign-off', 9776, true),
(9777, 'approval_kind', 'Approval: virtual walkthrough sign-off (5.5)', 'Design/Retail virtual sign-off after 5.3/5.4 walkthrough', 9777, true),
(9778, 'approval_kind', 'Approval: over-PO final bill (6.3)', 'Project Head -> Procurement Head -> CPO chain (DM-W14)', 9778, true),
(9779, 'approval_kind', 'Approval: store/asset modification (7.H)', 'Central FM / Project Head live-store modification gate', 9779, true),
(9780, 'approval_kind', 'Approval: asset transfer or disposal (6.B)', 'Project Head approval for asset movement or write-off (26-ch6)', 9780, true),
(9781, 'understanding_decision', 'Understanding agreed', 'Retail Head agreed to outside landlord understanding (DM-W362)', 9781, true),
(9782, 'understanding_decision', 'Understanding refused', 'Retail Head refused outside landlord understanding (DM-W362)', 9782, true),
(9783, 'approval_kind', 'Approval: design rule exception', 'Retail Head approval for per-store Design Rule Book exception (28-master)', 9783, true),
(9784, 'approval_kind', 'Approval: modification cost review (7.H)', 'CPO/CEO commercial approval when modification cost crosses capex threshold (27-ch7)', 9784, true),
(9785, 'approval_kind', 'Approval: modification cancellation (7.H)', 'Project Head approval for post-approval modification cancellation with commitments (27-ch7)', 9785, true),
(9786, 'score_subject_kind', 'Design agency score', 'Score ledger entry against Design Agency', 9786, true),
(9787, 'score_subject_kind', 'Build vendor score', 'Score ledger entry against Build Vendor', 9787, true),
(9791, 'whose_delay', 'Whose delay: vendor''s', 'Delay attributed to vendor; score deduction eligible', 9791, true),
(9792, 'whose_delay', 'Whose delay: not vendor''s', 'Delay excused; no vendor score deduction', 9792, true),
(9793, 'whose_delay', 'Whose delay: PM decides', 'PM chooses fault attribution when deciding delay_claim', 9793, true),
(9794, 'user_change_kind', 'User change: add', 'Request to add a new staff user (DM-W379)', 9794, true),
(9795, 'user_change_kind', 'User change: remove', 'Request to deactivate a user and revoke sessions', 9795, true),
(9796, 'user_change_kind', 'User change: role change', 'Request to alter role or city scope', 9796, true),
(9797, 'finance_handoff_kind', 'Finance handoff: GC advance PI', 'Ch 2 Rs 6L GC advance PI pass-through (DM-W431, DM-W432)', 9797, true),
(9798, 'finance_handoff_kind', 'Finance handoff: Ch 3 vendor advance', 'Ch 3 package advance PI pass-through (DM-W431)', 9798, true),
(9799, 'finance_handoff_kind', 'Finance handoff: final bill', 'Ch 6 ratified final bill pass-through (DM-W431, DM-W434)', 9799, true),

-- Place 98: parser kinds (9810-9830), AI feature kinds (9841-9858), session/push/note/pack actions (9871-9880)
(9810, 'parser_kind', 'Parser: deterministic Excel code (A1)', 'Zero-AI TypeScript Excel/CSV parser in packages/core; Track A first pass before Haiku 9820 layout fallback (A1, DM-W429, DM-W457)', 9810, true),
(9820, 'parser_kind', 'Parser: Bedrock Haiku 4.5 PDF/image & Excel fallback', 'Bedrock India Haiku 4.5 extraction for PDFs/images and fallback column/row mapping for non-standard Excel/CSV sheets (DM-W457)', 9820, true),
(9830, 'parser_kind', 'Parser: Bedrock Sonnet 5 PDF/image', 'Bedrock India Sonnet 5 extraction for complex PDFs/scans', 9830, true),
(9841, 'ai_feature_kind', 'Parse rate card PDF/image', 'Advisory rate-card extraction from PDF/image', 9841, true),
(9842, 'ai_feature_kind', 'Parse uploaded PO PDF/image', 'Advisory fallback parse if PO is non-Excel PDF/image', 9842, true),
(9843, 'ai_feature_kind', 'Parse advance PI PDF/image', 'Advisory PI extraction for 2.B/3.7', 9843, true),
(9844, 'ai_feature_kind', 'Parse final bill / JMR PDF/image', 'Advisory Final Bill & JMR extraction for 6.1 (DM-W434)', 9844, true),
(9845, 'ai_feature_kind', 'Parse SDR / checklist PDF/image', 'Advisory SDR/checklist extraction', 9845, true),
(9846, 'ai_feature_kind', 'Draft handover conditions from TDD', 'R1 advisory handover condition suggestions from TDD Part B', 9846, true),
(9847, 'ai_feature_kind', 'Advisory GFC-vs-BOQ check', 'R3 advisory quantity comparison against GFC drawings', 9847, true),
(9848, 'ai_feature_kind', 'Advisory 3D-vs-walkthrough check', 'R3 advisory walkthrough photo comparison against 3D renders', 9848, true),
(9849, 'ai_feature_kind', 'Store & programme assistant Q&A', 'Scoped natural-language assistant on s_assistant', 9849, true),
(9850, 'ai_feature_kind', 'MIS pack / store review narrative', 'R2 executive narrative draft over SQL metrics_json', 9850, true),
(9851, 'ai_feature_kind', 'Kaizen pattern suggestion', 'R3 improvement suggestion draft from lessons_learnt', 9851, true),
(9852, 'ai_feature_kind', 'Parse lease agreement dates & rent clause', 'Advisory Melento signed agreement date extraction (21-ch1)', 9852, true),
(9853, 'ai_feature_kind', 'Parse licence certificate dates', 'Advisory statutory licence expiry & receipt extraction (25-ch5)', 9853, true),
(9854, 'ai_feature_kind', 'Parse asset warranty / invoice details', 'Advisory asset serial & warranty extraction (26-ch6)', 9854, true),
(9855, 'ai_feature_kind', 'Draft daily progress summary', 'Advisory construction daily progress synthesis (24-ch4)', 9855, true),
(9858, 'ai_feature_kind', 'Map unmatched Excel/CSV layout to canonical schema', 'Bedrock Haiku 4.5 fallback column/row mapping when Track A deterministic header aliases do not match (DM-W457)', 9858, true),
(9871, 'session_kind', 'Web HTTP-only cookie session', 'Browser session with CSRF double-submit token (20-shared)', 9871, true),
(9872, 'session_kind', 'Mobile bearer token session', 'Expo mobile app bearer session (20-shared)', 9872, true),
(9873, 'push_platform', 'Android (FCM via Expo)', 'Android mobile push token registration (20-shared, E1)', 9873, true),
(9874, 'push_platform', 'iOS (APNs via Expo)', 'iOS mobile push token registration (20-shared, E1)', 9874, true),
(9875, 'procurement_note_kind', 'No-RC price justification', 'Justification note for pricing a non-rate-contract item (20-shared/23-ch3)', 9875, true),
(9876, 'procurement_note_kind', 'Rate or vendor exception note', 'Exception note for expired rate card or off-contract vendor (20-shared/23-ch3)', 9876, true),
(9879, 'pack_reader_action', 'Join programme pack group', 'Request to add staff user to pack_reader group (20-shared, DM-W411)', 9879, true),
(9880, 'pack_reader_action', 'Leave programme pack group', 'Request to remove staff user from pack_reader group (20-shared, DM-W411)', 9880, true),
(9881, 'role_scope_kind', 'All stores (company-wide)', 'Role sees all company stores automatically (role_policy, DM-W459)', 9881, true),
(9882, 'role_scope_kind', 'Zone or city scoped (all-India when unscoped)', 'Role scopes to granted zone_id/city_id or all-India when unscoped; multiple holders allowed (role_policy, DM-W460)', 9882, true),
(9883, 'role_scope_kind', 'City scoped', 'Role scopes to granted city_id values (and optional store assignments) (role_policy, DM-W459)', 9883, true),
(9884, 'role_scope_kind', 'Cluster or store scoped', 'Role scopes to cluster(s) via cluster.store_manager_user_id / grant cluster_id with per-store override open (role_policy, DM-W460)', 9884, true),
(9885, 'role_scope_kind', 'Assigned stores', 'Role scopes to explicitly assigned stores via store.pm_user_id or user_store_assignment (role_policy, DM-W459)', 9885, true),
(9886, 'role_scope_kind', 'Assigned stores (outside agency)', 'Outside design agency scoped to assigned stores, zero commercial access (role_policy, DM-W77, DM-W459)', 9886, true),
(9887, 'role_scope_kind', 'Assigned stores + own vendor company', 'Outside build vendor scoped to assigned stores and own vendor_company_id + po_type_code (role_policy, DM-W307, DM-W459)', 9887, true),
(9888, 'role_scope_kind', 'No store scope (admin / non-login)', 'Tool admin (zero store/commercial scope, DM-W3) or non-login external party (role_policy, DM-W459)', 9888, true),

-- Place 99: audit_origin (9901-9903) & audit_event_type (9911-9922)
(9901, 'audit_origin', 'Origin: API', 'Authenticated HTTP request from web or Expo mobile app', 9901, true),
(9902, 'audit_origin', 'Origin: worker job', 'Scheduled or queued background worker process', 9902, true),
(9903, 'audit_origin', 'Origin: import script', 'One-off H16 live-store or DM-W295 carryover import script', 9903, true),
(9911, 'audit_event_type', 'Event: state change', 'Row moved along state_transition from from_code to to_code', 9911, true),
(9912, 'audit_event_type', 'Event: master change', 'New master_version or rate_contract_version saved', 9912, true),
(9913, 'audit_event_type', 'Event: sign-in', 'Google RS256 or outside OTP login recorded', 9913, true),
(9914, 'audit_event_type', 'Event: access revoked', 'User deactivated, role revoked, or outside session killed', 9914, true),
(9915, 'audit_event_type', 'Event: file uploaded or linked', 'file_blob created or store_file_link versioned', 9915, true),
(9916, 'audit_event_type', 'Event: approval turn decided', 'Approver recorded 1102/1103/1104/1105 on approval_turn', 9916, true),
(9917, 'audit_event_type', 'Event: parse confirmed or manual override', 'Human confirmed 8730 or saved manual entry after 8740', 9917, true),
(9918, 'audit_event_type', 'Event: Finance tracker handoff or UTR sync', 'Record passed to Finance tracker or UTR reflected', 9918, true),
(9919, 'audit_event_type', 'Event: score event recorded or overturned', 'Points added/deducted or reversed by Project Head', 9919, true),
(9920, 'audit_event_type', 'Event: store cancel/close undo', 'Retail Head undid 1008/1009 within 1 calendar day IST (DM-W438)', 9920, true),
(9921, 'audit_event_type', 'Event: SLA escalated', 'Overdue task or handover escalated to manager / Central FM', 9921, true),
(9922, 'audit_event_type', 'Event: user or assignment changed', 'User created, role granted, store assigned, or pack reader updated', 9922, true),
(9923, 'audit_event_type', 'Event: property shortlisted or TDD submitted', 'Store shortlisted (1001) or TDD Part A/B version submitted', 9923, true),
(9924, 'audit_event_type', 'Event: TDD risk note confirmed', 'PM confirmed or updated TDD risk summary (21-ch1)', 9924, true),
(9925, 'audit_event_type', 'Event: accepted risk entry recorded', 'Append-only risk acceptance recorded on store (21-ch1)', 9925, true),
(9926, 'audit_event_type', 'Event: hard blocker raised or released', 'Hard blocker opened (1510), deviated (1520), or released (1540)', 9926, true),
(9927, 'audit_event_type', 'Event: handover condition or shortfall updated', 'Condition written, acknowledged, shortfall evaluated, or waived', 9927, true),
(9928, 'audit_event_type', 'Event: unmet condition estimate submitted', '1.C Org cost-transfer estimate inserted (21-ch1)', 9928, true),
(9929, 'audit_event_type', 'Event: agreement recorded or rent confirmed', 'Signed lease agreement version inserted or rent dates confirmed', 9929, true),
(9930, 'audit_event_type', 'Event: site handover claimed or decided', 'Site handover claim submitted (1401), confirmed (1402), or refused (1403)', 9930, true),
(9931, 'audit_event_type', 'Event: stage plan confirmed', 'One-time PM baseline stage plan confirmed (DM-W291)', 9931, true),
(9932, 'audit_event_type', 'Event: store ID minted', 'Retail Coordinator minted permanent store_code at 2.A (DM-W341)', 9932, true),
(9933, 'audit_event_type', 'Event: SDR RFI or access updated', 'SDR RFI raised/closed or occupied-site access confirmed (22-ch2)', 9933, true),
(9934, 'audit_event_type', 'Event: design deliverable submitted or reviewed', 'SDR or clubbed 3D+GFC+BOQ uploaded, returned, escalated, or accepted', 9934, true),
(9935, 'audit_event_type', 'Event: Design Pack released or reviewed', 'Design Pack version released, issue raised, or accepted by PM', 9935, true),
(9936, 'audit_event_type', 'Event: design deviation submitted or decided', '2.8 design deviation assessed, reviewed, approved, or refused', 9936, true),
(9937, 'audit_event_type', 'Event: vendor allocation proposed or confirmed', 'Store package vendor proposed by PM or confirmed by Project Head', 9937, true),
(9938, 'audit_event_type', 'Event: advance PI or discrepancy updated', 'GC/package advance PI checked, discrepancy flagged/resolved, or paid', 9938, true),
(9939, 'audit_event_type', 'Event: store BOQ priced or estimate decided', 'BOQ lines priced, exception note saved, or capex estimate decided', 9939, true),
(9940, 'audit_event_type', 'Event: uploaded PO confirmed, cancelled, or instructed', 'External PO Excel confirmed, cancelled with reason, or site instruction logged', 9940, true),
(9941, 'audit_event_type', 'Event: revision point raised or answered', 'Inline revision_point write (DM-W32, 21-ch1 §12.2)', 9941, true),
(9950, 'audit_event_type', 'Event: construction schedule seeded', 'InfraLead 16-day 39-activity schedule and 5 quality stages created (DM-W433)', 9950, true),
(9951, 'audit_event_type', 'Event: daily update submitted, returned, or confirmed', 'Daily progress update received, missed at 22:00 IST, returned, or confirmed', 9951, true),
(9952, 'audit_event_type', 'Event: PM daily direction recorded', 'Append-only PM site direction saved on daily update (24-ch4)', 9952, true),
(9953, 'audit_event_type', 'Event: quality stage signed or retest logged', 'Quality hold point signed off or retest correction logged (24-ch4)', 9953, true),
(9954, 'audit_event_type', 'Event: delay claim submitted or decided', 'Vendor delay claim submitted, returned, approved, or rejected by PM', 9954, true),
(9955, 'audit_event_type', 'Event: takeover checklist submitted', '5.1 Admin or 5.2 Retail takeover checklist run submitted', 9955, true),
(9956, 'audit_event_type', 'Event: snag raised, verified, rectified, or closed', 'Takeover snag lifecycle update (place 50)', 9956, true),
(9957, 'audit_event_type', 'Event: walkthrough captured or virtually signed off', '5.3/5.4 walkthrough video/photos uploaded, checked, or 5.5 signed off', 9957, true),
(9958, 'audit_event_type', 'Event: go-live decision or recovery action updated', 'City Head Fit/Unfit/Live decision or unfit recovery action updated', 9958, true),
(9960, 'audit_event_type', 'Event: licence or compliance gap updated', 'Statutory licence applied/received/refused/resolved or gap flag updated', 9960, true),
(9961, 'audit_event_type', 'Event: final bill uploaded, ratified, or paid', 'Ch 6 Final Bill & JMR checked, over-PO approved, ratified, paid, or NDC verified', 9961, true),
(9962, 'audit_event_type', 'Event: retention held or released', 'Vendor retention created, placed on defect hold, or released', 9962, true),
(9963, 'audit_event_type', 'Event: handover dossier submitted or FM signed', 'Ch 6 handover dossier slot uploaded, returned, or custody transferred to FM', 9963, true),
(9964, 'audit_event_type', 'Event: asset created, changed, or verified', 'Store asset registered, transfer/disposal decided, tag printed, or QR verified', 9964, true),
(9965, 'audit_event_type', 'Event: FM 30-day visit scheduled, delegated, or reviewed', 'Ch 7 FM visit lifecycle or Store Manager delegation updated', 9965, true),
(9966, 'audit_event_type', 'Event: FM action item raised or closed', 'Ch 7 repair action logged, fix recorded, reopened, or closed by Central FM', 9966, true),
(9967, 'audit_event_type', 'Event: periodic upkeep event or dispute updated', 'Ch 7 paint/deep-clean/pest event completed or disputed', 9967, true),
(9968, 'audit_event_type', 'Event: upkeep service reminder completed', 'Ch 7 preventive AC/UPS/QR service completion logged', 9968, true),
(9970, 'audit_event_type', 'Event: asset modification requested, decided, or completed', 'Ch 7 live-store modification lifecycle (place 73)', 9970, true),
(9971, 'audit_event_type', 'Event: score challenge raised or decided', 'Agency/vendor score challenge opened, upheld, or overturned (place 24)', 9971, true),
(9972, 'audit_event_type', 'Event: assignment transfer requested or decided', 'Staff/PM assignment transfer lifecycle (place 75)', 9972, true),
(9973, 'audit_event_type', 'Event: Design Rule Book updated or exception granted', 'Design Rule Book row added, proposal decided, or exception recorded', 9973, true),
(9974, 'audit_event_type', 'Event: HR/Legal memo or file policy saved', 'Settings HR/Legal review memo, work-category map, or file policy versioned', 9974, true),
(9975, 'audit_event_type', 'Event: PM measures notice acknowledged', 'Append-only PM acknowledgement of watched measures notice (20-shared)', 9975, true),
(9976, 'audit_event_type', 'Event: task handover offered or decided', 'Post-takeover open task offered, accepted, or declined (place 82)', 9976, true),
(9977, 'audit_event_type', 'Event: notification outbox replayed', 'Tool admin replayed dead-lettered outbox row 8440 -> 8410', 9977, true),
(9978, 'audit_event_type', 'Event: AI run logged or budget paused', 'Bedrock invocation recorded or $50 hard stop triggered (place 89)', 9978, true),
(9979, 'audit_event_type', 'Event: user change request raised or decided', 'Reporting manager user change request opened or fulfilled by Tool admin', 9979, true),
(9980, 'audit_event_type', 'Event: pack reader request raised or decided', 'Programme pack reader join/leave request opened or decided (place 78)', 9980, true),
(9981, 'audit_event_type', 'Event: MIS pack snapshot generated', 'Weekly Monday or 1st-of-month executive pack archived (R2)', 9981, true),
(9982, 'audit_event_type', 'Event: store review or lesson captured', 'Post-closure store review, lesson learnt, or lesson comment saved (R2)', 9982, true),
(9983, 'audit_event_type', 'Event: Kaizen suggestion decided or applied', 'Continuous improvement proposal accepted into master_version or declined (R3)', 9983, true),
(9984, 'audit_event_type', 'Event: PII erased per HR/Legal directive', 'Mutable PII fields scrubbed on app_user/store preserving append-only logs (E19)', 9984, true),
(9985, 'audit_event_type', 'Event: historical store or PO carryover imported', 'H16 live-store or DM-W295 carryover import batch recorded', 9985, true),
(9986, 'audit_event_type', 'Event: offline mutation batch synced', 'Mobile offline batch replayed with idempotency key (16-api)', 9986, true),
(9987, 'audit_event_type', 'Event: report exported', 'Scoped CSV report export downloaded from a report screen (zero PII in delta_json; 29-reports M80, non-colliding slot)', 9987, true),
(9990, 'audit_event_type', 'Event: store cancelled pre-live (1008)', 'Retail Head cancelled pre-live store with reason', 9990, true),
(9991, 'audit_event_type', 'Event: live store closed (1009)', 'Retail Head closed live store with reason and opened asset task', 9991, true),
(9992, 'audit_event_type', 'Event: out-of-office delegation active', 'Actor OOO window set or escalated to reporting manager', 9992, true),
(9993, 'audit_event_type', 'Event: session revoked or trusted device cleared', 'Session revoked by user, Tool admin, or automatic removal trigger', 9993, true),
(9994, 'audit_event_type', 'Event: rate limit or auth failure logged', 'Repeated failed OTP or login attempt recorded on auth_rate_limit', 9994, true),
(9995, 'audit_event_type', 'Event: worker deadman heartbeat recovered', 'Scheduled worker job recovered from failed run', 9995, true);


-- =============================================================================
-- SECTION 15B: SEED DATA — delay_reason & state_transition (ALL 54 MACHINES)
-- =============================================================================

-- Delay reasons (10 causes from DM-W394; lead, 26 Nov)
INSERT INTO delay_reason (code, whose_delay_code, note_required) VALUES
(9201, 9791, false),
(9202, 9791, false),
(9203, 9791, false),
(9204, 9792, false),
(9205, 9792, false),
(9206, 9792, false),
(9207, 9792, false),
(9208, 9792, false),
(9209, 9792, false),
(9210, 9793, true);

-- Complete executable state_transition table across all 54 state machines (E12).
-- from_code = 0 represents row creation. Place 85 (PO pool), retired 6104 / 9112,
-- and parked R1 4302 have zero transitions.
INSERT INTO state_transition (from_code, to_code, guard_key, allowed_role_codes) VALUES
-- Place 10: store (DM-W420, DM-W438, 21-ch1)
(0,    1001, NULL,                                      '{9001,9004,9005,9023}'),
(0,    1005, 'historical_live_store_import',            '{9003,9016,9023}'),
(1001, 1002, 'tdd_part_a_submitted',                    '{9001,9004,9005}'),
(1002, 1003, 'tdd_part_b_submitted',                    '{9002}'),
(1003, 1004, 'part_c_cycle_opened',                     '{9002,9023}'),
(1004, 1005, 'all_part_c_turns_approved_or_overruled',  '{9003,9004,9005,9015,9016,9023}'),
(1005, 1004, 'm1_suspended_by_withdrawal_or_edit',      '{9005}'),
(1002, 1006, 'property_rejected_with_reason',           '{9001,9003,9004,9005,9016}'),
(1003, 1006, 'property_rejected_with_reason',           '{9001,9003,9004,9005,9016}'),
(1004, 1006, 'property_rejected_with_reason',           '{9001,9003,9004,9005,9015,9016,9023}'),
(1005, 1006, 'vp_shortfall_drop',                       '{9016,9024}'),
(1006, 1004, 'tdd_resubmit_after_rejection',            '{9001,9002,9005}'),
(1006, 1005, 'all_part_c_turns_approved_or_overruled',  '{9005}'),
(1001, 1007, 'hard_blocker_open',                       '{9001,9002,9003,9004,9005,9023}'),
(1002, 1007, 'hard_blocker_open',                       '{9001,9002,9003,9004,9005,9023}'),
(1003, 1007, 'hard_blocker_open',                       '{9001,9002,9003,9004,9005,9023}'),
(1004, 1007, 'hard_blocker_open',                       '{9001,9002,9003,9004,9005,9023}'),
(1005, 1007, 'hard_blocker_open',                       '{9001,9002,9003,9004,9005,9023}'),
(1006, 1007, 'hard_blocker_open',                       '{9002,9003}'),
(1007, 1001, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1007, 1002, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1007, 1003, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1007, 1004, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1007, 1005, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1007, 1006, 'resume_to_prior_state',                   '{9003,9005,9023}'),
(1001, 1008, 'retail_head_with_reason',                 '{9005}'),
(1002, 1008, 'retail_head_with_reason',                 '{9005}'),
(1003, 1008, 'retail_head_with_reason',                 '{9005}'),
(1004, 1008, 'retail_head_with_reason',                 '{9005}'),
(1005, 1008, 'retail_head_with_reason',                 '{9005}'),
(1007, 1008, 'retail_head_with_reason',                 '{9005}'),
(1005, 1009, 'retail_head_with_reason_live_store',      '{9005}'),
(1008, 1001, 'retail_head_undo_within_1_day',           '{9005}'),
(1008, 1002, 'retail_head_undo_within_1_day',           '{9005}'),
(1008, 1003, 'retail_head_undo_within_1_day',           '{9005}'),
(1008, 1004, 'retail_head_undo_within_1_day',           '{9005}'),
(1008, 1005, 'retail_head_undo_within_1_day',           '{9005}'),
(1008, 1007, 'retail_head_undo_within_1_day',           '{9005}'),
(1009, 1005, 'retail_head_undo_within_1_day',           '{9005}'),

-- Place 11: approval_turn (decided turns freeze via trigger; partial reopen opens round_no + 1, DM-W26, 21-ch1)
(0,    1101, NULL,                                      '{9002,9003,9004,9005,9006,9008,9012,9013,9014,9023}'),
(1101, 1102, 'assigned_approver_or_ooo_manager',        '{9003,9004,9005,9006,9009,9013,9015,9016,9017,9024}'),
(1101, 1103, 'requires_revision_point',                 '{9003,9004,9005,9006,9009,9013,9015,9016,9017,9024}'),
(1101, 1104, 'retail_head_overrule_with_justification', '{9005}'),
(1101, 1105, 'requires_written_justification',          '{9003,9004,9005,9006,9009,9013,9015,9016,9017,9024}'),
(1102, 1101, 'reopened_by_affected_part_change',        '{9001,9002,9023}'),
(1103, 1104, 'retail_head_overrule_with_justification', '{9005}'),
(1105, 1104, 'retail_head_overrule_with_justification', '{9005}'),

-- Place 12: agreement_record (append-only versions; transitions insert version_no + 1, 21-ch1)
(0,    1201, NULL,                                      '{9001,9004,9005}'),
(0,    1202, 'signed_pdf_and_handover_date',            '{9001,9004,9005}'),
(1201, 1202, 'signed_pdf_and_handover_date',            '{9001,9004,9005}'),
(1202, 1201, 'finance_returns_wrong_signed_record',     '{9010}'),

-- Place 13: handover_condition (21-ch1)
(0,    1301, NULL,                                      '{9002}'),
(1301, 1302, NULL,                                      '{9001,9004,9005}'),
(1301, 1303, NULL,                                      '{9002}'),
(1302, 1303, NULL,                                      '{9002}'),
(1302, 1304, NULL,                                      '{9002}'),
(1303, 1304, NULL,                                      '{9002}'),
(1304, 1303, 'shortfall_resolved_or_verified',          '{9002}'),

-- Place 14: site_handover_claim (decided row freezes; re-claim inserts claim_no + 1)
(0,    1401, NULL,                                      '{9001,9004,9005}'),
(1401, 1402, 'assigned_pm_with_camera_photos_and_conditions', '{9002}'),
(1401, 1403, 'assigned_pm_with_reason_site_not_handed_over',  '{9002}'),

-- Place 15: hard_blocker (DM-W305, 21-ch1 OQ #4)
(0,    1510, NULL,                                      '{9001,9002,9003,9004,9005}'),
(1510, 1520, 'deviation_cycle_approved',                '{9003,9005,9023}'),
(1510, 1530, 'removal_evidence_attached',               '{9002}'),
(1530, 1510, 'head_rejects_removal_evidence',           '{9003,9005}'),
(1530, 1540, 'head_accepts_evidence',                   '{9003,9005}'),
(1520, 1540, 'head_accepts_evidence',                   '{9003,9005}'),

-- Place 20: design_deliverable (DM-W351, DM-W371, DM-W440, 22-ch2 M20)
(0,    2001, 'm2_reached',                                  '{9006,9023}'),
(0,    2002, 'deliverable_file_uploaded_no_cross_store_boq','{9002,9006,9018}'),
(2001, 2002, 'deliverable_file_uploaded_no_cross_store_boq','{9002,9006,9018}'),
(2002, 2003, 'retail_coord_returns_with_rules',             '{9002,9006}'),
(2002, 2004, 'retail_coord_approves_with_store_id',         '{9006}'),
(2002, 2006, 'pm_acknowledges_sdr_no_open_rfi',             '{9002}'),
(2003, 2002, 'agency_resubmits_all_points_replied',         '{9018,9006}'),
(2003, 2005, 'escalated_after_two_revisions',               '{9006,9023}'),
(2005, 2003, 'proj_head_direction_to_agency',               '{9003}'),
(2005, 2002, 'proj_head_direction_to_retail_coord',         '{9003}'),
(2004, 2003, 'retail_coord_returns_pack_discrepancy',       '{9006}'),

-- Place 21: po_advance_pi (DM-W431, DM-W432, 22-ch2)
(0,    2101, 'gc_cap_or_uploaded_po_valid',                 '{9002,9008}'),
(2101, 2102, 'pi_parsed_and_confirmed',                     '{9002,9008,9019}'),
(2101, 2104, 'finance_confirmed_zero_advance',              '{9010}'),
(2102, 2105, 'requires_discrepancy_note',                   '{9002,9008,9010}'),
(2105, 2102, 'revised_pi_parsed_and_confirmed',             '{9002,9008,9019}'),
(2102, 2103, 'pm_or_finance_passes_pi_to_finance_tracker',  '{9002,9010}'),
(2102, 2104, 'finance_records_earlier_or_zero_advance',     '{9010}'),
(2103, 2104, 'finance_tracker_utr_synced',                  '{9010,9023}'),

-- Place 22: design_pack (DM-W369, DM-W441, 22-ch2)
(0,    2201, 'all_three_deliverables_2004',                 '{9006,9023}'),
(2201, 2202, 'pack_has_all_required_files',                 '{9006}'),
(2202, 2203, 'pm_raises_pack_issue',                        '{9002}'),
(2202, 2204, 'pm_accepts_released_pack_no_open_issues',     '{9002}'),
(2203, 2202, 'retail_coord_clears_pack_issues',             '{9006}'),

-- Place 23: design_deviation (22-ch2, DM-W9)
(0,    2310, NULL,                                          '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9016,9018,9019,9021,9024}'),
(2310, 2320, 'pm_attaches_deviation_impacts',               '{9002}'),
(2320, 2330, 'proj_head_requests_cost_days_correction',     '{9003,9006}'),
(2320, 2340, 'both_deviation_turns_approved_same_version',  '{9003,9006,9023}'),
(2320, 2350, 'retail_coord_refuses_design',                 '{9003,9006}'),
(2330, 2310, 'requester_resubmits_with_impact_change',      '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9016,9018,9019,9021,9024}'),
(2330, 2320, 'requester_resubmits_same_impacts_reopens_both','{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9016,9018,9019,9021,9024}'),
(2340, 2360, 'superseded_by_approved_newer_version',        '{9003,9006,9023}'),

-- Place 24: score_challenge (22-ch2, DM-W259, DM-W422)
(0,    2410, NULL,                                          '{9018,9019}'),
(2410, 2420, 'proj_head_decides_challenge',                 '{9003}'),
(2410, 2430, 'proj_head_decides_challenge',                 '{9003}'),

-- Place 25: design_pack_issue (22-ch2)
(0,    2510, NULL,                                          '{9002}'),
(2510, 2520, NULL,                                          '{9006}'),
(2510, 2530, NULL,                                          '{9006}'),
(2520, 2530, NULL,                                          '{9006}'),
(2530, 2540, NULL,                                          '{9006,9023}'),

-- Place 26: sdr_rfi (22-ch2 M20, DM-W371)
(0,    2610, NULL,                                          '{9002,9006}'),
(2610, 2620, NULL,                                          '{9002,9006,9018}'),
(2620, 2630, 'pm_acknowledges_sdr_no_open_rfi',             '{9002}'),

-- Place 27: sdr_access_request (22-ch2, DM-W377)
(0,    2710, NULL,                                          '{9018,9006}'),
(2710, 2720, NULL,                                          '{9002}'),

-- Place 28: advance_discrepancy (22-ch2, DM-W49)
(0,    2810, NULL,                                          '{9002,9008,9010,9019}'),
(2810, 2820, NULL,                                          '{9010}'),

-- Place 29: vendor_allocation.proposal_status_code (E1a fix from 22-ch2)
(0,    2910, NULL,                                          '{9002}'),
(0,    2920, NULL,                                          '{9003,9008,9009}'),
(2910, 2920, 'proj_head_confirms_vendor_allocation',        '{9003}'),

-- Place 30: store_estimate (DM-W428, 23-ch3)
(0,    3001, 'boq_lines_priced_and_no_rc_cleared',          '{9002,9008}'),
(3001, 3002, 'estimate_all_lines_priced_and_not_frozen',    '{9002,9008}'),
(3002, 3003, 'capex_approver_matches_threshold_and_not_frozen','{9016,9017,9023}'),
(3002, 3001, 'capex_return_has_revision_points',            '{9016,9017}'),
(3002, 3004, 'requires_revision_point',                     '{9016,9017}'),
(3002, 3005, 'requires_written_justification',              '{9016,9017}'),
(3004, 3002, 'all_revision_points_replied',                 '{9002,9008}'),

-- Place 31: uploaded_po (DM-W428, DM-W430, 23-ch3)
(0,    3101, 'store_estimate_3003_or_upkeep',               '{9002,9008,9012,9013,9023}'),
(0,    3102, 'carryover_or_direct_po_upload_confirmed',     '{9002,9008,9009,9010,9023}'),
(3101, 3102, 'po_excel_parsed_and_confirmed',               '{9002,9008,9009,9010}'),
(3102, 3103, 'advance_paid_zero_or_ch2_credited',           '{9010,9023}'),
(3101, 3104, 'procurement_cancel_with_reason',              '{9008,9009,9016}'),
(3102, 3104, 'procurement_cancel_with_reason',              '{9008,9009,9016}'),
(3103, 3104, 'procurement_cancel_with_reason',              '{9008,9009,9016}'),

-- Place 32: po_site_instruction (23-ch3, DM-W199, DM-W234)
(0,    3210, NULL,                                          '{9002}'),
(0,    3220, NULL,                                          '{9002}'),
(3220, 3230, 'proj_head_approves_extra_work',               '{9003}'),

-- Place 40: schedule_activity (DM-W433, 24-ch4)
(0,    4001, 'ch4_entry_gate_cleared',                      '{9002,9023}'),
(4001, 4002, 'daily_report_has_photo_proof',                '{9002,9019,9021}'),
(4001, 4003, 'daily_report_has_photo_proof',                '{9002,9019,9021}'),
(4001, 4004, 'daily_report_has_photo_proof',                '{9002,9019,9021,9023}'),
(4002, 4003, 'daily_report_has_photo_proof',                '{9002,9019,9021}'),
(4002, 4004, 'daily_report_has_photo_proof',                '{9002,9019,9021,9023}'),
(4004, 4002, 'daily_report_has_photo_proof',                '{9002,9019,9021,9023}'),
(4004, 4003, 'daily_report_has_photo_proof',                '{9002,9019,9021}'),
(4003, 4002, 'pm_invalidated_done_on_return',               '{9002}'),
(4003, 4004, 'pm_invalidated_done_on_return',               '{9002}'),

-- Place 42: quality_stage (model.json + DM-W433, 24-ch4: 4201 Locked -> 4202 Open -> 4203 Signed)
(0,    4201, 'ch4_stage_bootstrap',                         '{9002,9023}'),
(0,    4202, 'ch4_stage1_open_on_day1',                     '{9002,9023}'),
(4201, 4202, 'prior_quality_stage_signed',                  '{9002,9019,9021,9023}'),
(4202, 4203, 'all_quality_checks_and_signers_complete',     '{9002,9019,9021}'),

-- Place 43: delay_claim (model.json + DM-W129, DM-W306, DM-W402, 24-ch4; 4302 parked R1)
(0,    4301, 'delay_post_miss_valid_reason',                '{9002,9019,9021}'),
(4301, 4303, 'pm_online_delay_decision',                    '{9002}'),
(4301, 4304, 'pm_online_delay_reject_with_reason',          '{9002}'),
(4301, 4310, 'pm_return_has_revision_points',               '{9002}'),
(4310, 4301, 'all_revision_points_answered',                '{9019,9021}'),

-- Place 44: daily_update (DM-W11, DM-W19, 24-ch4; worker role fixed to 9023)
(0,    4401, 'daily_update_due_row',                        '{9002,9019,9021,9023}'),
(0,    4402, 'daily_report_complete_and_scoped',            '{9019,9021}'),
(0,    4403, 'pm_own_daily_report_complete',                '{9002}'),
(0,    4404, 'worker_cutoff_2200_ist',                      '{9023}'),
(4401, 4402, 'daily_report_complete_and_scoped',            '{9019,9021}'),
(4401, 4403, 'pm_own_daily_report_complete',                '{9002}'),
(4401, 4404, 'worker_cutoff_2200_ist',                      '{9023}'),
(4404, 4402, 'late_daily_report_preserves_late_flag',       '{9019,9021}'),
(4404, 4403, 'pm_own_late_report_preserves_late_flag',      '{9002}'),
(4402, 4403, 'pm_online_confirm_reviewed',                  '{9002}'),
(4402, 4410, 'pm_return_has_revision_points',               '{9002}'),
(4410, 4402, 'all_revision_points_answered',                '{9019,9021}'),

-- Place 45: quality_check_correction (24-ch4)
(0,    4510, 'quality_check_marked_not_ok',                 '{9002}'),
(4510, 4520, 'vendor_fix_recorded',                         '{9019,9021}'),
(4510, 4530, 'pm_retest_passed_fresh_photo',                '{9002}'),
(4510, 4540, 'pm_retest_failed_fresh_photo',                '{9002}'),
(4520, 4530, 'pm_retest_passed_fresh_photo',                '{9002}'),
(4520, 4540, 'pm_retest_failed_fresh_photo',                '{9002}'),
(4540, 4520, 'vendor_fix_recorded',                         '{9019,9021}'),
(4540, 4530, 'pm_retest_passed_fresh_photo',                '{9002}'),
(4540, 4540, 'pm_retest_failed_fresh_photo',                '{9002}'),

-- Place 50: snag (model.json + DM-W13, DM-W38, DM-W131, DM-W320, DM-W437, 25-ch5 M52; only raisers 9007/9012 raise/resubmit; never 9025)
(0,    5001, 'ch5_snag_raise',                              '{9007,9012}'),
(5001, 5004, 'ch5_snag_pm_verify',                          '{9002}'),
(5001, 5006, 'ch5_snag_pm_return',                          '{9002}'),
(5006, 5001, 'ch5_snag_raiser_resubmit',                    '{9007,9012}'),
(5004, 5002, 'ch5_snag_vendor_rectify',                     '{9019,9021}'),
(5002, 5005, 'ch5_snag_pm_confirm_fix',                     '{9002}'),
(5002, 5004, 'ch5_snag_pm_request_revision',                '{9002}'),
(5005, 5003, 'ch5_snag_raiser_close',                       '{9004,9005,9006,9007,9012,9013,9014}'),
(5005, 5004, 'ch5_snag_raiser_dispute',                     '{9004,9005,9006,9007,9012,9013,9014}'),
(5003, 5001, 'ch5_snag_pm_reopen',                          '{9002}'),

-- Place 51: go_live_record (append-only decision rows; DM-W13, DM-W382, DM-W398, DM-W449, 25-ch5 M52)
-- DM-W449: Early-Unfit shortcut dropped. Both Fit (5102/5104) and Unfit (5103) at 5.6 require Admin takeover (5.1),
-- Retail takeover (5.2), physical walkthrough (5.3), and virtual sign-off (5.5, 5340) complete first.
-- City Head (9004) decides Fit/Unfit/Live; worker (9023) promotes 5102->5104 on go_live_date; never Retail Head (9005).
(0,    5101, 'takeovers_walkthrough_and_vsignoff_complete', '{9002,9004,9023}'),
(0,    5102, 'ch5_golive_fit',                              '{9004}'),
(0,    5103, 'ch5_golive_unfit',                            '{9004}'),
(0,    5104, 'ch5_golive_fit',                              '{9004}'),
(5101, 5102, 'ch5_golive_fit',                              '{9004}'),
(5101, 5103, 'ch5_golive_unfit',                            '{9004}'),
(5101, 5104, 'ch5_golive_fit',                              '{9004}'),
(5103, 5102, 'ch5_golive_fit',                              '{9004}'),
(5103, 5103, 'ch5_golive_unfit',                            '{9004}'),
(5103, 5104, 'ch5_golive_fit',                              '{9004}'),
(5102, 5104, 'ch5_golive_fit',                              '{9004,9023}'),

-- Place 52: licence_record (DM-W330, DM-W398, DM-W399, 25-ch5 M52; Central FM 9013 only)
(0,    5201, 'ch5_licence_create',                          '{9013}'),
(0,    5202, 'ch5_licence_create',                          '{9013}'),
(5201, 5202, 'ch5_licence_receive',                         '{9013}'),
(5201, 5203, 'ch5_licence_refuse',                          '{9013}'),
(5202, 5203, 'ch5_licence_refuse',                          '{9013}'),
(5203, 5204, 'ch5_licence_resolve',                         '{9013}'),

-- Place 53: walkthrough_capture (25-ch5)
(0,    5310, NULL,                                          '{9002}'),
(5310, 5320, 'ch5_walkthrough_complete',                    '{9002}'),
(5320, 5330, 'ch5_vsignoff_return',                         '{9003,9006,9016}'),
(5330, 5320, 'ch5_walkthrough_resubmit',                    '{9002}'),
(5320, 5340, 'ch5_vsignoff_all_approved',                   '{9003,9006,9016,9023}'),

-- Place 54: walkthrough_photo_pair (25-ch5 M52; includes 5420->5460/5470 manual path under $50 AI cap DM-W436)
(0,    5410, NULL,                                          '{9002,9023}'),
(5410, 5420, NULL,                                          '{9002}'),
(5420, 5430, 'ch5_design_check_ai_result',                  '{9002,9023}'),
(5420, 5440, 'ch5_design_check_ai_result',                  '{9002,9023}'),
(5420, 5450, 'ch5_design_check_ai_result',                  '{9002,9023}'),
(5420, 5460, 'ch5_design_check_manual',                     '{9002}'),
(5420, 5470, 'ch5_design_check_manual',                     '{9002}'),
(5450, 5420, NULL,                                          '{9002}'),
(5440, 5470, 'ch5_design_check_clear',                      '{9002}'),
(5450, 5460, 'ch5_design_check_manual',                     '{9002}'),
(5450, 5470, 'ch5_design_check_manual',                     '{9002}'),

-- Place 55: unfit_recovery_action (25-ch5)
(0,    5510, NULL,                                          '{9003,9016}'),
(5510, 5520, 'ch5_recovery_ack',                            '{9002,9003,9004,9006,9007,9012,9013,9016}'),
(5510, 5530, 'ch5_recovery_ack',                            '{9002,9003,9004,9006,9007,9012,9013,9016}'),
(5520, 5540, 'ch5_recovery_done',                           '{9002,9003,9004,9006,9007,9012,9013,9016}'),
(5510, 5550, 'ch5_golive_fit',                              '{9004,9023}'),
(5520, 5550, 'ch5_golive_fit',                              '{9004,9023}'),
(5530, 5550, 'ch5_golive_fit',                              '{9004,9023}'),
(5540, 5550, 'ch5_golive_fit',                              '{9004,9023}'),

-- Place 56: compliance_gap_flag (25-ch5)
(0,    5610, NULL,                                          '{9013}'),
(5610, 5620, 'ch5_gap_flag_close',                          '{9013}'),

-- Place 60: final_bill (DM-W14, DM-W431, DM-W434, DM-W450, 26-ch6 M60)
-- DM-W450: Zero pre-payment NDC state or transition. NDC received (6008 / PRD 5-code 6005) is reachable ONLY from Finance Paid (6007 / PRD 5-code 6004).
(0,    6001, 'ch6.bill_upload_allowed',                     '{9002,9019,9021}'),
(6001, 6002, 'ch6.bill_check_started',                      '{9002,9023}'),
(6001, 6003, 'ch6.bill_return_points_present',              '{9002}'),
(6002, 6003, 'ch6.bill_return_points_present',              '{9002}'),
(6003, 6001, 'ch6.bill_revision_replied',                   '{9002,9019,9021}'),
(6001, 6004, 'ch6.bill_ratify_over_po',                     '{9002}'),
(6002, 6004, 'ch6.bill_ratify_over_po',                     '{9002}'),
(6001, 6005, 'ch6.bill_ratify_within_po',                   '{9002}'),
(6002, 6005, 'ch6.bill_ratify_within_po',                   '{9002}'),
(6004, 6005, 'ch6.over_po_both_approved',                   '{9003,9016,9023}'),
(6004, 6003, 'ch6.over_po_returned',                        '{9003,9016}'),
(6005, 6006, 'ch6.bill_pass_to_finance',                    '{9002,9010,9023}'),
(6006, 6007, 'ch6.bill_due_now_cleared',                    '{9010,9015,9023}'),
(6007, 6006, 'ch6.bill_payment_reversed',                   '{9010,9015}'),
(6007, 6008, 'ch6.bill_ndc_verified',                       '{9002,9010,9023}'), -- DM-W450: post-payment NDC only (PRD 6004 -> 6005)

-- Place 61: handover_document (DM-W434, 26-ch6 M60: 6104 Auto-transferred RETIRED; explicit City FM 9012 sign-off only)
(0,    6101, 'ch6.handover_after_golive',                   '{9002,9023}'),
(6101, 6102, 'ch6.handover_submit_ready',                   '{9002}'),
(6102, 6101, 'ch6.handover_return_points_present',          '{9012}'),
(6102, 6103, 'ch6.handover_fm_sign',                        '{9012}'),

-- Place 62: asset (DM-W344, DM-W372, 26-ch6)
(0,    6201, 'ch6.asset_create_owner',                      '{9002,9012,9013,9023}'),
(6201, 6202, 'ch6.asset_transfer_proof_complete',           '{9012,9013}'),
(6201, 6203, 'ch6.asset_disposal_proof_complete',           '{9012,9013}'),

-- Place 63: retention_record (md_41, 26-ch6)
(0,    6301, 'ch6.retention_created_on_ratify',             '{9002,9003,9010,9016,9023}'),
(6301, 6302, 'ch6.retention_due_date_reached',              '{9002,9010,9023}'),
(6301, 6303, 'ch6.retention_hold_reason_present',           '{9002,9010,9012,9013}'),
(6302, 6303, 'ch6.retention_hold_reason_present',           '{9002,9010,9012,9013}'),
(6303, 6302, 'ch6.retention_hold_lifted',                   '{9002,9010,9012,9013}'),
(6301, 6304, 'ch6.retention_fully_released',                '{9010,9015,9023}'),
(6302, 6304, 'ch6.retention_fully_released',                '{9010,9015,9023}'),
(6303, 6304, 'ch6.retention_fully_released',                '{9010,9015,9023}'),

-- Place 64: asset_change_request (26-ch6)
(0,    6410, 'ch6.asset_change_requested',                  '{9012,9013}'),
(6410, 6420, 'ch6.asset_change_approved',                   '{9003}'),
(6410, 6430, 'ch6.asset_change_returned',                   '{9003}'),
(6430, 6410, 'ch6.asset_change_resubmitted',                '{9012,9013}'),
(6420, 6440, 'ch6.asset_proof_exception',                   '{9012,9013}'),
(6440, 6420, 'ch6.asset_exception_returned',                '{9013}'),
(6420, 6450, 'ch6.asset_change_completed',                  '{9012,9013}'),
(6440, 6450, 'ch6.asset_change_completed',                  '{9013}'),
(6410, 6460, 'ch6.asset_change_withdrawn',                  '{9012,9013}'),
(6430, 6460, 'ch6.asset_change_withdrawn',                  '{9012,9013}'),

-- Place 65: asset_verification_round (26-ch6)
(0,    6510, 'ch6.verification_opened',                     '{9002,9012,9023}'),
(6510, 6520, 'ch6.verification_zero_variance',              '{9012}'),
(6510, 6530, 'ch6.verification_incomplete_decl',            '{9012}'),
(6530, 6540, 'ch6.verification_variance_closed',            '{9013}'),

-- Place 66: handover_supplier_slot (26-ch6)
(0,    6610, NULL,                                          '{9002}'),
(6610, 6620, 'ch6.handover_slot_uploaded',                  '{9002,9018,9019,9021}'),
(6630, 6620, 'ch6.handover_slot_uploaded',                  '{9002,9018,9019,9021}'),
(6620, 6630, 'ch6.handover_slot_returned',                  '{9002}'),
(6610, 6640, 'ch6.handover_slot_na',                        '{9002}'),

-- Place 70: fm_visit (model.json + DM-W5, DM-W68, DM-W191, DM-W345, 27-ch7 M70; worker-only transitions restricted to 9023)
(0,    7001, 'ch7_store_live_has_golive',                   '{9023}'),
(7001, 7002, 'ch7_visit_complete_and_authorised',           '{9012,9014}'),
(7003, 7002, 'ch7_visit_complete_and_authorised',           '{9012,9014}'),
(7001, 7003, 'ch7_visit_past_midnight_ist',                 '{9023}'),
(7001, 7004, 'ch7_visit_delegated_before_due',              '{9014}'),
(7004, 7001, 'ch7_visit_new_time_valid',                    '{9012}'),
(7004, 7003, 'ch7_visit_reschedule_missed',                 '{9023}'),
(7001, 7005, 'ch7_store_closed_past_undo',                  '{9023}'),
(7003, 7005, 'ch7_store_closed_past_undo',                  '{9023}'),
(7004, 7005, 'ch7_store_closed_past_undo',                  '{9023}'),

-- Place 71: fm_action_item (model.json + DM-W17, DM-W231, DM-W437, 27-ch7 OQ #3; never opening_team 9025)
(0,    7101, 'ch7_action_has_photographed_source',          '{9012,9013,9014}'),
(7101, 7103, 'ch7_action_proof_and_executor_ok',            '{9012,9014,9021}'),
(7104, 7103, 'ch7_action_proof_and_executor_ok',            '{9012,9014,9021}'),
(7103, 7105, 'ch7_action_sm_assigned_to_store',             '{9014}'),
(7103, 7101, 'ch7_action_refuse_has_reason',                '{9013,9014}'),
(7105, 7102, 'ch7_action_evidence_reviewed',                '{9013}'),
(7103, 7102, 'ch7_action_no_store_mgr_assigned',            '{9013}'),
(7105, 7101, 'ch7_action_return_has_reason',                '{9013}'),
(7102, 7104, 'ch7_action_reopen_has_reason',                '{9013,9014}'),

-- Place 72: upkeep_event & upkeep_reminder (model.json + DM-W328, 27-ch7 M70; worker-only transitions restricted to 9023)
(0,    7201, 'ch7_store_live_has_golive',                   '{9023}'),
(7201, 7202, 'ch7_event_or_service_complete',               '{9012}'),
(7201, 7203, 'ch7_store_closed_past_undo',                  '{9023}'),

-- Place 73: asset_modification (27-ch7 M70 + M74; DM-W437: never opening_team 9025)
(0,    7310, 'ch7_mod_store_live_verified',                 '{9012,9013,9014}'),
(7310, 7320, 'ch7_mod_estimate_valid',                      '{9002}'),
(7330, 7320, 'ch7_mod_all_points_answered',                 '{9002,9012,9013,9014}'),
(7320, 7330, 'ch7_mod_return_has_points',                   '{9003,9016,9017}'),
(7320, 7340, 'ch7_mod_scope_and_all_cost_approved',         '{9003,9016,9017,9023}'),
(7340, 7350, 'ch7_mod_one_completion_part_valid',           '{9002,9012,9021}'),
(7340, 7360, 'ch7_mod_proof_and_outcome_complete',          '{9002,9012}'),
(7350, 7360, 'ch7_mod_proof_and_outcome_complete',          '{9002,9012,9021}'),
(7350, 7340, 'ch7_mod_return_execution_has_reason',         '{9013}'),
(7360, 7340, 'ch7_mod_return_execution_has_reason',         '{9013}'),
(7310, 7370, 'ch7_mod_no_commitment_verified',              '{9012,9013,9014}'),
(7320, 7370, 'ch7_mod_no_commitment_verified',              '{9012,9013,9014}'),
(7330, 7370, 'ch7_mod_no_commitment_verified',              '{9012,9013,9014}'),
(7340, 7370, 'ch7_mod_no_commitment_verified',              '{9012,9013,9014}'),
(7310, 7380, 'ch7_mod_commitment_exists_or_uncertain',      '{9012,9013,9014}'),
(7320, 7380, 'ch7_mod_commitment_exists_or_uncertain',      '{9012,9013,9014}'),
(7330, 7380, 'ch7_mod_commitment_exists_or_uncertain',      '{9012,9013,9014}'),
(7340, 7380, 'ch7_mod_commitment_exists_or_uncertain',      '{9012,9013,9014}'),
(7350, 7380, 'ch7_mod_commitment_exists_or_uncertain',      '{9012,9013,9014}'),
(7380, 7390, 'ch7_mod_cancel_approved_by_ph',               '{9003}'),

-- Place 75: pending_assignment_transfer (20-shared)
(0,    7510, NULL,                                          '{9003,9004,9005,9009,9010,9013,9015,9016,9017,9024}'),
(7510, 7520, 'tool_admin_grants_ready',                     '{9020}'),
(7510, 7530, NULL,                                          '{9003,9004,9005,9016,9020}'),

-- Place 76: event_dispute (20-shared; never opening_team 9025 per DM-W437)
(0,    7610, NULL,                                          '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9015,9016,9017,9024}'),
(7610, 7620, 'proj_head_dispute_decision',                  '{9003}'),
(7610, 7630, 'proj_head_dispute_decision',                  '{9003}'),

-- Place 77: design_rule_proposal (20-shared, 28-master)
(0,    7710, 'agency_proposes_design_rule',                 '{9018}'),
(7710, 7720, 'retail_head_decides_rule',                    '{9005}'),
(7710, 7730, 'retail_head_decides_rule',                    '{9005}'),

-- Place 78: pack_reader_request (20-shared, DM-W411; never opening_team 9025 per DM-W437)
(0,    7810, NULL,                                          '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9015,9016,9017,9024}'),
(7810, 7820, 'tool_admin_pack_reader',                      '{9020}'),
(7810, 7830, 'tool_admin_pack_reader',                      '{9020}'),

-- Place 81: kaizen_suggestion (R3)
(0,    8101, NULL,                                          '{9002,9003,9005,9006,9008,9013,9016,9023}'),
(8101, 8102, 'vp_projects_accept_and_apply',                '{9016}'),
(8101, 8103, 'decision_note_required',                      '{9016}'),

-- Place 82: task handover offer (20-shared re-offer after decline; DM-W437 permits 9025 accept/decline)
(0,    8201, 'retail_takeover_open_items_offered',          '{9002,9004,9007,9023}'),
(8201, 8202, 'offered_recipient_accepts',                   '{9014,9025}'),
(8201, 8203, 'offered_recipient_declines',                  '{9014,9025}'),
(8203, 8201, NULL,                                          '{9002,9004,9007,9023}'),

-- Place 83: task (DM-W438 1-day store cancel/close undo; DM-W437: 9025 completes accepted 8202 handed items only — enforced by task_opening_team_guard_trg — never creates tasks)
(0,    8310, NULL,                                          '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9015,9016,9017,9020,9023,9024}'),
(8310, 8320, 'past_task_due_at',                            '{9023}'),
(8310, 8330, 'action_completed',                            '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9015,9016,9017,9018,9019,9020,9021,9023,9024,9025}'),
(8320, 8330, 'action_completed',                            '{9001,9002,9003,9004,9005,9006,9007,9008,9009,9010,9011,9012,9013,9014,9015,9016,9017,9018,9019,9020,9021,9023,9024,9025}'),
(8310, 8340, 'workflow_bypass_or_store_cancel_close',       '{9003,9005,9016,9020,9023}'),
(8320, 8340, 'workflow_bypass_or_store_cancel_close',       '{9003,9005,9016,9020,9023}'),
(8340, 8310, 'store_cancel_or_close_undo',                  '{9005,9023}'),
(8340, 8320, 'store_cancel_or_close_undo',                  '{9005,9023}'),

-- Place 84: notification_outbox
(0,    8410, NULL,                                          '{9023}'),
(8410, 8420, 'channel_delivery_succeeded',                  '{9023}'),
(8410, 8430, 'transient_delivery_error',                    '{9023}'),
(8430, 8420, 'channel_delivery_succeeded',                  '{9023}'),
(8430, 8440, 'retry_budget_exhausted',                      '{9023}'),
(8440, 8410, 'tool_admin_replay',                           '{9020}'),

-- Place 86: user_change_request (DM-W379, DM-W380)
(0,    8610, 'requester_is_reporting_manager',              '{9003,9004,9005,9009,9010,9013,9015,9016,9017,9024}'),
(8610, 8620, 'tool_admin_decision',                         '{9020}'),
(8610, 8630, 'tool_admin_decision',                         '{9020}'),

-- Place 87: parsed_document (DM-W429, DM-W436; 9005 retail_head added per 28-master §5.11)
(0,    8710, NULL,                                          '{9002,9003,9005,9006,9008,9009,9010,9012,9013,9016,9018,9019,9020,9023}'),
(8710, 8720, 'parser_extracted_draft',                      '{9023}'),
(8710, 8740, 'parser_error_or_ai_budget_stop',              '{9023}'),
(8720, 8730, 'human_confirms_parsed_values',                '{9002,9003,9005,9006,9008,9009,9010,9012,9013,9016,9018,9019,9020}'),
(8740, 8710, 'retry_parse_requested',                       '{9002,9003,9005,9006,9008,9009,9010,9012,9013,9016,9018,9019,9020}'),
(8740, 8730, 'human_confirms_manual_values',                '{9002,9003,9005,9006,9008,9009,9010,9012,9013,9016,9018,9019,9020}'),

-- Place 88: finance_tracker_handoff (DM-W431)
(0,    8810, 'pi_verified_or_bill_finance_checked',         '{9002,9010,9023}'),
(8810, 8820, 'finance_connector_accepted',                  '{9010,9023}'),
(8810, 8840, 'finance_connector_error',                     '{9023}'),
(8820, 8830, 'utr_and_paid_on_received',                    '{9010,9023}'),
(8840, 8810, 'finance_or_worker_retry',                     '{9010,9020,9023}'),

-- Place 89: ai_run (append-only outcome log, 15-files, DM-W436)
(0,    8910, 'bedrock_invoke_started',                      '{9023}'),
(0,    8920, 'bedrock_invoke_succeeded',                    '{9023}'),
(0,    8930, 'bedrock_invoke_failed',                       '{9023}'),
(0,    8940, 'bedrock_50_usd_monthly_hard_stop',            '{9023}'),
(0,    8950, 'bedrock_refused_or_invalid_schema',           '{9023}'),
(8910, 8920, 'bedrock_invoke_succeeded',                    '{9023}'),
(8910, 8930, 'bedrock_invoke_failed',                       '{9023}'),
(8910, 8940, 'bedrock_50_usd_monthly_hard_stop',            '{9023}'),
(8910, 8950, 'bedrock_refused_or_invalid_schema',           '{9023}');

-- =============================================================================
-- SECTION 15C: INITIAL SETTINGS SCALAR SEEDS (DM-W451)
-- =============================================================================
-- Seed default periodic QR physical asset verification interval (md_44, keeper 9013 Central FM, 180 calendar days from FM handover sign-off, 26-ch6 M60, 28-master §3.9).
INSERT INTO master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json)
VALUES (
  9735,
  'qr_recheck',
  1,
  9013,
  TIMESTAMPTZ '2026-11-27T00:00:00Z',
  'Initial DM-W451 seed: 180-day periodic QR physical asset verification interval (md_44)',
  '{"qr_verification_interval_days": 180}'::jsonb
);

-- =============================================================================
-- SECTION 15D: CANONICAL SEED DATA — role_policy (ALL ROLES 9001..9025; DM-W459, DM-W460)
-- =============================================================================
-- Replaces hardcoded TypeScript role/scope/commercial/screen/action maps with a
-- DB-driven policy table so renaming, cloning, adjusting, or adding roles needs
-- zero code redeploy (DM-W459). Covers all 23 signed-in human roles + non-login
-- 9022 + system worker 9023 (all 25 seeded 9001..9025 codes). Respects DM-W307
-- (8 commercial roles on s_ch3_budget), DM-W428 (zero s_ml_6), DM-W437 (9025
-- opening_team light role), DM-W454 (9003/9016 only on stakeholder scorecards),
-- and DM-W460 (zone/city/all-India 9005 Retail Head; cluster/store 9014 Store Mgr).
INSERT INTO role_policy (role_code, scope_kind_code, commercial_allowed, settings_keeper, allowed_screens, allowed_actions) VALUES
(9001, 9883, false, false,
  ARRAY['s_assistant','s_board','s_ch1_agreement_status','s_ch1_handover_conditions','s_ch1_site_handover','s_ch1_tdd_a','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_login','s_notifications','s_profile','s_revision','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','revision.reply_resubmit','packs.reader.request','files.upload','ch1.tdd_a.save_submit','ch1.cond.hunting_ack','ch1.cond.clause_exc','ch1.agr.record_signed','ch1.agr.clause_exc','ch1.handover.claim','ch2.dev.request','ch7.event.photo']),
(9002, 9885, true, true,
  ARRAY['s_assignments','s_assistant','s_board','s_ch1_agreement_status','s_ch1_blocker','s_ch1_handover_conditions','s_ch1_org_estimate','s_ch1_site_handover','s_ch1_tdd_b','s_ch1_tdd_c','s_ch2_deviation','s_ch2_pack_review','s_ch2_pi','s_ch2_sdr','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch3_proc_tracker','s_ch4_confirm_updates','s_ch4_delay','s_ch4_dpr','s_ch4_points','s_ch4_quality','s_ch4_schedule','s_ch4_today','s_ch5_design_check','s_ch5_golive','s_ch5_snag','s_ch5_walkthrough','s_ch6_asset_register','s_ch6_bill_check','s_ch6_closure','s_ch6_final_bill','s_ch6_handover_doc','s_ch6_ndc','s_ch7_event','s_ch7_mod_request','s_login','s_ml_13','s_notifications','s_profile','s_rep_documents','s_rep_payments','s_rep_photos','s_rep_timeline','s_review','s_revision','s_settings','s_settings_boq','s_settings_home','s_store','s_tasks','s_x_views_lessons','s_x_views_mis','s_x_views_vendor_agency'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','store.plan.confirm','store.event.dispute','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','assign.agency.save','assign.vendor.save','assign.outside.manage','review.pack_gfc.decide','revision.reply_resubmit','packs.reader.request','lessons.pm_comment','files.upload','parsed_doc.confirm','ch1.tdd_b.save_submit','ch1.tdd_c.pm_correct','ch1.blocker.raise_dev','ch1.blocker.rem_proof','ch1.cond.pm_write','ch1.cond.clause_exc','ch1.agr.clause_exc','ch1.handover.pm_decide','ch1.unmet_est.submit','ch2.sdr.submit','ch2.sdr.ack_access','ch2.gc_pi.request','ch2.gc_pi.upload','ch2.gc_pi.pass_fin','ch2.dev.request','ch2.dev.assess','ch2.pack.review','ch3.est.prepare_submit','ch3.po.pass_reqs','ch3.po.upload_excel','ch3.proc.conflict','ch4.sched.set_day1','ch4.today.submit','ch4.upd.pm_decide','ch4.qual.capture','ch4.qual.sign','ch4.qual.day16_close','ch4.delay.pm_decide','ch5.snag.pm_manage','ch5.walkthrough.sub','ch5.design_chk.clear','ch5.golive.unfit_rep','ch6.bill.upload','ch6.bill.submit','ch6.bill.confirm_parse','ch6.bill.ratify_send','ch6.ndc.upload','ch6.hdoc.pm_submit','ch6.asset.create_tag','ch7.event.photo','ch7.mod.estimate','ch7.mod.execution','settings.boq.save','ml.13.manage']),
(9003, 9881, true, true,
  ARRAY['s_assignments','s_assistant','s_board','s_ch1_blocker','s_ch1_org_estimate','s_ch1_property_new','s_ch1_tdd_c','s_ch2_deviation','s_ch2_render','s_ch2_score','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch4_confirm_updates','s_ch4_delay','s_ch4_dpr','s_ch4_points','s_ch4_quality','s_ch4_schedule','s_ch5_golive','s_ch5_snag','s_ch5_virtual_signoff','s_ch6_asset_register','s_ch6_closure','s_ch6_over_po_approval','s_ch7_event','s_ch7_mod_review','s_login','s_ml_16','s_ml_17','s_ml_2','s_ml_3','s_ml_42','s_ml_43','s_ml_9','s_notifications','s_profile','s_rep_bottlenecks','s_rep_documents','s_rep_payments','s_rep_photos','s_rep_progress','s_rep_risks','s_rep_timeline','s_review','s_settings','s_settings_checklists','s_settings_home','s_settings_money','s_settings_people','s_store','s_tasks','s_users','s_x_views_insights','s_x_views_insights_pm','s_x_views_insights_stakeholder','s_x_views_insights_vendor','s_x_views_lessons','s_x_views_mis','s_x_views_vendor_agency'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','settings.hr_memo.upload','assign.pm.save','assign.departure.transfer','assign.snag_rep.reassign','review.design.direction','packs.reader.request','lessons.closure_review','insights.dispute.decide','files.upload','parsed_doc.confirm','ch1.property.assign_pm','ch1.property.city','ch1.tdd_c.decide','ch1.blocker.raise_dev','ch1.blocker.dev_decide','ch1.blocker.release','ch1.blocker.direction','ch1.unmet_est.direction','ch2.design.direction','ch2.score.decide','ch2.dev.request','ch2.dev.impact_decide','ch3.est.direction','ch4.upd.direction','ch5.snag.direction','ch5.vsignoff.decide','ch5.golive.rec_assign','ch6.over_po.decide','ch6.asset.approve','ch7.event.photo','ch7.mod.scope_decide','settings.checklists.save','settings.money.save','ml.2.manage','ml.3.manage','ml.9.manage','ml.16.manage','ml.17.manage','ml.42.manage','ml.43.manage']),
(9004, 9883, false, false,
  ARRAY['s_assignments','s_assistant','s_board','s_ch1_agreement_status','s_ch1_tdd_c','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_golive','s_ch7_event','s_login','s_notifications','s_profile','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','store.historical.record','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','assign.retail_rep.save','assign.opening_team.save','packs.reader.request','files.upload','ch1.tdd_c.decide','ch1.agr.correct_dates','ch2.dev.request','ch5.golive.decide','ch7.event.photo','settings.geography.save']),
(9005, 9882, false, true,
  ARRAY['s_assistant','s_board','s_ch1_blocker','s_ch1_handover_conditions','s_ch1_org_estimate','s_ch1_site_handover','s_ch1_tdd_c','s_ch2_deviation','s_ch2_storeid','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_login','s_ml_1','s_ml_10','s_ml_21','s_ml_55','s_ml_58','s_notifications','s_profile','s_rep_progress','s_rep_risks','s_settings','s_settings_design','s_settings_home','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','store.lifecycle.cancel','store.lifecycle.close','store.lifecycle.undo','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','settings.design_rule.save','settings.design_rule.exc','packs.reader.request','files.upload','parsed_doc.confirm','ch1.tdd_c.decide','ch1.tdd_c.overrule','ch1.blocker.dev_decide','ch1.blocker.release','ch1.cond.rh_decide','ch1.handover.claim','ch1.handover.rh_goahead','ch1.unmet_est.decide','ch2.dev.request','ch7.event.photo','settings.design.save','ml.1.manage','ml.10.manage','ml.21.manage','ml.55.manage','ml.58.manage','settings.geography.save']),
(9006, 9881, false, true,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_pack','s_ch2_render','s_ch2_storeid','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_virtual_signoff','s_ch7_event','s_login','s_notifications','s_profile','s_review','s_settings_home','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','review.design.decide','packs.reader.request','files.upload','ch2.design.decide','ch2.store_id.confirm','ch2.dev.request','ch2.dev.design_decide','ch2.pack.release','ch5.vsignoff.decide','ch7.event.photo']),
(9007, 9885, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_snag','s_ch5_takeover_retail','s_ch7_event','s_login','s_notifications','s_profile','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','packs.reader.request','files.upload','ch2.dev.request','ch5.takeover_ret.sub','ch5.snag.edit_details','ch5.snag.close','ch7.event.photo']),
(9008, 9881, true, true,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch3_proc_tracker','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch6_retention','s_ch7_event','s_login','s_ml_12','s_ml_15','s_ml_33','s_ml_56','s_notifications','s_profile','s_settings','s_settings_home','s_settings_rates','s_settings_vendors','s_store','s_tasks','s_x_views_mis','s_x_views_vendor_agency'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','packs.reader.request','files.upload','parsed_doc.confirm','ch2.dev.request','ch3.est.price_no_rc','ch3.po.upload_excel','ch3.po.correct','ch3.po.cancel','ch3.po.adv_adjusted','ch3.proc.conflict','ch6.ret.resolve_terms','ch7.event.photo','settings.vendors.save','settings.rates.save','ml.12.manage','ml.15.manage','ml.33.manage','ml.56.manage']),
(9009, 9881, true, true,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_pi','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch3_proc_tracker','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_login','s_notifications','s_profile','s_settings','s_settings_home','s_settings_rates','s_settings_vendors','s_store','s_tasks','s_x_views_mis','s_x_views_procurement','s_x_views_vendor_agency'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','views.proc.cause_fix','packs.reader.request','files.upload','ch2.dev.request','ch7.event.photo','settings.vendors.save','settings.rates.save']),
(9010, 9881, true, true,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_pi','s_ch3_budget','s_ch3_po_metadata','s_ch3_proc_tracker','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch6_closure','s_ch6_company_register','s_ch6_payment','s_ch6_retention','s_ch7_event','s_login','s_notifications','s_profile','s_rep_payments','s_settings','s_settings_home','s_store','s_tasks','s_x_views_asset','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','packs.reader.request','files.upload','parsed_doc.confirm','ch2.gc_pi.fin_record','ch2.dev.request','ch3.po.upload_excel','ch3.po.correct','ch3.po.adv_adjusted','ch3.adv.record','ch3.proc.conflict','ch6.payment.record','ch6.ret.release','ch7.event.photo']),
(9011, 9881, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_compliance','s_ch7_event','s_login','s_notifications','s_profile','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','packs.reader.request','files.upload','parsed_doc.confirm','ch2.dev.request','ch5.comp.section_k','ch7.event.photo']),
(9012, 9883, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_snag','s_ch5_takeover_admin','s_ch6_asset_register','s_ch6_closure','s_ch6_company_register','s_ch6_handover_doc','s_ch7_action','s_ch7_event','s_ch7_mod_request','s_ch7_service','s_ch7_visit_checklist','s_ch7_visit_review','s_login','s_notifications','s_profile','s_rep_documents','s_revision','s_store','s_tasks','s_x_views_asset','s_x_views_fm','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','revision.reply_resubmit','packs.reader.request','files.upload','parsed_doc.confirm','ch2.dev.request','ch5.takeover_adm.sub','ch5.snag.edit_details','ch5.snag.close','ch6.hdoc.fm_sign','ch6.asset.create_tag','ch6.asset.fm_maintain','ch6.asset.req_move','ch7.visit.execute','ch7.visit.delegate','ch7.visit.reschedule','ch7.action.repair','ch7.event.photo','ch7.event.complete','ch7.event.repaint','ch7.service.done','ch7.mod.submit','ch7.mod.execution']),
(9013, 9881, false, true,
  ARRAY['s_assignments','s_assistant','s_board','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_compliance','s_ch6_asset_register','s_ch6_company_register','s_ch7_action','s_ch7_event','s_ch7_mod_request','s_ch7_visit_review','s_login','s_ml_20','s_ml_22','s_ml_23','s_notifications','s_profile','s_rep_documents','s_revision','s_settings','s_settings_home','s_settings_upkeep','s_store','s_tasks','s_x_views_asset','s_x_views_fm','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','assign.city_fm.save','revision.reply_resubmit','packs.reader.request','files.upload','parsed_doc.confirm','ch2.dev.request','ch5.comp.licence','ch6.asset.req_move','ch6.asset.exception','ch7.visit.conflict','ch7.action.executors','ch7.action.fmh_accept','ch7.event.photo','ch7.event.pest_cityfm','ch7.event.repaint','ch7.mod.submit','ch7.mod.manage_work','settings.upkeep.save','ml.20.manage','ml.22.manage','ml.23.manage']),
(9014, 9884, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_action','s_ch7_event','s_ch7_mod_request','s_ch7_visit_checklist','s_ch7_visit_review','s_login','s_notifications','s_profile','s_revision','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','revision.reply_resubmit','packs.reader.request','files.upload','ch2.dev.request','ch7.visit.execute','ch7.visit.decline','ch7.action.repair','ch7.action.sm_confirm','ch7.event.photo','ch7.mod.submit']),
(9015, 9881, true, false,
  ARRAY['s_assistant','s_board','s_ch1_tdd_c','s_ch2_deviation','s_ch3_budget','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_login','s_notifications','s_profile','s_rep_payments','s_rep_progress','s_rep_risks','s_store','s_tasks','s_x_views_insights_pm','s_x_views_insights_vendor','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','packs.reader.request','files.upload','ch1.tdd_c.decide','ch7.event.photo']),
(9016, 9881, true, true,
  ARRAY['s_assistant','s_board','s_ch1_handover_conditions','s_ch1_site_handover','s_ch2_deviation','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch5_golive','s_ch5_virtual_signoff','s_ch6_closure','s_ch6_over_po_approval','s_ch7_event','s_ch7_mod_request','s_login','s_notifications','s_profile','s_rep_bottlenecks','s_rep_payments','s_rep_progress','s_rep_risks','s_settings','s_settings_calendar','s_settings_home','s_settings_money','s_store','s_tasks','s_x_views_insights_kaizen','s_x_views_insights_pm','s_x_views_insights_stakeholder','s_x_views_insights_vendor','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','kaizen.decide','packs.reader.request','files.upload','ch1.cond.vp_settle','ch1.handover.vp_settle','ch2.dev.request','ch3.est.capex_decide','ch5.vsignoff.decide','ch5.golive.rec_assign','ch6.over_po.decide','ch7.event.photo','ch7.mod.cost_decide','settings.calendar.save','settings.money.save']),
(9017, 9881, true, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch3_budget','s_ch3_estimate','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_ch7_mod_request','s_login','s_notifications','s_profile','s_rep_payments','s_rep_progress','s_rep_risks','s_store','s_tasks','s_x_views_insights_pm','s_x_views_insights_vendor','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','packs.reader.request','files.upload','ch3.est.capex_decide','ch7.event.photo','ch7.mod.cost_decide']),
(9018, 9886, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_render','s_ch2_score','s_ch2_sdr','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch6_handover_doc','s_ch7_event','s_login','s_notifications','s_profile','s_revision','s_settings','s_settings_home','s_store','s_tasks'],
  ARRAY['auth.otp.login','tasks.handover.respond','tasks.open_item.complete','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.design_rule.propose','revision.reply_resubmit','files.upload','parsed_doc.confirm','ch2.sdr.submit','ch2.sdr.rfi_answer','ch2.design.submit','ch2.score.challenge','ch2.dev.request','ch6.hdoc.vendor_input','ch7.event.photo']),
(9019, 9887, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_pi','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_points','s_ch4_quality','s_ch4_schedule','s_ch4_today','s_ch5_snag','s_ch6_final_bill','s_ch6_handover_doc','s_ch6_ndc','s_ch7_event','s_login','s_notifications','s_profile','s_revision','s_store','s_tasks'],
  ARRAY['auth.otp.login','tasks.handover.respond','tasks.open_item.complete','tasks.vendor_sup.nominate','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','revision.reply_resubmit','files.upload','parsed_doc.confirm','ch2.gc_pi.upload','ch2.dev.request','ch4.today.submit','ch4.qual.sign','ch4.delay.submit','ch5.snag.rectify','ch6.bill.upload','ch6.bill.submit','ch6.ndc.upload','ch6.hdoc.vendor_input','ch7.event.photo']),
(9020, 9888, false, false,
  ARRAY['s_assistant','s_board','s_login','s_notifications','s_profile','s_settings','s_settings_calendar','s_settings_home','s_settings_people','s_tasks','s_users','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.user.upsert','admin.user.disable','admin.user.supply_grants','admin.user.recover','admin.ucr.create','admin.ucr.decide','admin.pack_reader.manage','admin.roster.upload','admin.role_policy.save','notifications.repair','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','settings.section.save','settings.calendar.save','settings.geography.save','packs.reader.request']),
(9021, 9887, false, false,
  ARRAY['s_assistant','s_board','s_ch2_deviation','s_ch2_pi','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_points','s_ch4_quality','s_ch4_schedule','s_ch4_today','s_ch5_snag','s_ch6_final_bill','s_ch6_handover_doc','s_ch6_ndc','s_ch7_action','s_ch7_event','s_ch7_mod_request','s_login','s_notifications','s_profile','s_revision','s_store','s_tasks'],
  ARRAY['auth.otp.login','tasks.handover.offer','tasks.handover.respond','tasks.open_item.complete','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','revision.reply_resubmit','files.upload','parsed_doc.confirm','ch2.gc_pi.upload','ch2.dev.request','ch4.today.submit','ch4.qual.sign','ch4.delay.submit','ch5.snag.rectify','ch6.bill.upload','ch6.ndc.upload','ch6.hdoc.vendor_input','ch7.action.repair','ch7.event.photo','ch7.mod.execution']),
(9022, 9888, false, false,
  '{}'::text[],
  '{}'::text[]),
(9023, 9881, false, false,
  '{}'::text[],
  ARRAY['system.worker.run']),
(9024, 9881, false, false,
  ARRAY['s_assistant','s_board','s_ch1_handover_conditions','s_ch1_site_handover','s_ch2_deviation','s_ch3_po_metadata','s_ch4_delay','s_ch4_dpr','s_ch4_quality','s_ch4_schedule','s_ch7_event','s_login','s_notifications','s_profile','s_rep_bottlenecks','s_rep_payments','s_rep_progress','s_rep_risks','s_store','s_tasks','s_x_views_mis'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','admin.ucr.create','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke','packs.reader.request','files.upload','ch1.cond.vp_settle','ch1.handover.vp_settle','ch7.event.photo']),
(9025, 9885, false, false,
  ARRAY['s_assistant','s_board','s_ch3_po_metadata','s_login','s_notifications','s_profile','s_store','s_tasks'],
  ARRAY['auth.google.login','tasks.handover.respond','tasks.open_item.complete','assistant.query','profile.ooo.save','profile.session.signout','profile.session.revoke']);

-- =============================================================================
-- SECTION 16: FUNCTION EXECUTE LOCKDOWN & RUNTIME ROLE GRANTS
-- =============================================================================
-- PostgreSQL grants EXECUTE on newly created functions to PUBLIC by default.
-- Revoke PUBLIC execute inside this migration so SECURITY DEFINER bridges and
-- RLS helpers can only be invoked by tvastar_app (DM-W307, E11, E20).
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA tvastar FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tvastar_app') THEN
    GRANT EXECUTE ON FUNCTION
      tvastar.app_scope_all(),
      tvastar.app_commercial_allowed(),
      tvastar.app_settings_keeper(),
      tvastar.app_store_ids(),
      tvastar.app_city_ids(),
      tvastar.app_zone_ids(),
      tvastar.app_cluster_ids(),
      tvastar.app_vendor_id(),
      tvastar.app_user_id(),
      tvastar.app_role_codes(),
      tvastar.app_has_role(SMALLINT),
      tvastar.app_is_internal_user(),
      tvastar.app_can_see_store(BIGINT),
      tvastar.app_can_read_stakeholder_scorecard(),
      tvastar.get_boq_po_coverage(BIGINT, INTEGER),
      tvastar.city_has_live_rates(BIGINT),
      tvastar.vendor_city_has_live_rate(BIGINT, BIGINT, SMALLINT),
      tvastar.get_over_po_bill_risks(),
      tvastar.get_store_document_commercial_status(BIGINT)
      TO tvastar_app;
  END IF;
END $$;

-- RDS admin grant template (run when bootstrapping tvastar_app after migration):
-- Migrations run as owner role tvastar_migrator. The API and worker connect as
-- non-owner role tvastar_app (NOBYPASSRLS) so all 70 FORCE RLS policies bind
-- across the unified 155-table (+ 1 view) schema.
--
--   REVOKE ALL ON SCHEMA public FROM PUBLIC;
--   REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA tvastar FROM PUBLIC;
--   GRANT USAGE ON SCHEMA tvastar TO tvastar_app;
--   GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA tvastar TO tvastar_app;
--   REVOKE UPDATE, DELETE ON
--     tvastar.migration, tvastar.master_version, tvastar.audit_event, tvastar.file_blob,
--     tvastar.store_file_link, tvastar.ai_run, tvastar.pm_measures_notice_ack,
--     tvastar.day_limit_row, tvastar.house_rule_row, tvastar.watched_threshold_row,
--     tvastar.opening_target, tvastar.rate_contract_line, tvastar.checklist_template,
--     tvastar.checklist_template_item, tvastar.boq_template_line, tvastar.schedule_template_item,
--     tvastar.sdr_format_template, tvastar.layout_template, tvastar.handover_doc_slot,
--     tvastar.store_review_section, tvastar.design_rule_book_row, tvastar.design_rule_exception,
--     tvastar.hr_legal_review_memo, tvastar.work_category_po_map, tvastar.file_policy_row,
--     tvastar.agency_points_config, tvastar.tdd_assessment, tvastar.tdd_risk_note_confirmation,
--     tvastar.accepted_risk_entry, tvastar.unmet_condition_estimate, tvastar.agreement_record,
--     tvastar.store_city_correction, tvastar.design_pack_vm_file, tvastar.procurement_exception_note,
--     tvastar.daily_update_photo_link, tvastar.daily_update_version, tvastar.daily_update_direction,
--     tvastar.quality_check_retest_log, tvastar.delay_claim_version, tvastar.score_event,
--     tvastar.snag_detail_version, tvastar.go_live_record, tvastar.payment_record, tvastar.asset_verification_scan,
--     tvastar.asset_tag_print, tvastar.upkeep_reminder_completion, tvastar.asset_modification_estimate,
--     tvastar.asset_modification_asset_link, tvastar.mis_pack_snapshot, tvastar.store_review,
--     tvastar.lesson_comment FROM tvastar_app;
--   GRANT DELETE ON
--     tvastar.auth_otp, tvastar.auth_session, tvastar.auth_oauth_state,
--     tvastar.auth_rate_limit, tvastar.api_idempotency, tvastar.file_upload_session,
--     tvastar.boq_line_po_coverage TO tvastar_app;
--   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA tvastar TO tvastar_app;
--   GRANT EXECUTE ON FUNCTION
--     tvastar.app_scope_all(),
--     tvastar.app_commercial_allowed(),
--     tvastar.app_settings_keeper(),
--     tvastar.app_store_ids(),
--     tvastar.app_city_ids(),
--     tvastar.app_zone_ids(),
--     tvastar.app_cluster_ids(),
--     tvastar.app_vendor_id(),
--     tvastar.app_user_id(),
--     tvastar.app_role_codes(),
--     tvastar.app_has_role(SMALLINT),
--     tvastar.app_is_internal_user(),
--     tvastar.app_can_see_store(BIGINT),
--     tvastar.app_can_read_stakeholder_scorecard(),
--     tvastar.get_boq_po_coverage(BIGINT, INTEGER),
--     tvastar.city_has_live_rates(BIGINT),
--     tvastar.vendor_city_has_live_rate(BIGINT, BIGINT, SMALLINT),
--     tvastar.get_over_po_bill_risks(),
--     tvastar.get_store_document_commercial_status(BIGINT) TO tvastar_app;
--   REVOKE INSERT, UPDATE, DELETE ON tvastar.v_stakeholder_scorecard_turns FROM tvastar_app;

COMMIT;

-- =============================================================================
-- Review response
-- =============================================================================
-- Cross-provider Grok review (A28): specs/015-tvastra-lld/reviews/10-schema.sql.review.md
-- Total findings: 7 (5 high, 1 medium, 1 low). Outcome: 6 fixed, 1 rejected.
-- Every finding was checked directly against owner-decisions.json, 00-HLD.md §4.4,
-- 10-data-model.md, 13-auth-and-access.md, 15-files-and-parse.md, 16-api-conventions-and-offline.md,
-- and 20-shared.md through 29-reports.md.
--
-- Finding 1 [high] — FIXED:
--   Location: store_boq_line_scope, design_deviation_scope, po_site_instruction_scope;
--     store_boq_line priced columns, design_deviation.cost_delta_paise, po_site_instruction.estimated_extra_paise.
--   Evidence: Verified true against owner-decisions.json decisions "77" (DM-W77: "The design agency sees
--     no budget figures on any site") and "307" (DM-W307), 00-HLD.md §4.4, 22-ch2.md §7.3 (M25),
--     23-ch3.md §1.2, and 10-data-model.md §4.4.
--   Action: Split all priced/rate columns off store_boq_line into 1:1 store_boq_line_commercial (FORCE RLS:
--     app_commercial_allowed() AND store/all scope, zero vendor arm); split cost_delta_paise + currency_code
--     off design_deviation into 1:1 design_deviation_commercial (FORCE RLS: app_commercial_allowed() AND
--     store/all scope, zero vendor arm); split estimated_extra_paise + currency_code off po_site_instruction
--     into 1:1 po_site_instruction_commercial (FORCE RLS: 8 commercial roles + owning vendor on assigned store).
--     Base tables store_boq_line, design_deviation, and po_site_instruction carry zero money columns.
--     Companion sync from 10-data-model.md Review response #6: also split po_summary_snapshot_json off
--     handover_document into 1:1 handover_document_po_snapshot under FORCE RLS (commercial + 9012/9013 read;
--     commercial write).
--
-- Finding 2 [high] — FIXED:
--   Location: uploaded_po_scope, po_site_instruction_scope, get_boq_po_coverage.
--   Evidence: Verified true against 23-ch3.md §1.2 line 65 ("vendor (9019) and vendor_site (9021): see ONLY
--     their own company's uploaded_po ... and po_site_instruction rows (vendor_company_id = app_vendor_id()).
--     Never ... rival vendors"), 00-HLD.md §4.4 line 239, and 13-auth-and-access.md §7.2 line 379.
--     Because assigned vendors have store_id in app_store_ids(), app_can_see_store(store_id) OR ... bypassed
--     the vendor filter, and get_boq_po_coverage lacked any app_vendor_id() filter.
--   Action: Changed uploaded_po_scope and po_site_instruction_scope to fail-closed
--     (app_is_internal_user() AND app_can_see_store(store_id)) OR (app_vendor_id() IS NOT NULL AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()));
--     added matching fail-closed owning-vendor EXISTS filter on boq_line_po_coverage_scope; added
--     internal-or-owning-vendor filtering inside get_boq_po_coverage; gated get_over_po_bill_risks and
--     get_store_document_commercial_status to return empty unless app_is_internal_user(); and ANDed
--     store_id = ANY (app_store_ids()) onto all store-scoped commercial vendor arms per 13-auth-and-access.md §7.2 line 383.
--
-- Finding 3 [high] — REJECTED:
--   Location: store.city_source_code CHECK (~332), seed 9632 (~4864), 21-ch1.md city correction.
--   Reason & evidence: Stale against current specs/015-tvastra-lld/21-ch1.md. 21-ch1.md §2.2.B (line 254)
--     does NOT write 9632; it explicitly specifies: "Update store.city_id, store.city_source_code = 9470
--     (Manual entry, passing 10-schema.sql CHECK (city_source_code BETWEEN 9470 AND 9472)), version = version + 1.
--     Insert one append-only row into tvastar.store_city_correction". 21-ch1.md Review response #1 (line 1220)
--     confirms colliding 9632 was removed from 21-ch1.md and zero live 9632 references remain there.
--     Kept store.city_source_code CHECK (9470..9472) and seed 9632 (modification_kind 'Add new asset') unchanged.
--     (Merged 21-ch1.md §12.1 append-only table store_city_correction under the slice merge pass below.)
--
-- Finding 4 [high] — FIXED:
--   Location: file_policy_row comment (~1128), master_version comment (~299), state_codes seeds 9722 & 9725.
--   Evidence: Verified true. 10-schema.sql conflicted with itself (comment line 1128 cited kind_code 9725 and
--     line 299 cited scalar cards 9722..9724, while lines 4911 & 4914 seeded 9722 as file upload policies and
--     9725 as store ID rules) and with unreviewed 28-master.md (§2.2/§5.10). Meanwhile reviewed 15-files-and-parse.md
--     (lines 203, 283, 304, 396, 535, 1041b) already locked file_policy_row onto seeded 9722, and reviewed
--     22-ch2.md (lines 90, 865) already locked agency_points_config onto seeded 9723.
--   Action: Established one non-colliding canonical map without breaking reviewed 15-files-and-parse.md or
--     22-ch2.md: kept 9722 as 'Master: file upload policies' (file_policy_row) and fixed Table 42f comment from
--     9725 to 9722; kept 9723..9725 intact; seeded unused slots 9733..9735 for 28-master.md scalar cards
--     (9733 BOQ/Kaizen/health/fitment sub_keys, 9734 calendar clocks, 9735 upkeep scalars); widened
--     master_version.kind_code and kaizen_suggestion.target_master_kind_code CHECK constraints to allow
--     9701..9730 and 9733..9735; and updated master_version comment to reference 9733..9735.
--
-- Finding 5 [high] — FIXED:
--   Location: state_transition place 50 (~5317-5325) and places 76, 78, 83 (~5498, ~5508, ~5524).
--   Evidence: Verified true against owner-decisions.json decision "437" (DM-W437: "read access to assigned stores
--     and taking over and completing open items handed to them, nothing else"), 13-auth-and-access.md §6.1
--     line 326, and 25-ch5.md §11.3 lines 1799-1808 (all four snag transitions omit 9025).
--   Action: Removed 9025 from state_transition rows (0,5001), (5006,5001), (5005,5003), (5005,5004), (0,7610),
--     (0,7810), and (0,8310). Retained 9025 strictly on (8201,8202), (8201,8203), (8310,8330), and (8320,8330).
--     Aligned state_codes meaning text for 9025 to DM-W437.
--
-- Finding 6 [medium] — FIXED:
--   Location: city_has_live_rates (~4080), vendor_city_has_live_rate (~4103), Section 16 (~5573).
--   Evidence: Verified true against 23-ch3.md §1.2 / 28-master.md §3.1-§3.2 & §5.9 (vendors never read rate
--     cards or rival vendor rates) and PostgreSQL default PUBLIC EXECUTE on new functions. Section 16 was
--     entirely commented out (before COMMIT) and never revoked PUBLIC EXECUTE.
--   Action: Converted city_has_live_rates and vendor_city_has_live_rate to plpgsql with explicit caller checks:
--     non-internal callers (including outside vendors/agency) raise insufficient_privilege (42501), and internal
--     callers outside the city/Settings scope receive NULL. Added live REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA
--     tvastar FROM PUBLIC before COMMIT plus an idempotent DO block granting EXECUTE on the 11 RLS helpers and
--     5 bridge functions to tvastar_app when that role exists; updated the Section 16 RDS admin template to match.
--
-- Finding 7 [low] — FIXED:
--   Location: store.fitment_score (~338) vs tdd_assessment.fitment_score (~1361).
--   Evidence: Verified genuine precision mismatch inside 10-schema.sql: store.fitment_score was NUMERIC(5,2)
--     (max 999.99) while tdd_assessment.fitment_score is NUMERIC(6,2) (max 9999.99), so copying an assessment
--     score >= 1000 onto store would overflow. (Note: companion 10-data-model.md line 161 was earlier synced to
--     NUMERIC(5,2) while keeping tdd_assessment at NUMERIC(6,2) on line 164; 10-data-model.md is owned by a
--     sibling job and should align store.fitment_score to NUMERIC(6,2) on its next sync.)
--   Action: Widened store.fitment_score to NUMERIC(6,2) to match tdd_assessment.fitment_score.
--
-- Additional conformance, PostgreSQL 18, and 2*.md slice-addition merges applied:
--   - PostgreSQL 18 fix: Cast all integer role-code literals in RLS policies to ::smallint (app_has_role(NNNN::smallint))
--     so PostgreSQL 18 resolves app_has_role(SMALLINT) cleanly; verified PASS on PostgreSQL 18.7 via pgcheck.sh.
--   - Merged 21-ch1.md §12 deltas: added append-only store_city_correction (Table 53a), widened
--     handover_condition.go_ahead_status_code CHECK to 9481..9484 + seeded 9484 (DM-W97), seeded 9941
--     (revision_point audit) and non-colliding document_kind 9373..9377 (unifying 15-files & 21-ch1 §12.2),
--     updated 9766 mutable alias to 'Agreement clause (Melento)' (DM-W99), added Hunting 9001 to
--     (1002|1003|1004, 1006) transitions, and enabled FORCE RLS on all 16 Chapter 1 & shared execution tables
--     (gating cost-bearing hard_blocker, handover_condition, unmet_condition_estimate to internal staff per DM-W77).
--   - Merged 22-ch2.md §7 deltas: seeded 2006 ('SDR acknowledged by PM') + (2002, 2006) transition, added PM 9002
--     to (0,2002), (2001,2002), (2610,2620) per DM-W371, widened (2330,2310)/(2330,2320) requester roles, added
--     design_deliverable.agency_design_days (DM-W226/DM-W343), relaxed design_pack_vm_file uniqueness to
--     (design_pack_id, vm_slot_code, link_id) + latest-slot index (E5), and added design_deviation_commercial &
--     store_boq_line_commercial behind commercial FORCE RLS.
--   - Merged 25-ch5.md §11 (M50–M52): added store.admin_takeover_wait_{started,ended}_at (DM-W58),
--     revision_point.requires_new_photo (DM-W32), unfit_recovery_action.blocks_next_fit_look (DM-W310),
--     three snag keyset indexes (D13), append-only snag_detail_version (Table 70b) & walkthrough_video_watch
--     (Table 71b) under FORCE RLS, aligned Place 50/51/52 transition role arrays, and added (5420,5460)/(5420,5470).
--   - Merged 26-ch6.md §13 (M60): added worker 9023 to (6001,6002) and (0,6101); restricted (6102,6101)/(6102,6103) to 9012.
--   - Merged 27-ch7.md §10.2 (M70): seeded 9614/9615 (paint_choice) and 9687 (mod_asset_outcome), widened
--     upkeep_event.paint_choice_code and asset_modification.asset_outcome_code CHECKs, restricted worker-only
--     Place 70/72 transitions to 9023, and added (7310,7380).
--   - Merged 28-master.md §5: upgraded city_has_live_rates & vendor_city_has_live_rate to check latest
--     rate_contract_version in force (preserving 42501 & city-scope NULL guards), seeded 9738/9739/9740/9745/9750,
--     and widened master_version.kind_code & kaizen_suggestion.target_master_kind_code CHECKs.
--   - Merged 29-reports.md §4 (M80–M81): seeded 9987 ('Event: report exported'), and upgraded get_over_po_bill_risks
--     & get_store_document_commercial_status with explicit internal role allowlists (::smallint for PG 18) and
--     always-2-row LATERAL status output.
--   - Verified all 20-shared.md through 29-reports.md Schema additions needed blocks (tables, columns, triggers,
--     indexes, transitions, E1/E1a/E3/E4/E5/A1 compliance) are unified with 152 tables, 70 FORCE RLS tables,
--     51 append-only tables, and 740 unique state_codes.
--   - 2026-11-27 DM-W443..DM-W457 alignment pass (15, 24, 25, 26, 28, 29):
--     * DM-W457: parsed_document enforces parser_kind_code=9810 => ai_run_id IS NULL and
--       parser_kind_code IN (9820,9830) => ai_run_id IS NOT NULL (supporting Haiku 9820 fallback on
--       .xlsx/.xls/.csv); seeded ai_feature_kind 9858; updated 9810/9820 meanings; documented item_catalogue
--       auto-upsert on 8730 confirm of BOQ/rate-card Excels.
--     * DM-W446 & DM-W447: widened schedule_template_item/schedule_activity start_day/end_day and
--       quality_stage.baseline_day to >= 1; added master_version_config_guard, schedule_template_item_cap_guard,
--       schedule_activity_cap_guard, and quality_stage_day_guard enforcing <=16d ServiceHub hard cap, per-project-type
--       non-ServiceHub caps, and ServiceHub quality hold points on Days 1, 6, 12, 14, and 16.
--     * DM-W449: updated Place 51 (go_live_record) comments, state_codes 5101-5104, and state_transition
--       (takeovers_walkthrough_and_vsignoff_complete + 5101->5104) so Fit/Unfit at 5.6 requires 5.1, 5.2, 5.3,
--       and 5.5 complete (no early-Unfit shortcut).
--     * DM-W450: defaulted ndc_record.is_provisional=false with CHECK (is_provisional = false) and
--       ndc_record_requires_paid_bill trigger gating signed NDC upload/verification on Finance Paid final_bill
--       (6007 / PRD 6004 -> 6008 / PRD 6005); zero pre-payment NDC state/transition.
--     * DM-W451 & DM-W452: seeded master_version (9735 / 'qr_recheck', v1, keeper 9013) with
--       qr_verification_interval_days=180; enforced immutable '<store_code>-<category_code>-<running_number>'
--       format on asset.asset_tag_code (PRD asset_code) via asset_tag_code_format_chk + asset_immutable_tag_code_trg.
--     * DM-W454: added app_can_read_stakeholder_scorecard() + read-only view v_stakeholder_scorecard_turns
--       (WITH security_invoker=true) allowing 9003 (Project Head) and 9016 (CPO) ONLY, excluding 9017 (CEO),
--       9015 (CFO), 9011 (Compliance Manager), and all other roles.
--
-- =============================================================================
-- Round 2 review & DM-W458..460 response
-- =============================================================================
-- Cross-provider Round 2 review: specs/015-tvastra-lld/reviews-r2/10-schema.sql.review.md
-- Total findings: 5 (2 high, 3 medium). Outcome: all 5 fixed + BOQ tabs 9158/9159 + DM-W458..460 folded in.
--
-- R2 HIGH #1 — FIXED (uploaded_po commercial advance terms leak; DM-W307, DM-W415(d)):
--   Moved is_zero_advance and advance_terms_note off non-commercial uploaded_po onto
--   uploaded_po_commercial behind commercial FORCE RLS (8 commercial roles + owning vendor only),
--   so non-commercial internal roles (Compliance 9011, City/Central FM 9012/9013, Store Mgr 9014,
--   Opening team 9025, Retail 9004–9007) see PO number, date, and status only.
--
-- R2 HIGH #2 — FIXED (commercial document kinds failing open on parsed_document / file_blob; DM-W77, DM-W307):
--   Added artifact_kind_code onto file_blob (default 9335) and CHECK constraints on file_blob,
--   file_upload_session, and parsed_document forcing is_commercial = true for all always-commercial
--   kinds (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345); added SECURITY DEFINER triggers
--   parsed_document_commercial_guard_trg (file_blob.is_commercial = parsed_document.is_commercial)
--   and store_file_link_commercial_guard_trg; hardened file_blob_scope, store_file_link_scope,
--   file_upload_session_scope, and parsed_document_scope RLS policies to fail closed on those kinds
--   and deny 9018 (Design agency) on the commercial vendor arm.
--
-- R2 MEDIUM #1 — FIXED (asset DELETE could free asset_tag_code for reuse; DM-W452):
--   Extended asset_immutable_tag_code() and asset_immutable_tag_code_trg to BEFORE UPDATE OR DELETE
--   on asset, raising ERRCODE 55000 on DELETE so minted asset_tag_code values are never reused.
--
-- R2 MEDIUM #2 — FIXED (non-ServiceHub 9737 hold-point stage days unvalidated; DM-W446, DM-W447):
--   Added non-ServiceHub quality_stage_days validation to master_version_config_guard() and
--   schedule_template_item_cap_guard(); updated schedule_activity_cap_guard() and added nullable
--   quality_stage.schedule_master_version_id + non-ServiceHub template lookup in quality_stage_day_guard()
--   so non-ServiceHub hold points must match their project-type schedule template (kind_code 9707) stage days.
--   Also corrected stale 9348 state_codes meaning from Days 1/4/11/14/16 to ServiceHub Days 1/6/12/14/16.
--
-- R2 MEDIUM #3 — FIXED (9025 Opening team task completion unrestricted at DB layer; DM-W437):
--   Added task_opening_team_guard() + task_opening_team_guard_trg (BEFORE INSERT OR UPDATE on task)
--   blocking 9025 task creation and restricting 9025 updates strictly to accepting/declining offered
--   handovers (8201 -> 8202|8203) and completing (8330) open items accepted by them (handover_status_code = 8202,
--   handover_offered_to_user_id = actor, owner_user_id = actor).
--
-- BOQ package_code tabs & DM-W458..DM-W460 additions:
--   - BOQ tabs (BOQ-FORMAT.md): seeded state_codes 9158 ('Services') and 9159 ('Washroom work') and
--     widened package_code CHECK to BETWEEN 9151 AND 9159 on boq_template_line, past_boq_benchmark,
--     and store_boq_line.
--   - DM-W458: added extra_fields_json JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(...) = 'object')
--     to boq_template_line, store_boq_line, rate_contract_line, uploaded_po_line, final_bill_line,
--     checklist_template_item, schedule_template_item, past_boq_benchmark, item_catalogue, and
--     design_rule_book_row.
--   - DM-W459: added extra_fields_json onto app_user, vendor_company, city, and store; seeded
--     document_kind 9378 (People roster Excel) and role_scope_kind 9881..9888; created and seeded
--     DB-driven role_policy across all 25 canonical roles 9001..9025 (23 signed-in + 9022 + 9023).
--   - DM-W460: added open Zone -> City -> Cluster -> Store hierarchy (zone, city.zone_id, cluster
--     with store_manager_user_id, store.cluster_id + store_cluster_city_guard_trg, user_role_grant
--     zone_id & cluster_id + widened unique index); seeded document_kind 9379; added app_zone_ids()
--     and app_cluster_ids() helpers and updated store_scope, app_can_see_store(), get_boq_po_coverage(),
--     get_over_po_bill_risks(), and Section 16 grants.
--   - Header updated to READY FOR BUILD (PRD locked DM-W261; designs locked DM-W444; web host
--     tvastar.ops.example.org per DM-W443 while SQL schema tvastar.* and S3 prefix tvastar/ stay unchanged).
--   - Verified clean load and behavioral checks on PostgreSQL 18.7 via pgcheck.sh (PASS).
-- Round 3 review response (reviews-r3/10-schema.sql.review.md, 2/2 high fixed): dropped parent money columns asset_modification.estimated_cost_paise/currency_code so modification cost figures stay solely in RLS-gated asset_modification_estimate (DM-W64, DM-W77, DM-W307).
-- Added nullable city_id on file_blob, file_upload_session, and parsed_document, enforced file_blob/parsed_document scope parity in parsed_document_commercial_guard_trg, and gated null-store commercial RLS on city/zone/store-city match (pgcheck.sh PASS).
