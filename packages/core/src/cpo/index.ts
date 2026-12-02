// packages/core/src/cpo/index.ts
// Pure deterministic CPO policy engine, 3D/BOQ/DLP spine resolver, and repair cost benchmarker
// (016-tvastra-cpo-ticketing, C01). Zero DB, HTTP, filesystem, or @tvastar/ai imports (A1).
//
// Caller-compat note: C03 (worker) calls the canonical camelCase shapes; C06 (intake) and C07 (costs)
// call slimmer shapes (no siteKindCode / anchor / candidate list, raw snake_case SQL rows). Every
// widened-input field below is OPTIONAL and every extra output field is additive so both compile.

import {
  CPO_AFFECTED,
  CPO_ENTITLEMENT_HOURS,
  CPO_EXTENT,
  CPO_ISSUE_COST_STATUS,
  CPO_POLICY_ROW_STATUS,
  CPO_SEVERITY,
  CPO_ZONE_3D,
  PO_TYPE,
  RETENTION_STATUS,
  SITE_KIND,
} from '../codes.js';

// --- Policy clock engine (CPO-01, CPO-06, CPO-07, R05, R06) ---------------------------------------

export interface CpoPolicyRuleRow {
  readonly id: string | number;
  readonly ruleCode: string;
  readonly siteKindCode: number;
  readonly tradeCode: number;
  readonly componentId: string | number;
  readonly faultId: string | number | null;
  readonly affectedCode: number | null;
  readonly extentCode: number | null;
  readonly severityCode: number;
  readonly entitlementBandCode: number;
  readonly containmentHours: number;
  readonly restorationHours: number | null;
  readonly bisStandardRef: string | null;
  readonly statusCode: number; // 6810 Draft | 6820 Ratified Active
  readonly masterVersionId?: string | number | null;
}

/** Either the canonical camelCase row or a raw `tvastar.cpo_policy_matrix_row` snake_case SQL row. */
export type CpoPolicyRuleInput = CpoPolicyRuleRow | Readonly<Record<string, unknown>>;

export interface CpoStickyOverride {
  readonly overriddenTradeCode?: number | null;
  readonly overriddenComponentId?: string | number | null;
  readonly overriddenFaultId?: string | number | null;
  readonly overriddenAffectedCode?: number | null;
  readonly overriddenSeverityCode?: number | null;
  readonly overriddenSafetyRisk?: boolean | null;
}

export interface DeriveCpoPolicyInput {
  /** Optional: when omitted, rules are not filtered by site kind (C06 callers). */
  readonly siteKindCode?: number | null;
  readonly tradeCode: number;
  readonly componentId: string | number;
  readonly faultId: string | number;
  readonly affectedCode: number;
  readonly extentCode: number;
  readonly safetyRisk: boolean;
  /** Optional: defaults to `restorationHours != null` on the winning rule. */
  readonly needsRestoration?: boolean;
  readonly isPaintOverNewPlaster?: boolean;
  /** Optional: defaults to the current instant (callers should pass the osTicket/ticket creation time). */
  readonly clockAnchorUtc?: Date | string | null;
  readonly rules: readonly CpoPolicyRuleInput[];
  readonly latestOverride?: CpoStickyOverride | null;
  /** Passed through to `activeRetentionRecordId` on the result. */
  readonly activeRetentionRecordId?: string | number | null;
  /** Optional display names used only to build `generatedSubject`. */
  readonly componentName?: string | null;
  readonly faultName?: string | null;
}

export interface DerivedCpoPolicyClocks {
  readonly matched: boolean;
  readonly winningRuleId: string | null;
  readonly winningRuleCode: string | null;
  readonly policyMasterVersionId: string | null;
  readonly effectiveTradeCode: number;
  readonly effectiveComponentId: string;
  readonly effectiveFaultId: string;
  readonly effectiveAffectedCode: number;
  readonly effectiveSafetyRisk: boolean;
  readonly severityCode: number | null;
  /** 0 when `matched === false` (sentinel; never a valid 49xx code). */
  readonly entitlementBandCode: number;
  readonly isClockRatified: boolean;
  /** 0 when `matched === false` (sentinel). */
  readonly containmentHours: number;
  readonly slaDueAtUtc: string | null;
  readonly restorationHours: number | null;
  readonly restorationDueAtUtc: string | null;
  readonly needsRestoration: boolean;
  readonly bisStandardRef: string | null;
  readonly activeRetentionRecordId: string | null;
  readonly generatedSubject: string;
}

interface NormalisedRule {
  readonly id: string;
  readonly ruleCode: string;
  readonly siteKindCode: number;
  readonly tradeCode: number;
  readonly componentId: string;
  readonly faultId: string | null;
  readonly affectedCode: number | null;
  readonly extentCode: number | null;
  readonly severityCode: number;
  readonly entitlementBandCode: number;
  readonly restorationHours: number | null;
  readonly bisStandardRef: string | null;
  readonly statusCode: number;
  readonly masterVersionId: string | null;
}

function pick(row: Readonly<Record<string, unknown>>, camel: string, snake: string): unknown {
  const v = row[camel];
  return v !== undefined ? v : row[snake];
}

