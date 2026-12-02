// rigor: small — covered by repo-root .rigor.md (Wave 0 Job 0B)
import { describe, expect, it } from 'vitest';
import {
  AI_BUDGET_EXHAUSTED_MESSAGE,
  API_ERROR_CODES,
  API_ERROR_REGISTRY,
  AppError,
  httpStatusForCode,
  isApiErrorCode,
  isAppError,
  isBigIntId,
  isCodeInt,
  isEntityId,
  isIsoDateShape,
  isRetryableCode,
  isUtcInstantShape,
  isUuidV7,
  missingRequiredDetails,
} from '../src/api/envelope.js';
import {
  CAPTURE_SOURCE,
  FINAL_BILL_STATUS,
  HANDOVER_CLAIM_STATUS,
  HANDOVER_OFFER_STATUS,
  OCC_HOLD_POINT_DAYS,
  OCC_MAX_SCHEDULE_DAY,
  RETIRED_CODES,
  RETIRED_CODE_AUTO_FM_TRANSFER,
  RETIRED_CODE_DESIGN_PO_TYPE,
  RETIRED_CODE_PARKED_WEATHER_API,
  ROLE_CODE,
  STATUS_LIGHT,
  STORE_STATUS,
  WALKTHROUGH_STATUS,
  isCodeInRange,
  isRetiredCode,
  isRetiredPlace85,
  placeOf,
} from '../src/codes.js';
import { evaluateTransitionGuard, validateOccSchedule } from '../src/guards.js';
import {
  INDIA_OFFSET_MINUTES,
  INDIA_TIME_ZONE,
  addCalendarDays,
  addCalendarMonths,
  computeDueAtUtc,
  diffCalendarDays,
  evaluateUndoWindow,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  isFirstOfMonthIst,
  isLateReceiptIst,
  isMondayIst,
  isValidIsoDate,
} from '../src/india-time.js';
import {
  computeTaxPaise,
  divRoundHalfUp,
  mulQtyPaise,
  paiseFromWireNumber,
  paiseToRupeesString,
  rupeesToPaise,
  safePaiseNumber,
  sumPaise,
} from '../src/money.js';
import {
  DEFAULT_DAY_LIMITS_V1,
  computeProjectLine,
  computeRentFreeBand,
  computeSiteToRetailClock,
  computeStageDot,
  resolveClusterStoreManagerRecipients,
  resolveEscalationTargets,
  resolveOooTaskOwner,
  resolveRetailHeadRecipients,
} from '../src/stage-line.js';

describe('api/envelope.ts — closed error registry, AppError, and wire validators', () => {
  it('registers all 29 closed ApiErrorCode entries with exact HTTP statuses and retryable flags', () => {
    expect(API_ERROR_CODES).toHaveLength(29);
    expect(isApiErrorCode('AI_BUDGET_EXHAUSTED')).toBe(true);
    expect(isApiErrorCode('INVENTED_CODE')).toBe(false);

    expect(httpStatusForCode('AUTH_REQUIRED')).toBe(401);
    expect(httpStatusForCode('FORBIDDEN_COMMERCIAL')).toBe(403);
    expect(httpStatusForCode('NOT_FOUND')).toBe(404);
    expect(httpStatusForCode('VERSION_CONFLICT')).toBe(409);
    expect(httpStatusForCode('PRECONDITION_REQUIRED')).toBe(428);
    expect(httpStatusForCode('PAYLOAD_TOO_LARGE')).toBe(413);
    expect(httpStatusForCode('UNSUPPORTED_MEDIA_TYPE')).toBe(415);
    expect(httpStatusForCode('CAMERA_PROOF_REQUIRED')).toBe(422);
    expect(httpStatusForCode('RETIRED_CODE')).toBe(422);
    expect(httpStatusForCode('RATE_LIMITED')).toBe(429);
    expect(httpStatusForCode('AI_BUDGET_EXHAUSTED')).toBe(503);
    expect(httpStatusForCode('INTERNAL_ERROR')).toBe(500);

    // Retryability rules (16 §5, I6, DM-W436)
    expect(isRetryableCode('AI_BUDGET_EXHAUSTED')).toBe(false);
    expect(isRetryableCode('AI_UPSTREAM_FAILED')).toBe(true);
    expect(isRetryableCode('IDEMPOTENCY_IN_PROGRESS')).toBe(true);
    expect(isRetryableCode('IDEMPOTENCY_KEY_REUSED_MISMATCH')).toBe(false);
    expect(isRetryableCode('RATE_LIMITED')).toBe(true);
    expect(isRetryableCode('STORAGE_UNAVAILABLE')).toBe(true);
    expect(isRetryableCode('DEPENDENCY_UNAVAILABLE')).toBe(true);
    expect(isRetryableCode('INTERNAL_ERROR')).toBe(true);
    expect(AI_BUDGET_EXHAUSTED_MESSAGE).toBe(
      'AI assistance is paused because the monthly AI budget is spent.',
    );
  });

  it('builds typed ApiErrorEnvelope from AppError and detects missing required details', () => {
    const err = new AppError('AI_BUDGET_EXHAUSTED', AI_BUDGET_EXHAUSTED_MESSAGE, {
      details: { ai_fallback: { manual_path_available: true, parsed_document_id: '77' } },
      retryAfterSeconds: 60,
    });
    expect(isAppError(err)).toBe(true);
    expect(err.httpStatus).toBe(503);
    expect(err.retryable).toBe(false);
    expect(err.retryAfterSeconds).toBe(60);

    const env = err.toEnvelope({
      request_id: '019ac2f8-7c12-7001-9e04-1234567890ab',
      server_time_utc: '2026-11-27T12:00:00.000Z',
      api_version: 'v1',
    });
    expect(env.ok).toBe(false);
    expect(env.error.code).toBe('AI_BUDGET_EXHAUSTED');
    expect(env.error.details?.ai_fallback?.manual_path_available).toBe(true);

    expect(missingRequiredDetails('GUARD_FAILED', undefined)).toEqual(['blocked_by']);
    expect(missingRequiredDetails('AI_BUDGET_EXHAUSTED', err.details)).toEqual([]);
    expect(API_ERROR_REGISTRY.ACCOUNT_NOT_PROVISIONED.requiredDetails).toEqual(['tool_admin']);
  });

  it('validates wire formats per 16 §3', () => {
    expect(isBigIntId('42')).toBe(true);
    expect(isBigIntId('0')).toBe(false);
    expect(isUuidV7('019ac2f8-7c12-7001-9e04-1234567890ab')).toBe(true);
    expect(isUuidV7('019ac2f8-7c12-4001-9e04-1234567890ab')).toBe(false); // v4 not v7
    expect(isEntityId('1042')).toBe(true);
    expect(isEntityId('019ac2f8-7c12-7001-9e04-1234567890ab')).toBe(true);
    expect(isIsoDateShape('2026-11-27')).toBe(true);
    expect(isUtcInstantShape('2026-11-27T13:12:04.123Z')).toBe(true);
    expect(isUtcInstantShape('2026-11-27T13:12:04Z')).toBe(false);
    expect(isCodeInt(1402)).toBe(true);
    expect(isCodeInt(999)).toBe(false);
    expect(isCodeInt(10000)).toBe(false);
  });
});

