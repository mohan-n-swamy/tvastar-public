// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import {
  AppError,
  ROLE_CODE,
  parseGeographyWorkbook,
  type BigIntId,
  type ExtraFieldsMap,
  type FieldError,
  type ParsedCityGeoRow,
  type ParsedClusterRow,
  type ParsedStoreGeoRow,
  type ParsedZoneRow,
} from '@tvastar/core';
import {
  BigIntIdSchema,
  ExtraFieldsMapSchema,
  IsoDateSchema,
  UuidV7Schema,
} from '@tvastar/contracts';
import {
  AUDIT_ORIGIN_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  executeStateTransition,
  loadRolePolicies,
  recordAuditEvent,
  withWorkerTx,
  type Queryable,
  type RolePolicyRecord,
} from '@tvastar/db';
import { replySuccess } from '../../http/error-handler.js';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  computeRequestSha256,
  extractExpectedVersion,
  extractIdempotencyKey,
} from '../../http/idempotency.js';
import {
  assertCityInCallerScope,
  assertKeeperRole,
  assertSettingsReader,
  executeSettingsWrite,
  getPgErrorCode,
  insertMasterVersionWithSameDayGuard,
  makeWriteReceipt,
  resolveCaller,
  sanitizeExtraFields,
  todayIstDate,
  toUtcIso,
  withNonCommercialGlobalFileTx,
  withSettingsReadTx,
  type SettingsAuthenticatedCaller,
  type SettingsRouteDeps,
} from './settings-helpers.js';

// ---------------------------------------------------------------------------
// Zod Request Schemas (DM-W460)
// ---------------------------------------------------------------------------

const ZONE_CODE_RE = /^[A-Z0-9_-]{2,20}$/;
const CITY_CODE_RE = /^[A-Z]{2,4}$/;
const CLUSTER_CODE_RE = /^[A-Z0-9_-]{2,32}$/;

