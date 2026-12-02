// rigor: small (leaf worker under repo-root .rigor.md)
import {
  AppError,
  diffCalendarDays,
  indiaDateFromInstant,
  isRetiredCode,
  type CodeInt,
  type NextHolder,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  lookupStateTransition,
  recordAuditEvent,
  type Queryable,
} from '@tvastar/db';
import {
  buildVersionConflictError,
  fetchStateAlias,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';

const GC_PO_TYPE = 9101;
const GC_CAP_KIND = 9718;
const DEFAULT_GC_CAP_PAISE = 60_000_000;
const HANDOFF_KIND_PI = 9797;
const HANDOFF_QUEUED = 8810;
const STORE_CODE_EVENT = 9932;
const REQUIRED_VM_SLOTS = [9515, 9516, 9517, 9518] as const;
const CLOSED_STORE = new Set([1008, 1009]);

export interface Ch2Ctx {
  readonly tx: Queryable;
  readonly identity: NormalizedIdentity;
  readonly now: Date;
}

interface StoreRow {
  readonly id: string;
  readonly version: number;
  readonly status_code: number;
  readonly name: string;
  readonly property_ref: string;
  readonly store_code: string | null;
  readonly city_id: string;
  readonly zone_id: string | null;
  readonly pm_user_id: string | null;
  readonly template_sqft: number | null;
  readonly vendor_company_id: string | null;
}

interface FileRow {
  readonly id: string;
  readonly store_id: string | null;
  readonly city_id: string | null;
  readonly artifact_kind_code: number;
  readonly is_commercial: boolean;
  readonly vendor_company_id: string | null;
}

function guardFailed(guardKey: string, subjectTable: string, subjectId: string | null, message: string): never {
  throw new AppError('GUARD_FAILED', message, {
    details: {
      blocked_by: {
        guard_key: guardKey,
        subject_table: subjectTable,
        subject_id: subjectId,
        holder_role_code: null,
        holder_role_alias: null,
        holder_name: null,
      },
    },
  });
}

function fieldError(field: string, reason: string, message: string): never {
  throw new AppError('VALIDATION_FAILED', message, {
    details: { field_errors: [{ field, reason }] },
  });
}

function assertAction(identity: NormalizedIdentity, action: string): void {
  if (!identity.allowedActions.includes(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function versionConflict(version: number, statusCode: number): never {
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: null,
  });
}

function asInt(value: number | string | null | undefined): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function isoDateOf(value: Date | string): string {
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

export function formatStoreCode(cityCode: string, seq: number): string {
  return `${cityCode.trim().toUpperCase()}${String(seq).padStart(4, '0')}`;
}

function poTypeForPackage(packageCode: number): number {
  if (packageCode === 9152) return 9102;
  if (packageCode === 9154) return 9103;
  if (packageCode === 9155) return 9104;
  return GC_PO_TYPE;
}

function refuseRetired(code: number): void {
  if (code === 9112 || isRetiredCode(code)) {
    throw new AppError('RETIRED_CODE', 'RETIRED_CODE: state code 9112 is retired and cannot be used.');
  }
}

function scalarMap(raw: unknown): Record<string, string | number | boolean | null> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') out[key] = value;
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
  }
  return out;
}

async function nextHolder(tx: Queryable, roleCode: number, userId: string | null): Promise<NextHolder> {
  return {
    role_code: roleCode,
    role_alias: await fetchStateAlias(tx, roleCode),
    user_id: userId,
    display_name: null,
    due_at_utc: null,
  };
}

function receipt(auditId: string, version: number, now: Date, holder: NextHolder | null): WriteReceipt {
  return {
    receipt_id: auditId,
    received_at_utc: now.toISOString(),
    version,
    next_holder: holder,
  };
}

async function move(ctx: Ch2Ctx, input: {
  readonly fromCode: number;
  readonly toCode: number;
  readonly subjectTable: string;
  readonly subjectId: string;
  readonly storeId: string;
  readonly after?: Record<string, string | number | boolean | null>;
}): Promise<string> {
  const defined = await lookupStateTransition(ctx.tx, input.fromCode, input.toCode);
  const flags: Record<string, boolean> = {};
  if (defined?.guardKey) flags[defined.guardKey] = true;
  const result = await executeStateTransition(ctx.tx, {
    fromCode: input.fromCode,
    toCode: input.toCode,
    roleCodes: ctx.identity.roleCodes,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    storeId: input.storeId,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    effectiveAt: ctx.now,
    guardContext: { flags },
    delta: {
      after: {
        status_code: input.toCode,
        ...input.after,
      },
    },
  });
  return result.auditEventId;
}

async function loadStore(tx: Queryable, storeId: string, lock: boolean): Promise<StoreRow> {
  const res = await tx.query<{
    id: string;
    version: number | string;
    status_code: number | string;
    name: string;
    property_ref: string;
    store_code: string | null;
    city_id: string;
    zone_id: string | null;
    pm_user_id: string | null;
    template_sqft: number | string | null;
  }>(
    `SELECT s.id::text AS id, s.version, s.status_code, s.name, s.property_ref, s.store_code,
            s.city_id::text AS city_id, c.zone_id::text AS zone_id, s.pm_user_id::text AS pm_user_id,
            s.template_sqft
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.id = $1::bigint
      ${lock ? 'FOR UPDATE OF s' : ''}`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
  const sqft = row.template_sqft === null ? null : asInt(row.template_sqft);
  return {
    id: row.id,
    version: asInt(row.version),
    status_code: asInt(row.status_code),
    name: row.name,
    property_ref: row.property_ref,
    store_code: row.store_code,
    city_id: row.city_id,
    zone_id: row.zone_id,
    pm_user_id: row.pm_user_id,
    template_sqft: sqft === 100 || sqft === 200 || sqft === 300 ? sqft : null,
    vendor_company_id: null,
  };
}

async function m2SignedOn(tx: Queryable, storeId: string): Promise<string | null> {
  const res = await tx.query<{ signed_on: Date | string }>(
    `SELECT signed_on
       FROM tvastar.agreement_record
      WHERE store_id = $1::bigint AND status_code = 1202
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId],
  );
  const row = res.rows[0];
  return row ? isoDateOf(row.signed_on) : null;
}

function assertWritableStore(store: StoreRow): void {
  if (CLOSED_STORE.has(store.status_code)) {
    guardFailed('m2_reached', 'store', store.id, 'Closed or cancelled stores cannot start design work.');
  }
}

async function requireM2(tx: Queryable, store: StoreRow): Promise<string> {
  assertWritableStore(store);
  const signedOn = await m2SignedOn(tx, store.id);
  if (signedOn === null) {
    guardFailed('m2_reached', 'agreement_record', null, 'Design starts when the agreement is signed (M2).');
  }
  return signedOn;
}

function assertNotFrozen(store: StoreRow, guardKey: string): void {
  if (store.status_code === 1007) {
    guardFailed(guardKey, 'store', store.id, 'This step is blocked while the store is frozen.');
  }
}

async function loadFile(tx: Queryable, fileId: string, storeId: string): Promise<FileRow> {
  const res = await tx.query<{
    id: string;
    store_id: string | null;
    city_id: string | null;
    artifact_kind_code: number | string;
    is_commercial: boolean;
    vendor_company_id: string | null;
  }>(
    `SELECT id::text AS id, store_id::text AS store_id, city_id::text AS city_id,
            artifact_kind_code, is_commercial, vendor_company_id::text AS vendor_company_id
       FROM tvastar.file_blob
      WHERE id = $1::uuid`,
    [fileId],
  );
  const row = res.rows[0];
  if (!row || (row.store_id !== null && row.store_id !== storeId)) {
    throw new AppError('NOT_FOUND', 'File not found for this store.');
  }
  return {
    id: row.id,
    store_id: row.store_id,
    city_id: row.city_id,
    artifact_kind_code: asInt(row.artifact_kind_code),
    is_commercial: row.is_commercial,
    vendor_company_id: row.vendor_company_id,
  };
}

async function linkFile(ctx: Ch2Ctx, file: FileRow, storeId: string, subjectTable: string, subjectId: string): Promise<string> {
  const res = await ctx.tx.query<{ id: string }>(
    `INSERT INTO tvastar.store_file_link (
       file_id, store_id, artifact_kind_code, subject_table, subject_id, version_no, linked_by
     ) VALUES ($1::uuid, $2::bigint, $3::smallint, $4::text, $5::text, 1, $6::bigint)
     RETURNING id::text AS id`,
    [file.id, storeId, file.artifact_kind_code, subjectTable, subjectId, ctx.identity.userId],
  );
  const id = res.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'File link was not recorded.');
  return id;
}

async function insertDeliverable(ctx: Ch2Ctx, input: {
  readonly store: StoreRow;
  readonly kind: number;
  readonly bundleId: string | null;
  readonly fileId: string;
  readonly parsedDocumentId: string | null;
}): Promise<{ id: string; version: number; version_no: number }> {
  const ver = await ctx.tx.query<{ next_no: number | string }>(
    `SELECT COALESCE(MAX(version_no), 0) + 1 AS next_no
       FROM tvastar.design_deliverable
      WHERE store_id = $1::bigint AND deliverable_kind_code = $2::smallint`,
    [input.store.id, input.kind],
  );
  const versionNo = asInt(ver.rows[0]?.next_no ?? 1);
  const inserted = await ctx.tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.design_deliverable (
       store_id, vendor_company_id, deliverable_kind_code, submission_bundle_id,
       version_no, status_code, started_from_sqft, file_id, parsed_document_id,
       submitted_by, submitted_at, version
     ) VALUES (
       $1::bigint, $2::bigint, $3::smallint, $4::bigint,
       $5::int, 2002, $6::smallint, $7::uuid, $8::bigint,
       $9::bigint, $10::timestamptz, 1
     )
     RETURNING id::text AS id, version`,
    [
      input.store.id,
      ctx.identity.vendorCompanyId,
      input.kind,
      input.bundleId,
      versionNo,
      input.store.template_sqft,
      input.fileId,
      input.parsedDocumentId,
      ctx.identity.userId,
      ctx.now.toISOString(),
    ],
  );
  const row = inserted.rows[0];
  if (!row) throw new AppError('INTERNAL_ERROR', 'Deliverable was not recorded.');
  return { id: row.id, version: asInt(row.version), version_no: versionNo };
}

export async function submitSdr(
  ctx: Ch2Ctx,
  storeId: string,
  input: string | { readonly fileId?: string; readonly parsedDocumentId?: string },
): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  assertAction(ctx.identity, 'ch2.sdr.submit');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  const rawFileId = typeof input === 'string' ? input : input.fileId;
  const parsedDocId = typeof input === 'string' ? null : (input.parsedDocumentId ?? null);
  let resolvedFileId = rawFileId ?? '';
  if (!resolvedFileId && parsedDocId) {
    const docRes = await ctx.tx.query<{ file_id: string }>(
      `SELECT file_id::text AS file_id FROM tvastar.parsed_document WHERE id = $1::bigint AND store_id = $2::bigint`,
      [parsedDocId, store.id],
    );
    resolvedFileId = docRes.rows[0]?.file_id ?? '';
    if (!resolvedFileId) throw new AppError('NOT_FOUND', 'Parsed SDR document not found for this store.');
  }
  const file = await loadFile(ctx.tx, resolvedFileId, store.id);
  const deliverable = await insertDeliverable(ctx, {
    store,
    kind: 9746,
    bundleId: null,
    fileId: file.id,
    parsedDocumentId: parsedDocId,
  });
  await linkFile(ctx, file, store.id, 'design_deliverable', deliverable.id);
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 2002,
    subjectTable: 'design_deliverable',
    subjectId: deliverable.id,
    storeId: store.id,
    after: { deliverable_kind_code: 9746, version_no: deliverable.version_no },
  });
  return {
    httpStatus: 201,
    data: {
      id: deliverable.id,
      version_no: deliverable.version_no,
      version: deliverable.version,
      status_code: 2002,
      deliverable_kind_code: 9746,
    },
    receipt: receipt(auditId, deliverable.version, ctx.now, await nextHolder(ctx.tx, 9002, store.pm_user_id)),
  };
}

