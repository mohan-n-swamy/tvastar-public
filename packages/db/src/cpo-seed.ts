// rigor: small — covered by repo-root .rigor.md (Wave 1 C02)
// Deterministic, idempotent specialist seed loader for Tvastar Phase 2 CPO ticketing masters
// (016-tvastra-cpo-ticketing, C02): List 63 taxonomy (9757), List 61 policy matrix (9755),
// List 62 repair & BOQ-ceiling rate card (9756).
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  CPO_ENTITLEMENT_BAND,
  CPO_ENTITLEMENT_HOURS,
  CPO_POLICY_ROW_STATUS,
  CPO_SEVERITY,
  CPO_TRADE,
  MASTER_KIND_CPO,
  SITE_KIND,
  UNIT_CODE_INR_EACH,
  UNIT_CODE_INR_JOB,
  UNIT_CODE_INR_SQFT,
  resolveCanonicalCpoComponentName,
  resolveCpoAffectedCodeFromText,
} from '@tvastar/core';
import type { PoolLike } from './pool.js';
import { withWorkerTx } from './rls.js';

export interface CpoSeedSummary {
  readonly componentsInserted: number;
  readonly faultsInserted: number;
  readonly policyRulesInserted: number;
  readonly rateCardRowsInserted: number;
  readonly boqCeilingRowsCount: number;
  /** true when every one of the 3 master_version rows (9755/9756/9757, version_no=1) already existed. */
  readonly alreadySeeded: boolean;
}

const KEEPER_ROLE_TAXONOMY = 9013; // Central FM keeps List 63
const KEEPER_ROLE_POLICY = 9016; // CPO keeps List 61
const KEEPER_ROLE_RATE_CARD = 9008; // Procurement keeps List 62

const SITE_KIND_BY_NAME: Readonly<Record<string, number>> = {
  ServiceHub: SITE_KIND.ServiceHub,
  Lab: SITE_KIND.LAB,
  Office: SITE_KIND.OFFICE,
  Hub: SITE_KIND.HUB,
};

const BAND_BY_CODE: Readonly<Record<string, number>> = {
  E1: CPO_ENTITLEMENT_BAND.E1,
  E2: CPO_ENTITLEMENT_BAND.E2,
  E3: CPO_ENTITLEMENT_BAND.E3,
  E4: CPO_ENTITLEMENT_BAND.E4,
  E5: CPO_ENTITLEMENT_BAND.E5,
};

const TRADE_BY_NAME: Readonly<Record<string, number>> = {
  Civil: CPO_TRADE.CIVIL,
  Plumbing: CPO_TRADE.PLUMBING,
  Electrical: CPO_TRADE.ELECTRICAL,
  HVAC: CPO_TRADE.HVAC,
  Furniture: CPO_TRADE.FURNITURE,
  Signage: CPO_TRADE.SIGNAGE,
  IT: CPO_TRADE.IT,
  Safety: CPO_TRADE.SAFETY,
  Housekeeping: CPO_TRADE.HOUSEKEEPING,
};

interface TaxonomyComponentJson {
  readonly trade_code: number;
  readonly component: string;
  readonly boq_package_code: number;
  readonly build_po_type_code: number;
  readonly asset_category_code: number | null;
  readonly zone_code: number;
  readonly catalogue_code_prefix: string | null;
  readonly checks_dlp_retention?: boolean;
  readonly checks_asset_warranty?: boolean;
}

interface TaxonomyMapJson {
  readonly components: readonly TaxonomyComponentJson[];
  readonly faults: readonly string[];
}

interface PolicyRuleJson {
  readonly rule_code: string;
  readonly sheet_row: number;
  readonly site_kind: string;
  readonly department: string;
  readonly component: string;
  readonly failure: string;
  readonly impact: string;
  readonly severity: number;
  readonly entitlement_band: string;
  readonly admin_hours: number | null;
  readonly cover_hours?: number | null;
  readonly is_contested?: boolean;
}

interface PolicyJson {
  readonly normalized_rules: readonly PolicyRuleJson[];
}

interface RateCardRowJson {
  readonly sheet_row: number;
  readonly rate_code: string;
  readonly trade: string;
  readonly component: string;
  readonly failure: string;
  readonly unit: string;
  readonly ceiling_rate_paise: number | null;
  readonly cost_state: string;
  readonly boq_source_line: string | null;
  readonly guardrail_note: string | null;
}

interface RateCardJson {
  readonly plausible_rows: readonly RateCardRowJson[];
}

