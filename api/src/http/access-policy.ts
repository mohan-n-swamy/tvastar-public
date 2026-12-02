// rigor: small (leaf worker under repo-root .rigor.md)
import {
  AppError,
  ROLE_CODE,
  type BigIntId,
  type ToolAdminContact,
  type UtcInstant,
  type UuidV7,
} from '@tvastar/core';
import {
  ROLE_SCOPE_KIND_CODE,
  TOOL_ADMIN_ROLE_CODE,
  getRolePolicy,
  invalidateRolePolicyCache,
  loadRolePolicies,
  resolveUserScope,
  type LoadRolePoliciesOptions,
  type Queryable,
  type RlsScopeContext,
  type RolePolicyRecord,
  type RoleScopeKindCode,
  type StoreAssignmentScope,
} from '@tvastar/db';

export {
  ROLE_SCOPE_KIND_CODE,
  getRolePolicy,
  invalidateRolePolicyCache,
  loadRolePolicies,
  type LoadRolePoliciesOptions,
  type RolePolicyRecord,
  type RoleScopeKindCode,
  type StoreAssignmentScope,
};

export const FRESH_REAUTH_WINDOW_MS = 15 * 60 * 1000;
export const DEFAULT_STAFF_IDLE_HOURS = 12;
export const DEFAULT_STAFF_MAX_DAYS = 7;
export const DEFAULT_OUTSIDE_TRUSTED_PHONE_DAYS = 30;
export const DEFAULT_OUTSIDE_WEB_IDLE_HOURS = 12;
export const DEFAULT_OUTSIDE_WEB_MAX_HOURS = 24;
export const DEFAULT_CAPEX_CEO_THRESHOLD_PAISE = 120_000_000n;

export type SessionKindCode = 9871 | 9872;
export type ClientKindCode = 9497 | 9498 | 9499;

export interface ActiveRoleGrantDto {
  readonly role_code: number;
  readonly role_alias: string;
  readonly zone_id: BigIntId | null;
  readonly city_id: BigIntId | null;
  readonly cluster_id: BigIntId | null;
}

export interface AccessIdentity extends RlsScopeContext {
  readonly userId: BigIntId;
  readonly sessionId: BigIntId;
  readonly emailCi: string;
  readonly displayName: string;
  readonly isOutside: boolean;
  readonly vendorCompanyId: BigIntId | null;
  readonly extraFieldsJson: Readonly<Record<string, unknown>>;
  readonly roles: readonly number[];
  readonly roleCodes: readonly number[];
  readonly roleGrants: readonly ActiveRoleGrantDto[];
  readonly zoneIds: readonly BigIntId[];
  readonly cityIds: readonly BigIntId[];
  readonly clusterIds: readonly BigIntId[];
  readonly storeAssignments: readonly StoreAssignmentScope[];
  readonly storeIds: readonly BigIntId[];
  readonly oooStoreIds: readonly BigIntId[];
  readonly scopeAll: boolean;
  readonly commercialAllowed: boolean;
  readonly settingsKeeper: boolean;
  readonly allowedScreens: ReadonlySet<string>;
  readonly allowedActions: ReadonlySet<string>;
  readonly isReportingManager: boolean;
  readonly reauthAtUtc: UtcInstant;
  readonly expiresAtUtc: UtcInstant;
  readonly idleExpiresAtUtc: UtcInstant | null;
  readonly trustedUntilUtc: UtcInstant | null;
  readonly sessionKindCode: SessionKindCode;
  readonly clientKindCode: ClientKindCode;
  readonly landingRoute: string;
}

export interface AuthTarget {
  readonly storeId?: BigIntId;
  readonly zoneId?: BigIntId;
  readonly cityId?: BigIntId;
  readonly clusterId?: BigIntId;
  readonly vendorCompanyId?: BigIntId;
  readonly poTypeCode?: number;
  readonly taskId?: BigIntId;
  readonly snagId?: UuidV7;
  readonly visitId?: BigIntId;
  readonly approvalCycleId?: BigIntId;
  readonly approvalTurnId?: BigIntId;
  readonly targetUserId?: BigIntId;
  readonly settingsSection?: string;
  readonly estimateAmountPaise?: bigint;
  readonly hasTddRisk?: boolean;
  readonly requireCommercial?: boolean;
  readonly allowOwnVendorCommercial?: boolean;
  readonly requireSettingsKeeper?: boolean;
  readonly requireInternal?: boolean;
  readonly requireFreshReauth?: boolean;
  readonly isRead?: boolean;
  readonly nowUtc?: Date;
}

export type AuthBasis =
  | 'direct'
  | 'ooo_manager'
  | 'visit_delegate'
  | 'departure_replacement';

export interface AuthorizationReceipt {
  readonly actorUserId: BigIntId;
  readonly onBehalfOfUserId: BigIntId | null;
  readonly matchedRoleCode: number;
  readonly basis: AuthBasis;
}

export interface SessionPolicyLimits {
  readonly staffIdleHours: number;
  readonly staffMaxDays: number;
  readonly outsidePhoneTrustedDays: number;
  readonly outsideWebIdleHours: number;
  readonly outsideWebMaxHours: number;
}

export interface SessionMetaInput {
  readonly sessionId: BigIntId;
  readonly sessionKindCode: SessionKindCode;
  readonly clientKindCode: ClientKindCode;
  readonly reauthAtUtc: UtcInstant;
  readonly expiresAtUtc: UtcInstant;
  readonly idleExpiresAtUtc: UtcInstant | null;
  readonly trustedUntilUtc: UtcInstant | null;
}

