// rigor: small — Tvastar hrms_provider HR people connector & org-tree role mapper (adapted from itam-org/src/services/hrms_provider-client.ts & TrainingAcademy spec 208)
// Zero hardcoded staff emails in code (DM-W29, E14); maps immutable hrms_provider structural sub-function (DEP_*) & designation (DES_*) codes across:
//   1. VP Central Operations (DES_866) -> Project & Admin Head (DEP_248, DES_651) -> all Project & Admin reportees (PM 9002 + City FM 9012)
//   2. VP Consumer P&L (DES_323) -> Retail ServiceHub Head (DEP_287, DES_806) & Doctor Business Head (DEP_290, DES_810) -> City Heads (9004), Hunters (9001), Cluster Store Mgrs (9014), Retail Ops (9006/9025)
//   3. CEO/COO (DES_282/DES_281 -> 9017) and VP Finance (DES_601 -> 9015 CFO, DEP_118 -> 9009/9008 Procurement, DEP_105 -> 9010 Finance)

import { request as httpsRequest } from 'node:https';
import type { ClientRequest, IncomingMessage, RequestOptions } from 'node:http';
import { AUDIT_ORIGIN_CODE, recordAuditEvent } from './audit-log.js';
import type { PoolLike } from './pool.js';

type HttpsRequestFn = (
  url: URL,
  options: RequestOptions,
  callback: (response: IncomingMessage) => void,
) => ClientRequest;

const MAX_hrms_provider_BYTES = 32 * 1024 * 1024;
const DROP_BREAKER_RATIO = 0.85; // Skip deactivations if active mapped staff drops >15% in one pull

export interface hrms_providerCredentials {
  readonly baseUrl?: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly datasetKey: string;
  readonly allowedEmailDomains?: readonly string[];
}

export interface hrms_providerRawRow {
  readonly employee_id?: unknown;
  readonly first_name?: unknown;
  readonly middle_name?: unknown;
  readonly last_name?: unknown;
  readonly employee_status?: unknown;
  readonly departments_hierarchy?: unknown;
  readonly 'sub-function'?: unknown;
  readonly sub_function?: unknown;
  readonly designation?: unknown;
  readonly company_email_id?: unknown;
  readonly direct_manager_employee_id?: unknown;
  readonly direct_manager_name?: unknown;
  readonly primary_mobile_number?: unknown;
  readonly office_city?: unknown;
  readonly office_state?: unknown;
}

export interface MappedGrantSpec {
  readonly roleCode: number;
  readonly cityScoped: boolean;
}

export interface MappedTvastarPerson {
  readonly hrms_providerEmployeeId: string;
  readonly emailCi: string;
  readonly displayName: string;
  readonly managerhrms_providerId: string | null;
  readonly designation: string;
  readonly subFunction: string;
  readonly officeCity: string;
  readonly cityCode: string | null;
  readonly subtreeSource: 'cpo_exec' | 'owner_retail' | 'owner_clinic' | 'exec_finance_procurement';
  readonly grants: readonly MappedGrantSpec[];
}

export interface UnprovisionedPersonalEmailRow {
  readonly hrms_providerEmployeeId: string;
  readonly displayName: string;
  readonly designation: string;
  readonly subFunction: string;
  readonly officeCity: string;
  readonly subtreeSource: string;
}