async function designDays(ctx: Ch2Ctx, storeId: string): Promise<number> {
  const signedOn = await m2SignedOn(ctx.tx, storeId);
  if (signedOn === null) return 0;
  const today = indiaDateFromInstant(ctx.now);
  return Math.max(0, diffCalendarDays(signedOn, today));
}

async function acceptBundle(ctx: Ch2Ctx, store: StoreRow, deliverableId: string, expectedVersion: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.design.decide');
  assertNotFrozen(store, 'retail_coord_approves_with_store_id');
  if (store.store_code === null || store.store_code.trim() === '') {
    guardFailed(
      'retail_coord_approves_with_store_id',
      'store',
      store.id,
      'Retail Coordinator can accept the design set only after the store id is confirmed.',
    );
  }
  const current = await ctx.tx.query<{
    id: string;
    version: number | string;
    status_code: number | string;
    submission_bundle_id: string | null;
    deliverable_kind_code: number | string;
  }>(
    `SELECT id::text AS id, version, status_code, submission_bundle_id::text AS submission_bundle_id,
            deliverable_kind_code
       FROM tvastar.design_deliverable
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [deliverableId, store.id],
  );
  const row = current.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Design deliverable not found.');
  if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
  if (asInt(row.status_code) !== 2002) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a submitted design set can be accepted.', {
      details: {
        conflict: {
          current_version: asInt(row.version),
          current_status_code: asInt(row.status_code) as CodeInt,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const kind = asInt(row.deliverable_kind_code);
  if (kind < 9747 || kind > 9749 || row.submission_bundle_id === null) {
    fieldError('to_code', 'not_design_set', 'Acceptance applies to the clubbed 3D, GFC, and BOQ set.');
  }
  const days = await designDays(ctx, store.id);
  const siblings = await ctx.tx.query<{ id: string; deliverable_kind_code: number | string }>(
    `UPDATE tvastar.design_deliverable
        SET status_code = 2004,
            agency_design_days = $3::smallint,
            version = version + 1
      WHERE store_id = $1::bigint
        AND submission_bundle_id = $2::bigint
        AND status_code = 2002
      RETURNING id::text AS id, deliverable_kind_code`,
    [store.id, row.submission_bundle_id, days],
  );
  const kinds = new Set(siblings.rows.map((r) => asInt(r.deliverable_kind_code)));
  if (!kinds.has(9747) || !kinds.has(9748) || !kinds.has(9749)) {
    guardFailed(
      'all_three_deliverables_2004',
      'design_deliverable',
      deliverableId,
      'The clubbed design set needs 3D, GFC, and unpriced BOQ together.',
    );
  }
  let auditId = '';
  for (const sibling of siblings.rows) {
    auditId = await move(ctx, {
      fromCode: 2002,
      toCode: 2004,
      subjectTable: 'design_deliverable',
      subjectId: sibling.id,
      storeId: store.id,
      after: { deliverable_kind_code: asInt(sibling.deliverable_kind_code), agency_design_days: days },
    });
  }
  const today = indiaDateFromInstant(ctx.now);
  await ctx.tx.query(
    `UPDATE tvastar.store
        SET design_accepted_date = $2::date, version = version + 1
      WHERE id = $1::bigint`,
    [store.id, today],
  );
  const render = siblings.rows.find((r) => asInt(r.deliverable_kind_code) === 9747);
  const gfc = siblings.rows.find((r) => asInt(r.deliverable_kind_code) === 9748);
  const boq = siblings.rows.find((r) => asInt(r.deliverable_kind_code) === 9749);
  const pack = await ctx.tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.design_pack (
       store_id, version_no, status_code, started_from_sqft,
       render_deliverable_id, gfc_deliverable_id, boq_deliverable_id, version
     ) VALUES (
       $1::bigint, 1, 2201, $2::smallint, $3::bigint, $4::bigint, $5::bigint, 1
     )
     RETURNING id::text AS id, version`,
    [store.id, store.template_sqft, render?.id, gfc?.id, boq?.id],
  );
  const packRow = pack.rows[0];
  if (!packRow) throw new AppError('INTERNAL_ERROR', 'Design pack was not recorded.');
  const packAudit = await move(ctx, {
    fromCode: 0,
    toCode: 2201,
    subjectTable: 'design_pack',
    subjectId: packRow.id,
    storeId: store.id,
    after: { version_no: 1 },
  });
  return {
    data: {
      id: deliverableId,
      status_code: 2004,
      version: expectedVersion + 1,
      agency_design_days: days,
      design_pack_id: packRow.id,
      design_pack_version: asInt(packRow.version),
      design_pack_status_code: 2201,
    },
    receipt: receipt(packAudit || auditId, expectedVersion + 1, ctx.now, await nextHolder(ctx.tx, 9006, null)),
  };
}

