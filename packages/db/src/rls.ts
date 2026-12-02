// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
import type { PoolClient } from 'pg';
import type { PoolLike, Queryable } from './pool.js';

export type BigIntId = string;

export const SYSTEM_WORKER_ROLE_CODE = 9023 as const;
export const TOOL_ADMIN_ROLE_CODE = 9020 as const;

export const ROLE_SCOPE_KIND_CODE = {
  all_stores: 9881,
  zone_or_city_or_all: 9882,
  city_scoped: 9883,
  cluster_or_store: 9884,
  assigned_stores: 9885,
  outside_agency_stores: 9886,
  outside_vendor_stores: 9887,
  no_store_scope: 9888,
} as const;

export type RoleScopeKindCode =
  (typeof ROLE_SCOPE_KIND_CODE)[keyof typeof ROLE_SCOPE_KIND_CODE];

export interface RolePolicyRecord {
  readonly roleCode: number;
  readonly scopeKindCode: RoleScopeKindCode;
  readonly commercialAllowed: boolean;
  readonly settingsKeeper: boolean;
  readonly allowedScreens: readonly string[];
  readonly allowedActions: readonly string[];
  readonly extraFieldsJson: Readonly<Record<string, unknown>>;
  readonly version: number;
  readonly updatedAtUtc: string;
}

export interface LoadRolePoliciesOptions {
  readonly bypassCache?: boolean;
  readonly ttlMs?: number;
}

export interface StoreAssignmentScope {
  readonly storeId: BigIntId;
  readonly roleCode: number;
  readonly poTypeCode: number | null;
}

export interface RlsScopeContext {
  readonly scopeAll: boolean;
  readonly commercialAllowed: boolean;
  readonly settingsKeeper: boolean;
  readonly storeIds: readonly BigIntId[];
  readonly cityIds: readonly BigIntId[];
  readonly zoneIds: readonly BigIntId[];
  readonly clusterIds: readonly BigIntId[];
  readonly vendorCompanyId: BigIntId | null;
  readonly userId: BigIntId | null;
  readonly roleCodes: readonly number[];
}

export interface UserScopeContext extends RlsScopeContext {
  readonly userId: BigIntId;
  readonly isOutside: boolean;
  readonly storeAssignments: readonly StoreAssignmentScope[];
  readonly oooStoreIds: readonly BigIntId[];
  readonly allowedScreens: readonly string[];
  readonly allowedActions: readonly string[];
}

export interface WorkerTxOptions {
  readonly commercial: boolean;
  readonly systemSweep?: boolean;
}

export type UserScopeErrorCode = 'USER_NOT_ACTIVE' | 'INVALID_SCOPE_VALUE';

export class UserScopeError extends Error {
  readonly code: UserScopeErrorCode;

  constructor(code: UserScopeErrorCode, message: string) {
    super(message);
    this.name = 'UserScopeError';
    this.code = code;
  }
}

const DEFAULT_ROLE_POLICY_TTL_MS = 30_000;
const POSITIVE_BIGINT_PATTERN = /^[1-9]\d*$/;
const VALID_SCOPE_KINDS = new Set<number>(Object.values(ROLE_SCOPE_KIND_CODE));

interface RolePolicyCacheEntry {
  readonly policies: ReadonlyMap<number, RolePolicyRecord>;
  readonly loadedAtMs: number;
}

let rolePolicyCache: RolePolicyCacheEntry | null = null;

interface RolePolicyDbRow {
  readonly role_code: number | string;
  readonly scope_kind_code: number | string;
  readonly commercial_allowed: boolean;
  readonly settings_keeper: boolean;
  readonly allowed_screens: readonly string[] | null;
  readonly allowed_actions: readonly string[] | null;
  readonly extra_fields_json: Record<string, unknown> | null;
  readonly version: number | string;
  readonly updated_at: Date | string;
}

function isPoolLike(client: Queryable): client is PoolLike {
  // pg.Client / pg.PoolClient also inherit .connect(), so distinguish a Pool by the absence of .release().
  return (
    typeof (client as Partial<PoolLike>).connect === 'function' &&
    typeof (client as { release?: unknown }).release !== 'function' &&
    typeof client.query === 'function'
  );
}

function normalizeBigIntId(value: BigIntId | bigint, fieldName: string): BigIntId {
  const raw = typeof value === 'bigint' ? value.toString() : value.trim();
  if (!POSITIVE_BIGINT_PATTERN.test(raw)) {
    throw new UserScopeError(
      'INVALID_SCOPE_VALUE',
      `Invalid bigint ID for ${fieldName}: "${raw}"`,
    );
  }
  return raw;
}

