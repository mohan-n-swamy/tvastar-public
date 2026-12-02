// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0E)
import {
  evaluateTransitionGuard,
  isRetiredCode,
  type GuardContext as CoreGuardContext,
} from '@tvastar/core';
import {
  AUDIT_EVENT_TYPE_STATE_CHANGE,
  AUDIT_ORIGIN_CODE,
  type AuditDelta,
  recordAuditEvent,
} from './audit-log.js';
import type { Queryable } from './pool.js';
import type { BigIntId } from './rls.js';

export type StateTransitionErrorCode =
  | 'ILLEGAL_TRANSITION'
  | 'FORBIDDEN_ROLE'
  | 'GUARD_FAILED'
  | 'CAMERA_PROOF_REQUIRED'
  | 'RETIRED_CODE';

export interface StateTransitionErrorOptions {
  readonly fromCode: number;
  readonly toCode: number;
  readonly guardKey?: string | null;
  readonly reason?: string;
  readonly cause?: unknown;
}

export class StateTransitionError extends Error {
  readonly code: StateTransitionErrorCode;
  readonly httpStatus: 403 | 409 | 422;
  readonly fromCode: number;
  readonly toCode: number;
  readonly guardKey: string | null;
  readonly reason: string | undefined;

  constructor(
    code: StateTransitionErrorCode,
    httpStatus: 403 | 409 | 422,
    message: string,
    opts: StateTransitionErrorOptions,
  ) {
    super(message, opts.cause !== undefined ? { cause: opts.cause } : undefined);
    this.name = 'StateTransitionError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.fromCode = opts.fromCode;
    this.toCode = opts.toCode;
    this.guardKey = opts.guardKey ?? null;
    this.reason = opts.reason;
  }
}

export interface StateTransitionRow {
  readonly fromCode: number;
  readonly toCode: number;
  readonly guardKey: string | null;
  readonly allowedRoleCodes: readonly number[];
}

export type GuardResult =
  | boolean
  | void
  | { readonly ok: true }
  | { readonly ok: false; readonly reason?: string };

export interface TransitionGuardContext {
  readonly client: Queryable;
  readonly fromCode: number;
  readonly toCode: number;
  readonly guardKey: string | null;
  readonly allowedRoleCodes: readonly number[];
  readonly matchedRoleCodes: readonly number[];
}

export type TransitionGuardFn = (
  context: TransitionGuardContext,
) => GuardResult | Promise<GuardResult>;

export type TransitionProjectionFn<TProjection> = (
  context: TransitionGuardContext,
) => TProjection | Promise<TProjection>;

export interface ExecuteStateTransitionInput<TProjection = undefined> {
  readonly fromCode: number;
  readonly toCode: number;
  readonly roleCodes: readonly number[];
  readonly subjectTable: string;
  readonly subjectId: string | bigint;
  readonly storeId?: BigIntId | bigint | null;
  readonly actorUserId?: BigIntId | bigint | null;
  readonly originCode?: number;
  readonly eventTypeCode?: number;
  readonly delta?: AuditDelta;
  readonly effectiveAt?: Date | string;
  readonly recordedAt?: Date | string | null;
  readonly guardFn?: TransitionGuardFn;
  readonly guardContext?: Omit<CoreGuardContext, 'fromCode' | 'toCode' | 'actorRoleCodes'>;
  readonly requireGuardWhenDefined?: boolean;
  readonly applyProjection?: TransitionProjectionFn<TProjection>;
}

export interface ExecuteStateTransitionResult<TProjection = undefined> {
  readonly fromCode: number;
  readonly toCode: number;
  readonly guardKey: string | null;
  readonly allowedRoleCodes: readonly number[];
  readonly matchedRoleCodes: readonly number[];
  readonly auditEventId: string;
  readonly projection: TProjection;
}

interface StateTransitionDbRow {
  readonly from_code: number | string;
  readonly to_code: number | string;
  readonly guard_key: string | null;
  readonly allowed_role_codes: readonly (number | string)[];
  readonly to_active: boolean;
}