export interface hrms_providerSyncSummary {
  readonly totalFeedRows: number;
  readonly activeFeedRows: number;
  readonly mappedStaffCount: number;
  readonly upsertedUsers: number;
  readonly insertedRoleGrants: number;
  readonly deactivatedUsers: number;
  readonly breakerSkippedDeactivation: boolean;
  readonly subtreeCounts: Readonly<Record<string, number>>;
  readonly unprovisionedPersonalEmailReportees: readonly UnprovisionedPersonalEmailRow[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Supports hrms_provider's GET-with-JSON-body OAuth endpoint; never logs tokens or PII. */
async function hrms_providerJsonRequest(
  reqFn: HttpsRequestFn,
  url: URL,
  method: 'GET' | 'POST',
  bodyObj: object,
  timeoutMs: number,
  stage: string,
  bearerToken?: string,
): Promise<unknown> {
  const payload = JSON.stringify(bodyObj);
  return new Promise((resolve, reject) => {
    let timedOut = false;
    const req = reqFn(
      url,
      {
        method,
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          'content-length': Buffer.byteLength(payload),
          ...(bearerToken ? { authorization: `Bearer ${bearerToken}` } : {}),
        },
      },
      (res) => {
        if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
          res.destroy();
          clearTimeout(timer);
          reject(new Error(`hrms_provider ${stage} HTTP ${res.statusCode ?? 0}`));
          return;
        }
        const chunks: Buffer[] = [];
        let total = 0;
        res.on('data', (chunk: Buffer) => {
          total += chunk.length;
          if (total > MAX_hrms_provider_BYTES) {
            req.destroy();
            reject(new Error(`hrms_provider ${stage} exceeded 32 MiB cap`));
            return;
          }
          chunks.push(chunk);
        });
        res.on('error', () => {
          clearTimeout(timer);
          reject(new Error(`hrms_provider ${stage} ${timedOut ? 'timeout' : 'stream error'}`));
        });
        res.on('end', () => {
          clearTimeout(timer);
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch {
            reject(new Error(`hrms_provider ${stage} invalid JSON`));
          }
        });
      },
    );
    const timer = setTimeout(() => {
      timedOut = true;
      req.destroy();
      reject(new Error(`hrms_provider ${stage} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    req.on('error', () => {
      clearTimeout(timer);
      reject(new Error(`hrms_provider ${stage} ${timedOut ? 'timeout' : 'network error'}`));
    });
    req.on('close', () => clearTimeout(timer));
    req.end(payload);
  });
}

export async function fetchhrms_providerEmployeeSnapshot(
  creds: hrms_providerCredentials,
  timeoutMs: number = 60_000,
  reqFn: HttpsRequestFn = httpsRequest,
): Promise<readonly hrms_providerRawRow[]> {
  const base = new URL(creds.baseUrl ?? 'https://NorthstarOps.hrms_provider.in');
  if (base.protocol !== 'https:' || base.username || base.password) {
    throw new Error('hrms_provider baseUrl must be a clean https:// origin');
  }
  const tok = await hrms_providerJsonRequest(
    reqFn,
    new URL('/oauth/v2token', base),
    'GET',
    {
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      grant_type: 'client_credentials',
    },
    timeoutMs,
    'oauth',
  );
  if (
    !isPlainObject(tok) ||
    typeof tok['access_token'] !== 'string' ||
    tok['access_token'].length === 0
  ) {
    throw new Error('hrms_provider oauth response missing access_token');
  }

  const emp = await hrms_providerJsonRequest(
    reqFn,
    new URL('/masterapi/employee', base),
    'POST',
    { datasetKey: creds.datasetKey },
    timeoutMs,
    'employee',
    tok['access_token'],
  );
  if (
    !isPlainObject(emp) ||
    emp['status'] !== 1 ||
    !Array.isArray(emp['employee_data']) ||
    emp['employee_data'].length === 0
  ) {
    throw new Error('hrms_provider employee master payload empty or invalid');
  }
  return emp['employee_data'] as hrms_providerRawRow[];
}

interface CanonicalCityDef {
  readonly cityCode: string;
  readonly cityName: string;
  readonly zoneCode: 'SOUTH' | 'WEST' | 'NORTH';
  readonly zoneName: string;
}

const CANONICAL_CITIES: readonly CanonicalCityDef[] = [
  { cityCode: 'BLR', cityName: 'Bengaluru', zoneCode: 'SOUTH', zoneName: 'South Zone' },
  { cityCode: 'HYD', cityName: 'Hyderabad', zoneCode: 'SOUTH', zoneName: 'South Zone' },
  { cityCode: 'MUM', cityName: 'Mumbai', zoneCode: 'WEST', zoneName: 'West Zone' },
  { cityCode: 'PNQ', cityName: 'Pune', zoneCode: 'WEST', zoneName: 'West Zone' },
  { cityCode: 'GGN', cityName: 'Gurugram', zoneCode: 'NORTH', zoneName: 'North Zone' },
  { cityCode: 'NCR', cityName: 'Noida', zoneCode: 'NORTH', zoneName: 'North Zone' },
];

export function resolveCanonicalCityCode(rawOfficeCity: string): string | null {
  const norm = rawOfficeCity.trim().toLowerCase();
  if (!norm || norm === 'na' || norm === 'n.a.') return null;
  if (norm.includes('bangalore') || norm.includes('bengaluru')) return 'BLR';
  if (norm.includes('hyderabad') || norm.includes('secunderabad')) return 'HYD';
  if (norm.includes('mumbai') || norm.includes('thane') || norm.includes('navi mumbai')) return 'MUM';
  if (norm.includes('pune')) return 'PNQ';
  if (norm.includes('gurugram') || norm.includes('gurgaon')) return 'GGN';
  if (norm.includes('noida') || norm.includes('delhi') || norm.includes('ghaziabad') || norm.includes('faridabad')) {
    return 'NCR';
  }
  return null;
}

function strField(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function fullNameOf(r: hrms_providerRawRow): string {
  const raw = [strField(r.first_name), strField(r.middle_name), strField(r.last_name)]
    .filter((p) => p.length > 0 && p !== '.')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return raw || 'Tvastar Staff';
}

function subFnOf(r: hrms_providerRawRow): string {
  return strField(r['sub-function'] ?? r.sub_function);
}

function hasCode(text: string, code: string): boolean {
  return text.includes(`(${code})`) || text === code;
}

/**
 * Pure deterministic org-tree mapper (A1): maps hrms_provider active rows across
 *   1. CPO -> InfraLead Project & Admin subtree
 *   2. VP Consumer/Retail (QualityVP) -> StoreOpsLead (Retail ServiceHub) & ClinicLead (Doctor/BLR Retail) subtrees
 *   3. CEO/COO & VP Finance / Purchasing subtrees
 */
export function maphrms_providerRowsToTvastarRoster(
  rows: readonly hrms_providerRawRow[],
  allowedDomains: readonly string[] = ['ops.example.org', 'ops.example.net'],
): {
  readonly totalFeedRows: number;
  readonly activeFeedRows: number;
  readonly mapped: readonly MappedTvastarPerson[];
  readonly unprovisionedPersonal: readonly UnprovisionedPersonalEmailRow[];
} {
  const allowedSet = new Set(allowedDomains.map((d) => d.trim().toLowerCase()).filter(Boolean));
  const activeRows = rows.filter((r) => {
    const st = strField(r.employee_status).toLowerCase();
    const id = strField(r.employee_id);
    const des = strField(r.designation);
    if (!id || des === 'N.A.') return false;
    return st === 'active' || st === 'pending';
  });

  const byId = new Map<string, hrms_providerRawRow>();
  const children = new Map<string, hrms_providerRawRow[]>();
  for (const r of activeRows) {
    const id = strField(r.employee_id);
    const mgr = strField(r.direct_manager_employee_id);
    byId.set(id, r);
    // Guard self-cycles (such as synthetic hrms_provider Admin pointing to itself)
    if (mgr && mgr !== id) {
      const list = children.get(mgr) ?? [];
      list.push(r);
      children.set(mgr, list);
    }
  }

  const walkSubtree = (rootId: string): hrms_providerRawRow[] => {
    const visited = new Set<string>([rootId]);
    const out: hrms_providerRawRow[] = [];
    const stack = [...(children.get(rootId) ?? [])];
    while (stack.length > 0) {
      const cur = stack.shift()!;
      const cid = strField(cur.employee_id);
      if (!cid || visited.has(cid)) continue;
      visited.add(cid);
      out.push(cur);
      for (const child of children.get(cid) ?? []) {
        stack.push(child);
      }
    }
    return out;
  };

  const isAllowedCorpEmail = (emailCi: string): boolean => {
    const at = emailCi.lastIndexOf('@');
    if (at <= 0) return false;
    const dom = emailCi.slice(at + 1);
    return allowedSet.has(dom);
  };

  const mappedById = new Map<string, MappedTvastarPerson>();
  const unprovisionedPersonal: UnprovisionedPersonalEmailRow[] = [];

  const registerPerson = (
    r: hrms_providerRawRow,
    subtreeSource: MappedTvastarPerson['subtreeSource'],
    grants: readonly MappedGrantSpec[],
  ): void => {
    if (grants.length === 0) return;
    const empId = strField(r.employee_id);
    const emailCi = strField(r.company_email_id).toLowerCase();
    const displayName = fullNameOf(r);
    const designation = strField(r.designation);
    const subFunction = subFnOf(r);
    const officeCity = strField(r.office_city);

    if (!isAllowedCorpEmail(emailCi)) {
      // Surface Project & Admin / Retail staff missing @ops.example.org email without failing sync
      if (subtreeSource === 'cpo_exec' || !subFunction.toLowerCase().includes('field_specialist') && !subFunction.toLowerCase().includes('runner')) {
        unprovisionedPersonal.push({
          hrms_providerEmployeeId: empId,
          displayName,
          designation,
          subFunction,
          officeCity,
          subtreeSource,
        });
      }
      return;
    }

    const cityCode = resolveCanonicalCityCode(officeCity);
    const mgrId = strField(r.direct_manager_employee_id);
    const existing = mappedById.get(empId);
    const mergedGrantsMap = new Map<string, MappedGrantSpec>();
    for (const g of [...(existing?.grants ?? []), ...grants]) {
      mergedGrantsMap.set(`${g.roleCode}:${g.cityScoped ? '1' : '0'}`, g);
    }

    mappedById.set(empId, {
      hrms_providerEmployeeId: empId,
      emailCi,
      displayName,
      managerhrms_providerId: mgrId && mgrId !== empId ? mgrId : null,
      designation,
      subFunction,
      officeCity,
      cityCode,
      subtreeSource: existing?.subtreeSource ?? subtreeSource,
      grants: [...mergedGrantsMap.values()],
    });
  };

  // 1. CPO (DES_866 VP - Central Operations) -> InfraLead (DEP_248 Project and Admin Head) -> 14 Project & Admin reportees
  for (const r of activeRows) {
    const des = strField(r.designation);
    if (hasCode(des, 'DES_866')) {
      registerPerson(r, 'cpo_exec', [
        { roleCode: 9016, cityScoped: false }, // CPO
        { roleCode: 9020, cityScoped: false }, // TOOL_ADMIN
      ]);
      const cpoId = strField(r.employee_id);
      for (const direct of children.get(cpoId) ?? []) {
        const directSub = subFnOf(direct);
        const directDes = strField(direct.designation);
        if (hasCode(directSub, 'DEP_248') || directSub.toLowerCase().includes('project and admin')) {
          // OpsDirector: Project Head (9003) + Central FM (9013) + Tool Admin (9020)
          registerPerson(direct, 'cpo_exec', [
            { roleCode: 9003, cityScoped: false },
            { roleCode: 9013, cityScoped: false },
            { roleCode: 9020, cityScoped: false },
          ]);
          for (const rep of walkSubtree(strField(direct.employee_id))) {
            const repCity = resolveCanonicalCityCode(strField(rep.office_city));
            registerPerson(rep, 'cpo_exec', [
              { roleCode: 9002, cityScoped: false }, // PM (store-assigned across projects)
              { roleCode: 9012, cityScoped: repCity !== null }, // CITY_FM (city-scoped when city known)
            ]);
          }
        } else if (hasCode(directDes, 'DES_651')) {
          registerPerson(direct, 'cpo_exec', [{ roleCode: 9003, cityScoped: false }]);
        }
      }
    }
  }

  // Helper to classify Retail / ServiceHub / Doctor Sales reportees (TrainingAcademy MECE sub-function rules)
  const mapRetailReportee = (
    rep: hrms_providerRawRow,
    source: 'owner_retail' | 'owner_clinic',
  ): void => {
    const sf = subFnOf(rep);
    const des = strField(rep.designation);
    const sfLower = sf.toLowerCase();
    // Skip field FieldSpecialists and Runners (do not act in Tvastar store buildout/upkeep portal)
    if (
      hasCode(sf, 'DEP_239') ||
      hasCode(sf, 'DEP_240') ||
      hasCode(sf, 'DEP_277') ||
      sfLower.includes('field_specialist') ||
      sfLower.includes('runner')
    ) {
      return;
    }
    const hasCity = resolveCanonicalCityCode(strField(rep.office_city)) !== null;
    if (hasCode(sf, 'DEP_225') || des.toLowerCase().includes('city sales head')) {
      registerPerson(rep, source, [{ roleCode: 9004, cityScoped: hasCity }]); // CITY_HEAD
    } else if (
      hasCode(sf, 'DEP_286') ||
      hasCode(sf, 'DEP_231') ||
      hasCode(sf, 'DEP_249') ||
      sfLower.includes('hunter')
    ) {
      registerPerson(rep, source, [{ roleCode: 9001, cityScoped: hasCity }]); // HUNTING_TEAM
    } else if (
      hasCode(sf, 'DEP_252') ||
      hasCode(sf, 'DEP_230') ||
      des.toLowerCase().includes('cluster manager') ||
      des.toLowerCase().includes('zonal manager')
    ) {
      registerPerson(rep, source, [{ roleCode: 9014, cityScoped: hasCity }]); // STORE_MANAGER (Cluster/Store)
    } else if (hasCode(sf, 'DEP_305') || sfLower.includes('retail operations')) {
      registerPerson(rep, source, [
        { roleCode: 9006, cityScoped: hasCity }, // RETAIL_COORDINATOR
        { roleCode: 9025, cityScoped: false }, // OPENING_TEAM
      ]);
    } else if (hasCode(sf, 'DEP_229') || sfLower.includes('doctor sales')) {
      registerPerson(rep, source, [{ roleCode: 9007, cityScoped: hasCity }]); // RETAIL_REP
    }
  };

  // 2. QualityVP (DES_323 VP-Consumer P&L) -> StoreOpsLead (DEP_287 Retail ServiceHub Head) & ClinicLead (DEP_290 Doctor Business Head)
  for (const r of activeRows) {
    const des = strField(r.designation);
    if (hasCode(des, 'DES_323')) {
      registerPerson(r, 'owner_retail', [{ roleCode: 9024, cityScoped: false }]); // VP_RETAIL
      const managerId = strField(r.employee_id);
      for (const direct of children.get(managerId) ?? []) {
        const sf = subFnOf(direct);
        if (hasCode(sf, 'DEP_287') || sf.toLowerCase().includes('retail occ head')) {
          // StoreOpsLead: Retail Head (9005, All-India)
          registerPerson(direct, 'owner_retail', [{ roleCode: 9005, cityScoped: false }]);
          for (const rep of walkSubtree(strField(direct.employee_id))) {
            mapRetailReportee(rep, 'owner_retail');
          }
        } else if (hasCode(sf, 'DEP_290') || sf.toLowerCase().includes('doctor business head')) {
          // ClinicLead: Retail Head (9005)
          registerPerson(direct, 'owner_clinic', [{ roleCode: 9005, cityScoped: false }]);
          for (const rep of walkSubtree(strField(direct.employee_id))) {
            mapRetailReportee(rep, 'owner_clinic');
          }
        }
      }
    }
  }

  // 3. CEO/COO (DES_282 / DES_281) and VP Finance (DES_601) -> Purchasing Head (DEP_118) & Finance (DEP_105)
  for (const r of activeRows) {
    const des = strField(r.designation);
    if (hasCode(des, 'DES_282') || hasCode(des, 'DES_281')) {
      registerPerson(r, 'exec_finance_procurement', [{ roleCode: 9017, cityScoped: false }]); // CEO
    } else if (hasCode(des, 'DES_601')) {
      registerPerson(r, 'exec_finance_procurement', [{ roleCode: 9015, cityScoped: false }]); // CFO
      for (const sub of walkSubtree(strField(r.employee_id))) {
        const sf = subFnOf(sub);
        const subDes = strField(sub.designation);
        if (subDes.toLowerCase().includes('intern') || hasCode(subDes, 'DES_603')) continue;
        if (hasCode(sf, 'DEP_118') || sf.toLowerCase().includes('purchasing')) {
          const isProcHead = hasCode(subDes, 'DES_606') || subDes.toLowerCase().includes('director');
          registerPerson(sub, 'exec_finance_procurement', [
            { roleCode: isProcHead ? 9009 : 9008, cityScoped: false },
          ]);
        } else if (hasCode(sf, 'DEP_105')) {
          registerPerson(sub, 'exec_finance_procurement', [{ roleCode: 9010, cityScoped: false }]); // FINANCE
        } else if (hasCode(sf, 'DEP_303') || sf.toLowerCase().includes('legal')) {
          registerPerson(sub, 'exec_finance_procurement', [{ roleCode: 9011, cityScoped: false }]); // COMPLIANCE_MANAGER
        }
      }
    }
  }

  return {
    totalFeedRows: rows.length,
    activeFeedRows: activeRows.length,
    mapped: [...mappedById.values()],
    unprovisionedPersonal,
  };
}

/**
 * Applies a mapped hrms_provider roster idempotently into `tvastar.app_user` & `tvastar.user_role_grant`
 * inside a single RLS-scoped transaction (`app.scope_all = 'on'`, `app.role_codes = '9020'`).
 */
export async function synchrms_providerRosterToDb(
  pool: PoolLike,
  rows: readonly hrms_providerRawRow[],
  options: {
    readonly allowedDomains?: readonly string[];
    readonly originCode?: 9901 | 9902 | 9903;
    readonly actorUserId?: string | null;
  } = {},
): Promise<hrms_providerSyncSummary> {
  const plan = maphrms_providerRowsToTvastarRoster(rows, options.allowedDomains);
  const subtreeCounts: Record<string, number> = {};
  for (const p of plan.mapped) {
    subtreeCounts[p.subtreeSource] = (subtreeCounts[p.subtreeSource] ?? 0) + 1;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL app.scope_all = 'on'`);
    await client.query(`SET LOCAL app.role_codes = '9020'`);
    await client.query(`SET LOCAL app.settings_keeper = 'on'`);

    // 1. Ensure canonical Zones & Cities exist for city-scoped grants
    const zoneIdByCode = new Map<string, string>();
    const uniqueZones = new Map<string, string>();
    for (const c of CANONICAL_CITIES) uniqueZones.set(c.zoneCode, c.zoneName);
    for (const [zCode, zName] of uniqueZones) {
      const zRes = await client.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.zone WHERE zone_code = $1::text LIMIT 1`,
        [zCode],
      );
      if (zRes.rows[0]) {
        zoneIdByCode.set(zCode, zRes.rows[0].id);
      } else {
        const insZ = await client.query<{ id: string }>(
          `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
           VALUES ($1::text, $2::text, true, '{"source":"hrms_provider_sync"}'::jsonb)
           RETURNING id::text AS id`,
          [zCode, zName],
        );
        zoneIdByCode.set(zCode, insZ.rows[0]!.id);
      }
    }

    const cityIdByCode = new Map<string, string>();
    for (const c of CANONICAL_CITIES) {
      const cRes = await client.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.city WHERE city_code = $1::text AND active = true LIMIT 1`,
        [c.cityCode],
      );
      if (cRes.rows[0]) {
        cityIdByCode.set(c.cityCode, cRes.rows[0].id);
      } else {
        const zId = zoneIdByCode.get(c.zoneCode) ?? null;
        const insC = await client.query<{ id: string }>(
          `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
           VALUES ($1::bigint, $2::text, $3::text, true, '{"source":"hrms_provider_sync"}'::jsonb)
           RETURNING id::text AS id`,
          [zId, c.cityCode, c.cityName],
        );
        cityIdByCode.set(c.cityCode, insC.rows[0]!.id);
      }
    }

    // 2. Upsert active staff into tvastar.app_user
    const appUserIdByhrms_providerId = new Map<string, string>();
    const activeEmailsSet = new Set<string>();
    let upsertedUsers = 0;
    let insertedRoleGrants = 0;

    for (const person of plan.mapped) {
      activeEmailsSet.add(person.emailCi);
      const extraJson = JSON.stringify({
        source: 'hrms_provider',
        hrms_provider_employee_id: person.hrms_providerEmployeeId,
        designation: person.designation,
        sub_function: person.subFunction,
        office_city: person.officeCity,
        subtree: person.subtreeSource,
      });

      const existingRes = await client.query<{ id: string; active: boolean }>(
        `SELECT id::text AS id, active
           FROM tvastar.app_user
          WHERE email_ci = $1::text
          ORDER BY active DESC, id DESC
          LIMIT 1
          FOR UPDATE`,
        [person.emailCi],
      );
      let userId: string;
      if (existingRes.rows[0]) {
        userId = existingRes.rows[0].id;
        await client.query(
          `UPDATE tvastar.app_user
              SET display_name = $2::text,
                  is_outside = false,
                  active = true,
                  deactivated_at = NULL,
                  extra_fields_json = COALESCE(extra_fields_json, '{}'::jsonb) || $3::jsonb,
                  version = version + 1
            WHERE id = $1::bigint`,
          [userId, person.displayName, extraJson],
        );
      } else {
        const insU = await client.query<{ id: string }>(
          `INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, active, extra_fields_json)
           VALUES ($1::text, $2::text, false, true, $3::jsonb)
           RETURNING id::text AS id`,
          [person.emailCi, person.displayName, extraJson],
        );
        userId = insU.rows[0]!.id;
      }
      upsertedUsers++;
      appUserIdByhrms_providerId.set(person.hrms_providerEmployeeId, userId);

      // 3. Ensure all mapped role grants exist
      for (const g of person.grants) {
        const cityId = g.cityScoped && person.cityCode ? (cityIdByCode.get(person.cityCode) ?? null) : null;
        const grantCheck = await client.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.user_role_grant
            WHERE user_id = $1::bigint
              AND role_code = $2::smallint
              AND COALESCE(zone_id, 0) = 0
              AND COALESCE(city_id, 0) = COALESCE($3::bigint, 0)
              AND COALESCE(cluster_id, 0) = 0
              AND revoked_at IS NULL
            LIMIT 1`,
          [userId, g.roleCode, cityId],
        );
        if (!grantCheck.rows[0]) {
          await client.query(
            `INSERT INTO tvastar.user_role_grant (user_id, role_code, city_id, granted_by)
             VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint)`,
            [userId, g.roleCode, cityId, options.actorUserId ?? null],
          );
          insertedRoleGrants++;
        }
      }
    }

    // 4. Wire reporting_manager_id where manager is also a Tvastar app_user
    for (const person of plan.mapped) {
      if (!person.managerhrms_providerId) continue;
      const uId = appUserIdByhrms_providerId.get(person.hrms_providerEmployeeId);
      const mId = appUserIdByhrms_providerId.get(person.managerhrms_providerId);
      if (uId && mId && uId !== mId) {
        await client.query(
          `UPDATE tvastar.app_user
              SET reporting_manager_id = $2::bigint
            WHERE id = $1::bigint
              AND reporting_manager_id IS DISTINCT FROM $2::bigint`,
          [uId, mId],
        );
      }
    }

    // 5. Deactivate exited previously-hrms_provider-synced staff (guarded by >15% drop breaker)
    const priorSyncedRes = await client.query<{ id: string; email_ci: string }>(
      `SELECT id::text AS id, email_ci
         FROM tvastar.app_user
        WHERE active = true
          AND is_outside = false
          AND extra_fields_json->>'source' = 'hrms_provider'`,
    );
    const priorCount = priorSyncedRes.rows.length;
    const breakerSkippedDeactivation =
      priorCount >= 10 && plan.mapped.length < Math.ceil(priorCount * DROP_BREAKER_RATIO);

    let deactivatedUsers = 0;
    if (!breakerSkippedDeactivation) {
      for (const prev of priorSyncedRes.rows) {
        if (!activeEmailsSet.has(prev.email_ci)) {
          await client.query(
            `UPDATE tvastar.app_user
                SET active = false,
                    deactivated_at = now(),
                    version = version + 1
              WHERE id = $1::bigint`,
            [prev.id],
          );
          await client.query(
            `UPDATE tvastar.auth_session
                SET revoked_at = now()
              WHERE user_id = $1::bigint AND revoked_at IS NULL`,
            [prev.id],
          );
          deactivatedUsers++;
        }
      }
    }

    await recordAuditEvent(client, {
      actorUserId: options.actorUserId ?? null,
      originCode: options.originCode ?? AUDIT_ORIGIN_CODE.worker,
      eventTypeCode: 9922,
      subjectTable: 'app_user',
      subjectId: 'hrms_provider_sync',
      delta: {
        meta: {
          feed_rows: plan.totalFeedRows,
          active_rows: plan.activeFeedRows,
          mapped_staff: plan.mapped.length,
          upserted_users: upsertedUsers,
          inserted_grants: insertedRoleGrants,
          deactivated_users: deactivatedUsers,
          breaker_skipped: breakerSkippedDeactivation,
        },
      },
    });

    await client.query('COMMIT');
    return {
      totalFeedRows: plan.totalFeedRows,
      activeFeedRows: plan.activeFeedRows,
      mappedStaffCount: plan.mapped.length,
      upsertedUsers,
      insertedRoleGrants,
      deactivatedUsers,
      breakerSkippedDeactivation,
      subtreeCounts,
      unprovisionedPersonalEmailReportees: plan.unprovisionedPersonal,
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function pullAndSynchrms_providerToDb(
  pool: PoolLike,
  creds: hrms_providerCredentials,
  options: {
    readonly originCode?: 9901 | 9902 | 9903;
    readonly actorUserId?: string | null;
    readonly timeoutMs?: number;
  } = {},
): Promise<hrms_providerSyncSummary> {
  const snapshot = await fetchhrms_providerEmployeeSnapshot(creds, options.timeoutMs ?? 60_000);
  return synchrms_providerRosterToDb(pool, snapshot, {
    allowedDomains: creds.allowedEmailDomains ?? ['ops.example.org', 'ops.example.net'],
    originCode: options.originCode ?? AUDIT_ORIGIN_CODE.worker,
    actorUserId: options.actorUserId ?? null,
  });
}
