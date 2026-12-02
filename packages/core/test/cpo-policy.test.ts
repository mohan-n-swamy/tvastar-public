// packages/core/test/cpo-policy.test.ts
// C01 (016-tvastra-cpo-ticketing): policy clocks, CPO transition guards, 3D/BOQ/DLP resolver,
// repair-cost benchmark (INR_JOB 9164 vs INR_EACH 9174), alias normalisers, Lists 61/62/63 parsers.

import XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';

import {
  AI_FEATURE_KIND_CPO_CLASSIFIER,
  AI_FEATURE_KIND_CPO_INVOICE_PARSE,
  AUDIT_EVENT_CPO,
  CAPTURE_SOURCE,
  CPO_AFFECTED,
  CPO_COST_KIND,
  CPO_COST_STATUS,
  CPO_ENTITLEMENT_BAND,
  CPO_ENTITLEMENT_HOURS,
  CPO_EXTENT,
  CPO_INTAKE_SOURCE,
  CPO_ISSUE_LINK_KIND,
  CPO_ISSUE_STATUS,
  CPO_PROPOSAL_STATUS,
  CPO_RULE_STATUS,
  CPO_SEVERITY,
  CPO_TRADE,
  CPO_TRIAGE_STATE,
  CPO_WEEKLY_REPORT_STATUS,
  CPO_ZERO_COST_REASON,
  CPO_ZONE_3D,
  DOCUMENT_KIND_CPO,
  MASTER_KIND_CPO,
  NOTICE_KIND_CPO,
  OSTICKET_ENTITY_KIND,
  OSTICKET_SYNC_RUN_STATUS,
  OSTICKET_VISIBILITY_PRESET,
  REGISTERED_GUARD_KEYS,
  ROLE_CODE,
  ROLE_REPORTER,
  SITE_KIND,
  UNIT_CODE_INR_EACH,
  UNIT_CODE_INR_JOB,
  UNIT_CODE_INR_SQFT,
  deriveCpoPolicyClocks,
  evaluateRepairCostBenchmark,
  evaluateTransitionGuard,
  parseMasterListWorkbook,
  parsePolicyMatrixWorkbook61,
  parseRepairRateCardWorkbook62,
  parseTicketingTaxonomyWorkbook63,
  resolveCanonicalCpoComponentName,
  resolveCpoAffectedCodeFromText,
  resolveStore3dBoqDlpContext,
  type CpoPolicyRuleRow,
} from '../src/index.js';

const ANCHOR = '2026-12-01T00:00:00.000Z';

function rule(over: Partial<CpoPolicyRuleRow> & Pick<CpoPolicyRuleRow, 'id' | 'entitlementBandCode'>): CpoPolicyRuleRow {
  return {
    ruleCode: `R-${over.id}`,
    siteKindCode: SITE_KIND.LAB,
    tradeCode: CPO_TRADE.ELECTRICAL,
    componentId: '10',
    faultId: '20',
    affectedCode: CPO_AFFECTED.STAFF_WORKING_CONDITIONS,
    extentCode: null,
    severityCode: CPO_SEVERITY.SEV_3_CUSTOMER_IMPRESSION,
    containmentHours: CPO_ENTITLEMENT_HOURS[over.entitlementBandCode] ?? 0,
    restorationHours: null,
    bisStandardRef: null,
    statusCode: CPO_RULE_STATUS.RATIFIED_ACTIVE,
    ...over,
  };
}

const BASE_INPUT = {
  siteKindCode: SITE_KIND.LAB as number,
  tradeCode: CPO_TRADE.ELECTRICAL as number,
  componentId: '10',
  faultId: '20',
  affectedCode: CPO_AFFECTED.STAFF_WORKING_CONDITIONS as number,
  extentCode: CPO_EXTENT.SEVERAL_UNITS as number,
  safetyRisk: false,
  needsRestoration: false,
  clockAnchorUtc: ANCHOR,
};

function sheetBuffer(rows: unknown[][], bookType: 'xlsx' | 'csv' = 'xlsx'): Buffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Sheet1');
  return XLSX.write(wb, { type: 'buffer', bookType }) as Buffer;
}