export interface AuthUserPresentation {
  readonly id: BigIntId;
  readonly email_ci: string;
  readonly display_name: string;
  readonly is_outside: boolean;
  readonly vendor_company_id: BigIntId | null;
  readonly extra_fields_json: Record<string, unknown>;
  readonly roles: readonly ActiveRoleGrantDto[];
  readonly effective_permissions: {
    readonly scope_all: boolean;
    readonly commercial_allowed: boolean;
    readonly settings_keeper: boolean;
    readonly allowed_screens: readonly string[];
    readonly allowed_actions: readonly string[];
  };
}

/** Sensitive actions requiring fresh sign-in within 15 minutes (DM-W47, 13-auth §5.3). */
export const FRESH_REAUTH_ACTIONS: ReadonlySet<string> = new Set([
  'profile.session.revoke',
  'admin.user.upsert',
  'admin.user.disable',
  'admin.user.recover',
  'admin.roster.upload',
  'admin.role_policy.save',
  'store.lifecycle.cancel',
  'store.lifecycle.close',
  'store.lifecycle.undo',
  'ch3.est.capex_decide',
  'ch7.mod.cost_decide',
]);

const FORBIDDEN_PO_ACTION_RE =
  /(^|[._-])(po_issue|issue_po|generate_po|number_po|po_pool|ml\.6\.|create_po_number)($|[._-])/i;

const OUTSIDE_OR_ADMIN_ISOLATED_CODES: ReadonlySet<number> = new Set([
  ROLE_CODE.DESIGN_AGENCY,
  ROLE_CODE.BUILD_VENDOR,
  ROLE_CODE.TOOL_ADMIN,
  ROLE_CODE.VENDOR_SITE_SUPERVISOR,
  ROLE_CODE.EXTERNAL_PARTY,
]);

const ALLOWLISTED_LANDING_ROUTES: ReadonlySet<string> = new Set([
  '/tasks',
  '/board',
  '/admin/users',
  '/reports/progress',
  '/settings',
]);

export interface RolePolicyMutationInput {
  readonly roleCode: number;
  readonly scopeKindCode: number;
  readonly commercialAllowed: boolean;
  readonly settingsKeeper: boolean;
  readonly allowedScreens: readonly string[];
  readonly allowedActions: readonly string[];
}

/**
 * Enforces structural invariants on DB `tvastar.role_policy` mutations (13-auth §2.1, §6.1.7, DM-W428, DM-W459).
 */
export function assertRolePolicyInvariants(input: RolePolicyMutationInput): void {
  const isOutsideScope =
    input.scopeKindCode === ROLE_SCOPE_KIND_CODE.outside_agency_stores ||
    input.scopeKindCode === ROLE_SCOPE_KIND_CODE.outside_vendor_stores;
  const isNoStoreScope = input.scopeKindCode === ROLE_SCOPE_KIND_CODE.no_store_scope;
  const isRestrictedRole =
    OUTSIDE_OR_ADMIN_ISOLATED_CODES.has(input.roleCode) || isOutsideScope || isNoStoreScope;

  if (isRestrictedRole) {
    if (input.commercialAllowed) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Outside and Tool admin roles cannot hold commercial_allowed = true (DM-W307, DM-W459).',
        {
          details: {
            field_errors: [
              { field: 'commercial_allowed', reason: 'forbidden for outside/admin role' },
            ],
          },
        },
      );
    }
    if (
      input.scopeKindCode === ROLE_SCOPE_KIND_CODE.all_stores ||
      input.scopeKindCode === ROLE_SCOPE_KIND_CODE.zone_or_city_or_all
    ) {
      throw new AppError(
        'VALIDATION_FAILED',
        'Outside and Tool admin roles cannot hold all-stores or zone/all-India scope (DM-W3, DM-W459).',
        {
          details: {
            field_errors: [
              { field: 'scope_kind_code', reason: 'forbidden for outside/admin role' },
            ],
          },
        },
      );
    }
  }

  if (input.roleCode === TOOL_ADMIN_ROLE_CODE && input.scopeKindCode !== ROLE_SCOPE_KIND_CODE.no_store_scope) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Tool admin (9020) must keep no-store scope (9888) (DM-W3).',
      {
        details: {
          field_errors: [{ field: 'scope_kind_code', reason: 'must be 9888 for role 9020' }],
        },
      },
    );
  }

  if (input.allowedScreens.includes('s_ml_6')) {
    throw new AppError('RETIRED_CODE', 'Screen s_ml_6 is permanently retired under DM-W428.');
  }

  for (const action of input.allowedActions) {
    if (FORBIDDEN_PO_ACTION_RE.test(action)) {
      throw new AppError(
        'RETIRED_CODE',
        `Action "${action}" violates the portal boundary (DM-W428): Tvastar never issues or numbers POs.`,
      );
    }
  }
}

export function isFreshReauth(reauthAtUtc: UtcInstant, nowMs = Date.now()): boolean {
  const reauthMs = Date.parse(reauthAtUtc);
  if (!Number.isFinite(reauthMs)) return false;
  return nowMs - reauthMs <= FRESH_REAUTH_WINDOW_MS;
}