async function ackSdr(ctx: Ch2Ctx, store: StoreRow, deliverableId: string, expectedVersion: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.sdr.ack_access');
  assertNotFrozen(store, 'pm_acknowledges_sdr_no_open_rfi');
  if (store.pm_user_id !== ctx.identity.userId) {
    guardFailed('pm_acknowledges_sdr_no_open_rfi', 'store', store.id, 'Only the assigned PM can acknowledge the SDR.');
  }
  const current = await ctx.tx.query<{
    version: number | string;
    status_code: number | string;
    deliverable_kind_code: number | string;
  }>(
    `SELECT version, status_code, deliverable_kind_code
       FROM tvastar.design_deliverable
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [deliverableId, store.id],
  );
  const row = current.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'SDR not found.');
  if (asInt(row.deliverable_kind_code) !== 9746) fieldError('to_code', 'not_sdr', 'This acknowledgement is only for the SDR.');
  if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
  const openRfi = await ctx.tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n
       FROM tvastar.sdr_rfi
      WHERE sdr_deliverable_id = $1::bigint AND status_code = 2610`,
    [deliverableId],
  );
  if (asInt(openRfi.rows[0]?.n) > 0) {
    guardFailed('pm_acknowledges_sdr_no_open_rfi', 'sdr_rfi', deliverableId, 'Answer open SDR questions before acknowledgement.');
  }
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.design_deliverable
        SET status_code = 2006, acked_by = $3::bigint, acked_at = $4::timestamptz, version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $5::int
      RETURNING version`,
    [deliverableId, store.id, ctx.identity.userId, ctx.now.toISOString(), expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(asInt(row.version), asInt(row.status_code));
  const auditId = await move(ctx, {
    fromCode: 2002,
    toCode: 2006,
    subjectTable: 'design_deliverable',
    subjectId: deliverableId,
    storeId: store.id,
    after: { deliverable_kind_code: 9746 },
  });
  return {
    data: { id: deliverableId, status_code: 2006, version },
    receipt: receipt(auditId, version, ctx.now, await nextHolder(ctx.tx, 9018, null)),
  };
}

export async function transitionDeliverable(
  ctx: Ch2Ctx,
  storeId: string,
  deliverableId: string,
  toCode: number,
  expectedVersion: number,
  _payload?: Record<string, unknown>,
): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  if (toCode === 2006) {
    const out = await ackSdr(ctx, store, deliverableId, expectedVersion);
    return { ...out, httpStatus: 200 };
  }
  if (toCode === 2004) {
    const out = await acceptBundle(ctx, store, deliverableId, expectedVersion);
    return { ...out, httpStatus: 200 };
  }
  if (toCode === 2003) {
    assertAction(ctx.identity, 'ch2.design.decide');
    const cur = await ctx.tx.query<{
      version: number | string;
      status_code: number | string;
      submission_bundle_id: string | null;
      revision_count: number | string;
    }>(
      `SELECT version, status_code, submission_bundle_id::text AS submission_bundle_id, revision_count
         FROM tvastar.design_deliverable
        WHERE id = $1::bigint AND store_id = $2::bigint
        FOR UPDATE`,
      [deliverableId, store.id],
    );
    const row = cur.rows[0];
    if (!row) throw new AppError('NOT_FOUND', 'Design deliverable not found.');
    if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
    const nextRev = asInt(row.revision_count) + 1;
    const effectiveTo = nextRev >= 2 ? 2005 : 2003;
    if (row.submission_bundle_id) {
      await ctx.tx.query(
        `UPDATE tvastar.design_deliverable
            SET status_code = $3::smallint, revision_count = revision_count + 1, version = version + 1
          WHERE store_id = $1::bigint AND submission_bundle_id = $2::bigint`,
        [store.id, row.submission_bundle_id, effectiveTo],
      );
    } else {
      await ctx.tx.query(
        `UPDATE tvastar.design_deliverable
            SET status_code = $3::smallint, revision_count = revision_count + 1, version = version + 1
          WHERE id = $1::bigint AND store_id = $2::bigint`,
        [deliverableId, store.id, effectiveTo],
      );
    }
    const auditId = await move(ctx, {
      fromCode: asInt(row.status_code),
      toCode: effectiveTo,
      subjectTable: 'design_deliverable',
      subjectId: deliverableId,
      storeId: store.id,
      after: { revision_count: nextRev },
    });
    return {
      httpStatus: 200,
      data: { id: deliverableId, status_code: effectiveTo, version: expectedVersion + 1, revision_count: nextRev },
      receipt: receipt(auditId, expectedVersion + 1, ctx.now, await nextHolder(ctx.tx, effectiveTo === 2005 ? 9003 : 9018, null)),
    };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'This design transition is not available on this route.', {
    details: {
      conflict: {
        current_version: expectedVersion,
        current_status_code: null,
        current_status_alias: null,
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

interface BoqLineDraft {
  readonly lineNo: number;
  readonly packageCode: number;
  readonly workCategory: string;
  readonly itemCode: string | null;
  readonly title: string;
  readonly specification: string;
  readonly unit: string;
  readonly unitCode: number | null;
  readonly quantity: string;
  readonly poTypeCode: number;
  readonly extra: Record<string, string | number | boolean | null>;
}

function readBoqLines(extracted: unknown): BoqLineDraft[] {
  if (typeof extracted !== 'object' || extracted === null) return [];
  const items = (extracted as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const lines: BoqLineDraft[] = [];
  let seq = 1;
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const packageCode = asInt(item['package_code'] as number | string | null);
    if (packageCode < 9151 || packageCode > 9159) continue;
    const poRaw = item['po_type_code'];
    let poType = poRaw === null || poRaw === undefined ? poTypeForPackage(packageCode) : asInt(poRaw as number);
    if (poType === 9112 || isRetiredCode(poType)) {
      throw new AppError('RETIRED_CODE', 'RETIRED_CODE: state code 9112 is retired and cannot be used.');
    }
    if (poType < 9101 || poType > 9149) poType = poTypeForPackage(packageCode);
    const unitCodeRaw = item['unit_code'];
    const unitCode = unitCodeRaw === null || unitCodeRaw === undefined ? null : asInt(unitCodeRaw as number);
    const qty = item['quantity'];
    const quantity = typeof qty === 'number' ? String(qty) : typeof qty === 'string' ? qty : '0';
    const title = typeof item['title'] === 'string' && item['title'].trim() !== '' ? item['title'].trim() : 'line';
    const spec = typeof item['specification'] === 'string' ? item['specification'] : title;
    const unit = typeof item['unit'] === 'string' && item['unit'].trim() !== '' ? item['unit'] : 'nos';
    const code = typeof item['code'] === 'string' ? item['code'].trim() : typeof item['item_code'] === 'string' ? item['item_code'].trim() : '';
    const extra = scalarMap(item['extra_fields_json'] ?? item['extra_fields']);
    lines.push({
      lineNo: asInt(item['line_no'] as number) || seq,
      packageCode,
      workCategory: typeof item['work_category'] === 'string' && item['work_category'].trim() !== '' ? item['work_category'] : 'Civil',
      itemCode: code === '' ? null : code,
      title,
      specification: spec.trim() === '' ? title : spec,
      unit,
      unitCode: unitCode !== null && unitCode >= 9161 && unitCode <= 9174 ? unitCode : null,
      quantity,
      poTypeCode: poType,
      extra,
    });
    seq += 1;
  }
  return lines;
}

async function copyBoqLines(ctx: Ch2Ctx, store: StoreRow, parsedId: string, fileId: string, extracted: unknown): Promise<number> {
  const existing = await ctx.tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n FROM tvastar.store_boq_line WHERE parsed_document_id = $1::bigint`,
    [parsedId],
  );
  if (asInt(existing.rows[0]?.n) > 0) return asInt(existing.rows[0]?.n);
  const lines = readBoqLines(extracted);
  if (lines.length === 0) fieldError('boq_parsed_document_id', 'no_lines', 'The unpriced BOQ parse has no usable lines.');
  const ver = await ctx.tx.query<{ next_no: number | string }>(
    `SELECT COALESCE(MAX(boq_version_no), 0) + 1 AS next_no
       FROM tvastar.store_boq_line WHERE store_id = $1::bigint`,
    [store.id],
  );
  const boqVersion = asInt(ver.rows[0]?.next_no ?? 1);
  for (const line of lines) {
    await ctx.tx.query(
      `INSERT INTO tvastar.store_boq_line (
         store_id, boq_version_no, line_no, source_file_id, parsed_document_id,
         started_from_sqft, package_code, work_category, item_code, po_type_code,
         title, specification, unit, unit_code, quantity, extra_fields_json
       ) VALUES (
         $1::bigint, $2::int, $3::int, $4::uuid, $5::bigint,
         $6::smallint, $7::smallint, $8::text, $9::text, $10::smallint,
         $11::text, $12::text, $13::text, $14::smallint, $15::numeric, $16::jsonb
       )`,
      [
        store.id,
        boqVersion,
        line.lineNo,
        fileId,
        parsedId,
        store.template_sqft,
        line.packageCode,
        line.workCategory,
        line.itemCode,
        line.poTypeCode,
        line.title,
        line.specification,
        line.unit,
        line.unitCode,
        line.quantity,
        JSON.stringify(line.extra),
      ],
    );
  }
  return lines.length;
}

export async function submitDesignSet(ctx: Ch2Ctx, storeId: string, body: {
  readonly renderFileId: string;
  readonly gfcFileId: string;
  readonly boqParsedDocumentId: string;
  readonly extraRenderFileIds?: readonly string[];
  readonly extraGfcFileIds?: readonly string[];
}): Promise<{ data: Record<string, unknown>; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch2.design.submit');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  const render = await loadFile(ctx.tx, body.renderFileId, store.id);
  const gfc = await loadFile(ctx.tx, body.gfcFileId, store.id);
  const doc = await ctx.tx.query<{
    id: string;
    file_id: string;
    store_id: string | null;
    status_code: number | string;
    document_kind_code: number | string;
    extracted_json: unknown;
    is_priced: boolean | null;
  }>(
    `SELECT id::text AS id, file_id::text AS file_id, store_id::text AS store_id, status_code,
            document_kind_code, extracted_json,
            (extracted_json->>'is_priced')::boolean AS is_priced
       FROM tvastar.parsed_document
      WHERE id = $1::bigint`,
    [body.boqParsedDocumentId],
  );
  const parsed = doc.rows[0];
  if (!parsed || parsed.store_id !== store.id) throw new AppError('NOT_FOUND', 'BOQ parse not found for this store.');
  if (asInt(parsed.document_kind_code) !== 9318) {
    fieldError('boq_parsed_document_id', 'not_boq', 'Design set BOQ must be an unpriced BOQ workbook.');
  }
  const parseStatus = asInt(parsed.status_code);
  if (parseStatus === 8710) {
    throw new AppError('PARSE_UNCONFIRMED', 'The BOQ workbook is still queued and cannot be submitted.');
  }
  if (parseStatus !== 8720 && parseStatus !== 8730) {
    throw new AppError('PARSE_UNCONFIRMED', 'Confirm or finish the BOQ parse before submitting the design set.');
  }
  if (parsed.is_priced === true && !ctx.identity.commercialAllowed) {
    fieldError('boq_parsed_document_id', 'priced_cells_not_allowed_in_unpriced_boq', 'Unpriced design BOQ cannot carry rate or amount cells.');
  }
  const bundle = await ctx.tx.query<{ id: string }>(`SELECT nextval('tvastar.design_bundle_seq')::text AS id`);
  const bundleId = bundle.rows[0]?.id;
  if (!bundleId) throw new AppError('INTERNAL_ERROR', 'Design bundle id was not issued.');
  const boqFile = await loadFile(ctx.tx, parsed.file_id, store.id);
  const lineCount = await copyBoqLines(ctx, store, parsed.id, boqFile.id, parsed.extracted_json);
  const renderRow = await insertDeliverable(ctx, { store, kind: 9747, bundleId, fileId: render.id, parsedDocumentId: null });
  const gfcRow = await insertDeliverable(ctx, { store, kind: 9748, bundleId, fileId: gfc.id, parsedDocumentId: null });
  const boqRow = await insertDeliverable(ctx, { store, kind: 9749, bundleId, fileId: boqFile.id, parsedDocumentId: parsed.id });
  await linkFile(ctx, render, store.id, 'design_deliverable', renderRow.id);
  for (const extraId of body.extraRenderFileIds ?? []) {
    const f = await loadFile(ctx.tx, extraId, store.id);
    await linkFile(ctx, f, store.id, 'design_deliverable', renderRow.id);
  }
  await linkFile(ctx, gfc, store.id, 'design_deliverable', gfcRow.id);
  for (const extraId of body.extraGfcFileIds ?? []) {
    const f = await loadFile(ctx.tx, extraId, store.id);
    await linkFile(ctx, f, store.id, 'design_deliverable', gfcRow.id);
  }
  await linkFile(ctx, boqFile, store.id, 'design_deliverable', boqRow.id);
  let auditId = '';
  for (const row of [renderRow, gfcRow, boqRow]) {
    auditId = await move(ctx, {
      fromCode: 0,
      toCode: 2002,
      subjectTable: 'design_deliverable',
      subjectId: row.id,
      storeId: store.id,
      after: { version_no: row.version_no },
    });
  }
  return {
    httpStatus: 201,
    data: {
      submission_bundle_id: bundleId,
      status_code: 2002,
      render_deliverable_id: renderRow.id,
      gfc_deliverable_id: gfcRow.id,
      boq_deliverable_id: boqRow.id,
      version: boqRow.version,
      boq_line_count: lineCount,
    },
    receipt: receipt(auditId, boqRow.version, ctx.now, await nextHolder(ctx.tx, 9006, null)),
  };
}

