// packages/core/src/india-time.ts
// Deterministic IST (Asia/Kolkata, UTC+05:30, no DST) calendar-day primitives,
// deadline computation, and 1-calendar-day undo window evaluation.
// Source: specs/015-tvastra-lld/14-worker-and-clocks.md §2.1, §2.2, §2.5.
// Pure TypeScript: no wall-clock calls, no I/O, no framework imports (A1, E4).

import type { IsoDate } from './api/envelope.js';
import { UNDO_WINDOW_CALENDAR_DAYS } from './codes.js';

export type { IsoDate } from './api/envelope.js';

export const INDIA_TIME_ZONE = 'Asia/Kolkata' as const;
export const INDIA_OFFSET_MINUTES = 330 as const; // UTC+05:30, no DST
export const INDIA_OFFSET_MS = INDIA_OFFSET_MINUTES * 60 * 1000; // 19_800_000
export const MS_PER_DAY = 86_400_000 as const;

const ISO_DATE_STRICT_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface IsoDateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function daysInMonth(year: number, month: number): number {
  // Day 0 of next month is the last day of `month` (1-based).
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

function formatUtcDate(d: Date): IsoDate {
  return `${pad4(d.getUTCFullYear())}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** True when `value` is a syntactically and calendrically valid `YYYY-MM-DD` date. */
export function isValidIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_STRICT_RE.exec(value);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  return true;
}

/** Parses and validates a `YYYY-MM-DD` string into integer year/month/day parts. */
export function parseIsoDateParts(dateIst: IsoDate): IsoDateParts {
  const match = ISO_DATE_STRICT_RE.exec(dateIst);
  if (match === null) {
    throw new RangeError(`india-time: invalid ISO date "${dateIst}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`india-time: non-existent calendar date "${dateIst}"`);
  }
  return { year, month, day };
}

function toValidDate(utc: Date | string): Date {
  const d = utc instanceof Date ? utc : new Date(utc);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`india-time: invalid UTC instant "${String(utc)}"`);
  }
  return d;
}

/**
 * Converts a UTC instant (`Date` or ISO-8601 string) to its IST (`UTC+05:30`) calendar date.
 * Never depends on host OS timezone or locale.
 */
export function indiaDateFromInstant(utc: Date | string): IsoDate {
  const instant = toValidDate(utc);
  const shifted = new Date(instant.getTime() + INDIA_OFFSET_MS);
  return formatUtcDate(shifted);
}

/**
 * Constructs the exact UTC `Date` corresponding to an IST wall-clock date and time.
 * Example: `indiaDateTimeToUtc('2026-11-26', 22, 0, 0)` -> `2026-11-26T16:30:00.000Z`.
 */
export function indiaDateTimeToUtc(
  dateIst: IsoDate,
  hh: number,
  mm: number,
  ss = 0,
  ms = 0,
): Date {
  const { year, month, day } = parseIsoDateParts(dateIst);
  if (!Number.isInteger(hh) || hh < 0 || hh > 23) {
    throw new RangeError(`india-time: hour must be an integer 0..23 (got ${hh})`);
  }
  if (!Number.isInteger(mm) || mm < 0 || mm > 59) {
    throw new RangeError(`india-time: minute must be an integer 0..59 (got ${mm})`);
  }
  if (!Number.isInteger(ss) || ss < 0 || ss > 59) {
    throw new RangeError(`india-time: second must be an integer 0..59 (got ${ss})`);
  }
  if (!Number.isInteger(ms) || ms < 0 || ms > 999) {
    throw new RangeError(`india-time: millisecond must be an integer 0..999 (got ${ms})`);
  }
  const utcMs = Date.UTC(year, month - 1, day, hh, mm, ss, ms) - INDIA_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Exact signed calendar-day difference `endIst - startIst` (DM-W310: calendar days only,
 * zero holiday list). Uses UTC midnight arithmetic so DST never perturbs the result.
 */
export function diffCalendarDays(startIst: IsoDate, endIst: IsoDate): number {
  const s = parseIsoDateParts(startIst);
  const e = parseIsoDateParts(endIst);
  const utcStart = Date.UTC(s.year, s.month - 1, s.day);
  const utcEnd = Date.UTC(e.year, e.month - 1, e.day);
  return Math.round((utcEnd - utcStart) / MS_PER_DAY);
}

/** Adds signed integer calendar days to an IST `YYYY-MM-DD` date. */
export function addCalendarDays(dateIst: IsoDate, days: number): IsoDate {
  if (!Number.isInteger(days)) {
    throw new RangeError(`india-time: days must be an integer (got ${days})`);
  }
  const { year, month, day } = parseIsoDateParts(dateIst);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * MS_PER_DAY);
  return formatUtcDate(shifted);
}