function normalizeBigIntIdList(values: readonly BigIntId[], fieldName: string): string[] {
  const deduped = new Set<string>();
  for (const val of values) {
    deduped.add(normalizeBigIntId(val, fieldName));
  }
  return [...deduped].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : BigInt(a) > BigInt(b) ? 1 : 0));
}

function normalizeRoleCodes(roleCodes: readonly number[]): number[] {
  const deduped = new Set<number>();
  for (const code of roleCodes) {
    if (!Number.isInteger(code) || code < 9001 || code > 9099) {
      throw new UserScopeError(
        'INVALID_SCOPE_VALUE',
        `Invalid role code: ${String(code)} (expected 9001..9099)`,
      );
    }
    deduped.add(code);
  }
  return [...deduped].sort((a, b) => a - b);
}

function toScopeKindCode(raw: number): RoleScopeKindCode {
  if (!VALID_SCOPE_KINDS.has(raw)) {
    throw new UserScopeError(
      'INVALID_SCOPE_VALUE',
      `Unknown role_policy.scope_kind_code: ${raw} (expected 9881..9888)`,
    );
  }
  return raw as RoleScopeKindCode;
}

function toIsoUtc(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }
  return parsed.toISOString();
}

export function invalidateRolePolicyCache(): void {
  rolePolicyCache = null;
}

export async function loadRolePolicies(
  client: Queryable,
  options?: LoadRolePoliciesOptions,
): Promise<ReadonlyMap<number, RolePolicyRecord>> {
  const ttlMs = options?.ttlMs ?? DEFAULT_ROLE_POLICY_TTL_MS;
  const bypassCache = options?.bypassCache === true;

  if (!bypassCache && rolePolicyCache !== null && Date.now() - rolePolicyCache.loadedAtMs < ttlMs) {
    return rolePolicyCache.policies;
  }

  const result = await client.query<RolePolicyDbRow>(
    `SELECT
       rp.role_code,
       rp.scope_kind_code,
       rp.commercial_allowed,
       rp.settings_keeper,
       rp.allowed_screens,
       rp.allowed_actions,
       rp.extra_fields_json,
       rp.version,
       rp.updated_at
     FROM tvastar.role_policy rp
     JOIN tvastar.state_codes sc
       ON sc.code = rp.role_code
      AND sc.active = true
     ORDER BY rp.role_code ASC`,
  );

  const map = new Map<number, RolePolicyRecord>();
  for (const row of result.rows) {
    const roleCode = Number(row.role_code);
    const scopeKindCode = toScopeKindCode(Number(row.scope_kind_code));
    const record: RolePolicyRecord = Object.freeze({
      roleCode,
      scopeKindCode,
      commercialAllowed: Boolean(row.commercial_allowed),
      settingsKeeper: Boolean(row.settings_keeper),
      allowedScreens: Object.freeze([...(row.allowed_screens ?? [])]),
      allowedActions: Object.freeze([...(row.allowed_actions ?? [])]),
      extraFieldsJson: Object.freeze({ ...(row.extra_fields_json ?? {}) }),
      version: Number(row.version),
      updatedAtUtc: toIsoUtc(row.updated_at),
    });
    map.set(roleCode, record);
  }

  rolePolicyCache = {
    policies: map,
    loadedAtMs: Date.now(),
  };

  return map;
}

export async function getRolePolicy(
  client: Queryable,
  roleCode: number,
  options?: LoadRolePoliciesOptions,
): Promise<RolePolicyRecord | undefined> {
  const policies = await loadRolePolicies(client, options);
  return policies.get(roleCode);
}

interface AppUserScopeRow {
  readonly id: string;
  readonly is_outside: boolean;
  readonly vendor_company_id: string | null;
}

interface UserRoleGrantRow {
  readonly role_code: number | string;
  readonly zone_id: string | null;
  readonly city_id: string | null;
  readonly cluster_id: string | null;
}

interface StoreAssignmentRow {
  readonly store_id: string;
  readonly role_code: number | string;
  readonly po_type_code: number | string | null;
}

function isIsolatedNoStoreRole(roleCode: number, policy: RolePolicyRecord): boolean {
  return (
    roleCode === TOOL_ADMIN_ROLE_CODE ||
    policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.no_store_scope
  );
}

