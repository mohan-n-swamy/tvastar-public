// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/storage/file-watermark.ts
// Universal Tvastar server-side receipt watermarker on ALL uploaded files (DM-W465):
// - Images (image/jpeg, image/png, image/webp — both 9301 camera & 9302 uploaded files):
//   auto-rotates EXIF (`sharp({ limitInputPixels: 67_108_864 }).rotate()`), extends top canvas
//   (so zero original pixels are covered), and draws a crisp zero-font-dependency 5x7 ASCII bitmap
//   receipt banner showing authoritative Tvastar `received_at` IST date/time, email-first uploader
//   identity, version, file ID, AND server-side camera GPS / indoor no-signal red warning (M7).
// - PDFs (application/pdf): delegates to `stampPdfBuffer` (extends MediaBox/CropBox top margin across
//   all pages on unsigned PDFs; preserves PKCS#7 digital signatures on signed PDFs per DM-W154).
// - Excel .xlsx (OOXML ZIP container injection): injects `xl/worksheets/tvastar_receipt.xml` directly
//   at the ZIP container level (`node:zlib`) leaving every existing worksheet, chart, pivot table,
//   style, formula, and embedded image 100% bit-for-bit untouched (H3, M11).
// - Legacy Excel .xls: preserves formulas, number formats, dates, and styles while appending `Tvastar Receipt`.
// - CSV (text/csv): byte-level header injection preserving UTF-8 BOM and raw body encoding (cp1252/UTF-8, H2).
// - ZIP (application/zip): appends `TVASTAR_RECEIPT_STAMP.txt` with validated EOCD, DOS timestamp, and dedup (L1).

import { deflateRawSync, inflateRawSync } from 'node:zlib';
import sharp from 'sharp';
import XLSX from 'xlsx';
import { CAPTURE_SOURCE, INDIA_OFFSET_MS } from '@tvastar/core';
import {
  FILE_STAMP_STATUS,
  formatIstDateTimeSecondsLabel,
  formatUploaderIdentity,
  stampPdfBuffer,
  toAsciiSafe,
  type FileVersionStamp,
} from './pdf-stamp.js';

export interface CameraWatermarkContext {
  readonly captureSourceCode: number;
  readonly capturedAtUtc: string | null;
  readonly gpsLatE6: number | null;
  readonly gpsLngE6: number | null;
  readonly gpsAccuracyM: number | null;
  readonly onLocation: boolean | null;
  readonly distanceFromStoreM: number | null;
}

export interface WatermarkFileMeta {
  readonly originalFilename: string;
  readonly sha256: string;
  readonly camera?: CameraWatermarkContext;
}

export interface WatermarkServeResult {
  readonly bytes: Buffer;
  readonly watermarked: boolean;
  readonly kind: 'image' | 'pdf' | 'xlsx' | 'xls' | 'csv' | 'zip' | 'headers_only';
  readonly pdfSigned?: boolean;
}

const MAX_IMAGE_INPUT_PIXELS = 67_108_864; // 64 MP decompression-bomb guard (M11)

