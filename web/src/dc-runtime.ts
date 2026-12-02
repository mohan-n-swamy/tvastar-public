// Runtime primitives that compiled `.dc.html` screens render against.
//
// `R` (expression resolver) and `S` (CSS string -> React.CSSProperties) are transcribed
// directly from the vendored canvas runtime (`design/boards/support.js`) so compiled TSX
// preserves exact canvas binding and layout semantics.

import * as React from "react";

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*/;
const NUMBER_RE = /^-?\d+(\.\d+)?$/;
// DM-W307 (M2, R8, Low 6): Redacts ₹ / Rs. / INR amounts, UTR references, and bare Indian lakh/crore shorthand ("10.8 L", "10 Lakh", "1.2 Crore") without clipping "Late fee".
const COMMERCIAL_PREFIXED_RE =
	/(?:₹|(?:\bRs\.?|\bINR)\s*(?=\d))\s*[\d,]+(?:\.\d+)?(?:\s*(?:L|Cr|K|lakh|lakhs|crore|crores|paise)\b)?|\bUTR(?:\s+|:\s*)[A-Za-z0-9-]{4,}/gi;
const COMMERCIAL_BARE_UNIT_RE =
	/\b\d+(?:,\d+)*(?:\.\d+)?\s*(?:L|Cr|[Ll]akhs?|[Cc]rores?)\b/g;

// Policy threshold literals allowed in house rules / InfoTip copy even on live routes (when commercialAllowed=true)
const HOUSE_RULE_CAP_LITERAL_RE =
	/^(?:₹\s*12(?:\s*lakh|,00,000)|₹\s*6(?:\s*lakh|,00,000))$/i;

const FIXTURE_STORE_NAME_RE =
	/\b(?:Parkside \d+|Southgate \d+|Midtown \d+|Oakridge \d+|Northwood \d+|Greenwood \d+|Westside \d+|Ridgeview ServiceHub)\b/g;
const FIXTURE_STORE_CODE_RE = /\bBLR-\d{3,4}\b/g;

// Structural/navigation arrays in renderVals() preserved on live routes; all other renderVals() arrays are demo store data cleared unless supplied in `live` (R1).
const CHROME_ARRAY_KEYS = new Set<string>([
	"railGroups",
	"stages",
	"legend",
	"rules",
	"tabs",
	"subnav",
	"filters",
	"groups",
	"cols",
	"columns",
	"zones",
	"steps",
	"nav",
	"links",
	"prompts",
	"asks",
	"sections",
	"qrCells",
	"bands",
]);

export type Vals = Record<string, unknown>;

export interface LiveBoardChromeOverrides {
	readonly subtitleOverride?: string | null;
	readonly footerOverride?: string | null;
}

export const LiveBoardContext =
	React.createContext<LiveBoardChromeOverrides | null>(null);

export function redactCommercialString(
	text: string,
	commercialAllowed: boolean,
): string {
	if (commercialAllowed) return text;
	return text
		.replace(COMMERCIAL_PREFIXED_RE, "—")
		.replace(COMMERCIAL_BARE_UNIT_RE, "—");
}

function scrubLiveFixtureText(
	text: string,
	liveStoreName: string | null,
	liveStoreCode: string | null,
	preserveHouseCaps: boolean,
): string {
	let out = text.replace(
		FIXTURE_STORE_NAME_RE,
		liveStoreName ?? "Scoped store",
	);
	out = out.replace(FIXTURE_STORE_CODE_RE, liveStoreCode ?? "STORE");
	if (preserveHouseCaps && HOUSE_RULE_CAP_LITERAL_RE.test(out.trim())) {
		return out;
	}
	return out
		.replace(COMMERCIAL_PREFIXED_RE, "—")
		.replace(COMMERCIAL_BARE_UNIT_RE, "—");
}