async function queryStoresVisibleForScopeResolution(
  client: Queryable,
  userId: BigIntId,
  clusterIds: readonly BigIntId[],
  includePmStores: boolean,
): Promise<string[]> {
  if (clusterIds.length === 0 && !includePmStores) {
    return [];
  }
  const sql = `SELECT id::text AS id
     FROM tvastar.store
     WHERE ($1::bigint[] <> '{}'::bigint[] AND cluster_id = ANY($1::bigint[]))
        OR ($3::boolean = true AND pm_user_id = $2::bigint)`;

  // tvastar.store has FORCE ROW LEVEL SECURITY, so resolving cluster-owned and PM-owned
  // store IDs before withRlsTx sets app.* GUCs runs inside a narrowly scoped local setting.
  if (isPoolLike(client)) {
    const conn = await client.connect();
    try {
      await conn.query('BEGIN READ ONLY');
      await conn.query('SET LOCAL search_path = tvastar, public');
      await conn.query("SELECT set_config('app.scope_all', 'on', true)");
      const res = await conn.query<{ id: string }>(sql, [clusterIds, userId, includePmStores]);
      await conn.query('COMMIT');
      return res.rows.map((r) => r.id);
    } catch (err) {
      await conn.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      conn.release();
    }
  }

  // Probe whether this client already has an open transaction.
  await client.query("SELECT set_config('app._resolve_tx_probe', '1', true)");
  const probe = await client.query<{ in_tx: string | null; prev_scope_all: string | null }>(
    `SELECT
       current_setting('app._resolve_tx_probe', true) AS in_tx,
       current_setting('app.scope_all', true) AS prev_scope_all`,
  );
  const inTx = probe.rows[0]?.in_tx === '1';

  if (inTx) {
    const prevScopeAll = probe.rows[0]?.prev_scope_all ?? '';
    try {
      await client.query("SELECT set_config('app.scope_all', 'on', true)");
      const res = await client.query<{ id: string }>(sql, [clusterIds, userId, includePmStores]);
      return res.rows.map((r) => r.id);
    } finally {
      await client
        .query(
          "SELECT set_config('app.scope_all', $1, true), set_config('app._resolve_tx_probe', '', true)",
          [prevScopeAll],
        )
        .catch(() => undefined);
    }
  }

  try {
    await client.query('BEGIN READ ONLY');
    await client.query('SET LOCAL search_path = tvastar, public');
    await client.query("SELECT set_config('app.scope_all', 'on', true)");
    const res = await client.query<{ id: string }>(sql, [clusterIds, userId, includePmStores]);
    await client.query('COMMIT');
    return res.rows.map((r) => r.id);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  }
}

