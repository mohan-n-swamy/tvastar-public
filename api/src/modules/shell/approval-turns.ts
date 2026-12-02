// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Unified approval-turn decision dispatcher support (C2).
 *
 * `POST /api/v1/stores/:storeId/approval-turns/:turnId/transitions` is called by Ch 1 (Part C, blocker
 * deviation, cost transfer), Ch 2 (design / deviation / rule exception), Ch 3 (capex estimate), Ch 5
 * (virtual sign-off) and Ch 6 (over-PO final bill). Part C (9771) and virtual sign-off (9777) keep their
 * chapter-specific engines; every other cycle kind lands in `decideGenericApprovalTurn` below, which
 * moves `approval_turn` through `executeStateTransition` (E12 + E5 audit), stamps the decision columns,
 * records revision points, closes the parent cycle when nothing is left waiting and completes the
 * approver's task.
 */
import { z } from 'zod';
import { BigIntIdSchema } from '@tvastar/contracts';
import { AppError, TASK_STATUS } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, executeStateTransition, type Queryable } from '@tvastar/db';
import {
  buildVersionConflictError,
  fetchStateAlias,
  mapTransitionErrorToAppError,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from './store-spine-service.js';

export const APPROVAL_CYCLE_KIND = {
  PART_C: 9771,
  BLOCKER_DEVIATION: 9772,
  COST_TRANSFER: 9773,
  CLUBBED_DESIGN: 9774,
  DESIGN_DEVIATION: 9775,
  CAPEX_ESTIMATE: 9776,
  VIRTUAL_SIGNOFF: 9777,
  FINAL_BILL_OVER_PO: 9778,
  DESIGN_RULE_EXCEPTION: 9783,
} as const;

const RevisionPointInputSchema = z
  .object({
    part_ref: z.string().trim().max(200).optional(),
    point_text: z.string().trim().min(1).max(2000),
    target_part_code: z.number().int().optional(),
    requires_new_photo: z.boolean().optional(),
    design_rule_id: BigIntIdSchema.nullish(),
    no_rule_written: z.boolean().optional(),
  })
  .passthrough();

export const ApprovalTurnPayloadSchema = z
  .object({
    to_code: z.number().int().optional(),
    note: z.string().trim().max(2000).nullish(),
    justification: z.string().trim().max(2000).nullish(),
    rejection_reason: z.string().trim().max(2000).nullish(),
    design_rule_id: BigIntIdSchema.nullish(),
    no_rule_written: z.boolean().optional(),
    points: z.array(RevisionPointInputSchema).max(20).optional(),
  })
  .passthrough();

/** Unified body: strict core fields + optional `payload` (C2). */
export const UnifiedApprovalTurnBodySchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().max(2000).optional(),
    note: z.string().trim().max(2000).optional(),
    payload: ApprovalTurnPayloadSchema.optional(),
  })
  .strict();

export type UnifiedApprovalTurnBody = z.infer<typeof UnifiedApprovalTurnBodySchema>;

const ALLOWED_TARGET_PARTS = new Set([9761, 9762, 9528, 9529, 9530]);
const DECISION_CODES = new Set([1102, 1103, 1104, 1105]);

interface TurnRow {
  readonly id: string;
  readonly status_code: number | string;
  readonly version: number | string;
  readonly round_no: number | string;
  readonly approver_role_code: number | string;
  readonly assigned_user_id: string | null;
  readonly cycle_id: string;
  readonly kind_code: number | string;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly cycle_closed_at: Date | string | null;
}

function n(value: number | string): number {
  return typeof value === 'number' ? value : Number(value);
}

function fieldFailure(field: string, reason: string, message: string): AppError {
  return new AppError('VALIDATION_FAILED', message, {
    details: { field_errors: [{ field, reason }] },
  });
}

/** Reads the cycle kind of a turn (RLS-scoped) so the route can pick the right engine. */
export async function readTurnCycleKind(
  tx: Queryable,
  storeId: string,
  turnId: string,
): Promise<{ readonly kindCode: number; readonly subjectTable: string; readonly version: number; readonly statusCode: number } | null> {
  const res = await tx.query<{
    kind_code: number | string;
    subject_table: string;
    version: number | string;
    status_code: number | string;
  }>(
    `SELECT c.kind_code, c.subject_table, t.version, t.status_code
       FROM tvastar.approval_turn t
       JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
      WHERE t.id = $1::bigint AND c.store_id = $2::bigint`,
    [turnId, storeId],
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    kindCode: n(row.kind_code),
    subjectTable: row.subject_table,
    version: n(row.version),
    statusCode: n(row.status_code),
  };
}

