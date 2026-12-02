// packages/core/src/files/validate.ts
// Structural file validation and magic-byte sniffing in pure memory (A1).
// Zero node:fs, database, or HTTP framework imports; browser-safe dynamic builtin lookup for zlib.

interface ZlibModuleLike {
  inflateSync(buf: Uint8Array, options?: { maxOutputLength?: number }): Buffer;
  inflateRawSync(buf: Uint8Array, options?: { maxOutputLength?: number }): Buffer;
}

let cachedZlib: ZlibModuleLike | null | undefined;
function getOptionalZlib(): ZlibModuleLike | null {
  if (cachedZlib !== undefined) return cachedZlib;
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  if (typeof proc?.getBuiltinModule === 'function') {
    cachedZlib = (proc.getBuiltinModule('node:zlib') as ZlibModuleLike | undefined) ?? null;
    return cachedZlib;
  }
  cachedZlib = null;
  return null;
}

export type BinaryInput = Uint8Array | ArrayBuffer | Buffer;

export type SniffedMime =
  | 'application/pdf'
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  | 'application/vnd.ms-excel'
  | 'application/zip'
  | 'video/mp4'
  | 'video/quicktime'
  | 'video/webm'
  | 'application/acad'
  | 'application/postscript'
  | 'text/csv';

export type FileValidationErrorCode =
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_FAILED';

export interface FileValidationSuccess {
  ok: true;
  mime: SniffedMime;
  sizeBytes: number;
  details?: {
    width?: number;
    height?: number;
    durationSec?: number;
    entryCount?: number;
  };
}

export interface FileValidationFailure {
  ok: false;
  status: 413 | 415 | 422;
  errorCode: FileValidationErrorCode;
  reason: string;
  message: string;
}

export type FileValidationResult = FileValidationSuccess | FileValidationFailure;

export interface ValidateDocumentOptions {
  expectedMime?: string;
  allowedMimes?: readonly string[];
  maxBytes?: number;
  maxVideoSeconds?: number;
}

export class FileValidationError extends Error {
  readonly status: 413 | 415 | 422;
  readonly errorCode: FileValidationErrorCode;
  readonly reason: string;

  constructor(failure: FileValidationFailure) {
    super(failure.message);
    this.name = 'FileValidationError';
    this.status = failure.status;
    this.errorCode = failure.errorCode;
    this.reason = failure.reason;
  }
}