export async function resolveUserScope(
  client: Queryable,
  userIdInput: BigIntId | bigint,
  options?: LoadRolePoliciesOptions,
): Promise<UserScopeContext> {
  const userId = normalizeBigIntId(userIdInput, 'userId');

  const userRes = await client.query<AppUserScopeRow>(
    `SELECT
       id::text AS id,
       is_outside,
       vendor_company_id::text AS vendor_company_id
     FROM tvastar.app_user
     WHERE id = $1::bigint
       AND active = true`,
    [userId],
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new UserScopeError(
      'USER_NOT_ACTIVE',
      `Active app_user not found for userId=${userId}`,
    );
  }

  // Sequential on client so a single PoolClient never executes overlapping queries.
  const rolePolicies = await loadRolePolicies(client, options);
  const grantsRes = await client.query<UserRoleGrantRow>(
    `SELECT
       g.role_code,
       g.zone_id::text AS zone_id,
       g.city_id::text AS city_id,
       g.cluster_id::text AS cluster_id
     FROM tvastar.user_role_grant g
     WHERE g.user_id = $1::bigint
       AND g.revoked_at IS NULL`,
    [userId],
  );

  const roleCodeSet = new Set<number>();
  const screenSet = new Set<string>();
  const actionSet = new Set<string>();
  const businessGrants: Array<{ readonly grant: UserRoleGrantRow; readonly policy: RolePolicyRecord }> = [];

  for (const grant of grantsRes.rows) {
    const roleCode = Number(grant.role_code);
    const policy = rolePolicies.get(roleCode);
    if (!policy) {
      continue;
    }
    roleCodeSet.add(roleCode);
    for (const screen of policy.allowedScreens) {
      screenSet.add(screen);
    }
    for (const action of policy.allowedActions) {
      actionSet.add(action);
    }
    if (!isIsolatedNoStoreRole(roleCode, policy)) {
      businessGrants.push({ grant, policy });
    }
  }

  const roleCodes = [...roleCodeSet].sort((a, b) => a - b);
  const allowedScreens = [...screenSet].sort();
  const allowedActions = [...actionSet].sort();
  const vendorCompanyId = user.is_outside ? user.vendor_company_id : null;

  // tool_admin (9020, scope_kind_code = 9888) and non-login roles without a separate business
  // grant always stay strictly isolated with zero store/commercial/settings-keeper scope (13-auth §6.1.5).
  if (businessGrants.length === 0) {
    return {
      userId,
      isOutside: user.is_outside,
      scopeAll: false,
      commercialAllowed: false,
      settingsKeeper: false,
      storeIds: [],
      cityIds: [],
      zoneIds: [],
      clusterIds: [],
      vendorCompanyId,
      roleCodes,
      storeAssignments: [],
      oooStoreIds: [],
      allowedScreens,
      allowedActions,
    };
  }

  let scopeAll = false;
  let commercialAllowed = false;
  let settingsKeeper = false;

  const zoneIdSet = new Set<string>();
  const cityIdSet = new Set<string>();
  const clusterIdSet = new Set<string>();

  for (const { grant, policy } of businessGrants) {
    if (!user.is_outside) {
      if (policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.all_stores) {
        scopeAll = true;
      } else if (
        policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.zone_or_city_or_all &&
        grant.zone_id === null &&
        grant.city_id === null &&
        grant.cluster_id === null
      ) {
        scopeAll = true;
      }

      if (policy.commercialAllowed) {
        commercialAllowed = true;
      }
      if (policy.settingsKeeper) {
        settingsKeeper = true;
      }
    }

    if (grant.zone_id !== null) {
      zoneIdSet.add(grant.zone_id);
    }
    if (grant.city_id !== null) {
      cityIdSet.add(grant.city_id);
    }
    if (grant.cluster_id !== null) {
      clusterIdSet.add(grant.cluster_id);
    }
  }

  const zoneIds = normalizeBigIntIdList([...zoneIdSet], 'zoneIds');

  // Expand zone_id grants into active city.id rows (DM-W460).
  if (zoneIds.length > 0) {
    const zoneCitiesRes = await client.query<{ id: string }>(
      `SELECT id::text AS id
       FROM tvastar.city
       WHERE active = true
         AND zone_id = ANY($1::bigint[])`,
      [zoneIds],
    );
    for (const row of zoneCitiesRes.rows) {
      cityIdSet.add(row.id);
    }
  }

  // Expand clusters where user is assigned as cluster.store_manager_user_id ONLY when user holds an active cluster/store-mgr grant (13-auth §7.1, DM-W460).
  const hasClusterManagerGrant = businessGrants.some(
    ({ grant, policy }) =>
      Number(grant.role_code) === 9014 ||
      policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.cluster_or_store,
  );
  if (!user.is_outside && hasClusterManagerGrant) {
    const managedClustersRes = await client.query<{ id: string }>(
      `SELECT id::text AS id
       FROM tvastar.cluster
       WHERE active = true
         AND store_manager_user_id = $1::bigint`,
      [userId],
    );
    for (const row of managedClustersRes.rows) {
      clusterIdSet.add(row.id);
    }
  }

  const cityIds = normalizeBigIntIdList([...cityIdSet], 'cityIds');
  const clusterIds = normalizeBigIntIdList([...clusterIdSet], 'clusterIds');

  // Direct per-store assignments (including per-store overrides alongside cluster scope, DM-W460).
  const assignmentsRes = await client.query<StoreAssignmentRow>(
    `SELECT
       store_id::text AS store_id,
       role_code,
       po_type_code
     FROM tvastar.user_store_assignment
     WHERE user_id = $1::bigint
       AND revoked_at IS NULL`,
    [userId],
  );

  const storeAssignments: StoreAssignmentScope[] = [];
  const storeIdSet = new Set<string>();
  for (const row of assignmentsRes.rows) {
    const roleCode = Number(row.role_code);
    const policy = rolePolicies.get(roleCode);
    if (!policy || isIsolatedNoStoreRole(roleCode, policy)) {
      continue;
    }
    storeAssignments.push({
      storeId: row.store_id,
      roleCode,
      poTypeCode: row.po_type_code === null ? null : Number(row.po_type_code),
    });
    storeIdSet.add(row.store_id);
  }

  // Temporary OOO store scope from open tasks routed to this user (13-auth §7.1).
  const oooStoreIds: string[] = [];
  if (!user.is_outside) {
    const oooRes = await client.query<{ store_id: string }>(
      `SELECT DISTINCT t.store_id::text AS store_id
       FROM tvastar.task t
       JOIN tvastar.app_user orig
         ON orig.id = t.original_owner_user_id
       WHERE t.owner_user_id = $1::bigint
         AND t.original_owner_user_id <> $1::bigint
         AND t.store_id IS NOT NULL
         AND t.status_code IN (8310, 8320)
         AND orig.ooo_active = true`,
      [userId],
    );
    for (const row of oooRes.rows) {
      oooStoreIds.push(row.store_id);
      storeIdSet.add(row.store_id);
    }

    // Stores belonging to managed/granted clusters or where this user holds an active 9002 PM grant and is store.pm_user_id (13-auth §7.1).
    const hasActivePmGrant = roleCodeSet.has(9002);
    const resolvedStoreIds = await queryStoresVisibleForScopeResolution(
      client,
      userId,
      clusterIds,
      hasActivePmGrant,
    );
    for (const id of resolvedStoreIds) {
      storeIdSet.add(id);
    }
  }

  return {
    userId,
    isOutside: user.is_outside,
    scopeAll,
    commercialAllowed,
    settingsKeeper,
    storeIds: normalizeBigIntIdList([...storeIdSet], 'storeIds'),
    cityIds,
    zoneIds,
    clusterIds,
    vendorCompanyId,
    roleCodes,
    storeAssignments,
    oooStoreIds: normalizeBigIntIdList(oooStoreIds, 'oooStoreIds'),
    allowedScreens,
    allowedActions,
  };
}