describe('CPO code constants', () => {
  it('exports every family with no 85xx code and no cross-family collisions', () => {
    const families: Record<string, Record<string, number>> = {
      CPO_ZONE_3D, CPO_TRADE, OSTICKET_ENTITY_KIND, OSTICKET_SYNC_RUN_STATUS, OSTICKET_VISIBILITY_PRESET,
      CPO_INTAKE_SOURCE, SITE_KIND, CPO_SEVERITY, CPO_ENTITLEMENT_BAND, CPO_COST_STATUS, CPO_ZERO_COST_REASON,
      CPO_COST_KIND, CPO_TRIAGE_STATE, CPO_AFFECTED, CPO_EXTENT, CPO_PROPOSAL_STATUS, CPO_RULE_STATUS,
      CPO_WEEKLY_REPORT_STATUS, CPO_ISSUE_STATUS, CPO_ISSUE_LINK_KIND, DOCUMENT_KIND_CPO, MASTER_KIND_CPO,
      AUDIT_EVENT_CPO,
    };
    const seen = new Map<number, string>();
    for (const [family, map] of Object.entries(families)) {
      for (const [name, code] of Object.entries(map)) {
        expect(code >= 8500 && code < 8600, `${family}.${name}=${code} is 85xx`).toBe(false);
        const prior = seen.get(code);
        expect(prior === undefined, `${family}.${name}=${code} collides with ${prior}`).toBe(true);
        seen.set(code, `${family}.${name}`);
      }
    }
    expect(ROLE_REPORTER).toBe(9026);
    expect(AI_FEATURE_KIND_CPO_CLASSIFIER).toBe(9859);
    expect(AI_FEATURE_KIND_CPO_INVOICE_PARSE).toBe(9860);
    expect(NOTICE_KIND_CPO.TASK_OR_REMINDER).toBe(9525);
    expect(CPO_ENTITLEMENT_HOURS).toEqual({ 4910: 8, 4920: 24, 4930: 72, 4940: 168, 4950: 336 });
  });
});