export function assertFreshReauth(reauthAtUtc: UtcInstant, nowMs = Date.now()): void {
  if (!isFreshReauth(reauthAtUtc, nowMs)) {
    throw new AppError(
      'AUTH_REQUIRED',
      'A fresh sign-in within the last 15 minutes is required for this sensitive action.',
    );
  }
}

interface RoutePolicyRequirement {
  readonly anyAuthenticated?: boolean;
  readonly actions?: readonly string[];
  readonly screens?: readonly string[];
  readonly requireCommercial?: boolean;
  readonly requireInternal?: boolean;
}

/**
 * Route-template to DB `tvastar.role_policy` action/screen requirement table (13-auth §7.4, §9).
 * Contains ZERO role numbers — every check evaluates against DB-loaded `identity.allowedActions` / `identity.allowedScreens`.
 */
const ROUTE_POLICY_REQUIREMENTS: Readonly<Record<string, RoutePolicyRequirement>> = {
  // Session & shell endpoints open to all active signed-in users
  'GET /api/v1/auth/me': { anyAuthenticated: true },
  'GET /api/v1/auth/sessions': { anyAuthenticated: true },
  'DELETE /api/v1/auth/me/session': { actions: ['profile.session.signout'] },
  'POST /api/v1/auth/logout-all': { actions: ['profile.session.signout'] },
  'DELETE /api/v1/auth/sessions/:sessionId': { actions: ['profile.session.revoke'] },
  'GET /api/v1/events/stream': { anyAuthenticated: true },
  'GET /api/v1/sync/changes': { anyAuthenticated: true },
  'GET /api/v1/settings/rules-drawer': { anyAuthenticated: true },
  'GET /api/v1/profile': { screens: ['s_profile'] },
  'PATCH /api/v1/profile/ooo': { actions: ['profile.ooo.save'] },
  'GET /api/v1/notifications': { screens: ['s_notifications'] },
  'GET /api/v1/tasks': { screens: ['s_tasks'] },
  'POST /api/v1/tasks/:taskId/handover/offer': { actions: ['tasks.handover.offer'] },
  'POST /api/v1/tasks/:taskId/handover/decide': { actions: ['tasks.handover.respond'] },
  'POST /api/v1/tasks/:taskId/transitions': { actions: ['tasks.open_item.complete'] },

  // Stores & shared store actions
  'GET /api/v1/stores': { screens: ['s_board', 's_store'] },
  'POST /api/v1/stores': { actions: ['ch1.tdd_a.save_submit'] },
  'POST /api/v1/stores/:storeId/ch1/tdd-draft': {
    actions: ['ch1.tdd_a.save_submit', 'ch1.tdd_b.save_submit'],
    requireInternal: true,
  },
  'GET /api/v1/stores/:storeId/ch1/tdd-draft': { screens: ['s_store', 's_ch1_property_new'], requireInternal: true },
  'POST /api/v1/stores/:storeId/ch1/unmet-estimates': {
    screens: ['s_ch1_org_estimate', 's_store'],
    requireInternal: true,
    requireCommercial: true,
  },
  'GET /api/v1/stores/:storeId/ch1/unmet-estimates': {
    screens: ['s_ch1_org_estimate', 's_store'],
    requireInternal: true,
  },
  'POST /api/v1/stores/:storeId/handover-conditions/:conditionId/go-ahead': {
    screens: ['s_ch1_handover_conditions', 's_store'],
    requireInternal: true,
  },
  'POST /api/v1/stores/:storeId/ch6/handover-document/gaps': {
    screens: ['s_ch6_handover_doc', 's_store'],
    requireInternal: true,
  },
  'POST /api/v1/stores/:storeId/ch6/handover-document/gaps/:gapId/resolve': {
    screens: ['s_ch6_handover_doc', 's_store'],
    requireInternal: true,
  },
  'GET /api/v1/stores/:storeId': { screens: ['s_store', 's_board'] },
  'GET /api/v1/stores/:storeId/audit-events': { screens: ['s_store', 's_rep_timeline'] },
  'POST /api/v1/stores/:storeId/transitions': {
    actions: ['store.lifecycle.cancel', 'store.lifecycle.close', 'store.lifecycle.undo'],
  },
  'POST /api/v1/stores/:storeId/stage-plan/confirm': { actions: ['store.plan.confirm'] },
  'PATCH /api/v1/stores/:storeId/historical-dates': { actions: ['store.historical.record'] },
  'PATCH /api/v1/stores/:storeId/location': {
    screens: ['s_store', 's_board', 's_ch1_property_new'],
    requireInternal: true,
  },
  'GET /api/v1/stores/:storeId/reviews/:itemId': { screens: ['s_review', 's_store', 's_tasks'] },
  'GET /api/v1/stores/:storeId/revisions/:itemId': { screens: ['s_revision', 's_store', 's_tasks'] },
  'POST /api/v1/stores/:storeId/revisions/:itemId/resubmit': {
    screens: ['s_revision', 's_store', 's_tasks'],
  },
  'POST /api/v1/stores/:storeId/events/:eventId/dispute': { actions: ['store.event.dispute'] },
  'POST /api/v1/stores/:storeId/vendor-supervisors': { actions: ['tasks.vendor_sup.nominate'] },

  // Files & parsed documents
  'POST /api/v1/files/uploads': { actions: ['files.upload', 'admin.roster.upload', 'settings.geography.save'] },
  'POST /api/v1/files/uploads/:uploadId/complete': {
    actions: ['files.upload', 'admin.roster.upload', 'settings.geography.save'],
  },
  'GET /api/v1/files/:fileId': { anyAuthenticated: true },
  'POST /api/v1/parsed-documents': { actions: ['files.upload', 'parsed_doc.confirm', 'admin.roster.upload'] },
  'GET /api/v1/parsed-documents/:docId': { anyAuthenticated: true },
  'POST /api/v1/parsed-documents/:docId/confirm': {
    actions: ['parsed_doc.confirm', 'ch6.bill.confirm_parse', 'admin.roster.upload', 'settings.geography.save'],
  },
  'POST /api/v1/parsed-documents/:docId/transitions': { actions: ['parsed_doc.confirm'] },

  // Admin, People & Access, Assignments, Role Policy
  'GET /api/v1/admin/users': { screens: ['s_users', 's_settings_people'] },
  'POST /api/v1/admin/users': { actions: ['admin.user.upsert'] },
  'PATCH /api/v1/admin/users/:id': { actions: ['admin.user.upsert'] },
  'POST /api/v1/admin/users/:id/disable': { actions: ['admin.user.disable'] },
  'POST /api/v1/admin/users/:id/grants': { actions: ['admin.user.supply_grants'] },
  'POST /api/v1/admin/users/:id/recover': { actions: ['admin.user.recover'] },
  'POST /api/v1/admin/users/roster/parse': { actions: ['admin.roster.upload'] },
  'POST /api/v1/admin/users/roster/confirm': { actions: ['admin.roster.upload'] },
  'POST /api/v1/admin/hrms_provider/sync': {
    actions: ['admin.roster.upload', 'admin.user.upsert'],
    requireInternal: true,
  },
  'GET /api/v1/admin/role-policies': { screens: ['s_users', 's_settings_people', 's_settings'] },
  'POST /api/v1/admin/role-policies': { actions: ['admin.role_policy.save'] },
  'POST /api/v1/admin/user-change-requests': { actions: ['admin.ucr.create'] },
  'POST /api/v1/admin/user-change-requests/:id/transitions': { actions: ['admin.ucr.decide'] },
  'POST /api/v1/admin/pack-readers': { actions: ['admin.pack_reader.manage'] },
  'POST /api/v1/admin/pack-readers/:userId/remove': { actions: ['admin.pack_reader.manage'] },
  'POST /api/v1/admin/notifications/:id/replay': { actions: ['notifications.repair'] },
  'POST /api/v1/admin/assignments/pm': { actions: ['assign.pm.save'] },
  'POST /api/v1/admin/assignments/retail-ops': {
    actions: ['assign.retail_rep.save', 'assign.opening_team.save'],
  },
  'POST /api/v1/admin/assignments/clusters/:clusterId/store-manager': {
    actions: ['settings.geography.save', 'assign.retail_rep.save'],
  },
  'POST /api/v1/admin/assignments/stores/:storeId/agency': { actions: ['assign.agency.save'] },
  'POST /api/v1/admin/assignments/stores/:storeId/trades/propose': { actions: ['assign.vendor.save'] },
  'POST /api/v1/admin/assignments/stores/:storeId/outside-people': { actions: ['assign.outside.manage'] },
  'POST /api/v1/admin/assignments/stores/:storeId/outside-people/:userId/revoke': {
    actions: ['assign.outside.manage'],
  },
  'POST /api/v1/admin/assignments/city-fm': { actions: ['assign.city_fm.save'] },
  'POST /api/v1/admin/assignments/transfer': { actions: ['assign.departure.transfer'] },
  'POST /api/v1/admin/assignments/reassign-rep': { actions: ['assign.snag_rep.reassign'] },

  // Settings & Geography
  'GET /api/v1/settings': { screens: ['s_settings_home', 's_settings'], requireInternal: true },
  'GET /api/v1/settings/design-rules': { screens: ['s_settings', 's_settings_home', 's_settings_design'] },
  'POST /api/v1/settings/design-rules/proposals': { actions: ['settings.design_rule.propose'] },
  'POST /api/v1/settings/design-rules': { actions: ['settings.design_rule.save'] },
  'POST /api/v1/settings/design-rules/exceptions/:id/approve': { actions: ['settings.design_rule.exc'] },
  'POST /api/v1/settings/hr-legal-memo': { actions: ['settings.hr_memo.upload'] },
  'POST /api/v1/settings/sections/:sectionKey': { actions: ['settings.section.save'] },
  'POST /api/v1/settings/direct/:kindCode': { actions: ['settings.section.save'] },
  'POST /api/v1/settings/lists/:listNo/parse': {
    screens: ['s_settings_home', 's_settings'],
    requireInternal: true,
  },
  'POST /api/v1/settings/lists/:listNo/confirm': {
    screens: ['s_settings_home', 's_settings'],
    requireInternal: true,
  },
  'GET /api/v1/settings/zones': { anyAuthenticated: true },
  'POST /api/v1/settings/zones': { actions: ['settings.geography.save'] },
  'GET /api/v1/settings/cities': { anyAuthenticated: true },
  'GET /api/v1/settings/clusters': { anyAuthenticated: true },
  'POST /api/v1/settings/clusters': { actions: ['settings.geography.save'] },

  // Commercial budget read (DM-W307) & Stakeholder insights (DM-W454)
  'GET /api/v1/stores/:storeId/ch3/budget': {
    screens: ['s_ch3_budget'],
    requireCommercial: true,
  },
  'GET /api/v1/insights/stakeholder': {
    screens: ['s_x_views_insights_stakeholder'],
  },
  'POST /api/v1/assistant/query': { actions: ['assistant.query'] },
};

