// rigor: small (leaf worker under repo-root .rigor.md)
// Client-side 2x DPR SVG/chart-to-PNG download helper (`29-reports.md` §2.4.2).
// Captures any rendered `<svg>` chart container at 2x DPR, appends a footer strip with
// report title, `data_as_of_utc` in IST, and active filter summary, and downloads
// `<screen_id>-<chart>-<YYYYMMDD-HHmmIST>.png` with zero API calls.

import type { UtcInstant } from '@tvastar/core';

const IST_OFFSET_MS = 330 * 60_000;
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export interface ChartPngExportOptions {
  readonly screenId: string;
  readonly chartSlug: string;
  readonly title: string;
  readonly dataAsOfUtc: UtcInstant | string;
  readonly filterSummary?: string | null;
  /** Render pixel ratio (default `2` per `29-reports.md` §2.4.2). */
  readonly dpr?: number;
  /** Canvas theme used when CSS variables cannot be resolved. */
  readonly theme?: 'dark' | 'light';
}

export interface SerializedSvg {
  readonly markup: string;
  readonly width: number;
  readonly height: number;
}

export interface PngFooterLines {
  readonly heading: string;
  readonly metaLine: string;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function parseDateOrNow(input?: string | Date): Date {
  if (input instanceof Date && Number.isFinite(input.getTime())) return input;
  if (typeof input === 'string') {
    const parsed = Date.parse(input);
    if (Number.isFinite(parsed)) return new Date(parsed);
  }
  return new Date();
}

/** Formats a UTC instant into a deterministic IST wall-clock label (`DD Mon YYYY, HH:mm IST`). */
export function formatIstTimestamp(utcInput: string | Date): string {
  const date = parseDateOrNow(utcInput);
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const day = pad2(ist.getUTCDate());
  const month = MONTH_ABBR[ist.getUTCMonth()] ?? 'Jan';
  const year = ist.getUTCFullYear();
  const hh = pad2(ist.getUTCHours());
  const mm = pad2(ist.getUTCMinutes());
  return `${day} ${month} ${year}, ${hh}:${mm} IST`;
}

function sanitizeSlug(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
}

/** Builds `<screen_id>-<chart>-<YYYYMMDD-HHmmIST>.png` using fixed UTC+05:30 arithmetic. */
export function buildChartPngFilename(
  screenId: string,
  chartSlug: string,
  asOfUtc?: string | Date,
): string {
  const date = parseDateOrNow(asOfUtc);
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const stamp =
    `${ist.getUTCFullYear()}${pad2(ist.getUTCMonth() + 1)}${pad2(ist.getUTCDate())}` +
    `-${pad2(ist.getUTCHours())}${pad2(ist.getUTCMinutes())}IST`;
  return `${sanitizeSlug(screenId, 'report')}-${sanitizeSlug(chartSlug, 'chart')}-${stamp}.png`;
}

/** Builds the two-line footer strip appended beneath the captured chart. */
export function buildPngFooterText(options: {
  readonly title: string;
  readonly dataAsOfUtc: string;
  readonly filterSummary?: string | null;
}): PngFooterLines {
  const istStamp = formatIstTimestamp(options.dataAsOfUtc);
  const heading = `${options.title.trim() || 'Tvastar report'} · Data as of ${istStamp}`;
  const filters = options.filterSummary?.trim();
  const metaLine = filters && filters.length > 0 ? `Filters: ${filters}` : 'Filters: All visible scope';
  return { heading, metaLine };
}

function resolveCssVar(source: Element, rawValue: string): string {
  if (!rawValue.includes('var(')) return rawValue;
  const computed = typeof window !== 'undefined' ? window.getComputedStyle(source) : null;
  if (!computed) return rawValue;
  return rawValue.replace(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g, (_m, varName: string, fallback?: string) => {
    const resolved = computed.getPropertyValue(varName).trim();
    if (resolved.length > 0) return resolved;
    return fallback ? fallback.trim() : '#616262';
  });
}

function inlineSvgCssVars(originalSvg: SVGSVGElement, clonedSvg: SVGSVGElement): void {
  const attrs = ['fill', 'stroke', 'color', 'stop-color', 'background', 'background-color'] as const;
  const origNodes = [originalSvg, ...Array.from(originalSvg.querySelectorAll('*'))];
  const cloneNodes = [clonedSvg, ...Array.from(clonedSvg.querySelectorAll('*'))];

  for (let i = 0; i < cloneNodes.length; i += 1) {
    const orig = origNodes[i];
    const clone = cloneNodes[i];
    if (!orig || !clone) continue;

    for (const attr of attrs) {
      const val = clone.getAttribute(attr);
      if (val && val.includes('var(')) {
        clone.setAttribute(attr, resolveCssVar(orig, val));
      }
    }

    const inlineStyle = clone.getAttribute('style');
    if (inlineStyle && inlineStyle.includes('var(')) {
      clone.setAttribute('style', resolveCssVar(orig, inlineStyle));
    }
  }
}

function measureSvg(svg: SVGSVGElement): { readonly width: number; readonly height: number } {
  const rect = typeof svg.getBoundingClientRect === 'function' ? svg.getBoundingClientRect() : null;
  if (rect && rect.width > 0 && rect.height > 0) {
    return { width: Math.ceil(rect.width), height: Math.ceil(rect.height) };
  }
  const viewBox = svg.viewBox?.baseVal;
  if (viewBox && viewBox.width > 0 && viewBox.height > 0) {
    return { width: Math.ceil(viewBox.width), height: Math.ceil(viewBox.height) };
  }
  const attrW = Number.parseFloat(svg.getAttribute('width') ?? '');
  const attrH = Number.parseFloat(svg.getAttribute('height') ?? '');
  return {
    width: Number.isFinite(attrW) && attrW > 0 ? Math.ceil(attrW) : 640,
    height: Number.isFinite(attrH) && attrH > 0 ? Math.ceil(attrH) : 260,
  };
}

/** Clones and serializes an `<svg>` node into standalone XML with resolved theme tokens. */
export function serializeSvgForPng(svg: SVGSVGElement): SerializedSvg {
  const { width, height } = measureSvg(svg);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  inlineSvgCssVars(svg, clone);
  const markup = new XMLSerializer().serializeToString(clone);
  return { markup, width, height };
}

function findSvgElement(target: SVGSVGElement | HTMLElement | null): SVGSVGElement | null {
  if (!target) return null;
  if (target instanceof SVGSVGElement || target.tagName.toLowerCase() === 'svg') {
    return target as SVGSVGElement;
  }
  return target.querySelector('svg');
}

function resolvePalette(
  svg: SVGSVGElement,
  theme: 'dark' | 'light',
): { readonly bg: string; readonly border: string; readonly heading: string; readonly muted: string; readonly font: string } {
  const fallback =
    theme === 'light'
      ? { bg: '#FFFFFF', border: '#E5E7EB', heading: '#1F2937', muted: '#616262', font: 'system-ui, sans-serif' }
      : { bg: '#111418', border: '#2A3038', heading: '#F3F4F6', muted: '#9CA3AF', font: 'system-ui, sans-serif' };
  if (typeof window === 'undefined') return fallback;
  const cs = window.getComputedStyle(svg);
  const pick = (token: string, def: string): string => {
    const val = cs.getPropertyValue(token).trim();
    return val.length > 0 ? val : def;
  };
  return {
    bg: pick('--surface-page', fallback.bg),
    border: pick('--border-subtle', fallback.border),
    heading: pick('--text-heading', fallback.heading),
    muted: pick('--text-muted', fallback.muted),
    font: pick('--font-brand', fallback.font),
  };
}

function loadSvgAsImage(markup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not rasterize chart SVG to PNG.'));
    };
    img.src = url;
  });
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