describe('deriveCpoPolicyClocks (R05, R06, CPO-06, CPO-07)', () => {
  it('maps E1..E5 strictly to 8/24/72/168/336 h and anchors slaDueAtUtc', () => {
    const bands = [
      [CPO_ENTITLEMENT_BAND.E1, 8],
      [CPO_ENTITLEMENT_BAND.E2, 24],
      [CPO_ENTITLEMENT_BAND.E3, 72],
      [CPO_ENTITLEMENT_BAND.E4, 168],
      [CPO_ENTITLEMENT_BAND.E5, 336],
    ] as const;
    for (const [band, hours] of bands) {
      const out = deriveCpoPolicyClocks({ ...BASE_INPUT, rules: [rule({ id: 1, entitlementBandCode: band })] });
      expect(out.matched).toBe(true);
      expect(out.entitlementBandCode).toBe(band);
      expect(out.containmentHours).toBe(hours);
      expect(out.slaDueAtUtc).toBe(new Date(Date.parse(ANCHOR) + hours * 3_600_000).toISOString());
      expect(out.isClockRatified).toBe(true);
    }
  });

  it('puts the 672h IS 2395 cure only on restorationHours; containment stays 336 (E5)', () => {
    const out = deriveCpoPolicyClocks({
      ...BASE_INPUT,
      needsRestoration: true,
      rules: [rule({ id: 1, entitlementBandCode: CPO_ENTITLEMENT_BAND.E5, restorationHours: 24, bisStandardRef: 'IS 2395' })],
    });
    expect(out.containmentHours).toBe(336);
    expect(out.restorationHours).toBe(672);
    expect(out.restorationDueAtUtc).toBe(new Date(Date.parse(ANCHOR) + 672 * 3_600_000).toISOString());
    expect(out.needsRestoration).toBe(true);

    const paint = deriveCpoPolicyClocks({
      ...BASE_INPUT,
      isPaintOverNewPlaster: true,
      rules: [rule({ id: 2, entitlementBandCode: CPO_ENTITLEMENT_BAND.E4 })],
    });
    expect(paint.containmentHours).toBe(168);
    expect(paint.restorationHours).toBe(672);
  });

  it('applies the CPO-07 safety floor (4840 -> 4820) and never lowers a Sev 1', () => {
    const r4840 = rule({ id: 1, entitlementBandCode: CPO_ENTITLEMENT_BAND.E3, severityCode: CPO_SEVERITY.SEV_4_OPERATOR_INCONVENIENCE });
    expect(deriveCpoPolicyClocks({ ...BASE_INPUT, safetyRisk: true, rules: [r4840] }).severityCode).toBe(4820);
    expect(deriveCpoPolicyClocks({ ...BASE_INPUT, safetyRisk: false, rules: [r4840] }).severityCode).toBe(4840);
    const r4810 = rule({ id: 2, entitlementBandCode: CPO_ENTITLEMENT_BAND.E1, severityCode: CPO_SEVERITY.SEV_1_BUSINESS_STOPPED });
    expect(deriveCpoPolicyClocks({ ...BASE_INPUT, safetyRisk: true, rules: [r4810] }).severityCode).toBe(4810);
  });

  it('resolves R06 ServiceHub extent splits for Registration/Wi-Fi and Washroom', () => {
    const occ = { ...BASE_INPUT, siteKindCode: SITE_KIND.ServiceHub as number };
    const wifi = rule({
      id: 1, siteKindCode: SITE_KIND.ServiceHub, entitlementBandCode: CPO_ENTITLEMENT_BAND.E2,
      affectedCode: CPO_AFFECTED.PATIENT_REGISTRATION_OPS, severityCode: CPO_SEVERITY.SEV_2_BUSINESS_IMPAIRED_OR_SAFETY,
    });
    expect(
      deriveCpoPolicyClocks({ ...occ, affectedCode: CPO_AFFECTED.PATIENT_REGISTRATION_OPS, extentCode: CPO_EXTENT.ALL_OR_SOLE_UNIT_NO_WORKAROUND, rules: [wifi] }).severityCode,
    ).toBe(4820);
    expect(
      deriveCpoPolicyClocks({ ...occ, affectedCode: CPO_AFFECTED.PATIENT_REGISTRATION_OPS, extentCode: CPO_EXTENT.ONE_REDUNDANT_OR_HOTSPOT_WORKING, rules: [wifi] }).severityCode,
    ).toBe(4830);
    const wash = rule({
      id: 2, siteKindCode: SITE_KIND.ServiceHub, entitlementBandCode: CPO_ENTITLEMENT_BAND.E1,
      affectedCode: CPO_AFFECTED.SAMPLE_COLLECTION_WASHROOM, severityCode: CPO_SEVERITY.SEV_2_BUSINESS_IMPAIRED_OR_SAFETY,
    });
    expect(
      deriveCpoPolicyClocks({ ...occ, affectedCode: CPO_AFFECTED.SAMPLE_COLLECTION_WASHROOM, extentCode: CPO_EXTENT.ALL_OR_SOLE_UNIT_NO_WORKAROUND, rules: [wash] }).severityCode,
    ).toBe(4810);
  });

  it('picks the most specific rule, filters by site kind, ignores superseded rows, returns matched=false otherwise', () => {
    const generic = rule({ id: 1, entitlementBandCode: CPO_ENTITLEMENT_BAND.E5, faultId: null, affectedCode: null });
    const exact = rule({ id: 2, entitlementBandCode: CPO_ENTITLEMENT_BAND.E2, extentCode: CPO_EXTENT.SEVERAL_UNITS });
    const otherSite = rule({ id: 3, siteKindCode: SITE_KIND.ServiceHub, entitlementBandCode: CPO_ENTITLEMENT_BAND.E1 });
    const superseded = rule({ id: 4, entitlementBandCode: CPO_ENTITLEMENT_BAND.E1, extentCode: CPO_EXTENT.SEVERAL_UNITS, statusCode: CPO_RULE_STATUS.SUPERSEDED_VERSION });
    const out = deriveCpoPolicyClocks({ ...BASE_INPUT, rules: [generic, exact, otherSite, superseded] });
    expect(out.winningRuleId).toBe('2');
    expect(out.containmentHours).toBe(24);

    const none = deriveCpoPolicyClocks({ ...BASE_INPUT, componentId: '999', rules: [generic, exact] });
    expect(none.matched).toBe(false);
    expect(none.entitlementBandCode).toBe(0);
    expect(none.containmentHours).toBe(0);
    expect(none.slaDueAtUtc).toBeNull();
  });

  it('accepts raw snake_case SQL rows without siteKindCode/clockAnchorUtc (C06 caller shape) and sticky overrides', () => {
    const out = deriveCpoPolicyClocks({
      tradeCode: CPO_TRADE.ELECTRICAL,
      componentId: 10,
      faultId: 20,
      affectedCode: CPO_AFFECTED.STAFF_WORKING_CONDITIONS,
      extentCode: CPO_EXTENT.SEVERAL_UNITS,
      safetyRisk: false,
      activeRetentionRecordId: 77,
      rules: [
        {
          id: '5', rule_code: 'SQL-1', site_kind_code: 4720, trade_code: 3730, component_id: '10', fault_id: '20',
          affected_code: 5921, extent_code: null, severity_code: 4830, entitlement_band_code: 4930,
          restoration_hours: null, bis_standard_ref: null, status_code: 6820, master_version_id: '9',
        },
      ],
    });
    expect(out.matched).toBe(true);
    expect(out.policyMasterVersionId).toBe('9');
    expect(out.activeRetentionRecordId).toBe('77');
    expect(out.generatedSubject).toContain('component 10');

    const ov = deriveCpoPolicyClocks({
      ...BASE_INPUT,
      safetyRisk: false,
      latestOverride: { overriddenSeverityCode: 4810 },
      rules: [rule({ id: 1, entitlementBandCode: CPO_ENTITLEMENT_BAND.E3 })],
    });
    expect(ov.severityCode).toBe(4810);
  });
});

