// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import {
  AppError,
  RETIRED_CODE_DESIGN_PO_TYPE,
  ROLE_CODE,
  cellText,
  extractExtraFields,
  matchHeaderRow,
  multiplyQtyRatePaise,
  parseIsoDateCell,
  parseQuantityDecimal,
  parseTaxBp,
  readWorkbook,
  sniffMime,
  type ExtraFieldsMap,
  type FieldError,
} from '@tvastar/core';
import { BigIntIdSchema, IsoDateSchema, UuidV7Schema } from '@tvastar/contracts';
import {
  AUDIT_ORIGIN_CODE,
  StateTransitionError,
  executeStateTransition,
  recordAuditEvent,
  type RolePolicyRecord,
} from '@tvastar/db';
import { replySuccess, replyWrite } from '../../http/error-handler.js';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  computeRequestSha256,
  extractIdempotencyKey,
} from '../../http/idempotency.js';
import {
  MASTER_CATALOGUE_MANIFEST,
  SCREEN_STEP_MAP,
  assertCityInCallerScope,
  assertKeeperRole,
  assertSettingsReader,
  closeOpenTasksByStepKey,
  enqueueNotifications,
  executeSettingsWrite,
  findActiveUsersByRole,
  getPgConstraintName,
  getPgErrorCode,
  insertMasterVersionWithSameDayGuard,
  isCpoMoneyPolicy,
  isProcurementPolicy,
  isProjectHeadPolicy,
  isRetailHeadPolicy,
  loadActiveMasterVersion,
  makeWriteReceipt,
  openSettingsTask,
  queryCityReadiness,
  resolveCaller,
  resolveDesignRuleCategoryCode,
  sanitizeExtraFields,
  toUtcIso,
  withNonCommercialGlobalFileTx,
  withSettingsReadTx,
  type KeeperCheckOptions,
  type MasterVersionSummary,
  type SettingsAuthenticatedCaller,
  type SettingsRouteDeps,
  type SettingsWriteResult,
} from './settings-helpers.js';

const SaveMetaSchema = z.object({
  change_reason: z.string().trim().min(3).max(500),
  effective_from_ist: IsoDateSchema,
  expected_version_no: z.number().int().min(0).optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

type SaveMeta = z.infer<typeof SaveMetaSchema>;

const REQUIRED_DAY_LIMIT_KEYS = [
  'programme.plan_total', 'programme.site_to_retail', 'stage.design_total',
  '1.3', '1.4', '1.B', '1.5', '1.5.esc', '1.6', '1.7', '1.7.refused', '1.C',
  '2.1', '2.1.access', '2.3', '2.3.esc', '2.A', '2.B', '2.C', '2.D', '2.F', '2.G',
  '3.1', '3.2', '3.3', '3.B', '3.4', '3.5', '3.6',
  '4.A', '4.B', '4.C', '4.D', '4.F', '4.G', '4.H', '4.I', '4.J', '4.L',
  '5.1', '5.2', '5.3', '5.A', '5.5', '5.6', '5.C', '5.7',
  '6.A', '6.C', '6.D', '6.F', '6.G', '6.H', '6.I',
  '7.A', '7.B', '7.C', '7.D', '7.E', '7.F', '7.H', '7.H.cost', '7.close_assets',
  'X.4', 'sys.user_change', 'sys.lockout_recovery', 'sys.pack_reader_req', 'sys.delivery_repair',
  'store.undo_close',
] as const;

const NO_LIMIT_STEP_KEYS = new Set(['1.5', '1.6', '5.7', '6.F', '7.H', '7.close_assets']);

const OPEN_STORE_ALIASES = {
  name: ['name', 'store_name', 'site_name'],
  city_code: ['city_code', 'city'],
  cluster_code: ['cluster_code', 'cluster'],
  go_live_date: ['go_live_date', 'golive_date', 'go_live'],
  shortlist_date: ['shortlist_date', 'shortlist'],
  store_code: ['store_code', 'code'],
  carpet_area_sqft: ['carpet_area_sqft', 'carpet_area', 'sqft'],
} as const;

const CARRYOVER_ALIASES = {
  store_code: ['store_code', 'store'],
  vendor_name: ['vendor_name', 'vendor', 'legal_name'],
  po_type_code: ['po_type_code', 'po_type'],
  po_number: ['po_number', 'external_po_number'],
  issued_date: ['issued_date', 'po_date'],
  item_code: ['item_code', 'item'],
  qty: ['qty', 'quantity'],
  rate_paise: ['rate_paise', 'rate'],
  tax_bp: ['tax_bp', 'tax', 'gst'],
  currency_code: ['currency_code', 'currency'],
} as const;

function routePath(req: FastifyRequest): string {
  const raw = req.url ?? '';
  const q = raw.indexOf('?');
  return q === -1 ? raw : raw.slice(0, q);
}

function readAction(body: unknown): string {
  if (body !== null && typeof body === 'object' && 'action' in body) {
    const action = (body as { action?: unknown }).action;
    return typeof action === 'string' ? action.trim() : '';
  }
  return '';
}

function validationFailed(message: string, fieldErrors: FieldError[]): never {
  throw new AppError('VALIDATION_FAILED', message, { details: { field_errors: fieldErrors } });
}

function conflictOf(
  version: number,
  statusCode: number | null,
  statusAlias: string | null,
  existingId?: string,
  updatedAt?: string | null,
): {
  current_version: number;
  current_status_code: number | null;
  current_status_alias: string | null;
  existing_id?: string;
  updated_at_utc: string | null;
  updated_by_name: string | null;
} {
  return {
    current_version: version,
    current_status_code: statusCode,
    current_status_alias: statusAlias,
    existing_id: existingId,
    updated_at_utc: updatedAt ?? null,
    updated_by_name: null,
  };
}

function rethrowPg(err: unknown): never {
  if (err instanceof AppError) throw err;
  const code = getPgErrorCode(err);
  if (code === '23505') {
    const constraint = getPgConstraintName(err) ?? '';
    const message = constraint.includes('store_code')
      ? 'That store code is already in use.'
      : 'This save conflicts with an existing row.';
    throw new AppError('DUPLICATE_CONFLICT', message);
  }
  if (code === '23514') {
    validationFailed('A settings constraint rejected this save.', [
      { field: 'payload', reason: 'constraint_rejected' },
    ]);
  }
  throw err;
}

function mapTransitionError(err: unknown): never {
  if (!(err instanceof StateTransitionError)) throw err;
  if (err.code === 'FORBIDDEN_ROLE') throw new AppError('FORBIDDEN_ROLE', err.message);
  if (err.code === 'RETIRED_CODE') throw new AppError('RETIRED_CODE', err.message);
  throw new AppError('ILLEGAL_TRANSITION', err.message, {
    details: { conflict: conflictOf(err.fromCode, err.fromCode, null, undefined, null) },
  });
}

function refuseDesignPo(code: number, alias?: string | null): void {
  if (code === RETIRED_CODE_DESIGN_PO_TYPE || (alias !== undefined && alias !== null && /design\s*po/i.test(alias))) {
    throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function cellAt(row: readonly unknown[], index: number | undefined): unknown {
  if (index === undefined) return '';
  return row[index];
}

async function auditVersion(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  mv: MasterVersionSummary,
  rowCount: number,
  reasonCode: string,
  originCode: number = AUDIT_ORIGIN_CODE.api,
  eventTypeCode = 9912,
): Promise<string> {
  return recordAuditEvent(tx, {
    actorUserId: caller.userId,
    originCode,
    eventTypeCode,
    subjectTable: 'master_version',
    subjectId: mv.id,
    delta: {
      after: { id: mv.id, kind_code: mv.kind_code, version_no: mv.version_no },
      row_count: rowCount,
      reason_code: reasonCode,
    },
  });
}

interface SaveVersionInput {
  readonly keeperOpts: KeeperCheckOptions;
  readonly kindCode: number;
  readonly subKey?: string;
  readonly meta: SaveMeta;
  readonly payload: Record<string, unknown> | null;
  readonly rowCount?: number;
  readonly reasonCode: string;
  readonly before?: (tx: PoolClient, keeperRoleCode: number) => Promise<void>;
  readonly after?: (tx: PoolClient, mv: MasterVersionSummary) => Promise<Record<string, unknown> | void>;
}

async function saveVersion(
  req: FastifyRequest,
  reply: FastifyReply,
  deps: SettingsRouteDeps,
  caller: SettingsAuthenticatedCaller,
  input: SaveVersionInput,
): Promise<unknown> {
  return executeSettingsWrite(req, reply, deps, caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, input.keeperOpts);
    if (input.before) await input.before(tx, keeperRoleCode);
    let mv: MasterVersionSummary;
    try {
      mv = await insertMasterVersionWithSameDayGuard(tx, {
        kindCode: input.kindCode,
        subKey: input.subKey ?? '',
        keeperRoleCode,
        effectiveFromIst: input.meta.effective_from_ist,
        changeReason: input.meta.change_reason,
        changedByUserId: caller.userId,
        payloadJson: input.payload,
        expectedVersionNo: input.meta.expected_version_no,
        allowSameDaySupersede: input.meta.allow_same_day_supersede,
        rowCount: input.rowCount ?? 1,
      });
    } catch (err) {
      rethrowPg(err);
    }
    const extra = input.after ? await input.after(tx, mv) : undefined;
    const auditId = await auditVersion(tx, caller, mv, input.rowCount ?? 1, input.reasonCode);
    const data: SettingsWriteResult<Record<string, unknown>>['data'] = {
      master_version: mv,
      ...(extra ?? {}),
    };
    return { status: 201, data, receipt: makeWriteReceipt(auditId, mv.version_no) };
  });
}

async function runWorkerWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  deps: SettingsRouteDeps,
  caller: SettingsAuthenticatedCaller,
  bodyForHash: unknown,
  fn: (tx: PoolClient) => Promise<SettingsWriteResult<T>>,
): Promise<unknown> {
  const idempotencyKey = extractIdempotencyKey(req, { required: true });
  if (idempotencyKey === null) {
    throw new AppError('PRECONDITION_REQUIRED', 'Idempotency-Key header (UUIDv7) is required on write requests.');
  }
  const requestSha256 = computeRequestSha256(bodyForHash);
  const outcome = await withNonCommercialGlobalFileTx(deps.pool, caller, async (tx) => {
    const claim = await claimIdempotencyKey(tx, {
      userId: caller.userId,
      idempotencyKey,
      httpMethod: 'POST',
      routePath: routePath(req),
      requestSha256,
    });
    if (claim.status === 'replay') {
      return { replayed: true as const, httpStatus: claim.httpStatus, responseJson: claim.responseJson };
    }
    const result = await fn(tx);
    const status = result.status ?? 201;
    const envelope = replyWrite(req, reply, result.data, result.receipt, { status });
    await completeIdempotencyKey(tx, claim.recordId, status, envelope);
    return { replayed: false as const, httpStatus: status, responseJson: envelope };
  });
  if (outcome.replayed) return reply.code(outcome.httpStatus).send(outcome.responseJson);
  return outcome.responseJson;
}

async function loadFileBlob(
  tx: PoolClient,
  fileId: string,
  opts: { readonly commercial: boolean },
): Promise<{ id: string; sha256: string; mime: string; size_bytes: number; original_filename: string; store_id: string | null; city_id: string | null; is_commercial: boolean }> {
  const res = await tx.query<{
    id: string;
    sha256: string;
    mime: string;
    size_bytes: string | number;
    original_filename: string;
    store_id: string | null;
    city_id: string | null;
    is_commercial: boolean;
  }>(
    `SELECT id::text AS id, sha256, mime, size_bytes, original_filename,
            store_id::text AS store_id, city_id::text AS city_id, is_commercial
     FROM tvastar.file_blob
     WHERE id = $1::uuid`,
    [fileId],
  );
  const blob = res.rows[0];
  if (blob === undefined) throw new AppError('NOT_FOUND', 'Uploaded file was not found.');
  if (blob.is_commercial !== opts.commercial) {
    validationFailed(
      opts.commercial
        ? 'Carryover PO files must already be marked commercial.'
        : 'This file is commercial and cannot be used here.',
      [{ field: 'file_id', reason: opts.commercial ? 'commercial_file_required' : 'commercial_file_refused' }],
    );
  }
  return { ...blob, size_bytes: Number(blob.size_bytes) };
}

function requireObjectStore(deps: SettingsRouteDeps): NonNullable<SettingsRouteDeps['objectStore']> {
  if (deps.objectStore === undefined) {
    throw new AppError('STORAGE_UNAVAILABLE', 'Object storage is not configured.');
  }
  return deps.objectStore;
}

function parseSheetRows(
  bytes: Buffer,
  filename: string,
  aliases: Readonly<Record<string, readonly string[]>>,
  required: readonly string[],
): { rows: Array<{ row_no: number; values: Record<string, string>; extra_fields_json: ExtraFieldsMap }>; extra_columns: string[] } {
  const mime = sniffMime(bytes);
  if (mime === 'application/pdf' || mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp') {
    validationFailed('This cutover file is not a spreadsheet. Upload the standard template.', [
      { field: 'file_id', reason: 'spreadsheet_required' },
    ]);
  }
  let workbook: ReturnType<typeof readWorkbook>;
  try {
    workbook = readWorkbook(bytes, filename);
  } catch {
    validationFailed('The workbook could not be read. Upload the standard template.', [
      { field: 'file_id', reason: 'workbook_unreadable' },
    ]);
  }
  const sheet = workbook.sheets[0];
  if (sheet === undefined) {
    validationFailed('The workbook has no sheet.', [{ field: 'file_id', reason: 'empty_workbook' }]);
  }
  const header = matchHeaderRow(sheet.rows, aliases, required);
  if (header === null) {
    validationFailed('Required columns are missing. Upload the standard template.', [
      { field: 'header', reason: 'missing_required_columns' },
    ]);
  }
  const parsed: Array<{ row_no: number; values: Record<string, string>; extra_fields_json: ExtraFieldsMap }> = [];
  for (let i = header.headerRowIndex + 1; i < sheet.rows.length; i += 1) {
    const raw = sheet.rows[i] ?? [];
    const values: Record<string, string> = {};
    let any = false;
    for (const key of Object.keys(aliases)) {
      const text = cellText(cellAt(raw, header.colMap[key]));
      values[key] = text;
      if (text !== '') any = true;
    }
    if (!any) continue;
    parsed.push({
      row_no: i + 1,
      values,
      extra_fields_json: sanitizeExtraFields(extractExtraFields(raw, header.extraCols)),
    });
  }
  return { rows: parsed, extra_columns: header.extraColumns };
}

function isToolAdminOrCpo(caller: SettingsAuthenticatedCaller): boolean {
  return (
    caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN) ||
    caller.scope.roleCodes.includes(ROLE_CODE.CPO)
  );
}