const DEFAULT_MAX_BYTES = 30 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_PNG_INFLATE_BYTES = 64 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 500;
const MAX_ZIP_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_ZIP_RATIO = 100;
const MAX_FILENAME_LENGTH = 180;

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] as const;
const MP4_BRANDS = new Set(['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'M4V ', 'mp71']);
const ZIP_DISALLOWED_EXT = /\.(?:exe|bat|cmd|sh|js|vbs|ps1|msi|dll|scr|xlsm|docm)$/i;
const OFFICE_MACRO_ENTRY = /(?:^|\/)vbaProject\.bin$|\.(?:xlsm|docm)$/i;

const PDF_ACTIVE_CONTENT_RE =
  /\/(?:JavaScript|JS|Launch|OpenAction|AA|RichMedia|EmbeddedFile|XFA)(?=[\s/<>[\]()\x00]|$)/;

const PNG_ALLOWED_DEPTHS: Record<number, readonly number[]> = {
  0: [1, 2, 4, 8, 16],
  2: [8, 16],
  3: [1, 2, 4, 8],
  4: [8, 16],
  6: [8, 16],
};

const PNG_CHANNELS: Record<number, number> = {
  0: 1,
  2: 3,
  3: 1,
  4: 2,
  6: 4,
};

function toBuffer(input: BinaryInput): Buffer {
  if (Buffer.isBuffer(input)) return input;
  if (input instanceof ArrayBuffer) return Buffer.from(input);
  return Buffer.from(input.buffer, input.byteOffset, input.byteLength);
}

function normalizeMimeAlias(mime: string): string {
  const lower = mime.trim().toLowerCase().split(';')[0]?.trim() ?? '';
  if (lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'application/csv') return 'text/csv';
  return lower;
}

function hasPrefix(bytes: Buffer, sig: readonly number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let idx = 0; idx < bytes.length; idx++) {
    crc ^= bytes[idx]!;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryMeta {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function parseZipCentralDirectory(bytes: Buffer): ZipEntryMeta[] | null {
  if (bytes.length < 22) return null;
  const searchStart = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= searchStart; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const entryCount = bytes.readUInt16LE(eocdOffset + 10);
  const cdSize = bytes.readUInt32LE(eocdOffset + 12);
  const cdOffset = bytes.readUInt32LE(eocdOffset + 16);
  if (cdOffset + cdSize > eocdOffset) return null;

  const entries: ZipEntryMeta[] = [];
  let cursor = cdOffset;
  const cdEnd = cdOffset + cdSize;
  for (let i = 0; i < entryCount; i++) {
    if (cursor + 46 > cdEnd) return null;
    if (
      bytes[cursor] !== 0x50 ||
      bytes[cursor + 1] !== 0x4b ||
      bytes[cursor + 2] !== 0x01 ||
      bytes[cursor + 3] !== 0x02
    ) {
      return null;
    }
    const compressionMethod = bytes.readUInt16LE(cursor + 10);
    const compressedSize = bytes.readUInt32LE(cursor + 20);
    const uncompressedSize = bytes.readUInt32LE(cursor + 24);
    const nameLen = bytes.readUInt16LE(cursor + 28);
    const extraLen = bytes.readUInt16LE(cursor + 30);
    const commentLen = bytes.readUInt16LE(cursor + 32);
    const localHeaderOffset = bytes.readUInt32LE(cursor + 42);
    const nameStart = cursor + 46;
    const nextCursor = nameStart + nameLen + extraLen + commentLen;
    if (nextCursor > cdEnd) return null;

    const name = bytes.toString('utf8', nameStart, nameStart + nameLen);
    entries.push({
      name,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
    cursor = nextCursor;
  }
  return entries;
}

function isLikelyUtf8Csv(bytes: Buffer): boolean {
  if (bytes.length === 0) return false;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    if (b === 0x00) return false;
    if (b < 0x09 || (b > 0x0d && b < 0x20 && b !== 0x1b)) return false;
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return false;
  }
  return text.trim().length > 0;
}

/** Validate basename safety (15-files-and-parse.md §5.1). */
export function validateFilename(
  filename: string,
): { ok: true; name: string } | { ok: false; reason: string } {
  const trimmed = filename.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_FILENAME_LENGTH) {
    return { ok: false, reason: 'invalid_filename_length' };
  }
  if (trimmed === '.' || trimmed === '..' || trimmed.includes('..')) {
    return { ok: false, reason: 'filename_path_traversal' };
  }
  if (/[/\\\u0000-\u001f\u007f]/.test(trimmed)) {
    return { ok: false, reason: 'filename_invalid_characters' };
  }
  return { ok: true, name: trimmed };
}

/** Sniff MIME strictly from raw file bytes (never trusting extensions or headers). */
export function sniffMime(input: BinaryInput): SniffedMime | null {
  const bytes = toBuffer(input);
  if (bytes.length === 0) return null;

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (hasPrefix(bytes, PNG_MAGIC)) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-') {
    return 'application/pdf';
  }
  if (hasPrefix(bytes, OLE2_MAGIC)) {
    return 'application/vnd.ms-excel';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    const entries = parseZipCentralDirectory(bytes);
    if (entries) {
      const names = new Set(entries.map((e) => e.name));
      if (names.has('[Content_Types].xml') && names.has('xl/workbook.xml')) {
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      }
    }
    return 'application/zip';
  }
  if (bytes.length >= 12 && bytes.toString('ascii', 4, 8) === 'ftyp') {
    const brand = bytes.toString('ascii', 8, 12);
    if (brand === 'qt  ') return 'video/quicktime';
    if (MP4_BRANDS.has(brand)) return 'video/mp4';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3 &&
    bytes.subarray(0, Math.min(bytes.length, 64)).toString('ascii').toLowerCase().includes('webm')
  ) {
    return 'video/webm';
  }
  if (bytes.length >= 6 && bytes.toString('ascii', 0, 4) === 'AC10') {
    return 'application/acad';
  }
  if (
    (bytes.length >= 10 && bytes.toString('ascii', 0, 10) === '%!PS-Adobe') ||
    (bytes.length >= 4 &&
      bytes[0] === 0xc5 &&
      bytes[1] === 0xd0 &&
      bytes[2] === 0xd3 &&
      bytes[3] === 0xc6)
  ) {
    return 'application/postscript';
  }
  if (isLikelyUtf8Csv(bytes)) {
    return 'text/csv';
  }
  return null;
}

function fail(
  status: 413 | 415 | 422,
  errorCode: FileValidationErrorCode,
  reason: string,
  message: string,
): FileValidationFailure {
  return { ok: false, status, errorCode, reason, message };
}

function validatePdf(bytes: Buffer): FileValidationResult {
  const value = bytes.toString('latin1');
  if (
    !/^%PDF-(?:1\.[0-7]|2\.0)(?:\r|\n)/.test(value) ||
    !/\b\d+\s+\d+\s+obj\b/.test(value) ||
    !/\bendobj\b/.test(value) ||
    !/\/Root\s+\d+\s+\d+\s+R\b/.test(value)
  ) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_pdf', 'PDF structure is incomplete or corrupt.');
  }
  const xrefMatch = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(value);
  if (!xrefMatch || xrefMatch[1] === undefined) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_pdf', 'PDF is missing a valid startxref trailer.');
  }
  const xrefOffset = Number(xrefMatch[1]);
  if (
    !Number.isSafeInteger(xrefOffset) ||
    xrefOffset < 9 ||
    xrefOffset >= bytes.length ||
    !/^(?:xref\b|\d+\s+\d+\s+obj\b)/.test(value.slice(xrefOffset))
  ) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_pdf', 'PDF startxref offset is invalid.');
  }
  const decodedNames = value.replace(/#([0-9a-f]{2})/gi, (_, hex: string) =>
    String.fromCharCode(parseInt(hex, 16)),
  );
  if (PDF_ACTIVE_CONTENT_RE.test(decodedNames)) {
    return fail(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'pdf_active_content_blocked',
      'PDF contains blocked active content (JavaScript, Launch, OpenAction, EmbeddedFile, or XFA).',
    );
  }
  return { ok: true, mime: 'application/pdf', sizeBytes: bytes.length };
}