// ---------------------------------------------------------------------------
// Zero-Font-Dependency 5x7 Printable ASCII Bitmap Font (0x20..0x7E)
// ---------------------------------------------------------------------------
const GLYPHS_5X7: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00],
  '!': [0x00, 0x00, 0x5f, 0x00, 0x00],
  '"': [0x00, 0x07, 0x00, 0x07, 0x00],
  '#': [0x14, 0x7f, 0x14, 0x7f, 0x14],
  '$': [0x24, 0x2a, 0x7f, 0x2a, 0x12],
  '%': [0x23, 0x13, 0x08, 0x64, 0x62],
  '&': [0x36, 0x49, 0x55, 0x22, 0x50],
  "'": [0x00, 0x05, 0x03, 0x00, 0x00],
  '(': [0x00, 0x1c, 0x22, 0x41, 0x00],
  ')': [0x00, 0x41, 0x22, 0x1c, 0x00],
  '*': [0x14, 0x08, 0x3e, 0x08, 0x14],
  '+': [0x08, 0x08, 0x3e, 0x08, 0x08],
  ',': [0x00, 0x50, 0x30, 0x00, 0x00],
  '-': [0x08, 0x08, 0x08, 0x08, 0x08],
  '.': [0x00, 0x60, 0x60, 0x00, 0x00],
  '/': [0x20, 0x10, 0x08, 0x04, 0x02],
  '0': [0x3e, 0x51, 0x49, 0x45, 0x3e],
  '1': [0x00, 0x42, 0x7f, 0x40, 0x00],
  2: [0x42, 0x61, 0x51, 0x49, 0x46],
  3: [0x21, 0x41, 0x45, 0x4b, 0x31],
  4: [0x18, 0x14, 0x12, 0x7f, 0x10],
  5: [0x27, 0x45, 0x45, 0x45, 0x39],
  6: [0x3c, 0x4a, 0x49, 0x49, 0x30],
  7: [0x01, 0x71, 0x09, 0x05, 0x03],
  8: [0x36, 0x49, 0x49, 0x49, 0x36],
  9: [0x06, 0x49, 0x49, 0x29, 0x1e],
  ':': [0x00, 0x36, 0x36, 0x00, 0x00],
  ';': [0x00, 0x56, 0x36, 0x00, 0x00],
  '<': [0x08, 0x14, 0x22, 0x41, 0x00],
  '=': [0x14, 0x14, 0x14, 0x14, 0x14],
  '>': [0x00, 0x41, 0x22, 0x14, 0x08],
  '?': [0x02, 0x01, 0x51, 0x09, 0x06],
  '@': [0x32, 0x49, 0x79, 0x41, 0x3e],
  A: [0x7e, 0x11, 0x11, 0x11, 0x7e],
  B: [0x7f, 0x49, 0x49, 0x49, 0x36],
  C: [0x3e, 0x41, 0x41, 0x41, 0x22],
  D: [0x7f, 0x41, 0x41, 0x22, 0x1c],
  E: [0x7f, 0x49, 0x49, 0x49, 0x41],
  F: [0x7f, 0x09, 0x09, 0x09, 0x01],
  G: [0x3e, 0x41, 0x49, 0x49, 0x7a],
  H: [0x7f, 0x08, 0x08, 0x08, 0x7f],
  I: [0x00, 0x41, 0x7f, 0x41, 0x00],
  J: [0x20, 0x40, 0x41, 0x3f, 0x01],
  K: [0x7f, 0x08, 0x14, 0x22, 0x41],
  L: [0x7f, 0x40, 0x40, 0x40, 0x40],
  M: [0x7f, 0x02, 0x0c, 0x02, 0x7f],
  N: [0x7f, 0x04, 0x08, 0x10, 0x7f],
  O: [0x3e, 0x41, 0x41, 0x41, 0x3e],
  P: [0x7f, 0x09, 0x09, 0x09, 0x06],
  Q: [0x3e, 0x41, 0x51, 0x21, 0x5e],
  R: [0x7f, 0x09, 0x19, 0x29, 0x46],
  S: [0x46, 0x49, 0x49, 0x49, 0x31],
  T: [0x01, 0x01, 0x7f, 0x01, 0x01],
  U: [0x3f, 0x40, 0x40, 0x40, 0x3f],
  V: [0x1f, 0x20, 0x40, 0x20, 0x1f],
  W: [0x3f, 0x40, 0x38, 0x40, 0x3f],
  X: [0x63, 0x14, 0x08, 0x14, 0x63],
  Y: [0x07, 0x08, 0x70, 0x08, 0x07],
  Z: [0x61, 0x51, 0x49, 0x45, 0x43],
  '[': [0x00, 0x7f, 0x41, 0x41, 0x00],
  '\\': [0x02, 0x04, 0x08, 0x10, 0x20],
  ']': [0x00, 0x41, 0x41, 0x7f, 0x00],
  '^': [0x04, 0x02, 0x01, 0x02, 0x04],
  _: [0x40, 0x40, 0x40, 0x40, 0x40],
  '`': [0x00, 0x01, 0x02, 0x04, 0x00],
  a: [0x20, 0x54, 0x54, 0x54, 0x78],
  b: [0x7f, 0x48, 0x44, 0x44, 0x38],
  c: [0x38, 0x44, 0x44, 0x44, 0x20],
  d: [0x38, 0x44, 0x44, 0x48, 0x7f],
  e: [0x38, 0x54, 0x54, 0x54, 0x18],
  f: [0x08, 0x7e, 0x09, 0x01, 0x02],
  g: [0x0c, 0x52, 0x52, 0x52, 0x3e],
  h: [0x7f, 0x08, 0x04, 0x04, 0x78],
  i: [0x00, 0x44, 0x7d, 0x40, 0x00],
  j: [0x20, 0x40, 0x44, 0x3d, 0x00],
  k: [0x7f, 0x10, 0x28, 0x44, 0x00],
  l: [0x00, 0x41, 0x7f, 0x40, 0x00],
  m: [0x7c, 0x04, 0x18, 0x04, 0x78],
  n: [0x7c, 0x08, 0x04, 0x04, 0x78],
  o: [0x38, 0x44, 0x44, 0x44, 0x38],
  p: [0x7c, 0x14, 0x14, 0x14, 0x08],
  q: [0x08, 0x14, 0x14, 0x18, 0x7c],
  r: [0x7c, 0x08, 0x04, 0x04, 0x08],
  s: [0x48, 0x54, 0x54, 0x54, 0x20],
  t: [0x04, 0x3f, 0x44, 0x40, 0x20],
  u: [0x3c, 0x40, 0x40, 0x20, 0x7c],
  v: [0x1c, 0x20, 0x40, 0x20, 0x1c],
  w: [0x3c, 0x40, 0x30, 0x40, 0x3c],
  x: [0x44, 0x28, 0x10, 0x28, 0x44],
  y: [0x0c, 0x50, 0x50, 0x50, 0x3c],
  z: [0x44, 0x64, 0x54, 0x4c, 0x44],
  '{': [0x00, 0x08, 0x36, 0x41, 0x00],
  '|': [0x00, 0x00, 0x7f, 0x00, 0x00],
  '}': [0x00, 0x41, 0x36, 0x08, 0x00],
  '~': [0x08, 0x04, 0x08, 0x10, 0x08],
};

function drawBitmapTextRgba(
  buf: Buffer,
  bufWidth: number,
  bufHeight: number,
  text: string,
  startX: number,
  startY: number,
  scale: number,
  rgba: readonly [number, number, number, number],
  maxRightX: number,
): void {
  const safe = toAsciiSafe(text);
  let cursorX = startX;
  const advance = 6 * scale;
  for (let i = 0; i < safe.length; i++) {
    if (cursorX + 5 * scale > maxRightX) break;
    const ch = safe[i]!;
    const cols = GLYPHS_5X7[ch] ?? GLYPHS_5X7['?']!;
    for (let cx = 0; cx < 5; cx++) {
      const colMask = cols[cx]!;
      if (colMask === 0) continue;
      for (let ry = 0; ry < 7; ry++) {
        if ((colMask & (1 << ry)) === 0) continue;
        for (let sy = 0; sy < scale; sy++) {
          const py = startY + ry * scale + sy;
          if (py < 0 || py >= bufHeight) continue;
          for (let sx = 0; sx < scale; sx++) {
            const px = cursorX + cx * scale + sx;
            if (px < 0 || px >= bufWidth) continue;
            const idx = (py * bufWidth + px) * 4;
            buf[idx] = rgba[0];
            buf[idx + 1] = rgba[1];
            buf[idx + 2] = rgba[2];
            buf[idx + 3] = rgba[3];
          }
        }
      }
    }
    cursorX += advance;
  }
}

function fillRectRgba(
  buf: Buffer,
  bufWidth: number,
  bufHeight: number,
  x: number,
  y: number,
  w: number,
  h: number,
  rgba: readonly [number, number, number, number],
): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(bufWidth, x + w);
  const y1 = Math.min(bufHeight, y + h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const idx = (py * bufWidth + px) * 4;
      buf[idx] = rgba[0];
      buf[idx + 1] = rgba[1];
      buf[idx + 2] = rgba[2];
      buf[idx + 3] = rgba[3];
    }
  }
}