function normalizeRoutePattern(routePattern: string): string {
  const pathOnly = routePattern.split('?')[0] ?? routePattern;
  return pathOnly.length > 1 && pathOnly.endsWith('/') ? pathOnly.slice(0, -1) : pathOnly;
}

/**
 * Layer 1 route allow-list backed strictly by DB-loaded `identity.allowedActions` & `identity.allowedScreens`
 * (`tvastar.role_policy`, DM-W459). Unknown routes fail closed (`false`).
 */
export function authorizeRoute(
  identity: AccessIdentity,
  method: string,
  routePattern: string,
): boolean {
  const normalizedMethod = method.trim().toUpperCase();
  const normalizedPath = normalizeRoutePattern(routePattern);

  // Retired s_ml_6 list 6 is never permitted (DM-W428)
  if (/^\/api\/v1\/settings\/lists\/6(\/|$)/.test(normalizedPath)) {
    return false;
  }

  const req = ROUTE_POLICY_REQUIREMENTS[`${normalizedMethod} ${normalizedPath}`];
  if (req === undefined) {
    return false;
  }

  if (req.requireInternal === true && identity.isOutside) {
    return false;
  }
  if (req.requireCommercial === true && !identity.commercialAllowed) {
    return false;
  }
  if (req.anyAuthenticated === true) {
    return true;
  }
  if (req.actions !== undefined && req.actions.some((a) => identity.allowedActions.has(a))) {
    return true;
  }
  if (req.screens !== undefined && req.screens.some((s) => identity.allowedScreens.has(s))) {
    return true;
  }
  return false;
}

