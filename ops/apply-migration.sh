#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIG_DIR="$ROOT_DIR/db/migrations"
MANIFEST="$MIG_DIR/MANIFEST.tsv"
APPLIED_LEDGER="$MIG_DIR/APPLIED.sha256"

if [[ -x "/opt/app/.local/pg18/usr/lib/postgresql/18/bin/psql" ]]; then
  export LD_LIBRARY_PATH="/opt/app/.local/pg18/usr/lib/x86_64-linux-gnu:/opt/app/.local/pg18/usr/lib/postgresql/18/lib:${LD_LIBRARY_PATH:-}"
  PSQL_BIN="/opt/app/.local/pg18/usr/lib/postgresql/18/bin/psql"
else
  PSQL_BIN="psql"
fi

TARGET=""
ENV_NAME=""
PITR_TS=""
DRY_RUN="false"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --all)
      TARGET="--all"
      shift
      ;;
    --env)
      ENV_NAME="${2:-}"
      shift 2
      ;;
    --pitr-timestamp)
      PITR_TS="${2:-}"
      shift 2
      ;;
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    *)
      if [[ -z "$TARGET" && "$1" =~ ^[0-9]+$ ]]; then
        TARGET="$1"
        shift
      else
        echo "Usage: ops/apply-migration.sh (<number> | --all) --env <dev|test|pilot|production> [--pitr-timestamp <iso-utc>] [--dry-run]" >&2
        exit 2
      fi
      ;;
  esac
done

if [[ -z "$TARGET" || -z "$ENV_NAME" ]]; then
  echo "Usage: ops/apply-migration.sh (<number> | --all) --env <dev|test|pilot|production> [--pitr-timestamp <iso-utc>] [--dry-run]" >&2
  exit 2
fi

case "$ENV_NAME" in
  dev)
    DB_URL="${MIGRATOR_DATABASE_URL:-postgres://tvastar_migrator@127.0.0.1:54330/tvastar_dev}"
    ;;
  test)
    DB_URL="${TEST_MIGRATOR_DATABASE_URL:-${MIGRATOR_DATABASE_URL:-postgres://tvastar_migrator@127.0.0.1:54330/tvastar_test}}"
    ;;
  pilot|production)
    if [[ -z "${MIGRATOR_DATABASE_URL:-}" ]]; then
      echo "ERROR: MIGRATOR_DATABASE_URL is required in $ENV_NAME" >&2
      exit 14
    fi
    DB_URL="$MIGRATOR_DATABASE_URL"
    if [[ -z "$PITR_TS" ]]; then
      echo "ERROR: --pitr-timestamp is required in $ENV_NAME (D14)" >&2
      exit 14
    fi
    pitr_epoch="$(date -u -d "$PITR_TS" +%s 2>/dev/null || echo 0)"
    now_epoch="$(date -u +%s)"
    if (( pitr_epoch <= 0 || now_epoch - pitr_epoch > 900 || pitr_epoch > now_epoch + 60 )); then
      echo "ERROR: --pitr-timestamp $PITR_TS must be within the last 15 minutes (D14)" >&2
      exit 14
    fi
    ;;
  *)
    echo "ERROR: unknown --env '$ENV_NAME'" >&2
    exit 2
    ;;
esac

if ! bash "$ROOT_DIR/ops/check-applied.sh"; then
  exit 13
fi

if [[ ! -f "$MANIFEST" ]]; then
  echo "ERROR: missing $MANIFEST" >&2
  exit 10
fi

# Query existing applied migrations if schema tvastar exists
declare -A DB_SHA=()
has_mig_table="$("$PSQL_BIN" "$DB_URL" -Atqc "SELECT to_regclass('tvastar.migration') IS NOT NULL" 2>/dev/null || echo "f")"
if [[ "$has_mig_table" == "t" ]]; then
  while IFS=$'\t' read -r num name sha; do
    [[ -z "$num" ]] && continue
    DB_SHA["$num"]="$sha"
  done < <("$PSQL_BIN" "$DB_URL" -AtF $'\t' -c "SELECT number, name, sha256 FROM tvastar.migration ORDER BY number")
fi