describe('codes.ts — xxyy codes, places, and retired slots', () => {
  it('enforces retired codes 4302, 6104, 9112 and entire place 85 (8500..8599)', () => {
    expect(RETIRED_CODES).toEqual([
      RETIRED_CODE_PARKED_WEATHER_API,
      RETIRED_CODE_AUTO_FM_TRANSFER,
      RETIRED_CODE_DESIGN_PO_TYPE,
    ]);
    expect(isRetiredCode(4302)).toBe(true);
    expect(isRetiredCode(6104)).toBe(true);
    expect(isRetiredCode(9112)).toBe(true);
    expect(isRetiredPlace85(8500)).toBe(true);
    expect(isRetiredPlace85(8555)).toBe(true);
    expect(isRetiredPlace85(8599)).toBe(true);
    expect(isRetiredCode(8500)).toBe(true);
    expect(isRetiredCode(8599)).toBe(true);

    // Adjacent active slots & non-integers are not retired
    expect(isRetiredCode(8499)).toBe(false);
    expect(isRetiredCode(8600)).toBe(false);
    expect(isRetiredCode(6103)).toBe(false);
    expect(isRetiredCode(4303)).toBe(false);
    expect(isRetiredCode(9113)).toBe(false);
    expect(isRetiredPlace85(8500.5)).toBe(false);

    expect(placeOf(1402)).toBe(14);
    expect(placeOf(8501)).toBe(85);
    expect(isCodeInRange(1000)).toBe(true);
    expect(isCodeInRange(9999)).toBe(true);
    expect(isCodeInRange(999)).toBe(false);
    expect(OCC_MAX_SCHEDULE_DAY).toBe(16);
    expect(OCC_HOLD_POINT_DAYS).toEqual([1, 6, 12, 14, 16]);
  });
});