/** Fail-closed commercial visibility check (M1, DM-W307): defaults to `false` unless explicitly `true`. */
export function isCommercialAllowed(vals: Vals): boolean {
	if (!vals || typeof vals !== "object") return false;
	if ("__commercialAllowed" in vals) {
		return vals.__commercialAllowed === true;
	}
	if ("commercialAllowed" in vals) {
		return vals.commercialAllowed === true;
	}
	return false;
}

function parensWrapWhole(expr: string): boolean {
	let depth = 0;
	for (let i = 0; i < expr.length - 1; i++) {
		if (expr[i] === "(") depth++;
		else if (expr[i] === ")") {
			depth--;
			if (depth === 0) return false;
		}
	}
	return true;
}

function findTopLevelEquality(
	expr: string,
): { index: number; op: string } | null {
	let depth = 0;
	for (let i = 0; i < expr.length; i++) {
		const c = expr[i];
		if (c === "[" || c === "(") depth++;
		else if (c === "]" || c === ")") depth--;
		else if (depth === 0 && (c === "=" || c === "!") && expr[i + 1] === "=") {
			if (i > 0 && (expr[i - 1] === "=" || expr[i - 1] === "!")) continue;
			if (!expr.slice(0, i).trim()) continue;
			const op = expr[i + 2] === "=" ? `${c}==` : `${c}=`;
			return { index: i, op };
		}
	}
	return null;
}

function resolvePath(vals: Vals, expr: string): unknown {
	const head = expr.match(IDENT_RE);
	if (!head) return undefined;
	// biome-ignore lint/suspicious/noExplicitAny: dynamic path lookup from compiled board templates
	let cur: any = vals == null ? undefined : vals[head[0]];
	let i = head[0].length;
	while (i < expr.length) {
		if (expr[i] === ".") {
			const m =
				expr.slice(i + 1).match(IDENT_RE) || expr.slice(i + 1).match(/^\d+/);
			if (!m) return undefined;
			cur = cur == null ? undefined : cur[m[0]];
			i += 1 + m[0].length;
		} else if (expr[i] === "[") {
			let depth = 1;
			let j = i + 1;
			while (j < expr.length && depth > 0) {
				if (expr[j] === "[") depth++;
				else if (expr[j] === "]") {
					depth--;
					if (depth === 0) break;
				}
				j++;
			}
			if (depth !== 0) return undefined;
			const key = R(vals, expr.slice(i + 1, j));
			cur = cur == null ? undefined : cur[key];
			i = j + 1;
		} else {
			return undefined;
		}
	}
	return cur;
}

/** Resolve one `{{ ... }}` expression against the flat vals object. */
// biome-ignore lint/suspicious/noExplicitAny: template expressions resolve dynamically to values, strings, or handlers
export function R(vals: Vals, src: string): any {
	const expr = String(src).trim();
	if (!expr) return undefined;
	if (
		expr[0] === "(" &&
		expr[expr.length - 1] === ")" &&
		parensWrapWhole(expr)
	) {
		return R(vals, expr.slice(1, -1));
	}
	const eq = findTopLevelEquality(expr);
	if (eq) {
		const lv = R(vals, expr.slice(0, eq.index));
		const rv = R(vals, expr.slice(eq.index + eq.op.length));
		switch (eq.op) {
			case "===":
				return lv === rv;
			case "!==":
				return lv !== rv;
			case "==":
				// biome-ignore lint/suspicious/noDoubleEquals: preserves canvas runtime == semantics
				return lv == rv;
			default:
				// biome-ignore lint/suspicious/noDoubleEquals: preserves canvas runtime != semantics
				return lv != rv;
		}
	}
	if (expr[0] === "!") return !R(vals, expr.slice(1));
	if (expr === "true") return true;
	if (expr === "false") return false;
	if (expr === "null") return null;
	if (expr === "undefined") return undefined;
	if (NUMBER_RE.test(expr)) return Number(expr);
	if (
		expr.length >= 2 &&
		(expr[0] === '"' || expr[0] === "'") &&
		expr[expr.length - 1] === expr[0]
	) {
		return expr.slice(1, -1);
	}
	return resolvePath(vals, expr);
}