function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function toStr(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return String(v);
}

function normaliseRule(input: CpoPolicyRuleInput): NormalisedRule | null {
  const r = input as Readonly<Record<string, unknown>>;
  const id = toStr(r['id']);
  const componentId = toStr(pick(r, 'componentId', 'component_id'));
  const severityCode = toNum(pick(r, 'severityCode', 'severity_code'));
  const entitlementBandCode = toNum(pick(r, 'entitlementBandCode', 'entitlement_band_code'));
  const statusCode = toNum(pick(r, 'statusCode', 'status_code'));
  const siteKindCode = toNum(pick(r, 'siteKindCode', 'site_kind_code'));
  const tradeCode = toNum(pick(r, 'tradeCode', 'trade_code'));
  if (
    id === null ||
    componentId === null ||
    severityCode === null ||
    entitlementBandCode === null ||
    statusCode === null ||
    siteKindCode === null ||
    tradeCode === null
  ) {
    return null;
  }
  return {
    id,
    ruleCode: toStr(pick(r, 'ruleCode', 'rule_code')) ?? id,
    siteKindCode,
    tradeCode,
    componentId,
    faultId: toStr(pick(r, 'faultId', 'fault_id')),
    affectedCode: toNum(pick(r, 'affectedCode', 'affected_code')),
    extentCode: toNum(pick(r, 'extentCode', 'extent_code')),
    severityCode,
    entitlementBandCode,
    restorationHours: toNum(pick(r, 'restorationHours', 'restoration_hours')),
    bisStandardRef: toStr(pick(r, 'bisStandardRef', 'bis_standard_ref')),
    statusCode,
    masterVersionId: toStr(pick(r, 'masterVersionId', 'master_version_id')),
  };
}

/** Specificity rank (higher wins): exact (component+fault+affected+extent)=60 down to (trade+affected)=10. */
function scoreRuleSpecificity(
  rule: NormalisedRule,
  tradeCode: number,
  componentId: string,
  faultId: string,
  affectedCode: number,
  extentCode: number,
): number {
  const sameComp = rule.componentId === componentId;
  const sameFault = rule.faultId !== null && rule.faultId === faultId;
  const wildFault = rule.faultId === null;
  const sameAff = rule.affectedCode !== null && rule.affectedCode === affectedCode;
  const wildAff = rule.affectedCode === null;
  const sameExt = rule.extentCode !== null && rule.extentCode === extentCode;
  const wildExt = rule.extentCode === null;

  if (sameComp && sameFault && sameAff && sameExt) return 60;
  if (sameComp && sameFault && sameAff && wildExt) return 50;
  if (sameComp && sameFault && wildAff && wildExt) return 40;
  if (sameComp && wildFault && sameAff && sameExt) return 35;
  if (sameComp && wildFault && sameAff && wildExt) return 30;
  if (sameComp && wildFault && wildAff && wildExt) return 20;
  if (rule.tradeCode === tradeCode && wildFault && sameAff && wildExt) return 10;
  return -1;
}

const BIS_RESTORATION_FLOORS_BY_REF: ReadonlyArray<{ readonly pattern: RegExp; readonly hours: number }> = [
  { pattern: /\bIS\s*2395\b/i, hours: 672 }, // 28d new-plaster substrate cure before paint (R05)
  { pattern: /\bIS\s*456\b/i, hours: 336 }, // 14d structural concrete cure
  { pattern: /\bIS\s*3067\b/i, hours: 240 }, // 10d waterproofing cure + flood test
  { pattern: /\bIS\s*1661\b/i, hours: 168 }, // 7d cement plaster cure
];

function buildSubject(input: DeriveCpoPolicyInput, componentId: string, faultId: string): string {
  const comp = input.componentName?.trim() || `component ${componentId}`;
  const fault = input.faultName?.trim() || `fault ${faultId}`;
  return `Facility issue: ${comp} - ${fault}`.slice(0, 300);
}

/**
 * Pure deterministic policy & dual-clock derivation (`CPO-01`, `CPO-06`, `CPO-07`, `R05`, `R06`, `A1`).
 * - Containment bands strictly follow R05 (`E1=8h, E2=24h, E3=72h, E4=168h, E5=336h`).
 * - 672h IS 2395 plaster cure applies strictly to `restorationHours`, never `containmentHours`.
 * - Safety hazard floor (`CPO-07`) raises any `safetyRisk === true` issue to at least `4820` (`Sev 2`).
 */