export function resolveLandingRoute(
  roleCodes: readonly number[],
  policies: ReadonlyMap<number, RolePolicyRecord>,
): string {
  for (const code of roleCodes) {
    const policy = policies.get(code);
    const customLanding = policy?.extraFieldsJson['landing_route'];
    if (typeof customLanding === 'string' && ALLOWLISTED_LANDING_ROUTES.has(customLanding)) {
      return customLanding;
    }
  }
  if (roleCodes.length === 1 && roleCodes[0] === ROLE_CODE.TOOL_ADMIN) {
    return '/admin/users';
  }
  if (
    roleCodes.includes(ROLE_CODE.CFO) ||
    roleCodes.includes(ROLE_CODE.CPO) ||
    roleCodes.includes(ROLE_CODE.CEO) ||
    roleCodes.includes(ROLE_CODE.VP_RETAIL)
  ) {
    return '/reports/progress';
  }
  if (roleCodes.length === 1 && roleCodes[0] === ROLE_CODE.CITY_HEAD) {
    return '/board';
  }
  return '/tasks';
}

interface ToolAdminRow {
  readonly display_name: string;
  readonly email_ci: string;
  readonly phone: string | null;
}

/**
 * Returns ONLY `{ display_name, company_contact }` of the active earliest-granted `tool_admin` (`9020`) (DM-W381).
 */
export async function resolveToolAdminContact(db: Queryable): Promise<ToolAdminContact> {
  const res = await db.query<ToolAdminRow>(
    `SELECT u.display_name, u.email_ci, u.phone
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g ON g.user_id = u.id
     WHERE g.role_code = $1::smallint
       AND g.revoked_at IS NULL
       AND u.active = true
     ORDER BY g.granted_at ASC, u.id ASC
     LIMIT 1`,
    [TOOL_ADMIN_ROLE_CODE],
  );
  const row = res.rows[0];
  if (row === undefined) {
    return {
      display_name: 'Tool Admin',
      company_contact: 'Contact your Tvastar Tool Admin',
    };
  }
  const trimmedPhone = row.phone?.trim() ?? '';
  const companyContact = trimmedPhone !== '' ? `${row.email_ci} · ${trimmedPhone}` : row.email_ci;
  return {
    display_name: row.display_name,
    company_contact: companyContact,
  };
}

function readPositiveIntField(payload: Record<string, unknown> | null | undefined, key: string, fallback: number): number {
  const val = payload?.[key];
  if (typeof val === 'number' && Number.isInteger(val) && val > 0) {
    return val;
  }
  return fallback;
}

/** Loads active session policy limits from `master_version` (`kind_code = 9734`, `sub_key = 'delivery_retries'`, md_52..53). */
export async function loadSessionPolicyLimits(db: Queryable): Promise<SessionPolicyLimits> {
  const res = await db.query<{ payload_json: Record<string, unknown> | null }>(
    `SELECT payload_json
     FROM tvastar.master_version
     WHERE kind_code = 9734
       AND sub_key = 'delivery_retries'
       AND effective_from <= now()
     ORDER BY effective_from DESC, version_no DESC
     LIMIT 1`,
  );
  const payload = res.rows[0]?.payload_json ?? null;
  return {
    staffIdleHours: readPositiveIntField(payload, 'staff_idle_hours', DEFAULT_STAFF_IDLE_HOURS),
    staffMaxDays: readPositiveIntField(payload, 'staff_max_days', DEFAULT_STAFF_MAX_DAYS),
    outsidePhoneTrustedDays: readPositiveIntField(
      payload,
      'outside_session_days',
      DEFAULT_OUTSIDE_TRUSTED_PHONE_DAYS,
    ),
    outsideWebIdleHours: DEFAULT_OUTSIDE_WEB_IDLE_HOURS,
    outsideWebMaxHours: DEFAULT_OUTSIDE_WEB_MAX_HOURS,
  };
}

