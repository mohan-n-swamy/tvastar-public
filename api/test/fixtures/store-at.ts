// rigor: small (leaf worker under repo-root .rigor.md)
import type { Queryable } from '@tvastar/db';

export type StoreEntryStage =
  | 'shortlisted'
  | 'ch1'
  | 'ch2'
  | 'ch3'
  | 'ch4'
  | 'ch5'
  | 'ch6'
  | 'ch7'
  | 'live';

export interface CreateStoreAtOptions {
  readonly cityCode?: string;
  readonly clusterCode?: string | null;
  readonly createdBy?: string | bigint | null;
  readonly pmUserId?: string | bigint | null;
  readonly agencyUserId?: string | bigint | null;
  readonly vendorUserId?: string | bigint | null;
  readonly retailCoordId?: string | bigint | null;
  readonly cityHeadId?: string | bigint | null;
  readonly cpoUserId?: string | bigint | null;
  readonly storeName?: string | null;
}

export interface StoreAtResult {
  readonly storeId: string;
  readonly propertyRef: string;
  readonly storeCode: string | null;
  readonly cityId: string;
  readonly clusterId: string | null;
  readonly statusCode: number;
  readonly stageReached: string;
  readonly designPackId: string | null;
  readonly storeEstimateId: string | null;
  readonly uploadedPoId: string | null;
  readonly boqLineId: string | null;
  readonly walkthroughId: string | null;
}

interface StoreAtDbRow {
  readonly store_id: string;
  readonly property_ref: string;
  readonly store_code: string | null;
  readonly city_id: string;
  readonly cluster_id: string | null;
  readonly status_code: number | string;
  readonly stage_reached: string;
  readonly design_pack_id: string | null;
  readonly store_estimate_id: string | null;
  readonly uploaded_po_id: string | null;
  readonly boq_line_id: string | null;
  readonly walkthrough_id: string | null;
}

function toBigIntParam(value: string | bigint | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  return typeof value === 'bigint' ? value.toString() : value;
}

/**
 * Advances a synthetic store inside `tvastar_test` to the requested chapter entry stage (`ch1`..`ch7`)
 * via `test_support.store_at(...)` so Wave 2 chapter tests never depend on earlier chapters' HTTP routes.
 */
export async function createStoreAtStage(
  client: Queryable,
  stage: StoreEntryStage,
  options: CreateStoreAtOptions = {},
): Promise<StoreAtResult> {
  const res = await client.query<StoreAtDbRow>(
    `SELECT
       store_id::text AS store_id,
       property_ref,
       store_code,
       city_id::text AS city_id,
       cluster_id::text AS cluster_id,
       status_code,
       stage_reached,
       design_pack_id::text AS design_pack_id,
       store_estimate_id::text AS store_estimate_id,
       uploaded_po_id::text AS uploaded_po_id,
       boq_line_id::text AS boq_line_id,
       walkthrough_id::text AS walkthrough_id
     FROM test_support.store_at(
       $1::text,
       $2::text,
       $3::text,
       $4::bigint,
       $5::bigint,
       $6::bigint,
       $7::bigint,
       $8::bigint,
       $9::bigint,
       $10::bigint,
       $11::text
     )`,
    [
      stage,
      options.cityCode ?? 'BLR',
      options.clusterCode ?? null,
      toBigIntParam(options.createdBy),
      toBigIntParam(options.pmUserId),
      toBigIntParam(options.agencyUserId),
      toBigIntParam(options.vendorUserId),
      toBigIntParam(options.retailCoordId),
      toBigIntParam(options.cityHeadId),
      toBigIntParam(options.cpoUserId),
      options.storeName ?? null,
    ],
  );

  const row = res.rows[0];
  if (!row) {
    throw new Error(`test_support.store_at('${stage}') returned zero rows`);
  }

  return {
    storeId: row.store_id,
    propertyRef: row.property_ref,
    storeCode: row.store_code,
    cityId: row.city_id,
    clusterId: row.cluster_id,
    statusCode: Number(row.status_code),
    stageReached: row.stage_reached,
    designPackId: row.design_pack_id,
    storeEstimateId: row.store_estimate_id,
    uploadedPoId: row.uploaded_po_id,
    boqLineId: row.boq_line_id,
    walkthroughId: row.walkthrough_id,
  };
}

export interface StoreAtShorthandOptions extends CreateStoreAtOptions {
  readonly city?: string;
  readonly stage?: StoreEntryStage;
  /** Target xxyy state codes (e.g. [1005, 2004, 3102]) mapped to the deepest chapter stage required. */
  readonly at?: readonly number[];
}

function inferStageFromCodes(codes: readonly number[]): StoreEntryStage {
  let maxCode = 1001;
  for (const code of codes) {
    if (code > maxCode) {
      maxCode = code;
    }
  }
  if (maxCode >= 5104) {
    return 'live';
  }
  if (maxCode >= 4203) {
    return 'ch5';
  }
  if (maxCode >= 3003) {
    return 'ch4';
  }
  if (maxCode >= 2004) {
    return 'ch3';
  }
  if (maxCode >= 1005) {
    return 'ch2';
  }
  if (maxCode >= 1002) {
    return 'ch1';
  }
  return 'shortlisted';
}

/**
 * Convenience wrapper matching `17-repo-build-deploy.md` §14.2 (`storeAt(db, { city: 'BLR', at: [1005, 2004, 3102] })`).
 */
export async function storeAt(
  client: Queryable,
  options: StoreAtShorthandOptions,
): Promise<StoreAtResult> {
  const stage: StoreEntryStage =
    options.stage ?? (options.at && options.at.length > 0 ? inferStageFromCodes(options.at) : 'ch1');
  return createStoreAtStage(client, stage, {
    ...options,
    cityCode: options.cityCode ?? options.city ?? 'BLR',
  });
}