const SET_RLS_GUCS_SQL = `SELECT
  set_config('app.scope_all',          $1,  true),
  set_config('app.commercial_allowed', $2,  true),
  set_config('app.settings_keeper',    $3,  true),
  set_config('app.store_ids',          $4,  true),
  set_config('app.city_ids',           $5,  true),
  set_config('app.zone_ids',           $6,  true),
  set_config('app.cluster_ids',        $7,  true),
  set_config('app.vendor_company_id',  $8,  true),
  set_config('app.user_id',            $9,  true),
  set_config('app.role_codes',         $10, true),
  set_config('app.system_sweep',       $11, true)`;

async function runTxWithGucs<T>(
  pool: PoolLike,
  params: readonly [
    'on' | 'off',
    'on' | 'off',
    'on' | 'off',
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    'on' | 'off',
  ],
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = tvastar, public');
    await client.query(SET_RLS_GUCS_SQL, [...params]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function withRlsTx<T>(
  pool: PoolLike,
  scopeCtx: RlsScopeContext,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const storeIdsCsv = normalizeBigIntIdList(scopeCtx.storeIds, 'storeIds').join(',');
  const cityIdsCsv = normalizeBigIntIdList(scopeCtx.cityIds, 'cityIds').join(',');
  const zoneIdsCsv = normalizeBigIntIdList(scopeCtx.zoneIds, 'zoneIds').join(',');
  const clusterIdsCsv = normalizeBigIntIdList(scopeCtx.clusterIds, 'clusterIds').join(',');
  const vendorId =
    scopeCtx.vendorCompanyId === null
      ? ''
      : normalizeBigIntId(scopeCtx.vendorCompanyId, 'vendorCompanyId');
  const userId =
    scopeCtx.userId === null ? '' : normalizeBigIntId(scopeCtx.userId, 'userId');
  const roleCodesCsv = normalizeRoleCodes(scopeCtx.roleCodes).join(',');

  return runTxWithGucs(
    pool,
    [
      scopeCtx.scopeAll ? 'on' : 'off',
      scopeCtx.commercialAllowed ? 'on' : 'off',
      scopeCtx.settingsKeeper ? 'on' : 'off',
      storeIdsCsv,
      cityIdsCsv,
      zoneIdsCsv,
      clusterIdsCsv,
      vendorId,
      userId,
      roleCodesCsv,
      'off',
    ],
    fn,
  );
}

export async function withWorkerTx<T>(
  pool: PoolLike,
  opts: WorkerTxOptions,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  return runTxWithGucs(
    pool,
    [
      'on',
      opts.commercial === true ? 'on' : 'off',
      'off',
      '',
      '',
      '',
      '',
      '',
      '',
      String(SYSTEM_WORKER_ROLE_CODE),
      opts.systemSweep === true ? 'on' : 'off',
    ],
    fn,
  );
}
