// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
import type { Queryable } from './pool.js';
import type { BigIntId } from './rls.js';

export const AUDIT_ORIGIN_CODE = {
  api: 9901,
  worker: 9902,
  import_script: 9903,
} as const;

export type AuditOriginCode = (typeof AUDIT_ORIGIN_CODE)[keyof typeof AUDIT_ORIGIN_CODE];

export const AUDIT_EVENT_TYPE_STATE_CHANGE = 9911 as const;

export const DELTA_KEY_ALLOWLIST = [
  'before',
  'after',
  'query_scope',
  'row_count',
  'format',
  'corrects_event_id',
  'reason_code',
  'meta',
] as const;

export type AllowedDeltaKey = (typeof DELTA_KEY_ALLOWLIST)[number];

const ALLOWED_TOP_LEVEL_KEYS = new Set<string>(DELTA_KEY_ALLOWLIST);

const FORBIDDEN_EXACT_KEYS = new Set<string>(['extra_fields_json', 'extra_fields']);
const FORBIDDEN_KEY_SEGMENTS = new Set<string>([
  'name',
  'names',
  'email',
  'emails',
  'phone',
  'phones',
  'mobile',
  'mobiles',
  'contact',
  'contacts',
  'address',
  'addresses',
  'note',
  'notes',
  'text',
  'comment',
  'comments',
  'reason',
  'reasons',
  'gstin',
  'pan',
  'otp',
  'otps',
  'token',
  'tokens',
  'password',
  'passwords',
  'secret',
  'secrets',
]);

// Only commercial domain tables may log integer minor-unit *_paise / *_bps / *_bp keys (E3, DM-W307).
const COMMERCIAL_SUBJECT_TABLES = new Set<string>([
  'rate_contract_version',
  'rate_contract_line',
  'store_boq_line_commercial',
  'store_estimate',
  'uploaded_po_commercial',
  'uploaded_po_line',
  'po_advance_pi',
  'po_site_instruction_commercial',
  'design_deviation_commercial',
  'finance_tracker_handoff',
  'final_bill',
  'final_bill_line',
  'payment_record',
  'retention_record',
  'asset_modification_estimate',
  'unmet_condition_estimate',
  'cpo_repair_rate_card_row',
  'cpo_issue_cost',
]);

const CUSTOM_INSPECT_SYMBOL = Symbol.for('nodejs.util.inspect.custom');

export class PiiValue<T> {
  readonly #value: T;

  constructor(value: T) {
    this.#value = value;
  }

  get isPresent(): boolean {
    return this.#value !== null && this.#value !== undefined;
  }

  toJSON(): '[REDACTED]' {
    return '[REDACTED]';
  }

  toString(): '[REDACTED]' {
    return '[REDACTED]';
  }

  [CUSTOM_INSPECT_SYMBOL](): '[REDACTED]' {
    return '[REDACTED]';
  }
}

export function pii<T>(value: T): PiiValue<T> {
  return new PiiValue(value);
}

export type AuditDeltaValue =
  | null
  | boolean
  | number
  | bigint
  | string
  | Date
  | PiiValue<unknown>
  | readonly AuditDeltaValue[]
  | { readonly [key: string]: AuditDeltaValue | undefined };

export type AuditDelta = Partial<Readonly<Record<AllowedDeltaKey, AuditDeltaValue>>> &
  Readonly<Record<string, AuditDeltaValue | undefined>>;

export class ActorMissingError extends Error {
  readonly code = 'ACTOR_MISSING' as const;

  constructor(
    message = 'ActorMissingError: API audit events (origin_code=9901) require a non-null actorUserId',
  ) {
    super(message);
    this.name = 'ActorMissingError';
  }
}

export class AuditDeltaError extends Error {
  readonly code = 'INVALID_AUDIT_DELTA' as const;

  constructor(message: string) {
    super(message);
    this.name = 'AuditDeltaError';
  }
}

function isForbiddenNestedKey(key: string): boolean {
  const normalized = key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .trim()
    .toLowerCase();

  if (FORBIDDEN_EXACT_KEYS.has(normalized)) {
    return true;
  }

  const segments = normalized.split(/[^a-z0-9]+/).filter((part) => part.length > 0);
  return segments.some((segment) => FORBIDDEN_KEY_SEGMENTS.has(segment));
}