/** Resolve an attribute that interleaves literal text with `{{ ... }}` holes. */
export function Rs(vals: Vals, parts: readonly string[]): string {
	const joined = parts
		.map((s, i) => (i & 1 ? (R(vals, s) ?? "") : s))
		.join("");
	return Tc(vals, joined);
}

const kebabToCamel = (s: string): string =>
	s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** Convert a dynamic CSS style string (or pass through a style object) to React.CSSProperties. */
export function S(css: unknown): React.CSSProperties {
	if (css && typeof css === "object") return css as React.CSSProperties;
	const o: Record<string, string> = {};
	if (typeof css !== "string") return o as React.CSSProperties;
	for (const decl of css.split(";")) {
		const i = decl.indexOf(":");
		if (i < 0) continue;
		const prop = decl.slice(0, i).trim();
		o[prop.startsWith("--") ? prop : kebabToCamel(prop)] = decl
			.slice(i + 1)
			.trim();
	}
	return o as React.CSSProperties;
}

/** Coerce non-array `sc-for` lists to `[]` without throwing. */
export function Arr(v: unknown): unknown[] {
	return Array.isArray(v) ? v : [];
}

const HOST_STYLE_PROPS = new Set([
	"position",
	"left",
	"right",
	"top",
	"bottom",
	"inset",
	"width",
	"height",
	"z-index",
	"transform",
]);

/** Filter a bound `style` on `<x-import>` / `<dc-import>` down to positional host properties. */
export function HostStyle(css: unknown): React.CSSProperties {
	const all = S(css) as Record<string, string>;
	const kept: Record<string, string> = {};
	for (const [k, v] of Object.entries(all)) {
		if (
			HOST_STYLE_PROPS.has(k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))
		) {
			kept[k] = v;
		}
	}
	return (
		Object.keys(kept).length ? kept : { display: "contents" }
	) as React.CSSProperties;
}

const PRESERVED_SCALAR_KEYS = new Set<string>(["theme", "state"]);

function scrubNestedObjectStrings(
	val: unknown,
	liveStoreName: string | null,
	liveStoreCode: string | null,
): unknown {
	if (typeof val === "string") {
		return scrubLiveFixtureText(val, liveStoreName, liveStoreCode, false);
	}
	if (Array.isArray(val)) {
		return val.map((item) =>
			scrubNestedObjectStrings(item, liveStoreName, liveStoreCode),
		);
	}
	if (val && typeof val === "object") {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
			out[k] = scrubNestedObjectStrings(v, liveStoreName, liveStoreCode);
		}
		return out;
	}
	return val;
}

/** Base class extended by compiled board logic scripts (rigor: small). */
// biome-ignore lint/suspicious/noExplicitAny: generic base class for dynamically typed compiled screens
export class DCLogic<P = any, State = any> extends React.Component<P, State> {
	constructor(props: P) {
		super(props);
		this.state = {} as State;
	}

	renderVals(): Vals {
		return {};
	}

