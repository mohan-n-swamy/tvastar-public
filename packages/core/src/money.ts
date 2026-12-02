// packages/core/src/money.ts
// Signed bigint paise arithmetic (E3). Zero IEEE-754 float math on money.
// "Half-up" below means round half away from zero on the magnitude, so +x and -x round
// symmetrically (BigInt division alone truncates toward zero and would not).
// Pure TypeScript: no I/O, no framework imports (A1).

export interface DecimalParts {
  /** True when the value is negative (a literal `-0` normalises to non-negative). */
  readonly negative: boolean;
  /** Absolute value with the decimal point removed (`"125.500"` -> `125500n`). */
  readonly units: bigint;
  /** Number of digits after the decimal point in the source (`"125.500"` -> `3`). */
  readonly scale: number;
}

const DECIMAL_RE = /^([+-]?)(\d*)(?:\.(\d*))?$/;
const TEN = 10n;

function pow10(exponent: number): bigint {
  return TEN ** BigInt(exponent);
}

/**
 * Parses a plain decimal (`"6000"`, `"-4.25"`, `".5"`, `"12."`) without touching floats.
 * Rejects exponent form (`1e3`), thousands separators, NaN, and Infinity.
 * Numbers are parsed through their shortest decimal string; exponent forms such as `1e21`
 * or `1e-7` are rejected rather than guessed at.
 */
export function parseDecimal(input: string | number): DecimalParts {
  let text: string;
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new RangeError(`money: non-finite number is not a decimal amount`);
    }
    text = String(input);
  } else if (typeof input === 'string') {
    text = input.trim();
  } else {
    throw new TypeError('money: amount must be a string or number');
  }
  const match = DECIMAL_RE.exec(text);
  if (match === null) {
    throw new RangeError(`money: "${text}" is not a plain decimal amount`);
  }
  const sign = match[1] ?? '';
  const whole = match[2] ?? '';
  const frac = match[3] ?? '';
  if (whole.length === 0 && frac.length === 0) {
    throw new RangeError(`money: "${text}" has no digits`);
  }
  const units = BigInt(`${whole}${frac}` || '0');
  return { negative: sign === '-' && units !== 0n, units, scale: frac.length };
}

/** `round(numerator / denominator)` half away from zero; `denominator` must be positive. */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) {
    throw new RangeError('money: denominator must be positive');
  }
  const negative = numerator < 0n;
  const magnitude = negative ? -numerator : numerator;
  const rounded = (2n * magnitude + denominator) / (2n * denominator);
  return negative ? -rounded : rounded;
}

/**
 * Rupees (decimal string or number) -> signed paise.
 * Sub-paise digits round half-up: `"10.005"` -> `1001n`, `"-10.005"` -> `-1001n`.
 */
export function rupeesToPaise(input: string | number): bigint {
  const { negative, units, scale } = parseDecimal(input);
  // paise = rupees * 100 = units * 100 / 10^scale
  const paise =
    scale <= 2 ? units * pow10(2 - scale) : divRoundHalfUp(units, pow10(scale - 2));
  return negative ? -paise : paise;
}

/** Signed paise -> fixed two-decimal rupee string: `-5n` -> `"-0.05"`, `123450n` -> `"1234.50"`. */
export function paiseToRupeesString(paise: bigint): string {
  const negative = paise < 0n;
  const magnitude = negative ? -paise : paise;
  const rupees = magnitude / 100n;
  const rem = magnitude % 100n;
  const text = `${rupees.toString()}.${rem.toString().padStart(2, '0')}`;
  return negative ? `-${text}` : text;
}

/**
 * Tax on a pre-tax base: `round_half_up(amountPaise * taxBp / 10000)`.
 * `taxBp` is integer basis points (`1800` = 18.00%).
 */
export function computeTaxPaise(amountPaise: bigint, taxBp: number): bigint {
  if (!Number.isSafeInteger(taxBp) || taxBp < 0) {
    throw new RangeError('money: taxBp must be a non-negative safe integer (basis points)');
  }
  return divRoundHalfUp(amountPaise * BigInt(taxBp), 10_000n);
}

/**
 * Line total: quantity (exact decimal, e.g. NUMERIC(12,3) `"125.500"`) times a paise rate,
 * rounded half-up to whole paise. The quantity is never converted to a float.
 */
export function mulQtyPaise(qtyDecimal: string | number, ratePaise: bigint): bigint {
  const { negative, units, scale } = parseDecimal(qtyDecimal);
  const signedUnits = negative ? -units : units;
  return divRoundHalfUp(signedUnits * ratePaise, pow10(scale));
}

/** Signed paise -> JSON-safe `number`; throws outside `Number.MIN_SAFE_INTEGER..MAX_SAFE_INTEGER`. */
export function safePaiseNumber(paise: bigint): number {
  if (paise > BigInt(Number.MAX_SAFE_INTEGER) || paise < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError('money: paise amount exceeds the safe JSON integer range');
  }
  return Number(paise);
}

/** Wire `number` (safe integer paise) -> `bigint`; rejects floats and unsafe integers. */
export function paiseFromWireNumber(value: number): bigint {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError('money: wire paise must be a safe integer');
  }
  return BigInt(value);
}

/** Exact sum of signed paise values. */
export function sumPaise(values: Iterable<bigint>): bigint {
  let total = 0n;
  for (const value of values) total += value;
  return total;
}