describe('evaluateTransitionGuard: CPO guards (DMW-188, DMW-190, DMW-231, CPO-06, R08)', () => {
  const camera = { cameraPhotoPresent: true, captureSourceCode: CAPTURE_SOURCE.CAMERA };

  it('registers every CPO guard key in REGISTERED_GUARD_KEYS', () => {
    for (const k of [
      'cpo_bis_cure_restoration_floor', 'cpo_camera_proof_required', 'cpo_over_ceiling_decision_reason',
      'cpo_refuse_reason_min_5', 'cpo_reopen_fresh_proof', 'cpo_rework_reason_min_10',
      'cpo_site_confirmer_or_reporter', 'cpo_store_closed_past_undo',
    ]) {
      expect(REGISTERED_GUARD_KEYS.has(k), k).toBe(true);
    }
  });

  it('cpo_camera_proof_required needs a live camera capture', () => {
    const noPhoto = evaluateTransitionGuard('cpo_camera_proof_required', { cameraPhotoPresent: false });
    expect(noPhoto.allowed).toBe(false);
    if (!noPhoto.allowed) expect(noPhoto.code).toBe('CAMERA_PROOF_REQUIRED');
    expect(evaluateTransitionGuard('cpo_camera_proof_required', camera).allowed).toBe(true);
  });

  it('cpo_bis_cure_restoration_floor blocks before the floor elapses and honours override', () => {
    const base = {
      ...camera,
      needsRestoration: true,
      restorationFloorHours: 672,
      containedAtUtc: '2026-12-01T00:00:00.000Z',
    };
    const early = evaluateTransitionGuard('cpo_bis_cure_restoration_floor', { ...base, nowUtc: '2026-12-10T00:00:00.000Z' });
    expect(early.allowed).toBe(false);
    if (!early.allowed) expect(early.reason).toBe('BIS_CURE_FLOOR_NOT_ELAPSED');
    expect(evaluateTransitionGuard('cpo_bis_cure_restoration_floor', { ...base, nowUtc: '2026-12-29T00:00:00.000Z' }).allowed).toBe(true);
    expect(evaluateTransitionGuard('cpo_bis_cure_restoration_floor', { ...base, nowUtc: '2026-12-10T00:00:00.000Z', cureOverrideApproved: true }).allowed).toBe(true);
    expect(evaluateTransitionGuard('cpo_bis_cure_restoration_floor', { ...base, nowUtc: undefined }).allowed).toBe(false);
  });

  it('cpo_site_confirmer_or_reporter: ServiceHub needs 9014, Lab needs the 9026 reporter, guest needs 9012/9013, executor never self-confirms', () => {
    const occStoreMgr = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.ServiceHub, actorRoleCodes: [ROLE_CODE.STORE_MANAGER], actorUserId: 5, assignedToUserId: 9,
    });
    expect(occStoreMgr.allowed).toBe(true);
    const occOther = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.ServiceHub, actorRoleCodes: [ROLE_CODE.CITY_FM], actorUserId: 5, assignedToUserId: 9,
    });
    expect(occOther.allowed).toBe(false);
    if (!occOther.allowed) expect(occOther.reason).toBe('OCC_REQUIRES_STORE_MGR_CONFIRMATION');

    const labReporter = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.LAB, actorRoleCodes: [ROLE_REPORTER], actorUserId: 5, reporterUserId: 5, assignedToUserId: 9,
    });
    expect(labReporter.allowed).toBe(true);
    const labStranger = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.LAB, actorRoleCodes: [ROLE_REPORTER], actorUserId: 6, reporterUserId: 5, assignedToUserId: 9,
    });
    expect(labStranger.allowed).toBe(false);

    const guestCityFm = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.OFFICE, actorRoleCodes: [ROLE_CODE.CITY_FM], actorUserId: 5, reporterUserId: null, assignedToUserId: 9,
    });
    expect(guestCityFm.allowed).toBe(true);

    const selfConfirm = evaluateTransitionGuard('cpo_site_confirmer_or_reporter', {
      siteKindCode: SITE_KIND.ServiceHub, actorRoleCodes: [ROLE_CODE.STORE_MANAGER], actorUserId: 9, assignedToUserId: 9,
    });
    expect(selfConfirm.allowed).toBe(false);
    if (!selfConfirm.allowed) expect(selfConfirm.reason).toBe('EXECUTOR_CANNOT_SELF_CONFIRM');
  });

  it('enforces rework >=10, refuse >=5 and reopen reason/fresh-proof rules', () => {
    expect(evaluateTransitionGuard('cpo_rework_reason_min_10', { reasonText: 'too short' }).allowed).toBe(false);
    expect(evaluateTransitionGuard('cpo_rework_reason_min_10', { reasonText: 'paint still peeling' }).allowed).toBe(true);
    expect(evaluateTransitionGuard('cpo_refuse_reason_min_5', { reasonText: ' no ' }).allowed).toBe(false);
    expect(evaluateTransitionGuard('cpo_refuse_reason_min_5', { reasonText: 'leaks' }).allowed).toBe(true);

    const closedToReopened = { fromCode: CPO_ISSUE_STATUS.CLOSED_AND_ACCEPTED, toCode: CPO_ISSUE_STATUS.REOPENED_FAILED_FIX };
    expect(evaluateTransitionGuard('cpo_reopen_fresh_proof', { ...closedToReopened, reasonText: 'abc' }).allowed).toBe(false);
    expect(evaluateTransitionGuard('cpo_reopen_fresh_proof', { ...closedToReopened, reasonText: 'leak is back' }).allowed).toBe(true);
    expect(evaluateTransitionGuard('cpo_reopen_fresh_proof', { ...closedToReopened, reasonText: 'x'.repeat(501) }).allowed).toBe(false);

    const reAssign = { fromCode: CPO_ISSUE_STATUS.REOPENED_FAILED_FIX, toCode: CPO_ISSUE_STATUS.ASSIGNED_IN_PROGRESS, ...camera };
    expect(evaluateTransitionGuard('cpo_reopen_fresh_proof', reAssign).allowed).toBe(false);
    const stale = evaluateTransitionGuard('cpo_reopen_fresh_proof', { ...reAssign, repairProofFileId: 'f1', priorRepairProofFileId: 'f1' });
    expect(stale.allowed).toBe(false);
    if (!stale.allowed) expect(stale.reason).toBe('STALE_REPAIR_PROOF_REUSED');
    expect(evaluateTransitionGuard('cpo_reopen_fresh_proof', { ...reAssign, repairProofFileId: 'f2', priorRepairProofFileId: 'f1' }).allowed).toBe(true);
  });
});

