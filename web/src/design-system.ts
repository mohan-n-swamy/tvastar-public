// Vendored NorthstarOps Design System loader (E7, U0).
//
// Loads `/ds/brand/styles.css`, `/ds/brand/lucide.js`, and `/ds/brand/_ds_bundle.js` against the
// application's own React instance (`window.React = React`) so hooks inside the bundled
// IIFE components share one React dispatcher.

import * as React from "react";
import { LiveBoardContext } from "./dc-runtime";

const NAMESPACE = "NorthstarOpsDesignSystem_7cbced";
const STYLES_URL = "/ds/brand/styles.css";
const LUCIDE_URL = "/ds/brand/lucide.js";
const BUNDLE_URL = "/ds/brand/_ds_bundle.js";

// biome-ignore lint/suspicious/noExplicitAny: vendored DS components accept heterogeneous props
type Namespace = Record<string, React.ComponentType<any>> & {
	__errors?: unknown[];
};

declare global {
	interface Window {
		React?: typeof React;
		lucide?: unknown;
		NorthstarOpsDesignSystem_7cbced?: Namespace;
	}
}

let loading: Promise<Namespace> | null = null;
// biome-ignore lint/suspicious/noExplicitAny: stable wrapper cache preserving component identity across renders
const wrappedCache = new Map<string, React.ComponentType<any>>();

function loadScript(src: string): Promise<void> {
	return new Promise<void>((ok, fail) => {
		const existing = document.querySelector<HTMLScriptElement>(
			`script[src="${src}"]`,
		);
		if (existing?.dataset.loaded === "1") {
			ok();
			return;
		}
		const script = document.createElement("script");
		script.src = src;
		script.onload = () => {
			script.dataset.loaded = "1";
			ok();
		};
		script.onerror = () =>
			fail(new Error(`failed to load ${src} — is web/public/ds/brand serving?`));
		document.head.appendChild(script);
	});
}

const BRAND_STYLE_ID = "tvastar-brand-tokens";

function ensureStylesheet(): void {
	if (typeof document === "undefined") return;
	if (!document.getElementById(BRAND_STYLE_ID)) {
		const style = document.createElement("style");
		style.id = BRAND_STYLE_ID;
		style.textContent =
			':root,[data-theme="dark"]{--tv-mark-fill:#F7941D;--tv-logo-ink:#FFFFFF}[data-theme="light"]{--tv-mark-fill:#E8850F;--tv-logo-ink:#232A4E}';
		document.head.appendChild(style);
	}
	if (document.querySelector(`link[href="${STYLES_URL}"]`)) return;
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = STYLES_URL;
	document.head.appendChild(link);
}

function renderTvastarRailLogo(): React.ReactElement {
	const cubeStrokeStyle: React.CSSProperties = {
		stroke: "var(--surface-card)",
		strokeWidth: "3px",
		strokeLinejoin: "round",
	};
	return React.createElement(
		"div",
		{
			style: {
				padding: "0 var(--space-sm) var(--space-sm)",
				display: "flex",
				alignItems: "center",
			},
		},
		React.createElement(
			"svg",
			{
				xmlns: "http://www.w3.org/2000/svg",
				viewBox: "24 24 472 112",
				width: 135,
				height: 32,
				role: "img",
				"aria-label": "Tvastar",
				style: { display: "block", flexShrink: 0 },
			},
			React.createElement(
				"g",
				{ transform: "translate(24,24) scale(0.8235)" },
				React.createElement(
					"g",
					{ transform: "translate(-30,-32)" },
					React.createElement("polygon", {
						fill: "var(--tv-mark-fill)",
						points: "60,34 68,50 66,58 54,58 52,50",
					}),
					React.createElement("polygon", {
						fill: "var(--tv-mark-fill)",
						points: "34,63.17 60,48 86,63.17 86,72.17 60,57 34,72.17",
					}),
					React.createElement(
						"g",
						{ transform: "matrix(1 0 0 -1 0 200)" },
						React.createElement("polygon", {
							fill: "var(--tv-mark-fill)",
							points: "60,34 68,50 66,58 54,58 52,50",
						}),
						React.createElement("polygon", {
							fill: "var(--tv-mark-fill)",
							points: "34,63.17 60,48 86,63.17 86,72.17 60,57 34,72.17",
						}),
					),
					React.createElement("polygon", {
						fill: "var(--tv-mark-fill)",
						style: cubeStrokeStyle,
						points: "60,69.665 86,84.8317 60,99.9983 34,84.8317",
					}),
					React.createElement("polygon", {
						fill: "var(--tv-mark-fill)",
						style: cubeStrokeStyle,
						points: "34,84.8317 60,99.9983 60,130.335 34,115.1683",
					}),
					React.createElement("polygon", {
						fill: "var(--tv-mark-fill)",
						style: cubeStrokeStyle,
						points: "60,99.9983 86,84.8317 86,115.1683 60,130.335",
					}),
				),
			),
			React.createElement(
				"text",
				{
					x: 96,
					y: 104,
					fill: "var(--tv-logo-ink)",
					style: {
						fontFamily: "Montserrat, var(--font-brand), sans-serif",
						fontWeight: 700,
						fontSize: "70px",
						letterSpacing: "2.45px",
					},
				},
				"TVÁSTAR",
			),
		),
	);
}