function catalogueKey(kindCode: number, subKey: string): string {
  return `${kindCode}:${subKey}`;
}

let boundDeps: SettingsRouteDeps | undefined;

function routeDeps(): SettingsRouteDeps {
  if (boundDeps === undefined) {
    throw new AppError('INTERNAL_ERROR', 'Settings screens routes are not registered.');
  }
  return boundDeps;
}

export function registerSettingsScreensRoutes(app: FastifyInstance, deps: SettingsRouteDeps): void {
  boundDeps = deps;
  if (!app.hasRoute({ method: 'GET', url: '/api/v1/settings/rules-drawer' })) {
    app.get('/api/v1/settings/rules-drawer', async (req, reply) => {
      const caller = await resolveCaller(req, deps);
      const query = z.object({ screen_id: z.string().trim().min(1).max(80) }).parse(req.query);
      const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
        const rulesVersion = await loadActiveMasterVersion(tx, 9705, '');
        const limitsVersion = await loadActiveMasterVersion(tx, 9701, '');
        const stepKeys = SCREEN_STEP_MAP[query.screen_id] ?? [];
        const rules = rulesVersion === null
          ? []
          : (await tx.query<{ rule_key: string; rule_text: string; screen_ids: string[] }>(
            `SELECT rule_key, rule_text, screen_ids
             FROM tvastar.house_rule_row
             WHERE master_version_id = $1::bigint
               AND ($2::text = ANY(screen_ids) OR '*' = ANY(screen_ids))
             ORDER BY rule_key ASC`,
            [rulesVersion.id, query.screen_id],
          )).rows;
        const dayLimits = limitsVersion === null || stepKeys.length === 0
          ? []
          : (await tx.query<{
            step_key: string;
            work_kind_code: number;
            usual_days: number | null;
            max_days: number | null;
            remind_every_days: number | null;
          }>(
            `SELECT step_key, work_kind_code, usual_days, max_days, remind_every_days
             FROM tvastar.day_limit_row
             WHERE master_version_id = $1::bigint
               AND step_key = ANY($2::text[])
             ORDER BY step_key ASC`,
            [limitsVersion.id, stepKeys],
          )).rows;
        return {
          screen_id: query.screen_id,
          house_rules: rules,
          day_limits: dayLimits,
          house_rules_version_id: rulesVersion?.id ?? null,
          day_limits_version_id: limitsVersion?.id ?? null,
        };
      });
      return replySuccess(req, reply, data);
    });
  }

  app.get('/api/v1/settings/home', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const query = z.object({
      keeper_role_code: z.coerce.number().int().optional(),
      state: z.enum(['owed', 'loaded', 'kept_current', 'yours']).optional(),
    }).parse(req.query ?? {});
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const versionRes = await tx.query<{ kind_code: number; sub_key: string; version_count: number; kept_current: boolean }>(
        `SELECT kind_code, sub_key, COUNT(*)::int AS version_count,
                BOOL_OR(effective_from <= now() AND (effective_to IS NULL OR effective_to > now())) AS kept_current
         FROM tvastar.master_version
         GROUP BY kind_code, sub_key`,
      );
      const byKey = new Map<string, { version_count: number; kept_current: boolean }>();
      for (const row of versionRes.rows) {
        byKey.set(catalogueKey(Number(row.kind_code), row.sub_key), {
          version_count: Number(row.version_count),
          kept_current: row.kept_current === true,
        });
      }
      const catalogue = MASTER_CATALOGUE_MANIFEST.map((entry) => {
        const hit = byKey.get(catalogueKey(entry.kind_code, entry.sub_key));
        const loaded = (hit?.version_count ?? 0) > 0;
        const keptCurrent = hit?.kept_current === true;
        const owed = !loaded;
        const yours = owed && caller.scope.roleCodes.includes(entry.keeper_role_code);
        return {
          key: entry.key,
          title: entry.title,
          kind: entry.kind,
          list_no: entry.list_no,
          screen_id: entry.screen_id,
          route: entry.route,
          keeper_role_code: entry.keeper_role_code,
          kind_code: entry.kind_code,
          sub_key: entry.sub_key,
          is_commercial: entry.is_commercial,
          state: owed ? 'owed' : keptCurrent ? 'kept_current' : 'loaded',
          loaded,
          kept_current: keptCurrent,
          owed,
          yours_to_load: yours,
        };
      });
      const filtered = catalogue.filter((entry) => {
        if (query.keeper_role_code !== undefined && entry.keeper_role_code !== query.keeper_role_code) return false;
        if (query.state === 'owed') return entry.owed;
        if (query.state === 'loaded') return entry.loaded;
        if (query.state === 'kept_current') return entry.kept_current;
        if (query.state === 'yours') return entry.yours_to_load;
        return true;
      });
      const owed = catalogue.filter((entry) => entry.owed).length;
      const yoursToLoad = catalogue.filter((entry) => entry.yours_to_load).length;
      const byKeeper = new Map<number, number>();
      for (const entry of catalogue) {
        if (!entry.owed) continue;
        byKeeper.set(entry.keeper_role_code, (byKeeper.get(entry.keeper_role_code) ?? 0) + 1);
      }
      const rulesVersion = await loadActiveMasterVersion(tx, 9705, '');
      const houseCount = rulesVersion === null
        ? 0
        : Number((await tx.query<{ n: number }>(
          `SELECT COUNT(*)::int AS n FROM tvastar.house_rule_row WHERE master_version_id = $1::bigint`,
          [rulesVersion.id],
        )).rows[0]?.n ?? 0);
      const cutover = (await tx.query<{ open_stores: number; carryover_pos: number }>(
        `SELECT
           (SELECT COUNT(*)::int FROM tvastar.store WHERE is_historical_import) AS open_stores,
           (SELECT COUNT(*)::int FROM tvastar.uploaded_po WHERE is_carryover_import) AS carryover_pos`,
      )).rows[0];
      const recent = await tx.query<{
        id: string;
        kind_code: number;
        kind_alias: string;
        sub_key: string;
        version_no: number;
        keeper_role_code: number;
        recorded_at: Date | string;
        effective_from: Date | string;
      }>(
        `SELECT mv.id::text AS id, mv.kind_code, sc.alias AS kind_alias, mv.sub_key, mv.version_no,
                mv.keeper_role_code, mv.recorded_at, mv.effective_from
         FROM tvastar.master_version mv
         JOIN tvastar.state_codes sc ON sc.code = mv.kind_code
         ORDER BY mv.recorded_at DESC
         LIMIT 5`,
      );
      const cityReadiness = await queryCityReadiness(tx);
      return {
        figures: {
          owed,
          yours_to_load: yoursToLoad,
          file_lists: 20,
          house_rules: houseCount,
          catalogue: MASTER_CATALOGUE_MANIFEST.length,
        },
        cutovers: {
          open_stores: Number(cutover?.open_stores ?? 0),
          carryover_pos: Number(cutover?.carryover_pos ?? 0),
        },
        city_readiness: cityReadiness,
        catalogue: filtered,
        by_keeper_counts: [...byKeeper.entries()].map(([keeper_role_code, owed_count]) => ({
          keeper_role_code,
          owed_count,
        })),
        recent_saves: recent.rows.map((row) => ({
          id: row.id,
          kind_code: Number(row.kind_code),
          kind_alias: row.kind_alias,
          sub_key: row.sub_key,
          version_no: Number(row.version_no),
          keeper_role_code: Number(row.keeper_role_code),
          recorded_at: toUtcIso(row.recorded_at),
          effective_from: toUtcIso(row.effective_from),
        })),
      };
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/cutover/open-stores/parse', async (req, reply) => handleOpenStoresParse(req, reply));
  app.post('/api/v1/settings/cutover/open-stores/confirm', async (req, reply) => handleOpenStoresConfirm(req, reply));
  app.post('/api/v1/settings/cutover/carryover-pos/parse', async (req, reply) => handleCarryoverParse(req, reply));
  app.post('/api/v1/settings/cutover/carryover-pos/confirm', async (req, reply) => handleCarryoverConfirm(req, reply));

  app.get('/api/v1/settings/vendors', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const query = z.object({ vendor_id: BigIntIdSchema.optional() }).parse(req.query ?? {});
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      return loadVendorDirectory(tx, caller, query.vendor_id);
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/vendors', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const meta = SaveMetaSchema.parse(req.body ?? {});
    return saveVersion(req, reply, deps, caller, {
      keeperOpts: { policyPredicate: isProcurementPolicy },
      kindCode: 9740,
      meta,
      payload: { snapshot: 'vendor_directory' },
      reasonCode: 'SETTINGS_SAVE',
      after: async (tx) => ({ directory: await loadVendorDirectory(tx, caller) }),
    });
  });

  app.get('/api/v1/settings/rates', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      return loadRatesScreen(tx, caller);
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/rates', async (req, reply) => dispatchRates(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/rates/po-types', async (req, reply) => dispatchRates(req, reply, 'po_types'));
  app.post('/api/v1/settings/rates/category-map', async (req, reply) => dispatchRates(req, reply, 'category_map'));
  app.post('/api/v1/settings/rates/po-upload-limit', async (req, reply) => dispatchRates(req, reply, 'po_upload_limit'));

  app.get('/api/v1/settings/boq', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const query = z.object({
      band: z.coerce.number().int().optional(),
      carpet_area_sqft: z.coerce.number().positive().optional(),
      city_id: BigIntIdSchema.optional(),
    }).parse(req.query ?? {});
    const nominal = resolveBoqBand(query.band, query.carpet_area_sqft);
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const version = await loadActiveMasterVersion(tx, 9706, '', true);
      const lines = version === null
        ? []
        : (await tx.query<{
          nominal_sqft: number;
          package_code: number;
          work_category: string;
          item_code: string;
          title: string;
          specification: string;
          unit: string;
          default_qty: string;
          scaling_kind_code: number;
          extra_fields_json: ExtraFieldsMap;
          sort_order: number;
        }>(
          `SELECT nominal_sqft, package_code, work_category, item_code, title, specification, unit,
                  default_qty::text AS default_qty, scaling_kind_code, extra_fields_json, sort_order
           FROM tvastar.boq_template_line
           WHERE master_version_id = $1::bigint
             AND ($2::smallint IS NULL OR nominal_sqft = $2::smallint)
           ORDER BY nominal_sqft, sort_order`,
          [version.id, nominal],
        )).rows;
      let benchmarks: Array<Record<string, unknown>> | null = null;
      if (caller.scope.commercialAllowed && query.city_id !== undefined) {
        const benchVersion = await loadActiveMasterVersion(tx, 9713, '', true);
        if (benchVersion !== null) {
          const bench = await tx.query<{
            item_code: string;
            specification: string;
            unit: string;
            quantity: string;
            rate_paise: string;
            package_code: number;
            extra_fields_json: ExtraFieldsMap;
          }>(
            `SELECT item_code, specification, unit, quantity::text AS quantity, rate_paise::text AS rate_paise,
                    package_code, extra_fields_json
             FROM tvastar.past_boq_benchmark
             WHERE master_version_id = $1::bigint AND city_id = $2::bigint
             ORDER BY id ASC
             LIMIT 200`,
            [benchVersion.id, query.city_id],
          );
          benchmarks = bench.rows.map((row) => ({
            item_code: row.item_code,
            specification: row.specification,
            unit: row.unit,
            quantity: row.quantity,
            package_code: Number(row.package_code),
            quoted_paise: Number(row.rate_paise),
            rc_rate_paise: null,
            extra_fields_json: row.extra_fields_json,
          }));
        }
      }
      return {
        nominal_sqft: nominal,
        size_band: nominal === null ? null : nominal === 100 ? '<=150' : nominal === 200 ? '151-250' : '>250',
        template_version_id: version?.id ?? null,
        template_lines: lines.map((row) => ({
          ...row,
          nominal_sqft: Number(row.nominal_sqft),
          package_code: Number(row.package_code),
          scaling_kind_code: Number(row.scaling_kind_code),
          sort_order: Number(row.sort_order),
        })),
        benchmarks,
        commercial_hidden: !caller.scope.commercialAllowed,
      };
    });
    return replySuccess(req, reply, data);
  });

  app.get('/api/v1/settings/design', async (req, reply) => handleDesignGet(req, reply));
  app.post('/api/v1/settings/design', async (req, reply) => dispatchDesign(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/design/rule-book', async (req, reply) => dispatchDesign(req, reply, 'rule_book'));
  app.post('/api/v1/settings/design/rule-proposals', async (req, reply) => dispatchDesign(req, reply, 'rule_proposal'));
  app.post('/api/v1/settings/design/rule-proposals/:id/transition', async (req, reply) => dispatchDesign(req, reply, 'transition'));
  app.post('/api/v1/settings/design/exceptions', async (req, reply) => dispatchDesign(req, reply, 'exception'));
  app.post('/api/v1/settings/design/file-kinds', async (req, reply) => dispatchDesign(req, reply, 'file_kinds'));
  app.post('/api/v1/settings/design/opening-targets', async (req, reply) => dispatchDesign(req, reply, 'opening_targets'));

  app.get('/api/v1/settings/checklists', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const gfc = await loadActiveMasterVersion(tx, 9750, '', true);
      const memo = await tx.query<{
        id: string;
        file_id: string;
        review_scope_code: number;
        approved_on: Date | string;
        recorded_at: Date | string;
      }>(
        `SELECT id::text AS id, file_id::text AS file_id, review_scope_code, approved_on, recorded_at
         FROM tvastar.hr_legal_review_memo
         ORDER BY recorded_at DESC
         LIMIT 5`,
      );
      const lists = MASTER_CATALOGUE_MANIFEST.filter((entry) =>
        entry.kind === 'file_list' && [1, 2, 3, 10, 17, 20, 21, 22, 23].includes(entry.list_no ?? 0),
      );
      return {
        lists: lists.map((entry) => ({
          list_no: entry.list_no,
          title: entry.title,
          keeper_role_code: entry.keeper_role_code,
          route: entry.route,
        })),
        gfc_legend: gfc?.payload_json ?? null,
        gfc_version: gfc,
        hr_legal_memos: memo.rows.map((row) => ({
          id: row.id,
          file_id: row.file_id,
          review_scope_code: Number(row.review_scope_code),
          approved_on: toUtcIso(row.approved_on)?.slice(0, 10) ?? null,
          recorded_at: toUtcIso(row.recorded_at),
        })),
      };
    });
    return replySuccess(req, reply, data);
  });
  app.post('/api/v1/settings/checklists', async (req, reply) => dispatchChecklists(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/checklists/gfc-legend', async (req, reply) => dispatchChecklists(req, reply, 'gfc_legend'));
  app.post('/api/v1/settings/checklists/hr-legal-memo', async (req, reply) => dispatchChecklists(req, reply, 'hr_legal_memo'));

  app.get('/api/v1/settings/calendar', async (req, reply) => handleCalendarGet(req, reply));
  app.post('/api/v1/settings/calendar', async (req, reply) => dispatchCalendar(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/calendar/day-limits', async (req, reply) => dispatchCalendar(req, reply, 'day_limits'));
  app.post('/api/v1/settings/calendar/house-rules', async (req, reply) => dispatchCalendar(req, reply, 'house_rules'));
  app.post('/api/v1/settings/calendar/clocks', async (req, reply) => dispatchCalendar(req, reply, 'clock'));
  app.post('/api/v1/settings/calendar/file-policy', async (req, reply) => dispatchCalendar(req, reply, 'file_policy'));

  app.get('/api/v1/settings/money', async (req, reply) => handleMoneyGet(req, reply));
  app.post('/api/v1/settings/money', async (req, reply) => dispatchMoney(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/money/watched-thresholds', async (req, reply) => dispatchMoney(req, reply, 'watched_thresholds'));
  app.post('/api/v1/settings/money/capex-threshold', async (req, reply) => dispatchMoney(req, reply, 'capex_threshold'));
  app.post('/api/v1/settings/money/retention', async (req, reply) => dispatchMoney(req, reply, 'retention'));
  app.post('/api/v1/settings/money/boq-thresholds', async (req, reply) => dispatchMoney(req, reply, 'boq_thresholds'));
  app.post('/api/v1/settings/money/gc-advance', async (req, reply) => dispatchMoney(req, reply, 'gc_advance'));
  app.post('/api/v1/settings/money/kaizen-window', async (req, reply) => dispatchMoney(req, reply, 'kaizen_window'));
  app.post('/api/v1/settings/money/health-rules', async (req, reply) => dispatchMoney(req, reply, 'health_rules'));
  app.post('/api/v1/settings/money/delay-reasons', async (req, reply) => dispatchMoney(req, reply, 'delay_reasons'));
  app.post('/api/v1/settings/money/fitment-scale', async (req, reply) => dispatchMoney(req, reply, 'fitment_scale'));
  app.post('/api/v1/settings/money/vendor-points', async (req, reply) => dispatchMoney(req, reply, 'vendor_points'));
  app.post('/api/v1/settings/money/agency-points', async (req, reply) => dispatchMoney(req, reply, 'agency_points'));

  app.get('/api/v1/settings/upkeep', async (req, reply) => handleUpkeepGet(req, reply));
  app.post('/api/v1/settings/upkeep', async (req, reply) => dispatchUpkeep(req, reply, readAction(req.body)));
  app.post('/api/v1/settings/upkeep/calendar', async (req, reply) => dispatchUpkeep(req, reply, 'calendar'));
  app.post('/api/v1/settings/upkeep/qr-recheck', async (req, reply) => dispatchUpkeep(req, reply, 'qr_recheck'));
  app.post('/api/v1/settings/upkeep/repeat-fault', async (req, reply) => dispatchUpkeep(req, reply, 'repeat_fault'));
  app.post('/api/v1/settings/upkeep/paint-and-photos', async (req, reply) => dispatchUpkeep(req, reply, 'paint_and_photos'));
}

function resolveBoqBand(band: number | undefined, carpet: number | undefined): 100 | 200 | 300 | null {
  if (band !== undefined) {
    if (band !== 100 && band !== 200 && band !== 300) {
      validationFailed('BOQ band must be 100, 200, or 300.', [{ field: 'band', reason: 'invalid_band' }]);
    }
    return band;
  }
  if (carpet === undefined) return null;
  if (carpet <= 150) return 100;
  if (carpet <= 250) return 200;
  return 300;
}

async function loadVendorDirectory(
  tx: PoolClient,
  caller: SettingsAuthenticatedCaller,
  vendorId?: string,
): Promise<Record<string, unknown>> {
  const vendors = await tx.query<{
    id: string;
    legal_name: string;
    kind_code: number;
    active: boolean;
    gstin: string | null;
  }>(
    `SELECT id::text AS id, legal_name, kind_code, active, gstin
     FROM tvastar.vendor_company
     ORDER BY legal_name ASC
     LIMIT 200`,
  );
  const scopes = await tx.query<{ vendor_company_id: string; city_id: string; city_code: string; po_type_code: number }>(
    `SELECT vcs.vendor_company_id::text AS vendor_company_id, vcs.city_id::text AS city_id,
            c.city_code, vcs.po_type_code
     FROM tvastar.vendor_company_scope vcs
     JOIN tvastar.city c ON c.id = vcs.city_id
     WHERE vcs.active = true`,
  );
  const scopeByVendor = new Map<string, Array<{ city_id: string; city_code: string; po_type_code: number }>>();
  for (const row of scopes.rows) {
    const list = scopeByVendor.get(row.vendor_company_id) ?? [];
    list.push({ city_id: row.city_id, city_code: row.city_code, po_type_code: Number(row.po_type_code) });
    scopeByVendor.set(row.vendor_company_id, list);
  }
  const commercial = caller.scope.commercialAllowed;
  let ratePreview: unknown = null;
  if (commercial && vendorId !== undefined) {
    const preview = await tx.query<{ item_code: string; rate_paise: string; tax_bp: number; currency_code: string }>(
      `SELECT ic.item_code, rcl.rate_paise::text AS rate_paise, rcl.tax_bp, rcl.currency_code
       FROM tvastar.rate_contract_line rcl
       JOIN tvastar.rate_contract_version rcv ON rcv.id = rcl.rate_contract_version_id
       JOIN tvastar.item_catalogue ic ON ic.id = rcl.item_id
       WHERE rcv.vendor_company_id = $1::bigint
       ORDER BY rcv.version_no DESC, rcl.id ASC
       LIMIT 25`,
      [vendorId],
    );
    ratePreview = preview.rows.map((row) => ({
      item_code: row.item_code,
      rate_paise: Number(row.rate_paise),
      tax_bp: Number(row.tax_bp),
      currency_code: row.currency_code.trim(),
    }));
  }
  return {
    commercial_hidden: !commercial,
    vendors: vendors.rows.map((row) => ({
      id: row.id,
      legal_name: row.legal_name,
      kind_code: Number(row.kind_code),
      active: row.active,
      gstin: row.gstin,
      scopes: scopeByVendor.get(row.id) ?? [],
      rate_preview: commercial && vendorId === row.id ? ratePreview : null,
    })),
  };
}

async function loadRatesScreen(tx: PoolClient, caller: SettingsAuthenticatedCaller): Promise<Record<string, unknown>> {
  const types = await tx.query<{ code: number; alias: string; meaning: string; active: boolean; sort_order: number }>(
    `SELECT code, alias, meaning, active, sort_order
     FROM tvastar.state_codes
     WHERE vocabulary = 'po_type'
     ORDER BY sort_order ASC, code ASC`,
  );
  const mapVersion = await tx.query<{ id: string }>(
    `SELECT mv.id::text AS id
     FROM tvastar.master_version mv
     WHERE mv.kind_code = 9721 AND mv.sub_key = ''
       AND EXISTS (SELECT 1 FROM tvastar.work_category_po_map m WHERE m.master_version_id = mv.id)
     ORDER BY mv.effective_from DESC, mv.version_no DESC
     LIMIT 1`,
  );
  const mapId = mapVersion.rows[0]?.id ?? null;
  const maps = mapId === null
    ? []
    : (await tx.query<{ boq_tab_name: string; work_category: string; po_type_code: number; map_rule_note: string }>(
      `SELECT boq_tab_name, work_category, po_type_code, map_rule_note
       FROM tvastar.work_category_po_map
       WHERE master_version_id = $1::bigint
       ORDER BY boq_tab_name, work_category`,
      [mapId],
    )).rows;
  const limits = await loadActiveMasterVersion(tx, 9701, '', true);
  const upload = limits === null
    ? null
    : (await tx.query<{ max_days: number | null; usual_days: number | null; remind_every_days: number | null }>(
      `SELECT max_days, usual_days, remind_every_days
       FROM tvastar.day_limit_row
       WHERE master_version_id = $1::bigint AND step_key = '3.6'`,
      [limits.id],
    )).rows[0] ?? null;
  return {
    commercial_hidden: !caller.scope.commercialAllowed,
    po_types: types.rows.map((row) => ({
      code: Number(row.code),
      alias: row.alias,
      meaning: row.meaning,
      active: row.active && Number(row.code) !== RETIRED_CODE_DESIGN_PO_TYPE,
      retired: Number(row.code) === RETIRED_CODE_DESIGN_PO_TYPE || row.active === false,
      sort_order: Number(row.sort_order),
    })),
    category_map: maps.map((row) => ({ ...row, po_type_code: Number(row.po_type_code) })),
    category_map_version_id: mapId,
    po_upload_limit: upload === null ? null : {
      step_key: '3.6',
      max_days: upload.max_days === null ? null : Number(upload.max_days),
      usual_days: upload.usual_days === null ? null : Number(upload.usual_days),
      remind_every_days: upload.remind_every_days === null ? null : Number(upload.remind_every_days),
      master_version_id: limits?.id ?? null,
    },
  };
}

async function dispatchRates(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  if (action === 'po_types' || action === 'po-types') return savePoTypes(req, reply, caller);
  if (action === 'category_map' || action === 'category-map') return saveCategoryMap(req, reply, caller);
  if (action === 'po_upload_limit' || action === 'po-upload-limit') return savePoUploadLimit(req, reply, caller);
  validationFailed('Unknown rates action.', [{ field: 'action', reason: 'unknown_action' }]);
}

async function savePoTypes(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    changes: z.array(z.object({
      code: z.number().int().min(9101).max(9149),
      active: z.boolean(),
      alias: z.string().trim().min(1).max(80).optional(),
    })).min(1),
  }).parse(req.body ?? {});
  for (const change of body.changes) refuseDesignPo(change.code, change.alias);
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { requireCommercial: true, policyPredicate: isProcurementPolicy },
    kindCode: 9721,
    meta: body,
    payload: { changed_codes: body.changes.map((change) => change.code) },
    rowCount: body.changes.length,
    reasonCode: 'SETTINGS_SAVE',
    before: async (tx) => {
      for (const change of body.changes) {
        const updated = await tx.query(
          `UPDATE tvastar.state_codes
           SET active = $2::boolean
           WHERE code = $1::smallint AND vocabulary = 'po_type' AND code <> 9112`,
          [change.code, change.active],
        );
        if (updated.rowCount === 0) {
          validationFailed(`PO type ${change.code} was not found.`, [{ field: 'code', reason: 'unknown_po_type' }]);
        }
      }
    },
  });
}

async function saveCategoryMap(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rows: z.array(z.object({
      boq_tab_name: z.string().trim().min(1).max(80),
      work_category: z.string().trim().min(1).max(120),
      po_type_code: z.number().int().min(9101).max(9149),
      map_rule_note: z.string().trim().min(1).max(500),
    })).min(1),
  }).parse(req.body ?? {});
  for (const row of body.rows) refuseDesignPo(row.po_type_code);
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { requireCommercial: true, policyPredicate: isProcurementPolicy },
    kindCode: 9721,
    meta: body,
    payload: { row_count: body.rows.length },
    rowCount: body.rows.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const row of body.rows) {
        await tx.query(
          `INSERT INTO tvastar.work_category_po_map
             (master_version_id, boq_tab_name, work_category, po_type_code, map_rule_note)
           VALUES ($1::bigint, $2::text, $3::text, $4::smallint, $5::text)`,
          [mv.id, row.boq_tab_name, row.work_category, row.po_type_code, row.map_rule_note],
        );
      }
      return { saved_row_count: body.rows.length };
    },
  });
}