describe('resolveStore3dBoqDlpContext (R10, R11)', () => {
  const component = {
    id: '10', tradeCode: CPO_TRADE.HVAC, boqPackageCode: 9154, buildPoTypeCode: 9103, assetCategoryCode: 9581,
    defaultZone3dCode: CPO_ZONE_3D.LAB_PROCESSING, catalogueCodePrefix: 'HVAC', checksDlpRetention: true, checksAssetWarranty: true,
  };

  it('links 3D zone, BOQ line, active DLP retention (6301) and asset warranty', () => {
    const out = resolveStore3dBoqDlpContext({
      component,
      asOfDateIst: '2026-12-01',
      pinXBp: 2500,
      pinYBp: 20000,
      walkthroughPairs: [{ id: 'wp1', viewKey: 'lab_bench_main', renderFileId: 'f1' }],
      storeBoqLines: [
        { id: 'b1', itemCode: 'CIV-01', packageCode: 9151, title: 'x', specification: 'x' },
        { id: 'b2', itemCode: 'HVAC-AC-1', packageCode: 9154, title: 'AC', specification: '1.5T' },
      ],
      storeAssets: [{ id: 'a1', categoryCode: 9581, qrCode: 'QR1', warrantyExpiryOn: '2027-03-01' }],
      vendorAllocations: [{ poTypeCode: 9103, vendorCompanyId: 'v1' }],
      retentionRecords: [{ id: 'r1', vendorCompanyId: 'v1', statusCode: 6301, releaseDueDate: '2027-01-01' }],
    });
    expect(out).toMatchObject({
      zone3dCode: 3640, walkthroughPhotoPairId: 'wp1', pinXBp: 2500, pinYBp: null, storeBoqLineId: 'b2',
      boqPackageCode: 9154, buildPoTypeCode: 9103, buildVendorCompanyId: 'v1', retentionRecordId: 'r1',
      activeRetentionRecordId: 'r1', dlpActive: true, assetId: 'a1', assetWarrantyActive: true,
    });
  });

  it('reports DLP/warranty inactive once released/expired, and tolerates the slim C06 caller shape', () => {
    const out = resolveStore3dBoqDlpContext({
      component,
      asOfDateIst: '2028-01-01',
      walkthroughPairs: [],
      storeBoqLines: [],
      storeAssets: [{ id: 'a1', categoryCode: 9581, qrCode: 'QR1', warrantyExpiryOn: '2027-03-01' }],
      vendorAllocations: [{ poTypeCode: 9103, vendorCompanyId: 'v1' }],
      retentionRecords: [{ id: 'r1', vendorCompanyId: 'v1', statusCode: 6304, releaseDueDate: '2027-01-01' }],
    });
    expect(out.dlpActive).toBe(false);
    expect(out.assetWarrantyActive).toBe(false);

    const slim = resolveStore3dBoqDlpContext({ storeId: '5', zone3dCode: 3610, storeBoqLineId: null, assetId: null });
    expect(slim.zone3dCode).toBe(3610);
    expect(slim.activeRetentionRecordId).toBeNull();
    expect(slim.boqPackageCode).toBeNull();
  });
});