function validatePng(bytes: Buffer): FileValidationResult {
  if (bytes.length < 45 || !hasPrefix(bytes, PNG_MAGIC)) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid PNG signature or truncated file.');
  }
  let offset = 8;
  let sawHeader = false;
  let sawData = false;
  let width = 0;
  let height = 0;
  let bitsPerPixel = 0;
  let interlaced = false;
  const compressed: Buffer[] = [];

  while (offset + 12 <= bytes.length) {
    const chunkSize = bytes.readUInt32BE(offset);
    const end = offset + 12 + chunkSize;
    if (end > bytes.length) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG chunk extends past EOF.');
    }
    const kind = bytes.toString('ascii', offset + 4, offset + 8);
    if (!/^[A-Za-z]{4}$/.test(kind)) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid PNG chunk type.');
    }
    const storedCrc = bytes.readUInt32BE(end - 4);
    const computedCrc = crc32(bytes.subarray(offset + 4, end - 4));
    if (storedCrc !== computedCrc) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', `PNG CRC mismatch in ${kind} chunk.`);
    }

    if (!sawHeader) {
      if (kind !== 'IHDR' || chunkSize !== 13) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG must begin with a 13-byte IHDR chunk.');
      }
      width = bytes.readUInt32BE(offset + 8);
      height = bytes.readUInt32BE(offset + 12);
      const depth = bytes[offset + 16]!;
      const colour = bytes[offset + 17]!;
      const compression = bytes[offset + 18]!;
      const filter = bytes[offset + 19]!;
      const interlace = bytes[offset + 20]!;
      const allowedDepths = PNG_ALLOWED_DEPTHS[colour];
      const channels = PNG_CHANNELS[colour];
      if (
        width === 0 ||
        height === 0 ||
        width * height > MAX_IMAGE_PIXELS ||
        !allowedDepths?.includes(depth) ||
        channels === undefined ||
        compression !== 0 ||
        filter !== 0 ||
        interlace > 1
      ) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid PNG IHDR parameters.');
      }
      bitsPerPixel = depth * channels;
      interlaced = interlace === 1;
      sawHeader = true;
    } else if (kind === 'IHDR') {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Duplicate PNG IHDR chunk.');
    }

    if (/^[A-Z]/.test(kind) && kind !== 'IHDR' && kind !== 'PLTE' && kind !== 'IDAT' && kind !== 'IEND') {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', `Unsupported critical PNG chunk ${kind}.`);
    }

    if (kind === 'IDAT' && chunkSize > 0) {
      sawData = true;
      compressed.push(bytes.subarray(offset + 8, end - 4));
    }

    if (kind === 'IEND') {
      if (chunkSize !== 0 || !sawData || end !== bytes.length) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Malformed PNG IEND termination.');
      }
      const passes: ReadonlyArray<readonly [number, number, number, number]> = interlaced
        ? [
            [0, 0, 8, 8],
            [4, 0, 8, 8],
            [0, 4, 4, 8],
            [2, 0, 4, 4],
            [0, 2, 2, 4],
            [1, 0, 2, 2],
            [0, 1, 1, 2],
          ]
        : [[0, 0, 1, 1]];
      const scans = passes.map(([x, y, dx, dy]) => {
        const columns = Math.max(0, Math.ceil((width - x) / dx));
        const rows = Math.max(0, Math.ceil((height - y) / dy));
        return { rows: columns > 0 ? rows : 0, stride: Math.ceil((columns * bitsPerPixel) / 8) + 1 };
      });
      const expectedBytes = scans.reduce((sum, pass) => sum + pass.rows * pass.stride, 0);
      if (expectedBytes > MAX_PNG_INFLATE_BYTES) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG uncompressed raster exceeds 64 MiB safety cap.');
      }
      const zlib = getOptionalZlib();
      if (zlib) {
        let pixels: Buffer;
        try {
          pixels = zlib.inflateSync(Buffer.concat(compressed), { maxOutputLength: expectedBytes });
        } catch {
          return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG IDAT stream failed inflation or exceeded limit.');
        }
        if (pixels.length !== expectedBytes) {
          return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG inflated raster length mismatch.');
        }
        let cursor = 0;
        for (const pass of scans) {
          for (let r = 0; r < pass.rows; r++, cursor += pass.stride) {
            if (pixels[cursor]! > 4) {
              return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid PNG scanline filter byte.');
            }
          }
        }
      }
      return {
        ok: true,
        mime: 'image/png',
        sizeBytes: bytes.length,
        details: { width, height },
      };
    }
    offset = end;
  }

  return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'PNG missing IEND chunk.');
}