async function savePoUploadLimit(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    max_days: z.number().int().min(0).max(365),
  }).parse(req.body ?? {});
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, {
      policyPredicate: (policy) => isProcurementPolicy(policy) || isCpoMoneyPolicy(policy),
    });
    const active = await loadActiveMasterVersion(tx, 9701, '');
    if (active === null) {
      validationFailed('Calendar day limits must exist before the PO upload limit can change.', [
        { field: 'day_limits', reason: 'missing_day_limits' },
      ]);
    }
    const existing = await tx.query<{
      step_key: string;
      work_kind_code: number;
      usual_days: number | null;
      max_days: number | null;
      remind_every_days: number | null;
    }>(
      `SELECT step_key, work_kind_code, usual_days, max_days, remind_every_days
       FROM tvastar.day_limit_row
       WHERE master_version_id = $1::bigint`,
      [active.id],
    );
    if (!existing.rows.some((row) => row.step_key === '3.6')) {
      validationFailed('Step 3.6 is missing from the active day-limit version.', [
        { field: 'step_key', reason: 'missing_step_3_6' },
      ]);
    }
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9701,
      subKey: '',
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { step_key: '3.6', max_days: body.max_days },
      expectedVersionNo: body.expected_version_no,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount: existing.rows.length,
    });
    for (const row of existing.rows) {
      const maxDays = row.step_key === '3.6' ? body.max_days : row.max_days;
      await tx.query(
        `INSERT INTO tvastar.day_limit_row
           (master_version_id, step_key, work_kind_code, usual_days, max_days, remind_every_days)
         VALUES ($1::bigint, $2::text, $3::smallint, $4::smallint, $5::smallint, $6::smallint)`,
        [mv.id, row.step_key, row.work_kind_code, row.usual_days, maxDays, row.remind_every_days],
      );
    }
    const auditId = await auditVersion(tx, caller, mv, existing.rows.length, 'SETTINGS_SAVE');
    return {
      status: 201,
      data: { master_version: mv, step_key: '3.6', max_days: body.max_days },
      receipt: makeWriteReceipt(auditId, mv.version_no),
    };
  });
}

