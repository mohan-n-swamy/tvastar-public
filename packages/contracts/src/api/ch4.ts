// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 4 request schemas (slice 008). The API keeps a local copy until the
 * parent wave rebuilds the contracts barrel.
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema, UuidV7Schema } from '../error-codes.js';

export const Ch4ScheduleStartSchema = z
  .object({
    day1_date: IsoDateSchema,
    expected_version: z.number().int().min(1),
    schedule_master_version_id: BigIntIdSchema.optional(),
  })
  .strict();
export type Ch4ScheduleStart = z.infer<typeof Ch4ScheduleStartSchema>;

export const Ch4QualityCheckSchema = z
  .object({
    expected_version: z.number().int().min(1),
    photo_file_id: UuidV7Schema.optional(),
    checks: z
      .array(
        z
          .object({
            template_item_id: BigIntIdSchema,
            result_code: z.number().int().min(4101).max(4103),
            finding_note: z.string().trim().min(1).max(2000).optional(),
            remark: z.string().trim().min(1).max(500).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();
export type Ch4QualityCheck = z.infer<typeof Ch4QualityCheckSchema>;

export const Ch4CorrectionTransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    fix_note: z.string().trim().min(1).max(2000).optional(),
    retest_photo_file_id: UuidV7Schema.optional(),
    retest_note: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();
export type Ch4CorrectionTransition = z.infer<typeof Ch4CorrectionTransitionSchema>;

export const Ch4StageVersionSchema = z
  .object({
    expected_version: z.number().int().min(1),
  })
  .strict();
export type Ch4StageVersion = z.infer<typeof Ch4StageVersionSchema>;

export const Ch4DailyUpdateSchema = z
  .object({
    report_date: IsoDateSchema,
    manpower_count: z.number().int().min(0).max(500).optional(),
    items: z
      .array(
        z
          .object({
            schedule_activity_id: BigIntIdSchema,
            reported_status_code: z.number().int().min(4001).max(4004),
            photo_file_id: UuidV7Schema,
          })
          .strict(),
      )
      .min(1)
      .max(40),
  })
  .strict();
export type Ch4DailyUpdate = z.infer<typeof Ch4DailyUpdateSchema>;

export const Ch4DailyTransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
  })
  .strict();
export type Ch4DailyTransition = z.infer<typeof Ch4DailyTransitionSchema>;

export const Ch4DelayClaimSchema = z
  .object({
    missed_date: IsoDateSchema,
    delay_cause_code: CodeIntSchema,
    vendor_reason_text: z.string().trim().min(1).max(2000),
    days_claimed: z.number().int().min(1).max(365),
    schedule_activity_id: BigIntIdSchema.optional(),
  })
  .strict();
export type Ch4DelayClaim = z.infer<typeof Ch4DelayClaimSchema>;

export const Ch4DelayTransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    days_approved: z.number().int().min(0).max(365).optional(),
    rejection_reason: z.string().trim().min(3).max(2000).optional(),
    reason: z.string().trim().min(3).max(2000).optional(),
  })
  .strict();
export type Ch4DelayTransition = z.infer<typeof Ch4DelayTransitionSchema>;