describe('money.ts — signed bigint paise arithmetic (E3)', () => {
  it('parses decimal strings without float drift and rounds half-up symmetrically', () => {
    expect(rupeesToPaise('0.1') + rupeesToPaise('0.2')).toBe(rupeesToPaise('0.3'));
    expect(rupeesToPaise('1200000')).toBe(120_000_000n);
    expect(rupeesToPaise('19.99')).toBe(1999n);
    expect(rupeesToPaise('10.005')).toBe(1001n);
    expect(rupeesToPaise('-10.005')).toBe(-1001n);
    expect(rupeesToPaise('10.0049999999')).toBe(1000n);
    expect(rupeesToPaise('-0.00')).toBe(0n);
    expect(rupeesToPaise(600000)).toBe(60_000_000n);

    expect(() => rupeesToPaise('1e3')).toThrow(RangeError);
    expect(() => rupeesToPaise('1,00,000')).toThrow(RangeError);
    expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
    expect(() => rupeesToPaise(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('formats paise, computes tax half-up, multiplies exact decimal quantities, and guards safe integer bounds', () => {
    expect(paiseToRupeesString(0n)).toBe('0.00');
    expect(paiseToRupeesString(5n)).toBe('0.05');
    expect(paiseToRupeesString(-5n)).toBe('-0.05');
    expect(paiseToRupeesString(123450n)).toBe('1234.50');
    expect(paiseToRupeesString(-123450n)).toBe('-1234.50');

    expect(computeTaxPaise(100_00n, 1800)).toBe(18_00n);
    expect(computeTaxPaise(5n, 1000)).toBe(1n); // 0.5 -> 1
    expect(computeTaxPaise(-5n, 1000)).toBe(-1n); // -0.5 -> -1
    expect(computeTaxPaise(333n, 1800)).toBe(60n); // 59.94 -> 60
    expect(() => computeTaxPaise(100n, -100)).toThrow(RangeError);
    expect(() => computeTaxPaise(100n, 18.5)).toThrow(RangeError);

    expect(mulQtyPaise('125.500', 40_000n)).toBe(5_020_000n);
    expect(mulQtyPaise('0.335', 100n)).toBe(34n);
    expect(mulQtyPaise('-2.5', 101n)).toBe(-253n);
    expect(divRoundHalfUp(5n, 2n)).toBe(3n);
    expect(sumPaise([100n, -40n, 15n])).toBe(75n);

    expect(safePaiseNumber(120_000_000n)).toBe(120_000_000);
    expect(paiseFromWireNumber(120_000_000)).toBe(120_000_000n);
    expect(() => safePaiseNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n)).toThrow(RangeError);
    expect(() => safePaiseNumber(BigInt(Number.MIN_SAFE_INTEGER) - 1n)).toThrow(RangeError);
    expect(() => paiseFromWireNumber(12.34)).toThrow(RangeError);
  });
});

describe('india-time.ts — IST primitives, deadlines, and 1-calendar-day undo window', () => {
  it('handles UTC <-> IST midnight rollover, calendar arithmetic, and leap-year month clamp', () => {
    expect(INDIA_TIME_ZONE).toBe('Asia/Kolkata');
    expect(INDIA_OFFSET_MINUTES).toBe(330);

    // 18:29:59.999Z is 23:59:59.999 IST same day; 18:30:00.000Z is 00:00:00.000 IST next day
    expect(indiaDateFromInstant('2026-11-26T18:29:59.999Z')).toBe('2026-11-26');
    expect(indiaDateFromInstant('2026-11-26T18:30:00.000Z')).toBe('2026-11-27');

    expect(indiaDateTimeToUtc('2026-11-26', 22, 0, 0).toISOString()).toBe(
      '2026-11-26T16:30:00.000Z',
    );
    expect(indiaDateTimeToUtc('2026-11-26', 23, 59, 59).toISOString()).toBe(
      '2026-11-26T18:29:59.000Z',
    );
    expect(indiaDateTimeToUtc('2026-11-27', 12, 0, 0).toISOString()).toBe(
      '2026-11-27T06:30:00.000Z',
    );

    expect(diffCalendarDays('2026-11-26', '2026-12-01')).toBe(5);
    expect(addCalendarDays('2026-11-28', 4)).toBe('2026-12-02');
    expect(addCalendarMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(addCalendarMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addCalendarMonths('2025-01-31', 1)).toBe('2025-02-28');
    expect(addCalendarMonths('2026-01-15', -1)).toBe('2025-12-15');

    expect(isMondayIst('2026-11-23')).toBe(true);
    expect(isMondayIst('2026-11-24')).toBe(false);
    expect(isFirstOfMonthIst('2026-12-01')).toBe(true);
    expect(isFirstOfMonthIst('2026-12-02')).toBe(false);
    expect(isValidIsoDate('2025-02-29')).toBe(false);
    expect(isValidIsoDate('2024-02-29')).toBe(true);

    // 4.C daily report 22:00 IST cutoff
    expect(isLateReceiptIst('2026-11-26T16:29:59.999Z', '2026-11-26')).toBe(false);
    expect(isLateReceiptIst('2026-11-26T16:30:00.000Z', '2026-11-26')).toBe(true);
  });

  it('computes deadlines across all 7 DeadlineAnchorKind values including ServiceHub Day 1/6/12/14/16', () => {
    const anchor = new Date('2026-12-01T04:30:00.000Z'); // 2026-12-01 10:00 IST
    expect(computeDueAtUtc(anchor, 3, 'calendar_days_from_receipt')?.toISOString()).toBe(
      '2026-12-04T04:30:00.000Z',
    );
    expect(computeDueAtUtc(anchor, 0, 'same_ist_day_end')?.toISOString()).toBe(
      '2026-12-01T18:29:59.000Z',
    );
    expect(computeDueAtUtc(anchor, 0, 'fixed_ist_cutoff_today')?.toISOString()).toBe(
      '2026-12-01T16:30:00.000Z',
    );
    expect(computeDueAtUtc(anchor, 1, 'fixed_ist_cutoff_next_day')?.toISOString()).toBe(
      '2026-12-02T06:30:00.000Z',
    );
    expect(computeDueAtUtc(anchor, 30, 'date_end_of_day_ist')?.toISOString()).toBe(
      '2026-12-01T18:29:59.000Z',
    );
    // ServiceHub hold points: Day 1 = start+0, Day 6 = start+5, Day 16 = start+15 at 23:59:59 IST (DM-W447)
    expect(computeDueAtUtc(anchor, 1, 'schedule_day_offset_ist')?.toISOString()).toBe(
      '2026-12-01T18:29:59.000Z',
    );
    expect(computeDueAtUtc(anchor, 6, 'schedule_day_offset_ist')?.toISOString()).toBe(
      '2026-12-06T18:29:59.000Z',
    );
    expect(computeDueAtUtc(anchor, 16, 'schedule_day_offset_ist')?.toISOString()).toBe(
      '2026-12-16T18:29:59.000Z',
    );
    expect(computeDueAtUtc(anchor, null, 'no_limit')).toBeNull();
  });

  it('enforces exact 1-IST-calendar-day undo window boundary (DM-W420, DM-W438)', () => {
    // Marked Monday 2026-11-23 at 23:50 IST (= 18:20 UTC)
    const markedUtc = indiaDateTimeToUtc('2026-11-23', 23, 50, 0);

    // Tuesday 2026-11-24 23:55 IST -> diff = 1 <= 1 -> STILL UNDOABLE
    const tuesdayLate = evaluateUndoWindow(markedUtc, indiaDateTimeToUtc('2026-11-24', 23, 55, 0));
    expect(tuesdayLate.canUndo).toBe(true);
    expect(tuesdayLate.markedDateIst).toBe('2026-11-23');
    expect(tuesdayLate.lastUndoDateIst).toBe('2026-11-24');
    expect(tuesdayLate.calendarDaysElapsed).toBe(1);
    expect(tuesdayLate.guardReason).toBeNull();

    // Wednesday 2026-11-25 00:00 IST -> diff = 2 > 1 -> EXPIRED
    const wedMidnight = evaluateUndoWindow(markedUtc, indiaDateTimeToUtc('2026-11-25', 0, 0, 0));
    expect(wedMidnight.canUndo).toBe(false);
    expect(wedMidnight.calendarDaysElapsed).toBe(2);
    expect(wedMidnight.guardReason).toBe('UNDO_WINDOW_EXPIRED');

    // Wednesday 2026-11-25 00:05 IST -> EXPIRED
    const wedAfter = evaluateUndoWindow(markedUtc, indiaDateTimeToUtc('2026-11-25', 0, 5, 0));
    expect(wedAfter.canUndo).toBe(false);
    expect(wedAfter.guardReason).toBe('UNDO_WINDOW_EXPIRED');
  });
});

describe('stage-line.ts — dots, 43-day line, 30-day clock, rent-free band, and escalations', () => {
  it('reproduces worked cases 1-5: two-limit dots, single-limit grace, and independent 43-day project line', () => {
    // Hollow not-started dot
    const hollow = computeStageDot({
      stageCode: 9741,
      startDate: null,
      endDate: null,
      usualDays: 10,
      maxDays: 13,
      hasLimit: true,
      todayIst: '2026-12-20',
    });
    expect(hollow.visualState).toBe('hollow');
    expect(hollow.statusCode).toBeNull();

    // Case 1: Design 9d -> Green 8001; Project 32d -> Green 8001
    const designGreen = computeStageDot({
      stageCode: 9741,
      startDate: '2026-12-01',
      endDate: '2026-12-10',
      usualDays: 10,
      maxDays: 13,
      hasLimit: true,
      todayIst: '2027-01-02',
    });
    expect(designGreen.statusCode).toBe(STATUS_LIGHT.ON_TRACK);
    expect(designGreen.visualState).toBe('filled');
    expect(designGreen.elapsedDays).toBe(9);

    // Case 2: Design 12d -> Amber 8002 (+2d)
    const designAmber = computeStageDot({
      stageCode: 9741,
      startDate: '2026-12-01',
      endDate: '2026-12-13',
      usualDays: 10,
      maxDays: 13,
      hasLimit: true,
      todayIst: '2026-12-20',
    });
    expect(designAmber.statusCode).toBe(STATUS_LIGHT.BEHIND);
    expect(designAmber.daysOverUsual).toBe(2);
    expect(designAmber.daysOverMax).toBe(0);
    expect(designAmber.labelText).toBe('+2d');

    // Case 3: Design 14d -> Red 8003 (+1d past max), while Project 36d stays Green 8001 (DM-W268)
    const designRed = computeStageDot({
      stageCode: 9741,
      startDate: '2026-12-01',
      endDate: '2026-12-15',
      usualDays: 10,
      maxDays: 13,
      hasLimit: true,
      todayIst: '2027-01-06',
    });
    expect(designRed.statusCode).toBe(STATUS_LIGHT.FLAGGED);
    expect(designRed.daysOverMax).toBe(1);
    expect(designRed.labelText).toBe('+1d past max');

    const projGreenDespiteRedDot = computeProjectLine({
      designStartDate: '2026-12-01',
      designEndDate: '2026-12-15',
      committedHandoverDate: '2026-12-10',
      confirmedHandoverClaimedDate: '2026-12-10',
      goLiveDate: '2027-01-06',
      forecastGoLiveDate: null,
      todayIst: '2027-01-06',
    });
    expect(projGreenDespiteRedDot.projectsDays).toBe(36);
    expect(projGreenDespiteRedDot.statusCode).toBe(STATUS_LIGHT.ON_TRACK);

    // Case 4: Single-limit Amber (+2 grace) vs Red (>+2 grace)
    const step13 = computeStageDot({
      stageCode: 1003,
      startDate: '2026-12-01',
      endDate: '2026-12-06',
      usualDays: null,
      maxDays: 3,
      hasLimit: true,
      todayIst: '2026-12-10',
    });
    expect(step13.statusCode).toBe(STATUS_LIGHT.BEHIND);
    expect(step13.daysOverMax).toBe(2);

    const step34 = computeStageDot({
      stageCode: 3003,
      startDate: '2026-12-06',
      endDate: '2026-12-10',
      usualDays: null,
      maxDays: 1,
      hasLimit: true,
      todayIst: '2026-12-10',
    });
    expect(step34.statusCode).toBe(STATUS_LIGHT.FLAGGED);
    expect(step34.daysOverMax).toBe(3);

    // Case 5a/5b: Project line 44d Amber vs 46d Red
    const proj44 = computeProjectLine({
      designStartDate: '2026-12-01',
      designEndDate: '2026-12-10',
      committedHandoverDate: '2026-12-01',
      confirmedHandoverClaimedDate: '2026-12-01',
      goLiveDate: null,
      forecastGoLiveDate: '2027-01-14',
      todayIst: '2026-12-20',
    });
    expect(proj44.projectsDays).toBe(44);
    expect(proj44.statusCode).toBe(STATUS_LIGHT.BEHIND);

    const proj46 = computeProjectLine({
      designStartDate: '2026-12-01',
      designEndDate: '2026-12-10',
      committedHandoverDate: '2026-12-01',
      confirmedHandoverClaimedDate: '2026-12-01',
      goLiveDate: null,
      forecastGoLiveDate: '2027-01-16',
      todayIst: '2026-12-20',
    });
    expect(proj46.projectsDays).toBe(46);
    expect(proj46.statusCode).toBe(STATUS_LIGHT.FLAGGED);
  });

  it('reproduces worked cases 6-10: 30d site-to-Retail clock, landlord gap exclusion, no-limit 8004, and zero-RAG rent-free band', () => {
    // Case 6: Claimed T=12-01, PM confirms T+5 (12-06), Retail takeover 01-01 -> 31d (Amber 31..32, PM confirm dot Red +3d past max)
    const clockCase6 = computeSiteToRetailClock({
      handover: {
        statusCode: HANDOVER_CLAIM_STATUS.CONFIRMED,
        claimedDate: '2026-12-01',
        confirmedDate: '2026-12-06',
      },
      designReadyDate: '2026-11-30',
      retailTakeoverDate: '2027-01-01',
      todayIst: '2027-01-02',
    });
    expect(clockCase6.state).toBe('completed');
    expect(clockCase6.anchorDate).toBe('2026-12-01');
    expect(clockCase6.elapsedDays).toBe(31);
    expect(clockCase6.statusCode).toBe(STATUS_LIGHT.BEHIND);
    expect(clockCase6.pmConfirmDot?.statusCode).toBe(STATUS_LIGHT.FLAGGED);
    expect(clockCase6.pmConfirmDot?.daysOverMax).toBe(3);

    // 33d -> Red 8003; anchor shifts to designReadyDate when later than T
    const clock33 = computeSiteToRetailClock({
      handover: {
        statusCode: HANDOVER_CLAIM_STATUS.CONFIRMED,
        claimedDate: '2026-12-01',
        confirmedDate: '2026-12-02',
      },
      designReadyDate: '2026-12-05',
      retailTakeoverDate: null,
      todayIst: '2027-01-07',
    });
    expect(clock33.anchorDate).toBe('2026-12-05');
    expect(clock33.elapsedDays).toBe(33);
    expect(clock33.statusCode).toBe(STATUS_LIGHT.FLAGGED);

    // Case 7: Refused 1403 -> clock not started; 1401 -> awaiting PM confirm
    const clockRefused = computeSiteToRetailClock({
      handover: {
        statusCode: HANDOVER_CLAIM_STATUS.REFUSED,
        claimedDate: '2026-12-01',
        confirmedDate: null,
      },
      designReadyDate: '2026-12-01',
      retailTakeoverDate: null,
      todayIst: '2026-12-04',
    });
    expect(clockRefused.state).toBe('not_handed_over');
    expect(clockRefused.elapsedDays).toBeNull();
    expect(clockRefused.statusCode).toBeNull();

    // Case 8: Late landlord handover 12d excluded from 43d project clock (DM-W317)
    const projWithGap = computeProjectLine(
      {
        designStartDate: '2026-12-01',
        designEndDate: '2026-12-11',
        committedHandoverDate: '2026-12-11',
        confirmedHandoverClaimedDate: '2026-12-23',
        goLiveDate: '2027-01-22',
        forecastGoLiveDate: null,
        todayIst: '2027-01-22',
      },
      DEFAULT_DAY_LIMITS_V1,
    );
    expect(projWithGap.handoverWaitDays).toBe(12);
    expect(projWithGap.postDesignLandlordGapDays).toBe(12);
    expect(projWithGap.projectsDays).toBe(40);
    expect(projWithGap.statusCode).toBe(STATUS_LIGHT.ON_TRACK);

    // Cases 9 & 10: Rent-free band caps lost days and emits ZERO RAG status codes (DM-W315)
    const rfShort = computeRentFreeBand({
      rentFreeStartDate: '2026-12-01',
      rentFreeDays: 15,
      confirmedHandoverClaimedDate: '2026-12-21',
      goLiveDate: '2027-01-15',
      forecastGoLiveDate: null,
      todayIst: '2027-01-15',
    });
    expect(rfShort.rentStartDate).toBe('2026-12-16');
    expect(rfShort.rentFreeDaysLostBeforeHandover).toBe(15); // capped at 15, not 20
    expect(rfShort.daysBuildEndsAfterRentStarts).toBe(30);
    expect('statusCode' in rfShort).toBe(false);
    expect(Object.values(rfShort)).not.toContain(8001);
    expect(Object.values(rfShort)).not.toContain(8002);
    expect(Object.values(rfShort)).not.toContain(8003);
    expect(Object.values(rfShort)).not.toContain(8004);

    // Case 10: No-limit step 1.6 -> Neutral 8004
    const noLimitDot = computeStageDot({
      stageCode: 1201,
      startDate: '2026-12-01',
      endDate: null,
      usualDays: null,
      maxDays: null,
      hasLimit: false,
      todayIst: '2026-12-13',
    });
    expect(noLimitDot.statusCode).toBe(STATUS_LIGHT.NEUTRAL);
    expect(noLimitDot.visualState).toBe('ringed');
    expect(noLimitDot.labelText).toBe('12d');
  });

  it('enforces escalation rules: no-limit, named recipients, DM-W314 OOO/unset hold, and DM-W213 money-limit OOO', () => {
    // 1. No-limit never escalates (DM-W356)
    expect(
      resolveEscalationTargets({
        stepKey: '1.6',
        triggerKind: 'breach',
        noLimit: true,
        ownerUser: { id: 10, reportingManagerId: 20, oooUntil: null, active: true },
        reportingManager: { id: 20, oooUntil: null, active: true },
        namedRecipients: [{ userId: 99, roleCode: ROLE_CODE.PROJECT_HEAD }],
        todayIst: '2026-11-27',
      }).targetUserIds,
    ).toEqual([]);

    // 2. Named recipients win over reporting manager
    const namedRes = resolveEscalationTargets({
      stepKey: '3.6',
      triggerKind: 'breach',
      ownerUser: { id: 10, reportingManagerId: 20, oooUntil: null, active: true },
      reportingManager: { id: 20, oooUntil: null, active: true },
      namedRecipients: [
        { userId: 30, roleCode: ROLE_CODE.PROCUREMENT_HEAD },
        { userId: 31, roleCode: ROLE_CODE.PROJECT_HEAD },
        { userId: 32, roleCode: ROLE_CODE.CPO },
      ],
      todayIst: '2026-11-27',
    });
    expect(namedRes.targetUserIds).toEqual([30, 31, 32]);
    expect(namedRes.waitsOnAwayOrBlankManager).toBe(false);

    // 3. DM-W314: reporting manager OOO stops upward climb
    const mgrOoo = resolveEscalationTargets({
      stepKey: '1.3',
      triggerKind: 'breach',
      ownerUser: { id: 10, reportingManagerId: 20, oooUntil: null, active: true },
      reportingManager: { id: 20, oooUntil: '2026-11-30', active: true },
      namedRecipients: [],
      todayIst: '2026-11-27',
    });
    expect(mgrOoo).toEqual({
      targetUserIds: [20],
      waitsOnAwayOrBlankManager: true,
      displayNote: 'reporting_manager_ooo',
      reassignTaskOwnerToUserId: null,
    });

    // 4. DM-W314: blank or inactive reporting manager stops upward climb
    const mgrUnset = resolveEscalationTargets({
      stepKey: '1.3',
      triggerKind: 'breach',
      ownerUser: { id: 10, reportingManagerId: null, oooUntil: null, active: true },
      reportingManager: null,
      namedRecipients: [],
      todayIst: '2026-11-27',
    });
    expect(mgrUnset).toEqual({
      targetUserIds: [],
      waitsOnAwayOrBlankManager: true,
      displayNote: 'reporting_manager_unset',
      reassignTaskOwnerToUserId: null,
    });

    // 5. DM-W213: money-limit approval OOO stays on named approver, never reassigns
    const moneyOooEsc = resolveEscalationTargets({
      stepKey: '3.4',
      triggerKind: 'breach',
      isMoneyLimitApproval: true,
      ownerUser: { id: 16, reportingManagerId: 17, oooUntil: '2026-11-29', active: true },
      reportingManager: { id: 17, oooUntil: null, active: true },
      namedRecipients: [],
      todayIst: '2026-11-27',
    });
    expect(moneyOooEsc.targetUserIds).toEqual([16]);
    expect(moneyOooEsc.waitsOnAwayOrBlankManager).toBe(true);
    expect(moneyOooEsc.displayNote).toBe('money_limit_approver_ooo');
    expect(moneyOooEsc.reassignTaskOwnerToUserId).toBeNull();

    const moneyOooOwner = resolveOooTaskOwner({
      ownerUser: { id: 16, reportingManagerId: 17, oooUntil: '2026-11-29', active: true },
      reportingManager: { id: 17, oooUntil: null, active: true },
      isMoneyLimitApproval: true,
      todayIst: '2026-11-27',
    });
    expect(moneyOooOwner.effectiveOwnerUserId).toBe(16);
    expect(moneyOooOwner.routedToManager).toBe(false);
    expect(moneyOooOwner.reason).toBe('money_limit_approver_ooo');

    // Non-money-limit task routes to available reporting manager (DM-W4)
    const regularOooOwner = resolveOooTaskOwner({
      ownerUser: { id: 10, reportingManagerId: 20, oooUntil: '2026-11-29', active: true },
      reportingManager: { id: 20, oooUntil: null, active: true },
      isMoneyLimitApproval: false,
      todayIst: '2026-11-27',
    });
    expect(regularOooOwner.effectiveOwnerUserId).toBe(20);
    expect(regularOooOwner.routedToManager).toBe(true);
  });

  it('resolves DM-W460 multi-Retail-Head fan-out and Cluster Store Manager with per-store override', () => {
    const retailHeads = resolveRetailHeadRecipients(
      { cityId: 4, zoneId: 2 },
      [
        // City match
        {
          userId: 101,
          roleCode: 9005,
          zoneId: null,
          cityId: 4,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
        // Zone match (cityId null)
        {
          userId: 102,
          roleCode: 9005,
          zoneId: 2,
          cityId: null,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
        // All-India unscoped match
        {
          userId: 103,
          roleCode: 9005,
          zoneId: null,
          cityId: null,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
        // Excluded: other city in same zone (cityId set to 9)
        {
          userId: 104,
          roleCode: 9005,
          zoneId: 2,
          cityId: 9,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
        // Excluded: other zone
        {
          userId: 105,
          roleCode: 9005,
          zoneId: 3,
          cityId: null,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
        // Excluded: revoked / inactive / outside / wrong role
        {
          userId: 106,
          roleCode: 9005,
          zoneId: null,
          cityId: 4,
          clusterId: null,
          revokedAt: '2026-11-20T00:00:00Z',
          userActive: true,
          isOutside: false,
        },
        {
          userId: 107,
          roleCode: 9005,
          zoneId: null,
          cityId: 4,
          clusterId: null,
          revokedAt: null,
          userActive: false,
          isOutside: false,
        },
        {
          userId: 108,
          roleCode: 9005,
          zoneId: null,
          cityId: 4,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: true,
        },
        {
          userId: 109,
          roleCode: 9004,
          zoneId: null,
          cityId: 4,
          clusterId: null,
          revokedAt: null,
          userActive: true,
          isOutside: false,
        },
      ],
    );
    expect(retailHeads).toEqual([101, 102, 103]);

    // Store override takes priority over cluster Store Manager
    const overridden = resolveClusterStoreManagerRecipients({
      storeId: 42,
      clusterId: 11,
      cluster: { id: 11, active: true, storeManagerUserId: 201 },
      storeAssignments: [
        {
          storeId: 42,
          userId: 301,
          roleCode: ROLE_CODE.STORE_MANAGER,
          revokedAt: null,
          userActive: true,
        },
      ],
      clusterGrants: [
        {
          userId: 202,
          roleCode: ROLE_CODE.STORE_MANAGER,
          clusterId: 11,
          revokedAt: null,
          userActive: true,
        },
      ],
    });
    expect(overridden).toEqual({ userIds: [301], source: 'store_override' });

    // No active override -> falls back to cluster manager + live cluster grants
    const fromCluster = resolveClusterStoreManagerRecipients({
      storeId: 42,
      clusterId: 11,
      cluster: { id: 11, active: true, storeManagerUserId: 201 },
      storeAssignments: [
        {
          storeId: 42,
          userId: 301,
          roleCode: ROLE_CODE.STORE_MANAGER,
          revokedAt: '2026-11-25T00:00:00Z',
          userActive: true,
        },
      ],
      clusterGrants: [
        {
          userId: 202,
          roleCode: ROLE_CODE.STORE_MANAGER,
          clusterId: 11,
          revokedAt: null,
          userActive: true,
        },
      ],
    });
    expect(fromCluster).toEqual({ userIds: [201, 202], source: 'cluster' });
  });
});

describe('guards.ts — deterministic transition guards across all rulings', () => {
  it('allows null guard and blocks retired target codes', () => {
    expect(evaluateTransitionGuard(null, {})).toEqual({ allowed: true });

    const retired = evaluateTransitionGuard(null, { toCode: 6104 });
    expect(retired.allowed).toBe(false);
    if (!retired.allowed) expect(retired.code).toBe('RETIRED_CODE');

    const retired85 = evaluateTransitionGuard('any_guard', { toCode: 8510 });
    expect(retired85.allowed).toBe(false);
    if (!retired85.allowed) expect(retired85.code).toBe('RETIRED_CODE');
  });

  it('enforces store_cancel_or_close_undo and retail_head_undo_within_1_day (DM-W420, DM-W438)', () => {
    const markedUtc = indiaDateTimeToUtc('2026-11-23', 23, 50, 0);

    expect(
      evaluateTransitionGuard('retail_head_undo_within_1_day', {
        toCode: STORE_STATUS.SIGNED_OFF_M1,
        priorStatusCode: STORE_STATUS.SIGNED_OFF_M1,
        cancelledOrClosedAtUtc: markedUtc,
        nowUtc: indiaDateTimeToUtc('2026-11-24', 23, 55, 0),
      }),
    ).toEqual({ allowed: true });

    const expired = evaluateTransitionGuard('store_cancel_or_close_undo', {
      cancelledOrClosedAtUtc: markedUtc,
      nowUtc: indiaDateTimeToUtc('2026-11-25', 0, 5, 0),
    });
    expect(expired.allowed).toBe(false);
    if (!expired.allowed) {
      expect(expired.code).toBe('GUARD_FAILED');
      expect(expired.reason).toBe('UNDO_WINDOW_EXPIRED');
    }

    const mismatch = evaluateTransitionGuard('retail_head_undo_within_1_day', {
      toCode: STORE_STATUS.SHORTLISTED,
      priorStatusCode: STORE_STATUS.SIGNED_OFF_M1,
      cancelledOrClosedAtUtc: markedUtc,
      nowUtc: indiaDateTimeToUtc('2026-11-24', 10, 0, 0),
    });
    expect(mismatch.allowed).toBe(false);
  });

  it('enforces DM-W449: 5.1, 5.2, 5.3, and 5.5 (5340) required before 5.6 Fit or Unfit', () => {
    const incomplete = evaluateTransitionGuard('takeovers_walkthrough_and_vsignoff_complete', {
      adminTakeoverComplete: true,
      retailTakeoverComplete: true,
      walkthroughComplete: true,
      virtualSignoffStatusCode: WALKTHROUGH_STATUS.SUBMITTED, // 5320, not 5340
    });
    expect(incomplete.allowed).toBe(false);

    const unfitBlocked = evaluateTransitionGuard('ch5_golive_unfit', {
      adminTakeoverComplete: true,
      retailTakeoverComplete: false,
      walkthroughComplete: true,
      virtualSignoffComplete: true,
    });
    expect(unfitBlocked.allowed).toBe(false);

    const ready = evaluateTransitionGuard('takeovers_walkthrough_and_vsignoff_complete', {
      adminTakeoverComplete: true,
      retailTakeoverComplete: true,
      walkthroughComplete: true,
      virtualSignoffStatusCode: WALKTHROUGH_STATUS.VIRTUALLY_SIGNED_OFF,
    });
    expect(ready).toEqual({ allowed: true });

    const licenceRefused = evaluateTransitionGuard('ch5_golive_fit', {
      adminTakeoverComplete: true,
      retailTakeoverComplete: true,
      walkthroughComplete: true,
      virtualSignoffComplete: true,
      hasRefusedLicence: true,
    });
    expect(licenceRefused.allowed).toBe(false);
  });

  it('enforces camera-first proof (DM-W309), Ch 4 start gate (DM-W433), and ServiceHub 16-day hold points (DM-W446, DM-W447)', () => {
    const noPhoto = evaluateTransitionGuard('daily_report_has_photo_proof', {
      cameraPhotoPresent: false,
    });
    expect(noPhoto.allowed).toBe(false);
    if (!noPhoto.allowed) expect(noPhoto.code).toBe('CAMERA_PROOF_REQUIRED');

    const galleryPhoto = evaluateTransitionGuard('assigned_pm_with_camera_photos_and_conditions', {
      cameraPhotoPresent: true,
      captureSourceCode: CAPTURE_SOURCE.UPLOADED_FILE,
    });
    expect(galleryPhoto.allowed).toBe(false);
    if (!galleryPhoto.allowed) expect(galleryPhoto.code).toBe('CAMERA_PROOF_REQUIRED');

    expect(
      evaluateTransitionGuard('daily_report_has_photo_proof', {
        cameraPhotoPresent: true,
        captureSourceCode: CAPTURE_SOURCE.CAMERA,
      }),
    ).toEqual({ allowed: true });

    // Ch 4 start gate (M2, 1.7, 2.G, 3.6, 3.7)
    const ch4Missing = evaluateTransitionGuard('ch4_start_gate_clear', {
      agreementSignedM2: true,
      siteHandoverConfirmed: true,
      designPackAccepted: true,
      allPoUploaded: true,
      packageAdvancesPaid: false,
    });
    expect(ch4Missing.allowed).toBe(false);

    expect(
      evaluateTransitionGuard('ch4_entry_gate_cleared', {
        agreementSignedM2: true,
        siteHandoverConfirmed: true,
        designPackAccepted: true,
        allPoUploaded: true,
        packageAdvancesPaid: true,
      }),
    ).toEqual({ allowed: true });

    // ServiceHub 16-day cap & [1,6,12,14,16] hold points (including holdPoints <= maxDay)
    expect(validateOccSchedule(16, [1, 6, 12, 14, 16]).valid).toBe(true);
    expect(validateOccSchedule(1, [1, 6, 12, 14, 16]).valid).toBe(false);
    expect(
      evaluateTransitionGuard('occ_schedule_within_16d', {
        isOccProject: true,
        scheduleMaxDay: 16,
        holdPointDays: [1, 6, 12, 14, 16],
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateTransitionGuard('occ_schedule_within_16d', {
        isOccProject: true,
        scheduleMaxDay: 17,
        holdPointDays: [1, 6, 12, 14, 16],
      }).allowed,
    ).toBe(false);

    expect(
      evaluateTransitionGuard('occ_schedule_within_16d', {
        isOccProject: true,
        scheduleMaxDay: 16,
        holdPointDays: [1, 4, 11, 14, 16],
      }).allowed,
    ).toBe(false);

    // Non-ServiceHub project uses template schedule > 16 days cleanly
    expect(
      evaluateTransitionGuard('occ_schedule_within_16d', {
        isOccProject: false,
        scheduleMaxDay: 30,
      }),
    ).toEqual({ allowed: true });
  });

  it('enforces post-payment NDC (DM-W450), Opening team 9025 scope (DM-W437), and generic flag lookup', () => {
    // DM-W450: NDC requires 6007 Paid
    expect(
      evaluateTransitionGuard('ndc_requires_paid_bill', {
        finalBillStatusCode: FINAL_BILL_STATUS.PASSED_TO_FINANCE,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateTransitionGuard('ch6.bill_ndc_verified', {
        finalBillStatusCode: FINAL_BILL_STATUS.PAID,
      }),
    ).toEqual({ allowed: true });

    // DM-W437: Opening team 9025 accepts 8201 and completes only accepted 8202 items
    expect(
      evaluateTransitionGuard('offered_recipient_accepts', {
        actorRoleCode: ROLE_CODE.OPENING_TEAM,
        actorUserId: 55,
        offeredRecipientUserId: 55,
        taskHandoverStatusCode: HANDOVER_OFFER_STATUS.OFFERED,
      }),
    ).toEqual({ allowed: true });

    const openingTeamBlocked = evaluateTransitionGuard('action_completed', {
      actorRoleCode: ROLE_CODE.OPENING_TEAM,
      taskHandoverStatusCode: HANDOVER_OFFER_STATUS.OFFERED,
    });
    expect(openingTeamBlocked.allowed).toBe(false);
    if (!openingTeamBlocked.allowed) expect(openingTeamBlocked.code).toBe('FORBIDDEN_ROLE');

    expect(
      evaluateTransitionGuard('action_completed', {
        actorRoleCode: ROLE_CODE.OPENING_TEAM,
        taskHandoverStatusCode: HANDOVER_OFFER_STATUS.ACCEPTED,
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateTransitionGuard('action_completed', {
        actorRoleCode: ROLE_CODE.PM,
      }),
    ).toEqual({ allowed: true });

    // Fail-closed registered guard lookup + resume_to_prior_state
    expect(evaluateTransitionGuard('tdd_part_a_submitted', {}).allowed).toBe(false);
    expect(
      evaluateTransitionGuard('tdd_part_a_submitted', {
        flags: { tdd_part_a_submitted: true },
      }),
    ).toEqual({ allowed: true });
    expect(
      evaluateTransitionGuard('tdd_part_a_submitted', {
        flags: { tdd_part_a_submitted: false },
      }).allowed,
    ).toBe(false);
    expect(evaluateTransitionGuard('unknown_unregistered_guard', { flags: { unknown_unregistered_guard: true } }).allowed).toBe(false);
    expect(
      evaluateTransitionGuard('resume_to_prior_state', {
        toCode: STORE_STATUS.SIGNED_OFF_M1,
        priorStatusCode: STORE_STATUS.SIGNED_OFF_M1,
      }),
    ).toEqual({ allowed: true });
    expect(
      evaluateTransitionGuard('resume_to_prior_state', {
        toCode: STORE_STATUS.SHORTLISTED,
        priorStatusCode: STORE_STATUS.SIGNED_OFF_M1,
      }).allowed,
    ).toBe(false);
  });
});