async function handleDesignGet(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const data = await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    const reader = await assertSettingsReader(tx, caller, { allowAgencyOnDesign: true });
    const book = await loadActiveMasterVersion(tx, 9719, '', true);
    const rules = book === null
      ? []
      : (await tx.query(
        `SELECT rule_code, title, category_code, rule_text, rationale, active, extra_fields_json
         FROM tvastar.design_rule_book_row
         WHERE master_version_id = $1::bigint
         ORDER BY rule_code ASC`,
        [book.id],
      )).rows;
    const proposalWhere = reader.isAgencyOnly ? 'WHERE proposed_by = $1::bigint' : '';
    const proposalParams = reader.isAgencyOnly ? [caller.userId] : [];
    const proposals = await tx.query(
      `SELECT id::text AS id, proposed_by::text AS proposed_by, target_rule_code, category_code,
              proposed_text, rationale, store_id::text AS store_id, status_code, version, created_at
       FROM tvastar.design_rule_proposal
       ${proposalWhere}
       ORDER BY created_at DESC
       LIMIT 100`,
      proposalParams,
    );
    if (reader.isAgencyOnly) {
      return {
        is_agency_only: true,
        rule_book: rules,
        rule_book_version: book,
        proposals: proposals.rows,
        exceptions: [],
        opening_targets: null,
        city_readiness: null,
      };
    }
    const exceptions = await tx.query(
      `SELECT id::text AS id, store_id::text AS store_id, rule_code, approved_by::text AS approved_by, approved_at
       FROM tvastar.design_rule_exception
       ORDER BY approved_at DESC
       LIMIT 100`,
    );
    const targetsVersion = await loadActiveMasterVersion(tx, 9704, '', true);
    const targets = targetsVersion === null
      ? []
      : (await tx.query(
        `SELECT city_id::text AS city_id, quarter_start, target_count, is_baseline
         FROM tvastar.opening_target
         WHERE master_version_id = $1::bigint
         ORDER BY quarter_start, city_id`,
        [targetsVersion.id],
      )).rows;
    const fileKinds = await loadActiveMasterVersion(tx, 9738, '', true);
    return {
      is_agency_only: false,
      rule_book: rules,
      rule_book_version: book,
      proposals: proposals.rows,
      exceptions: exceptions.rows,
      file_kinds: fileKinds?.payload_json ?? null,
      opening_targets: targets,
      opening_targets_version: targetsVersion,
      city_readiness: await queryCityReadiness(tx),
    };
  });
  return replySuccess(req, reply, data);
}

async function dispatchDesign(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const resolved = action || 'rule_book';
  if (resolved === 'rule_book' || resolved === 'rule-book') return saveDesignRuleBook(req, reply, caller);
  if (resolved === 'rule_proposal' || resolved === 'propose') return saveDesignProposal(req, reply, caller);
  if (resolved === 'transition' || resolved === 'decide') return transitionDesignProposal(req, reply, caller);
  if (resolved === 'exception') return saveDesignException(req, reply, caller);
  if (resolved === 'file_kinds' || resolved === 'file-kinds') return saveDesignFileKinds(req, reply, caller);
  if (resolved === 'opening_targets' || resolved === 'opening-targets') return saveOpeningTargets(req, reply, caller);
  validationFailed('Unknown design action.', [{ field: 'action', reason: 'unknown_action' }]);
}

async function saveDesignRuleBook(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rules: z.array(z.object({
      rule_code: z.string().trim().min(1).max(40),
      title: z.string().trim().max(200).optional(),
      category_code: z.number().int().optional(),
      category_label: z.string().trim().max(80).optional(),
      rule_text: z.string().trim().min(1).max(4000),
      rationale: z.string().trim().max(2000).optional(),
      active: z.boolean().optional(),
      extra_fields_json: z.record(z.string(), z.unknown()).optional(),
    })).min(1),
  }).parse(req.body ?? {});
  const prepared = body.rules.map((rule, index) => {
    const category = resolveDesignRuleCategoryCode(rule.category_code, rule.category_label);
    if (category === null) {
      validationFailed('Each design rule needs a category.', [{ field: 'category_code', row: index + 1, reason: 'category_required' }]);
    }
    return { ...rule, category_code: category, extra_fields_json: sanitizeExtraFields(rule.extra_fields_json) };
  });
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isRetailHeadPolicy },
    kindCode: 9719,
    meta: body,
    payload: { row_count: prepared.length },
    rowCount: prepared.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const rule of prepared) {
        await tx.query(
          `INSERT INTO tvastar.design_rule_book_row
             (master_version_id, rule_code, title, category_code, rule_text, rationale, active, extra_fields_json)
           VALUES ($1::bigint, $2::text, $3::text, $4::smallint, $5::text, $6::text, $7::boolean, $8::jsonb)`,
          [
            mv.id,
            rule.rule_code,
            rule.title ?? '',
            rule.category_code,
            rule.rule_text,
            rule.rationale ?? '',
            rule.active ?? true,
            JSON.stringify(rule.extra_fields_json),
          ],
        );
      }
      return { saved_row_count: prepared.length };
    },
  });
}

async function saveDesignProposal(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = z.object({
    category_code: z.number().int().optional(),
    category_label: z.string().trim().max(80).optional(),
    proposed_text: z.string().trim().min(3).max(4000),
    rationale: z.string().trim().min(3).max(2000),
    target_rule_code: z.string().trim().min(1).max(40).optional(),
    store_id: BigIntIdSchema.optional(),
  }).parse(req.body ?? {});
  const category = resolveDesignRuleCategoryCode(body.category_code, body.category_label);
  if (category === null) validationFailed('A design category is required.', [{ field: 'category_code', reason: 'category_required' }]);
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    await assertKeeperRole(tx, caller, {
      requireSettingsKeeper: false,
      policyPredicate: (policy) => policy.allowedActions.includes('settings.design_rule.propose') || policy.roleCode === ROLE_CODE.DESIGN_AGENCY,
    });
    const inserted = await tx.query<{ id: string; version: number }>(
      `INSERT INTO tvastar.design_rule_proposal
         (proposed_by, target_rule_code, category_code, proposed_text, rationale, store_id, status_code)
       VALUES ($1::bigint, $2::text, $3::smallint, $4::text, $5::text, $6::bigint, 7710)
       RETURNING id::text AS id, version`,
      [caller.userId, body.target_rule_code ?? null, category, body.proposed_text, body.rationale, body.store_id ?? null],
    );
    const row = inserted.rows[0];
    if (row === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to save the design rule proposal.');
    const heads = await findActiveUsersByRole(tx, [ROLE_CODE.RETAIL_HEAD]);
    const owner = heads[0];
    if (owner !== undefined) {
      await openSettingsTask(tx, {
        storeId: body.store_id ?? null,
        stepKey: 'design_rule_proposal',
        subjectTable: 'design_rule_proposal',
        subjectId: row.id,
        targetScreenId: 's_settings_design',
        titleSummary: 'Review a design rule proposal',
        ownerUserId: owner.id,
        escalationManagerId: owner.reporting_manager_id,
        dueDays: 3,
      });
    }
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9915,
      subjectTable: 'design_rule_proposal',
      subjectId: row.id,
      toCode: 7710,
      delta: { after: { status_code: 7710 }, reason_code: 'DESIGN_RULE_PROPOSAL' },
    });
    return {
      status: 201,
      data: { proposal_id: row.id, status_code: 7710, version: Number(row.version) },
      receipt: makeWriteReceipt(auditId, Number(row.version)),
    };
  });
}

async function transitionDesignProposal(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const params = z.object({ id: BigIntIdSchema.optional() }).parse(req.params ?? {});
  const body = z.object({
    proposal_id: BigIntIdSchema.optional(),
    to_code: z.union([z.literal(7720), z.literal(7730)]),
    expected_version: z.number().int().min(1),
    decision_note: z.string().trim().max(2000).optional(),
  }).parse(req.body ?? {});
  const proposalId = params.id ?? body.proposal_id;
  if (proposalId === undefined) validationFailed('proposal_id is required.', [{ field: 'proposal_id', reason: 'required' }]);
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, { policyPredicate: isRetailHeadPolicy });
    const locked = await tx.query<{
      id: string;
      status_code: number;
      version: number;
      proposed_by: string;
      target_rule_code: string | null;
      category_code: number;
      proposed_text: string;
      rationale: string;
      store_id: string | null;
    }>(
      `SELECT id::text AS id, status_code, version, proposed_by::text AS proposed_by, target_rule_code,
              category_code, proposed_text, rationale, store_id::text AS store_id
       FROM tvastar.design_rule_proposal
       WHERE id = $1::bigint
       FOR UPDATE`,
      [proposalId],
    );
    const proposal = locked.rows[0];
    if (proposal === undefined) throw new AppError('NOT_FOUND', 'Design rule proposal was not found.');
    if (Number(proposal.version) !== body.expected_version) {
      throw new AppError('VERSION_CONFLICT', 'The proposal version does not match.', {
        details: { conflict: conflictOf(Number(proposal.version), Number(proposal.status_code), null, proposal.id, null) },
      });
    }
    if (Number(proposal.status_code) !== 7710) {
      throw new AppError('ILLEGAL_TRANSITION', 'Only a proposed rule can be accepted or declined.', {
        details: { conflict: conflictOf(Number(proposal.version), Number(proposal.status_code), null, proposal.id, null) },
      });
    }
    try {
      await executeStateTransition(tx, {
        fromCode: 7710,
        toCode: body.to_code,
        roleCodes: caller.scope.roleCodes,
        subjectTable: 'design_rule_proposal',
        subjectId: proposal.id,
        storeId: proposal.store_id,
        actorUserId: caller.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9915,
        delta: { after: { status_code: body.to_code }, reason_code: 'DESIGN_RULE_DECISION' },
      });
    } catch (err) {
      mapTransitionError(err);
    }
    let appliedVersionId: string | null = null;
    if (body.to_code === 7720) {
      const active = await loadActiveMasterVersion(tx, 9719, '', true);
      const mv = await insertMasterVersionWithSameDayGuard(tx, {
        kindCode: 9719,
        subKey: '',
        keeperRoleCode,
        effectiveFromIst: new Date().toISOString().slice(0, 10),
        changeReason: 'Accepted design rule proposal',
        changedByUserId: caller.userId,
        payloadJson: { proposal_id: proposal.id, to_code: 7720 },
        allowSameDaySupersede: true,
        rowCount: 1,
      });
      appliedVersionId = mv.id;
      const currentRows = active === null
        ? []
        : (await tx.query<{
          rule_code: string;
          title: string;
          category_code: number;
          rule_text: string;
          rationale: string;
          active: boolean;
          extra_fields_json: ExtraFieldsMap;
        }>(
          `SELECT rule_code, title, category_code, rule_text, rationale, active, extra_fields_json
           FROM tvastar.design_rule_book_row
           WHERE master_version_id = $1::bigint`,
          [active.id],
        )).rows;
      const target = proposal.target_rule_code;
      let seenTarget = false;
      for (const rule of currentRows) {
        const matches = target !== null && rule.rule_code === target;
        if (matches) seenTarget = true;
        await tx.query(
          `INSERT INTO tvastar.design_rule_book_row
             (master_version_id, rule_code, title, category_code, rule_text, rationale, active, extra_fields_json)
           VALUES ($1::bigint, $2::text, $3::text, $4::smallint, $5::text, $6::text, true, $7::jsonb)`,
          [
            mv.id,
            rule.rule_code,
            rule.title,
            matches ? proposal.category_code : rule.category_code,
            matches ? proposal.proposed_text : rule.rule_text,
            matches ? proposal.rationale : rule.rationale,
            JSON.stringify(rule.extra_fields_json ?? {}),
          ],
        );
      }
      if (!seenTarget) {
        const ruleCode = target ?? `P-${proposal.id}`;
        await tx.query(
          `INSERT INTO tvastar.design_rule_book_row
             (master_version_id, rule_code, title, category_code, rule_text, rationale, active, extra_fields_json)
           VALUES ($1::bigint, $2::text, '', $3::smallint, $4::text, $5::text, true, '{}'::jsonb)`,
          [mv.id, ruleCode, proposal.category_code, proposal.proposed_text, proposal.rationale],
        );
      }
      await auditVersion(tx, caller, mv, currentRows.length + (seenTarget ? 0 : 1), 'DESIGN_RULE_PROPOSAL');
    }
    await tx.query(
      `UPDATE tvastar.design_rule_proposal
       SET status_code = $2::smallint,
           decided_by = $3::bigint,
           decided_at = now(),
           decision_note = $4::text,
           applied_version_id = $5::bigint,
           version = version + 1
       WHERE id = $1::bigint`,
      [proposal.id, body.to_code, caller.userId, body.decision_note ?? null, appliedVersionId],
    );
    await closeOpenTasksByStepKey(tx, {
      stepKey: 'design_rule_proposal',
      actorUserId: caller.userId,
      subjectTable: 'design_rule_proposal',
      subjectId: proposal.id,
    });
    await enqueueNotifications(tx, {
      dedupePrefix: `design-proposal:${proposal.id}:${body.to_code}`,
      recipientUserIds: [proposal.proposed_by],
      channelCodes: [9754, 9751],
      noticeKindCode: 9526,
      targetScreenId: 's_settings_design',
      payload: { proposal_id: proposal.id, status_code: body.to_code },
    });
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9915,
      subjectTable: 'design_rule_proposal',
      subjectId: proposal.id,
      fromCode: 7710,
      toCode: body.to_code,
      delta: { after: { status_code: body.to_code }, reason_code: 'DESIGN_RULE_DECISION' },
    });
    return {
      status: 200,
      data: { proposal_id: proposal.id, status_code: body.to_code, applied_version_id: appliedVersionId },
      receipt: makeWriteReceipt(auditId, body.expected_version + 1),
    };
  });
}