export async function lookupStateTransition(
  client: Queryable,
  fromCode: number,
  toCode: number,
): Promise<(StateTransitionRow & { readonly toActive: boolean }) | null> {
  const result = await client.query<StateTransitionDbRow>(
    `SELECT
       st.from_code,
       st.to_code,
       st.guard_key,
       st.allowed_role_codes,
       COALESCE(sc.active, true) AS to_active
     FROM tvastar.state_transition st
     LEFT JOIN tvastar.state_codes sc ON sc.code = st.to_code
     WHERE st.from_code = $1::smallint
       AND st.to_code = $2::smallint`,
    [fromCode, toCode],
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    fromCode: Number(row.from_code),
    toCode: Number(row.to_code),
    guardKey: row.guard_key,
    allowedRoleCodes: row.allowed_role_codes.map(Number),
    toActive: Boolean(row.to_active),
  };
}

export async function executeStateTransition<TProjection = undefined>(
  client: Queryable,
  input: ExecuteStateTransitionInput<TProjection>,
): Promise<ExecuteStateTransitionResult<TProjection>> {
  if (isRetiredCode(input.toCode)) {
    throw new StateTransitionError(
      'RETIRED_CODE',
      422,
      `RETIRED_CODE: state code ${input.toCode} is retired and cannot be transitioned into (E1)`,
      {
        fromCode: input.fromCode,
        toCode: input.toCode,
        guardKey: null,
        reason: 'RETIRED_CODE',
      },
    );
  }

  const transition = await lookupStateTransition(client, input.fromCode, input.toCode);
  if (!transition) {
    throw new StateTransitionError(
      'ILLEGAL_TRANSITION',
      409,
      `ILLEGAL_TRANSITION: move ${input.fromCode} -> ${input.toCode} is not defined in tvastar.state_transition`,
      {
        fromCode: input.fromCode,
        toCode: input.toCode,
        guardKey: null,
      },
    );
  }

  if (!transition.toActive) {
    throw new StateTransitionError(
      'RETIRED_CODE',
      422,
      `RETIRED_CODE: target state code ${input.toCode} is inactive in tvastar.state_codes`,
      {
        fromCode: input.fromCode,
        toCode: input.toCode,
        guardKey: transition.guardKey,
        reason: 'RETIRED_CODE',
      },
    );
  }

  const allowedSet = new Set<number>(transition.allowedRoleCodes);
  const matchedSet = new Set<number>();
  for (const roleCode of input.roleCodes) {
    if (allowedSet.has(roleCode)) {
      matchedSet.add(roleCode);
    }
  }
  const matchedRoleCodes = [...matchedSet].sort((a, b) => a - b);

  if (matchedRoleCodes.length === 0) {
    throw new StateTransitionError(
      'FORBIDDEN_ROLE',
      403,
      `FORBIDDEN_ROLE: none of caller roles [${input.roleCodes.join(', ')}] are permitted for transition ${input.fromCode} -> ${input.toCode} (allowed: [${transition.allowedRoleCodes.join(', ')}])`,
      {
        fromCode: input.fromCode,
        toCode: input.toCode,
        guardKey: transition.guardKey,
      },
    );
  }

  const guardContext: TransitionGuardContext = {
    client,
    fromCode: transition.fromCode,
    toCode: transition.toCode,
    guardKey: transition.guardKey,
    allowedRoleCodes: transition.allowedRoleCodes,
    matchedRoleCodes,
  };

  // Fail-closed by default (E12, A1, 16-api §10): when guard_key is non-null, evaluate either
  // caller-supplied guardFn OR @tvastar/core's deterministic evaluateTransitionGuard.
  const requireGuard = input.requireGuardWhenDefined !== false;
  if (transition.guardKey !== null && !input.guardFn && requireGuard) {
    const coreVerdict = evaluateTransitionGuard(transition.guardKey, {
      fromCode: transition.fromCode,
      toCode: transition.toCode,
      actorRoleCodes: matchedRoleCodes,
      actorUserId: input.actorUserId !== null && input.actorUserId !== undefined ? String(input.actorUserId) : null,
      ...input.guardContext,
    });
    if (!coreVerdict.allowed) {
      const mappedCode: StateTransitionErrorCode =
        coreVerdict.code === 'FORBIDDEN_ROLE'
          ? 'FORBIDDEN_ROLE'
          : coreVerdict.code === 'CAMERA_PROOF_REQUIRED'
            ? 'CAMERA_PROOF_REQUIRED'
            : coreVerdict.code === 'RETIRED_CODE'
              ? 'RETIRED_CODE'
              : 'GUARD_FAILED';
      const mappedStatus: 403 | 409 | 422 =
        mappedCode === 'FORBIDDEN_ROLE'
          ? 403
          : mappedCode === 'CAMERA_PROOF_REQUIRED' || mappedCode === 'RETIRED_CODE'
            ? 422
            : 409;
      throw new StateTransitionError(mappedCode, mappedStatus, coreVerdict.message, {
        fromCode: input.fromCode,
        toCode: input.toCode,
        guardKey: transition.guardKey,
        reason: coreVerdict.reason,
      });
    }
  }

  if (input.guardFn) {
    let outcome: GuardResult;
    try {
      outcome = await input.guardFn(guardContext);
    } catch (err) {
      if (err instanceof StateTransitionError) {
        throw err;
      }
      const reason = err instanceof Error ? err.message : String(err);
      throw new StateTransitionError(
        'GUARD_FAILED',
        409,
        `GUARD_FAILED: deterministic guard "${transition.guardKey ?? 'inline'}" failed for ${input.fromCode} -> ${input.toCode}: ${reason}`,
        {
          fromCode: input.fromCode,
          toCode: input.toCode,
          guardKey: transition.guardKey,
          reason,
          cause: err,
        },
      );
    }

    if (outcome === false) {
      throw new StateTransitionError(
        'GUARD_FAILED',
        409,
        `GUARD_FAILED: deterministic guard "${transition.guardKey ?? 'inline'}" returned false for ${input.fromCode} -> ${input.toCode}`,
        {
          fromCode: input.fromCode,
          toCode: input.toCode,
          guardKey: transition.guardKey,
        },
      );
    }

    if (typeof outcome === 'object' && outcome !== null && outcome.ok === false) {
      throw new StateTransitionError(
        'GUARD_FAILED',
        409,
        `GUARD_FAILED: deterministic guard "${transition.guardKey ?? 'inline'}" rejected ${input.fromCode} -> ${input.toCode}${outcome.reason ? `: ${outcome.reason}` : ''}`,
        {
          fromCode: input.fromCode,
          toCode: input.toCode,
          guardKey: transition.guardKey,
          ...(outcome.reason !== undefined ? { reason: outcome.reason } : {}),
        },
      );
    }
  }

  const projection = (
    input.applyProjection ? await input.applyProjection(guardContext) : undefined
  ) as TProjection;

  const originCode =
    input.originCode ??
    (input.actorUserId !== null && input.actorUserId !== undefined
      ? AUDIT_ORIGIN_CODE.api
      : AUDIT_ORIGIN_CODE.worker);

  const delta: AuditDelta = input.delta ?? {
    before: { status_code: transition.fromCode },
    after: { status_code: transition.toCode },
  };

  const auditEventId = await recordAuditEvent(client, {
    storeId: input.storeId ?? null,
    actorUserId: input.actorUserId ?? null,
    originCode,
    eventTypeCode: input.eventTypeCode ?? AUDIT_EVENT_TYPE_STATE_CHANGE,
    subjectTable: input.subjectTable,
    subjectId: input.subjectId,
    fromCode: transition.fromCode,
    toCode: transition.toCode,
    delta,
    ...(input.effectiveAt !== undefined ? { effectiveAt: input.effectiveAt } : {}),
    ...(input.recordedAt !== undefined ? { recordedAt: input.recordedAt } : {}),
  });

  return {
    fromCode: transition.fromCode,
    toCode: transition.toCode,
    guardKey: transition.guardKey,
    allowedRoleCodes: transition.allowedRoleCodes,
    matchedRoleCodes,
    auditEventId,
    projection,
  };
}