export function buildReceiptSummaryLines(
  stamp: FileVersionStamp,
  camera?: CameraWatermarkContext,
): {
  readonly receivedIst: string;
  readonly uploaderFull: string;
  readonly line1: string;
  readonly line2: string;
  readonly cameraAlertLine: string | null;
  readonly isCameraDanger: boolean;
} {
  const receivedIst = formatIstDateTimeSecondsLabel(stamp.uploaded_at_utc);
  const uploaderFull = formatUploaderIdentity(stamp.uploaded_by_name, stamp.uploaded_by_email);
  const line1 = toAsciiSafe(
    `TVASTAR RECEIVED: ${receivedIst} | UPLOADED BY: ${uploaderFull}`,
  );
  const line2 = toAsciiSafe(
    `v${stamp.version_no} | ${stamp.stamp_status_alias} | FILE ID: ${stamp.file_id}`,
  );

  let cameraAlertLine: string | null = null;
  let isCameraDanger = false;
  if (camera && camera.captureSourceCode === CAPTURE_SOURCE.CAMERA) {
    if (camera.gpsLatE6 === null || camera.gpsLngE6 === null) {
      cameraAlertLine = 'HEY: NO GPS SIGNAL INDOORS - LOCATION UNVERIFIED (SERVER CHECK)';
      isCameraDanger = true;
    } else if (camera.onLocation === false) {
      const lat = (camera.gpsLatE6 / 1_000_000).toFixed(6);
      const lng = (camera.gpsLngE6 / 1_000_000).toFixed(6);
      const dist = camera.distanceFromStoreM !== null ? `${camera.distanceFromStoreM}m` : 'off-site';
      cameraAlertLine = `HEY: NOT CLICKED ON LOCATION (${dist} from store) | ${lat}, ${lng}`;
      isCameraDanger = true;
    } else {
      const lat = (camera.gpsLatE6 / 1_000_000).toFixed(6);
      const lng = (camera.gpsLngE6 / 1_000_000).toFixed(6);
      const locTag =
        camera.onLocation === true
          ? `ON LOCATION (${camera.distanceFromStoreM ?? 0}m)`
          : 'STORE PIN NOT SET';
      cameraAlertLine = `CAMERA GPS: ${lat}, ${lng} (+/-${camera.gpsAccuracyM ?? 0}m) | ${locTag}`;
    }
  }

  return { receivedIst, uploaderFull, line1, line2, cameraAlertLine, isCameraDanger };
}

async function watermarkImageBuffer(
  rawBytes: Buffer,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  stamp: FileVersionStamp,
  camera?: CameraWatermarkContext,
): Promise<Buffer> {
  // Auto-upright EXIF orientation first and enforce 64MP decompression guard (M10, M11)
  const rotatedBuf = await sharp(rawBytes, { limitInputPixels: MAX_IMAGE_INPUT_PIXELS })
    .rotate()
    .toBuffer();
  const meta = await sharp(rotatedBuf, { limitInputPixels: MAX_IMAGE_INPUT_PIXELS }).metadata();
  const origW = Math.max(1, meta.width ?? 680);
  const targetW = Math.max(origW, 680);
  const scale = Math.max(1, Math.min(3, Math.floor(targetW / 620)));
  const glyphH = 7 * scale;
  const padY = Math.max(8, 5 * scale);
  const gapY = Math.max(6, 4 * scale);

  const summary = buildReceiptSummaryLines(stamp, camera);
  // Dedicated lines for timestamp and email-first uploader so neither ever truncates (M6)
  const drawLines: Array<{ text: string; color: readonly [number, number, number, number]; dangerBg?: boolean }> = [
    { text: `TVASTAR RECEIVED: ${summary.receivedIst}`, color: [255, 255, 255, 255] },
    { text: `UPLOADED BY: ${summary.uploaderFull}`, color: [248, 250, 252, 255] },
    { text: summary.line2, color: [203, 213, 225, 255] },
  ];
  if (summary.cameraAlertLine) {
    drawLines.push({
      text: summary.cameraAlertLine,
      color: [255, 255, 255, 255],
      dangerBg: summary.isCameraDanger,
    });
  }

  const stripH = padY * 2 + drawLines.length * glyphH + (drawLines.length - 1) * gapY;
  const strip = Buffer.alloc(targetW * stripH * 4);
  fillRectRgba(strip, targetW, stripH, 0, 0, targetW, stripH, [12, 14, 18, 255]);

  const accent: readonly [number, number, number, number] = summary.isCameraDanger
    ? [185, 28, 28, 255]
    : stamp.stamp_status_code === FILE_STAMP_STATUS.APPROVED
      ? [21, 128, 61, 255]
      : stamp.stamp_status_code === FILE_STAMP_STATUS.RETURNED ||
          stamp.stamp_status_code === FILE_STAMP_STATUS.SUPERSEDED
        ? [185, 28, 28, 255]
        : [234, 88, 12, 255];
  const barW = Math.max(5, 3 * scale);
  fillRectRgba(strip, targetW, stripH, 0, 0, barW, stripH, accent);
  fillRectRgba(strip, targetW, stripH, 0, stripH - 1, targetW, 1, [51, 65, 85, 255]);

  const textStartX = barW + Math.max(8, 5 * scale);
  const maxRightX = targetW - Math.max(6, 4 * scale);

  for (let i = 0; i < drawLines.length; i++) {
    const row = drawLines[i]!;
    const y = padY + i * (glyphH + gapY);
    if (row.dangerBg) {
      fillRectRgba(strip, targetW, stripH, barW, y - 2 * scale, targetW - barW, glyphH + 4 * scale, [185, 28, 28, 255]);
    }
    drawBitmapTextRgba(strip, targetW, stripH, row.text, textStartX, y, scale, row.color, maxRightX);
  }

  const padRight = Math.max(0, targetW - origW);
  const pipeline = sharp(rotatedBuf, { limitInputPixels: MAX_IMAGE_INPUT_PIXELS })
    .extend({
      top: stripH,
      bottom: 0,
      left: 0,
      right: padRight,
      background: { r: 12, g: 14, b: 18, alpha: 1 },
    })
    .composite([
      {
        input: strip,
        raw: { width: targetW, height: stripH, channels: 4 },
        top: 0,
        left: 0,
      },
    ]);

  if (mime === 'image/jpeg') {
    return pipeline.jpeg({ quality: 90 }).toBuffer();
  }
  if (mime === 'image/webp') {
    return pipeline.webp({ quality: 90 }).toBuffer();
  }
  return pipeline.png({ compressionLevel: 6 }).toBuffer();
}