describe('evaluateRepairCostBenchmark (INR_JOB 9164 vs INR_EACH 9174 guard)', () => {
  const acReplace = {
    id: 'rc-each', cityId: null, vendorCompanyId: null, componentId: '10', faultId: '20', faultSubtype: '',
    unitCode: UNIT_CODE_INR_EACH as number, repairRatePaise: null, boqCeilingPaise: 8_081_200n, isPlausible: true,
  };
  const acService = {
    id: 'rc-job', cityId: null, vendorCompanyId: null, componentId: '10', faultId: '20', faultSubtype: '',
    unitCode: UNIT_CODE_INR_JOB as number, repairRatePaise: 250_000n, boqCeilingPaise: null, isPlausible: true,
  };

  it('never applies a 9174 replacement ceiling to a 9164 servicing job', () => {
    const out = evaluateRepairCostBenchmark({
      grossPaise: 900_000n, cityId: 'c1', vendorCompanyId: null, componentId: '10', faultId: '20',
      faultName: 'Needs servicing', faultSubtype: 'refrigerant_recharge', billedUnitCode: UNIT_CODE_INR_JOB, candidates: [acReplace],
    });
    expect(out.rateCardRowId).toBeNull();
    expect(out.unitGuardSkippedReplacementCeiling).toBe(true);
    expect(out.statusCode).toBe(CPO_COST_STATUS.VERIFIED_WITHIN_RATE_CARD);
  });

  it('flags an over-ceiling servicing bill as 5730 and an over-ceiling 9174 replacement quote as 5730', () => {
    const svc = evaluateRepairCostBenchmark({
      grossPaise: 300_000n, cityId: 'c1', vendorCompanyId: null, componentId: '10', faultId: '20',
      faultName: 'Needs servicing', billedUnitCode: UNIT_CODE_INR_JOB, candidates: [acReplace, acService],
    });
    expect(svc.rateCardRowId).toBe('rc-job');
    expect(svc.statusCode).toBe(5730);
    expect(svc.benchmarkDeltaBp).toBe(2000);

    const repl = evaluateRepairCostBenchmark({
      grossPaise: 9_000_000n, cityId: 'c1', vendorCompanyId: null, componentId: '10', faultId: '20',
      faultName: 'Compressor failed', billedUnitCode: UNIT_CODE_INR_EACH, candidates: [acReplace, acService],
    });
    expect(repl.rateCardRowId).toBe('rc-each');
    expect(repl.referenceCeilingPaise).toBe(8_081_200n);
    expect(repl.statusCode).toBe(5730);

    const within = evaluateRepairCostBenchmark({
      grossPaise: 8_000_000n, cityId: 'c1', vendorCompanyId: null, componentId: '10', faultId: '20',
      faultName: 'Compressor failed', billedUnitCode: UNIT_CODE_INR_EACH, candidates: [acReplace],
    });
    expect(within.statusCode).toBe(5720);
  });

  it('accepts a single pre-filtered rate-card row (C07 caller shape) and null = no match', () => {
    const hit = evaluateRepairCostBenchmark({
      grossPaise: 500_000n,
      invoiceUnitCode: UNIT_CODE_INR_JOB,
      hasUploadedPoLine: false,
      rateCardRow: { id: 'x', unitCode: UNIT_CODE_INR_JOB, repairRatePaise: 250_000n, boqCeilingPaise: null },
    });
    expect(hit.statusCode).toBe(5730);
    expect(hit.rateCardRowId).toBe('x');
    const miss = evaluateRepairCostBenchmark({ grossPaise: 500_000n, invoiceUnitCode: null, rateCardRow: null });
    expect(miss.statusCode).toBe(5720);
    expect(miss.rateCardRowId).toBeNull();
    expect(UNIT_CODE_INR_SQFT).toBe(9161);
  });
});