/**
 * Renders an `<svg>` chart at `2x` DPR (default) with an appended metadata footer strip
 * (report title, `data_as_of_utc` in IST, and active filter summary) and returns a PNG `Blob`.
 */
export async function renderSvgToPngBlob(
  svg: SVGSVGElement,
  options: ChartPngExportOptions,
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('PNG chart export requires a browser DOM environment.');
  }
  const dpr = Number.isFinite(options.dpr) && (options.dpr ?? 0) > 0 ? (options.dpr as number) : 2;
  const serialized = serializeSvgForPng(svg);
  const img = await loadSvgAsImage(serialized.markup);
  const palette = resolvePalette(svg, options.theme ?? 'dark');
  const footer = buildPngFooterText({
    title: options.title,
    dataAsOfUtc: options.dataAsOfUtc,
    filterSummary: options.filterSummary,
  });

  const padX = 20;
  const padTop = 16;
  const footerHeight = 56;
  const totalWidth = Math.max(serialized.width + padX * 2, 480);
  const totalHeight = padTop + serialized.height + 12 + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalWidth * dpr);
  canvas.height = Math.round(totalHeight * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable for PNG chart export.');
  }

  ctx.scale(dpr, dpr);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Draw the chart SVG at 1:1 logical pixels (2x device pixels via ctx.scale)
  ctx.drawImage(img, padX, padTop, serialized.width, serialized.height);

  // Draw footer separator & metadata strip
  const footerTop = padTop + serialized.height + 12;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, footerTop);
  ctx.lineTo(totalWidth - padX, footerTop);
  ctx.stroke();

  const maxTextWidth = totalWidth - padX * 2;
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.heading;
  ctx.font = `600 13px ${palette.font}`;
  ctx.fillText(truncateText(ctx, footer.heading, maxTextWidth), padX, footerTop + 10);

  ctx.fillStyle = palette.muted;
  ctx.font = `400 11px ${palette.font}`;
  ctx.fillText(truncateText(ctx, footer.metaLine, maxTextWidth), padX, footerTop + 30);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('PNG export failed to encode canvas output.'));
        }
      },
      'image/png',
    );
  });
}

/**
 * Captures the rendered `<svg>` inside `target` at 2x DPR, appends the IST footer strip,
 * and triggers a browser file download of `<screen_id>-<chart>-<YYYYMMDD-HHmmIST>.png`.
 */
export async function downloadChartAsPng(
  target: SVGSVGElement | HTMLElement | null,
  options: ChartPngExportOptions,
): Promise<string> {
  const svg = findSvgElement(target);
  if (!svg) {
    throw new Error('No chart SVG is rendered to export as PNG.');
  }
  const blob = await renderSvgToPngBlob(svg, options);
  const filename = buildChartPngFilename(options.screenId, options.chartSlug, options.dataAsOfUtc);

  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }

  return filename;
}