export async function confirmStoreCode(ctx: Ch2Ctx, storeId: string, body: {
  readonly expectedVersion: number;
  readonly confirmedStoreName: string;
  readonly previewedStoreCode?: string;
}): Promise<{ data: Record<string, unknown>; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch2.store_id.confirm');
  const peek = await ctx.tx.query<{ city_id: string; zone_id: string | null }>(
    `SELECT s.city_id::text AS city_id, c.zone_id::text AS zone_id
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.id = $1::bigint`,
    [storeId],
  );
  const peekRow = peek.rows[0];
  if (!peekRow) throw new AppError('NOT_FOUND', 'Store not found in your scope.');
  if (peekRow.zone_id) {
    await ctx.tx.query(`SELECT id FROM tvastar.zone WHERE id = $1::bigint FOR UPDATE`, [peekRow.zone_id]);
  }
  const cityRes = await ctx.tx.query<{ city_code: string; next_store_seq: number | string }>(
    `SELECT city_code, next_store_seq
       FROM tvastar.city
      WHERE id = $1::bigint
      FOR UPDATE`,
    [peekRow.city_id],
  );
  const city = cityRes.rows[0];
  if (!city) throw new AppError('NOT_FOUND', 'City not found for this store.');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  assertNotFrozen(store, 'm2_reached');
  if (store.version !== body.expectedVersion) versionConflict(store.version, store.status_code);
  if (store.name.trim().toLowerCase() !== body.confirmedStoreName.trim().toLowerCase()) {
    fieldError('confirmed_store_name', 'name_mismatch', 'Confirmed store name does not match the store record.');
  }
  if (store.store_code !== null && store.store_code.trim() !== '') {
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId: store.id,
      actorUserId: ctx.identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: STORE_CODE_EVENT,
      subjectTable: 'store',
      subjectId: store.id,
      delta: {
        reason_code: 'store_code_replay',
        after: { store_code: store.store_code, city_id: store.city_id },
      },
      effectiveAt: ctx.now,
    });
    return {
      httpStatus: 200,
      data: { store_id: store.id, store_code: store.store_code, already_assigned: true, version: store.version },
      receipt: receipt(auditId, store.version, ctx.now, null),
    };
  }
  const seq = asInt(city.next_store_seq);
  const candidate = formatStoreCode(city.city_code, seq);
  if (body.previewedStoreCode !== undefined && body.previewedStoreCode !== candidate) {
    fieldError('previewed_store_code', 'preview_mismatch', 'Previewed store id does not match the next city sequence.');
  }
  const clash = await ctx.tx.query<{ id: string; property_ref: string; name: string; status_code: number | string }>(
    `SELECT id::text AS id, property_ref, name, status_code
       FROM tvastar.store
      WHERE store_code IS NOT NULL
        AND lower(btrim(store_code)) = lower(btrim($1::text))
        AND id <> $2::bigint
      LIMIT 1`,
    [candidate, store.id],
  );
  const holder = clash.rows[0];
  if (holder) {
    throw new AppError(
      'DUPLICATE_CONFLICT',
      `Store code ${candidate} is already held by ${holder.property_ref} (${holder.name}).`,
      {
        details: {
          conflict: {
            current_version: store.version,
            current_status_code: asInt(holder.status_code) as CodeInt,
            current_status_alias: null,
            existing_id: holder.id,
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
      },
    );
  }
  await ctx.tx.query(
    `UPDATE tvastar.city
        SET next_store_seq = next_store_seq + 1, version = version + 1
      WHERE id = $1::bigint AND next_store_seq = $2::int`,
    [store.city_id, seq],
  );
  const updated = await ctx.tx.query<{ version: number | string; store_code: string }>(
    `UPDATE tvastar.store
        SET store_code = $2::text, version = version + 1
      WHERE id = $1::bigint AND version = $3::int AND store_code IS NULL
      RETURNING version, store_code`,
    [store.id, candidate, store.version],
  );
  const saved = updated.rows[0];
  if (!saved) versionConflict(store.version, store.status_code);
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId: store.id,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: STORE_CODE_EVENT,
    subjectTable: 'store',
    subjectId: store.id,
    delta: {
      reason_code: 'store_code_confirmed',
      after: { store_code: saved.store_code, city_id: store.city_id, seq_no: seq },
    },
    effectiveAt: ctx.now,
  });
  return {
    httpStatus: 200,
    data: {
      store_id: store.id,
      store_code: saved.store_code,
      already_assigned: false,
      version: asInt(saved.version),
      seq_no: seq,
    },
    receipt: receipt(auditId, asInt(saved.version), ctx.now, null),
  };
}

async function gcCapPaise(tx: Queryable): Promise<number> {
  const res = await tx.query<{ payload_json: { gc_advance_cap_paise?: unknown } | null }>(
    `SELECT payload_json
       FROM tvastar.master_version
      WHERE kind_code = $1::smallint AND sub_key = '' AND effective_to IS NULL
      ORDER BY version_no DESC
      LIMIT 1`,
    [GC_CAP_KIND],
  );
  const raw = res.rows[0]?.payload_json?.gc_advance_cap_paise;
  const cap = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  return Number.isInteger(cap) && cap > 0 ? cap : DEFAULT_GC_CAP_PAISE;
}

