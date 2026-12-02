// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
export {
  ISOLATED_TEST_DB_PATTERN,
  UnsafeDatabaseError,
  assertIsolatedDatabase,
  enforceDatabaseSafetyIfRequired,
  extractDatabaseName,
  requiresIsolatedDatabase,
  type DatabaseSafetyEnv,
} from './database-safety.js';

export {
  SCHEMA_BEHIND_EXIT_CODE,
  SchemaBehindError,
  assertSchemaVersion,
  createDbPool,
  resolvePgSslConfig,
  type AssertSchemaVersionOptions,
  type DbPoolConfig,
  type DbPoolEnv,
  type PgSslMode,
  type PoolLike,
  type Queryable,
  type SchemaBehindLogPayload,
} from './pool.js';

export {
  ROLE_SCOPE_KIND_CODE,
  SYSTEM_WORKER_ROLE_CODE,
  TOOL_ADMIN_ROLE_CODE,
  UserScopeError,
  getRolePolicy,
  invalidateRolePolicyCache,
  loadRolePolicies,
  resolveUserScope,
  withRlsTx,
  withWorkerTx,
  type BigIntId,
  type LoadRolePoliciesOptions,
  type RlsScopeContext,
  type RolePolicyRecord,
  type RoleScopeKindCode,
  type StoreAssignmentScope,
  type UserScopeContext,
  type UserScopeErrorCode,
  type WorkerTxOptions,
} from './rls.js';

export {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  ActorMissingError,
  AuditDeltaError,
  DELTA_KEY_ALLOWLIST,
  PiiValue,
  pii,
  recordAuditEvent,
  refuseAuditMutation,
  serializeAuditDelta,
  type AllowedDeltaKey,
  type AuditDelta,
  type AuditDeltaValue,
  type AuditOriginCode,
  type RecordAuditEventInput,
} from './audit-log.js';

export {
  StateTransitionError,
  executeStateTransition,
  lookupStateTransition,
  type ExecuteStateTransitionInput,
  type ExecuteStateTransitionResult,
  type GuardResult,
  type StateTransitionErrorCode,
  type StateTransitionErrorOptions,
  type StateTransitionRow,
  type TransitionGuardContext,
  type TransitionGuardFn,
  type TransitionProjectionFn,
} from './transitions.js';

export {
  sendTransactionalMail,
  type TransactionalMailInput,
  type TransactionalMailResult,
} from './mail.js';

export {
  fetchhrms_providerEmployeeSnapshot,
  maphrms_providerRowsToTvastarRoster,
  pullAndSynchrms_providerToDb,
  resolveCanonicalCityCode,
  synchrms_providerRosterToDb,
  type hrms_providerCredentials,
  type hrms_providerRawRow,
  type hrms_providerSyncSummary,
  type MappedGrantSpec,
  type MappedTvastarPerson,
  type UnprovisionedPersonalEmailRow,
} from './hrms_provider-sync.js';

export { seedCpoPhase2Masters, type CpoSeedSummary } from './cpo-seed.js';