async function saveDesignException(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = z.object({
    store_id: BigIntIdSchema,
    rule_code: z.string().trim().min(1).max(40),
    reason: z.string().trim().min(3).max(2000),
    change_reason: z.string().trim().min(3).max(500).optional(),
  }).parse(req.body ?? {});
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    await assertKeeperRole(tx, caller, { policyPredicate: isRetailHeadPolicy });
    const store = await tx.query<{ id: string; city_id: string; zone_id: string | null; status_code: number }>(
      `SELECT s.id::text AS id, s.city_id::text AS city_id, c.zone_id::text AS zone_id, s.status_code
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       WHERE s.id = $1::bigint`,
      [body.store_id],
    );
    const storeRow = store.rows[0];
    if (storeRow === undefined) throw new AppError('NOT_FOUND', 'Store was not found.');
    if ([1006, 1008, 1009].includes(Number(storeRow.status_code))) {
      validationFailed('Closed, cancelled, or rejected stores cannot take a design exception.', [
        { field: 'store_id', reason: 'store_not_open' },
      ]);
    }
    assertCityInCallerScope(caller, storeRow.city_id, storeRow.zone_id, false);
    const book = await loadActiveMasterVersion(tx, 9719, '');
    if (book === null) validationFailed('No active design rule book.', [{ field: 'rule_code', reason: 'no_rule_book' }]);
    const rule = await tx.query(
      `SELECT 1 FROM tvastar.design_rule_book_row
       WHERE master_version_id = $1::bigint AND rule_code = $2::text AND active = true`,
      [book.id, body.rule_code],
    );
    if (rule.rows.length === 0) {
      validationFailed('That rule is not on the active design rule book.', [{ field: 'rule_code', reason: 'unknown_rule' }]);
    }
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.design_rule_exception (store_id, rule_code, reason, approved_by)
       VALUES ($1::bigint, $2::text, $3::text, $4::bigint)
       RETURNING id::text AS id`,
      [body.store_id, body.rule_code, body.reason, caller.userId],
    );
    const id = inserted.rows[0]?.id;
    if (id === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to save the design exception.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9915,
      subjectTable: 'design_rule_exception',
      subjectId: id,
      storeId: body.store_id,
      delta: { after: { id, rule_code: body.rule_code }, reason_code: 'DESIGN_RULE_EXCEPTION' },
    });
    return { status: 201, data: { exception_id: id, store_id: body.store_id, rule_code: body.rule_code }, receipt: makeWriteReceipt(auditId, 1) };
  });
}

async function saveDesignFileKinds(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    kinds: z.array(z.object({
      document_kind_code: z.number().int().min(9311).max(9379),
      label: z.string().trim().min(1).max(80),
      required: z.boolean(),
    })).min(1),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isRetailHeadPolicy },
    kindCode: 9738,
    meta: body,
    payload: { kinds: body.kinds },
    rowCount: body.kinds.length,
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveOpeningTargets(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    targets: z.array(z.object({
      city_id: BigIntIdSchema,
      quarter_start: IsoDateSchema,
      target_count: z.number().int().min(0).max(10000),
    })).min(1),
  }).parse(req.body ?? {});
  body.targets.forEach((target, index) => {
    const month = Number(target.quarter_start.slice(5, 7));
    const day = Number(target.quarter_start.slice(8, 10));
    if (day !== 1 || ![1, 4, 7, 10].includes(month)) {
      validationFailed('quarter_start must be the first day of Jan, Apr, Jul, or Oct.', [
        { field: 'quarter_start', row: index + 1, reason: 'quarter_start' },
      ]);
    }
  });
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, { policyPredicate: isRetailHeadPolicy });
    for (const target of body.targets) {
      const city = await tx.query<{ zone_id: string | null }>(
        `SELECT zone_id::text AS zone_id FROM tvastar.city WHERE id = $1::bigint AND active = true`,
        [target.city_id],
      );
      const cityRow = city.rows[0];
      if (cityRow === undefined) validationFailed('City was not found.', [{ field: 'city_id', reason: 'unknown_city' }]);
      assertCityInCallerScope(caller, target.city_id, cityRow.zone_id, false);
    }
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9704,
      subKey: '',
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { row_count: body.targets.length },
      expectedVersionNo: body.expected_version_no,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount: body.targets.length,
    });
    const isBaseline = mv.replaces_version_id === null;
    for (const target of body.targets) {
      await tx.query(
        `INSERT INTO tvastar.opening_target
           (master_version_id, city_id, quarter_start, target_count, is_baseline)
         VALUES ($1::bigint, $2::bigint, $3::date, $4::integer, $5::boolean)`,
        [mv.id, target.city_id, target.quarter_start, target.target_count, isBaseline],
      );
    }
    const auditId = await auditVersion(tx, caller, mv, body.targets.length, 'SETTINGS_SAVE');
    return {
      status: 201,
      data: { master_version: mv, is_baseline: isBaseline, saved_row_count: body.targets.length },
      receipt: makeWriteReceipt(auditId, mv.version_no),
    };
  });
}

async function dispatchChecklists(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  if (action === 'gfc_legend' || action === 'gfc') return saveGfcLegend(req, reply, caller);
  if (action === 'hr_legal_memo' || action === 'hr_memo') return saveHrMemo(req, reply, caller);
  validationFailed('Unknown checklists action.', [{ field: 'action', reason: 'unknown_action' }]);
}

async function saveGfcLegend(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    categories: z.array(z.string().trim().min(1).max(80)).min(1),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isProjectHeadPolicy },
    kindCode: 9750,
    meta: body,
    payload: { categories: body.categories },
    rowCount: body.categories.length,
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveHrMemo(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    file_id: UuidV7Schema,
    review_scope_code: z.union([z.literal(9385), z.literal(9386), z.literal(9387)]),
    approved_on: IsoDateSchema,
    note: z.string().trim().min(3).max(4000),
  }).parse(req.body ?? {});
  await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertKeeperRole(tx, caller, {
      policyPredicate: (policy) => isCpoMoneyPolicy(policy) || isProjectHeadPolicy(policy),
    });
    const blob = await loadFileBlob(tx, body.file_id, { commercial: false });
    if (blob.store_id !== null) throw new AppError('NOT_FOUND', 'The memo file must be a global file.');
    const mime = blob.mime;
    const allowed = mime === 'application/pdf' || mime.startsWith('image/');
    if (!allowed) throw new AppError('UNSUPPORTED_MEDIA_TYPE', 'The memo file must be a PDF or an image.');
  });
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, {
      policyPredicate: (policy) => isCpoMoneyPolicy(policy) || isProjectHeadPolicy(policy),
    });
    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.hr_legal_review_memo
         (file_id, review_scope_code, approved_on, note, uploaded_by)
       VALUES ($1::uuid, $2::smallint, $3::date, $4::text, $5::bigint)
       RETURNING id::text AS id`,
      [body.file_id, body.review_scope_code, body.approved_on, body.note, caller.userId],
    );
    const memoId = inserted.rows[0]?.id;
    if (memoId === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to save the HR and Legal memo.');
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9720,
      subKey: '',
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { memo_id: memoId, review_scope_code: body.review_scope_code },
      expectedVersionNo: body.expected_version_no,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount: 1,
    });
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9912,
      subjectTable: 'hr_legal_review_memo',
      subjectId: memoId,
      delta: {
        after: { id: memoId, review_scope_code: body.review_scope_code },
        reason_code: 'HR_LEGAL_MEMO',
      },
    });
    return {
      status: 201,
      data: { memo_id: memoId, master_version: mv, review_scope_code: body.review_scope_code },
      receipt: makeWriteReceipt(auditId, mv.version_no),
    };
  });
}