function isMoneyOrBpsKey(key: string): boolean {
  const normalized = key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .trim()
    .toLowerCase();
  return (
    normalized === 'paise' ||
    normalized.endsWith('_paise') ||
    normalized.endsWith('_bps') ||
    normalized.endsWith('_bp')
  );
}

function sanitizeDeltaValue(
  value: unknown,
  path: string,
  seen: WeakSet<object>,
  subjectTable?: string,
): unknown {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof PiiValue) {
    return value.toJSON();
  }

  if (typeof value === 'boolean' || typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new AuditDeltaError(`audit-log refusal: non-finite number at "${path}"`);
    }
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new AuditDeltaError(`audit-log refusal: invalid Date at "${path}"`);
    }
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    if (seen.has(value)) {
      throw new AuditDeltaError(`audit-log refusal: circular reference at "${path}"`);
    }
    seen.add(value);
    const out = value.map((item, idx) =>
      sanitizeDeltaValue(item, `${path}[${idx}]`, seen, subjectTable),
    );
    seen.delete(value);
    return out;
  }

  if (typeof value === 'object') {
    if (seen.has(value)) {
      throw new AuditDeltaError(`audit-log refusal: circular reference at "${path}"`);
    }
    seen.add(value);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) {
        continue;
      }
      // Allow explicit PiiValue redaction wrapper; hard-reject raw PII/free-text/extra-fields keys (E19)
      if (!(v instanceof PiiValue) && isForbiddenNestedKey(k)) {
        throw new AuditDeltaError(
          `audit-log refusal: forbidden PII/free-text/secret/extra-fields key "${k}" at "${path}.${k}" (E19)`,
        );
      }
      if (isMoneyOrBpsKey(k)) {
        if (subjectTable !== undefined && !COMMERCIAL_SUBJECT_TABLES.has(subjectTable)) {
          throw new AuditDeltaError(
            `audit-log refusal: commercial money/bps key "${k}" is forbidden on non-commercial subject_table "${subjectTable}" (DM-W307)`,
          );
        }
        if (typeof v === 'number' && !Number.isInteger(v)) {
          throw new AuditDeltaError(
            `audit-log refusal: non-integer money/bps number at "${path}.${k}" (E3)`,
          );
        }
      }
      out[k] = sanitizeDeltaValue(v, `${path}.${k}`, seen, subjectTable);
    }
    seen.delete(value);
    return out;
  }

  throw new AuditDeltaError(
    `audit-log refusal: unsupported value type "${typeof value}" at "${path}"`,
  );
}

export function serializeAuditDelta(delta: AuditDelta, subjectTable?: string): string {
  if (delta === null || typeof delta !== 'object' || Array.isArray(delta)) {
    throw new AuditDeltaError('audit-log refusal: delta must be a plain object');
  }

  const seen = new WeakSet<object>();
  seen.add(delta);

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(delta)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) {
      throw new AuditDeltaError(
        `audit-log refusal: top-level delta key "${key}" is not in the allowlist (${DELTA_KEY_ALLOWLIST.join(', ')})`,
      );
    }
    if (value === undefined) {
      continue;
    }
    if (key === 'reason_code' && typeof value === 'string' && /\s|@/.test(value)) {
      throw new AuditDeltaError(
        'audit-log refusal: reason_code must be a machine token without whitespace or email characters (E19)',
      );
    }
    sanitized[key] = sanitizeDeltaValue(value, key, seen, subjectTable);
  }

  return JSON.stringify(sanitized);
}

export interface RecordAuditEventInput {
  readonly schemaVersion?: number;
  readonly storeId?: BigIntId | bigint | null;
  readonly actorUserId?: BigIntId | bigint | null;
  readonly originCode: number;
  readonly eventTypeCode: number;
  readonly subjectTable: string;
  readonly subjectId: string | bigint;
  readonly fromCode?: number | null;
  readonly toCode?: number | null;
  readonly delta?: AuditDelta;
  readonly effectiveAt?: Date | string;
  readonly recordedAt?: Date | string | null;
}