async function assertGcVendor(ctx: Ch2Ctx, store: StoreRow, vendorCompanyId: string): Promise<void> {
  const vendor = await ctx.tx.query<{ kind_code: number | string }>(
    `SELECT kind_code FROM tvastar.vendor_company WHERE id = $1::bigint AND active = true`,
    [vendorCompanyId],
  );
  if (asInt(vendor.rows[0]?.kind_code) !== 9731) {
    fieldError('vendor_company_id', 'not_gc_vendor', 'GC advance PI uses a civil and interiors vendor.');
  }
  const scope = await ctx.tx.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.vendor_company_scope
      WHERE vendor_company_id = $1::bigint
        AND city_id = $2::bigint
        AND po_type_code = $3::smallint
        AND active = true
      LIMIT 1`,
    [vendorCompanyId, store.city_id, GC_PO_TYPE],
  );
  if (!scope.rows[0]) {
    fieldError('vendor_company_id', 'scope_missing', 'Vendor is not active for this city and GC package.');
  }
}

export async function requestAdvancePi(ctx: Ch2Ctx, storeId: string, vendorCompanyId: string, poTypeCode: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  assertAction(ctx.identity, 'ch2.gc_pi.request');
  refuseRetired(poTypeCode);
  if (poTypeCode !== GC_PO_TYPE) fieldError('po_type_code', 'not_gc', 'Chapter 2 early advance is only the GC package.');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  await assertGcVendor(ctx, store, vendorCompanyId);
  const existingAlloc = await ctx.tx.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.vendor_allocation
      WHERE store_id = $1::bigint AND po_type_code = $2::smallint AND active = true
      LIMIT 1`,
    [store.id, GC_PO_TYPE],
  );
  let allocationId = existingAlloc.rows[0]?.id ?? null;
  if (allocationId === null) {
    const alloc = await ctx.tx.query<{ id: string }>(
      `INSERT INTO tvastar.vendor_allocation (
         store_id, po_type_code, vendor_company_id, proposal_status_code, selected_by, active
       ) VALUES ($1::bigint, $2::smallint, $3::bigint, 2910, $4::bigint, true)
       RETURNING id::text AS id`,
      [store.id, GC_PO_TYPE, vendorCompanyId, ctx.identity.userId],
    );
    allocationId = alloc.rows[0]?.id ?? null;
    if (allocationId === null) throw new AppError('INTERNAL_ERROR', 'Vendor allocation was not recorded.');
    await recordAuditEvent(ctx.tx, {
      storeId: store.id,
      actorUserId: ctx.identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
      subjectTable: 'vendor_allocation',
      subjectId: allocationId,
      fromCode: 0,
      toCode: 2910,
      delta: { after: { status_code: 2910, po_type_code: GC_PO_TYPE } },
      effectiveAt: ctx.now,
    });
  }
  await syncVendorCompanyStoreAssignments(ctx.tx, store.id, vendorCompanyId, 9019, GC_PO_TYPE, ctx.identity.userId);
  const pi = await ctx.tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.po_advance_pi (
       store_id, vendor_company_id, version_no, status_code, requested_by, requested_at, version
     ) VALUES ($1::bigint, $2::bigint, 1, 2101, $3::bigint, $4::timestamptz, 1)
     RETURNING id::text AS id, version`,
    [store.id, vendorCompanyId, ctx.identity.userId, ctx.now.toISOString()],
  );
  const piRow = pi.rows[0];
  if (!piRow) throw new AppError('INTERNAL_ERROR', 'Advance PI was not recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 2101,
    subjectTable: 'po_advance_pi',
    subjectId: piRow.id,
    storeId: store.id,
    after: { po_type_code: GC_PO_TYPE },
  });
  return {
    httpStatus: 201,
    data: {
      id: piRow.id,
      status_code: 2101,
      version: asInt(piRow.version),
      vendor_allocation_id: allocationId,
      po_type_code: GC_PO_TYPE,
    },
    receipt: receipt(auditId, asInt(piRow.version), ctx.now, await nextHolder(ctx.tx, 9002, ctx.identity.userId)),
  };
}

function readPayloadString(payload: Record<string, unknown> | undefined, key: string): string {
  const value = payload?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

function readPayloadInt(payload: Record<string, unknown> | undefined, key: string): number | null {
  const value = payload?.[key];
  if (typeof value === 'number' && Number.isInteger(value)) return value;
  if (typeof value === 'string' && /^-?\d+$/.test(value)) return Number(value);
  return null;
}

async function confirmAdvancePi(ctx: Ch2Ctx, store: StoreRow, piId: string, expectedVersion: number, payload: Record<string, unknown> | undefined): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.gc_pi.upload');
  const cap = await gcCapPaise(ctx.tx);
  const amount = readPayloadInt(payload, 'pi_amount_paise');
  const tax = readPayloadInt(payload, 'tax_paise') ?? 0;
  let fileId = readPayloadString(payload, 'file_id');
  const existingParsedId = readPayloadString(payload, 'parsed_document_id');
  const piNumber = readPayloadString(payload, 'pi_number');
  const piDate = readPayloadString(payload, 'pi_date');
  if (amount === null || amount !== cap) {
    fieldError('pi_amount_paise', 'cap_mismatch', 'GC advance PI amount must match the active cap.');
  }
  if (tax < 0) fieldError('tax_paise', 'negative', 'Tax cannot be negative.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(piDate)) fieldError('pi_date', 'invalid_date', 'PI date must be YYYY-MM-DD.');
  if (piNumber === '') fieldError('pi_number', 'required', 'PI number is required.');
  if (!fileId && existingParsedId) {
    const docRes = await ctx.tx.query<{ file_id: string }>(
      `SELECT file_id::text AS file_id FROM tvastar.parsed_document WHERE id = $1::bigint`,
      [existingParsedId],
    );
    fileId = docRes.rows[0]?.file_id ?? '';
  }
  const file = await loadFile(ctx.tx, fileId, store.id);
  if (!file.is_commercial || file.artifact_kind_code !== 9320) {
    fieldError('file_id', 'commercial_pi_required', 'Upload the PI as a commercial PI file first.');
  }
  const current = await ctx.tx.query<{
    version: number | string;
    status_code: number | string;
    vendor_company_id: string;
  }>(
    `SELECT version, status_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.po_advance_pi
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [piId, store.id],
  );
  const row = current.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Advance PI not found.');
  if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
  if (asInt(row.status_code) !== 2101) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a requested PI can be confirmed.', {
      details: {
        conflict: {
          current_version: asInt(row.version),
          current_status_code: asInt(row.status_code) as CodeInt,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  let parsedId = existingParsedId;
  if (!parsedId) {
    const parsed = await ctx.tx.query<{ id: string }>(
      `INSERT INTO tvastar.parsed_document (
         store_id, city_id, file_id, document_kind_code, is_commercial, vendor_company_id,
         parser_kind_code, status_code, extracted_json
       ) VALUES (
         $1::bigint, $2::bigint, $3::uuid, 9320, true, $4::bigint,
         9810, 8720, $5::jsonb
       )
       RETURNING id::text AS id`,
      [
        file.store_id ?? store.id,
        file.city_id,
        file.id,
        row.vendor_company_id,
        JSON.stringify({ schema_version: 1, pi_amount_paise: amount, tax_paise: tax }),
      ],
    );
    parsedId = parsed.rows[0]?.id ?? '';
    if (!parsedId) throw new AppError('INTERNAL_ERROR', 'PI parse record was not recorded.');
  }
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.po_advance_pi
        SET status_code = 2102,
            source_file_id = $3::uuid,
            parsed_document_id = $4::bigint,
            pi_number = $5::text,
            pi_date = $6::date,
            pi_amount_paise = $7::bigint,
            tax_paise = $8::bigint,
            pi_uploaded_by = $9::bigint,
            pi_uploaded_at = $10::timestamptz,
            version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $11::int
      RETURNING version`,
    [piId, store.id, file.id, parsedId, piNumber, piDate, amount, tax, ctx.identity.userId, ctx.now.toISOString(), expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(asInt(row.version), asInt(row.status_code));
  const auditId = await move(ctx, {
    fromCode: 2101,
    toCode: 2102,
    subjectTable: 'po_advance_pi',
    subjectId: piId,
    storeId: store.id,
    after: { pi_amount_paise: amount, po_type_code: GC_PO_TYPE },
  });
  return {
    data: { id: piId, status_code: 2102, version, parsed_document_id: parsedId, pi_amount_paise: amount },
    receipt: receipt(auditId, version, ctx.now, await nextHolder(ctx.tx, 9002, ctx.identity.userId)),
  };
}

async function passAdvancePi(ctx: Ch2Ctx, store: StoreRow, piId: string, expectedVersion: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.gc_pi.pass_fin');
  const current = await ctx.tx.query<{
    version: number | string;
    status_code: number | string;
    vendor_company_id: string;
    pi_amount_paise: string | null;
  }>(
    `SELECT version, status_code, vendor_company_id::text AS vendor_company_id, pi_amount_paise::text AS pi_amount_paise
       FROM tvastar.po_advance_pi
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [piId, store.id],
  );
  const row = current.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Advance PI not found.');
  if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
  if (asInt(row.status_code) !== 2102) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a confirmed PI can be passed to Finance.', {
      details: {
        conflict: {
          current_version: asInt(row.version),
          current_status_code: asInt(row.status_code) as CodeInt,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const handoff = await ctx.tx.query<{ id: string }>(
    `INSERT INTO tvastar.finance_tracker_handoff (
       idempotency_key, store_id, vendor_company_id, handoff_kind_code,
       subject_table, subject_id, status_code
     ) VALUES ($1::text, $2::bigint, $3::bigint, $4::smallint, 'po_advance_pi', $5::bigint, $6::smallint)
     RETURNING id::text AS id`,
    [`fin:pi:${piId}`, store.id, row.vendor_company_id, HANDOFF_KIND_PI, piId, HANDOFF_QUEUED],
  );
  const handoffId = handoff.rows[0]?.id;
  if (!handoffId) throw new AppError('INTERNAL_ERROR', 'Finance handoff was not recorded.');
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.po_advance_pi
        SET status_code = 2103,
            finance_tracker_handoff_id = $3::bigint,
            version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $4::int
      RETURNING version`,
    [piId, store.id, handoffId, expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(asInt(row.version), asInt(row.status_code));
  const piAudit = await move(ctx, {
    fromCode: 2102,
    toCode: 2103,
    subjectTable: 'po_advance_pi',
    subjectId: piId,
    storeId: store.id,
    after: { pi_amount_paise: asInt(row.pi_amount_paise) },
  });
  await move(ctx, {
    fromCode: 0,
    toCode: HANDOFF_QUEUED,
    subjectTable: 'finance_tracker_handoff',
    subjectId: handoffId,
    storeId: store.id,
    after: { handoff_kind_code: HANDOFF_KIND_PI },
  });
  return {
    data: {
      id: piId,
      status_code: 2103,
      version,
      finance_tracker_handoff_id: handoffId,
      handoff_status_code: HANDOFF_QUEUED,
      handoff_kind_code: HANDOFF_KIND_PI,
    },
    receipt: receipt(piAudit, version, ctx.now, await nextHolder(ctx.tx, 9010, null)),
  };
}

export async function transitionAdvancePi(ctx: Ch2Ctx, storeId: string, piId: string, toCode: number, expectedVersion: number, payload: Record<string, unknown> | undefined): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  if (toCode === 2102) {
    const out = await confirmAdvancePi(ctx, store, piId, expectedVersion, payload);
    return { ...out, httpStatus: 200 };
  }
  if (toCode === 2103) {
    const out = await passAdvancePi(ctx, store, piId, expectedVersion);
    return { ...out, httpStatus: 200 };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'This advance PI transition is not available on this route.', {
    details: {
      conflict: {
        current_version: expectedVersion,
        current_status_code: null,
        current_status_alias: null,
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

async function syncVendorCompanyStoreAssignments(
  tx: Queryable,
  storeId: string,
  vendorCompanyId: string,
  roleCode: number,
  poTypeCode: number | null,
  actorUserId: string,
): Promise<void> {
  await tx.query(
    `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
     SELECT u.id, $1::bigint, $3::smallint, $4::smallint, $5::bigint
       FROM tvastar.app_user u
       JOIN tvastar.user_role_grant g
         ON g.user_id = u.id AND g.role_code = $3::smallint AND g.revoked_at IS NULL
      WHERE u.vendor_company_id = $2::bigint
        AND u.is_outside = true
        AND u.active = true
        AND NOT EXISTS (
          SELECT 1 FROM tvastar.user_store_assignment usa
           WHERE usa.user_id = u.id
             AND usa.store_id = $1::bigint
             AND usa.role_code = $3::smallint
             AND COALESCE(usa.po_type_code, 0) = COALESCE($4::smallint, 0)
             AND usa.revoked_at IS NULL
        )`,
    [storeId, vendorCompanyId, roleCode, poTypeCode, actorUserId],
  );
}

export async function proposeVendorAllocation(ctx: Ch2Ctx, storeId: string, vendorCompanyId: string, poTypeCode: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  assertAction(ctx.identity, 'ch2.gc_pi.request');
  refuseRetired(poTypeCode);
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  const alloc = await ctx.tx.query<{ id: string }>(
    `INSERT INTO tvastar.vendor_allocation (
       store_id, po_type_code, vendor_company_id, proposal_status_code, selected_by, active
     ) VALUES ($1::bigint, $2::smallint, $3::bigint, 2910, $4::bigint, true)
     RETURNING id::text AS id`,
    [store.id, poTypeCode, vendorCompanyId, ctx.identity.userId],
  );
  const id = alloc.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Vendor allocation was not recorded.');
  await syncVendorCompanyStoreAssignments(ctx.tx, store.id, vendorCompanyId, 9019, poTypeCode, ctx.identity.userId);
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId: store.id,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    subjectTable: 'vendor_allocation',
    subjectId: id,
    fromCode: 0,
    toCode: 2910,
    delta: { after: { status_code: 2910, po_type_code: poTypeCode } },
    effectiveAt: ctx.now,
  });
  return {
    httpStatus: 201,
    data: { id, po_type_code: poTypeCode, proposal_status_code: 2910, version: 1 },
    receipt: receipt(auditId, 1, ctx.now, null),
  };
}

async function loadPack(tx: Queryable, storeId: string, packId: string, lock: boolean): Promise<{
  id: string;
  version: number;
  status_code: number;
}> {
  const res = await tx.query<{ id: string; version: number | string; status_code: number | string }>(
    `SELECT id::text AS id, version, status_code
       FROM tvastar.design_pack
      WHERE id = $1::bigint AND store_id = $2::bigint
      ${lock ? 'FOR UPDATE' : ''}`,
    [packId, storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Design pack not found.');
  return { id: row.id, version: asInt(row.version), status_code: asInt(row.status_code) };
}

export async function attachVmFile(ctx: Ch2Ctx, storeId: string, packId: string, body: {
  readonly slotCode: number;
  readonly fileId: string;
  readonly expectedVersion: number;
}): Promise<{ data: Record<string, unknown>; receipt: WriteReceipt; httpStatus: number }> {
  assertAction(ctx.identity, 'ch2.pack.release');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  const pack = await loadPack(ctx.tx, store.id, packId, true);
  if (pack.version !== body.expectedVersion) versionConflict(pack.version, pack.status_code);
  if (body.slotCode < 9515 || body.slotCode > 9519) fieldError('vm_slot_code', 'invalid_slot', 'VM slot is not a design-pack slot.');
  const file = await loadFile(ctx.tx, body.fileId, store.id);
  if (file.artifact_kind_code !== 9343) fieldError('file_id', 'not_vm', 'VM artwork must use the VM file kind.');
  const linkId = await linkFile(ctx, file, store.id, 'design_pack', pack.id);
  await ctx.tx.query(
    `INSERT INTO tvastar.design_pack_vm_file (
       store_id, design_pack_id, vm_slot_code, file_id, link_id, uploaded_by
     ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::uuid, $5::bigint, $6::bigint)`,
    [store.id, pack.id, body.slotCode, file.id, linkId, ctx.identity.userId],
  );
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.design_pack
        SET version = version + 1
      WHERE id = $1::bigint AND version = $2::int
      RETURNING version`,
    [pack.id, pack.version],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(pack.version, pack.status_code);
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId: store.id,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    subjectTable: 'design_pack',
    subjectId: pack.id,
    delta: { after: { vm_slot_code: body.slotCode, status_code: pack.status_code } },
    effectiveAt: ctx.now,
  });
  return {
    httpStatus: 201,
    data: { design_pack_id: pack.id, vm_slot_code: body.slotCode, version, link_id: linkId },
    receipt: receipt(auditId, version, ctx.now, await nextHolder(ctx.tx, 9006, null)),
  };
}