function mapRateUnitCode(rawUnit: string): number {
  const u = rawUnit.trim().toLowerCase();
  if (u.includes('/job')) return UNIT_CODE_INR_JOB;
  if (u === '₹/sqft') return UNIT_CODE_INR_SQFT;
  return UNIT_CODE_INR_EACH;
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

type TxClient = Parameters<Parameters<typeof withWorkerTx>[2]>[0];

async function findMasterVersionId(tx: TxClient, kindCode: number): Promise<string | null> {
  const res = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.master_version
      WHERE kind_code = $1 AND sub_key = '' AND version_no = 1`,
    [kindCode],
  );
  return res.rows[0]?.id ?? null;
}

async function insertMasterVersion(
  tx: TxClient,
  kindCode: number,
  keeperRoleCode: number,
  changeReason: string,
): Promise<string> {
  const res = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.master_version
       (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
     VALUES ($1, '', 1, $2, now(), $3)
     RETURNING id::text AS id`,
    [kindCode, keeperRoleCode, changeReason],
  );
  const id = res.rows[0]?.id;
  if (!id) throw new Error(`master_version insert returned no row for kind ${kindCode}`);
  return id;
}

async function countRows(
  tx: TxClient,
  table: 'cpo_policy_matrix_row' | 'cpo_repair_rate_card_row',
  masterVersionId: string,
): Promise<number> {
  const sql =
    table === 'cpo_policy_matrix_row'
      ? `SELECT count(*)::text AS cnt FROM tvastar.cpo_policy_matrix_row WHERE master_version_id = $1::bigint`
      : `SELECT count(*)::text AS cnt FROM tvastar.cpo_repair_rate_card_row WHERE master_version_id = $1::bigint`;
  const res = await tx.query<{ cnt: string }>(sql, [masterVersionId]);
  return Number(res.rows[0]?.cnt ?? '0');
}

/**
 * Idempotently seeds the 3 Phase 2 CPO master lists inside one worker transaction.
 * Each list is keyed by `master_version(kind_code, sub_key='', version_no=1)`; if that header
 * already exists the list is NOT re-inserted (existing rows are loaded/counted instead).
 */