async function loadCapexCeoThresholdPaise(db: Queryable): Promise<bigint> {
  const res = await db.query<{ payload_json: Record<string, unknown> | null }>(
    `SELECT payload_json
     FROM tvastar.master_version
     WHERE kind_code = 9714
       AND sub_key = ''
       AND effective_from <= now()
     ORDER BY effective_from DESC, version_no DESC
     LIMIT 1`,
  );
  const raw = res.rows[0]?.payload_json?.['capex_ceo_threshold_paise'];
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0) {
    return BigInt(raw);
  }
  if (typeof raw === 'string' && /^[1-9][0-9]*$/.test(raw)) {
    return BigInt(raw);
  }
  return DEFAULT_CAPEX_CEO_THRESHOLD_PAISE;
}

interface UserProfileRow {
  readonly id: string;
  readonly email_ci: string;
  readonly display_name: string;
  readonly is_outside: boolean;
  readonly vendor_company_id: string | null;
  readonly extra_fields_json: Record<string, unknown> | null;
}

interface GrantAliasRow {
  readonly role_code: number | string;
  readonly role_alias: string;
  readonly zone_id: string | null;
  readonly city_id: string | null;
  readonly cluster_id: string | null;
}

export async function resolveAccessIdentity(
  db: Queryable,
  userId: BigIntId,
  sessionMeta: SessionMetaInput,
  options?: LoadRolePoliciesOptions,
): Promise<AccessIdentity> {
  const scope = await resolveUserScope(db, userId, options);
  const policies = await loadRolePolicies(db, options);

  const userRes = await db.query<UserProfileRow>(
    `SELECT
       id::text AS id,
       email_ci,
       display_name,
       is_outside,
       vendor_company_id::text AS vendor_company_id,
       extra_fields_json
     FROM tvastar.app_user
     WHERE id = $1::bigint
       AND active = true`,
    [userId],
  );
  const userRow = userRes.rows[0];
  if (userRow === undefined) {
    throw new AppError('SESSION_REVOKED', 'Your account is no longer active.');
  }

  const grantsRes = await db.query<GrantAliasRow>(
    `SELECT
       g.role_code,
       sc.alias AS role_alias,
       g.zone_id::text AS zone_id,
       g.city_id::text AS city_id,
       g.cluster_id::text AS cluster_id
     FROM tvastar.user_role_grant g
     JOIN tvastar.state_codes sc
       ON sc.code = g.role_code
      AND sc.active = true
     WHERE g.user_id = $1::bigint
       AND g.revoked_at IS NULL
     ORDER BY g.role_code ASC, g.id ASC`,
    [userId],
  );

  const mgrRes = await db.query<{ is_mgr: boolean }>(
    `SELECT EXISTS (
       SELECT 1
       FROM tvastar.app_user
       WHERE reporting_manager_id = $1::bigint
         AND active = true
     ) AS is_mgr`,
    [userId],
  );

  const roleGrants: ActiveRoleGrantDto[] = grantsRes.rows.map((r) => ({
    role_code: Number(r.role_code),
    role_alias: r.role_alias,
    zone_id: r.zone_id,
    city_id: r.city_id,
    cluster_id: r.cluster_id,
  }));

  const landingRoute = resolveLandingRoute(scope.roleCodes, policies);

  return {
    userId: scope.userId,
    sessionId: sessionMeta.sessionId,
    emailCi: userRow.email_ci,
    displayName: userRow.display_name,
    isOutside: scope.isOutside,
    vendorCompanyId: scope.vendorCompanyId,
    extraFieldsJson: Object.freeze({ ...(userRow.extra_fields_json ?? {}) }),
    roles: scope.roleCodes,
    roleCodes: scope.roleCodes,
    roleGrants,
    zoneIds: scope.zoneIds,
    cityIds: scope.cityIds,
    clusterIds: scope.clusterIds,
    storeAssignments: scope.storeAssignments,
    storeIds: scope.storeIds,
    oooStoreIds: scope.oooStoreIds,
    scopeAll: scope.scopeAll,
    commercialAllowed: scope.commercialAllowed,
    settingsKeeper: scope.settingsKeeper,
    allowedScreens: new Set(scope.allowedScreens),
    allowedActions: new Set(scope.allowedActions),
    isReportingManager: Boolean(mgrRes.rows[0]?.is_mgr),
    reauthAtUtc: sessionMeta.reauthAtUtc,
    expiresAtUtc: sessionMeta.expiresAtUtc,
    idleExpiresAtUtc: sessionMeta.idleExpiresAtUtc,
    trustedUntilUtc: sessionMeta.trustedUntilUtc,
    sessionKindCode: sessionMeta.sessionKindCode,
    clientKindCode: sessionMeta.clientKindCode,
    landingRoute,
  };
}

export function toAuthUserPresentation(identity: AccessIdentity): AuthUserPresentation {
  return {
    id: identity.userId,
    email_ci: identity.emailCi,
    display_name: identity.displayName,
    is_outside: identity.isOutside,
    vendor_company_id: identity.vendorCompanyId,
    extra_fields_json: { ...identity.extraFieldsJson },
    roles: identity.roleGrants,
    effective_permissions: {
      scope_all: identity.scopeAll,
      commercial_allowed: identity.commercialAllowed,
      settings_keeper: identity.settingsKeeper,
      allowed_screens: [...identity.allowedScreens].sort(),
      allowed_actions: [...identity.allowedActions].sort(),
    },
  };
}