# Verify all files in MANIFEST exist and check checksums against DB
declare -a MANIFEST_NUMS=()
declare -A MANIFEST_NAME=()
declare -A MANIFEST_FILE=()
declare -A FILE_SHA=()

while IFS=$'\t' read -r num name filename || [[ -n "${num:-}" ]]; do
  [[ -z "${num:-}" || "$num" =~ ^# ]] && continue
  sql_path="$MIG_DIR/$filename"
  if [[ ! -f "$sql_path" ]]; then
    echo "ERROR: migration $num file missing: $sql_path" >&2
    exit 10
  fi
  sha="$(sha256sum "$sql_path" | awk '{print $1}')"
  MANIFEST_NUMS+=("$num")
  MANIFEST_NAME["$num"]="$name"
  MANIFEST_FILE["$num"]="$filename"
  FILE_SHA["$num"]="$sha"
  if [[ -n "${DB_SHA[$num]:-}" && "${DB_SHA[$num]}" != "$sha" ]]; then
    echo "ERROR: DB migration $num ($name) sha256 ${DB_SHA[$num]} != disk $sha" >&2
    exit 13
  fi
done <"$MANIFEST"

apply_one() {
  local num="$1"
  local name="${MANIFEST_NAME[$num]:-}"
  local filename="${MANIFEST_FILE[$num]:-}"
  local sha="${FILE_SHA[$num]:-}"

  if [[ -z "$filename" ]]; then
    echo "ERROR: migration $num not listed in MANIFEST.tsv" >&2
    exit 10
  fi

  # Check lower migrations are applied
  for lower in "${MANIFEST_NUMS[@]}"; do
    if (( lower < num )) && [[ -z "${DB_SHA[$lower]:-}" ]]; then
      echo "ERROR: cannot apply migration $num before lower migration $lower" >&2
      exit 12
    fi
  done

  if [[ "$DRY_RUN" == "true" ]]; then
    echo "[dry-run] would apply migration $num ($name, sha256=$sha) to $ENV_NAME"
    return 0
  fi

  local tmp_sql
  tmp_sql="$(mktemp)"
  trap 'rm -f "$tmp_sql"' RETURN

  sed -E 's/^COMMIT;[[:space:]]*$//' "$MIG_DIR/$filename" >"$tmp_sql"
  cat >>"$tmp_sql" <<'EOSQL'

INSERT INTO tvastar.migration (number, name, sha256, applied_at)
VALUES (:migration_number, :'migration_name', :'migration_sha256', now());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'tvastar_app') THEN
    REVOKE ALL ON SCHEMA public FROM PUBLIC;
    REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA tvastar FROM PUBLIC;
    GRANT USAGE ON SCHEMA tvastar TO tvastar_app;
    GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA tvastar TO tvastar_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON
      tvastar.migration, tvastar.master_version, tvastar.audit_event, tvastar.file_blob,
      tvastar.store_file_link, tvastar.ai_run, tvastar.pm_measures_notice_ack,
      tvastar.day_limit_row, tvastar.house_rule_row, tvastar.watched_threshold_row,
      tvastar.opening_target, tvastar.rate_contract_line, tvastar.checklist_template,
      tvastar.checklist_template_item, tvastar.boq_template_line, tvastar.schedule_template_item,
      tvastar.sdr_format_template, tvastar.layout_template, tvastar.handover_doc_slot,
      tvastar.store_review_section, tvastar.design_rule_book_row, tvastar.design_rule_exception,
      tvastar.hr_legal_review_memo, tvastar.work_category_po_map, tvastar.file_policy_row,
      tvastar.agency_points_config, tvastar.tdd_assessment, tvastar.tdd_risk_note_confirmation,
      tvastar.accepted_risk_entry, tvastar.unmet_condition_estimate, tvastar.agreement_record,
      tvastar.store_city_correction, tvastar.design_pack_vm_file, tvastar.procurement_exception_note,
      tvastar.daily_update_photo_link, tvastar.daily_update_version, tvastar.daily_update_direction,
      tvastar.quality_check_retest_log, tvastar.delay_claim_version, tvastar.score_event,
      tvastar.snag_detail_version, tvastar.go_live_record, tvastar.payment_record, tvastar.asset_verification_scan,
      tvastar.asset_tag_print, tvastar.upkeep_reminder_completion, tvastar.asset_modification_estimate,
      tvastar.asset_modification_asset_link, tvastar.mis_pack_snapshot, tvastar.store_review,
      tvastar.lesson_comment
      FROM tvastar_app;
    IF to_regclass('tvastar.cpo_issue_override') IS NOT NULL THEN
      REVOKE UPDATE, DELETE, TRUNCATE ON
        tvastar.cpo_issue_override, tvastar.cpo_osticket_sync_run,
        tvastar.cpo_issue_report, tvastar.cpo_issue_link
        FROM tvastar_app;
    END IF;
    GRANT DELETE ON
      tvastar.auth_otp, tvastar.auth_session, tvastar.auth_oauth_state,
      tvastar.auth_rate_limit, tvastar.api_idempotency, tvastar.file_upload_session,
      tvastar.boq_line_po_coverage
      TO tvastar_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA tvastar TO tvastar_app;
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
    IF to_regprocedure('tvastar.app_upkeep_cost_allowed()') IS NOT NULL THEN
      GRANT EXECUTE ON FUNCTION
        tvastar.app_upkeep_cost_allowed(),
        tvastar.get_store_dlp_retention_for_po_type(BIGINT, SMALLINT),
        tvastar.flag_cpo_retention_defect(BIGINT, BIGINT, TEXT)
        TO tvastar_app;
    END IF;
    REVOKE INSERT, UPDATE, DELETE ON tvastar.v_stakeholder_scorecard_turns FROM tvastar_app;
  END IF;
END $$;

COMMIT;
EOSQL

  if ! "$PSQL_BIN" "$DB_URL" -v ON_ERROR_STOP=1 \
    -v migration_number="$num" \
    -v migration_name="$name" \
    -v migration_sha256="$sha" \
    -f "$tmp_sql" >/dev/null; then
    echo "ERROR: failed applying migration $num ($name) in $ENV_NAME" >&2
    exit 15
  fi

  # Verify migration row and append_only revokes
  verified="$("$PSQL_BIN" "$DB_URL" -Atqc "
    SELECT (EXISTS (SELECT 1 FROM tvastar.migration WHERE number = $num AND sha256 = '$sha'))
       AND (NOT EXISTS (
         SELECT 1 FROM pg_roles WHERE rolname = 'tvastar_app'
           AND (has_table_privilege('tvastar_app', 'tvastar.audit_event', 'UPDATE')
             OR has_table_privilege('tvastar_app', 'tvastar.audit_event', 'DELETE')
             OR has_table_privilege('tvastar_app', 'tvastar.master_version', 'UPDATE'))
       ));
  ")"
  if [[ "$verified" != "t" ]]; then
    echo "ERROR: post-apply verification failed for migration $num ($name)" >&2
    exit 15
  fi

  DB_SHA["$num"]="$sha"
  echo "Applied migration $num ($name) [$ENV_NAME] sha256=$sha"
}

if [[ "$TARGET" == "--all" ]]; then
  for num in "${MANIFEST_NUMS[@]}"; do
    if [[ -n "${DB_SHA[$num]:-}" ]]; then
      echo "Skipping already-applied migration $num (${MANIFEST_NAME[$num]}) [$ENV_NAME]"
      continue
    fi
    apply_one "$num"
  done
else
  if [[ -n "${DB_SHA[$TARGET]:-}" ]]; then
    echo "ERROR: migration $TARGET is already applied in $ENV_NAME" >&2
    exit 11
  fi
  apply_one "$TARGET"
fi

# Refresh APPLIED.sha256 in dev workflow
if [[ "$ENV_NAME" == "dev" && "$DRY_RUN" != "true" ]]; then
  : >"$APPLIED_LEDGER"
  for num in "${MANIFEST_NUMS[@]}"; do
    if [[ -n "${DB_SHA[$num]:-}" ]]; then
      printf '%s  %s\n' "${FILE_SHA[$num]}" "${MANIFEST_FILE[$num]}" >>"$APPLIED_LEDGER"
    fi
  done
fi