async function handleCalendarGet(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const data = await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller);
    const dayVersion = await loadActiveMasterVersion(tx, 9701, '', true);
    const ruleVersion = await loadActiveMasterVersion(tx, 9705, '', true);
    const dayRows = dayVersion === null
      ? []
      : (await tx.query(
        `SELECT step_key, work_kind_code, usual_days, max_days, remind_every_days
         FROM tvastar.day_limit_row WHERE master_version_id = $1::bigint ORDER BY step_key`,
        [dayVersion.id],
      )).rows;
    const rules = ruleVersion === null
      ? []
      : (await tx.query(
        `SELECT rule_key, rule_text, screen_ids FROM tvastar.house_rule_row
         WHERE master_version_id = $1::bigint ORDER BY rule_key`,
        [ruleVersion.id],
      )).rows;
    const clockKeys = ['returns_limit', 'eng_limits', 'pack_schedule', 'delivery_retries', 'reminder_ladder', 'ooo_waits'];
    const clocks: Record<string, unknown> = {};
    for (const key of clockKeys) {
      const version = await loadActiveMasterVersion(tx, 9734, key, true);
      clocks[key] = version?.payload_json ?? null;
    }
    const packCount = Number((await tx.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM tvastar.pack_reader WHERE removed_at IS NULL`,
    )).rows[0]?.n ?? 0);
    const showPolicy = isToolAdminOrCpo(caller);
    const policyVersion = showPolicy ? await loadActiveMasterVersion(tx, 9722, '', true) : null;
    const policyRows = policyVersion === null
      ? []
      : (await tx.query(
        `SELECT document_kind_code, max_size_bytes::text AS max_size_bytes, allowed_mimes,
                max_video_seconds, photo_max_long_edge_px, retention_days
         FROM tvastar.file_policy_row WHERE master_version_id = $1::bigint ORDER BY document_kind_code`,
        [policyVersion.id],
      )).rows;
    return {
      day_limits: dayRows,
      day_limits_version: dayVersion,
      house_rules: rules,
      house_rules_version: ruleVersion,
      clocks,
      pack_reader_count: packCount,
      file_policy: showPolicy ? policyRows : null,
    };
  });
  return replySuccess(req, reply, data);
}

async function dispatchCalendar(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  if (action === 'day_limits' || action === 'day-limits') return saveDayLimits(req, reply, caller);
  if (action === 'house_rules' || action === 'house-rules') return saveHouseRules(req, reply, caller);
  if (action === 'clock' || action === 'clocks') return saveClock(req, reply, caller);
  if (action === 'file_policy' || action === 'file-policy') return saveFilePolicy(req, reply, caller);
  validationFailed('Unknown calendar action.', [{ field: 'action', reason: 'unknown_action' }]);
}

function validateDayLimitRows(rows: ReadonlyArray<{ step_key: string; work_kind_code: number; usual_days: number | null; max_days: number | null; remind_every_days: number | null }>): void {
  const seen = new Set<string>();
  const errors: FieldError[] = [];
  for (const row of rows) {
    if (seen.has(row.step_key)) errors.push({ field: 'step_key', reason: 'duplicate_step' });
    seen.add(row.step_key);
    if (row.work_kind_code !== 9410 && row.work_kind_code !== 9420 && row.work_kind_code !== 9430) {
      errors.push({ field: 'work_kind_code', reason: 'invalid_work_kind' });
    }
    if (NO_LIMIT_STEP_KEYS.has(row.step_key)) {
      if (row.max_days !== null) errors.push({ field: row.step_key, reason: 'no_limit_step_max_days_must_be_null' });
      if (row.remind_every_days === null || row.remind_every_days < 1) {
        errors.push({ field: row.step_key, reason: 'remind_every_days_required' });
      }
    } else if (row.max_days === null) {
      errors.push({ field: row.step_key, reason: 'max_days_required' });
    } else if (row.work_kind_code === 9410 && row.step_key !== '4.C' && row.max_days < 1) {
      errors.push({ field: row.step_key, reason: 'visit_limit_at_least_one_day' });
    }
    if (row.usual_days !== null && row.max_days !== null && row.usual_days > row.max_days) {
      errors.push({ field: row.step_key, reason: 'usual_days_above_max' });
    }
  }
  for (const key of REQUIRED_DAY_LIMIT_KEYS) {
    if (!seen.has(key)) errors.push({ field: 'step_key', reason: `missing_${key}` });
  }
  if (errors.length > 0) validationFailed('Day limits are incomplete or invalid.', errors);
}

async function saveDayLimits(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rows: z.array(z.object({
      step_key: z.string().trim().min(1).max(40),
      work_kind_code: z.union([z.literal(9410), z.literal(9420), z.literal(9430)]),
      usual_days: z.number().int().min(0).nullable(),
      max_days: z.number().int().min(0).nullable(),
      remind_every_days: z.number().int().min(1).nullable(),
    })).min(1),
  }).parse(req.body ?? {});
  validateDayLimitRows(body.rows);
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode: 9701,
    meta: body,
    payload: { row_count: body.rows.length },
    rowCount: body.rows.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const row of body.rows) {
        await tx.query(
          `INSERT INTO tvastar.day_limit_row
             (master_version_id, step_key, work_kind_code, usual_days, max_days, remind_every_days)
           VALUES ($1::bigint, $2::text, $3::smallint, $4::smallint, $5::smallint, $6::smallint)`,
          [mv.id, row.step_key, row.work_kind_code, row.usual_days, row.max_days, row.remind_every_days],
        );
      }
      return { saved_row_count: body.rows.length };
    },
  });
}

async function saveHouseRules(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rules: z.array(z.object({
      rule_key: z.string().trim().regex(/^H[0-9]{1,3}$/),
      rule_text: z.string().trim().min(3).max(4000),
      screen_ids: z.array(z.string().trim().min(1).max(80)).min(1),
    })).min(1),
  }).parse(req.body ?? {});
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, { policyPredicate: isCpoMoneyPolicy });
    const active = await loadActiveMasterVersion(tx, 9705, '', true);
    const prior = active === null
      ? []
      : (await tx.query<{ rule_key: string; rule_text: string; screen_ids: string[] }>(
        `SELECT rule_key, rule_text, screen_ids FROM tvastar.house_rule_row WHERE master_version_id = $1::bigint`,
        [active.id],
      )).rows;
    const merged = new Map<string, { rule_key: string; rule_text: string; screen_ids: string[] }>();
    for (const row of prior) merged.set(row.rule_key, row);
    for (const row of body.rules) merged.set(row.rule_key, row);
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9705,
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { row_count: merged.size },
      expectedVersionNo: body.expected_version_no,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount: merged.size,
    });
    for (const rule of merged.values()) {
      await tx.query(
        `INSERT INTO tvastar.house_rule_row (master_version_id, rule_key, rule_text, screen_ids)
         VALUES ($1::bigint, $2::text, $3::text, $4::text[])`,
        [mv.id, rule.rule_key, rule.rule_text, rule.screen_ids],
      );
    }
    const auditId = await auditVersion(tx, caller, mv, merged.size, 'SETTINGS_SAVE');
    return { status: 201, data: { master_version: mv, saved_row_count: merged.size }, receipt: makeWriteReceipt(auditId, mv.version_no) };
  });
}

async function saveClock(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    clock_key: z.enum(['returns_limit', 'pack_schedule', 'reminder_ladder', 'ooo_waits', 'eng_limits', 'delivery_retries']),
    payload: z.record(z.string(), z.unknown()),
  }).parse(req.body ?? {});
  if (body.clock_key === 'ooo_waits' && body.payload.hold_with_away_manager !== true) {
    validationFailed('Away-manager hold must stay on (DM-W314).', [
      { field: 'hold_with_away_manager', reason: 'must_be_true' },
    ]);
  }
  const keeperOpts: KeeperCheckOptions = body.clock_key === 'eng_limits'
    ? { policyPredicate: isProjectHeadPolicy }
    : body.clock_key === 'delivery_retries'
      ? { requireSettingsKeeper: false, policyPredicate: (policy) => policy.roleCode === ROLE_CODE.TOOL_ADMIN }
      : { policyPredicate: isCpoMoneyPolicy };
  const payload = body.clock_key === 'ooo_waits' ? { hold_with_away_manager: true } : body.payload;
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts,
    kindCode: 9734,
    subKey: body.clock_key,
    meta: body,
    payload,
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveFilePolicy(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rows: z.array(z.object({
      document_kind_code: z.number().int().min(9311).max(9379),
      max_size_bytes: z.number().int().positive(),
      allowed_mimes: z.array(z.string().trim().min(3).max(120)).min(1),
      max_video_seconds: z.number().int().positive().nullable().optional(),
      photo_max_long_edge_px: z.number().int().positive().nullable().optional(),
      retention_days: z.number().int().positive(),
    })).min(1),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: {
      requireSettingsKeeper: false,
      policyPredicate: (policy) => policy.roleCode === ROLE_CODE.TOOL_ADMIN || isCpoMoneyPolicy(policy),
    },
    kindCode: 9722,
    meta: body,
    payload: { row_count: body.rows.length },
    rowCount: body.rows.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const row of body.rows) {
        await tx.query(
          `INSERT INTO tvastar.file_policy_row
             (master_version_id, document_kind_code, max_size_bytes, allowed_mimes, max_video_seconds, photo_max_long_edge_px, retention_days)
           VALUES ($1::bigint, $2::smallint, $3::bigint, $4::text[], $5::integer, $6::integer, $7::integer)`,
          [
            mv.id,
            row.document_kind_code,
            row.max_size_bytes,
            row.allowed_mimes,
            row.max_video_seconds ?? null,
            row.photo_max_long_edge_px ?? null,
            row.retention_days,
          ],
        );
      }
      return { saved_row_count: body.rows.length };
    },
  });
}

async function handleMoneyGet(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const data = await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller);
    const watchedVersion = await loadActiveMasterVersion(tx, 9702, '', true);
    const watched = watchedVersion === null
      ? []
      : (await tx.query(
        `SELECT measure_key, amber_at, red_at, unit
         FROM tvastar.watched_threshold_row WHERE master_version_id = $1::bigint ORDER BY measure_key`,
        [watchedVersion.id],
      )).rows.map((row) => ({ ...asRecord(row), retired: asRecord(row).measure_key === 'po_pool_low' }));
    const points = async (kind: number) => {
      const version = await loadActiveMasterVersion(tx, kind, '', true);
      if (version === null) return { version: null, rows: [] };
      const rows = await tx.query(
        `SELECT rule_key, points_delta FROM tvastar.agency_points_config WHERE master_version_id = $1::bigint ORDER BY rule_key`,
        [version.id],
      );
      return { version, rows: rows.rows };
    };
    const reasons = await tx.query(
      `SELECT dr.code, dr.whose_delay_code, dr.note_required, dr.active, sc.alias, sc.meaning
       FROM tvastar.delay_reason dr
       JOIN tvastar.state_codes sc ON sc.code = dr.code
       ORDER BY dr.code`,
    );
    return {
      watched_thresholds: { version: watchedVersion, rows: watched },
      capex_threshold: await loadActiveMasterVersion(tx, 9714, '', true),
      retention: await loadActiveMasterVersion(tx, 9715, '', true),
      boq_thresholds: await loadActiveMasterVersion(tx, 9733, 'boq_thresholds', true),
      gc_advance: await loadActiveMasterVersion(tx, 9718, '', true),
      kaizen_window: await loadActiveMasterVersion(tx, 9733, 'kaizen_window', true),
      health_rules: await loadActiveMasterVersion(tx, 9733, 'health_rules', true),
      delay_reasons: reasons.rows,
      fitment_scale: await loadActiveMasterVersion(tx, 9733, 'fitment_scale', true),
      vendor_points: await points(9724),
      agency_points: await points(9723),
    };
  });
  return replySuccess(req, reply, data);
}

async function dispatchMoney(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  if (action === 'watched_thresholds') return saveWatchedThresholds(req, reply, caller);
  if (action === 'capex_threshold') return saveCapexThreshold(req, reply, caller);
  if (action === 'retention') return saveRetention(req, reply, caller);
  if (action === 'boq_thresholds') return saveMoneyScalar(req, reply, caller, 9733, 'boq_thresholds', 'boq_thresholds');
  if (action === 'gc_advance') return saveMoneyScalar(req, reply, caller, 9718, '', 'gc_advance');
  if (action === 'kaizen_window') return saveMoneyScalar(req, reply, caller, 9733, 'kaizen_window', 'kaizen_window');
  if (action === 'health_rules') return saveHealthRules(req, reply, caller);
  if (action === 'delay_reasons') return saveDelayReasons(req, reply, caller);
  if (action === 'fitment_scale') return saveProjectScalar(req, reply, caller, 9733, 'fitment_scale');
  if (action === 'vendor_points') return savePoints(req, reply, caller, 9724);
  if (action === 'agency_points') return savePoints(req, reply, caller, 9723);
  validationFailed('Unknown money action.', [{ field: 'action', reason: 'unknown_action' }]);
}

async function saveWatchedThresholds(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rows: z.array(z.object({
      measure_key: z.string().trim().min(1).max(80),
      amber_at: z.number().nullable(),
      red_at: z.number().nullable(),
      unit: z.string().trim().min(1).max(40).default('count'),
    })).min(1),
  }).parse(req.body ?? {});
  for (const row of body.rows) {
    if (row.measure_key === 'po_pool_low') {
      throw new AppError('RETIRED_CODE', 'Watched measure po_pool_low is retired (DM-W428).');
    }
    if (row.amber_at !== null && row.red_at !== null && row.amber_at > row.red_at) {
      validationFailed('Amber must be at or below red.', [{ field: row.measure_key, reason: 'amber_above_red' }]);
    }
  }
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode: 9702,
    meta: body,
    payload: { row_count: body.rows.length },
    rowCount: body.rows.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const row of body.rows) {
        await tx.query(
          `INSERT INTO tvastar.watched_threshold_row (master_version_id, measure_key, amber_at, red_at, unit)
           VALUES ($1::bigint, $2::text, $3::numeric, $4::numeric, $5::text)`,
          [mv.id, row.measure_key, row.amber_at, row.red_at, row.unit],
        );
      }
      return { saved_row_count: body.rows.length };
    },
  });
}

async function saveCapexThreshold(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    threshold_paise: z.number().int().positive(),
    currency_code: z.literal('INR'),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode: 9714,
    meta: body,
    payload: { threshold_paise: body.threshold_paise, currency_code: 'INR' },
    reasonCode: 'CAPEX_THRESHOLD_SAVE',
    after: async (tx, mv) => {
      const previous = await tx.query<{ payload_json: Record<string, unknown> | null }>(
        `SELECT payload_json FROM tvastar.master_version
         WHERE kind_code = 9714 AND sub_key = '' AND id <> $1::bigint
         ORDER BY version_no DESC LIMIT 1`,
        [mv.id],
      );
      const oldRaw = previous.rows[0]?.payload_json?.threshold_paise;
      const oldPaise = typeof oldRaw === 'number' && Number.isInteger(oldRaw) ? oldRaw : 0;
      const ceos = await findActiveUsersByRole(tx, [ROLE_CODE.CEO]);
      await enqueueNotifications(tx, {
        dedupePrefix: `capex:${mv.id}`,
        recipientUserIds: ceos.map((row) => row.id),
        channelCodes: [9754, 9751, 9753],
        noticeKindCode: 9526,
        targetScreenId: 's_settings_money',
        payload: {
          old_paise: oldPaise,
          new_paise: body.threshold_paise,
          currency_code: 'INR',
          effective_from_ist: body.effective_from_ist,
        },
      });
      return { notified_ceo_count: ceos.length };
    },
  });
}

async function saveRetention(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    retention_bps: z.number().int().min(0).max(5000),
    retention_months: z.number().int().min(1).max(36),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode: 9715,
    meta: body,
    payload: { retention_bps: body.retention_bps, retention_months: body.retention_months },
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveMoneyScalar(
  req: FastifyRequest,
  reply: FastifyReply,
  caller: SettingsAuthenticatedCaller,
  kindCode: number,
  subKey: string,
  action: string,
): Promise<unknown> {
  const body = SaveMetaSchema.extend({ payload: z.record(z.string(), z.unknown()) }).parse(req.body ?? {});
  if (JSON.stringify(body.payload).includes('"po_pool_low"')) {
    throw new AppError('RETIRED_CODE', 'Watched measure po_pool_low is retired (DM-W428).');
  }
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode,
    subKey,
    meta: body,
    payload: { ...body.payload, action },
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveHealthRules(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    payload: z.record(z.string(), z.unknown()),
    programme_single_colour: z.literal(false),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isCpoMoneyPolicy },
    kindCode: 9733,
    subKey: 'health_rules',
    meta: body,
    payload: { ...body.payload, programme_single_colour: false },
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveProjectScalar(
  req: FastifyRequest,
  reply: FastifyReply,
  caller: SettingsAuthenticatedCaller,
  kindCode: number,
  subKey: string,
): Promise<unknown> {
  const body = SaveMetaSchema.extend({ payload: z.record(z.string(), z.unknown()) }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isProjectHeadPolicy },
    kindCode,
    subKey,
    meta: body,
    payload: body.payload,
    reasonCode: 'SETTINGS_SAVE',
  });
}

async function saveDelayReasons(req: FastifyRequest, reply: FastifyReply, caller: SettingsAuthenticatedCaller): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    op: z.enum(['add', 'retire']),
    code: z.number().int().min(9211).max(9299).optional(),
    alias: z.string().trim().min(2).max(80).optional(),
    meaning: z.string().trim().min(3).max(200).optional(),
    whose_delay_code: z.number().int().min(9791).max(9793).optional(),
    note_required: z.boolean().optional(),
  }).parse(req.body ?? {});
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), req.body ?? {}, async (tx) => {
    const keeperRoleCode = await assertKeeperRole(tx, caller, { policyPredicate: isProjectHeadPolicy });
    let code = body.code ?? null;
    if (body.op === 'add') {
      if (body.alias === undefined || body.meaning === undefined || body.whose_delay_code === undefined) {
        validationFailed('A new delay reason needs an alias, meaning, and whose-delay code.', [
          { field: 'alias', reason: 'required' },
        ]);
      }
      if (code === null) {
        const used = await tx.query<{ code: number }>(
          `SELECT code FROM tvastar.state_codes WHERE code BETWEEN 9211 AND 9299 ORDER BY code`,
        );
        const taken = new Set(used.rows.map((row) => Number(row.code)));
        for (let candidate = 9211; candidate <= 9299; candidate += 1) {
          if (!taken.has(candidate)) {
            code = candidate;
            break;
          }
        }
      }
      if (code === null) validationFailed('No delay-reason code is left in 9211..9299.', [{ field: 'code', reason: 'range_full' }]);
      await tx.query(
        `INSERT INTO tvastar.state_codes (code, vocabulary, alias, meaning, sort_order, active)
         VALUES ($1::smallint, 'delay_reason', $2::text, $3::text, $1::integer, true)`,
        [code, body.alias, body.meaning],
      );
      await tx.query(
        `INSERT INTO tvastar.delay_reason (code, whose_delay_code, note_required, active)
         VALUES ($1::smallint, $2::smallint, $3::boolean, true)`,
        [code, body.whose_delay_code, body.note_required ?? false],
      );
    } else {
      if (code === null) validationFailed('Retire needs a delay-reason code.', [{ field: 'code', reason: 'required' }]);
      const updated = await tx.query(
        `UPDATE tvastar.state_codes SET active = false WHERE code = $1::smallint AND vocabulary = 'delay_reason'`,
        [code],
      );
      if (updated.rowCount === 0) validationFailed('Delay reason was not found.', [{ field: 'code', reason: 'unknown_code' }]);
      await tx.query(`UPDATE tvastar.delay_reason SET active = false, version = version + 1 WHERE code = $1::smallint`, [code]);
    }
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9745,
      keeperRoleCode,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { op: body.op, code },
      expectedVersionNo: body.expected_version_no,
      allowSameDaySupersede: body.allow_same_day_supersede,
      rowCount: 1,
    });
    const auditId = await auditVersion(tx, caller, mv, 1, 'SETTINGS_SAVE');
    return { status: 201, data: { master_version: mv, op: body.op, code }, receipt: makeWriteReceipt(auditId, mv.version_no) };
  });
}

async function savePoints(
  req: FastifyRequest,
  reply: FastifyReply,
  caller: SettingsAuthenticatedCaller,
  kindCode: 9723 | 9724,
): Promise<unknown> {
  const body = SaveMetaSchema.extend({
    rules: z.array(z.object({
      rule_key: z.string().trim().min(1).max(80),
      points_delta: z.number().int().min(-1000).max(1000),
    })).min(1),
  }).parse(req.body ?? {});
  return saveVersion(req, reply, routeDeps(), caller, {
    keeperOpts: { policyPredicate: isProjectHeadPolicy },
    kindCode,
    meta: body,
    payload: { row_count: body.rules.length },
    rowCount: body.rules.length,
    reasonCode: 'SETTINGS_SAVE',
    after: async (tx, mv) => {
      for (const rule of body.rules) {
        await tx.query(
          `INSERT INTO tvastar.agency_points_config (master_version_id, rule_key, points_delta)
           VALUES ($1::bigint, $2::text, $3::smallint)`,
          [mv.id, rule.rule_key, rule.points_delta],
        );
      }
      return { saved_row_count: body.rules.length };
    },
  });
}

async function handleUpkeepGet(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const data = await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertSettingsReader(tx, caller);
    return {
      calendar: await loadActiveMasterVersion(tx, 9717, '', true),
      qr_recheck: await loadActiveMasterVersion(tx, 9735, 'qr_recheck', true),
      repeat_fault: await loadActiveMasterVersion(tx, 9735, 'repeat_fault', true),
      paint_and_photos: await loadActiveMasterVersion(tx, 9735, 'paint_and_photos', true),
      lists: MASTER_CATALOGUE_MANIFEST.filter((entry) => entry.list_no === 22 || entry.list_no === 23).map((entry) => ({
        list_no: entry.list_no,
        title: entry.title,
        route: entry.route,
      })),
    };
  });
  return replySuccess(req, reply, data);
}

async function dispatchUpkeep(req: FastifyRequest, reply: FastifyReply, action: string): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  if (action === 'calendar') {
    const body = SaveMetaSchema.extend({ payload: z.record(z.string(), z.unknown()) }).parse(req.body ?? {});
    return saveVersion(req, reply, routeDeps(), caller, {
      keeperOpts: { policyPredicate: (policy) => policy.settingsKeeper && policy.roleCode === ROLE_CODE.CENTRAL_FM },
      kindCode: 9717,
      meta: body,
      payload: body.payload,
      reasonCode: 'SETTINGS_SAVE',
    });
  }
  if (action === 'qr_recheck') {
    const body = SaveMetaSchema.extend({
      qr_verification_interval_days: z.number().int().min(1).max(365),
    }).parse(req.body ?? {});
    return saveVersion(req, reply, routeDeps(), caller, {
      keeperOpts: { policyPredicate: (policy) => policy.settingsKeeper && policy.roleCode === ROLE_CODE.CENTRAL_FM },
      kindCode: 9735,
      subKey: 'qr_recheck',
      meta: body,
      payload: { qr_verification_interval_days: body.qr_verification_interval_days },
      reasonCode: 'SETTINGS_SAVE',
    });
  }
  if (action === 'repeat_fault') {
    const body = SaveMetaSchema.extend({
      repeat_fault_window_days: z.number().int().min(1).max(180),
    }).parse(req.body ?? {});
    return saveVersion(req, reply, routeDeps(), caller, {
      keeperOpts: { policyPredicate: (policy) => policy.settingsKeeper && policy.roleCode === ROLE_CODE.CENTRAL_FM },
      kindCode: 9735,
      subKey: 'repeat_fault',
      meta: body,
      payload: { repeat_fault_window_days: body.repeat_fault_window_days },
      reasonCode: 'SETTINGS_SAVE',
    });
  }
  if (action === 'paint_and_photos') {
    const body = SaveMetaSchema.extend({
      shades: z.array(z.string().trim().min(1).max(80)).min(1),
      min_photos_per_event: z.number().int().min(2),
    }).parse(req.body ?? {});
    return saveVersion(req, reply, routeDeps(), caller, {
      keeperOpts: { requireSettingsKeeper: false, policyPredicate: (policy) => policy.roleCode === ROLE_CODE.PM },
      kindCode: 9735,
      subKey: 'paint_and_photos',
      meta: body,
      payload: { shades: body.shades, min_photos_per_event: body.min_photos_per_event },
      rowCount: body.shades.length,
      reasonCode: 'SETTINGS_SAVE',
    });
  }
  validationFailed('Unknown upkeep action.', [{ field: 'action', reason: 'unknown_action' }]);
}

async function handleOpenStoresParse(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const body = z.object({ file_id: UuidV7Schema }).parse(req.body ?? {});
  await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertKeeperRole(tx, caller, {
      requireSettingsKeeper: false,
      policyPredicate: (policy) => policy.roleCode === ROLE_CODE.TOOL_ADMIN,
    });
  });
  const store = requireObjectStore(routeDeps());
  const fileMeta = await withNonCommercialGlobalFileTx(routeDeps().pool, caller, async (tx) =>
    loadFileBlob(tx, body.file_id, { commercial: false }),
  );
  if (fileMeta.store_id !== null) validationFailed('Open-store cutover files are global.', [{ field: 'file_id', reason: 'store_scope_refused' }]);
  const bytes = await store.getCommittedBuffer(fileMeta.sha256, fileMeta.size_bytes);
  const parsed = parseSheetRows(bytes, fileMeta.original_filename, OPEN_STORE_ALIASES, ['name', 'city_code']);
  const flagged = await withSettingsReadTx(routeDeps().pool, caller, async (tx) => flagOpenStoreRows(tx, parsed.rows));
  const httpStatus = flagged.length > 500 ? 202 : 201;
  return runWorkerWrite(req, reply, routeDeps(), caller, body, async (tx) => {
    await assertKeeperRole(tx, caller, {
      requireSettingsKeeper: false,
      policyPredicate: (policy) => policy.roleCode === ROLE_CODE.TOOL_ADMIN,
    });
    const heads = await findActiveUsersByRole(tx, [ROLE_CODE.PROJECT_HEAD]);
    const owner = heads[0];
    if (owner === undefined) {
      validationFailed('No active Project Head is available to own the cutover.', [
        { field: 'owner', reason: 'no_project_head' },
      ]);
    }
    const inserted = await tx.query<{ id: string; version: number }>(
      `INSERT INTO tvastar.parsed_document
         (store_id, city_id, file_id, document_kind_code, is_commercial, parser_kind_code, ai_run_id, status_code, extracted_json)
       VALUES (NULL, NULL, $1::uuid, 9372, false, 9810, NULL, 8720, $2::jsonb)
       RETURNING id::text AS id, version`,
      [body.file_id, JSON.stringify({ list_kind: 'open_stores', rows: flagged, extra_columns: parsed.extra_columns })],
    );
    const doc = inserted.rows[0];
    if (doc === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to store the open-store parse.');
    await openSettingsTask(tx, {
      stepKey: 'h16_open_stores',
      subjectTable: 'parsed_document',
      subjectId: doc.id,
      targetScreenId: 's_settings_home',
      titleSummary: 'Confirm open-store cutover',
      ownerUserId: owner.id,
      escalationManagerId: owner.reporting_manager_id,
      dueDays: 3,
    });
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.import_script,
      eventTypeCode: 9985,
      subjectTable: 'parsed_document',
      subjectId: doc.id,
      toCode: 8720,
      delta: { after: { status_code: 8720, document_kind_code: 9372 }, row_count: flagged.length, reason_code: 'OPEN_STORE_CUTOVER' },
    });
    return {
      status: httpStatus,
      data: {
        parsed_document_id: doc.id,
        status_code: 8720,
        version: Number(doc.version),
        row_count: flagged.length,
        extra_columns: parsed.extra_columns,
        rows: flagged.slice(0, 50),
      },
      receipt: makeWriteReceipt(auditId, Number(doc.version)),
    };
  });
}

async function flagOpenStoreRows(
  tx: PoolClient,
  rows: Array<{ row_no: number; values: Record<string, string>; extra_fields_json: ExtraFieldsMap }>,
): Promise<Array<Record<string, unknown>>> {
  const names = rows.map((row) => row.values.name?.trim().toLowerCase() ?? '').filter((name) => name !== '');
  const codes = rows.map((row) => row.values.store_code?.trim().toLowerCase() ?? '').filter((code) => code !== '');
  const existing = await tx.query<{ name_key: string; city_code: string; store_code: string }>(
    `SELECT lower(btrim(s.name)) AS name_key, c.city_code, lower(btrim(coalesce(s.store_code, ''))) AS store_code
     FROM tvastar.store s
     JOIN tvastar.city c ON c.id = s.city_id
     WHERE lower(btrim(s.name)) = ANY($1::text[])
        OR ($2::text[] <> ARRAY[]::text[] AND lower(btrim(s.store_code)) = ANY($2::text[]))`,
    [names, codes],
  );
  const nameKeys = new Set(existing.rows.map((row) => `${row.city_code}:${row.name_key}`));
  const codeKeys = new Set(existing.rows.map((row) => row.store_code).filter((code) => code !== ''));
  const seenNames = new Set<string>();
  const seenCodes = new Set<string>();
  const cities = await tx.query<{ city_code: string }>(`SELECT city_code FROM tvastar.city WHERE active = true`);
  const citySet = new Set(cities.rows.map((row) => row.city_code));
  const errors: FieldError[] = [];
  const flagged = rows.map((row) => {
    const city = row.values.city_code?.trim().toUpperCase() ?? '';
    const name = row.values.name?.trim() ?? '';
    const code = row.values.store_code?.trim().toUpperCase() ?? '';
    if (!citySet.has(city)) errors.push({ row: row.row_no, field: 'city_code', reason: 'unknown_city' });
    const nameKey = `${city}:${name.toLowerCase()}`;
    const duplicateInFile = seenNames.has(nameKey) || (code !== '' && seenCodes.has(code));
    seenNames.add(nameKey);
    if (code !== '') seenCodes.add(code);
    const duplicateInDb = nameKeys.has(nameKey) || (code !== '' && codeKeys.has(code.toLowerCase()));
    return {
      row_no: row.row_no,
      ...row.values,
      extra_fields_json: row.extra_fields_json,
      duplicate_in_file: duplicateInFile,
      duplicate_in_db: duplicateInDb,
      needs_resolution: duplicateInFile || duplicateInDb,
    };
  });
  if (errors.length > 0) validationFailed('One or more open-store rows use an unknown city.', errors);
  return flagged;
}

async function handleOpenStoresConfirm(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const body = SaveMetaSchema.extend({
    parsed_document_id: BigIntIdSchema,
    expected_version: z.number().int().min(1),
    resolutions: z.array(z.object({
      row_no: z.number().int().positive(),
      action: z.enum(['import', 'skip_duplicate']),
    })).optional(),
  }).parse(req.body ?? {});
  return runWorkerWrite(req, reply, routeDeps(), caller, body, async (tx) => {
    await assertKeeperRole(tx, caller, {
      policyPredicate: (policy) => policy.roleCode === ROLE_CODE.PROJECT_HEAD && policy.settingsKeeper,
    });
    const doc = await lockParsedDocument(tx, body.parsed_document_id, body.expected_version);
    const extracted = asRecord(doc.extracted_json);
    const rows = Array.isArray(extracted.rows) ? extracted.rows.map(asRecord) : [];
    const resolution = new Map((body.resolutions ?? []).map((item) => [item.row_no, item.action]));
    const dayLimits = await loadActiveMasterVersion(tx, 9701, '');
    if (dayLimits === null) {
      validationFailed('An active day-limit version is required before stores can be opened.', [
        { field: 'day_limits_version_id', reason: 'missing_day_limits' },
      ]);
    }
    let imported = 0;
    let skipped = 0;
    try {
      for (const row of rows) {
        const rowNo = Number(row.row_no);
        const needs = row.needs_resolution === true;
        const action = resolution.get(rowNo);
        if (needs && action === undefined) {
          validationFailed('Every flagged open-store row needs a resolution.', [
            { row: rowNo, field: 'resolutions', reason: 'resolution_required' },
          ]);
        }
        if (action === 'skip_duplicate') {
          skipped += 1;
          continue;
        }
        const cityCode = String(row.city_code ?? '').trim().toUpperCase();
        const name = String(row.name ?? '').trim();
        if (cityCode === '' || name === '') {
          validationFailed('Name and city code are required.', [{ row: rowNo, field: 'name', reason: 'required' }]);
        }
        const city = await tx.query<{ id: string; city_code: string; next_property_seq: number }>(
          `SELECT id::text AS id, city_code, next_property_seq
           FROM tvastar.city
           WHERE city_code = $1::text
           FOR UPDATE`,
          [cityCode],
        );
        const cityRow = city.rows[0];
        if (cityRow === undefined) validationFailed('City was not found.', [{ row: rowNo, field: 'city_code', reason: 'unknown_city' }]);
        let clusterId: string | null = null;
        const clusterCode = String(row.cluster_code ?? '').trim();
        if (clusterCode !== '') {
          const cluster = await tx.query<{ id: string; city_id: string }>(
            `SELECT id::text AS id, city_id::text AS city_id
             FROM tvastar.cluster
             WHERE upper(cluster_code) = upper($1::text) AND active = true`,
            [clusterCode],
          );
          const clusterRow = cluster.rows[0];
          if (clusterRow === undefined || clusterRow.city_id !== cityRow.id) {
            validationFailed('Cluster does not belong to that city.', [{ row: rowNo, field: 'cluster_code', reason: 'cluster_city_mismatch' }]);
          }
          clusterId = clusterRow.id;
        }
        const seq = Number(cityRow.next_property_seq);
        await tx.query(`UPDATE tvastar.city SET next_property_seq = next_property_seq + 1, version = version + 1 WHERE id = $1::bigint`, [cityRow.id]);
        const propertyRef = `${cityRow.city_code}-P-${String(seq).padStart(4, '0')}`;
        const storeCode = String(row.store_code ?? '').trim().toUpperCase();
        const carpet = String(row.carpet_area_sqft ?? '').trim();
        const goLive = parseIsoDateCell(row.go_live_date);
        await tx.query(
          `INSERT INTO tvastar.store
             (property_ref, store_code, city_id, cluster_id, name, carpet_area_sqft, status_code,
              day_limits_version_id, go_live_date, is_historical_import, extra_fields_json, created_by)
           VALUES ($1::text, NULLIF($2::text, ''), $3::bigint, $4::bigint, $5::text, NULLIF($6::text, '')::numeric,
                   1005, $7::bigint, $8::date, true, $9::jsonb, $10::bigint)`,
          [
            propertyRef,
            storeCode,
            cityRow.id,
            clusterId,
            name,
            carpet,
            dayLimits.id,
            goLive,
            JSON.stringify(sanitizeExtraFields(row.extra_fields_json)),
            caller.userId,
          ],
        );
        imported += 1;
      }
    } catch (err) {
      rethrowPg(err);
    }
    await tx.query(
      `UPDATE tvastar.parsed_document
       SET status_code = 8730, confirmed_by = $2::bigint, confirmed_at = now(), version = version + 1
       WHERE id = $1::bigint`,
      [doc.id, caller.userId],
    );
    const mv = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9730,
      keeperRoleCode: ROLE_CODE.PROJECT_HEAD,
      effectiveFromIst: body.effective_from_ist,
      changeReason: body.change_reason,
      changedByUserId: caller.userId,
      payloadJson: { imported_count: imported, skipped_count: skipped },
      allowSameDaySupersede: body.allow_same_day_supersede ?? true,
      rowCount: imported,
    });
    const recipients = await findActiveUsersByRole(tx, [ROLE_CODE.CENTRAL_FM, ROLE_CODE.TOOL_ADMIN]);
    await enqueueNotifications(tx, {
      dedupePrefix: `h16:${doc.id}`,
      recipientUserIds: recipients.map((row) => row.id),
      channelCodes: [9754, 9751, 9753],
      noticeKindCode: 9526,
      targetScreenId: 's_settings_home',
      payload: { imported_count: imported, skipped_count: skipped },
    });
    await closeOpenTasksByStepKey(tx, {
      stepKey: 'h16_open_stores',
      actorUserId: caller.userId,
      subjectTable: 'parsed_document',
      subjectId: doc.id,
    });
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.import_script,
      eventTypeCode: 9985,
      subjectTable: 'master_version',
      subjectId: mv.id,
      delta: {
        after: { kind_code: 9730, version_no: mv.version_no, status_code: 1005, is_historical_import: true },
        row_count: imported,
        reason_code: 'OPEN_STORE_CUTOVER',
      },
    });
    return {
      status: 201,
      data: { master_version: mv, imported_count: imported, skipped_count: skipped, status_code: 1005, is_historical_import: true },
      receipt: makeWriteReceipt(auditId, mv.version_no),
    };
  });
}

async function lockParsedDocument(
  tx: PoolClient,
  id: string,
  expectedVersion: number,
): Promise<{ id: string; status_code: number; version: number; file_id: string; extracted_json: unknown; is_commercial: boolean; city_id: string | null }> {
  const res = await tx.query<{
    id: string;
    status_code: number;
    version: number;
    file_id: string;
    extracted_json: unknown;
    is_commercial: boolean;
    city_id: string | null;
  }>(
    `SELECT id::text AS id, status_code, version, file_id::text AS file_id, extracted_json, is_commercial, city_id::text AS city_id
     FROM tvastar.parsed_document
     WHERE id = $1::bigint
     FOR UPDATE`,
    [id],
  );
  const doc = res.rows[0];
  if (doc === undefined) throw new AppError('NOT_FOUND', 'Parsed document was not found.');
  if (Number(doc.version) !== expectedVersion) {
    throw new AppError('VERSION_CONFLICT', 'The parsed document version does not match.', {
      details: { conflict: conflictOf(Number(doc.version), Number(doc.status_code), null, doc.id, null) },
    });
  }
  if (Number(doc.status_code) !== 8720 && Number(doc.status_code) !== 8740) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a ready or failed parse can be confirmed.', {
      details: { conflict: conflictOf(Number(doc.version), Number(doc.status_code), null, doc.id, null) },
    });
  }
  return { ...doc, status_code: Number(doc.status_code), version: Number(doc.version) };
}

async function handleCarryoverParse(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const body = z.object({ file_id: UuidV7Schema }).parse(req.body ?? {});
  await withSettingsReadTx(routeDeps().pool, caller, async (tx) => {
    await assertKeeperRole(tx, caller, {
      requireCommercial: true,
      policyPredicate: (policy) =>
        policy.roleCode === ROLE_CODE.PROCUREMENT_TEAM || policy.roleCode === ROLE_CODE.PROCUREMENT_HEAD,
    });
  });
  const store = requireObjectStore(routeDeps());
  const fileMeta = await withSettingsReadTx(routeDeps().pool, caller, async (tx) =>
    loadFileBlob(tx, body.file_id, { commercial: true }),
  );
  const bytes = await store.getCommittedBuffer(fileMeta.sha256, fileMeta.size_bytes);
  const parsed = parseSheetRows(bytes, fileMeta.original_filename, CARRYOVER_ALIASES, ['store_code', 'vendor_name', 'po_type_code', 'po_number', 'item_code', 'qty', 'rate_paise']);
  const errors: FieldError[] = [];
  const rows = parsed.rows.map((row) => {
    const poType = Number(row.values.po_type_code);
    if (poType === RETIRED_CODE_DESIGN_PO_TYPE || /design\s*po/i.test(row.values.po_type_code ?? '')) {
      errors.push({ row: row.row_no, field: 'po_type_code', reason: 'retired_code' });
    }
    return { row_no: row.row_no, ...row.values, extra_fields_json: row.extra_fields_json };
  });
  if (errors.length > 0) throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
  const httpStatus = rows.length > 500 ? 202 : 201;
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), body, async (tx) => {
    const inserted = await tx.query<{ id: string; version: number }>(
      `INSERT INTO tvastar.parsed_document
         (store_id, city_id, file_id, document_kind_code, is_commercial, vendor_company_id, parser_kind_code, ai_run_id, status_code, extracted_json)
       SELECT store_id, city_id, id, 9372, true, vendor_company_id, 9810, NULL, 8720, $2::jsonb
       FROM tvastar.file_blob WHERE id = $1::uuid
       RETURNING id::text AS id, version`,
      [body.file_id, JSON.stringify({ list_kind: 'carryover_pos', rows, extra_columns: parsed.extra_columns })],
    );
    const doc = inserted.rows[0];
    if (doc === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to store the carryover parse.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: caller.userId,
      originCode: AUDIT_ORIGIN_CODE.import_script,
      eventTypeCode: 9917,
      subjectTable: 'parsed_document',
      subjectId: doc.id,
      toCode: 8720,
      delta: { after: { status_code: 8720, document_kind_code: 9372 }, row_count: rows.length, reason_code: 'CARRYOVER_PO_IMPORT' },
    });
    return {
      status: httpStatus,
      data: { parsed_document_id: doc.id, status_code: 8720, version: Number(doc.version), row_count: rows.length, rows: rows.slice(0, 50), extra_columns: parsed.extra_columns },
      receipt: makeWriteReceipt(auditId, Number(doc.version)),
    };
  });
}

async function handleCarryoverConfirm(req: FastifyRequest, reply: FastifyReply): Promise<unknown> {
  const caller = await resolveCaller(req, routeDeps());
  const body = SaveMetaSchema.extend({
    parsed_document_id: BigIntIdSchema,
    expected_version: z.number().int().min(1),
  }).parse(req.body ?? {});
  return executeSettingsWrite(req, reply, routeDeps(), caller, 'POST', routePath(req), body, async (tx) => {
    await assertKeeperRole(tx, caller, {
      requireCommercial: true,
      policyPredicate: (policy) =>
        policy.roleCode === ROLE_CODE.PROCUREMENT_TEAM || policy.roleCode === ROLE_CODE.PROCUREMENT_HEAD,
    });
    const doc = await lockParsedDocument(tx, body.parsed_document_id, body.expected_version);
    if (!doc.is_commercial) validationFailed('Carryover files must be commercial.', [{ field: 'file_id', reason: 'commercial_file_required' }]);
    const extracted = asRecord(doc.extracted_json);
    const rows = Array.isArray(extracted.rows) ? extracted.rows.map(asRecord) : [];
    const groups = new Map<string, Array<Record<string, unknown>>>();
    for (const row of rows) {
      const key = `${String(row.po_number ?? '').trim()}|${String(row.store_code ?? '').trim().toUpperCase()}`;
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    }
    const created: string[] = [];
    try {
      for (const group of groups.values()) {
        const head = group[0];
        if (head === undefined) continue;
        const poType = Number(head.po_type_code);
        refuseDesignPo(poType, String(head.po_type_code ?? ''));
        const poNumber = String(head.po_number ?? '').trim();
        if (poNumber === '') validationFailed('An external PO number is required.', [{ field: 'po_number', reason: 'required' }]);
        const store = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store
           WHERE lower(btrim(store_code)) = lower(btrim($1::text))
             AND status_code = 1005
             AND commercial_closed_at IS NULL`,
          [String(head.store_code ?? '')],
        );
        const storeRow = store.rows[0];
        if (storeRow === undefined) {
          validationFailed('Carryover POs can only land on an open historical store.', [
            { field: 'store_code', reason: 'store_not_historical_open' },
          ]);
        }
        const vendor = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.vendor_company
           WHERE active = true AND lower(btrim(legal_name)) = lower(btrim($1::text))`,
          [String(head.vendor_name ?? '')],
        );
        const vendorRow = vendor.rows[0];
        if (vendorRow === undefined) validationFailed('Vendor was not found.', [{ field: 'vendor_name', reason: 'unknown_vendor' }]);
        const issued = parseIsoDateCell(head.issued_date);
        const po = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.uploaded_po
             (store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
              status_code, requested_by, issued_date, uploaded_by, uploaded_at, confirmed_by, confirmed_at, is_carryover_import)
           VALUES ($1::bigint, $2::text, $3::smallint, $4::bigint, $5::uuid, $6::bigint,
                   3102, $7::bigint, $8::date, $7::bigint, now(), $7::bigint, now(), true)
           RETURNING id::text AS id`,
          [storeRow.id, poNumber, poType, vendorRow.id, doc.file_id, doc.id, caller.userId, issued],
        );
        const poId = po.rows[0]?.id;
        if (poId === undefined) throw new AppError('INTERNAL_ERROR', 'Failed to save the carryover PO.');
        let base = 0;
        let tax = 0;
        let lineNo = 0;
        for (const line of group) {
          lineNo += 1;
          const qty = parseQuantityDecimal(line.qty);
          const rateText = String(line.rate_paise ?? '').replace(/[, ]/g, '');
          if (qty === null || !/^\d+$/.test(rateText)) {
            validationFailed('Quantity and integer rate_paise are required.', [{ field: 'rate_paise', row: Number(line.row_no), reason: 'invalid_money' }]);
          }
          const ratePaise = Number(rateText);
          const taxBp = parseTaxBp(line.tax_bp) ?? 0;
          const amount = multiplyQtyRatePaise(qty, ratePaise);
          const lineTax = Math.round((amount * taxBp) / 10000);
          base += amount;
          tax += lineTax;
          const itemCode = String(line.item_code ?? '').trim();
          const boq = itemCode === ''
            ? undefined
            : (await tx.query<{ id: string }>(
              `SELECT id::text AS id FROM tvastar.store_boq_line
               WHERE store_id = $1::bigint AND item_code IS NOT NULL AND lower(btrim(item_code)) = lower(btrim($2::text))
               LIMIT 1`,
              [storeRow.id, itemCode],
            )).rows[0];
          await tx.query(
            `INSERT INTO tvastar.uploaded_po_line
               (uploaded_po_id, store_boq_line_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise, currency_code, extra_fields_json)
             VALUES ($1::bigint, $2::bigint, $3::integer, NULLIF($4::text, ''), $5::text, $6::text, $7::numeric, $8::bigint, $9::integer, $10::bigint, 'INR', $11::jsonb)`,
            [
              poId,
              boq?.id ?? null,
              lineNo,
              itemCode,
              itemCode || 'line',
              'nos',
              qty,
              ratePaise,
              taxBp,
              amount,
              JSON.stringify(sanitizeExtraFields(line.extra_fields_json)),
            ],
          );
          if (boq !== undefined) {
            await tx.query(
              `INSERT INTO tvastar.boq_line_po_coverage
                 (store_id, store_boq_line_id, po_type_code, uploaded_po_id, po_number, po_status_code)
               VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::text, 3102)
               ON CONFLICT (store_boq_line_id) DO NOTHING`,
              [storeRow.id, boq.id, poType, poId, poNumber],
            );
          }
        }
        await tx.query(
          `INSERT INTO tvastar.uploaded_po_commercial
             (uploaded_po_id, base_amount_paise, tax_paise, currency_code, source_file_id, updated_by)
           VALUES ($1::bigint, $2::bigint, $3::bigint, 'INR', $4::uuid, $5::bigint)`,
          [poId, base, tax, doc.file_id, caller.userId],
        );
        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.import_script,
          eventTypeCode: 9917,
          subjectTable: 'uploaded_po',
          subjectId: poId,
          storeId: storeRow.id,
          toCode: 3102,
          delta: {
            after: { status_code: 3102, is_carryover_import: true, line_count: group.length },
            reason_code: 'CARRYOVER_PO_IMPORT',
          },
        });
        created.push(auditId);
      }
    } catch (err) {
      rethrowPg(err);
    }
    await tx.query(
      `UPDATE tvastar.parsed_document
       SET status_code = 8730, confirmed_by = $2::bigint, confirmed_at = now(), version = version + 1
       WHERE id = $1::bigint`,
      [doc.id, caller.userId],
    );
    const receiptId = created[0] ?? doc.id;
    return {
      status: 201,
      data: { parsed_document_id: doc.id, po_count: groups.size, status_code: 3102, is_carryover_import: true },
      receipt: makeWriteReceipt(receiptId, body.expected_version + 1),
    };
  });
}