async function checkStoreScope(
  tx: Queryable,
  identity: AccessIdentity,
  storeId: BigIntId,
): Promise<{ readonly inScope: boolean; readonly viaOoo: boolean }> {
  if (identity.scopeAll) {
    return { inScope: true, viaOoo: false };
  }
  const directStoreHit =
    identity.storeIds.includes(storeId) && !identity.oooStoreIds.includes(storeId);
  if (directStoreHit) {
    return { inScope: true, viaOoo: false };
  }
  if (identity.cityIds.length > 0 || identity.zoneIds.length > 0 || identity.clusterIds.length > 0) {
    const storeRes = await tx.query<{ city_id: string; cluster_id: string | null }>(
      `SELECT city_id::text AS city_id, cluster_id::text AS cluster_id
       FROM tvastar.store
       WHERE id = $1::bigint`,
      [storeId],
    );
    const row = storeRes.rows[0];
    if (row !== undefined) {
      if (identity.cityIds.includes(row.city_id)) {
        return { inScope: true, viaOoo: false };
      }
      if (row.cluster_id !== null && identity.clusterIds.includes(row.cluster_id)) {
        return { inScope: true, viaOoo: false };
      }
    }
  }
  if (identity.oooStoreIds.includes(storeId)) {
    return { inScope: true, viaOoo: true };
  }
  return { inScope: false, viaOoo: false };
}

/**
 * Layer 2 canonical authorization check (runs inside `withRlsTx`, 13-auth §7.3–§8.2).
 * Reads active permissions dynamically from `identity` (loaded from DB `tvastar.role_policy`).
 */
