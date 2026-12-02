// rigor: small (leaf worker under repo-root .rigor.md)
// api/src/storage/exif-strip.ts
// Pure in-memory metadata stripper for JPEG (APP1/APP13/COM), PNG (eXIf/tEXt/iTXt/zTXt),
// and WebP (EXIF/XMP) keeping pixel payload intact (E19, 15-files-and-parse.md §5.3).

export interface ExifStripResult {
  readonly bytes: Buffer;
  readonly stripped: boolean;
  readonly removedSegments: readonly string[];
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_STRIPPED_CHUNKS = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);

const JPEG_STRIPPED_MARKERS: ReadonlyMap<number, string> = new Map([
  [0xe1, 'APP1'],
  [0xed, 'APP13'],
  [0xfe, 'COM'],
]);

function extractExifOrientationFromApp1Payload(payload: Buffer): number | null {
  // Payload starts immediately after 2-byte segment length: "Exif\0\0" + TIFF header
  if (payload.length < 16 || payload.toString('ascii', 0, 6) !== 'Exif\x00\x00') {
    return null;
  }
  const tiff = payload.subarray(6);
  const endian = tiff.toString('ascii', 0, 2);
  const isLE = endian === 'II';
  if (!isLE && endian !== 'MM') return null;
  const u16 = (off: number) => (isLE ? tiff.readUInt16LE(off) : tiff.readUInt16BE(off));
  const u32 = (off: number) => (isLE ? tiff.readUInt32LE(off) : tiff.readUInt32BE(off));
  if (u16(2) !== 0x002a) return null;
  const ifdOffset = u32(4);
  if (ifdOffset + 2 > tiff.length) return null;
  const count = u16(ifdOffset);
  for (let i = 0; i < count; i++) {
    const entryOff = ifdOffset + 2 + i * 12;
    if (entryOff + 12 > tiff.length) break;
    const tag = u16(entryOff);
    const type = u16(entryOff + 2);
    const numValues = u32(entryOff + 4);
    if (tag === 0x0112 && type === 3 && numValues === 1) {
      const val = u16(entryOff + 8);
      if (val >= 1 && val <= 8) return val;
    }
  }
  return null;
}

function buildMinimalOrientationApp1Segment(orientation: number): Buffer {
  // Minimal 36-byte JPEG APP1 EXIF segment containing ONLY IFD0 Orientation (0x0112), zero GPS/PII.
  // Structure: FF E1 + len(34 = 2 + 6 Exif + 8 TIFF + 2 count + 12 entry + 4 nextIFD)
  const seg = Buffer.alloc(36, 0);
  seg[0] = 0xff;
  seg[1] = 0xe1;
  seg.writeUInt16BE(34, 2);
  seg.write('Exif\x00\x00', 4, 'ascii');
  // Big-endian TIFF header at offset 10
  seg.write('MM', 10, 'ascii');
  seg.writeUInt16BE(0x002a, 12);
  seg.writeUInt32BE(8, 14); // IFD0 offset = 8 (offset 18)
  seg.writeUInt16BE(1, 18); // 1 entry
  seg.writeUInt16BE(0x0112, 20); // Orientation tag
  seg.writeUInt16BE(3, 22); // SHORT
  seg.writeUInt32BE(1, 24); // count = 1
  seg.writeUInt16BE(orientation, 28); // left-aligned SHORT value
  seg.writeUInt32BE(0, 32); // next IFD = 0
  return seg;
}

/**
 * Strip JPEG APP1 (EXIF/XMP), APP13 (IPTC), and COM (comment) segments while keeping
 * APP0 (JFIF), ICC profiles, DQT, DHT, SOF*, and the entire SOS pixel scan untouched.
 * If the source APP1 EXIF carried a non-1 sensor Orientation (2..8), preserves ONLY a
 * sanitized 36-byte Orientation-only APP1 tag so upright rendering works with zero GPS/PII.
 */
