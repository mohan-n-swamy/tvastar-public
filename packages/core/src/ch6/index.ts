// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 6 deterministic engines (slice 010-tvastra-ch6, 26-ch6 §2.4). Pure TypeScript, no I/O (A1).
 * Money is integer paise in `bigint` (E3); dates are IST calendar dates (E4).
 *
 * - bill math + line flags 9561..9564 + over-PO check   (DM-W431, DM-W434, DM-W14)
 * - Asset ID formatter / validator + category map       (DM-W452)
 * - next QR verification due date from Settings         (DM-W451)
 * - 6.M commercial + technical closure evaluator        (DM-W434, DM-W450)
 */
import { addCalendarDays, isValidIsoDate, type IsoDate } from '../india-time.js';
import { divRoundHalfUp } from '../money.js';

// ---------------------------------------------------------------------------
// Codes (E1) — seeded in 10-schema.sql §15A
// ---------------------------------------------------------------------------

export const CH6_BILL_STATUS = {
  UPLOADED: 6001,
  CHECKING: 6002,
  RETURNED: 6003,
  AWAITING_OVER_PO: 6004,
  RATIFIED: 6005,
  PASSED_TO_FINANCE: 6006,
  PAID: 6007,
  NDC_RECEIVED: 6008,
} as const;

export const CH6_HANDOVER_STATUS = {
  DRAFT: 6101,
  SUBMITTED: 6102,
  SIGNED: 6103,
  /** Retired by DM-W434 — never reachable. */
  RETIRED_AUTO_TRANSFER: 6104,
} as const;

export const CH6_LINE_FLAG = {
  MATCHES: 9561,
  QTY_EXCEEDS: 9562,
  RATE_EXCEEDS: 9563,
  EXTRA_ITEM: 9564,
} as const;
export type Ch6LineFlag = (typeof CH6_LINE_FLAG)[keyof typeof CH6_LINE_FLAG];

/** FM handover 3-calendar-day sign-off window (DM-W37, DM-W434). */
export const CH6_HANDOVER_SIGNOFF_DAYS = 3 as const;

// ---------------------------------------------------------------------------
// Bill math (pure BigInt paise)
// ---------------------------------------------------------------------------

/** Quantity text `"12.5"` -> milli-units `12500n` (NUMERIC(12,3) scale; no float math). */
export function qtyToMilli(qty: string | number): bigint {
  const text = typeof qty === 'number' ? String(qty) : qty.trim();
  const m = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(text);
  if (m === null) {
    throw new RangeError(`ch6: invalid quantity "${text}" (non-negative, max 3 decimals)`);
  }
  const whole = BigInt(m[1] ?? '0');
  const frac = BigInt((m[2] ?? '').padEnd(3, '0') || '0');
  return whole * 1000n + frac;
}

/** `qtyMilli * ratePaise / 1000`, rounded half up (E3). */
export function lineAmountPaise(qtyMilli: bigint, ratePaise: bigint): bigint {
  if (qtyMilli < 0n || ratePaise < 0n) {
    throw new RangeError('ch6: quantity and rate must be non-negative');
  }
  return divRoundHalfUp(qtyMilli * ratePaise, 1000n);
}

/** Signed variance of payable base vs PO base. */
export function poVariancePaise(payableBasePaise: bigint, poBasePaise: bigint): bigint {
  return payableBasePaise - poBasePaise;
}

/** Over-PO when payable base is strictly above PO base (`6.G` trigger, DM-W14). */
export function isOverPo(payableBasePaise: bigint, poBasePaise: bigint): boolean {
  return payableBasePaise > poBasePaise;
}

/** `roundHalfUp(basePaise * retentionBps / 10000)`. */
export function retentionPaise(basePaise: bigint, retentionBps: number): bigint {
  if (!Number.isInteger(retentionBps) || retentionBps < 0 || retentionBps > 10_000) {
    throw new RangeError('ch6: retention_bps must be an integer 0..10000');
  }
  return divRoundHalfUp(basePaise * BigInt(retentionBps), 10_000n);
}