export async function decideGenericApprovalTurn(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  turnId: string,
  body: UnifiedApprovalTurnBody,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const toCode = body.to_code;
  if (!DECISION_CODES.has(toCode)) {
    throw new AppError('ILLEGAL_TRANSITION', 'Approval turns accept 1102, 1103, 1104 or 1105.', {
      details: {
        conflict: {
          current_version: body.expected_version,
          current_status_code: 1101,
          current_status_alias: null,
          allowed_to_codes: [1102, 1103, 1104, 1105],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }

  const turnRes = await tx.query<TurnRow>(
    `SELECT t.id::text AS id, t.status_code, t.version, t.round_no, t.approver_role_code,
            t.assigned_user_id::text AS assigned_user_id,
            c.id::text AS cycle_id, c.kind_code, c.subject_table, c.subject_id::text AS subject_id,
            c.closed_at AS cycle_closed_at
       FROM tvastar.approval_turn t
       JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
      WHERE t.id = $1::bigint AND c.store_id = $2::bigint
      FOR UPDATE OF t`,
    [turnId, storeId],
  );
  const turn = turnRes.rows[0];
  if (!turn) throw new AppError('NOT_FOUND', 'Approval turn not found or outside your scope.');

  const turnVersion = n(turn.version);
  const fromCode = n(turn.status_code);
  const kindCode = n(turn.kind_code);
  const roundNo = n(turn.round_no);
  const approverRole = n(turn.approver_role_code);

  if (body.expected_version !== turnVersion) {
    throw buildVersionConflictError({
      currentVersion: turnVersion,
      currentStatusCode: fromCode,
      currentStatusAlias: await fetchStateAlias(tx, fromCode),
    });
  }
  if (
    (kindCode === APPROVAL_CYCLE_KIND.CAPEX_ESTIMATE || kindCode === APPROVAL_CYCLE_KIND.FINAL_BILL_OVER_PO) &&
    !identity.commercialAllowed
  ) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Commercial visibility is required to decide this approval turn.');
  }
  let isOooReportingManager = false;
  if (turn.assigned_user_id !== null && turn.assigned_user_id !== identity.userId) {
    const oooRes = await tx.query<{ covered: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM tvastar.app_user u
          WHERE u.id = $1::bigint
            AND u.ooo_active = true
            AND u.reporting_manager_id = $2::bigint
       ) AS covered`,
      [turn.assigned_user_id, identity.userId],
    );
    isOooReportingManager = oooRes.rows[0]?.covered === true;
  }
  const isAssignedOrOooManager =
    turn.assigned_user_id === null || turn.assigned_user_id === identity.userId || isOooReportingManager;
  if (!isAssignedOrOooManager) {
    throw new AppError('FORBIDDEN_ROLE', 'This approval turn is assigned to another person.');
  }
  if (!isOooReportingManager && !identity.roleCodes.includes(approverRole)) {
    throw new AppError('FORBIDDEN_ROLE', 'This approval turn belongs to another role.');
  }
  const effectiveTransitionRoles = isOooReportingManager
    ? [...new Set([...identity.roleCodes, approverRole])]
    : identity.roleCodes;

  const payload = body.payload ?? {};
  const note = (payload.note ?? body.note ?? '').trim();
  const reasonText = (body.reason ?? '').trim();
  const justification = (payload.justification ?? '').trim() || reasonText || (toCode === 1102 ? note : '');
  const rejectionReason = (payload.rejection_reason ?? '').trim() || (toCode === 1105 ? reasonText || note : '');
  const points = payload.points ?? [];
  const noRuleWritten = payload.no_rule_written === true;
  const designRuleId = payload.design_rule_id ?? null;

  if (toCode === 1104 && justification.length === 0) {
    throw fieldFailure('payload.justification', 'required', 'A written justification is required to overrule (1104).');
  }
  if (toCode === 1105 && rejectionReason.length === 0 && justification.length === 0) {
    throw fieldFailure('payload.rejection_reason', 'required', 'A rejection reason is required (1105).');
  }
  if (toCode === 1103 && points.length === 0 && reasonText.length === 0 && note.length === 0) {
    throw fieldFailure('payload.points', 'required', 'At least one revision point is required (1103).');
  }
  if (
    toCode === 1105 &&
    (kindCode === APPROVAL_CYCLE_KIND.CLUBBED_DESIGN || kindCode === APPROVAL_CYCLE_KIND.DESIGN_DEVIATION) &&
    (designRuleId !== null) === noRuleWritten
  ) {
    throw fieldFailure(
      'payload.design_rule_id',
      'rule_or_no_rule_required',
      'Cite a Design Rule Book rule or mark "No rule written" when refusing (DM-W112).',
    );
  }
  for (const [idx, point] of points.entries()) {
    if (point.target_part_code !== undefined && !ALLOWED_TARGET_PARTS.has(point.target_part_code)) {
      throw fieldFailure(`payload.points.${idx}.target_part_code`, 'invalid_code', 'target_part_code is not a valid part code.');
    }
  }
  const alias = await fetchStateAlias(tx, fromCode);
  let moved: { readonly auditEventId: string } | undefined;
  try {
    moved = await executeStateTransition(tx, {
      fromCode,
      toCode,
      roleCodes: effectiveTransitionRoles,
      subjectTable: 'approval_turn',
      subjectId: turnId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      guardContext: { flags: { assigned_approver_or_ooo_manager: isAssignedOrOooManager } },
      delta: {
        before: { status_code: fromCode },
        after: { status_code: toCode, approver_role_code: approverRole, cycle_kind_code: kindCode },
        reason_code: 'approval_turn_decided',
      },
    });
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'approval_turn',
      subjectId: turnId,
      currentVersion: turnVersion,
      currentStatusCode: fromCode,
      currentStatusAlias: alias,
    });
  }

  const isOverrule = toCode === 1104;
  const updated = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.approval_turn
        SET status_code = $2::smallint,
            decided_by = $3::bigint,
            decided_at = $4::timestamptz,
            justification = $5,
            rejection_reason = $6,
            design_rule_id = COALESCE($7::bigint, design_rule_id),
            no_rule_written = $8::boolean,
            overruled_by = CASE WHEN $9::boolean THEN $3::bigint ELSE overruled_by END,
            overruled_at = CASE WHEN $9::boolean THEN $4::timestamptz ELSE overruled_at END,
            version = version + 1
      WHERE id = $1::bigint
      RETURNING version`,
    [
      turnId,
      toCode,
      identity.userId,
      now.toISOString(),
      justification.length > 0 ? justification : null,
      rejectionReason.length > 0 ? rejectionReason : null,
      designRuleId,
      noRuleWritten,
      isOverrule,
    ],
  );
  const newVersion = n(updated.rows[0]?.version ?? turnVersion + 1);

  const revisionPointIds: string[] = [];
  if (toCode === 1103 || toCode === 1105) {
    const toInsert =
      points.length > 0
        ? points
        : toCode === 1103
          ? [{ point_text: (reasonText || note).slice(0, 2000) } as (typeof points)[number]]
          : [];
    for (const point of toInsert) {
      const ins = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.revision_point (
           store_id, approval_turn_id, round_no, subject_table, subject_id, target_part_code,
           part_ref, design_rule_id, no_rule_written, point_text, requires_new_photo, raised_by, raised_at
         ) VALUES (
           $1::bigint, $2::bigint, $3::smallint, $4, $5, $6::smallint,
           $7, $8::bigint, $9::boolean, $10, $11::boolean, $12::bigint, $13::timestamptz
         ) RETURNING id::text AS id`,
        [
          storeId,
          turnId,
          roundNo,
          turn.subject_table,
          turn.subject_id,
          point.target_part_code ?? null,
          point.part_ref ?? '',
          point.design_rule_id ?? designRuleId,
          point.no_rule_written ?? noRuleWritten,
          point.point_text,
          point.requires_new_photo === true,
          identity.userId,
          now.toISOString(),
        ],
      );
      const insertedId = ins.rows[0]?.id;
      if (insertedId) revisionPointIds.push(insertedId);
    }
  }

  // Complete this approver's open task for the turn.
  await tx.query(
    `UPDATE tvastar.task
        SET status_code = $4::smallint, completed_by = $3::bigint, completed_at = $5::timestamptz, version = version + 1
      WHERE store_id = $1::bigint AND subject_table = 'approval_turn' AND subject_id = $2
        AND owner_user_id = $3::bigint AND status_code IN ($6::smallint, $7::smallint)`,
    [storeId, turnId, identity.userId, TASK_STATUS.COMPLETED, now.toISOString(), TASK_STATUS.OPEN, TASK_STATUS.OVERDUE],
  );

  // Close the parent cycle once nothing is waiting and nothing is out for revision in this round.
  const remaining = await tx.query<{ waiting: string; revising: string; rejected: string; total: string }>(
    `SELECT COUNT(*) FILTER (WHERE status_code = 1101)::text AS waiting,
            COUNT(*) FILTER (WHERE status_code = 1103)::text AS revising,
            COUNT(*) FILTER (WHERE status_code = 1105)::text AS rejected,
            COUNT(*)::text AS total
       FROM tvastar.approval_turn
      WHERE approval_cycle_id = $1::bigint AND round_no = $2::smallint`,
    [turn.cycle_id, roundNo],
  );
  const counts = remaining.rows[0];
  const waiting = Number(counts?.waiting ?? 0);
  const revising = Number(counts?.revising ?? 0);
  const rejected = Number(counts?.rejected ?? 0);
  const allDecided = waiting === 0;
  const cycleClosed = allDecided && revising === 0 && turn.cycle_closed_at === null;
  if (cycleClosed) {
    await tx.query(
      `UPDATE tvastar.approval_cycle
          SET closed_at = $2::timestamptz, version = version + 1
        WHERE id = $1::bigint AND closed_at IS NULL`,
      [turn.cycle_id, now.toISOString()],
    );
  }

  if (kindCode === APPROVAL_CYCLE_KIND.BLOCKER_DEVIATION && (toCode === 1102 || toCode === 1104)) {
    await tx.query(
      `INSERT INTO tvastar.accepted_risk_entry (
         store_id, entry_kind_code, subject_table, subject_id, item_ref, relied_facts_json,
         justification, decided_by, decided_by_role_code, decided_at
       ) VALUES ($1::bigint, 9394, 'hard_blocker', $2::bigint, $3, '[]'::jsonb, $4, $5::bigint, $6::smallint, $7::timestamptz)`,
      [
        storeId,
        turn.subject_id,
        `approval_turn:${turnId}`,
        justification.length > 0 ? justification : 'Hard-blocker deviation approved.',
        identity.userId,
        identity.roleCodes[0] ?? 9016,
        now.toISOString(),
      ],
    );
  }

  if (kindCode === APPROVAL_CYCLE_KIND.PART_C && toCode === 1104) {
    await tx.query(
      `INSERT INTO tvastar.accepted_risk_entry (
         store_id, entry_kind_code, subject_table, subject_id, item_ref, relied_facts_json,
         justification, decided_by, decided_by_role_code, decided_at
       ) VALUES ($1::bigint, 9393, 'store', $1::bigint, $2, '[]'::jsonb, $3, $4::bigint, $5::smallint, $6::timestamptz)`,
      [
        storeId,
        `approval_turn:${turnId}`,
        justification.length > 0 ? justification : 'Part C risk overruled with justification.',
        identity.userId,
        identity.roleCodes[0] ?? 9016,
        now.toISOString(),
      ],
    );
  }

  // M6 / R3: advance the parent subject through executeStateTransition (E12 guards + E5 audit_event) so it never strands.
  const allApproved = allDecided && revising === 0 && rejected === 0 && (toCode === 1102 || toCode === 1104);
  const parentOutcome: 'approve' | 'return' | 'reject' | null =
    toCode === 1105 ? 'reject' : toCode === 1103 ? 'return' : allApproved ? 'approve' : null;
  if (parentOutcome !== null) {
    if (turn.subject_table === 'store_estimate') {
      const estRes = await tx.query<{ status_code: number | string; version: number | string; total_paise: string }>(
        `SELECT status_code, version, total_paise::text AS total_paise
           FROM tvastar.store_estimate
          WHERE id = $1::bigint
          FOR UPDATE`,
        [turn.subject_id],
      );
      const est = estRes.rows[0];
      if (est && n(est.status_code) === 3002) {
        const target = parentOutcome === 'approve' ? 3003 : parentOutcome === 'return' ? 3004 : 3005;
        const blockerOpenRes = await tx.query<{ blocked: boolean }>(
          `SELECT EXISTS (
             SELECT 1 FROM tvastar.hard_blocker
              WHERE store_id = $1::bigint AND status_code IN (1501, 1502)
           ) AS blocked`,
          [storeId],
        );
        const notFrozen = blockerOpenRes.rows[0]?.blocked !== true;
        const totalPaise = BigInt(est.total_paise ?? '0');
        const capMatches = totalPaise < 120_000_000n || identity.roleCodes.includes(9017);
        await executeStateTransition(tx, {
          fromCode: 3002,
          toCode: target,
          roleCodes: identity.roleCodes,
          subjectTable: 'store_estimate',
          subjectId: turn.subject_id,
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          guardContext: {
            flags: {
              capex_approver_matches_threshold_and_not_frozen: notFrozen && capMatches,
              revision_points_non_empty: revisionPointIds.length > 0 || parentOutcome !== 'return',
              rejection_reason_present: rejectionReason.length > 0 || justification.length > 0,
            },
          },
          delta: {
            before: { status_code: 3002 },
            after: { status_code: target },
            reason_code: 'approval_cycle_completed',
          },
        });
        await tx.query(
          `UPDATE tvastar.store_estimate
              SET status_code = $2::smallint,
                  approved_by = CASE WHEN $2::smallint = 3003 THEN $3::bigint ELSE approved_by END,
                  approved_at = CASE WHEN $2::smallint = 3003 THEN $4::timestamptz ELSE approved_at END,
                  version = version + 1
            WHERE id = $1::bigint AND status_code = 3002`,
          [turn.subject_id, target, identity.userId, now.toISOString()],
        );
      }
    } else if (turn.subject_table === 'design_deviation') {
      const devRes = await tx.query<{ status_code: number | string }>(
        `SELECT status_code FROM tvastar.design_deviation WHERE id = $1::bigint FOR UPDATE`,
        [turn.subject_id],
      );
      const dev = devRes.rows[0];
      if (dev && n(dev.status_code) === 2320) {
        const target = parentOutcome === 'approve' ? 2340 : parentOutcome === 'return' ? 2330 : 2350;
        await executeStateTransition(tx, {
          fromCode: 2320,
          toCode: target,
          roleCodes: identity.roleCodes,
          subjectTable: 'design_deviation',
          subjectId: turn.subject_id,
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          guardContext: {
            flags: {
              deviation_approvers_completed: true,
              revision_points_non_empty: revisionPointIds.length > 0 || parentOutcome !== 'return',
              rule_cited_or_no_rule_marked: true,
            },
          },
          delta: {
            before: { status_code: 2320 },
            after: { status_code: target },
            reason_code: 'approval_cycle_completed',
          },
        });
        await tx.query(
          `UPDATE tvastar.design_deviation
              SET status_code = $2::smallint, version = version + 1
            WHERE id = $1::bigint AND status_code = 2320`,
          [turn.subject_id, target],
        );
      }
    } else if (kindCode === APPROVAL_CYCLE_KIND.PART_C && turn.subject_table === 'store') {
      const stRes = await tx.query<{ status_code: number | string }>(
        `SELECT status_code FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
        [storeId],
      );
      const st = stRes.rows[0];
      if (st && n(st.status_code) === 1004) {
        const target = parentOutcome === 'approve' ? 1005 : parentOutcome === 'return' ? 1003 : 1007;
        await executeStateTransition(tx, {
          fromCode: 1004,
          toCode: target,
          roleCodes: identity.roleCodes,
          subjectTable: 'store',
          subjectId: storeId,
          storeId,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          guardContext: {
            flags: {
              all_part_c_turns_approved_or_overruled: parentOutcome === 'approve',
              revision_points_non_empty: revisionPointIds.length > 0 || parentOutcome !== 'return',
              rejection_reason_present: rejectionReason.length > 0 || justification.length > 0,
            },
          },
          delta: {
            before: { status_code: 1004 },
            after: { status_code: target },
            reason_code: 'part_c_decided',
          },
        });
        await tx.query(
          `UPDATE tvastar.store
              SET status_code = $2::smallint,
                  m1_property_signed_at = CASE WHEN $2::smallint = 1005 THEN COALESCE(m1_property_signed_at, $3::timestamptz) ELSE m1_property_signed_at END,
                  version = version + 1
            WHERE id = $1::bigint AND status_code = 1004`,
          [storeId, target, now.toISOString()],
        );
      }
    }
  }

  return {
    data: {
      turn_id: turnId,
      turn_status_code: toCode,
      turn_version: newVersion,
      cycle_id: turn.cycle_id,
      cycle_kind_code: kindCode,
      subject_table: turn.subject_table,
      subject_id: turn.subject_id,
      cycle_closed: cycleClosed,
      all_approved: allDecided && revising === 0 && rejected === 0,
      revision_point_ids: revisionPointIds,
    },
    receipt: {
      receipt_id: moved!.auditEventId,
      received_at_utc: now.toISOString(),
      version: newVersion,
      next_holder: null,
    },
  };
}