async function releasePack(ctx: Ch2Ctx, store: StoreRow, packId: string, expectedVersion: number): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.pack.release');
  assertNotFrozen(store, 'pack_has_all_required_files');
  const pack = await loadPack(ctx.tx, store.id, packId, true);
  if (pack.version !== expectedVersion) versionConflict(pack.version, pack.status_code);
  if (pack.status_code !== 2201) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a draft design pack can be released.', {
      details: {
        conflict: {
          current_version: pack.version,
          current_status_code: pack.status_code as CodeInt,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const slots = await ctx.tx.query<{ n: number | string }>(
    `SELECT count(DISTINCT vm_slot_code)::int AS n
       FROM tvastar.design_pack_vm_file
      WHERE design_pack_id = $1::bigint
        AND vm_slot_code = ANY($2::smallint[])`,
    [pack.id, REQUIRED_VM_SLOTS],
  );
  if (asInt(slots.rows[0]?.n) < REQUIRED_VM_SLOTS.length) {
    guardFailed('pack_has_all_required_files', 'design_pack', pack.id, 'Design pack release needs the four required VM artwork slots.');
  }
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.design_pack
        SET status_code = 2202,
            released_by = $3::bigint,
            released_at = $4::timestamptz,
            version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $5::int
      RETURNING version`,
    [pack.id, store.id, ctx.identity.userId, ctx.now.toISOString(), expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(pack.version, pack.status_code);
  const auditId = await move(ctx, {
    fromCode: 2201,
    toCode: 2202,
    subjectTable: 'design_pack',
    subjectId: pack.id,
    storeId: store.id,
  });
  return {
    data: { id: pack.id, status_code: 2202, version },
    receipt: receipt(auditId, version, ctx.now, await nextHolder(ctx.tx, 9002, store.pm_user_id)),
  };
}

async function acceptPack(ctx: Ch2Ctx, store: StoreRow, packId: string, expectedVersion: number, payload: Record<string, unknown> | undefined): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
}> {
  assertAction(ctx.identity, 'ch2.pack.review');
  assertNotFrozen(store, 'pm_accepts_released_pack_no_open_issues');
  if (store.pm_user_id !== ctx.identity.userId) {
    guardFailed('pm_accepts_released_pack_no_open_issues', 'store', store.id, 'Only the assigned PM can accept the design pack.');
  }
  const visit = readPayloadString(payload, 'site_visit_date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visit)) fieldError('site_visit_date', 'invalid_date', 'Site visit date must be YYYY-MM-DD.');
  const today = indiaDateFromInstant(ctx.now);
  if (visit > today) fieldError('site_visit_date', 'future_date', 'Site visit date cannot be in the future.');
  const pack = await loadPack(ctx.tx, store.id, packId, true);
  if (pack.version !== expectedVersion) versionConflict(pack.version, pack.status_code);
  if (pack.status_code !== 2202) {
    throw new AppError('ILLEGAL_TRANSITION', 'PM acceptance starts from a released design pack.', {
      details: {
        conflict: {
          current_version: pack.version,
          current_status_code: pack.status_code as CodeInt,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const issues = await ctx.tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n FROM tvastar.design_pack_issue WHERE design_pack_id = $1::bigint`,
    [pack.id],
  );
  if (asInt(issues.rows[0]?.n) > 0) {
    guardFailed('pm_accepts_released_pack_no_open_issues', 'design_pack_issue', pack.id, 'Clear open design pack issues before acceptance.');
  }
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.design_pack
        SET status_code = 2204,
            reviewed_by = $3::bigint,
            accepted_at = $4::timestamptz,
            site_visit_date = $5::date,
            version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $6::int
      RETURNING version`,
    [pack.id, store.id, ctx.identity.userId, ctx.now.toISOString(), visit, expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(pack.version, pack.status_code);
  await ctx.tx.query(
    `UPDATE tvastar.store
        SET design_ready_date = $2::date, version = version + 1
      WHERE id = $1::bigint`,
    [store.id, today],
  );
  const auditId = await move(ctx, {
    fromCode: 2202,
    toCode: 2204,
    subjectTable: 'design_pack',
    subjectId: pack.id,
    storeId: store.id,
  });
  return {
    data: { id: pack.id, status_code: 2204, version, design_ready_date: today, site_visit_date: visit },
    receipt: receipt(auditId, version, ctx.now, null),
  };
}

export async function transitionDesignPack(ctx: Ch2Ctx, storeId: string, packId: string, toCode: number, expectedVersion: number, payload: Record<string, unknown> | undefined): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  if (toCode === 2202) {
    const out = await releasePack(ctx, store, packId, expectedVersion);
    return { ...out, httpStatus: 200 };
  }
  if (toCode === 2204) {
    const out = await acceptPack(ctx, store, packId, expectedVersion, payload);
    return { ...out, httpStatus: 200 };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'This design pack transition is not available on this route.', {
    details: {
      conflict: {
        current_version: expectedVersion,
        current_status_code: null,
        current_status_alias: null,
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

export async function requestDeviation(
  ctx: Ch2Ctx,
  storeId: string,
  description: string,
  extra?: { readonly affectedDrawingRefs?: string; readonly supersedesDeviationId?: string },
): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  assertAction(ctx.identity, 'ch2.dev.request');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  const roleCode = ctx.identity.roleCodes[0] ?? 9002;
  const inserted = await ctx.tx.query<{ id: string; version: number | string }>(
    `INSERT INTO tvastar.design_deviation (
       store_id, version_no, status_code, requested_by, requested_by_role_code,
       description, affected_drawing_refs, supersedes_deviation_id, version
     ) VALUES ($1::bigint, 1, 2310, $2::bigint, $3::smallint, $4::text, $5::text, $6::bigint, 1)
     RETURNING id::text AS id, version`,
    [
      store.id,
      ctx.identity.userId,
      roleCode,
      description,
      extra?.affectedDrawingRefs ?? null,
      extra?.supersedesDeviationId ?? null,
    ],
  );
  const row = inserted.rows[0];
  if (!row) throw new AppError('INTERNAL_ERROR', 'Deviation was not recorded.');
  const auditId = await move(ctx, {
    fromCode: 0,
    toCode: 2310,
    subjectTable: 'design_deviation',
    subjectId: row.id,
    storeId: store.id,
  });
  return {
    httpStatus: 201,
    data: { id: row.id, status_code: 2310, version: asInt(row.version), cost_hidden: !ctx.identity.commercialAllowed },
    receipt: receipt(auditId, asInt(row.version), ctx.now, await nextHolder(ctx.tx, 9002, store.pm_user_id)),
  };
}

export async function transitionDeviation(ctx: Ch2Ctx, storeId: string, deviationId: string, toCode: number, expectedVersion: number, payload: Record<string, unknown> | undefined): Promise<{
  data: Record<string, unknown>;
  receipt: WriteReceipt;
  httpStatus: number;
}> {
  if (toCode !== 2320) {
    throw new AppError('ILLEGAL_TRANSITION', 'This deviation transition is not available on this route.', {
      details: {
        conflict: {
          current_version: expectedVersion,
          current_status_code: null,
          current_status_alias: null,
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  assertAction(ctx.identity, 'ch2.dev.assess');
  const store = await loadStore(ctx.tx, storeId, true);
  await requireM2(ctx.tx, store);
  if (store.pm_user_id !== ctx.identity.userId) {
    guardFailed('pm_attaches_deviation_impacts', 'store', store.id, 'Only the assigned PM can assess deviation impact.');
  }
  const cost = readPayloadInt(payload, 'cost_delta_paise');
  const days = readPayloadInt(payload, 'days_delta');
  if (cost === null) fieldError('cost_delta_paise', 'required', 'Cost impact in paise is required.');
  const current = await ctx.tx.query<{ version: number | string; status_code: number | string }>(
    `SELECT version, status_code
       FROM tvastar.design_deviation
      WHERE id = $1::bigint AND store_id = $2::bigint
      FOR UPDATE`,
    [deviationId, store.id],
  );
  const row = current.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Deviation not found.');
  if (asInt(row.version) !== expectedVersion) versionConflict(asInt(row.version), asInt(row.status_code));
  const updated = await ctx.tx.query<{ version: number | string }>(
    `UPDATE tvastar.design_deviation
        SET status_code = 2320,
            days_delta = $3::smallint,
            pm_assessed_by = $4::bigint,
            pm_assessed_at = $5::timestamptz,
            version = version + 1
      WHERE id = $1::bigint AND store_id = $2::bigint AND version = $6::int
      RETURNING version`,
    [deviationId, store.id, days, ctx.identity.userId, ctx.now.toISOString(), expectedVersion],
  );
  const version = asInt(updated.rows[0]?.version);
  if (!version) versionConflict(asInt(row.version), asInt(row.status_code));
  await ctx.tx.query(
    `INSERT INTO tvastar.design_deviation_commercial (
       design_deviation_id, store_id, cost_delta_paise, currency_code, assessed_by, assessed_at
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 'INR', $4::bigint, $5::timestamptz)`,
    [deviationId, store.id, cost, ctx.identity.userId, ctx.now.toISOString()],
  );
  const auditId = await move(ctx, {
    fromCode: 2310,
    toCode: 2320,
    subjectTable: 'design_deviation',
    subjectId: deviationId,
    storeId: store.id,
  });
  await recordAuditEvent(ctx.tx, {
    storeId: store.id,
    actorUserId: ctx.identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_EVENT_TYPE_STATE_CHANGE,
    subjectTable: 'design_deviation_commercial',
    subjectId: deviationId,
    delta: { after: { cost_delta_paise: cost, status_code: 2320 } },
    effectiveAt: ctx.now,
  });
  return {
    httpStatus: 200,
    data: {
      id: deviationId,
      status_code: 2320,
      version,
      cost_delta_paise: ctx.identity.commercialAllowed ? cost : null,
      cost_hidden: !ctx.identity.commercialAllowed,
    },
    receipt: receipt(auditId, version, ctx.now, null),
  };
}

export async function listDeviations(ctx: Ch2Ctx, storeId: string): Promise<{
  cost_hidden: boolean;
  deviations: Array<{
    id: string;
    status_code: number;
    version: number;
    cost_delta_paise: number | null;
    cost_hidden: boolean;
  }>;
}> {
  assertAction(ctx.identity, 'ch2.dev.request');
  const store = await loadStore(ctx.tx, storeId, false);
  const hidden = !ctx.identity.commercialAllowed;
  const res = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    version: number | string;
    cost_delta_paise: string | null;
  }>(
    `SELECT d.id::text AS id, d.status_code, d.version, c.cost_delta_paise::text AS cost_delta_paise
       FROM tvastar.design_deviation d
       LEFT JOIN tvastar.design_deviation_commercial c ON c.design_deviation_id = d.id
      WHERE d.store_id = $1::bigint
      ORDER BY d.id ASC`,
    [store.id],
  );
  return {
    cost_hidden: hidden,
    deviations: res.rows.map((row) => ({
      id: row.id,
      status_code: asInt(row.status_code),
      version: asInt(row.version),
      cost_delta_paise: hidden || row.cost_delta_paise === null ? null : asInt(row.cost_delta_paise),
      cost_hidden: hidden,
    })),
  };
}

function storeHeaderView(store: StoreRow): Record<string, unknown> {
  return {
    id: store.id,
    store_name: store.name,
    property_ref: store.property_ref,
    store_code: store.store_code,
    status_code: store.status_code,
    is_frozen: store.status_code === 1007,
    version: store.version,
  };
}

export async function getSdrsView(ctx: Ch2Ctx, storeId: string): Promise<Record<string, unknown>> {
  const store = await loadStore(ctx.tx, storeId, false);
  const signedOn = await m2SignedOn(ctx.tx, store.id);
  const m2Open = signedOn !== null && !CLOSED_STORE.has(store.status_code);
  const versionsRes = await ctx.tx.query<{
    id: string;
    version_no: number | string;
    version: number | string;
    status_code: number | string;
    file_id: string | null;
    submitted_at: Date | string | null;
    acked_at: Date | string | null;
  }>(
    `SELECT id::text AS id, version_no, version, status_code, file_id::text AS file_id, submitted_at, acked_at
       FROM tvastar.design_deliverable
      WHERE store_id = $1::bigint AND deliverable_kind_code = 9746
      ORDER BY version_no DESC`,
    [store.id],
  );
  const rfisRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    question_text: string;
    answer_text: string | null;
    version: number | string;
  }>(
    `SELECT id::text AS id, status_code, question_text, answer_text, version
       FROM tvastar.sdr_rfi
      WHERE store_id = $1::bigint
      ORDER BY id DESC`,
    [store.id],
  );
  const missingRes = await ctx.tx.query<{
    id: string;
    input_label: string;
    owed_by_role_code: number | string;
    resolved_at: Date | string | null;
    version: number | string;
  }>(
    `SELECT id::text AS id, input_label, owed_by_role_code, resolved_at, version
       FROM tvastar.sdr_missing_input
      WHERE store_id = $1::bigint
      ORDER BY id DESC`,
    [store.id],
  );
  const accessRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    note: string;
    version: number | string;
  }>(
    `SELECT id::text AS id, status_code, note, version
       FROM tvastar.sdr_access_request
      WHERE store_id = $1::bigint
      ORDER BY id DESC LIMIT 1`,
    [store.id],
  );
  const sdrTpl = await ctx.tx.query<{ file_id: string }>(
    `SELECT sft.file_id::text AS file_id
       FROM tvastar.sdr_format_template sft
       JOIN tvastar.master_version mv ON mv.id = sft.master_version_id
      WHERE mv.effective_to IS NULL
      ORDER BY mv.version_no DESC LIMIT 1`,
  );
  const acts = new Set(ctx.identity.allowedActions);
  return {
    header: storeHeaderView(store),
    m2_open: m2Open,
    sdr_format: {
      loaded: Boolean(sdrTpl.rows[0]?.file_id),
      file_id: sdrTpl.rows[0]?.file_id ?? null,
    },
    design_clock: { first_version_days: await designDays(ctx, store.id) },
    tdd_reuse: { available: false, tdd_part_b_id: null },
    access_request: accessRes.rows[0]
      ? {
          id: accessRes.rows[0].id,
          status_code: asInt(accessRes.rows[0].status_code),
          note: accessRes.rows[0].note,
          version: asInt(accessRes.rows[0].version),
        }
      : null,
    versions: versionsRes.rows.map((v) => ({
      id: v.id,
      version_no: asInt(v.version_no),
      version: asInt(v.version),
      status_code: asInt(v.status_code),
      file_id: v.file_id,
    })),
    rfis: rfisRes.rows.map((r) => ({
      id: r.id,
      status_code: asInt(r.status_code),
      question_text: r.question_text,
      answer_text: r.answer_text,
      version: asInt(r.version),
    })),
    missing_inputs: missingRes.rows.map((m) => ({
      id: m.id,
      input_label: m.input_label,
      owed_by_role_code: asInt(m.owed_by_role_code),
      resolved_at: m.resolved_at ? String(m.resolved_at) : null,
      version: asInt(m.version),
    })),
    permissions: {
      can_upload_sdr: acts.has('ch2.sdr.submit'),
      can_reuse_tdd: acts.has('ch2.sdr.submit'),
      can_acknowledge_sdr: acts.has('ch2.sdr.ack_access') && store.pm_user_id === ctx.identity.userId,
      can_ask_rfi: acts.has('ch2.sdr.ack_access') || acts.has('ch2.sdr.submit'),
      can_request_occupied_access: acts.has('ch2.sdr.submit'),
      can_confirm_occupied_access: acts.has('ch2.sdr.ack_access'),
      can_report_missing_input: acts.has('ch2.sdr.submit'),
    },
  };
}

export async function getDesignSetsView(ctx: Ch2Ctx, storeId: string): Promise<Record<string, unknown>> {
  const store = await loadStore(ctx.tx, storeId, false);
  const sdrAck = await ctx.tx.query<{ n: number | string }>(
    `SELECT count(*)::int AS n FROM tvastar.design_deliverable
      WHERE store_id = $1::bigint AND deliverable_kind_code = 9746 AND status_code = 2006`,
    [store.id],
  );
  const latestBundle = await ctx.tx.query<{
    id: string;
    submission_bundle_id: string | null;
    version_no: number | string;
    version: number | string;
    status_code: number | string;
  }>(
    `SELECT id::text AS id, submission_bundle_id::text AS submission_bundle_id, version_no, version, status_code
       FROM tvastar.design_deliverable
      WHERE store_id = $1::bigint AND deliverable_kind_code = 9749
      ORDER BY version_no DESC LIMIT 1`,
    [store.id],
  );
  const boqRes = await ctx.tx.query<{
    id: string;
    line_no: number | string;
    item_code: string | null;
    package_code: number | string;
    title: string;
    unit: string;
    quantity: string;
    extra_fields_json: Record<string, unknown>;
  }>(
    `SELECT id::text AS id, line_no, item_code, package_code, title, unit, quantity::text AS quantity, extra_fields_json
       FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint
      ORDER BY boq_version_no DESC, line_no ASC`,
    [store.id],
  );
  const rulesRes = await ctx.tx.query<{ id: string; rule_code: string; title: string; rule_text: string }>(
    `SELECT r.id::text AS id, r.rule_code, r.title, r.rule_text
       FROM tvastar.design_rule_book_row r
       JOIN tvastar.master_version mv ON mv.id = r.master_version_id
      WHERE mv.effective_to IS NULL AND r.active = true
      ORDER BY r.rule_code ASC LIMIT 100`,
  );
  const acts = new Set(ctx.identity.allowedActions);
  const bundleRow = latestBundle.rows[0];
  return {
    header: storeHeaderView(store),
    prerequisites: {
      sdr_acked: asInt(sdrAck.rows[0]?.n) > 0,
      store_id_assigned: Boolean(store.store_code && store.store_code.trim() !== ''),
      store_code: store.store_code,
    },
    started_from_sqft: store.template_sqft,
    design_clock: { first_version_days: await designDays(ctx, store.id), back_and_forth_days: 0 },
    agency_points_per_revision: -2,
    current_bundle: bundleRow
      ? {
          id: bundleRow.id,
          primary_deliverable_id: bundleRow.id,
          submission_bundle_id: bundleRow.submission_bundle_id,
          version_no: asInt(bundleRow.version_no),
          version: asInt(bundleRow.version),
          status_code: asInt(bundleRow.status_code),
          section_boq: { lines: boqRes.rows },
        }
      : null,
    design_rules: rulesRes.rows,
    checklists: [],
    revision_history: [],
    boq_lines: boqRes.rows,
    permissions: {
      can_submit_design_set: acts.has('ch2.design.submit'),
      can_approve_design: acts.has('ch2.design.decide'),
      can_request_revision: acts.has('ch2.design.decide'),
      can_record_escalation_direction: ctx.identity.roleCodes.includes(9003),
      can_decide_rule_exception: ctx.identity.roleCodes.includes(9005),
    },
  };
}

export async function getStoreCodeView(ctx: Ch2Ctx, storeId: string): Promise<Record<string, unknown>> {
  const store = await loadStore(ctx.tx, storeId, false);
  const signedOn = await m2SignedOn(ctx.tx, store.id);
  const cityRes = await ctx.tx.query<{ city_code: string; next_store_seq: number | string }>(
    `SELECT city_code, next_store_seq FROM tvastar.city WHERE id = $1::bigint`,
    [store.city_id],
  );
  const city = cityRes.rows[0];
  const preview = city ? formatStoreCode(city.city_code, asInt(city.next_store_seq)) : null;
  let previewConflict: Record<string, unknown> | null = null;
  if (preview && !store.store_code) {
    const clash = await ctx.tx.query<{ id: string; property_ref: string; name: string }>(
      `SELECT id::text AS id, property_ref, name
         FROM tvastar.store
        WHERE store_code IS NOT NULL AND lower(btrim(store_code)) = lower(btrim($1::text)) AND id <> $2::bigint
        LIMIT 1`,
      [preview, store.id],
    );
    if (clash.rows[0]) {
      previewConflict = {
        store_id: clash.rows[0].id,
        property_ref: clash.rows[0].property_ref,
        store_name: clash.rows[0].name,
      };
    }
  }
  return {
    header: storeHeaderView(store),
    m2_open: signedOn !== null && !CLOSED_STORE.has(store.status_code),
    store_name: store.name,
    version: store.version,
    assigned: store.store_code ? { store_code: store.store_code } : null,
    preview_next_store_code: store.store_code ? null : preview,
    preview_conflict: previewConflict,
    missed_store_ids: { items: [] },
    permissions: {
      can_confirm_store_id: ctx.identity.allowedActions.includes('ch2.store_id.confirm'),
    },
  };
}

export async function getAdvancePisView(ctx: Ch2Ctx, storeId: string): Promise<Record<string, unknown>> {
  if (!ctx.identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Commercial access is required to view Vendor Advance PIs.');
  }
  const store = await loadStore(ctx.tx, storeId, false);
  const cap = await gcCapPaise(ctx.tx);
  const vendorsRes = await ctx.tx.query<{ vendor_company_id: string; vendor_name: string }>(
    `SELECT vc.id::text AS vendor_company_id, vc.name AS vendor_name
       FROM tvastar.vendor_company vc
       JOIN tvastar.vendor_company_scope vcs ON vcs.vendor_company_id = vc.id
      WHERE vcs.city_id = $1::bigint AND vcs.po_type_code = $2::smallint AND vcs.active = true AND vc.active = true
      ORDER BY vc.name ASC`,
    [store.city_id, GC_PO_TYPE],
  );
  const pisRes = await ctx.tx.query<{
    id: string;
    version_no: number | string;
    version: number | string;
    status_code: number | string;
    vendor_company_id: string;
    vendor_name: string;
    pi_number: string | null;
    pi_date: Date | string | null;
    pi_amount_paise: string | null;
    tax_paise: string | null;
    handoff_status_code: number | string | null;
  }>(
    `SELECT p.id::text AS id, p.version_no, p.version, p.status_code,
            p.vendor_company_id::text AS vendor_company_id, vc.name AS vendor_name,
            p.pi_number, p.pi_date, p.pi_amount_paise::text AS pi_amount_paise, p.tax_paise::text AS tax_paise,
            h.status_code AS handoff_status_code
       FROM tvastar.po_advance_pi p
       JOIN tvastar.vendor_company vc ON vc.id = p.vendor_company_id
       LEFT JOIN tvastar.finance_tracker_handoff h ON h.id = p.finance_tracker_handoff_id
      WHERE p.store_id = $1::bigint AND p.uploaded_po_id IS NULL
      ORDER BY p.id DESC`,
    [store.id],
  );
  const discRes = await ctx.tx.query<{
    id: string;
    status_code: number | string;
    note: string;
    version: number | string;
  }>(
    `SELECT id::text AS id, status_code, note, version
       FROM tvastar.advance_discrepancy
      WHERE store_id = $1::bigint
      ORDER BY id DESC`,
    [store.id],
  );
  const acts = new Set(ctx.identity.allowedActions);
  return {
    header: storeHeaderView(store),
    gc_advance_cap_paise: cap,
    eligible_gc_vendors: vendorsRes.rows,
    pis: pisRes.rows.map((p) => ({
      id: p.id,
      version_no: asInt(p.version_no),
      version: asInt(p.version),
      status_code: asInt(p.status_code),
      vendor_company_id: p.vendor_company_id,
      vendor_name: p.vendor_name,
      pi_number: p.pi_number,
      pi_date: p.pi_date ? isoDateOf(p.pi_date) : null,
      pi_amount_paise: p.pi_amount_paise === null ? null : asInt(p.pi_amount_paise),
      tax_paise: p.tax_paise === null ? 0 : asInt(p.tax_paise),
      handoff_status_code: p.handoff_status_code === null ? 0 : asInt(p.handoff_status_code),
    })),
    payments: [],
    discrepancies: discRes.rows.map((d) => ({
      id: d.id,
      status_code: asInt(d.status_code),
      note: d.note,
      version: asInt(d.version),
    })),
    permissions: {
      can_request_gc_advance: acts.has('ch2.gc_pi.request'),
      can_upload_pi: acts.has('ch2.gc_pi.upload'),
      can_pass_to_finance: acts.has('ch2.gc_pi.pass_fin'),
      can_record_payment: ctx.identity.roleCodes.includes(9010),
      can_raise_discrepancy: acts.has('ch2.gc_pi.request') || ctx.identity.roleCodes.includes(9019),
      can_resolve_discrepancy: ctx.identity.roleCodes.includes(9010) || acts.has('ch2.gc_pi.pass_fin'),
    },
  };
}

export async function getDesignPacksView(ctx: Ch2Ctx, storeId: string): Promise<Record<string, unknown>> {
  const store = await loadStore(ctx.tx, storeId, false);
  const packsRes = await ctx.tx.query<{
    id: string;
    version_no: number | string;
    version: number | string;
    status_code: number | string;
    site_visit_date: Date | string | null;
  }>(
    `SELECT id::text AS id, version_no, version, status_code, site_visit_date
       FROM tvastar.design_pack
      WHERE store_id = $1::bigint
      ORDER BY version_no DESC`,
    [store.id],
  );
  const packs = packsRes.rows.map((p) => ({
    id: p.id,
    version_no: asInt(p.version_no),
    version: asInt(p.version),
    status_code: asInt(p.status_code),
    site_visit_date: p.site_visit_date ? isoDateOf(p.site_visit_date) : null,
  }));
  const currentPack = packs[0] ?? null;
  const vmRes = currentPack
    ? await ctx.tx.query<{ id: string; vm_slot_code: number | string; file_id: string }>(
        `SELECT DISTINCT ON (vm_slot_code) id::text AS id, vm_slot_code, file_id::text AS file_id
           FROM tvastar.design_pack_vm_file
          WHERE design_pack_id = $1::bigint
          ORDER BY vm_slot_code ASC, id DESC`,
        [currentPack.id],
      )
    : { rows: [] };
  const attachedSlots = new Set(vmRes.rows.map((r) => asInt(r.vm_slot_code)));
  const missingSlots = REQUIRED_VM_SLOTS.filter((s) => !attachedSlots.has(s));
  const issuesRes = currentPack
    ? await ctx.tx.query<{
        id: string;
        status_code: number | string;
        note: string;
        answer_text: string | null;
        version: number | string;
      }>(
        `SELECT id::text AS id, status_code, note, answer_text, version
           FROM tvastar.design_pack_issue
          WHERE design_pack_id = $1::bigint
          ORDER BY id DESC`,
        [currentPack.id],
      )
    : { rows: [] };
  const boqRes = await ctx.tx.query<{
    id: string;
    line_no: number | string;
    item_code: string | null;
    package_code: number | string;
    title: string;
    unit: string;
    quantity: string;
    extra_fields_json: Record<string, unknown>;
  }>(
    `SELECT id::text AS id, line_no, item_code, package_code, title, unit, quantity::text AS quantity, extra_fields_json
       FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint
      ORDER BY boq_version_no DESC, line_no ASC`,
    [store.id],
  );
  const issues = issuesRes.rows.map((i) => ({
    id: i.id,
    status_code: asInt(i.status_code),
    note: i.note,
    answer_text: i.answer_text,
    version: asInt(i.version),
  }));
  const openIssueCount = issues.filter((i) => i.status_code === 2510 || i.status_code === 2520).length;
  const acts = new Set(ctx.identity.allowedActions);
  return {
    header: storeHeaderView(store),
    packs,
    current_pack: currentPack,
    design_pack: currentPack,
    vm_files: vmRes.rows.map((v) => ({
      id: v.id,
      vm_slot_code: asInt(v.vm_slot_code),
      file_id: v.file_id,
    })),
    missing_required_slots: missingSlots,
    issues,
    open_issue_count: openIssueCount,
    boq_lines: boqRes.rows,
    permissions: {
      can_attach_vm: acts.has('ch2.pack.release'),
      can_release_pack: acts.has('ch2.pack.release'),
      can_answer_issue: acts.has('ch2.pack.release'),
      can_accept_pack: acts.has('ch2.pack.review') && store.pm_user_id === ctx.identity.userId,
      can_raise_issue: acts.has('ch2.pack.review') && store.pm_user_id === ctx.identity.userId,
    },
  };
}

export async function listAgencyScores(
  ctx: Ch2Ctx,
  opts: { readonly storeId: string | null; readonly limit: number },
): Promise<{ items: Array<Record<string, unknown>>; summary: Record<string, unknown> }> {
  const eventsRes = await ctx.tx.query<{
    id: string;
    store_id: string;
    store_code: string | null;
    property_ref: string;
    store_name: string;
    rule_key: string;
    points_delta: number | string;
    reason: string;
    reverses_score_event_id: string | null;
    recorded_at: Date | string;
    challenge_id: string | null;
    challenge_status_code: number | string | null;
    challenge_reason: string | null;
    challenge_version: number | string | null;
  }>(
    `SELECT se.id::text AS id, se.store_id::text AS store_id, s.store_code, s.property_ref, s.name AS store_name,
            se.rule_key, se.points_delta, se.reason,
            se.reverses_score_event_id::text AS reverses_score_event_id, se.recorded_at,
            sc.id::text AS challenge_id, sc.status_code AS challenge_status_code,
            sc.reason AS challenge_reason, sc.version AS challenge_version
       FROM tvastar.score_event se
       JOIN tvastar.store s ON s.id = se.store_id
       LEFT JOIN tvastar.score_challenge sc ON sc.score_event_id = se.id
      WHERE se.subject_kind_code = 9786
        AND ($1::bigint IS NULL OR se.store_id = $1::bigint)
      ORDER BY se.recorded_at DESC, se.id DESC
      LIMIT $2::int`,
    [opts.storeId, opts.limit],
  );
  const netRes = await ctx.tx.query<{ net_points: number | string }>(
    `SELECT COALESCE(SUM(points_delta), 0)::int AS net_points
       FROM tvastar.score_event
      WHERE subject_kind_code = 9786
        AND ($1::bigint IS NULL OR store_id = $1::bigint)`,
    [opts.storeId],
  );
  const statsRes = await ctx.tx.query<{
    store_count: number | string;
    median_days: number | string | null;
    p90_days: number | string | null;
    median_revs: number | string | null;
    p90_revs: number | string | null;
  }>(
    `SELECT count(*)::int AS store_count,
            PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY agency_design_days) AS median_days,
            PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY agency_design_days) AS p90_days,
            PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY revision_count) AS median_revs,
            PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY revision_count) AS p90_revs
       FROM tvastar.design_deliverable
      WHERE deliverable_kind_code = 9749
        AND status_code = 2004
        AND ($1::bigint IS NULL OR store_id = $1::bigint)`,
    [opts.storeId],
  );
  const st = statsRes.rows[0];
  const storeCount = asInt(st?.store_count);
  return {
    items: eventsRes.rows.map((e) => ({
      id: e.id,
      store_id: e.store_id,
      store_code: e.store_code,
      property_ref: e.property_ref,
      store_name: e.store_name,
      rule_key: e.rule_key,
      points_delta: asInt(e.points_delta),
      reason: e.reason,
      reverses_score_event_id: e.reverses_score_event_id,
      recorded_at: e.recorded_at instanceof Date ? e.recorded_at.toISOString() : String(e.recorded_at),
      challenge_id: e.challenge_id,
      challenge_status_code: e.challenge_status_code === null ? null : asInt(e.challenge_status_code),
      challenge_reason: e.challenge_reason,
      challenge_version: e.challenge_version === null ? null : asInt(e.challenge_version),
    })),
    summary: {
      store_count: storeCount,
      net_points: asInt(netRes.rows[0]?.net_points),
      median_design_days: storeCount > 0 && st?.median_days !== null ? Number(st?.median_days) : null,
      p90_design_days: storeCount > 0 && st?.p90_days !== null ? Number(st?.p90_days) : null,
      median_revisions: storeCount > 0 && st?.median_revs !== null ? Number(st?.median_revs) : null,
      p90_revisions: storeCount > 0 && st?.p90_revs !== null ? Number(st?.p90_revs) : null,
      point_rules_in_force: [],
      permissions: {
        can_challenge: ctx.identity.roleCodes.includes(9018),
        can_decide_challenge: ctx.identity.roleCodes.includes(9003),
      },
    },
  };
}