/**
 * Adds signed integer calendar months to an IST `YYYY-MM-DD` date, clamping day-of-month
 * to the target month's last day (e.g. `2024-02-29` + 12 months -> `2025-02-28`).
 */
export function addCalendarMonths(dateIst: IsoDate, months: number): IsoDate {
  if (!Number.isInteger(months)) {
    throw new RangeError(`india-time: months must be an integer (got ${months})`);
  }
  const { year, month, day } = parseIsoDateParts(dateIst);
  const zeroBased = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(zeroBased / 12);
  const targetMonth = zeroBased - targetYear * 12 + 1;
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return `${pad4(targetYear)}-${pad2(targetMonth)}-${pad2(clampedDay)}`;
}

/** True when `dateIst` falls on a Monday in IST (weekly pack cadence, DM-W423). */
export function isMondayIst(dateIst: IsoDate): boolean {
  const { year, month, day } = parseIsoDateParts(dateIst);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 1;
}

/** True when `dateIst` is the 1st of its calendar month in IST (monthly pack cadence). */
export function isFirstOfMonthIst(dateIst: IsoDate): boolean {
  const { day } = parseIsoDateParts(dateIst);
  return day === 1;
}

/**
 * True when server receipt is at or after the IST cutoff (default `22:00:00 IST` for 4.C
 * daily reports, DM-W19, DM-W25). Strictly before cutoff is on time.
 */
export function isLateReceiptIst(
  receivedAtUtc: Date | string,
  reportDateIst: IsoDate,
  cutoffHh = 22,
  cutoffMm = 0,
  cutoffSs = 0,
): boolean {
  const receivedMs = toValidDate(receivedAtUtc).getTime();
  const cutoffMs = indiaDateTimeToUtc(reportDateIst, cutoffHh, cutoffMm, cutoffSs).getTime();
  return receivedMs >= cutoffMs;
}

// ---------------------------------------------------------------------------
// Deadline computation (14-worker-and-clocks.md §2.2)
// ---------------------------------------------------------------------------

export type DeadlineAnchorKind =
  | 'calendar_days_from_receipt' // anchorUtc + maxDays * 86_400_000 ms (exact 24h * N)
  | 'same_ist_day_end' // 23:59:59 IST on anchor's IST calendar date (18:29:59 UTC)
  | 'fixed_ist_cutoff_today' // e.g. 4.C daily report: 22:00:00 IST (16:30:00 UTC)
  | 'fixed_ist_cutoff_next_day' // e.g. 4.D PM confirm: next IST date 12:00:00 IST (06:30:00 UTC)
  | 'date_end_of_day_ist' // e.g. 7.A visit / 7.C..F event: due_on 23:59:59 IST
  | 'schedule_day_offset_ist' // addCalendarDays(constructionStartIst, dayOffset - 1) at 23:59:59 IST (DM-W447)
  | 'no_limit'; // due_at = NULL; remind every 3 calendar days (DM-W356, DM-W372)

export interface ComputeDueAtOptions {
  readonly cutoffHourIst?: number;
  readonly cutoffMinuteIst?: number;
  readonly cutoffSecondIst?: number;
  readonly anchorDateIst?: IsoDate;
}

/**
 * Pure deadline calculator matching `14-worker-and-clocks.md` §2.2.
 * All clocks anchor on server receipt (`anchorUtc`) or an explicit IST calendar date.
 */