export function deriveCpoPolicyClocks(input: DeriveCpoPolicyInput): DerivedCpoPolicyClocks {
  const ov = input.latestOverride;
  const effectiveTradeCode = ov?.overriddenTradeCode ?? input.tradeCode;
  const effectiveComponentId = String(ov?.overriddenComponentId ?? input.componentId);
  const effectiveFaultId = String(ov?.overriddenFaultId ?? input.faultId);
  const effectiveAffectedCode = ov?.overriddenAffectedCode ?? input.affectedCode;
  const effectiveSafetyRisk = ov?.overriddenSafetyRisk ?? input.safetyRisk;
  const activeRetentionRecordId = toStr(input.activeRetentionRecordId);
  const generatedSubject = buildSubject(input, effectiveComponentId, effectiveFaultId);

  const eligibleRules: NormalisedRule[] = [];
  for (const raw of input.rules) {
    const r = normaliseRule(raw);
    if (r === null) continue;
    if (input.siteKindCode != null && r.siteKindCode !== input.siteKindCode) continue;
    if (
      r.statusCode === CPO_POLICY_ROW_STATUS.RATIFIED_ACTIVE ||
      r.statusCode === CPO_POLICY_ROW_STATUS.DRAFT_CONTESTED
    ) {
      eligibleRules.push(r);
    }
  }

  const pickBest = (affCode: number): { rule: NormalisedRule; spec: number } | null => {
    let best: { rule: NormalisedRule; spec: number } | null = null;
    for (const rule of eligibleRules) {
      const spec = scoreRuleSpecificity(
        rule,
        effectiveTradeCode,
        effectiveComponentId,
        effectiveFaultId,
        affCode,
        input.extentCode,
      );
      if (spec < 0) continue;
      if (
        best === null ||
        spec > best.spec ||
        (spec === best.spec && rule.severityCode < best.rule.severityCode) ||
        (spec === best.spec &&
          rule.severityCode === best.rule.severityCode &&
          rule.ruleCode.localeCompare(best.rule.ruleCode) < 0)
      ) {
        best = { rule, spec };
      }
    }
    return best;
  };

  let winner = pickBest(effectiveAffectedCode);
  if (winner === null && effectiveAffectedCode === CPO_AFFECTED.NOT_STATED) {
    // Legacy free-text Not Stated (5925) falls back to component/fault wildcard rules
    for (const rule of eligibleRules) {
      if (rule.componentId !== effectiveComponentId) continue;
      const sameFault = rule.faultId !== null && rule.faultId === effectiveFaultId;
      const spec = sameFault ? 15 : rule.faultId === null ? 12 : -1;
      if (spec < 0) continue;
      if (
        winner === null ||
        spec > winner.spec ||
        (spec === winner.spec && rule.severityCode < winner.rule.severityCode)
      ) {
        winner = { rule, spec };
      }
    }
  }

  if (winner === null) {
    return {
      matched: false,
      winningRuleId: null,
      winningRuleCode: null,
      policyMasterVersionId: null,
      effectiveTradeCode,
      effectiveComponentId,
      effectiveFaultId,
      effectiveAffectedCode,
      effectiveSafetyRisk,
      severityCode: effectiveSafetyRisk ? CPO_SEVERITY.SEV_2_BUSINESS_IMPAIRED_OR_SAFETY : null,
      entitlementBandCode: 0,
      isClockRatified: false,
      containmentHours: 0,
      slaDueAtUtc: null,
      restorationHours: null,
      restorationDueAtUtc: null,
      needsRestoration: input.needsRestoration ?? false,
      bisStandardRef: null,
      activeRetentionRecordId,
      generatedSubject,
    };
  }

  const rule = winner.rule;
  const canonicalBandHours = CPO_ENTITLEMENT_HOURS[rule.entitlementBandCode];
  if (canonicalBandHours === undefined) {
    throw new Error(`Unknown entitlement_band_code ${rule.entitlementBandCode} on rule ${rule.ruleCode}`);
  }

  // R06 deterministic ServiceHub extent splits when sheet row is wildcarded on extent:
  let baseSeverity = rule.severityCode;
  if (input.siteKindCode === SITE_KIND.ServiceHub && rule.extentCode === null) {
    if (
      effectiveAffectedCode === CPO_AFFECTED.PATIENT_REGISTRATION_OPS &&
      input.extentCode === CPO_EXTENT.ONE_REDUNDANT_OR_HOTSPOT_WORKING &&
      baseSeverity === CPO_SEVERITY.SEV_2_BUSINESS_IMPAIRED_OR_SAFETY
    ) {
      baseSeverity = CPO_SEVERITY.SEV_3_CUSTOMER_IMPRESSION;
    } else if (
      effectiveAffectedCode === CPO_AFFECTED.SAMPLE_COLLECTION_WASHROOM &&
      input.extentCode === CPO_EXTENT.ALL_OR_SOLE_UNIT_NO_WORKAROUND
    ) {
      baseSeverity = CPO_SEVERITY.SEV_1_BUSINESS_STOPPED;
    }
  }

  // CPO-07 safety hazard floor + sticky override (CPO-12)
  let severityCode: number = ov?.overriddenSeverityCode ?? baseSeverity;
  if (effectiveSafetyRisk && (ov?.overriddenSeverityCode == null || ov.overriddenSafetyRisk === true)) {
    severityCode = Math.min(severityCode, CPO_SEVERITY.SEV_2_BUSINESS_IMPAIRED_OR_SAFETY);
  }

  // R05: Containment hours strictly follow E1..E5 ladder (never 672h).
  const containmentHours = canonicalBandHours;
  const anchorMs = input.clockAnchorUtc != null ? new Date(input.clockAnchorUtc).getTime() : Date.now();
  if (!Number.isFinite(anchorMs)) {
    throw new Error('clockAnchorUtc is not a valid instant');
  }
  const slaDueAtUtc = new Date(anchorMs + containmentHours * 3_600_000).toISOString();

  // R05 & CPO-06: Restoration clock applies BIS cure floors strictly to restorationHours.
  let restorationHours: number | null = rule.restorationHours;
  let bisStandardRef: string | null = rule.bisStandardRef;
  if (input.isPaintOverNewPlaster === true) {
    restorationHours = Math.max(restorationHours ?? 0, 672);
    bisStandardRef = bisStandardRef ?? 'IS 2395 (28-day new plaster cure)';
  } else if (bisStandardRef) {
    for (const floor of BIS_RESTORATION_FLOORS_BY_REF) {
      if (floor.pattern.test(bisStandardRef)) {
        restorationHours = Math.max(restorationHours ?? 0, floor.hours);
      }
    }
  }

  const restorationDueAtUtc =
    restorationHours != null ? new Date(anchorMs + restorationHours * 3_600_000).toISOString() : null;

  return {
    matched: true,
    winningRuleId: rule.id,
    winningRuleCode: rule.ruleCode,
    policyMasterVersionId: rule.masterVersionId,
    effectiveTradeCode,
    effectiveComponentId,
    effectiveFaultId,
    effectiveAffectedCode,
    effectiveSafetyRisk,
    severityCode,
    entitlementBandCode: rule.entitlementBandCode,
    isClockRatified: rule.statusCode === CPO_POLICY_ROW_STATUS.RATIFIED_ACTIVE,
    containmentHours,
    slaDueAtUtc,
    restorationHours,
    restorationDueAtUtc,
    needsRestoration: input.needsRestoration ?? restorationHours != null,
    bisStandardRef,
    activeRetentionRecordId,
    generatedSubject,
  };
}