// ---------------------------------------------------------------------------
// ZIP & OOXML (.xlsx) Container Helpers (H3, M11, L1)
// ---------------------------------------------------------------------------
const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTimeFromUtc(utcIso: string): { dosTime: number; dosDate: number } {
  const parsed = new Date(utcIso);
  const ist = Number.isNaN(parsed.getTime())
    ? new Date(Date.now() + INDIA_OFFSET_MS)
    : new Date(parsed.getTime() + INDIA_OFFSET_MS);
  const year = Math.min(2107, Math.max(1980, ist.getUTCFullYear()));
  const month = ist.getUTCMonth() + 1;
  const day = ist.getUTCDate();
  const hours = ist.getUTCHours();
  const mins = ist.getUTCMinutes();
  const secs = Math.floor(ist.getUTCSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  const dosTime = (hours << 11) | (mins << 5) | secs;
  return { dosTime, dosDate };
}

interface ZipEntryRaw {
  readonly name: string;
  readonly method: number;
  readonly flags: number;
  readonly dosTime: number;
  readonly dosDate: number;
  readonly crc: number;
  readonly compBytes: Buffer;
  readonly uncompSize: number;
}

function readStandardZipEntries(rawBytes: Buffer): ZipEntryRaw[] | null {
  if (rawBytes.length < 22) return null;
  const minPos = Math.max(0, rawBytes.length - 65557);
  let eocdOffset = -1;
  for (let i = rawBytes.length - 22; i >= minPos; i--) {
    if (rawBytes.readUInt32LE(i) === 0x06054b50) {
      const commentLen = rawBytes.readUInt16LE(i + 20);
      if (i + 22 + commentLen === rawBytes.length) {
        eocdOffset = i;
        break;
      }
    }
  }
  if (eocdOffset < 0) return null;

  const diskNo = rawBytes.readUInt16LE(eocdOffset + 4);
  const totalEntries = rawBytes.readUInt16LE(eocdOffset + 10);
  const cdSize = rawBytes.readUInt32LE(eocdOffset + 12);
  const cdOffset = rawBytes.readUInt32LE(eocdOffset + 16);
  if (
    diskNo !== 0 ||
    totalEntries >= 0xfffe ||
    cdOffset === 0xffffffff ||
    cdOffset + cdSize > eocdOffset
  ) {
    return null;
  }

  const out: ZipEntryRaw[] = [];
  let pos = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (pos + 46 > cdOffset + cdSize) return null;
    if (rawBytes.readUInt32LE(pos) !== 0x02014b50) return null;
    const flags = rawBytes.readUInt16LE(pos + 8);
    if ((flags & 0x01) !== 0) return null; // encrypted
    const method = rawBytes.readUInt16LE(pos + 10);
    const dosTime = rawBytes.readUInt16LE(pos + 12);
    const dosDate = rawBytes.readUInt16LE(pos + 14);
    const crc = rawBytes.readUInt32LE(pos + 16);
    const compSize = rawBytes.readUInt32LE(pos + 20);
    const uncompSize = rawBytes.readUInt32LE(pos + 24);
    const nameLen = rawBytes.readUInt16LE(pos + 28);
    const extraLen = rawBytes.readUInt16LE(pos + 30);
    const commentLen = rawBytes.readUInt16LE(pos + 32);
    const localOffset = rawBytes.readUInt32LE(pos + 42);
    if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
      return null;
    }
    const name = rawBytes.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    if (localOffset + 30 > eocdOffset || rawBytes.readUInt32LE(localOffset) !== 0x04034b50) {
      return null;
    }
    const lNameLen = rawBytes.readUInt16LE(localOffset + 26);
    const lExtraLen = rawBytes.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > eocdOffset) return null;
    const compBytes = Buffer.from(rawBytes.subarray(dataStart, dataStart + compSize));
    out.push({
      name,
      method,
      flags: flags & ~0x08, // normalize data-descriptor bit since sizes/CRC are in header
      dosTime,
      dosDate,
      crc,
      compBytes,
      uncompSize,
    });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

function writeStandardZipEntries(entries: readonly ZipEntryRaw[]): Buffer {
  const localChunks: Buffer[] = [];
  const cdChunks: Buffer[] = [];
  let offset = 0;

  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const lh = Buffer.alloc(30 + nameBuf.length);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(e.flags, 6);
    lh.writeUInt16LE(e.method, 8);
    lh.writeUInt16LE(e.dosTime, 10);
    lh.writeUInt16LE(e.dosDate, 12);
    lh.writeUInt32LE(e.crc, 14);
    lh.writeUInt32LE(e.compBytes.length, 18);
    lh.writeUInt32LE(e.uncompSize, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    nameBuf.copy(lh, 30);

    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(e.flags, 8);
    cd.writeUInt16LE(e.method, 10);
    cd.writeUInt16LE(e.dosTime, 12);
    cd.writeUInt16LE(e.dosDate, 14);
    cd.writeUInt32LE(e.crc, 16);
    cd.writeUInt32LE(e.compBytes.length, 20);
    cd.writeUInt32LE(e.uncompSize, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    nameBuf.copy(cd, 46);

    localChunks.push(lh, e.compBytes);
    cdChunks.push(cd);
    offset += lh.length + e.compBytes.length;
  }

  const cdBuf = Buffer.concat(cdChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, cdBuf, eocd]);
}

function decodeZipXmlEntry(e: ZipEntryRaw): string | null {
  if (e.uncompSize > 8 * 1024 * 1024) return null;
  if (e.method === 0) return e.compBytes.toString('utf8');
  if (e.method === 8) {
    return inflateRawSync(e.compBytes, { maxOutputLength: 8 * 1024 * 1024 }).toString('utf8');
  }
  return null;
}