function validateJpeg(bytes: Buffer): FileValidationResult {
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid JPEG SOI header.');
  }
  let offset = 2;
  let sawFrame = false;
  let sawScan = false;
  let width = 0;
  let height = 0;

  while (offset < bytes.length) {
    if (bytes[offset++] !== 0xff) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Expected JPEG marker prefix.');
    }
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === undefined) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Truncated JPEG marker.');
    }
    if (marker === 0xd9) {
      if (!sawFrame || !sawScan || offset !== bytes.length) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Premature or malformed JPEG EOI.');
      }
      return {
        ok: true,
        mime: 'image/jpeg',
        sizeBytes: bytes.length,
        details: { width, height },
      };
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (marker === 0x00 || marker === 0xd8 || offset + 2 > bytes.length) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid JPEG marker sequence.');
    }
    const segSize = bytes.readUInt16BE(offset);
    if (segSize < 2 || offset + segSize > bytes.length) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'JPEG segment length out of bounds.');
    }
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (segSize < 8) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Truncated JPEG SOF frame.');
      }
      height = bytes.readUInt16BE(offset + 3);
      width = bytes.readUInt16BE(offset + 5);
      if (width === 0 || height === 0 || width * height > MAX_IMAGE_PIXELS) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid JPEG SOF dimensions.');
      }
      sawFrame = true;
    }
    offset += segSize;
    if (marker === 0xda) {
      if (!sawFrame) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'JPEG SOS appeared before SOF.');
      }
      sawScan = true;
      while (offset < bytes.length) {
        if (bytes[offset] !== 0xff) {
          offset++;
          continue;
        }
        const next = bytes[offset + 1];
        if (next === 0x00 || (next !== undefined && next >= 0xd0 && next <= 0xd7)) {
          offset += 2;
          continue;
        }
        break;
      }
    }
  }
  return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'JPEG missing EOI marker.');
}