/** Proportional GST on ratified base: `billedTax * payableBase / billedBase` (0 when nothing billed). */
export function payableTaxPaise(
  billedBasePaise: bigint,
  billedTaxPaise: bigint,
  payableBasePaise: bigint,
): bigint {
  if (billedBasePaise <= 0n) return 0n;
  return divRoundHalfUp(billedTaxPaise * payableBasePaise, billedBasePaise);
}

/** `max(0, payableBase + payableTax - settledAdvance - retention)`. */
export function dueNowPaise(input: {
  readonly payableBasePaise: bigint;
  readonly payableTaxPaise: bigint;
  readonly settledAdvancePaise: bigint;
  readonly retentionHeldPaise: bigint;
}): bigint {
  const due =
    input.payableBasePaise +
    input.payableTaxPaise -
    input.settledAdvancePaise -
    input.retentionHeldPaise;
  return due > 0n ? due : 0n;
}

export interface BillLineFlagInput {
  /** `false` for an extra uncontracted line (no matching PO line). */
  readonly hasPoLine: boolean;
  readonly poQtyMilli: bigint | null;
  readonly jmrQtyMilli: bigint | null;
  readonly billedQtyMilli: bigint;
  readonly poRatePaise: bigint | null;
  readonly billedRatePaise: bigint;
}

/**
 * Automatic line flag against PO and JMR (9561..9564). Precedence:
 * extra item (9564) > qty exceeds PO or JMR (9562) > rate exceeds PO rate (9563) > matches (9561).
 */
export function flagBillLine(input: BillLineFlagInput): Ch6LineFlag {
  if (!input.hasPoLine) return CH6_LINE_FLAG.EXTRA_ITEM;
  if (input.poQtyMilli !== null && input.billedQtyMilli > input.poQtyMilli) {
    return CH6_LINE_FLAG.QTY_EXCEEDS;
  }
  if (input.jmrQtyMilli !== null && input.billedQtyMilli > input.jmrQtyMilli) {
    return CH6_LINE_FLAG.QTY_EXCEEDS;
  }
  if (input.poRatePaise !== null && input.billedRatePaise > input.poRatePaise) {
    return CH6_LINE_FLAG.RATE_EXCEEDS;
  }
  return CH6_LINE_FLAG.MATCHES;
}

// ---------------------------------------------------------------------------
// Asset ID `<store_code>-<category_code>-<running_number>` (DM-W452)
// ---------------------------------------------------------------------------

/** 9581..9590 -> readable category segment (26-ch6 §2.2 `asset_category`). */
export const ASSET_CATEGORY_SEGMENT: Readonly<Record<number, string>> = {
  9581: 'HVAC',
  9582: 'UPS',
  9583: 'CCTV',
  9584: 'SIGN',
  9585: 'WATR',
  9586: 'CLIN',
  9587: 'IT',
  9588: 'FIRE',
  9589: 'FURN',
  9590: 'OTHR',
};

/** Mirrors DB `asset_tag_code_format_chk`. */
export const ASSET_TAG_PATTERN = /^[A-Z0-9]+(-[A-Z0-9]+)*-[A-Z]{2,6}-[0-9]{3,}$/;

export const QR_PAYLOAD_ORIGIN = 'https://tvastar.ops.example.org' as const;

export function assetCategorySegment(categoryCode: number): string {
  const seg = ASSET_CATEGORY_SEGMENT[categoryCode];
  if (seg === undefined) {
    throw new RangeError(`ch6: asset category ${categoryCode} is not in 9581..9590`);
  }
  return seg;
}

/** Mint-time formatter: store code + category segment + zero-padded (>=3 digits) running number. */
export function formatAssetTag(
  storeCode: string,
  categoryCode: number,
  runningNumber: number,
): string {
  if (!Number.isInteger(runningNumber) || runningNumber < 1) {
    throw new RangeError('ch6: asset running number must be a positive integer');
  }
  const store = storeCode.trim().toUpperCase();
  const tag = `${store}-${assetCategorySegment(categoryCode)}-${String(runningNumber).padStart(3, '0')}`;
  if (!ASSET_TAG_PATTERN.test(tag)) {
    throw new RangeError(`ch6: store code "${storeCode}" cannot form a valid asset tag`);
  }
  return tag;
}