const CreateZoneBodySchema = z.object({
  zone_code: z.string().trim().toUpperCase().regex(ZONE_CODE_RE, 'must match ^[A-Z0-9_-]{2,20}$'),
  name: z.string().trim().min(2).max(100),
  active: z.boolean().optional().default(true),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const PatchZoneBodySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  active: z.boolean().optional(),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  expected_version: z.number().int().min(1).optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const CreateCityBodySchema = z.object({
  city_code: z.string().trim().regex(CITY_CODE_RE, 'must match ^[A-Z]{2,4}$'),
  name: z.string().trim().min(2).max(80),
  zone_id: BigIntIdSchema.nullable().optional(),
  active: z.boolean().optional().default(true),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const PatchCityBodySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  zone_id: BigIntIdSchema.nullable().optional(),
  active: z.boolean().optional(),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  expected_version: z.number().int().min(1).optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const CreateClusterBodySchema = z.object({
  city_id: BigIntIdSchema,
  cluster_code: z.string().trim().toUpperCase().regex(CLUSTER_CODE_RE, 'must match ^[A-Z0-9_-]{2,32}$'),
  name: z.string().trim().min(2).max(100),
  store_manager_user_id: BigIntIdSchema.nullable().optional(),
  active: z.boolean().optional().default(true),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const PatchClusterBodySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  store_manager_user_id: BigIntIdSchema.nullable().optional(),
  active: z.boolean().optional(),
  extra_fields_json: ExtraFieldsMapSchema.optional(),
  expected_version: z.number().int().min(1).optional(),
  change_reason: z.string().trim().min(3).max(500).optional(),
  effective_from_ist: IsoDateSchema.optional(),
  allow_same_day_supersede: z.boolean().optional(),
});

const GeographyParseBodySchema = z.object({
  file_id: UuidV7Schema,
  retry_parsed_document_id: BigIntIdSchema.optional(),
});

const GeographyConfirmBodySchema = z.object({
  parsed_document_id: BigIntIdSchema,
  expected_version: z.number().int().min(1),
  change_reason: z.string().trim().min(3).max(500),
  effective_from_ist: IsoDateSchema,
  allow_same_day_supersede: z.boolean().optional(),
  manual_rows: z
    .object({
      zones: z.array(z.record(z.string(), z.unknown())).optional(),
      cities: z.array(z.record(z.string(), z.unknown())).optional(),
      clusters: z.array(z.record(z.string(), z.unknown())).optional(),
      stores: z.array(z.record(z.string(), z.unknown())).optional(),
    })
    .optional(),
});

// ---------------------------------------------------------------------------
// Geography permission helpers (DB-driven role_policy, DM-W459 + DM-W460)
// ---------------------------------------------------------------------------

function isGeographyPolicy(policy: RolePolicyRecord): boolean {
  return (
    policy.allowedActions.includes('settings.geography.save') ||
    (policy.settingsKeeper &&
      policy.allowedActions.includes('settings.calendar.save') &&
      policy.allowedActions.includes('settings.money.save'))
  );
}

function isZoneOrCityGeographyPolicy(policy: RolePolicyRecord): boolean {
  if (!isGeographyPolicy(policy)) return false;
  // City Head (9004) only manages clusters inside granted city; cannot mutate zones or cities.
  if (policy.roleCode === ROLE_CODE.CITY_HEAD && !policy.settingsKeeper) {
    return false;
  }
  return true;
}

async function assertZoneWriter(
  tx: Queryable,
  caller: SettingsAuthenticatedCaller,
): Promise<number> {
  const roleCode = await assertKeeperRole(tx, caller, {
    requireSettingsKeeper: false,
    policyPredicate: isZoneOrCityGeographyPolicy,
  });
  const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
  if (!caller.scope.scopeAll && !isToolAdmin) {
    throw new AppError(
      'FORBIDDEN_SCOPE',
      'Only all-India Retail Head, CPO, or Tool Admin may create or edit zones.',
    );
  }
  return roleCode;
}

async function assertCityWriter(
  tx: Queryable,
  caller: SettingsAuthenticatedCaller,
): Promise<number> {
  return assertKeeperRole(tx, caller, {
    requireSettingsKeeper: false,
    policyPredicate: isZoneOrCityGeographyPolicy,
  });
}

async function assertClusterWriter(
  tx: Queryable,
  caller: SettingsAuthenticatedCaller,
): Promise<number> {
  return assertKeeperRole(tx, caller, {
    requireSettingsKeeper: false,
    policyPredicate: isGeographyPolicy,
  });
}

async function assertValidStoreManagerUserId(
  tx: Queryable,
  userId: BigIntId | null | undefined,
  field = 'store_manager_user_id',
): Promise<BigIntId | null> {
  if (userId === null || userId === undefined) return null;
  const res = await tx.query<{ id: string; has_sm_grant: boolean }>(
    `SELECT u.id::text AS id,
            EXISTS (
              SELECT 1 FROM tvastar.user_role_grant rg
              WHERE rg.user_id = u.id
                AND rg.role_code = 9014
                AND rg.revoked_at IS NULL
            ) AS has_sm_grant
     FROM tvastar.app_user u
     WHERE u.id = $1::bigint
       AND u.active = true
       AND u.is_outside = false`,
    [userId],
  );
  const row = res.rows[0];
  if (row === undefined || !row.has_sm_grant) {
    throw new AppError(
      'VALIDATION_FAILED',
      'store_manager_user_id must reference an active internal user with a live Store Manager (9014) grant.',
      {
        details: {
          field_errors: [
            {
              field,
              reason: 'must be an active internal user holding Store Manager (9014) role grant',
            },
          ],
        },
      },
    );
  }
  return row.id;
}

async function resolveStoreManagerByEmail(
  tx: Queryable,
  email: string | null | undefined,
  rowNo?: number,
): Promise<BigIntId | null> {
  if (!email) return null;
  const norm = email.trim().toLowerCase();
  const res = await tx.query<{ id: string; has_sm_grant: boolean }>(
    `SELECT u.id::text AS id,
            EXISTS (
              SELECT 1 FROM tvastar.user_role_grant rg
              WHERE rg.user_id = u.id
                AND rg.role_code = 9014
                AND rg.revoked_at IS NULL
            ) AS has_sm_grant
     FROM tvastar.app_user u
     WHERE u.email_ci = $1::text
       AND u.active = true
       AND u.is_outside = false`,
    [norm],
  );
  const row = res.rows[0];
  if (row === undefined || !row.has_sm_grant) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Referenced Store Manager email does not match an active user with a Store Manager (9014) role grant.',
      {
        details: {
          field_errors: [
            {
              field: 'store_manager_email',
              reason: 'unknown_or_missing_store_manager_9014_grant',
              ...(rowNo !== undefined ? { row: rowNo } : {}),
            },
          ],
        },
      },
    );
  }
  return row.id;
}

// ---------------------------------------------------------------------------
// Route registration
// ---------------------------------------------------------------------------

export function registerGeographyRoutes(app: FastifyInstance, deps: SettingsRouteDeps): void {
  // 1. ZONES CRUD -------------------------------------------------------------

  app.get('/api/v1/settings/zones', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
      const restrictScope = !caller.scope.scopeAll && !isToolAdmin;
      const allowedZoneIds = restrictScope ? caller.scope.zoneIds : null;
      const res = await tx.query<{
        id: string;
        zone_code: string;
        name: string;
        active: boolean;
        extra_fields_json: ExtraFieldsMap;
        version: number;
        city_count: string | number;
        retail_head_names: string[] | null;
      }>(
        `SELECT
           z.id::text AS id,
           z.zone_code,
           z.name,
           z.active,
           z.extra_fields_json,
           z.version,
           (SELECT COUNT(*) FROM tvastar.city c WHERE c.zone_id = z.id AND c.active = true) AS city_count,
           (SELECT COALESCE(array_agg(DISTINCT u.display_name ORDER BY u.display_name), '{}')
            FROM tvastar.user_role_grant rg
            JOIN tvastar.app_user u ON u.id = rg.user_id AND u.active = true
            WHERE rg.revoked_at IS NULL
              AND rg.role_code = 9005
              AND rg.zone_id = z.id
           ) AS retail_head_names
         FROM tvastar.zone z
         WHERE ($1::bigint[] IS NULL OR z.id = ANY($1::bigint[]))
         ORDER BY z.active DESC, z.name ASC`,
        [allowedZoneIds],
      );
      return {
        zones: res.rows.map((r) => ({
          id: r.id,
          zone_code: r.zone_code,
          name: r.name,
          active: r.active,
          extra_fields_json: r.extra_fields_json ?? {},
          version: Number(r.version),
          city_count: Number(r.city_count),
          retail_head_names: r.retail_head_names ?? [],
        })),
      };
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/zones', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const body = CreateZoneBodySchema.parse(req.body ?? {});
    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'POST',
      '/api/v1/settings/zones',
      body,
      async (tx) => {
        const keeperRoleCode = await assertZoneWriter(tx, caller);
        const extraFields = sanitizeExtraFields(body.extra_fields_json);
        let insertedRow:
          | {
              id: string;
              zone_code: string;
              name: string;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const ins = await tx.query<{
            id: string;
            zone_code: string;
            name: string;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
             VALUES ($1::text, $2::text, $3::boolean, $4::jsonb)
             RETURNING id::text AS id, zone_code, name, active, extra_fields_json, version`,
            [body.zone_code, body.name, body.active, JSON.stringify(extraFields)],
          );
          insertedRow = ins.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'A zone with that code or name already exists.');
          }
          throw err;
        }
        if (insertedRow === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to create zone.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Created zone ${body.zone_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'zone', operation: 'create', zone_id: insertedRow.id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'zone',
          subjectId: insertedRow.id,
          delta: {
            after: { id: insertedRow.id, version: Number(insertedRow.version), active: insertedRow.active },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 201,
          data: {
            zone: {
              ...insertedRow,
              version: Number(insertedRow.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(insertedRow.version)),
        };
      },
    );
  });

  app.patch('/api/v1/settings/zones/:zoneId', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const params = z.object({ zoneId: BigIntIdSchema }).parse(req.params);
    const body = PatchZoneBodySchema.parse(req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });

    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'PATCH',
      `/api/v1/settings/zones/${params.zoneId}`,
      body,
      async (tx) => {
        const keeperRoleCode = await assertZoneWriter(tx, caller);
        const existingRes = await tx.query<{
          id: string;
          zone_code: string;
          name: string;
          active: boolean;
          extra_fields_json: ExtraFieldsMap;
          version: number;
        }>(
          `SELECT id::text AS id, zone_code, name, active, extra_fields_json, version
           FROM tvastar.zone
           WHERE id = $1::bigint
           FOR UPDATE`,
          [params.zoneId],
        );
        const existing = existingRes.rows[0];
        if (existing === undefined) {
          throw new AppError('NOT_FOUND', 'Zone not found.');
        }
        if (Number(existing.version) !== expectedVersion) {
          throw new AppError('VERSION_CONFLICT', 'Zone was modified by another request.', {
            details: {
              conflict: {
                current_version: Number(existing.version),
                current_status_code: null,
                current_status_alias: null,
                existing_id: existing.id,
                updated_at_utc: null,
                updated_by_name: null,
              },
            },
          });
        }

        const nextName = body.name ?? existing.name;
        const nextActive = body.active ?? existing.active;
        const nextExtra =
          body.extra_fields_json !== undefined
            ? sanitizeExtraFields(body.extra_fields_json)
            : existing.extra_fields_json;

        let updatedRow:
          | {
              id: string;
              zone_code: string;
              name: string;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const upd = await tx.query<{
            id: string;
            zone_code: string;
            name: string;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `UPDATE tvastar.zone
             SET name = $2::text,
                 active = $3::boolean,
                 extra_fields_json = $4::jsonb,
                 version = version + 1
             WHERE id = $1::bigint
             RETURNING id::text AS id, zone_code, name, active, extra_fields_json, version`,
            [params.zoneId, nextName, nextActive, JSON.stringify(nextExtra)],
          );
          updatedRow = upd.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'Another active zone already uses that name.');
          }
          throw err;
        }
        if (updatedRow === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to update zone.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Updated zone ${existing.zone_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'zone', operation: 'update', zone_id: updatedRow.id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'zone',
          subjectId: updatedRow.id,
          delta: {
            before: { version: Number(existing.version), active: existing.active },
            after: { version: Number(updatedRow.version), active: updatedRow.active },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 200,
          data: {
            zone: {
              ...updatedRow,
              version: Number(updatedRow.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(updatedRow.version)),
        };
      },
    );
  });

  // 2. CITIES CRUD ------------------------------------------------------------

  app.get('/api/v1/settings/cities', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const query = z
      .object({
        zone_id: BigIntIdSchema.optional(),
        active: z.enum(['true', 'false']).optional(),
      })
      .parse(req.query ?? {});

    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
      const restrictScope = !caller.scope.scopeAll && !isToolAdmin;
      const res = await tx.query<{
        id: string;
        zone_id: string | null;
        zone_code: string | null;
        zone_name: string | null;
        city_code: string;
        name: string;
        next_property_seq: number;
        next_store_seq: number;
        active: boolean;
        extra_fields_json: ExtraFieldsMap;
        version: number;
        cluster_count: string | number;
      }>(
        `SELECT
           c.id::text AS id,
           c.zone_id::text AS zone_id,
           z.zone_code,
           z.name AS zone_name,
           c.city_code,
           c.name,
           c.next_property_seq,
           c.next_store_seq,
           c.active,
           c.extra_fields_json,
           c.version,
           (SELECT COUNT(*) FROM tvastar.cluster cl WHERE cl.city_id = c.id AND cl.active = true) AS cluster_count
         FROM tvastar.city c
         LEFT JOIN tvastar.zone z ON z.id = c.zone_id
         WHERE ($1::bigint IS NULL OR c.zone_id = $1::bigint)
           AND ($2::boolean IS NULL OR c.active = $2::boolean)
           AND (NOT $3::boolean OR c.id = ANY($4::bigint[]) OR c.zone_id = ANY($5::bigint[]))
         ORDER BY c.active DESC, z.name NULLS LAST, c.name ASC`,
        [
          query.zone_id ?? null,
          query.active === undefined ? null : query.active === 'true',
          restrictScope,
          caller.scope.cityIds,
          caller.scope.zoneIds,
        ],
      );
      return {
        cities: res.rows.map((r) => ({
          id: r.id,
          zone_id: r.zone_id,
          zone_code: r.zone_code,
          zone_name: r.zone_name,
          city_code: r.city_code,
          name: r.name,
          next_property_seq: Number(r.next_property_seq),
          next_store_seq: Number(r.next_store_seq),
          next_property_ref_preview: `${r.city_code}-P-${String(Number(r.next_property_seq)).padStart(4, '0')}`,
          next_store_id_preview: `${r.city_code}${String(Number(r.next_store_seq)).padStart(4, '0')}`,
          active: r.active,
          extra_fields_json: r.extra_fields_json ?? {},
          version: Number(r.version),
          cluster_count: Number(r.cluster_count),
        })),
      };
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/cities', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const body = CreateCityBodySchema.parse(req.body ?? {});

    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'POST',
      '/api/v1/settings/cities',
      body,
      async (tx) => {
        const keeperRoleCode = await assertCityWriter(tx, caller);
        const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
        if (!caller.scope.scopeAll && !isToolAdmin) {
          if (body.zone_id === null || body.zone_id === undefined || !caller.scope.zoneIds.includes(body.zone_id)) {
            throw new AppError(
              'FORBIDDEN_SCOPE',
              'Zone-scoped Retail Heads may only create cities inside their granted zone.',
            );
          }
        }
        if (body.zone_id !== null && body.zone_id !== undefined) {
          const zCheck = await tx.query<{ id: string }>(
            `SELECT id::text AS id FROM tvastar.zone WHERE id = $1::bigint AND active = true`,
            [body.zone_id],
          );
          if (zCheck.rows.length === 0) {
            throw new AppError('VALIDATION_FAILED', 'Referenced active zone not found.', {
              details: { field_errors: [{ field: 'zone_id', reason: 'unknown_or_inactive_zone' }] },
            });
          }
        }

        const extraFields = sanitizeExtraFields(body.extra_fields_json);
        let inserted:
          | {
              id: string;
              zone_id: string | null;
              city_code: string;
              name: string;
              next_property_seq: number;
              next_store_seq: number;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const ins = await tx.query<{
            id: string;
            zone_id: string | null;
            city_code: string;
            name: string;
            next_property_seq: number;
            next_store_seq: number;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
             VALUES ($1::bigint, $2::text, $3::text, $4::boolean, $5::jsonb)
             RETURNING id::text AS id, zone_id::text AS zone_id, city_code, name,
                       next_property_seq, next_store_seq, active, extra_fields_json, version`,
            [body.zone_id ?? null, body.city_code, body.name, body.active, JSON.stringify(extraFields)],
          );
          inserted = ins.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'An active city with that code or name already exists.');
          }
          throw err;
        }
        if (inserted === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to create city.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Created city ${body.city_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'city', operation: 'create', city_id: inserted.id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'city',
          subjectId: inserted.id,
          delta: {
            after: { id: inserted.id, version: Number(inserted.version), active: inserted.active },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 201,
          data: {
            city: {
              ...inserted,
              next_property_seq: Number(inserted.next_property_seq),
              next_store_seq: Number(inserted.next_store_seq),
              version: Number(inserted.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(inserted.version)),
        };
      },
    );
  });

  app.patch('/api/v1/settings/cities/:cityId', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const params = z.object({ cityId: BigIntIdSchema }).parse(req.params);
    const body = PatchCityBodySchema.parse(req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });

    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'PATCH',
      `/api/v1/settings/cities/${params.cityId}`,
      body,
      async (tx) => {
        const keeperRoleCode = await assertCityWriter(tx, caller);
        const existingRes = await tx.query<{
          id: string;
          zone_id: string | null;
          city_code: string;
          name: string;
          next_property_seq: number;
          next_store_seq: number;
          active: boolean;
          extra_fields_json: ExtraFieldsMap;
          version: number;
        }>(
          `SELECT id::text AS id, zone_id::text AS zone_id, city_code, name,
                  next_property_seq, next_store_seq, active, extra_fields_json, version
           FROM tvastar.city
           WHERE id = $1::bigint
           FOR UPDATE`,
          [params.cityId],
        );
        const existing = existingRes.rows[0];
        if (existing === undefined) {
          throw new AppError('NOT_FOUND', 'City not found.');
        }

        const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
        assertCityInCallerScope(caller, existing.id, existing.zone_id, true);
        if (body.zone_id !== undefined) {
          if (body.zone_id === null) {
            if (!caller.scope.scopeAll && !isToolAdmin) {
              throw new AppError(
                'FORBIDDEN_SCOPE',
                'Zone-scoped callers cannot detach a city from its zone.',
              );
            }
          } else {
            if (!caller.scope.scopeAll && !isToolAdmin && !caller.scope.zoneIds.includes(body.zone_id)) {
              throw new AppError(
                'FORBIDDEN_SCOPE',
                'Target zone is outside your granted zone scope.',
              );
            }
            const zCheck = await tx.query<{ id: string }>(
              `SELECT id::text AS id FROM tvastar.zone WHERE id = $1::bigint AND active = true`,
              [body.zone_id],
            );
            if (zCheck.rows.length === 0) {
              throw new AppError('VALIDATION_FAILED', 'Referenced active zone not found.', {
                details: { field_errors: [{ field: 'zone_id', reason: 'unknown_or_inactive_zone' }] },
              });
            }
          }
        }

        if (Number(existing.version) !== expectedVersion) {
          throw new AppError('VERSION_CONFLICT', 'City was modified by another request.', {
            details: {
              conflict: {
                current_version: Number(existing.version),
                current_status_code: null,
                current_status_alias: null,
                existing_id: existing.id,
                updated_at_utc: null,
                updated_by_name: null,
              },
            },
          });
        }

        const nextZoneId = body.zone_id !== undefined ? body.zone_id : existing.zone_id;
        const nextName = body.name ?? existing.name;
        const nextActive = body.active ?? existing.active;
        const nextExtra =
          body.extra_fields_json !== undefined
            ? sanitizeExtraFields(body.extra_fields_json)
            : existing.extra_fields_json;

        let updated:
          | {
              id: string;
              zone_id: string | null;
              city_code: string;
              name: string;
              next_property_seq: number;
              next_store_seq: number;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const upd = await tx.query<{
            id: string;
            zone_id: string | null;
            city_code: string;
            name: string;
            next_property_seq: number;
            next_store_seq: number;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `UPDATE tvastar.city
             SET zone_id = $2::bigint,
                 name = $3::text,
                 active = $4::boolean,
                 extra_fields_json = $5::jsonb,
                 version = version + 1
             WHERE id = $1::bigint
             RETURNING id::text AS id, zone_id::text AS zone_id, city_code, name,
                       next_property_seq, next_store_seq, active, extra_fields_json, version`,
            [params.cityId, nextZoneId, nextName, nextActive, JSON.stringify(nextExtra)],
          );
          updated = upd.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'Another active city already uses that name.');
          }
          throw err;
        }
        if (updated === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to update city.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Updated city ${existing.city_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'city', operation: 'update', city_id: updated.id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'city',
          subjectId: updated.id,
          delta: {
            before: { version: Number(existing.version), active: existing.active },
            after: { version: Number(updated.version), active: updated.active },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 200,
          data: {
            city: {
              ...updated,
              next_property_seq: Number(updated.next_property_seq),
              next_store_seq: Number(updated.next_store_seq),
              version: Number(updated.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(updated.version)),
        };
      },
    );
  });

  // 3. CLUSTERS CRUD ----------------------------------------------------------

  app.get('/api/v1/settings/clusters', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const query = z
      .object({
        city_id: BigIntIdSchema.optional(),
        zone_id: BigIntIdSchema.optional(),
        active: z.enum(['true', 'false']).optional(),
      })
      .parse(req.query ?? {});

    const data = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      await assertSettingsReader(tx, caller);
      const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
      const restrictScope = !caller.scope.scopeAll && !isToolAdmin;
      const res = await tx.query<{
        id: string;
        city_id: string;
        city_code: string;
        city_name: string;
        zone_id: string | null;
        zone_code: string | null;
        cluster_code: string;
        name: string;
        store_manager_user_id: string | null;
        store_manager_name: string | null;
        active: boolean;
        extra_fields_json: ExtraFieldsMap;
        version: number;
        store_count: string | number;
      }>(
        `SELECT
           cl.id::text AS id,
           cl.city_id::text AS city_id,
           c.city_code,
           c.name AS city_name,
           c.zone_id::text AS zone_id,
           z.zone_code,
           cl.cluster_code,
           cl.name,
           cl.store_manager_user_id::text AS store_manager_user_id,
           u.display_name AS store_manager_name,
           cl.active,
           cl.extra_fields_json,
           cl.version,
           (SELECT COUNT(*) FROM tvastar.store s WHERE s.cluster_id = cl.id) AS store_count
         FROM tvastar.cluster cl
         JOIN tvastar.city c ON c.id = cl.city_id
         LEFT JOIN tvastar.zone z ON z.id = c.zone_id
         LEFT JOIN tvastar.app_user u ON u.id = cl.store_manager_user_id
         WHERE ($1::bigint IS NULL OR cl.city_id = $1::bigint)
           AND ($2::bigint IS NULL OR c.zone_id = $2::bigint)
           AND ($3::boolean IS NULL OR cl.active = $3::boolean)
           AND (NOT $4::boolean OR cl.city_id = ANY($5::bigint[]) OR c.zone_id = ANY($6::bigint[]) OR cl.id = ANY($7::bigint[]))
         ORDER BY cl.active DESC, c.name ASC, cl.name ASC`,
        [
          query.city_id ?? null,
          query.zone_id ?? null,
          query.active === undefined ? null : query.active === 'true',
          restrictScope,
          caller.scope.cityIds,
          caller.scope.zoneIds,
          caller.scope.clusterIds,
        ],
      );
      return {
        clusters: res.rows.map((r) => ({
          id: r.id,
          city_id: r.city_id,
          city_code: r.city_code,
          city_name: r.city_name,
          zone_id: r.zone_id,
          zone_code: r.zone_code,
          cluster_code: r.cluster_code,
          name: r.name,
          store_manager_user_id: r.store_manager_user_id,
          store_manager_name: r.store_manager_name,
          active: r.active,
          extra_fields_json: r.extra_fields_json ?? {},
          version: Number(r.version),
          store_count: Number(r.store_count),
        })),
      };
    });
    return replySuccess(req, reply, data);
  });

  app.post('/api/v1/settings/clusters', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const body = CreateClusterBodySchema.parse(req.body ?? {});

    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'POST',
      '/api/v1/settings/clusters',
      body,
      async (tx) => {
        const keeperRoleCode = await assertClusterWriter(tx, caller);
        const cityRes = await tx.query<{ id: string; zone_id: string | null; city_code: string; active: boolean }>(
          `SELECT id::text AS id, zone_id::text AS zone_id, city_code, active
           FROM tvastar.city
           WHERE id = $1::bigint`,
          [body.city_id],
        );
        const city = cityRes.rows[0];
        if (city === undefined || !city.active) {
          throw new AppError('NOT_FOUND', 'Active city not found.');
        }

        // City Head (9004) restricted to granted cityIds; Retail Head (9005) to granted zone/city or all-India (DM-W460)
        assertCityInCallerScope(caller, city.id, city.zone_id, true);

        const validSmId = await assertValidStoreManagerUserId(tx, body.store_manager_user_id);
        const extraFields = sanitizeExtraFields(body.extra_fields_json);

        let inserted:
          | {
              id: string;
              city_id: string;
              cluster_code: string;
              name: string;
              store_manager_user_id: string | null;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const ins = await tx.query<{
            id: string;
            city_id: string;
            cluster_code: string;
            name: string;
            store_manager_user_id: string | null;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id, active, extra_fields_json)
             VALUES ($1::bigint, $2::text, $3::text, $4::bigint, $5::boolean, $6::jsonb)
             RETURNING id::text AS id, city_id::text AS city_id, cluster_code, name,
                       store_manager_user_id::text AS store_manager_user_id, active, extra_fields_json, version`,
            [body.city_id, body.cluster_code, body.name, validSmId, body.active, JSON.stringify(extraFields)],
          );
          inserted = ins.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'A cluster with that code or name already exists in this city.');
          }
          throw err;
        }
        if (inserted === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to create cluster.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Created cluster ${body.cluster_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'cluster', operation: 'create', cluster_id: inserted.id, city_id: city.id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'cluster',
          subjectId: inserted.id,
          delta: {
            after: {
              id: inserted.id,
              city_id: inserted.city_id,
              store_manager_user_id: inserted.store_manager_user_id,
              version: Number(inserted.version),
              active: inserted.active,
            },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 201,
          data: {
            cluster: {
              ...inserted,
              version: Number(inserted.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(inserted.version)),
        };
      },
    );
  });

  app.patch('/api/v1/settings/clusters/:clusterId', async (req, reply) => {
    const caller = await resolveCaller(req, deps);
    const params = z.object({ clusterId: BigIntIdSchema }).parse(req.params);
    const body = PatchClusterBodySchema.parse(req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });

    return executeSettingsWrite(
      req,
      reply,
      deps,
      caller,
      'PATCH',
      `/api/v1/settings/clusters/${params.clusterId}`,
      body,
      async (tx) => {
        const keeperRoleCode = await assertClusterWriter(tx, caller);
        const existingRes = await tx.query<{
          id: string;
          city_id: string;
          zone_id: string | null;
          cluster_code: string;
          name: string;
          store_manager_user_id: string | null;
          active: boolean;
          extra_fields_json: ExtraFieldsMap;
          version: number;
        }>(
          `SELECT cl.id::text AS id, cl.city_id::text AS city_id, c.zone_id::text AS zone_id,
                  cl.cluster_code, cl.name, cl.store_manager_user_id::text AS store_manager_user_id,
                  cl.active, cl.extra_fields_json, cl.version
           FROM tvastar.cluster cl
           JOIN tvastar.city c ON c.id = cl.city_id
           WHERE cl.id = $1::bigint
           FOR UPDATE OF cl`,
          [params.clusterId],
        );
        const existing = existingRes.rows[0];
        if (existing === undefined) {
          throw new AppError('NOT_FOUND', 'Cluster not found.');
        }

        assertCityInCallerScope(caller, existing.city_id, existing.zone_id, true);

        if (Number(existing.version) !== expectedVersion) {
          throw new AppError('VERSION_CONFLICT', 'Cluster was modified by another request.', {
            details: {
              conflict: {
                current_version: Number(existing.version),
                current_status_code: null,
                current_status_alias: null,
                existing_id: existing.id,
                updated_at_utc: null,
                updated_by_name: null,
              },
            },
          });
        }

        const nextSmId =
          body.store_manager_user_id !== undefined
            ? await assertValidStoreManagerUserId(tx, body.store_manager_user_id)
            : existing.store_manager_user_id;
        const nextName = body.name ?? existing.name;
        const nextActive = body.active ?? existing.active;
        const nextExtra =
          body.extra_fields_json !== undefined
            ? sanitizeExtraFields(body.extra_fields_json)
            : existing.extra_fields_json;

        let updated:
          | {
              id: string;
              city_id: string;
              cluster_code: string;
              name: string;
              store_manager_user_id: string | null;
              active: boolean;
              extra_fields_json: ExtraFieldsMap;
              version: number;
            }
          | undefined;
        try {
          const upd = await tx.query<{
            id: string;
            city_id: string;
            cluster_code: string;
            name: string;
            store_manager_user_id: string | null;
            active: boolean;
            extra_fields_json: ExtraFieldsMap;
            version: number;
          }>(
            `UPDATE tvastar.cluster
             SET name = $2::text,
                 store_manager_user_id = $3::bigint,
                 active = $4::boolean,
                 extra_fields_json = $5::jsonb,
                 version = version + 1
             WHERE id = $1::bigint
             RETURNING id::text AS id, city_id::text AS city_id, cluster_code, name,
                       store_manager_user_id::text AS store_manager_user_id, active, extra_fields_json, version`,
            [params.clusterId, nextName, nextSmId, nextActive, JSON.stringify(nextExtra)],
          );
          updated = upd.rows[0];
        } catch (err) {
          if (getPgErrorCode(err) === '23505') {
            throw new AppError('DUPLICATE_CONFLICT', 'Another active cluster already uses that name in this city.');
          }
          throw err;
        }
        if (updated === undefined) {
          throw new AppError('INTERNAL_ERROR', 'Failed to update cluster.');
        }

        const mv = await insertMasterVersionWithSameDayGuard(tx, {
          kindCode: 9725,
          subKey: '',
          keeperRoleCode,
          effectiveFromIst: body.effective_from_ist ?? todayIstDate(),
          changeReason: body.change_reason ?? `Updated cluster ${existing.cluster_code}`,
          changedByUserId: caller.userId,
          payloadJson: { entity: 'cluster', operation: 'update', cluster_id: updated.id, city_id: existing.city_id },
          allowSameDaySupersede: body.allow_same_day_supersede ?? true,
          rowCount: 1,
        });

        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9912,
          subjectTable: 'cluster',
          subjectId: updated.id,
          delta: {
            before: {
              version: Number(existing.version),
              store_manager_user_id: existing.store_manager_user_id,
              active: existing.active,
            },
            after: {
              version: Number(updated.version),
              store_manager_user_id: updated.store_manager_user_id,
              active: updated.active,
            },
            meta: { master_version_id: mv.id, kind_code: 9725 },
          },
        });

        return {
          status: 200,
          data: {
            cluster: {
              ...updated,
              version: Number(updated.version),
            },
            master_version: mv,
          },
          receipt: makeWriteReceipt(auditId, Number(updated.version)),
        };
      },
    );
  });

  // 4. GEOGRAPHY HIERARCHY EXCEL PARSE & CONFIRM (9379, DM-W460) --------------

  const ALLOWED_GEO_ENTITIES = new Set(['zones', 'cities', 'clusters', 'stores', 'hierarchy']);

  async function handleGeographyParse(
    req: FastifyRequest,
    reply: FastifyReply,
    entityKind: string,
  ): Promise<unknown> {
    if (!ALLOWED_GEO_ENTITIES.has(entityKind)) {
      throw new AppError('NOT_FOUND', `Unknown geography upload target "${entityKind}".`);
    }
    const caller = await resolveCaller(req, deps);
    const body = GeographyParseBodySchema.parse(req.body ?? {});

    // Verify permission before touching file_blob
    await withSettingsReadTx(deps.pool, caller, async (tx) => {
      if (entityKind === 'zones') {
        await assertZoneWriter(tx, caller);
      } else if (entityKind === 'cities') {
        await assertCityWriter(tx, caller);
      } else {
        await assertClusterWriter(tx, caller);
      }
    });

    if (deps.objectStore === undefined) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Object storage is not configured.');
    }

    const fileMeta = await withNonCommercialGlobalFileTx(deps.pool, caller, async (tx) => {
      const fRes = await tx.query<{
        id: string;
        sha256: string;
        mime: string;
        size_bytes: string | number;
        original_filename: string;
        store_id: string | null;
        is_commercial: boolean;
      }>(
        `SELECT id::text AS id, sha256, mime, size_bytes, original_filename,
                store_id::text AS store_id, is_commercial
         FROM tvastar.file_blob
         WHERE id = $1::uuid
           AND store_id IS NULL
           AND is_commercial = false`,
        [body.file_id],
      );
      const blob = fRes.rows[0];
      if (blob === undefined) {
        throw new AppError('NOT_FOUND', 'Uploaded geography workbook not found.');
      }

      const zonesRes = await tx.query<{ zone_code: string }>(
        `SELECT zone_code FROM tvastar.zone WHERE active = true`,
      );
      const citiesRes = await tx.query<{ city_code: string }>(
        `SELECT city_code FROM tvastar.city WHERE active = true`,
      );
      return {
        blob,
        knownZoneCodes: new Set(zonesRes.rows.map((r) => r.zone_code.toUpperCase())),
        knownCityCodes: new Set(citiesRes.rows.map((r) => r.city_code.toUpperCase())),
      };
    });

    const bytes = await deps.objectStore.getCommittedBuffer(
      fileMeta.blob.sha256,
      Number(fileMeta.blob.size_bytes),
    );
    const parseOut = parseGeographyWorkbook(bytes, {
      filename: fileMeta.blob.original_filename,
      knownZoneCodes: fileMeta.knownZoneCodes,
      knownCityCodes: fileMeta.knownCityCodes,
    });

    if (parseOut.status === 'validation_failed') {
      throw new AppError('VALIDATION_FAILED', parseOut.message, {
        details: { field_errors: parseOut.field_errors },
      });
    }

    const routePath = `/api/v1/settings/geography/${entityKind}/parse`;
    const idempotencyKey = extractIdempotencyKey(req, { required: true });
    if (idempotencyKey === null) {
      throw new AppError('PRECONDITION_REQUIRED', 'Idempotency-Key header (UUIDv7) is required.');
    }
    const requestSha256 = computeRequestSha256(body);

    const txRunner = async <T>(fn: (tx: PoolClient) => Promise<T>): Promise<T> =>
      withNonCommercialGlobalFileTx(deps.pool, caller, fn);

    const outcome = await txRunner(async (tx) => {
      const claim = await claimIdempotencyKey(tx, {
        userId: caller.userId,
        idempotencyKey,
        httpMethod: 'POST',
        routePath,
        requestSha256,
      });
      if (claim.status === 'replay') {
        return { replayed: true as const, httpStatus: claim.httpStatus, responseJson: claim.responseJson };
      }

      if (parseOut.status === 'needs_ai_layout_fallback') {
        const aiRunRes = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.ai_run (
             store_id, feature_kind_code, bedrock_profile_arn, prompt_version,
             status_code, compared_against_json, raw_response_json, error_text, created_by, started_at
           )
           VALUES (
             NULL, 9858, 'in.anthropic.claude-haiku-4-5-20251001-v1:0', 'v1',
             8910, $1::jsonb, '{}'::jsonb, NULL, $2::bigint, now()
           )
           RETURNING id::text AS id`,
          [JSON.stringify({ document_kind_code: 9379, file_id: body.file_id }), caller.userId],
        );
        const aiRunId = aiRunRes.rows[0]!.id;
        const insRes = await tx.query<{ id: string; version: number }>(
          `INSERT INTO tvastar.parsed_document (
             store_id, file_id, document_kind_code, is_commercial,
             parser_kind_code, ai_run_id, status_code, extracted_json
           )
           VALUES (NULL, $1::uuid, 9379, false, 9820, $2::bigint, 8710, $3::jsonb)
           RETURNING id::text AS id, version`,
          [
            body.file_id,
            aiRunId,
            JSON.stringify({
              entity_kind: entityKind,
              queued_for_ai_layout_fallback: true,
              queued_reason: 'excel_layout_fallback',
              target_parser_kind_code: 9820,
              target_feature_kind_code: 9858,
              sheet_names: parseOut.sheetNames,
              raw_grid: parseOut.rawGrid,
              sheet_grids: parseOut.sheetGrids,
              reason: parseOut.reason,
            }),
          ],
        );
        const pd = insRes.rows[0]!;
        const auditId = await recordAuditEvent(tx, {
          actorUserId: caller.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9911,
          subjectTable: 'parsed_document',
          subjectId: pd.id,
          fromCode: 0,
          toCode: 8710,
          delta: { after: { status_code: 8710, document_kind_code: 9379 } },
        });
        const data = {
          parsed_document_id: pd.id,
          file_id: body.file_id,
          secondary_file_id: null,
          document_kind_code: 9379,
          document_kind_alias: 'Geography hierarchy Excel',
          parser_kind_code: 9820 as const,
          parser_kind_alias: 'Bedrock Haiku layout fallback',
          ai_run_id: aiRunId,
          status_code: 8710 as const,
          status_alias: 'Parse queued',
          version: Number(pd.version),
          ai_budget_paused: false,
          error_text: null,
          queued_for_ai_layout_fallback: true,
          summary: {
            total_rows: 0,
            valid_rows: 0,
            failing_rows: 0,
            added_count: 0,
            changed_count: 0,
            retired_count: 0,
          },
          extra_columns: [] as string[],
          field_errors: [] as FieldError[],
          rows: [] as unknown[],
          zones: [] as ParsedZoneRow[],
          cities: [] as ParsedCityGeoRow[],
          clusters: [] as ParsedClusterRow[],
          stores: [] as ParsedStoreGeoRow[],
        };
        const envelope = {
          ok: true as const,
          data,
          receipt: makeWriteReceipt(auditId, Number(pd.version)),
          meta: {
            request_id: String(req.headers['x-request-id'] ?? idempotencyKey),
            server_time_utc: new Date().toISOString(),
            api_version: 'v1' as const,
          },
        };
        await completeIdempotencyKey(tx, claim.recordId, 202, envelope);
        return { replayed: false as const, httpStatus: 202, responseJson: envelope };
      }

      const extractedPayload = {
        entity_kind: entityKind,
        zones: parseOut.zones,
        cities: parseOut.cities,
        clusters: parseOut.clusters,
        stores: parseOut.stores,
        extra_columns: parseOut.extra_columns,
      };
      const totalRows =
        parseOut.zones.length +
        parseOut.cities.length +
        parseOut.clusters.length +
        parseOut.stores.length;

      const insRes = await tx.query<{ id: string; version: number }>(
        `INSERT INTO tvastar.parsed_document (
           store_id, file_id, document_kind_code, is_commercial,
           parser_kind_code, ai_run_id, status_code, extracted_json
         )
         VALUES (NULL, $1::uuid, 9379, false, 9810, NULL, 8710, $2::jsonb)
         RETURNING id::text AS id, version`,
        [body.file_id, JSON.stringify(extractedPayload)],
      );
      const pd = insRes.rows[0]!;

      const trRes = await executeStateTransition(tx, {
        fromCode: 8710,
        toCode: 8720,
        roleCodes: [SYSTEM_WORKER_ROLE_CODE],
        subjectTable: 'parsed_document',
        subjectId: pd.id,
        actorUserId: null,
        originCode: AUDIT_ORIGIN_CODE.worker,
        guardContext: { flags: { parser_extracted_draft: true } },
        delta: {
          before: { status_code: 8710 },
          after: { status_code: 8720 },
          row_count: totalRows,
        },
        applyProjection: async () => {
          const upd = await tx.query<{ version: number }>(
            `UPDATE tvastar.parsed_document
             SET status_code = 8720, version = version + 1
             WHERE id = $1::bigint
             RETURNING version`,
            [pd.id],
          );
          return Number(upd.rows[0]?.version ?? Number(pd.version) + 1);
        },
      });

      const previewRows = [
        ...parseOut.zones.map((zRow) => ({ entity_kind: 'zone', ...zRow })),
        ...parseOut.cities.map((cRow) => ({ entity_kind: 'city', ...cRow })),
        ...parseOut.clusters.map((clRow) => ({ entity_kind: 'cluster', ...clRow })),
        ...parseOut.stores.map((sRow) => ({ entity_kind: 'store', ...sRow })),
      ];

      const data = {
        parsed_document_id: pd.id,
        file_id: body.file_id,
        secondary_file_id: null,
        document_kind_code: 9379,
        document_kind_alias: 'Geography hierarchy Excel',
        parser_kind_code: 9810 as const,
        parser_kind_alias: 'Deterministic Excel/CSV parser',
        ai_run_id: null,
        status_code: 8720 as const,
        status_alias: 'Parsed, awaiting human confirmation',
        version: trRes.projection,
        ai_budget_paused: false,
        error_text: null,
        summary: {
          total_rows: totalRows,
          valid_rows: totalRows,
          failing_rows: 0,
          added_count: totalRows,
          changed_count: 0,
          retired_count: 0,
        },
        extra_columns: parseOut.extra_columns,
        field_errors: [] as FieldError[],
        rows: previewRows,
        zones: parseOut.zones,
        cities: parseOut.cities,
        clusters: parseOut.clusters,
        stores: parseOut.stores,
      };
      const envelope = {
        ok: true as const,
        data,
        receipt: makeWriteReceipt(trRes.auditEventId, trRes.projection),
        meta: {
          request_id: String(req.headers['x-request-id'] ?? idempotencyKey),
          server_time_utc: new Date().toISOString(),
          api_version: 'v1' as const,
        },
      };
      await completeIdempotencyKey(tx, claim.recordId, 201, envelope);
      return { replayed: false as const, httpStatus: 201, responseJson: envelope };
    });

    return reply.code(outcome.httpStatus).send(outcome.responseJson);
  }

  async function handleGeographyConfirm(
    req: FastifyRequest,
    reply: FastifyReply,
    entityKind: string,
  ): Promise<unknown> {
    if (!ALLOWED_GEO_ENTITIES.has(entityKind)) {
      throw new AppError('NOT_FOUND', `Unknown geography upload target "${entityKind}".`);
    }
    const caller = await resolveCaller(req, deps);
    const body = GeographyConfirmBodySchema.parse(req.body ?? {});

    // Check caller DB role_policy
    const keeperRoleCode = await withSettingsReadTx(deps.pool, caller, async (tx) => {
      if (entityKind === 'zones') return assertZoneWriter(tx, caller);
      if (entityKind === 'cities') return assertCityWriter(tx, caller);
      return assertClusterWriter(tx, caller);
    });

    const idempotencyKey = extractIdempotencyKey(req, { required: true });
    if (idempotencyKey === null) {
      throw new AppError('PRECONDITION_REQUIRED', 'Idempotency-Key header (UUIDv7) is required.');
    }
    const routePath = `/api/v1/settings/geography/${entityKind}/confirm`;
    const requestSha256 = computeRequestSha256(body);

    const outcome = await withNonCommercialGlobalFileTx(deps.pool, caller, async (tx) => {
      const claim = await claimIdempotencyKey(tx, {
        userId: caller.userId,
        idempotencyKey,
        httpMethod: 'POST',
        routePath,
        requestSha256,
      });
      if (claim.status === 'replay') {
        return { replayed: true as const, httpStatus: claim.httpStatus, responseJson: claim.responseJson };
      }

      const pdRes = await tx.query<{
        id: string;
        file_id: string;
        document_kind_code: number;
        status_code: number;
        version: number;
        extracted_json: Record<string, unknown>;
      }>(
        `SELECT id::text AS id, file_id::text AS file_id, document_kind_code,
                status_code, version, extracted_json
         FROM tvastar.parsed_document
         WHERE id = $1::bigint
           AND store_id IS NULL
           AND is_commercial = false
           AND document_kind_code = 9379
         FOR UPDATE`,
        [body.parsed_document_id],
      );
      const pd = pdRes.rows[0];
      if (pd === undefined) {
        throw new AppError('NOT_FOUND', 'Parsed geography document not found.');
      }
      if (Number(pd.version) !== body.expected_version) {
        throw new AppError('VERSION_CONFLICT', 'Parsed document was modified by another request.', {
          details: {
            conflict: {
              current_version: Number(pd.version),
              current_status_code: Number(pd.status_code),
              current_status_alias: null,
              existing_id: pd.id,
              updated_at_utc: null,
              updated_by_name: null,
            },
          },
        });
      }
      const pdStatus = Number(pd.status_code);
      if (pdStatus !== 8720 && pdStatus !== 8740) {
        throw new AppError('ILLEGAL_TRANSITION', `Cannot confirm parsed_document in status ${pdStatus}.`, {
          details: {
            conflict: {
              current_version: Number(pd.version),
              current_status_code: pdStatus,
              current_status_alias: null,
              allowed_to_codes: [],
              updated_at_utc: null,
              updated_by_name: null,
            },
          },
        });
      }
      if (pdStatus === 8740 && body.manual_rows === undefined) {
        throw new AppError('VALIDATION_FAILED', 'manual_rows are required when confirming a failed parse (8740).', {
          details: { field_errors: [{ field: 'manual_rows', reason: 'required_for_8740_manual_confirm' }] },
        });
      }

      const src = pdStatus === 8740 && body.manual_rows !== undefined ? body.manual_rows : pd.extracted_json;
      const zones = (Array.isArray(src.zones) ? src.zones : []) as ParsedZoneRow[];
      const cities = (Array.isArray(src.cities) ? src.cities : []) as ParsedCityGeoRow[];
      const clusters = (Array.isArray(src.clusters) ? src.clusters : []) as ParsedClusterRow[];
      const stores = (Array.isArray(src.stores) ? src.stores : []) as ParsedStoreGeoRow[];
      const extraColumns = (Array.isArray(pd.extracted_json.extra_columns)
        ? pd.extracted_json.extra_columns
        : []) as string[];

      const policies = await loadRolePolicies(tx);
      const isToolAdmin = caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN);
      const canEditZonesOrCities = caller.scope.roleCodes.some((rc) => {
        const p = policies.get(rc);
        return p !== undefined && isZoneOrCityGeographyPolicy(p);
      });

      if (zones.length > 0) {
        if (!canEditZonesOrCities) {
          throw new AppError('FORBIDDEN_ROLE', 'Your role cannot create or update zones.');
        }
        if (!caller.scope.scopeAll && !isToolAdmin) {
          throw new AppError('FORBIDDEN_SCOPE', 'Only all-India Retail Head, CPO, or Tool Admin may update zones.');
        }
      }
      if (cities.length > 0 && !canEditZonesOrCities) {
        throw new AppError('FORBIDDEN_ROLE', 'Your role cannot create or update cities.');
      }

      // Transition parsed_document 8720/8740 -> 8730 strictly via state_transition (E1)
      const guardName = pdStatus === 8720 ? 'human_confirms_parsed_values' : 'human_confirms_manual_values';
      await executeStateTransition(tx, {
        fromCode: pdStatus,
        toCode: 8730,
        roleCodes: caller.scope.roleCodes,
        subjectTable: 'parsed_document',
        subjectId: pd.id,
        actorUserId: caller.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9917,
        guardContext: { flags: { [guardName]: true } },
        delta: {
          before: { status_code: pdStatus },
          after: { status_code: 8730 },
        },
        applyProjection: async () => {
          await tx.query(
            `UPDATE tvastar.parsed_document
             SET status_code = 8730,
                 confirmed_by = $2::bigint,
                 confirmed_at = now(),
                 version = version + 1
             WHERE id = $1::bigint`,
            [pd.id, caller.userId],
          );
        },
      });

      // 1. Upsert zones
      const zoneIdByCode = new Map<string, BigIntId>();
      const existingZonesRes = await tx.query<{ id: string; zone_code: string }>(
        `SELECT id::text AS id, zone_code FROM tvastar.zone`,
      );
      for (const zRow of existingZonesRes.rows) {
        zoneIdByCode.set(zRow.zone_code.toUpperCase(), zRow.id);
      }

      for (const zRow of zones) {
        const zCode = String(zRow.zone_code ?? '').trim().toUpperCase();
        const zName = String(zRow.name ?? '').trim();
        const zActive = zRow.active !== false;
        const extra = sanitizeExtraFields(zRow.extra_fields_json);
        const existingId = zoneIdByCode.get(zCode);
        if (existingId !== undefined) {
          await tx.query(
            `UPDATE tvastar.zone
             SET name = $2::text, active = $3::boolean, extra_fields_json = extra_fields_json || $4::jsonb, version = version + 1
             WHERE id = $1::bigint`,
            [existingId, zName, zActive, JSON.stringify(extra)],
          );
        } else {
          const ins = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
             VALUES ($1::text, $2::text, $3::boolean, $4::jsonb)
             RETURNING id::text AS id`,
            [zCode, zName, zActive, JSON.stringify(extra)],
          );
          if (ins.rows[0]?.id !== undefined) {
            zoneIdByCode.set(zCode, ins.rows[0].id);
          }
        }
      }

      // 2. Upsert cities (never reset next_property_seq / next_store_seq)
      const cityByCode = new Map<string, { id: BigIntId; zoneId: BigIntId | null }>();
      const existingCitiesRes = await tx.query<{ id: string; city_code: string; zone_id: string | null }>(
        `SELECT id::text AS id, city_code, zone_id::text AS zone_id FROM tvastar.city`,
      );
      for (const cRow of existingCitiesRes.rows) {
        cityByCode.set(cRow.city_code.toUpperCase(), { id: cRow.id, zoneId: cRow.zone_id });
      }

      for (const cRow of cities) {
        const cCode = String(cRow.city_code ?? '').trim().toUpperCase();
        const cName = String(cRow.name ?? '').trim();
        const zCode = cRow.zone_code ? String(cRow.zone_code).trim().toUpperCase() : null;
        const resolvedZoneId = zCode ? (zoneIdByCode.get(zCode) ?? null) : null;
        if (zCode !== null && resolvedZoneId === null) {
          throw new AppError('VALIDATION_FAILED', `Unknown zone_code "${zCode}" on row ${cRow.row_no}.`, {
            details: { field_errors: [{ row: cRow.row_no, field: 'zone_code', reason: `unknown_zone_${zCode}` }] },
          });
        }
        const cActive = cRow.active !== false;
        const extra = sanitizeExtraFields(cRow.extra_fields_json);
        const existing = cityByCode.get(cCode);
        if (existing !== undefined) {
          assertCityInCallerScope(caller, existing.id, existing.zoneId, true);
          if (resolvedZoneId !== null && resolvedZoneId !== existing.zoneId) {
            if (!caller.scope.scopeAll && !isToolAdmin && !caller.scope.zoneIds.includes(resolvedZoneId)) {
              throw new AppError('FORBIDDEN_SCOPE', `Target zone for city "${cCode}" is outside your granted zone scope.`);
            }
          }
          await tx.query(
            `UPDATE tvastar.city
             SET name = $2::text,
                 zone_id = COALESCE($3::bigint, zone_id),
                 active = $4::boolean,
                 extra_fields_json = extra_fields_json || $5::jsonb,
                 version = version + 1
             WHERE id = $1::bigint`,
            [existing.id, cName, resolvedZoneId, cActive, JSON.stringify(extra)],
          );
          cityByCode.set(cCode, { id: existing.id, zoneId: resolvedZoneId ?? existing.zoneId });
        } else {
          if (!caller.scope.scopeAll && !isToolAdmin) {
            if (resolvedZoneId === null || !caller.scope.zoneIds.includes(resolvedZoneId)) {
              throw new AppError('FORBIDDEN_SCOPE', `City "${cCode}" is outside your granted zone scope.`);
            }
          }
          const ins = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
             VALUES ($1::bigint, $2::text, $3::text, $4::boolean, $5::jsonb)
             RETURNING id::text AS id`,
            [resolvedZoneId, cCode, cName, cActive, JSON.stringify(extra)],
          );
          if (ins.rows[0]?.id !== undefined) {
            cityByCode.set(cCode, { id: ins.rows[0].id, zoneId: resolvedZoneId });
          }
        }
      }

      // 3. Upsert clusters (with store_manager_user_id from store_manager_email, DM-W460)
      const clusterByKey = new Map<string, { id: BigIntId; cityId: BigIntId }>();
      const existingClustersRes = await tx.query<{ id: string; city_id: string; cluster_code: string }>(
        `SELECT id::text AS id, city_id::text AS city_id, cluster_code FROM tvastar.cluster`,
      );
      for (const clRow of existingClustersRes.rows) {
        clusterByKey.set(`${clRow.city_id}|${clRow.cluster_code.toUpperCase()}`, {
          id: clRow.id,
          cityId: clRow.city_id,
        });
      }

      for (const clRow of clusters) {
        const cCode = String(clRow.city_code ?? '').trim().toUpperCase();
        const cityInfo = cityByCode.get(cCode);
        if (cityInfo === undefined) {
          throw new AppError('VALIDATION_FAILED', `Unknown city_code "${cCode}" on row ${clRow.row_no}.`, {
            details: { field_errors: [{ row: clRow.row_no, field: 'city_code', reason: `unknown_city_${cCode}` }] },
          });
        }
        assertCityInCallerScope(caller, cityInfo.id, cityInfo.zoneId, true);

        const clCode = String(clRow.cluster_code ?? '').trim().toUpperCase();
        const clName = String(clRow.name ?? '').trim();
        const clActive = clRow.active !== false;
        const smUserId = await resolveStoreManagerByEmail(tx, clRow.store_manager_email, clRow.row_no);
        const extra = sanitizeExtraFields(clRow.extra_fields_json);
        const key = `${cityInfo.id}|${clCode}`;
        const existing = clusterByKey.get(key);

        if (existing !== undefined) {
          await tx.query(
            `UPDATE tvastar.cluster
             SET name = $2::text,
                 store_manager_user_id = COALESCE($3::bigint, store_manager_user_id),
                 active = $4::boolean,
                 extra_fields_json = extra_fields_json || $5::jsonb,
                 version = version + 1
             WHERE id = $1::bigint`,
            [existing.id, clName, smUserId, clActive, JSON.stringify(extra)],
          );
        } else {
          const ins = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id, active, extra_fields_json)
             VALUES ($1::bigint, $2::text, $3::text, $4::bigint, $5::boolean, $6::jsonb)
             RETURNING id::text AS id`,
            [cityInfo.id, clCode, clName, smUserId, clActive, JSON.stringify(extra)],
          );
          if (ins.rows[0]?.id !== undefined) {
            clusterByKey.set(key, { id: ins.rows[0].id, cityId: cityInfo.id });
          }
        }
      }

      // 4. Link stores to cluster + optional per-store Store Manager override (DM-W460)
      let storesUpdatedCount = 0;
      for (const stRow of stores) {
        const cCode = String(stRow.city_code ?? '').trim().toUpperCase();
        const cityInfo = cityByCode.get(cCode);
        if (cityInfo === undefined) {
          throw new AppError('VALIDATION_FAILED', `Unknown city_code "${cCode}" on store row ${stRow.row_no}.`, {
            details: { field_errors: [{ row: stRow.row_no, field: 'city_code', reason: `unknown_city_${cCode}` }] },
          });
        }
        assertCityInCallerScope(caller, cityInfo.id, cityInfo.zoneId, true);

        let clusterId: BigIntId | null = null;
        if (stRow.cluster_code) {
          const clCode = String(stRow.cluster_code).trim().toUpperCase();
          const clInfo = clusterByKey.get(`${cityInfo.id}|${clCode}`);
          if (clInfo === undefined) {
            throw new AppError(
              'VALIDATION_FAILED',
              `Cluster "${clCode}" does not exist in city "${cCode}" (row ${stRow.row_no}).`,
              {
                details: {
                  field_errors: [{ row: stRow.row_no, field: 'cluster_code', reason: 'store_cluster_city_mismatch' }],
                },
              },
            );
          }
          clusterId = clInfo.id;
        }

        const stCode = stRow.store_code ? String(stRow.store_code).trim().toUpperCase() : null;
        const propRef = stRow.property_ref ? String(stRow.property_ref).trim().toUpperCase() : null;
        const stName = String(stRow.name ?? '').trim();

        const storeRes = await tx.query<{ id: string; city_id: string }>(
          `SELECT id::text AS id, city_id::text AS city_id
           FROM tvastar.store
           WHERE ($1::text IS NOT NULL AND lower(btrim(store_code)) = lower($1::text))
              OR ($2::text IS NOT NULL AND upper(property_ref) = upper($2::text))
              OR (city_id = $3::bigint AND lower(btrim(name)) = lower(btrim($4::text)))
           LIMIT 1`,
          [stCode, propRef, cityInfo.id, stName],
        );
        const matchedStore = storeRes.rows[0];
        if (matchedStore === undefined) {
          throw new AppError(
            'VALIDATION_FAILED',
            `Store "${stCode ?? propRef ?? stName}" not found in city "${cCode}" (row ${stRow.row_no}).`,
            {
              details: { field_errors: [{ row: stRow.row_no, field: 'store_code', reason: 'unknown_store' }] },
            },
          );
        }
        if (matchedStore.city_id !== cityInfo.id) {
          throw new AppError(
            'VALIDATION_FAILED',
            `Store "${stCode ?? propRef ?? stName}" belongs to a different city (DM-W460).`,
            {
              details: { field_errors: [{ row: stRow.row_no, field: 'city_code', reason: 'store_city_mismatch' }] },
            },
          );
        }

        const extra = sanitizeExtraFields(stRow.extra_fields_json);
        await tx.query(
          `UPDATE tvastar.store
           SET cluster_id = COALESCE($2::bigint, cluster_id),
               extra_fields_json = extra_fields_json || $3::jsonb,
               version = version + 1
           WHERE id = $1::bigint`,
          [matchedStore.id, clusterId, JSON.stringify(extra)],
        );
        storesUpdatedCount += 1;

        if (stRow.store_manager_email) {
          const overrideSmId = await resolveStoreManagerByEmail(tx, stRow.store_manager_email, stRow.row_no);
          if (overrideSmId !== null) {
            const existsAssign = await tx.query<{ id: string }>(
              `SELECT id::text AS id
               FROM tvastar.user_store_assignment
               WHERE store_id = $1::bigint
                 AND user_id = $2::bigint
                 AND role_code = 9014
                 AND revoked_at IS NULL
               LIMIT 1`,
              [matchedStore.id, overrideSmId],
            );
            if (existsAssign.rows.length === 0) {
              await tx.query(
                `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
                 VALUES ($1::bigint, $2::bigint, 9014, NULL, $3::bigint)`,
                [overrideSmId, matchedStore.id, caller.userId],
              );
            }
          }
        }
      }

      const totalSaved = zones.length + cities.length + clusters.length + storesUpdatedCount;
      const mv = await insertMasterVersionWithSameDayGuard(tx, {
        kindCode: 9725,
        subKey: '',
        keeperRoleCode,
        effectiveFromIst: body.effective_from_ist,
        changeReason: body.change_reason,
        changedByUserId: caller.userId,
        payloadJson: {
          entity_kind: entityKind,
          zones_count: zones.length,
          cities_count: cities.length,
          clusters_count: clusters.length,
          stores_updated_count: storesUpdatedCount,
        },
        allowSameDaySupersede: body.allow_same_day_supersede,
        rowCount: totalSaved,
      });

      const auditId = await recordAuditEvent(tx, {
        actorUserId: caller.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9912,
        subjectTable: 'master_version',
        subjectId: mv.id,
        delta: {
          after: { kind_code: 9725, version_no: mv.version_no },
          row_count: totalSaved,
          meta: {
            zones_count: zones.length,
            cities_count: cities.length,
            clusters_count: clusters.length,
            stores_updated_count: storesUpdatedCount,
          },
        },
      });

      const data = {
        master_version: mv,
        parsed_document_id: pd.id,
        saved_row_count: totalSaved,
        counts: {
          zones: zones.length,
          cities: cities.length,
          clusters: clusters.length,
          stores_updated: storesUpdatedCount,
        },
        extra_columns: extraColumns,
      };
      const envelope = {
        ok: true as const,
        data,
        receipt: makeWriteReceipt(auditId, mv.version_no),
        meta: {
          request_id: String(req.headers['x-request-id'] ?? idempotencyKey),
          server_time_utc: new Date().toISOString(),
          api_version: 'v1' as const,
        },
      };
      await completeIdempotencyKey(tx, claim.recordId, 201, envelope);
      return { replayed: false as const, httpStatus: 201, responseJson: envelope };
    });

    return reply.code(outcome.httpStatus).send(outcome.responseJson);
  }

  app.post('/api/v1/settings/geography/parse', async (req, reply) =>
    handleGeographyParse(req, reply, 'hierarchy'),
  );
  app.post('/api/v1/settings/geography/:entityKind/parse', async (req, reply) => {
    const { entityKind } = z.object({ entityKind: z.string().trim().min(1) }).parse(req.params);
    return handleGeographyParse(req, reply, entityKind);
  });

  app.post('/api/v1/settings/geography/confirm', async (req, reply) =>
    handleGeographyConfirm(req, reply, 'hierarchy'),
  );
  app.post('/api/v1/settings/geography/:entityKind/confirm', async (req, reply) => {
    const { entityKind } = z.object({ entityKind: z.string().trim().min(1) }).parse(req.params);
    return handleGeographyConfirm(req, reply, entityKind);
  });
}

// Re-export helper so callers that inspect non-commercial worker tx availability stay clean
export { toUtcIso, withWorkerTx };