function validateWebp(bytes: Buffer): FileValidationResult {
  if (bytes.length < 20) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Truncated WebP file.');
  }
  const riffSize = bytes.readUInt32LE(4);
  if (riffSize + 8 !== bytes.length) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'WebP RIFF size mismatch.');
  }
  const fourcc = bytes.toString('ascii', 12, 16);
  if (fourcc !== 'VP8 ' && fourcc !== 'VP8L' && fourcc !== 'VP8X') {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_image', 'Invalid WebP bitstream chunk.');
  }
  return { ok: true, mime: 'image/webp', sizeBytes: bytes.length };
}

function validateZipContainer(
  bytes: Buffer,
  mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' | 'application/zip',
): FileValidationResult {
  const entries = parseZipCentralDirectory(bytes);
  if (!entries || entries.length === 0) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Corrupt ZIP central directory.');
  }
  if (entries.length > MAX_ZIP_ENTRIES) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', `Archive exceeds ${MAX_ZIP_ENTRIES} entries.`);
  }
  let totalUncompressed = 0;
  let hasContentTypes = false;
  let hasWorkbook = false;

  for (const entry of entries) {
    const name = entry.name;
    if (name.startsWith('/') || name.startsWith('\\') || name.includes('..') || /^[A-Za-z]:/.test(name)) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Archive entry contains path traversal.');
    }
    if (OFFICE_MACRO_ENTRY.test(name)) {
      return fail(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'office_macro_blocked',
        'Office VBA macros (vbaProject.bin) are blocked.',
      );
    }
    if (mime === 'application/zip' && ZIP_DISALLOWED_EXT.test(name)) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', `Executable or macro entry blocked in ZIP: ${name}`);
    }
    if (
      entry.compressedSize > 0 &&
      entry.uncompressedSize > 1024 * 1024 &&
      entry.uncompressedSize / entry.compressedSize > MAX_ZIP_RATIO
    ) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Archive compression ratio exceeds 100:1 bomb guard.');
    }

    const lfhOffset = entry.localHeaderOffset;
    if (lfhOffset + 30 > bytes.length || bytes.readUInt32LE(lfhOffset) !== 0x04034b50) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Invalid or out-of-bounds ZIP local file header.');
    }
    const localNameLen = bytes.readUInt16LE(lfhOffset + 26);
    const localExtraLen = bytes.readUInt16LE(lfhOffset + 28);
    const dataStart = lfhOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataStart > bytes.length || dataEnd > bytes.length) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'ZIP entry payload extends past archive bounds.');
    }

    let actualEntryUncompressed = 0;
    if (entry.compressionMethod === 0) {
      if (entry.compressedSize !== entry.uncompressedSize) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Stored ZIP entry size header mismatch.');
      }
      actualEntryUncompressed = entry.compressedSize;
    } else if (entry.compressionMethod === 8) {
      const remainingBudget = MAX_ZIP_UNCOMPRESSED_BYTES - totalUncompressed;
      const ratioBudget = Math.max(1024 * 1024, entry.compressedSize * MAX_ZIP_RATIO);
      const maxOutputLength = Math.min(remainingBudget, ratioBudget);
      if (maxOutputLength <= 0 && entry.uncompressedSize > 0) {
        return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Archive uncompressed size exceeds 50 MiB cap.');
      }
      const zlib = getOptionalZlib();
      if (zlib) {
        let inflated: Buffer;
        try {
          inflated = zlib.inflateRawSync(bytes.subarray(dataStart, dataEnd), {
            maxOutputLength: Math.max(0, maxOutputLength),
          });
        } catch {
          return fail(
            415,
            'UNSUPPORTED_MEDIA_TYPE',
            'corrupt_archive',
            'Archive DEFLATE stream failed inflation or exceeded bomb safety cap.',
          );
        }
        if (inflated.length !== entry.uncompressedSize) {
          return fail(
            415,
            'UNSUPPORTED_MEDIA_TYPE',
            'corrupt_archive',
            'Archive entry inflated length does not match central directory size.',
          );
        }
        actualEntryUncompressed = inflated.length;
      } else {
        actualEntryUncompressed = entry.uncompressedSize;
      }
    } else {
      return fail(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'corrupt_archive',
        `Unsupported ZIP compression method ${entry.compressionMethod}.`,
      );
    }

    totalUncompressed += actualEntryUncompressed;
    if (totalUncompressed > MAX_ZIP_UNCOMPRESSED_BYTES) {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Archive uncompressed size exceeds 50 MiB cap.');
    }
    if (name === '[Content_Types].xml') hasContentTypes = true;
    if (name === 'xl/workbook.xml') hasWorkbook = true;
  }

  if (
    mime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
    (!hasContentTypes || !hasWorkbook)
  ) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Workbook is missing required OOXML parts.');
  }

  return { ok: true, mime, sizeBytes: bytes.length, details: { entryCount: entries.length } };
}