export interface ParsedAssetTag {
  readonly storeCode: string;
  readonly categorySegment: string;
  readonly categoryCode: number | null;
  readonly runningNumber: number;
}

/** Validator: returns the parts or `null` when `tag` is not a legal immutable Asset ID. */
export function parseAssetTag(tag: string): ParsedAssetTag | null {
  if (!ASSET_TAG_PATTERN.test(tag)) return null;
  const parts = tag.split('-');
  const running = parts[parts.length - 1] ?? '';
  const segment = parts[parts.length - 2] ?? '';
  const storeCode = parts.slice(0, -2).join('-');
  const entry = Object.entries(ASSET_CATEGORY_SEGMENT).find(([, seg]) => seg === segment);
  return {
    storeCode,
    categorySegment: segment,
    categoryCode: entry ? Number(entry[0]) : null,
    runningNumber: Number(running),
  };
}

export function isValidAssetTag(tag: string): boolean {
  const parsed = parseAssetTag(tag);
  return parsed !== null && parsed.categoryCode !== null;
}

/** QR payload URL on the public host (DM-W443). */
export function assetQrUrl(assetTagCode: string): string {
  return `${QR_PAYLOAD_ORIGIN}/a/${encodeURIComponent(assetTagCode)}`;
}

// ---------------------------------------------------------------------------
// Settings qr_verification_interval_days (DM-W451)
// ---------------------------------------------------------------------------

/** Next QR check due = IST base date + Settings interval (1..365 days; never a hardcoded constant). */
export function computeNextQrDueOn(baseDateIst: IsoDate, qrVerificationIntervalDays: number): IsoDate {
  if (!isValidIsoDate(baseDateIst)) {
    throw new RangeError(`ch6: invalid IST base date "${String(baseDateIst)}"`);
  }
  if (
    !Number.isInteger(qrVerificationIntervalDays) ||
    qrVerificationIntervalDays < 1 ||
    qrVerificationIntervalDays > 365
  ) {
    throw new RangeError('ch6: qr_verification_interval_days must be an integer 1..365 (DM-W451)');
  }
  return addCalendarDays(baseDateIst, qrVerificationIntervalDays);
}

// ---------------------------------------------------------------------------
// 6.M closure evaluator
// ---------------------------------------------------------------------------

export interface ClosureInput {
  /** `final_bill.status_code` of every live (non-superseded) bill on the store. */
  readonly billStatusCodes: readonly number[];
  /** `handover_document.status_code` of the latest dossier, or `null` when none was opened. */
  readonly handoverStatusCode: number | null;
}

export interface ClosureVerdict {
  readonly commercialClosed: boolean;
  readonly technicalClosed: boolean;
  readonly commercialBlockedBy: readonly string[];
  readonly technicalBlockedBy: readonly string[];
}

/**
 * Commercial closure: >=1 bill and every bill NDC received (`6008`, post-paid NDC, DM-W450).
 * Technical closure: handover signed by City FM (`6103`). `6104` is retired and never accepted (DM-W434).
 * Retention (`6.K`) never blocks either side.
 */
export function evaluateClosure(input: ClosureInput): ClosureVerdict {
  if (input.handoverStatusCode === CH6_HANDOVER_STATUS.RETIRED_AUTO_TRANSFER) {
    throw new RangeError('RETIRED_CODE: handover status 6104 is retired (DM-W434)');
  }
  const commercialBlockedBy: string[] = [];
  if (input.billStatusCodes.length === 0) commercialBlockedBy.push('no_final_bill');
  for (const code of input.billStatusCodes) {
    if (code !== CH6_BILL_STATUS.NDC_RECEIVED) {
      commercialBlockedBy.push(`bill_status_${code}`);
    }
  }
  const technicalBlockedBy: string[] = [];
  if (input.handoverStatusCode !== CH6_HANDOVER_STATUS.SIGNED) {
    technicalBlockedBy.push(
      input.handoverStatusCode === null ? 'no_handover_document' : `handover_status_${input.handoverStatusCode}`,
    );
  }
  return {
    commercialClosed: commercialBlockedBy.length === 0,
    technicalClosed: technicalBlockedBy.length === 0,
    commercialBlockedBy,
    technicalBlockedBy,
  };
}