// --- R10 & R11: Pure 3D Store View Pinpoint + Store BOQ + Contractor Retention DLP Resolver -----

export const DLP_ELIGIBLE_BUILD_PO_TYPES: ReadonlySet<number> = new Set([
  PO_TYPE.CIVIL_AND_INTERIORS, // 9101
  PO_TYPE.CCTV, // 9102
  PO_TYPE.HVAC, // 9103
  PO_TYPE.SIGNAGE_AND_VM, // 9104
  PO_TYPE.UPS, // 9107
]);

export interface CpoComponentSpineMeta {
  readonly id: string | number;
  readonly tradeCode: number;
  readonly boqPackageCode: number;
  readonly buildPoTypeCode: number;
  readonly assetCategoryCode: number | null;
  readonly defaultZone3dCode: number;
  readonly catalogueCodePrefix: string | null;
  readonly checksDlpRetention: boolean;
  readonly checksAssetWarranty: boolean;
}

export interface StoreWalkthroughPairRef {
  readonly id: string;
  readonly viewKey: string;
  readonly renderFileId: string;
}

export interface StoreBoqLineRef {
  readonly id: string;
  readonly itemCode: string;
  readonly packageCode: number;
  readonly title: string;
  readonly specification: string;
}

export interface StoreAssetRef {
  readonly id: string;
  readonly categoryCode: number;
  readonly qrCode: string;
  readonly warrantyExpiryOn: string | null; // YYYY-MM-DD
}

export interface StoreVendorAllocationRef {
  readonly poTypeCode: number;
  readonly vendorCompanyId: string;
}

export interface StoreRetentionRecordRef {
  readonly id: string;
  readonly vendorCompanyId: string;
  readonly statusCode: number; // 6301..6304
  readonly releaseDueDate: string; // YYYY-MM-DD
}

export interface ResolveStore3dBoqDlpInput {
  /** Optional (C06 callers resolve only ids): without it BOQ package / PO type stay null. */
  readonly component?: CpoComponentSpineMeta | null;
  readonly storeId?: string | number | null;
  readonly requestedZone3dCode?: number | null;
  /** Alias of `requestedZone3dCode`. */
  readonly zone3dCode?: number | null;
  readonly requestedWalkthroughPairId?: string | null;
  readonly pinXBp?: number | null;
  readonly pinYBp?: number | null;
  readonly requestedAssetId?: string | null;
  /** Alias of `requestedAssetId`. */
  readonly assetId?: string | number | null;
  readonly storeBoqLineId?: string | number | null;
  /** Optional: defaults to the current IST calendar date derived from the system clock. */
  readonly asOfDateIst?: string;
  readonly walkthroughPairs?: readonly StoreWalkthroughPairRef[];
  readonly storeBoqLines?: readonly StoreBoqLineRef[];
  readonly storeAssets?: readonly StoreAssetRef[];
  readonly vendorAllocations?: readonly StoreVendorAllocationRef[];
  readonly retentionRecords?: readonly StoreRetentionRecordRef[];
}