function validateXls(bytes: Buffer): FileValidationResult {
  if (bytes.length < 512 || !hasPrefix(bytes, OLE2_MAGIC)) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'corrupt_archive', 'Invalid legacy .xls OLE2 container.');
  }
  const utf16 = bytes.toString('utf16le');
  const latin1 = bytes.toString('latin1');
  if (
    utf16.includes('_VBA_PROJECT_CUR') ||
    latin1.includes('_VBA_PROJECT_CUR') ||
    utf16.includes('Macros')
  ) {
    return fail(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'office_macro_blocked',
      'Legacy .xls workbook contains VBA macros.',
    );
  }
  return { ok: true, mime: 'application/vnd.ms-excel', sizeBytes: bytes.length };
}

function parseMp4DurationSeconds(bytes: Buffer): number | null {
  let offset = 0;
  while (offset + 8 <= bytes.length) {
    let boxSize = bytes.readUInt32BE(offset);
    const boxType = bytes.toString('ascii', offset + 4, offset + 8);
    let headerSize = 8;
    if (boxSize === 1 && offset + 16 <= bytes.length) {
      const high = bytes.readUInt32BE(offset + 8);
      const low = bytes.readUInt32BE(offset + 12);
      boxSize = high * 0x100000000 + low;
      headerSize = 16;
    } else if (boxSize === 0) {
      boxSize = bytes.length - offset;
    }
    if (boxSize < headerSize || offset + boxSize > bytes.length) break;

    if (boxType === 'moov') {
      let inner = offset + headerSize;
      const moovEnd = offset + boxSize;
      while (inner + 8 <= moovEnd) {
        const innerSize = bytes.readUInt32BE(inner);
        const innerType = bytes.toString('ascii', inner + 4, inner + 8);
        if (innerSize < 8 || inner + innerSize > moovEnd) break;
        if (innerType === 'mvhd' && inner + 28 <= moovEnd) {
          const version = bytes[inner + 8];
          if (version === 0 && inner + 28 <= moovEnd) {
            const timescale = bytes.readUInt32BE(inner + 20);
            const duration = bytes.readUInt32BE(inner + 24);
            if (timescale > 0) return Math.ceil(duration / timescale);
          } else if (version === 1 && inner + 40 <= moovEnd) {
            const timescale = bytes.readUInt32BE(inner + 28);
            const hi = bytes.readUInt32BE(inner + 32);
            const lo = bytes.readUInt32BE(inner + 36);
            const duration = hi * 0x100000000 + lo;
            if (timescale > 0) return Math.ceil(duration / timescale);
          }
        }
        inner += innerSize;
      }
    }
    offset += boxSize;
  }
  return null;
}