export function stripJpegExif(input: Buffer): ExifStripResult {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  const kept: Buffer[] = [input.subarray(0, 2)];
  const removedSegments: string[] = [];
  let preservedOrientation: number | null = null;
  let offset = 2;

  while (offset < input.length) {
    if (input[offset] !== 0xff) {
      // Unexpected non-marker data: keep remaining tail verbatim rather than corrupting image.
      kept.push(input.subarray(offset));
      break;
    }

    const markerStart = offset;
    let cursor = offset + 1;
    while (cursor < input.length && input[cursor] === 0xff) {
      cursor++;
    }
    if (cursor >= input.length) {
      kept.push(input.subarray(markerStart));
      break;
    }

    const marker = input[cursor]!;
    // SOS (0xDA) starts entropy-coded pixel data; EOI (0xD9) ends the image. Preserve verbatim.
    if (marker === 0xda || marker === 0xd9) {
      kept.push(input.subarray(markerStart));
      break;
    }

    // Standalone markers without payload length: TEM (0x01) and RST0..RST7 (0xD0..0xD7)
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(input.subarray(markerStart, cursor + 1));
      offset = cursor + 1;
      continue;
    }

    // All other markers carry a 2-byte big-endian length (inclusive of the 2 length bytes)
    if (cursor + 3 > input.length) {
      kept.push(input.subarray(markerStart));
      break;
    }

    const segLength = input.readUInt16BE(cursor + 1);
    const segEnd = cursor + 1 + segLength;
    if (segLength < 2 || segEnd > input.length) {
      kept.push(input.subarray(markerStart));
      break;
    }

    const stripLabel = JPEG_STRIPPED_MARKERS.get(marker);
    if (stripLabel !== undefined) {
      if (marker === 0xe1 && preservedOrientation === null) {
        const ori = extractExifOrientationFromApp1Payload(input.subarray(cursor + 3, segEnd));
        if (ori !== null && ori >= 2 && ori <= 8) {
          preservedOrientation = ori;
        }
      }
      removedSegments.push(stripLabel);
    } else {
      kept.push(input.subarray(markerStart, segEnd));
    }
    offset = segEnd;
  }

  if (removedSegments.length === 0) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  if (preservedOrientation !== null) {
    // Insert minimal Orientation-only APP1 immediately after SOI (kept[0])
    kept.splice(1, 0, buildMinimalOrientationApp1Segment(preservedOrientation));
  }

  return {
    bytes: Buffer.concat(kept),
    stripped: true,
    removedSegments,
  };
}

/**
 * Strip PNG eXIf, tEXt, iTXt, and zTXt chunks while keeping IHDR, PLTE, IDAT, IEND,
 * and color-profile chunks intact with their original CRCs.
 */
export function stripPngMetadata(input: Buffer): ExifStripResult {
  if (input.length < 8 || !input.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  const kept: Buffer[] = [input.subarray(0, 8)];
  const removedSegments: string[] = [];
  let offset = 8;

  while (offset + 12 <= input.length) {
    const chunkLen = input.readUInt32BE(offset);
    const chunkEnd = offset + 12 + chunkLen;
    if (chunkEnd > input.length) {
      // Truncated chunk: return original untouched so validator catches corruption
      return { bytes: input, stripped: false, removedSegments: [] };
    }

    const chunkType = input.toString('ascii', offset + 4, offset + 8);
    if (PNG_STRIPPED_CHUNKS.has(chunkType)) {
      removedSegments.push(chunkType);
    } else {
      kept.push(input.subarray(offset, chunkEnd));
    }

    offset = chunkEnd;
    if (chunkType === 'IEND') {
      break;
    }
  }

  if (removedSegments.length === 0) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  return {
    bytes: Buffer.concat(kept),
    stripped: true,
    removedSegments,
  };
}

/**
 * Strip WebP RIFF `EXIF` and `XMP ` chunks while keeping VP8/VP8L/ALPH/ANIM/ANMF pixel
 * chunks intact, clearing EXIF (0x08) and XMP (0x04) feature flags in VP8X if present,
 * and updating the RIFF container length header.
 */
export function stripWebpMetadata(input: Buffer): ExifStripResult {
  if (
    input.length < 12 ||
    input.toString('ascii', 0, 4) !== 'RIFF' ||
    input.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  const chunks: Array<{ fourcc: string; raw: Buffer }> = [];
  const removedSegments: string[] = [];
  let offset = 12;

  while (offset + 8 <= input.length) {
    const fourcc = input.toString('ascii', offset, offset + 4);
    const chunkSize = input.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize & 1);
    const chunkEnd = offset + 8 + paddedSize;
    if (chunkEnd > input.length) {
      return { bytes: input, stripped: false, removedSegments: [] };
    }

    if (fourcc === 'EXIF' || fourcc === 'XMP ') {
      removedSegments.push(fourcc.trim());
    } else {
      chunks.push({ fourcc, raw: input.subarray(offset, chunkEnd) });
    }
    offset = chunkEnd;
  }

  if (removedSegments.length === 0) {
    return { bytes: input, stripped: false, removedSegments: [] };
  }

  // Clear EXIF (bit 3 = 0x08) and XMP (bit 2 = 0x04) bits in VP8X flags byte when present
  const rebuiltChunks = chunks.map(({ fourcc, raw }) => {
    if (fourcc === 'VP8X' && raw.length >= 18) {
      const copy = Buffer.from(raw);
      copy[8] = copy[8]! & ~0x0c;
      return copy;
    }
    return raw;
  });

  const payloadLength = rebuiltChunks.reduce((sum, c) => sum + c.length, 0);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(4 + payloadLength, 4);
  header.write('WEBP', 8, 'ascii');

  return {
    bytes: Buffer.concat([header, ...rebuiltChunks]),
    stripped: true,
    removedSegments,
  };
}

/**
 * Dispatch metadata stripping by verified sniffed MIME type.
 * Non-image files pass through unchanged.
 */
export function stripImageMetadata(bytes: Buffer, mime: string): ExifStripResult {
  const normalized = mime.trim().toLowerCase();
  if (normalized === 'image/jpeg') return stripJpegExif(bytes);
  if (normalized === 'image/png') return stripPngMetadata(bytes);
  if (normalized === 'image/webp') return stripWebpMetadata(bytes);
  return { bytes, stripped: false, removedSegments: [] };
}