export interface ResolvedStore3dBoqDlpContext {
  readonly zone3dCode: number;
  readonly walkthroughPhotoPairId: string | null;
  readonly pinXBp: number | null;
  readonly pinYBp: number | null;
  readonly storeBoqLineId: string | null;
  /** null only when no `component` was supplied and no BOQ line matched. */
  readonly boqPackageCode: number | null;
  readonly buildPoTypeCode: number | null;
  readonly buildVendorCompanyId: string | null;
  readonly retentionRecordId: string | null;
  /** Alias of `retentionRecordId` (C06 reads this name). */
  readonly activeRetentionRecordId: string | null;
  readonly retentionReleaseDueDate: string | null;
  readonly dlpActive: boolean;
  readonly assetId: string | null;
  readonly warrantyExpiryOn: string | null;
  readonly assetWarrantyActive: boolean;
}

const ZONE_VIEW_KEYS: Readonly<Record<number, readonly string[]>> = {
  [CPO_ZONE_3D.FACADE_ENTRY]: ['facade_day', 'facade_night', 'entry_ramp_shutter'],
  [CPO_ZONE_3D.RECEPTION_WAITING]: ['reception_desk', 'waiting_seating', 'brand_wall'],
  [CPO_ZONE_3D.COLLECTION_ROOM]: ['collection_bay_1', 'collection_bay_2', 'handwash_corner'],
  [CPO_ZONE_3D.LAB_PROCESSING]: ['lab_bench_main', 'cold_chain_bay', 'autoclave_wash'],
  [CPO_ZONE_3D.WASHROOM_UTILITY]: ['washroom_interior', 'plumbing_shaft'],
  [CPO_ZONE_3D.POWER_IT_RACK]: ['db_ups_room', 'it_nvr_rack'],
  [CPO_ZONE_3D.WHOLE_FACILITY]: ['overview_wide'],
};

const IST_OFFSET_MS = 5.5 * 3_600_000;