	protected vals(): Vals {
		const p = (this.props ?? {}) as unknown as Vals;
		const live =
			p.live && typeof p.live === "object" && !Array.isArray(p.live)
				? (p.live as Vals)
				: {};
		const isLiveRoute = live.__liveRoute === true || p.__liveRoute === true;
		const commercialAllowed =
			"commercialAllowed" in p ? p.commercialAllowed === true : false;
		const baseVals = this.renderVals();
		const liveStoreName =
			typeof live.storeName === "string" && live.storeName.trim().length > 0
				? live.storeName.trim()
				: null;
		const liveStoreCode =
			typeof live.storeCode === "string" && live.storeCode.trim().length > 0
				? live.storeCode.trim()
				: null;

		// R1: When mounted on a live application route, strip un-overridden mock data arrays
		// and scrub mock store names, mock store codes, and mock figures across ALL scalar strings in baseVals.
		if (isLiveRoute) {
			for (const [k, val] of Object.entries(baseVals)) {
				if (k in live) continue;
				if (Array.isArray(val) && !CHROME_ARRAY_KEYS.has(k)) {
					baseVals[k] = [];
				} else if (typeof val === "string" && !PRESERVED_SCALAR_KEYS.has(k)) {
					baseVals[k] = scrubLiveFixtureText(
						val,
						liveStoreName,
						liveStoreCode,
						false,
					);
				} else if (val && typeof val === "object" && !Array.isArray(val)) {
					baseVals[k] = scrubNestedObjectStrings(
						val,
						liveStoreName,
						liveStoreCode,
					);
				}
			}
		} else if (liveStoreName) {
			for (const [k, val] of Object.entries(baseVals)) {
				if (!(k in live) && typeof val === "string" && !PRESERVED_SCALAR_KEYS.has(k)) {
					baseVals[k] = val.replace(FIXTURE_STORE_NAME_RE, liveStoreName);
				}
			}
		}

		return {
			...p,
			...baseVals,
			...live,
			__liveRoute: isLiveRoute,
			__commercialAllowed: commercialAllowed,
		};
	}
}

/** Spread helper for `dc-props` on imported components (`live` & `commercialAllowed` forwarded, fail-closed). */
export function DcProps(
	v: unknown,
	parentVals?: Vals,
): Record<string, unknown> {
	const base =
		v && typeof v === "object" ? { ...(v as Record<string, unknown>) } : {};
	if (parentVals && !("commercialAllowed" in base)) {
		base.commercialAllowed = isCommercialAllowed(parentVals);
	}
	if (parentVals && parentVals.__liveRoute === true && !("__liveRoute" in base)) {
		base.__liveRoute = true;
	}
	if (parentVals && typeof parentVals.storeName === "string" && !("storeName" in base)) {
		base.storeName = parentVals.storeName;
	}
	if (parentVals && typeof parentVals.storeCode === "string" && !("storeCode" in base)) {
		base.storeCode = parentVals.storeCode;
	}
	return base;
}

/**
 * Render a literal string from a compiled `.dc.html` board that contains commercial figures or fixture store names/codes.
 * - On live routes (`__liveRoute === true`), replaces hardcoded fixture store names/codes with live store labels
 *   and dashes mock store rupee totals unless it is a house-rule cap (`₹12 lakh`, `₹6 lakh`) (R1).
 * - Always enforces DM-W307 redaction when `!commercialAllowed`.
 */
export function Tc(vals: Vals, literal: string): string {
	const commercial = isCommercialAllowed(vals);
	if (vals && vals.__liveRoute === true && vals.__hasLiveBoardTotals !== true) {
		const liveStoreName =
			typeof vals.storeName === "string" && vals.storeName.trim().length > 0
				? vals.storeName.trim()
				: null;
		const liveStoreCode =
			typeof vals.storeCode === "string" && vals.storeCode.trim().length > 0
				? vals.storeCode.trim()
				: null;
		const scrubbed = scrubLiveFixtureText(
			literal,
			liveStoreName,
			liveStoreCode,
			true,
		);
		return redactCommercialString(scrubbed, commercial);
	}
	return redactCommercialString(literal, commercial);
}

/** Render a `{{ ... }}` hole in text position with `<span className="sc-interp">` for scalars. */
export function T(vals: Vals, src: string): React.ReactNode {
	const v = R(vals, src);
	if (v === undefined) return null;
	if (React.isValidElement(v) || Array.isArray(v)) {
		return React.createElement(React.Fragment, null, v);
	}
	if (v === null || typeof v === "boolean") return null;
	const str = redactCommercialString(String(v), isCommercialAllowed(vals));
	return React.createElement("span", { className: "sc-interp" }, str);
}