export function computeDueAtUtc(
  anchorUtc: Date | string,
  limitDays: number | null,
  kind: DeadlineAnchorKind,
  options: ComputeDueAtOptions = {},
): Date | null {
  if (kind === 'no_limit') {
    return null;
  }

  const anchor = toValidDate(anchorUtc);

  switch (kind) {
    case 'calendar_days_from_receipt': {
      if (limitDays === null) {
        return null;
      }
      if (!Number.isInteger(limitDays) || limitDays < 0) {
        throw new RangeError(
          `india-time: calendar_days_from_receipt requires a non-negative integer limitDays (got ${limitDays})`,
        );
      }
      return new Date(anchor.getTime() + limitDays * MS_PER_DAY);
    }

    case 'same_ist_day_end': {
      const dateIst = options.anchorDateIst ?? indiaDateFromInstant(anchor);
      return indiaDateTimeToUtc(dateIst, 23, 59, 59);
    }

    case 'fixed_ist_cutoff_today': {
      const dateIst = options.anchorDateIst ?? indiaDateFromInstant(anchor);
      return indiaDateTimeToUtc(
        dateIst,
        options.cutoffHourIst ?? 22,
        options.cutoffMinuteIst ?? 0,
        options.cutoffSecondIst ?? 0,
      );
    }

    case 'fixed_ist_cutoff_next_day': {
      const baseDateIst = options.anchorDateIst ?? indiaDateFromInstant(anchor);
      const nextDateIst = addCalendarDays(baseDateIst, 1);
      return indiaDateTimeToUtc(
        nextDateIst,
        options.cutoffHourIst ?? 12,
        options.cutoffMinuteIst ?? 0,
        options.cutoffSecondIst ?? 0,
      );
    }

    case 'date_end_of_day_ist': {
      const dateIst = options.anchorDateIst ?? indiaDateFromInstant(anchor);
      return indiaDateTimeToUtc(dateIst, 23, 59, 59);
    }

    case 'schedule_day_offset_ist': {
      if (limitDays === null || !Number.isInteger(limitDays) || limitDays < 1) {
        throw new RangeError(
          `india-time: schedule_day_offset_ist requires a 1-based integer dayOffset (got ${String(limitDays)})`,
        );
      }
      const constructionStartIst = options.anchorDateIst ?? indiaDateFromInstant(anchor);
      const targetDateIst = addCalendarDays(constructionStartIst, limitDays - 1);
      return indiaDateTimeToUtc(targetDateIst, 23, 59, 59);
    }
  }
}

// ---------------------------------------------------------------------------
// 1-IST-calendar-day store cancel/close undo window (DM-W420, DM-W438, §2.5)
// ---------------------------------------------------------------------------

export interface UndoWindowVerdict {
  readonly canUndo: boolean;
  readonly markedDateIst: IsoDate;
  readonly lastUndoDateIst: IsoDate; // addCalendarDays(markedDateIst, 1)
  readonly expiresAtUtc: Date; // 23:59:59 IST on lastUndoDateIst (expires at 00:00:00 IST next day)
  readonly calendarDaysElapsed: number;
  readonly guardReason: 'UNDO_WINDOW_EXPIRED' | null;
}

/**
 * Evaluates whether a Retail Head `1008` Cancelled / `1009` Closed mark is still within
 * the 1-IST-calendar-day undo window (`diffCalendarDays(markedDateIst, todayIst) <= 1`).
 * Shared by API guard `retail_head_undo_within_1_day` and Worker Job 11.
 */
export function evaluateUndoWindow(
  markedAtUtc: Date | string,
  nowUtc: Date | string,
): UndoWindowVerdict {
  const markedDateIst = indiaDateFromInstant(markedAtUtc);
  const todayIst = indiaDateFromInstant(nowUtc);
  const calendarDaysElapsed = diffCalendarDays(markedDateIst, todayIst);
  const lastUndoDateIst = addCalendarDays(markedDateIst, UNDO_WINDOW_CALENDAR_DAYS);
  const expiresAtUtc = indiaDateTimeToUtc(lastUndoDateIst, 23, 59, 59);
  const canUndo = calendarDaysElapsed <= UNDO_WINDOW_CALENDAR_DAYS;

  return {
    canUndo,
    markedDateIst,
    lastUndoDateIst,
    expiresAtUtc,
    calendarDaysElapsed,
    guardReason: canUndo ? null : 'UNDO_WINDOW_EXPIRED',
  };
}