/** Load the vendored NorthstarOps design system once. Await before rendering compiled screens. (rigor: small) */
export function loadDesignSystem(): Promise<Namespace> {
	if (loading) return loading;
	loading = (async () => {
		window.React = React;
		ensureStylesheet();

		if (!window.lucide) {
			await loadScript(LUCIDE_URL);
		}

		const existing = window[NAMESPACE];
		if (existing && Object.keys(existing).length) {
			return existing;
		}

		await loadScript(BUNDLE_URL);

		const ns = window[NAMESPACE];
		if (!ns) {
			throw new Error(
				`${BUNDLE_URL} loaded but did not define window.${NAMESPACE}`,
			);
		}

		const errors = ns.__errors ?? [];
		if (errors.length) {
			throw new Error(
				`${errors.length} design-system component(s) failed to define:\n${errors
					.map((e) => `  ${String(e)}`)
					.join("\n")}`,
			);
		}
		return ns;
	})().catch((err) => {
		loading = null;
		throw err;
	});
	return loading;
}

/** Proxy exposing the vendored NorthstarOps design system components by name. */
export const DS: Namespace = new Proxy({} as Namespace, {
	get(_target, prop: string) {
		const ns = window[NAMESPACE];
		if (!ns) {
			throw new Error(
				`design system not loaded — await loadDesignSystem() before rendering DS.${prop}`,
			);
		}
		const component = ns[prop];
		if (!component) {
			const available = Object.keys(ns)
				.filter((k) => !k.startsWith("__"))
				.sort()
				.join(", ");
			throw new Error(
				`the design system defines no component "${prop}" — vendored bundle exports: ${available}`,
			);
		}
		if (prop === "TopBar" || prop === "NavRail" || prop === "Logo") {
			const cached = wrappedCache.get(prop);
			if (cached) return cached;
			// biome-ignore lint/suspicious/noExplicitAny: forwards exact DS props with optional live context override
			const Wrapped: React.FC<any> = (props) => {
				const liveCtx = React.useContext(LiveBoardContext);
				if (prop === "Logo") {
					const rawPath =
						typeof props?.assetPath === "string" && props.assetPath.trim().length > 0
							? props.assetPath.trim()
							: "/ds/brand/assets";
					const normalizedPath =
						rawPath.startsWith("/") || rawPath.startsWith("http")
							? rawPath
							: `/${rawPath}`;
					return React.createElement(component, {
						...props,
						assetPath: normalizedPath,
					});
				}
				if (prop === "TopBar" && liveCtx?.subtitleOverride) {
					return React.createElement(component, {
						...props,
						subtitle: liveCtx.subtitleOverride,
					});
				}
				if (prop === "NavRail") {
					const header =
						typeof props?.header === "string" &&
						props.header.trim().toLowerCase() === "tvastar"
							? renderTvastarRailLogo()
							: props?.header;
					return React.createElement(component, {
						...props,
						header,
						footer: liveCtx?.footerOverride ?? props?.footer,
					});
				}
				return React.createElement(component, props);
			};
			Wrapped.displayName = `LiveDS(${prop})`;
			wrappedCache.set(prop, Wrapped);
			return Wrapped;
		}
		return component;
	},
});