function currentIstDate(): string {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function resolveStore3dBoqDlpContext(input: ResolveStore3dBoqDlpInput): ResolvedStore3dBoqDlpContext {
  const component = input.component ?? null;
  const asOfDateIst = input.asOfDateIst ?? currentIstDate();
  const walkthroughPairs = input.walkthroughPairs ?? [];
  const storeBoqLines = input.storeBoqLines ?? [];
  const storeAssets = input.storeAssets ?? [];
  const vendorAllocations = input.vendorAllocations ?? [];
  const retentionRecords = input.retentionRecords ?? [];

  const zone3dCode =
    input.requestedZone3dCode ??
    input.zone3dCode ??
    component?.defaultZone3dCode ??
    CPO_ZONE_3D.WHOLE_FACILITY;
  const pinXBp =
    input.pinXBp != null && input.pinXBp >= 0 && input.pinXBp <= 10_000 ? input.pinXBp : null;
  const pinYBp =
    input.pinYBp != null && input.pinYBp >= 0 && input.pinYBp <= 10_000 ? input.pinYBp : null;

  const preferredViews = ZONE_VIEW_KEYS[zone3dCode] ?? [];
  const matchedPair =
    (input.requestedWalkthroughPairId
      ? walkthroughPairs.find((p) => p.id === input.requestedWalkthroughPairId)
      : undefined) ??
    walkthroughPairs.find((p) => preferredViews.includes(p.viewKey)) ??
    null;

  const prefix = (component?.catalogueCodePrefix ?? '').toUpperCase();
  const requestedBoqId = input.storeBoqLineId != null ? String(input.storeBoqLineId) : null;
  const matchedBoq =
    (requestedBoqId ? storeBoqLines.find((b) => b.id === requestedBoqId) : undefined) ??
    (prefix ? storeBoqLines.find((b) => b.itemCode.toUpperCase().startsWith(prefix)) : undefined) ??
    (component ? storeBoqLines.find((b) => b.packageCode === component.boqPackageCode) : undefined) ??
    null;

  const alloc = component
    ? (vendorAllocations.find((v) => v.poTypeCode === component.buildPoTypeCode) ?? null)
    : null;
  const buildVendorCompanyId = alloc?.vendorCompanyId ?? null;

  const dlpEligible =
    component !== null &&
    component.checksDlpRetention &&
    DLP_ELIGIBLE_BUILD_PO_TYPES.has(component.buildPoTypeCode);

  const activeRetention =
    dlpEligible && buildVendorCompanyId
      ? (retentionRecords.find(
          (r) =>
            r.vendorCompanyId === buildVendorCompanyId &&
            (r.statusCode === RETENTION_STATUS.HELD ||
              r.statusCode === RETENTION_STATUS.DUE_FOR_RELEASE ||
              r.statusCode === RETENTION_STATUS.HELD_FOR_OPEN_DEFECT) &&
            r.releaseDueDate >= asOfDateIst,
        ) ?? null)
      : null;

  const requestedAssetId = input.requestedAssetId ?? (input.assetId != null ? String(input.assetId) : null);
  const matchedAsset =
    (requestedAssetId ? storeAssets.find((a) => a.id === requestedAssetId) : undefined) ??
    (component?.assetCategoryCode != null
      ? storeAssets.find((a) => a.categoryCode === component.assetCategoryCode)
      : undefined) ??
    null;

  const warrantyExpiryOn = matchedAsset?.warrantyExpiryOn ?? null;
  const assetWarrantyActive =
    component !== null &&
    component.checksAssetWarranty &&
    warrantyExpiryOn !== null &&
    warrantyExpiryOn >= asOfDateIst;

  return {
    zone3dCode,
    walkthroughPhotoPairId: matchedPair?.id ?? null,
    pinXBp,
    pinYBp,
    storeBoqLineId: matchedBoq?.id ?? null,
    boqPackageCode: matchedBoq?.packageCode ?? component?.boqPackageCode ?? null,
    buildPoTypeCode: component?.buildPoTypeCode ?? null,
    buildVendorCompanyId,
    retentionRecordId: activeRetention?.id ?? null,
    activeRetentionRecordId: activeRetention?.id ?? null,
    retentionReleaseDueDate: activeRetention?.releaseDueDate ?? null,
    dlpActive: activeRetention !== null,
    assetId: matchedAsset?.id ?? null,
    warrantyExpiryOn,
    assetWarrantyActive,
  };
}

// --- Repair Cost Rate-Card & BOQ Ceiling Benchmarker (INR_JOB 9164 vs INR_EACH 9174 guard) ------

export const UNIT_CODE_INR_SQFT = 9161 as const;
export const UNIT_CODE_INR_JOB = 9164 as const; // LS / per-job service unit
export const UNIT_CODE_INR_EACH = 9174 as const; // Each / unit-replacement ceiling

export interface CpoRateCardCandidateRow {
  readonly id: string;
  readonly cityId: string | null;
  readonly vendorCompanyId: string | null;
  readonly componentId: string;
  readonly faultId: string;
  readonly faultSubtype: string;
  readonly unitCode: number; // 9161 INR_SQFT | 9164 INR_JOB | 9174 INR_EACH
  readonly repairRatePaise: bigint | null;
  readonly boqCeilingPaise: bigint | null;
  readonly isPlausible: boolean;
}

/** A single already-SQL-filtered rate-card row (C07 callers). */
export interface CpoRateCardLookupRow {
  readonly id: string;
  readonly unitCode: number;
  readonly repairRatePaise: bigint | null;
  readonly boqCeilingPaise: bigint | null;
}

export interface EvaluateRepairCostInput {
  readonly grossPaise: bigint;
  readonly cityId?: string | null;
  readonly vendorCompanyId?: string | null;
  readonly componentId?: string;
  readonly faultId?: string;
  readonly faultName?: string;
  readonly faultSubtype?: string;
  readonly billedUnitCode?: number | null;
  /** Alias of `billedUnitCode`. */
  readonly invoiceUnitCode?: number | null;
  /** Full candidate list from active List 62 (9756); the best specificity match wins. */
  readonly candidates?: readonly CpoRateCardCandidateRow[];
  /** Single pre-filtered row; used instead of `candidates` when supplied. `null` = no rate-card match. */
  readonly rateCardRow?: CpoRateCardLookupRow | null;
  /** Informational only: PO-linked costs are benchmarked identically (dedup is a DB constraint). */
  readonly hasUploadedPoLine?: boolean;
}

export interface RepairCostBenchmarkVerdict {
  readonly statusCode:
    | typeof CPO_ISSUE_COST_STATUS.VERIFIED_WITHIN_RATE_CARD
    | typeof CPO_ISSUE_COST_STATUS.AWAITING_OVER_CEILING_APPROVAL;
  readonly rateCardRowId: string | null;
  readonly referenceCeilingPaise: bigint | null;
  readonly benchmarkDeltaBp: number | null;
  readonly unitGuardSkippedReplacementCeiling: boolean;
}

export function isServicingFaultName(faultName: string, faultSubtype = ''): boolean {
  const lower = `${faultName} ${faultSubtype}`.toLowerCase();
  return (
    lower.includes('needs servicing') ||
    lower.includes('refrigerant') ||
    lower.includes('cleaning') ||
    lower.includes('dirty')
  );
}

/**
 * Benchmarks an integer-paise repair quote/invoice against active List 62 (`9756`) rows (`CPO-10`, `CPO-15`).
 * Guardrail: replacement BOQ ceilings (`9174` `INR_EACH` / `9161` `INR_SQFT`) are NEVER applied as default
 * service rates onto `9164` (`INR_JOB`) servicing / refrigerant-recharge jobs.
 */
export function evaluateRepairCostBenchmark(input: EvaluateRepairCostInput): RepairCostBenchmarkVerdict {
  const billedUnitCode = input.billedUnitCode ?? input.invoiceUnitCode ?? null;
  const faultName = input.faultName ?? '';
  const isServicing =
    billedUnitCode === UNIT_CODE_INR_JOB || isServicingFaultName(faultName, input.faultSubtype);

  const preMatched = input.rateCardRow !== undefined;
  const pool: readonly CpoRateCardCandidateRow[] = preMatched
    ? input.rateCardRow
      ? [
          {
            id: input.rateCardRow.id,
            cityId: null,
            vendorCompanyId: null,
            componentId: input.componentId ?? '',
            faultId: input.faultId ?? '',
            faultSubtype: '',
            unitCode: input.rateCardRow.unitCode,
            repairRatePaise: input.rateCardRow.repairRatePaise,
            boqCeilingPaise: input.rateCardRow.boqCeilingPaise,
            isPlausible: true,
          },
        ]
      : []
    : (input.candidates ?? []);

  let skippedReplacementCeiling = false;
  const matching = pool.filter((row) => {
    if (!row.isPlausible) return false;
    if (!preMatched) {
      if (row.componentId !== input.componentId || row.faultId !== input.faultId) return false;
      if ((input.faultSubtype ?? '') !== row.faultSubtype && row.faultSubtype !== '') return false;
    }
    if (isServicing && row.unitCode !== UNIT_CODE_INR_JOB) {
      skippedReplacementCeiling = true;
      return false;
    }
    return true;
  });

  const cityId = input.cityId ?? null;
  const vendorCompanyId = input.vendorCompanyId ?? null;
  const specificity = (r: CpoRateCardCandidateRow): number => {
    const cityMatch = r.cityId !== null && r.cityId === cityId;
    const cityWild = r.cityId === null;
    const vendorMatch = vendorCompanyId !== null && r.vendorCompanyId === vendorCompanyId;
    const vendorWild = r.vendorCompanyId === null;
    if (cityMatch && vendorMatch) return 4;
    if (cityMatch && vendorWild) return 3;
    if (cityWild && vendorMatch) return 2;
    if (cityWild && vendorWild) return 1;
    return -1;
  };

  let best: { row: CpoRateCardCandidateRow; rank: number } | null = null;
  for (const row of matching) {
    const rank = specificity(row);
    if (rank < 0) continue;
    const exactUnit = row.unitCode === billedUnitCode ? 1 : 0;
    const bestExactUnit = best && best.row.unitCode === billedUnitCode ? 1 : 0;
    if (best === null || rank > best.rank || (rank === best.rank && exactUnit > bestExactUnit)) {
      best = { row, rank };
    }
  }

  if (best === null) {
    return {
      statusCode: CPO_ISSUE_COST_STATUS.VERIFIED_WITHIN_RATE_CARD,
      rateCardRowId: null,
      referenceCeilingPaise: null,
      benchmarkDeltaBp: null,
      unitGuardSkippedReplacementCeiling: skippedReplacementCeiling,
    };
  }

  const refPaise = best.row.repairRatePaise ?? best.row.boqCeilingPaise;
  if (refPaise === null || refPaise <= 0n) {
    return {
      statusCode: CPO_ISSUE_COST_STATUS.VERIFIED_WITHIN_RATE_CARD,
      rateCardRowId: best.row.id,
      referenceCeilingPaise: null,
      benchmarkDeltaBp: null,
      unitGuardSkippedReplacementCeiling: skippedReplacementCeiling,
    };
  }

  const deltaBp = Number(((input.grossPaise - refPaise) * 10_000n) / refPaise);
  const statusCode =
    input.grossPaise > refPaise
      ? CPO_ISSUE_COST_STATUS.AWAITING_OVER_CEILING_APPROVAL
      : CPO_ISSUE_COST_STATUS.VERIFIED_WITHIN_RATE_CARD;

  return {
    statusCode,
    rateCardRowId: best.row.id,
    referenceCeilingPaise: refPaise,
    benchmarkDeltaBp: deltaBp,
    unitGuardSkippedReplacementCeiling: skippedReplacementCeiling,
  };
}

// --- Deterministic FacilitiesAdmin Sheet Component & Impact Alias Normalisers (CPO-01, CPO-17) ----------

export const ADMIN_COMPONENT_ALIAS_MAP: Readonly<Record<string, string>> = {
  '1..meeting rooms 2.wash rooms 3.common areas': 'Daily cleaning',
  '1..meeting rooms 2.wash rooms 3.common areas  4.processing area                                5.lab equipments': 'Deep cleaning',
  '1.blower and fan motors 2.compressors 3.thermostats     4.cooling issues   5.water leakage etc': 'AC (split / window / cassette)',
  '1.processing area                                2.lab equipments': 'Deep cleaning',
  'air conditioning': 'AC (split / window / cassette)',
  'cctv /camera': 'CCTV / camera',
  'ceiling /walls trap door fixing': 'Ceiling (incl. false ceiling)',
  'curtain / blind not working': 'Curtain / blind',
  'dampness on the floor': 'Damp / seepage / waterproofing',
  'deep freezer not working': 'Deep freezer',
  'diesel generator': 'Generator',
  'directional signage/name boards etc not available /need repair': 'Directional signage',
  'drain pipe block/leakage': 'Drain',
  'drain line': 'Drain',
  'drain line blockage': 'Drain',
  'emergency lighting': 'Emergency light',
  'facade logo light not working': 'Facade signage (board / backlit / branding)',
  'facade cleaning external': 'Facade cleaning',
  'facade signages issues/light not working': 'Facade signage (board / backlit / branding)',
  'facede light celaning': 'Facade signage (board / backlit / branding)',
  'few chair/sofa/bench damaged': 'Seating (chair / bench)',
  'fire exit not opening': 'Fire exit',
  'floor mat damaged': 'Floor mat',
  'glass door': 'Door (incl. lock / closer / handle)',
  'hvac -split / window / cassette': 'AC (split / window / cassette)',
  'handwash soap dispenser not working and need refill': 'Handwash dispenser',
  'incoming mains supply not availble completely': 'Mains supply',
  'interior lighting (fitting / tube / led / bulb)': 'Interior lighting (fitting / tube / LED / bulb)',
  'interior lighting not working /flickering  (fitting / tube / led / bulb)': 'Interior lighting (fitting / tube / LED / bulb)',
  'mcb / db breaker failure': 'MCB / DB breaker',
  'mcb /interior lighting (fitting / tube / led / bulb)': 'MCB / DB breaker',
  'mcb/wiring & fittings at work space/meeting room area (socket/ switch/ junction box)': 'Wiring & fittings (socket / switch / junction box)',
  'microoven/vending machine/water purifier /refrigerator etc malfunctioning /not working': 'Water purifier',
  'no power in some sockets': 'Wiring & fittings (socket / switch / junction box)',
  'no supply / equipments down  / tripping / short circuit': 'MCB / DB breaker',
  'pos terminal (razorpay)': 'POS terminal',
  'pest control spray in common areas (passages/washrooms/meeting rooms)': 'Pest control',
  'process water supply to analyzer not availble': 'Water purifier',
  'ramp/staircase /wall/window glass panel etc': 'Ramp',
  'reader/magnetic lock/buzzer etc': 'Access control (incl. biometric)',
  'refrigerator not working': 'Refrigerator',
  'rodent control in processing area': 'Pest control',
  'seating (chair / bench) dusty': 'Seating (chair / bench)',
  'shutter /wall & interior painitng': 'Paint',
  'shutter hard to open /glass hadle loose': 'Shutter',
  'single equipment is not working because of power supply': 'Wiring & fittings (socket / switch / junction box)',
  'some sockets /switches not working in  common /collabrationarea (socket/ switch/ junction box)': 'Wiring & fittings (socket / switch / junction box)',
  'some wiring & fittings (socket / switch / junction box)': 'Wiring & fittings (socket / switch / junction box)',
  'storage (cupboard / rack) damaged /need replacement': 'Storage (cupboard / rack)',
  'table / workstation damaged need repaird replacement': 'Table / workstation',
  'walls/ceiling': 'Wall',
  'wash rooms/reception /plebotomy chair/furnitures': 'Seating (chair / bench)',
  'water cooler /coffe machine /dining tables cleaning': 'Water cooler cleaning',
  'window / glass panel in door': 'Window / glass panel',
};

export function resolveCanonicalCpoComponentName(raw: string): string {
  const key = raw.trim().toLowerCase();
  return ADMIN_COMPONENT_ALIAS_MAP[key] ?? raw.trim();
}

export function resolveCpoAffectedCodeFromText(raw: string | null | undefined): number | null {
  const t = (raw ?? '').trim().toLowerCase();
  if (!t) return null;
  if (t.includes('urine')) return CPO_AFFECTED.SAMPLE_COLLECTION_WASHROOM;
  if (t.includes('sample collection') || t.includes('phlebotomy') || t.includes('occ cannot serve'))
    return CPO_AFFECTED.SAMPLE_COLLECTION_CLINICAL;
  if (t.includes('cold chain') || t.includes('spoilage') || t.includes('sample degradation') || t.includes('sample integrity'))
    return CPO_AFFECTED.SAMPLE_INTEGRITY_COLD_CHAIN;
  if (t.includes('analyser') || t.includes('analyzer') || t.includes('equipment malfunction') || t.includes('diagnostic accuracy'))
    return CPO_AFFECTED.LAB_ANALYSER_EQUIPMENT;
  if (t.includes('sample flow') || t.includes('accession')) return CPO_AFFECTED.SAMPLE_FLOW;
  if (t.includes('report generation') || t.includes('tat impact'))
    return CPO_AFFECTED.REPORT_GENERATION_DELIVERY;
  if (t.includes('payment')) return CPO_AFFECTED.PAYMENT;
  if (t.includes('registration') || t.includes('local ops') || t.includes('halts daily'))
    return CPO_AFFECTED.PATIENT_REGISTRATION_OPS;
  if (t.includes('security') || t.includes('access') || t.includes('entry'))
    return CPO_AFFECTED.SITE_SECURITY_ACCESS;
  if (t.includes('safety') || t.includes('hygiene') || t.includes('infestation') || t.includes('first aid') || t.includes('fire'))
    return CPO_AFFECTED.SAFETY_HYGIENE;
  if (t.includes('customer') || t.includes('wayfinding') || t.includes('branding') || t.includes('impression') || t.includes('aesthetic') || t.includes('astetic'))
    return CPO_AFFECTED.CUSTOMER_EXPERIENCE;
  if (t.includes('preventive')) return CPO_AFFECTED.PREVENTIVE_SCHEDULED;
  if (t.includes('building fabric') || t.includes('cosmetic')) return CPO_AFFECTED.BUILDING_FABRIC_ONLY;
  return CPO_AFFECTED.STAFF_WORKING_CONDITIONS;
}