function validateVideo(
  bytes: Buffer,
  mime: 'video/mp4' | 'video/quicktime' | 'video/webm',
  maxVideoSeconds?: number,
): FileValidationResult {
  const durationSec = mime === 'video/webm' ? null : parseMp4DurationSeconds(bytes);
  if (durationSec !== null && maxVideoSeconds !== undefined && durationSec > maxVideoSeconds) {
    return fail(
      422,
      'VALIDATION_FAILED',
      'video_too_long',
      `Video duration ${durationSec}s exceeds maximum ${maxVideoSeconds}s.`,
    );
  }
  return {
    ok: true,
    mime,
    sizeBytes: bytes.length,
    details: durationSec !== null ? { durationSec } : undefined,
  };
}

/**
 * Deep structural container validator (15-files-and-parse.md §5.3).
 * Never relies on client Content-Type or filename extensions.
 */
export function validateDocumentFile(
  input: BinaryInput,
  optionsOrMime?: ValidateDocumentOptions | string,
): FileValidationResult {
  const options: ValidateDocumentOptions =
    typeof optionsOrMime === 'string' ? { expectedMime: optionsOrMime } : (optionsOrMime ?? {});

  const bytes = toBuffer(input);
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  if (bytes.length === 0 || bytes.length > maxBytes) {
    return fail(
      413,
      'PAYLOAD_TOO_LARGE',
      'file_size_out_of_bounds',
      bytes.length === 0 ? 'File is empty.' : `File size ${bytes.length} exceeds limit ${maxBytes} bytes.`,
    );
  }

  const sniffed = sniffMime(bytes);
  if (!sniffed) {
    return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'unrecognized_file_format', 'Unsupported or unrecognized file format.');
  }

  if (options.expectedMime !== undefined) {
    const normalizedExpected = normalizeMimeAlias(options.expectedMime);
    if (normalizedExpected !== sniffed) {
      return fail(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'mime_mismatch',
        `Detected ${sniffed}, expected ${normalizedExpected}.`,
      );
    }
  }

  if (options.allowedMimes !== undefined && options.allowedMimes.length > 0) {
    const allowed = new Set(options.allowedMimes.map(normalizeMimeAlias));
    if (!allowed.has(sniffed)) {
      return fail(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'mime_not_allowed',
        `Detected ${sniffed}, which is not in the allowed media types.`,
      );
    }
  }

  switch (sniffed) {
    case 'application/pdf':
      return validatePdf(bytes);
    case 'image/png':
      return validatePng(bytes);
    case 'image/jpeg':
      return validateJpeg(bytes);
    case 'image/webp':
      return validateWebp(bytes);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/zip':
      return validateZipContainer(bytes, sniffed);
    case 'application/vnd.ms-excel':
      return validateXls(bytes);
    case 'video/mp4':
    case 'video/quicktime':
    case 'video/webm':
      return validateVideo(bytes, sniffed, options.maxVideoSeconds);
    case 'text/csv':
      return { ok: true, mime: 'text/csv', sizeBytes: bytes.length };
    case 'application/acad':
    case 'application/postscript':
      return { ok: true, mime: sniffed, sizeBytes: bytes.length };
  }
}

/** Throwing wrapper around `validateDocumentFile`. */
export function assertValidDocumentFile(
  input: BinaryInput,
  optionsOrMime?: ValidateDocumentOptions | string,
): FileValidationSuccess {
  const result = validateDocumentFile(input, optionsOrMime);
  if (!result.ok) {
    throw new FileValidationError(result);
  }
  return result;
}