export async function assertAuthorized(
  tx: Queryable,
  identity: AccessIdentity,
  action: string,
  target: AuthTarget = {},
): Promise<AuthorizationReceipt> {
  const nowMs = (target.nowUtc ?? new Date()).getTime();

  // 1. Fresh sign-in gate (15m window, DM-W47, 13-auth §5.3)
  if (target.requireFreshReauth === true || FRESH_REAUTH_ACTIONS.has(action)) {
    assertFreshReauth(identity.reauthAtUtc, nowMs);
  }

  // 2. Internal-only & commercial & settings-keeper gates (DM-W77, DM-W307, DM-W459)
  if (target.requireInternal === true && identity.isOutside) {
    throw new AppError('FORBIDDEN_ROLE', 'This action is restricted to internal company staff.');
  }
  if (target.requireSettingsKeeper === true && !identity.settingsKeeper) {
    throw new AppError('FORBIDDEN_ROLE', 'This action requires a Settings keeper role.');
  }
  if (target.requireCommercial === true) {
    const ownVendorOk =
      target.allowOwnVendorCommercial === true &&
      identity.isOutside &&
      identity.roleCodes.includes(ROLE_CODE.BUILD_VENDOR) &&
      !identity.roleCodes.includes(ROLE_CODE.DESIGN_AGENCY) &&
      identity.vendorCompanyId !== null &&
      target.vendorCompanyId !== undefined &&
      target.vendorCompanyId !== null &&
      target.vendorCompanyId === identity.vendorCompanyId;
    if (!identity.commercialAllowed && !ownVendorOk) {
      throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not permit commercial access.');
    }
  }

  // 3. DB role_policy action permission check (DM-W459)
  if (!identity.allowedActions.has(action)) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }

  // 4. Reporting-manager check on UCR creation (DM-W379)
  if (action === 'admin.ucr.create' && !identity.isReportingManager) {
    throw new AppError('FORBIDDEN_ROLE', 'Only reporting managers may submit user change requests.');
  }

  // 5. Conditional TDD CFO risk gate (DM-W439) & Capex CPO/CEO split (DM-W140)
  if (
    action === 'ch1.tdd_c.decide' &&
    identity.roleCodes.length === 1 &&
    identity.roleCodes[0] === ROLE_CODE.CFO &&
    target.hasTddRisk !== true
  ) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'CFO approval on TDD Part C applies only when a TDD risk is flagged.',
    );
  }

  if (
    (action === 'ch3.est.capex_decide' || action === 'ch7.mod.cost_decide') &&
    target.estimateAmountPaise !== undefined
  ) {
    const thresholdPaise = await loadCapexCeoThresholdPaise(tx);
    const needsCeo = target.estimateAmountPaise >= thresholdPaise;
    const hasCpo = identity.roleCodes.includes(ROLE_CODE.CPO);
    const hasCeo = identity.roleCodes.includes(ROLE_CODE.CEO);
    if (needsCeo && !hasCeo) {
      throw new AppError(
        'FORBIDDEN_ROLE',
        'Estimates at or above the CEO capex threshold require CEO approval.',
      );
    }
    if (!needsCeo && !hasCpo) {
      throw new AppError(
        'FORBIDDEN_ROLE',
        'Estimates below the CEO capex threshold require VP of Projects (CPO) approval.',
      );
    }
  }

  // 6. Geography, store, cluster, and vendor scope checks (DM-W460, 13-auth §7.1)
  const scopeError = (msg: string): AppError =>
    target.isRead === true
      ? new AppError('NOT_FOUND', 'Record not found.')
      : new AppError('FORBIDDEN_SCOPE', msg);

  if (target.zoneId !== undefined && !identity.scopeAll && !identity.zoneIds.includes(target.zoneId)) {
    throw scopeError('Target zone is outside your assigned scope.');
  }
  if (target.cityId !== undefined && !identity.scopeAll && !identity.cityIds.includes(target.cityId)) {
    throw scopeError('Target city is outside your assigned scope.');
  }
  if (target.clusterId !== undefined && !identity.scopeAll && !identity.clusterIds.includes(target.clusterId)) {
    const clRes = await tx.query<{ city_id: string }>(
      'SELECT city_id::text AS city_id FROM tvastar.cluster WHERE id = $1::bigint',
      [target.clusterId],
    );
    const clCityId = clRes.rows[0]?.city_id;
    if (clCityId === undefined || !identity.cityIds.includes(clCityId)) {
      throw scopeError('Target cluster is outside your assigned scope.');
    }
  }

  let basis: AuthBasis = 'direct';
  let onBehalfOfUserId: BigIntId | null = null;

  if (target.storeId !== undefined) {
    const storeCheck = await checkStoreScope(tx, identity, target.storeId);
    if (!storeCheck.inScope) {
      throw scopeError('Target store is outside your assigned scope.');
    }
    if (storeCheck.viaOoo) {
      basis = 'ooo_manager';
    }
  }

  if (identity.isOutside) {
    if (
      target.allowOwnVendorCommercial === true &&
      (target.vendorCompanyId === undefined ||
        target.vendorCompanyId === null ||
        identity.vendorCompanyId === null ||
        identity.vendorCompanyId !== target.vendorCompanyId)
    ) {
      throw scopeError('Target vendor company is outside your assigned scope.');
    }
    if (
      target.vendorCompanyId !== undefined &&
      identity.vendorCompanyId !== target.vendorCompanyId
    ) {
      throw scopeError('Target vendor company is outside your assigned scope.');
    }
    if (target.storeId !== undefined && target.poTypeCode !== undefined) {
      const storeRows = identity.storeAssignments.filter((a) => a.storeId === target.storeId);
      const hasPackageMatch = storeRows.some(
        (a) => a.poTypeCode === null || a.poTypeCode === target.poTypeCode,
      );
      if (storeRows.length > 0 && !hasPackageMatch) {
        throw scopeError('Target trade package is outside your assigned store scope.');
      }
    }
  }

  // 7. OOO separation of duties inside an approval cycle (G-x_shell-02, 13-auth §8.1.5)
  if (basis === 'ooo_manager' && target.approvalCycleId !== undefined) {
    const dupTurnRes = await tx.query<{ id: string }>(
      `SELECT id::text AS id
       FROM tvastar.approval_turn
       WHERE approval_cycle_id = $1::bigint
         AND (assigned_user_id = $2::bigint OR decided_by = $2::bigint)
         AND ($3::bigint IS NULL OR id <> $3::bigint)
       LIMIT 1`,
      [target.approvalCycleId, identity.userId, target.approvalTurnId ?? null],
    );
    if (dupTurnRes.rows.length > 0) {
      throw new AppError(
        'GUARD_FAILED',
        'One person cannot satisfy two independent approval turns in the same cycle via out-of-office routing.',
        {
          details: {
            blocked_by: {
              guard_key: 'ooo_separation_of_duties',
              subject_table: 'approval_cycle',
              subject_id: target.approvalCycleId,
              holder_role_code: null,
              holder_role_alias: null,
              holder_name: null,
            },
          },
        },
      );
    }
  }

  // 8. 30-day FM visit delegation check for Store Manager (DM-W16, 13-auth §8.2)
  if (
    (action === 'ch7.visit.execute' || action === 'ch7.visit.decline') &&
    target.storeId !== undefined &&
    identity.roleCodes.includes(ROLE_CODE.STORE_MANAGER) &&
    !identity.roleCodes.includes(ROLE_CODE.CITY_FM)
  ) {
    const delRes = await tx.query<{ city_fm_user_id: string }>(
      `SELECT city_fm_user_id::text AS city_fm_user_id
       FROM tvastar.fm_visit_delegation
       WHERE store_id = $1::bigint
         AND store_mgr_user_id = $2::bigint
         AND revoked_at IS NULL
         AND (
           scope_code = 9594
           OR (scope_code = 9593 AND $3::bigint IS NOT NULL AND fm_visit_id = $3::bigint)
         )
       ORDER BY granted_at DESC
       LIMIT 1`,
      [target.storeId, identity.userId, target.visitId ?? null],
    );
    const delegation = delRes.rows[0];
    if (delegation === undefined) {
      throw new AppError(
        'FORBIDDEN_SCOPE',
        'This 30-day FM visit is not currently delegated to you by the assigned City FM.',
      );
    }
    basis = 'visit_delegate';
    onBehalfOfUserId = delegation.city_fm_user_id;
  }

  // Resolve matched role code from live DB role_policy rows
  const policies = await loadRolePolicies(tx);
  const matchedRoleCode =
    identity.roleCodes.find((code) => policies.get(code)?.allowedActions.includes(action)) ??
    identity.roleCodes[0] ??
    0;

  return {
    actorUserId: identity.userId,
    onBehalfOfUserId,
    matchedRoleCode,
    basis,
  };
}