describe('FacilitiesAdmin alias + impact normalisers', () => {
  it('maps raw sheet labels to canonical component names and impact text to 59xx', () => {
    expect(resolveCanonicalCpoComponentName('  Air Conditioning ')).toBe('AC (split / window / cassette)');
    expect(resolveCanonicalCpoComponentName('Totally new thing')).toBe('Totally new thing');
    expect(resolveCpoAffectedCodeFromText('Urine sample collection halts')).toBe(CPO_AFFECTED.SAMPLE_COLLECTION_WASHROOM);
    expect(resolveCpoAffectedCodeFromText('Cold chain spoilage')).toBe(CPO_AFFECTED.SAMPLE_INTEGRITY_COLD_CHAIN);
    expect(resolveCpoAffectedCodeFromText('')).toBeNull();
    expect(resolveCpoAffectedCodeFromText('something else')).toBe(CPO_AFFECTED.STAFF_WORKING_CONDITIONS);
  });
});

describe('Lists 61 / 62 / 63 parsers (9810 deterministic, 9820/9858 fallback, DMW-457, DMW-458)', () => {
  const H61 = ['Rule Code', 'Location', 'Department', 'Component', 'Failure', 'Impact', 'Extent', 'Severity', 'Entitlement', 'Entitlement Hours', 'Restoration Hours', 'BIS Standard', 'Owner Note'];

  it('parses List 61, keeps unmapped columns in extra_fields_json, derives codes', () => {
    const buf = sheetBuffer([
      H61,
      ['P-1', 'ServiceHub', 'Electrical', 'MCB / DB breaker failure', 'Tripping', 'Payment halts daily', 'all', 2, 'E1', 8, '', '', 'from FacilitiesAdmin'],
      ['P-2', 'Lab', 'Civil', 'Paint', 'Peeling', 'aesthetic', '', 4, 'E5', 336, 672, 'IS 2395', ''],
    ]);
    const out = parsePolicyMatrixWorkbook61(buf);
    expect(out.status).toBe('parsed');
    if (out.status !== 'parsed') return;
    expect(out.parserKindCode).toBe(9810);
    expect(out.documentKindCode).toBe(9369);
    expect(out.rows).toHaveLength(2);
    expect(out.rows[0]).toMatchObject({
      rule_code: 'P-1', site_kind_code: 4710, trade_code: 3730, component_name: 'MCB / DB breaker',
      severity_code: 4820, entitlement_band_code: 4910, containment_hours: 8, extent_code: 5983,
      status_code: 6820,
    });
    expect(out.rows[0]?.extra_fields_json).toEqual({ 'Owner Note': 'from FacilitiesAdmin' });
    expect(out.rows[1]).toMatchObject({ entitlement_band_code: 4950, containment_hours: 336, restoration_hours: 672, bis_standard_ref: 'IS 2395' });
    expect(out.extra_columns).toEqual(['Owner Note']);
  });

  it('rejects swapped E1/8 cells, band-hour mismatches and catch-all components with 422', () => {
    const swapped = parsePolicyMatrixWorkbook61(
      sheetBuffer([H61, ['P-1', 'ServiceHub', 'Electrical', 'Wall', 'Crack', 'x', '', 3, 8, 'E1', '', '', '']]),
    );
    expect(swapped.status).toBe('validation_failed');
    if (swapped.status === 'validation_failed') {
      expect(swapped.httpStatus).toBe(422);
      const reasons = swapped.field_errors.map((e) => e.reason).join('|');
      expect(reasons).toContain('SWAPPED_BAND_AND_HOURS');
      expect(reasons).toContain('INVALID_BAND');
    }
    const mismatch = parsePolicyMatrixWorkbook61(
      sheetBuffer([H61, ['P-1', 'Lab', 'Civil', 'Wall', 'Crack', 'x', '', 3, 'E5', 760, '', '', '']]),
    );
    expect(mismatch.status).toBe('validation_failed');
    if (mismatch.status === 'validation_failed') {
      expect(mismatch.field_errors[0]?.reason).toContain('BAND_HOURS_MISMATCH');
    }
    const catchAll = parsePolicyMatrixWorkbook61(
      sheetBuffer([H61, ['P-1', 'Lab', 'Civil', 'Other', 'Crack', 'x', '', 3, 'E3', 72, '', '', '']]),
    );
    expect(catchAll.status).toBe('validation_failed');
  });

  it('falls back to the Haiku layout path (9820/9858) on unknown headers', () => {
    const out = parsePolicyMatrixWorkbook61(sheetBuffer([['foo', 'bar'], ['1', '2']]));
    expect(out.status).toBe('needs_ai_layout_fallback');
    if (out.status === 'needs_ai_layout_fallback') {
      expect(out.parserKindCode).toBe(9820);
      expect(out.featureKindCode).toBe(9858);
    }
  });

  it('parses List 62, maps refrigerant top-up to a servicing row, and refuses INR_EACH ceilings on servicing', () => {
    const H62 = ['Rate Code', 'City', 'Trade', 'Component', 'Failure', 'Unit', 'Repair Rate', 'Ceiling Rate', 'Vendor Quote Ref'];
    const ok = parseRepairRateCardWorkbook62(
      sheetBuffer([
        H62,
        ['RC-1', 'BLR', 'HVAC', 'Air Conditioning', 'Refrigerant top-up', '₹/job', '2500.50', '', 'Q-1'],
        ['RC-2', '', 'HVAC', 'Air Conditioning', 'Compressor failed', 'Each', '', '80812', ''],
      ]),
    );
    expect(ok.status).toBe('parsed');
    if (ok.status === 'parsed') {
      expect(ok.documentKindCode).toBe(9380);
      expect(ok.rows[0]).toMatchObject({
        fault_name: 'Needs servicing', fault_subtype: 'refrigerant_recharge', unit_code: 9164,
        repair_rate_paise: '250050', boq_ceiling_paise: null, component_name: 'AC (split / window / cassette)',
      });
      expect(ok.rows[0]?.extra_fields_json).toEqual({ 'Vendor Quote Ref': 'Q-1' });
      expect(ok.rows[1]).toMatchObject({ unit_code: 9174, boq_ceiling_paise: '8081200' });
    }
    const bad = parseRepairRateCardWorkbook62(
      sheetBuffer([H62, ['RC-3', '', 'HVAC', 'Air Conditioning', 'Needs servicing', 'Each', '', '80812', '']]),
    );
    expect(bad.status).toBe('validation_failed');
    if (bad.status === 'validation_failed') {
      expect(bad.field_errors[0]?.reason).toContain('REPLACEMENT_UNIT_ON_SERVICING_FAULT');
    }
  });

  it('parses List 63, rejects catch-all components and unknown trades, and dispatches 61/62/63 via parseMasterListWorkbook', () => {
    const H63 = ['Trade', 'Component', 'Fault', 'BOQ Package Code', 'Build PO Type Code', 'Zone Code', 'Site Exclusion Mask', 'Active', 'Note'];
    const ok = parseTicketingTaxonomyWorkbook63(
      sheetBuffer([H63, ['HVAC', 'AC (split / window / cassette)', 'Not cooling', 9154, 9103, 3640, 1, 'yes', 'n1']]),
    );
    expect(ok.status).toBe('parsed');
    if (ok.status === 'parsed') {
      expect(ok.rows[0]).toMatchObject({
        trade_code: 3740, boq_package_code: 9154, build_po_type_code: 9103, default_zone_3d_code: 3640,
        site_exclusion_mask: 1, active: true,
      });
      expect(ok.rows[0]?.extra_fields_json).toEqual({ Note: 'n1' });
    }
    const catchAll = parseTicketingTaxonomyWorkbook63(sheetBuffer([H63, ['Civil', 'General', '', '', '', '', '', '', '']]));
    expect(catchAll.status).toBe('validation_failed');
    const badTrade = parseTicketingTaxonomyWorkbook63(sheetBuffer([H63, ['Plumbng', 'Tap', '', '', '', '', '', '', '']]));
    expect(badTrade.status).toBe('validation_failed');

    expect(parseMasterListWorkbook(63, sheetBuffer([H63, ['IT', 'POS terminal', '', '', '', '', '', '', '']]))).toMatchObject({ status: 'parsed', listNo: 63 });
    expect(parseMasterListWorkbook(61, sheetBuffer([['foo'], ['1']]))).toMatchObject({ status: 'needs_ai_layout_fallback' });
    expect(parseMasterListWorkbook(62, sheetBuffer([['foo'], ['1']]))).toMatchObject({ status: 'needs_ai_layout_fallback' });
    expect(parseMasterListWorkbook(64, sheetBuffer([['foo'], ['1']]))).toMatchObject({ status: 'rejected', httpStatus: 404 });
  });
});