function makeDeflatedZipEntry(name: string, utf8Content: string, dosTime: number, dosDate: number): ZipEntryRaw {
  const raw = Buffer.from(utf8Content, 'utf8');
  const comp = deflateRawSync(raw);
  return {
    name,
    method: 8,
    flags: 0x0800, // UTF-8 filename
    dosTime,
    dosDate,
    crc: crc32(raw),
    compBytes: comp,
    uncompSize: raw.length,
  };
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Injects `xl/worksheets/tvastar_receipt.xml` directly into the `.xlsx` OOXML ZIP archive (H3, M11).
 * Leaves 100% of existing worksheets, formulas, charts, pivot tables, styles, and embedded images
 * byte-for-bit untouched with zero AST re-serialization!
 */
function watermarkXlsxContainer(
  rawBytes: Buffer,
  stamp: FileVersionStamp,
  meta: WatermarkFileMeta,
): Buffer | null {
  const entries = readStandardZipEntries(rawBytes);
  if (!entries) return null;

  const byName = new Map(entries.map((e) => [e.name, e]));
  const ctEntry = byName.get('[Content_Types].xml');
  const wbEntry = byName.get('xl/workbook.xml');
  const relsEntry = byName.get('xl/_rels/workbook.xml.rels');
  if (!ctEntry || !wbEntry || !relsEntry) return null;

  const ctXml = decodeZipXmlEntry(ctEntry);
  const wbXml = decodeZipXmlEntry(wbEntry);
  const relsXml = decodeZipXmlEntry(relsEntry);
  if (!ctXml || !wbXml || !relsXml) return null;

  const { dosTime, dosDate } = dosDateTimeFromUtc(stamp.uploaded_at_utc);
  const { receivedIst, uploaderFull } = buildReceiptSummaryLines(stamp, meta.camera);

  const receiptPairs: ReadonlyArray<readonly [string, string]> = [
    ['Tvastar Receipt Field', 'Recorded Value'],
    ['Tvastar Received At (IST)', receivedIst],
    ['Tvastar Received At (UTC)', stamp.uploaded_at_utc],
    ['Uploaded By (Login Email)', stamp.uploaded_by_email ?? 'N/A'],
    ['Uploaded By (Tvastar User)', stamp.uploaded_by_name],
    ['Uploaded By (Combined)', uploaderFull],
    ['File ID', stamp.file_id],
    ['Original Filename', meta.originalFilename],
    ['Original SHA-256', meta.sha256],
    ['Version', `v${stamp.version_no}`],
    ['Approval / Evidence Status', `${stamp.stamp_status_code} (${stamp.stamp_status_alias})`],
    ['Guidance', stamp.action_line],
  ];

  const rowXml = receiptPairs
    .map(
      ([k, v], i) =>
        `<row r="${i + 1}"><c r="A${i + 1}" t="inlineStr"><is><t>${escapeXml(k)}</t></is></c><c r="B${i + 1}" t="inlineStr"><is><t>${escapeXml(v)}</t></is></c></row>`,
    )
    .join('');
  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowXml}</sheetData></worksheet>`;

  const partPath = '/xl/worksheets/tvastar_receipt.xml';
  const entryPath = 'xl/worksheets/tvastar_receipt.xml';
  const relId = 'rIdTvastarReceipt';

  const newCtXml = ctXml.includes(partPath)
    ? ctXml
    : ctXml.replace(
        /<\/Types\s*>/i,
        `<Override PartName="${partPath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
      );
  if (!ctXml.includes(partPath) && newCtXml === ctXml) return null;

  const isStrictOoxml =
    wbXml.includes('http://purl.oclc.org/ooxml/spreadsheetml/main') ||
    relsXml.includes('http://purl.oclc.org/ooxml/officeDocument/relationships');
  const relsWsType = isStrictOoxml
    ? 'http://purl.oclc.org/ooxml/officeDocument/relationships/worksheet'
    : 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet';
  const relsNsUri = isStrictOoxml
    ? 'http://purl.oclc.org/ooxml/officeDocument/relationships'
    : 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const sheetMainNs = isStrictOoxml
    ? 'http://purl.oclc.org/ooxml/spreadsheetml/main'
    : 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const finalSheetXml = sheetXml.replace(
    'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    sheetMainNs,
  );

  const cleanedRels = relsXml.replace(
    /<Relationship\b[^>]*\bId\s*=\s*["']rIdTvastarReceipt["'][^>]*\/>/gi,
    '',
  );
  const newRelsXml = cleanedRels.replace(
    /<\/Relationships\s*>/i,
    `<Relationship Id="${relId}" Type="${relsWsType}" Target="worksheets/tvastar_receipt.xml"/></Relationships>`,
  );
  if (newRelsXml === cleanedRels) return null;

  // Strip any prior 'Tvastar Receipt' <sheet .../> element (single or double quoted) and compute max sheetId + 1
  const cleanedWb = wbXml.replace(
    /<sheet\b[^>]*\bname\s*=\s*["']Tvastar Receipt["'][^>]*\/>/gi,
    '',
  );
  let maxSheetId = 0;
  for (const m of cleanedWb.matchAll(/\bsheetId\s*=\s*["'](\d+)["']/g)) {
    maxSheetId = Math.max(maxSheetId, Number(m[1]));
  }
  const hasRootRPrefix = /\bxmlns:r\s*=\s*["'][^"']+["']/.test(cleanedWb);
  const localRNsAttr = hasRootRPrefix ? '' : ` xmlns:r="${relsNsUri}"`;
  const newWbXml = cleanedWb.replace(
    /<\/sheets\s*>/i,
    `<sheet name="Tvastar Receipt" sheetId="${maxSheetId + 1}"${localRNsAttr} r:id="${relId}"/></sheets>`,
  );
  if (newWbXml === cleanedWb) return null;

  const updatedEntries: ZipEntryRaw[] = [];
  for (const e of entries) {
    if (e.name === entryPath) continue;
    if (e.name === '[Content_Types].xml') {
      updatedEntries.push(makeDeflatedZipEntry(e.name, newCtXml, dosTime, dosDate));
    } else if (e.name === 'xl/workbook.xml') {
      updatedEntries.push(makeDeflatedZipEntry(e.name, newWbXml, dosTime, dosDate));
    } else if (e.name === 'xl/_rels/workbook.xml.rels') {
      updatedEntries.push(makeDeflatedZipEntry(e.name, newRelsXml, dosTime, dosDate));
    } else {
      updatedEntries.push(e); // 100% bit-for-bit untouched!
    }
  }
  updatedEntries.push(makeDeflatedZipEntry(entryPath, finalSheetXml, dosTime, dosDate));
  return writeStandardZipEntries(updatedEntries);
}

/**
 * Lossless OLE2 Compound Binary File + BIFF8 `Workbook` stream container injection for `.xls` (N1).
 * Never runs SheetJS `XLSX.write` on the workbook: all existing worksheet substreams (formulas,
 * >255-char SST strings, charts, pivot tables, styles, date formats) and all sibling OLE2 streams
 * (`_VBA_PROJECT_CUR` macros, summary properties, embedded objects) remain bit-for-bit intact.
 */
function watermarkBiff8XlsContainer(
  rawBytes: Buffer,
  stamp: FileVersionStamp,
  meta: WatermarkFileMeta,
): Buffer | null {
  const cfb = XLSX.CFB.read(rawBytes, { type: 'buffer' });
  const entry = XLSX.CFB.find(cfb, 'Workbook') ?? XLSX.CFB.find(cfb, 'Book');
  if (!entry || !entry.content) return null;

  const src = Buffer.isBuffer(entry.content)
    ? Buffer.from(entry.content)
    : Buffer.from(entry.content as Uint8Array);
  // Require BIFF8 Workbook Globals BOF (record 0x0809, version 0x0600, substream 0x0005)
  if (src.length < 20 || src.readUInt16LE(0) !== 0x0809) return null;
  const bofLen = src.readUInt16LE(2);
  if (bofLen < 4 || src.readUInt16LE(4) !== 0x0600 || src.readUInt16LE(6) !== 0x0005) {
    return null;
  }

  interface BiffRecMeta {
    id: number;
    len: number;
    pos: number;
    subIdx: number;
    depth: number;
  }
  const recs: BiffRecMeta[] = [];
  const substreams: Array<{ start: number; end: number }> = [];
  let pos = 0;
  let depth = 0;
  let subIdx = -1;

  while (pos + 4 <= src.length) {
    const id = src.readUInt16LE(pos);
    const len = src.readUInt16LE(pos + 2);
    if (pos + 4 + len > src.length) return null;
    if (depth === 0 && id === 0x0809) {
      subIdx = substreams.length;
      substreams.push({ start: pos, end: pos + 4 + len });
    }
    if (id === 0x0809) depth++;
    // Encrypted workbook (FILEPASS 0x002F): do not mutate encrypted streams
    if (depth === 1 && subIdx === 0 && id === 0x002f) return null;
    recs.push({ id, len, pos, subIdx, depth });
    if (id === 0x000a && depth > 0) {
      depth--;
      if (depth === 0 && subIdx >= 0) {
        substreams[subIdx]!.end = pos + 4 + len;
      }
    }
    pos += 4 + len;
  }
  if (pos !== src.length || depth !== 0 || substreams.length < 2) return null;

  const boundsheets = recs.filter((r) => r.subIdx === 0 && r.depth === 1 && r.id === 0x0085);
  if (boundsheets.length === 0) return null;

  const readBoundsheetName = (r: BiffRecMeta): string => {
    const body = src.subarray(r.pos + 4, r.pos + 4 + r.len);
    if (body.length < 8) return '';
    const cch = body[6] ?? 0;
    const grbit = body[7] ?? 0;
    if ((grbit & 1) === 0) {
      return body.subarray(8, Math.min(body.length, 8 + cch)).toString('latin1');
    }
    return body.subarray(8, Math.min(body.length, 8 + cch * 2)).toString('utf16le');
  };

  let effectiveEnd = src.length;
  let skipRecPos = -1;
  const lastBs = boundsheets[boundsheets.length - 1]!;
  if (
    readBoundsheetName(lastBs).trim().toLowerCase() === 'tvastar receipt' &&
    substreams.length === boundsheets.length + 1
  ) {
    const lastSub = substreams[substreams.length - 1]!;
    if (lastBs.len >= 4 && src.readUInt32LE(lastBs.pos + 4) === lastSub.start) {
      effectiveEnd = lastSub.start;
      skipRecPos = lastBs.pos;
    }
  }

  const insertAfterRec = skipRecPos >= 0 ? boundsheets[boundsheets.length - 2] : lastBs;
  if (!insertAfterRec) return null;

  const sheetName = 'Tvastar Receipt';
  const newBs = Buffer.alloc(4 + 8 + sheetName.length);
  newBs.writeUInt16LE(0x0085, 0);
  newBs.writeUInt16LE(8 + sheetName.length, 2);
  newBs.writeUInt32LE(0, 4); // lbPlyPos filled once prefix length is known
  newBs.writeUInt8(0x00, 8); // visible
  newBs.writeUInt8(0x00, 9); // worksheet
  newBs.writeUInt8(sheetName.length, 10);
  newBs.writeUInt8(0x00, 11); // compressed Latin-1
  newBs.write(sheetName, 12, 'ascii');

  const insertPos = insertAfterRec.pos + 4 + insertAfterRec.len;
  const delta = newBs.length - (skipRecPos >= 0 ? lastBs.len + 4 : 0);

  // Patch the only 3 BIFF8 record types carrying absolute Workbook stream FilePointers ([MS-XLS] §2.1.7.20.3):
  // BOUNDSHEET8 (0x0085), EXTSST (0x00FF), and worksheet INDEX (0x020B).
  const chunks: Buffer[] = [];
  for (const r of recs) {
    if (r.pos >= effectiveEnd) break;
    if (r.pos === skipRecPos) continue;
    const rawRec = Buffer.from(src.subarray(r.pos, r.pos + 4 + r.len));
    if (r.subIdx === 0 && r.depth === 1 && r.id === 0x0085 && rawRec.length >= 8) {
      const oldOff = rawRec.readUInt32LE(4);
      if (oldOff >= insertPos) rawRec.writeUInt32LE(oldOff + delta, 4);
    } else if (r.subIdx === 0 && r.depth === 1 && r.id === 0x00ff && rawRec.length >= 6) {
      for (let off = 6; off + 8 <= rawRec.length; off += 8) {
        const ib = rawRec.readUInt32LE(off);
        if (ib >= insertPos) rawRec.writeUInt32LE(ib + delta, off);
      }
    } else if (r.subIdx > 0 && r.depth === 1 && r.id === 0x020b && rawRec.length >= 20) {
      const ibXf = rawRec.readUInt32LE(16);
      if (ibXf >= insertPos) rawRec.writeUInt32LE(ibXf + delta, 16);
      for (let off = 20; off + 4 <= rawRec.length; off += 4) {
        const dbc = rawRec.readUInt32LE(off);
        if (dbc >= insertPos) rawRec.writeUInt32LE(dbc + delta, off);
      }
    }
    chunks.push(rawRec);
    if (r.pos === insertAfterRec.pos) {
      chunks.push(newBs);
    }
  }

  const prefixLen = chunks.reduce((sum, b) => sum + b.length, 0);
  newBs.writeUInt32LE(prefixLen, 4);

  const { receivedIst, uploaderFull } = buildReceiptSummaryLines(stamp, meta.camera);
  const receiptRows: ReadonlyArray<readonly [string, string]> = [
    ['Tvastar Receipt Field', 'Recorded Value'],
    ['Tvastar Received At (IST)', receivedIst],
    ['Tvastar Received At (UTC)', stamp.uploaded_at_utc],
    ['Uploaded By (Login Email)', stamp.uploaded_by_email ?? 'N/A'],
    ['Uploaded By (Tvastar User)', stamp.uploaded_by_name],
    ['Uploaded By (Combined)', uploaderFull],
    ['File ID', stamp.file_id],
    ['Original Filename', meta.originalFilename],
    ['Original SHA-256', meta.sha256],
    ['Version', `v${stamp.version_no}`],
    ['Status', `${stamp.stamp_status_code} (${stamp.stamp_status_alias})`],
    ['Guidance', stamp.action_line],
  ];

  const sheetRecs: Buffer[] = [];
  const bof = Buffer.alloc(20);
  bof.writeUInt16LE(0x0809, 0);
  bof.writeUInt16LE(16, 2);
  bof.writeUInt16LE(0x0600, 4);
  bof.writeUInt16LE(0x0010, 6);
  bof.writeUInt16LE(0x0dbb, 8);
  bof.writeUInt16LE(0x07cc, 10);
  bof.writeUInt32LE(0, 12);
  bof.writeUInt32LE(0x00000006, 16);
  sheetRecs.push(bof);

  const dim = Buffer.alloc(18);
  dim.writeUInt16LE(0x0200, 0);
  dim.writeUInt16LE(14, 2);
  dim.writeUInt32LE(0, 4);
  dim.writeUInt32LE(receiptRows.length, 8);
  dim.writeUInt16LE(0, 12);
  dim.writeUInt16LE(2, 14);
  dim.writeUInt16LE(0, 16);
  sheetRecs.push(dim);

  receiptRows.forEach(([k, v], rIdx) => {
    [k, v].forEach((val, cIdx) => {
      const ascii = toAsciiSafe(val).slice(0, 512);
      const rec = Buffer.alloc(4 + 9 + ascii.length);
      rec.writeUInt16LE(0x0204, 0); // LABEL (inline string, zero SST mutation)
      rec.writeUInt16LE(9 + ascii.length, 2);
      rec.writeUInt16LE(rIdx, 4);
      rec.writeUInt16LE(cIdx, 6);
      rec.writeUInt16LE(0x000f, 8); // mandatory BIFF8 default cell XF
      rec.writeUInt16LE(ascii.length, 10);
      rec.writeUInt8(0x00, 12); // compressed ASCII/Latin-1
      rec.write(ascii, 13, 'ascii');
      sheetRecs.push(rec);
    });
  });

  // Mandatory BIFF8 WINDOW2 record (0x023E, [MS-XLS] §2.4.353) so desktop Excel opens without repair warning (M-1)
  const win2 = Buffer.alloc(22);
  win2.writeUInt16LE(0x023e, 0);
  win2.writeUInt16LE(18, 2);
  win2.writeUInt16LE(0x02b6, 4); // gridlines + row/col headings + zero values + default hdr color (not selected)
  win2.writeUInt16LE(0, 6); // rwTop = 0
  win2.writeUInt16LE(0, 8); // colLeft = 0
  win2.writeUInt32LE(0x00000040, 10); // icvHdr = default palette index 64
  win2.writeUInt16LE(0, 14); // wScaleSLV
  win2.writeUInt16LE(0, 16); // wScaleNormal
  win2.writeUInt32LE(0, 18); // reserved
  sheetRecs.push(win2);

  const eof = Buffer.alloc(4);
  eof.writeUInt16LE(0x000a, 0);
  eof.writeUInt16LE(0, 2);
  sheetRecs.push(eof);

  const outStream = Buffer.concat([...chunks, ...sheetRecs]);
  entry.content = outStream;
  entry.size = outStream.length;
  const written = XLSX.CFB.write(cfb, { type: 'buffer' }) as Buffer;
  return Buffer.isBuffer(written) ? written : Buffer.from(written);
}

/** Byte-preserving CSV receipt header: preserves UTF-8/UTF-16 BOM, deduplicates on re-serve, and never re-encodes cp1252/legacy body bytes (H2). */
function watermarkCsvBuffer(
  rawBytes: Buffer,
  stamp: FileVersionStamp,
  camera?: CameraWatermarkContext,
): Buffer {
  const { line1, line2 } = buildReceiptSummaryLines(stamp, camera);
  let offset = 0;
  let bom: Buffer = Buffer.alloc(0);
  if (
    rawBytes.length >= 3 &&
    rawBytes[0] === 0xef &&
    rawBytes[1] === 0xbb &&
    rawBytes[2] === 0xbf
  ) {
    bom = rawBytes.subarray(0, 3);
    offset = 3;
  } else if (
    rawBytes.length >= 2 &&
    ((rawBytes[0] === 0xff && rawBytes[1] === 0xfe) ||
      (rawBytes[0] === 0xfe && rawBytes[1] === 0xff))
  ) {
    // UTF-16LE / UTF-16BE CSV: encode header & strip prior `# TVASTAR RECEIVED:` in matching endianness
    const isLe = rawBytes[0] === 0xff;
    const encodeU16 = (s: string): Buffer => {
      const b = Buffer.alloc(s.length * 2);
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (isLe) b.writeUInt16LE(code, i * 2);
        else b.writeUInt16BE(code, i * 2);
      }
      return b;
    };
    const u16Marker = encodeU16('# TVASTAR RECEIVED:');
    const u16Lf = encodeU16('\n');
    let u16Off = 2;
    while (
      u16Off + u16Marker.length <= rawBytes.length &&
      rawBytes.subarray(u16Off, u16Off + u16Marker.length).equals(u16Marker)
    ) {
      let nl = -1;
      for (let p = u16Off; p + 2 <= rawBytes.length; p += 2) {
        if (rawBytes[p] === u16Lf[0] && rawBytes[p + 1] === u16Lf[1]) {
          nl = p;
          break;
        }
      }
      if (nl < 0) {
        u16Off = rawBytes.length;
        break;
      }
      u16Off = nl + 2;
    }
    const headerU16 = encodeU16(`# ${line1} | ${line2}\r\n`);
    return Buffer.concat([rawBytes.subarray(0, 2), headerU16, rawBytes.subarray(u16Off)]);
  }

  // Strip any existing ASCII `# TVASTAR RECEIVED:...` header lines at byte level
  const prefixMarker = Buffer.from('# TVASTAR RECEIVED:', 'ascii');
  while (
    offset + prefixMarker.length <= rawBytes.length &&
    rawBytes.subarray(offset, offset + prefixMarker.length).equals(prefixMarker)
  ) {
    const nl = rawBytes.indexOf(0x0a, offset);
    if (nl < 0) {
      offset = rawBytes.length;
      break;
    }
    offset = nl + 1;
  }

  const headerBuf = Buffer.from(`# ${line1} | ${line2}\n`, 'ascii');
  return Buffer.concat([bom, headerBuf, rawBytes.subarray(offset)]);
}

function watermarkZipBuffer(
  rawBytes: Buffer,
  stamp: FileVersionStamp,
  meta: WatermarkFileMeta,
): Buffer | null {
  const entries = readStandardZipEntries(rawBytes);
  if (!entries) return null;

  const { dosTime, dosDate } = dosDateTimeFromUtc(stamp.uploaded_at_utc);
  const { receivedIst, uploaderFull } = buildReceiptSummaryLines(stamp, meta.camera);
  const stampText = [
    'TVASTAR UPLOAD RECEIPT WATERMARK',
    `Tvastar Received At (IST): ${receivedIst}`,
    `Tvastar Received At (UTC): ${stamp.uploaded_at_utc}`,
    `Uploaded By (Login Email): ${stamp.uploaded_by_email ?? 'N/A'}`,
    `Uploaded By (Tvastar User): ${stamp.uploaded_by_name}`,
    `Uploaded By (Combined): ${uploaderFull}`,
    `File ID: ${stamp.file_id}`,
    ['Original Filename', meta.originalFilename].join(': '),
    `Original SHA-256: ${meta.sha256}`,
    `Version: v${stamp.version_no}`,
    `Status: ${stamp.stamp_status_code} (${stamp.stamp_status_alias})`,
    `Guidance: ${stamp.action_line}`,
    '',
  ].join('\n');

  const kept = entries.filter((e) => e.name !== 'TVASTAR_RECEIPT_STAMP.txt');
  kept.push(makeDeflatedZipEntry('TVASTAR_RECEIPT_STAMP.txt', stampText, dosTime, dosDate));
  return writeStandardZipEntries(kept);
}

export async function watermarkUploadedFileOnServe(
  rawBytes: Buffer,
  mime: string,
  stamp: FileVersionStamp,
  meta: WatermarkFileMeta,
): Promise<WatermarkServeResult> {
  const norm = (mime.split(';')[0] ?? '').trim().toLowerCase();

  if (norm === 'application/pdf') {
    const res = await stampPdfBuffer(rawBytes, stamp);
    return {
      bytes: res.bytes,
      watermarked: res.stamped,
      kind: 'pdf',
      pdfSigned: res.signed,
    };
  }

  if (norm === 'image/jpeg' || norm === 'image/png' || norm === 'image/webp') {
    try {
      const out = await watermarkImageBuffer(rawBytes, norm, stamp, meta.camera);
      return { bytes: out, watermarked: true, kind: 'image' };
    } catch {
      return { bytes: rawBytes, watermarked: false, kind: 'headers_only' };
    }
  }

  if (norm === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    try {
      const out = watermarkXlsxContainer(rawBytes, stamp, meta);
      if (out) {
        return { bytes: out, watermarked: true, kind: 'xlsx' };
      }
    } catch {
      // Corrupt/encrypted OOXML archive: fall back cleanly to original bytes + receipt headers (N4)
    }
    return { bytes: rawBytes, watermarked: false, kind: 'headers_only' };
  }

  if (norm === 'application/vnd.ms-excel') {
    try {
      const out = watermarkBiff8XlsContainer(rawBytes, stamp, meta);
      if (out) {
        return { bytes: out, watermarked: true, kind: 'xls' };
      }
    } catch {
      // Encrypted/non-BIFF8 OLE2 workbook: fall back cleanly to original bytes + receipt headers (N1)
    }
    return { bytes: rawBytes, watermarked: false, kind: 'headers_only' };
  }

  if (norm === 'text/csv') {
    return {
      bytes: watermarkCsvBuffer(rawBytes, stamp, meta.camera),
      watermarked: true,
      kind: 'csv',
    };
  }

  if (norm === 'application/zip' || norm === 'application/x-zip-compressed') {
    try {
      const zipped = watermarkZipBuffer(rawBytes, stamp, meta);
      if (zipped) {
        return { bytes: zipped, watermarked: true, kind: 'zip' };
      }
    } catch {
      // Zip64 / encrypted ZIP: fall back to receipt headers
    }
  }

  return { bytes: rawBytes, watermarked: false, kind: 'headers_only' };
}