export async function seedCpoPhase2Masters(
  pool: PoolLike,
  dataDir: string = path.resolve(process.cwd(), 'specs/016-tvastra-cpo-ticketing/data'),
): Promise<CpoSeedSummary> {
  const [mapJson, policyJson, rateJson] = await Promise.all([
    readJson<TaxonomyMapJson>(path.join(dataDir, 'trade-boq-3d-map.json')),
    readJson<PolicyJson>(path.join(dataDir, 'FacilitiesAdmin-policy.json')),
    readJson<RateCardJson>(path.join(dataDir, 'repair-rate-card-seed.json')),
  ]);

  return withWorkerTx(pool, { commercial: true }, async (tx): Promise<CpoSeedSummary> => {
    let mv63Id = await findMasterVersionId(tx, MASTER_KIND_CPO.TICKETING_TAXONOMY);
    let mv61Id = await findMasterVersionId(tx, MASTER_KIND_CPO.POLICY_MATRIX);
    let mv62Id = await findMasterVersionId(tx, MASTER_KIND_CPO.REPAIR_RATE_CARD);
    const taxonomyExisted = mv63Id !== null;
    const policyExisted = mv61Id !== null;
    const rateExisted = mv62Id !== null;

    const compIdByNameLower = new Map<string, { id: string; tradeCode: number }>();
    const faultIdByNameLower = new Map<string, string>();
    let componentsInserted = 0;
    let faultsInserted = 0;

    if (mv63Id === null) {
      mv63Id = await insertMasterVersion(
        tx,
        MASTER_KIND_CPO.TICKETING_TAXONOMY,
        KEEPER_ROLE_TAXONOMY,
        'Initial R10/R11 Trade x BOQ x 3D Taxonomy seed (78 components, 21 faults)',
      );
      for (const c of mapJson.components) {
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.cpo_component (
             master_version_id, trade_code, component_name, boq_package_code, build_po_type_code,
             asset_category_code, default_zone_3d_code, catalogue_code_prefix,
             checks_dlp_retention, checks_asset_warranty, active
           ) VALUES ($1::bigint,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)
           RETURNING id::text AS id`,
          [
            mv63Id,
            c.trade_code,
            c.component,
            c.boq_package_code,
            c.build_po_type_code,
            c.asset_category_code,
            c.zone_code,
            c.catalogue_code_prefix,
            Boolean(c.checks_dlp_retention),
            Boolean(c.checks_asset_warranty),
          ],
        );
        compIdByNameLower.set(c.component.toLowerCase(), {
          id: res.rows[0]!.id,
          tradeCode: Number(c.trade_code),
        });
        componentsInserted++;
      }
      for (const fName of mapJson.faults) {
        const isServiceOnly = /servicing|dirty/i.test(fName);
        const requiresLocationPrompt = /\bask\b|location not in ticket/i.test(fName);
        const res = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.cpo_fault
             (master_version_id, fault_name, requires_location_prompt, is_service_only, active)
           VALUES ($1::bigint, $2, $3, $4, true)
           RETURNING id::text AS id`,
          [mv63Id, fName, requiresLocationPrompt, isServiceOnly],
        );
        faultIdByNameLower.set(fName.toLowerCase(), res.rows[0]!.id);
        faultsInserted++;
      }
    } else {
      const comps = await tx.query<{ id: string; component_name: string; trade_code: number }>(
        `SELECT id::text AS id, component_name, trade_code FROM tvastar.cpo_component
          WHERE master_version_id = $1::bigint AND active = true`,
        [mv63Id],
      );
      for (const r of comps.rows) {
        compIdByNameLower.set(r.component_name.toLowerCase(), {
          id: r.id,
          tradeCode: Number(r.trade_code),
        });
      }
      const faults = await tx.query<{ id: string; fault_name: string }>(
        `SELECT id::text AS id, fault_name FROM tvastar.cpo_fault
          WHERE master_version_id = $1::bigint AND active = true`,
        [mv63Id],
      );
      for (const r of faults.rows) faultIdByNameLower.set(r.fault_name.toLowerCase(), r.id);
      componentsInserted = comps.rows.length;
      faultsInserted = faults.rows.length;
    }

    let policyRulesInserted = 0;
    if (mv61Id === null) {
      mv61Id = await insertMasterVersion(
        tx,
        MASTER_KIND_CPO.POLICY_MATRIX,
        KEEPER_ROLE_POLICY,
        'Mohan Lock #1 (R05/R06) ratified FacilitiesAdmin 202 active policy rules',
      );
      for (const r of policyJson.normalized_rules) {
        const canonComp = resolveCanonicalCpoComponentName(r.component);
        const compEntry = compIdByNameLower.get(canonComp.toLowerCase());
        if (!compEntry) {
          throw new Error(
            `Unresolved CPO component "${r.component}" -> "${canonComp}" on ${r.rule_code}`,
          );
        }
        const siteKindCode = SITE_KIND_BY_NAME[r.site_kind] ?? SITE_KIND.ServiceHub;
        const bandCode = BAND_BY_CODE[r.entitlement_band] ?? CPO_ENTITLEMENT_BAND.E4;
        const containmentHours = CPO_ENTITLEMENT_HOURS[bandCode]!;
        const sevCode = CPO_SEVERITY.SEV_1_BUSINESS_STOPPED + (Number(r.severity) - 1) * 10;
        const faultId = faultIdByNameLower.get(r.failure.trim().toLowerCase()) ?? null;
        const isPlasterPaint =
          canonComp.toLowerCase() === 'paint' && /plaster|cure/i.test(r.failure);

        await tx.query(
          `INSERT INTO tvastar.cpo_policy_matrix_row (
             master_version_id, rule_code, site_kind_code, trade_code, component_id, fault_id,
             affected_code, extent_code, severity_code, entitlement_band_code,
             containment_hours, restoration_hours, bis_standard_ref, status_code, ratified_at,
             extra_fields_json
           ) VALUES ($1::bigint,$2,$3,$4,$5::bigint,$6::bigint,$7,NULL,$8,$9,$10,$11,$12,$13,now(),$14::jsonb)`,
          [
            mv61Id,
            r.rule_code,
            siteKindCode,
            compEntry.tradeCode,
            compEntry.id,
            faultId,
            resolveCpoAffectedCodeFromText(r.impact),
            sevCode,
            bandCode,
            containmentHours,
            isPlasterPaint ? 672 : null,
            isPlasterPaint ? 'IS 2395' : null,
            CPO_POLICY_ROW_STATUS.RATIFIED_ACTIVE,
            JSON.stringify({
              sheet_row: r.sheet_row,
              admin_hours: r.admin_hours,
              raw_department: r.department,
              raw_failure: r.failure,
              raw_impact: r.impact,
              raw_component: r.component,
              is_contested: r.is_contested ?? false,
            }),
          ],
        );
        policyRulesInserted++;
      }
    } else {
      policyRulesInserted = await countRows(tx, 'cpo_policy_matrix_row', mv61Id);
    }

    // Populate default_affected_code on List-61-covered components from their modal active rule
    // so 10-category SOS walks resolve out of the box without manual overrides.
    await tx.query(
      `UPDATE tvastar.cpo_component c
          SET default_affected_code = sub.affected_code
         FROM (
           SELECT DISTINCT ON (pmr.component_id)
                  pmr.component_id,
                  pmr.affected_code
             FROM tvastar.cpo_policy_matrix_row pmr
            WHERE pmr.master_version_id = $1::bigint
              AND pmr.status_code IN (6810, 6820)
              AND pmr.affected_code IS NOT NULL
            GROUP BY pmr.component_id, pmr.affected_code
            ORDER BY pmr.component_id, count(*) DESC, pmr.affected_code ASC
         ) sub
        WHERE c.id = sub.component_id
          AND c.default_affected_code IS NULL`,
      [mv61Id],
    );

    let rateCardRowsInserted = 0;
    let boqCeilingRowsCount = 0;
    if (mv62Id === null) {
      mv62Id = await insertMasterVersion(
        tx,
        MASTER_KIND_CPO.REPAIR_RATE_CARD,
        KEEPER_ROLE_RATE_CARD,
        'Initial Repair & Nagarabhavi ServiceHub BOQ Ceiling Rate Card seed (570 plausible rows)',
      );
      for (const row of rateJson.plausible_rows) {
        const compEntry = compIdByNameLower.get(row.component.toLowerCase());
        if (!compEntry) {
          throw new Error(`Unresolved rate-card component "${row.component}" on ${row.rate_code}`);
        }
        const isRefrig = row.failure.toLowerCase().includes('refrigerant');
        const faultLookupKey = isRefrig ? 'needs servicing' : row.failure.toLowerCase();
        const faultId = faultIdByNameLower.get(faultLookupKey);
        if (!faultId) {
          throw new Error(`Unresolved rate-card fault "${row.failure}" on ${row.rate_code}`);
        }
        const tradeCode = TRADE_BY_NAME[row.trade] ?? compEntry.tradeCode;
        const boqCeilingPaise =
          row.ceiling_rate_paise != null ? String(row.ceiling_rate_paise) : null;
        if (boqCeilingPaise !== null) boqCeilingRowsCount++;

        await tx.query(
          `INSERT INTO tvastar.cpo_repair_rate_card_row (
             master_version_id, rate_code, city_id, vendor_company_id, trade_code,
             component_id, fault_id, fault_subtype, unit_code,
             repair_rate_paise, boq_ceiling_paise, tax_bp, is_plausible, extra_fields_json
           ) VALUES ($1::bigint,$2,NULL,NULL,$3,$4::bigint,$5::bigint,$6,$7,NULL,$8::bigint,1800,true,$9::jsonb)`,
          [
            mv62Id,
            row.rate_code,
            tradeCode,
            compEntry.id,
            faultId,
            isRefrig ? 'refrigerant_recharge' : '',
            mapRateUnitCode(row.unit),
            boqCeilingPaise,
            JSON.stringify({
              sheet_row: row.sheet_row,
              raw_unit: row.unit,
              raw_failure: row.failure,
              cost_state: row.cost_state,
              boq_source_line: row.boq_source_line,
              guardrail_note: row.guardrail_note,
            }),
          ],
        );
        rateCardRowsInserted++;
      }
    } else {
      rateCardRowsInserted = await countRows(tx, 'cpo_repair_rate_card_row', mv62Id);
      const c = await tx.query<{ cnt: string }>(
        `SELECT count(*)::text AS cnt FROM tvastar.cpo_repair_rate_card_row
          WHERE master_version_id = $1::bigint AND boq_ceiling_paise IS NOT NULL`,
        [mv62Id],
      );
      boqCeilingRowsCount = Number(c.rows[0]?.cnt ?? '0');
    }

    return {
      componentsInserted,
      faultsInserted,
      policyRulesInserted,
      rateCardRowsInserted,
      boqCeilingRowsCount,
      alreadySeeded: taxonomyExisted && policyExisted && rateExisted,
    };
  });
}