function normalizeNullableBigInt(
  value: BigIntId | bigint | null | undefined,
  label: string,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const str = typeof value === 'bigint' ? value.toString() : value.trim();
  if (!/^[1-9]\d*$/.test(str)) {
    throw new Error(`Invalid bigint value for ${label}: "${str}"`);
  }
  return str;
}

function toUtcIsoString(value: Date | string, label: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp for ${label}`);
  }
  return date.toISOString();
}

export async function recordAuditEvent(
  client: Queryable,
  input: RecordAuditEventInput,
): Promise<string> {
  const schemaVersion = input.schemaVersion ?? 1;
  if (!Number.isInteger(schemaVersion) || schemaVersion < 1) {
    throw new Error(`Invalid audit_event.schema_version: ${schemaVersion}`);
  }

  if (!Number.isInteger(input.originCode) || input.originCode < 9901 || input.originCode > 9909) {
    throw new Error(`Invalid audit_event.origin_code: ${input.originCode} (expected 9901..9909)`);
  }

  if (
    !Number.isInteger(input.eventTypeCode) ||
    input.eventTypeCode < 9910 ||
    input.eventTypeCode > 9999
  ) {
    throw new Error(
      `Invalid audit_event.event_type_code: ${input.eventTypeCode} (expected 9910..9999)`,
    );
  }

  const actorUserId = normalizeNullableBigInt(input.actorUserId, 'actorUserId');
  if (input.originCode === AUDIT_ORIGIN_CODE.api && actorUserId === null) {
    throw new ActorMissingError();
  }

  const storeId = normalizeNullableBigInt(input.storeId, 'storeId');

  const subjectTable = input.subjectTable.trim();
  if (subjectTable === '') {
    throw new Error('audit_event.subject_table must be non-empty');
  }

  const subjectId =
    typeof input.subjectId === 'bigint' ? input.subjectId.toString() : input.subjectId.trim();
  if (subjectId === '') {
    throw new Error('audit_event.subject_id must be non-empty');
  }

  const fromCode = input.fromCode ?? null;
  if (
    fromCode !== null &&
    (!Number.isInteger(fromCode) || (fromCode !== 0 && (fromCode < 1000 || fromCode > 9999)))
  ) {
    throw new Error(`Invalid audit_event.from_code: ${fromCode}`);
  }

  const toCode = input.toCode ?? null;
  if (toCode !== null && (!Number.isInteger(toCode) || toCode < 1000 || toCode > 9999)) {
    throw new Error(`Invalid audit_event.to_code: ${toCode}`);
  }

  const deltaJson = serializeAuditDelta(input.delta ?? {}, subjectTable);
  const effectiveAtIso = toUtcIsoString(input.effectiveAt ?? new Date(), 'effectiveAt');
  const recordedAtIso =
    input.recordedAt === undefined || input.recordedAt === null
      ? null
      : toUtcIsoString(input.recordedAt, 'recordedAt');

  const result = await client.query<{ id: string }>(
    `INSERT INTO tvastar.audit_event (
       schema_version,
       store_id,
       actor_user_id,
       origin_code,
       event_type_code,
       subject_table,
       subject_id,
       from_code,
       to_code,
       delta_json,
       effective_at,
       recorded_at
     )
     VALUES (
       $1::smallint,
       $2::bigint,
       $3::bigint,
       $4::smallint,
       $5::smallint,
       $6::text,
       $7::text,
       $8::smallint,
       $9::smallint,
       $10::jsonb,
       $11::timestamptz,
       COALESCE($12::timestamptz, now())
     )
     RETURNING id::text AS id`,
    [
      schemaVersion,
      storeId,
      actorUserId,
      input.originCode,
      input.eventTypeCode,
      subjectTable,
      subjectId,
      fromCode,
      toCode,
      deltaJson,
      effectiveAtIso,
      recordedAtIso,
    ],
  );

  const insertedId = result.rows[0]?.id;
  if (!insertedId) {
    throw new Error('audit_event INSERT returned no id');
  }

  return insertedId;
}

export function refuseAuditMutation(operation: 'update' | 'delete'): never {
  throw new Error(
    operation === 'update'
      ? 'Update refused: tvastar.audit_event is append-only (E5).'
      : 'Delete refused: tvastar.audit_event is append-only (E5).',
  );
}
