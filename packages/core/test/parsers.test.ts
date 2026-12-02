// packages/core/test/parsers.test.ts
// Comprehensive unit tests for @tvastar/core Wave 0 Job 0C:
// - Structural file validation (PDF active content / hex escapes, PNG CRC+IHDR, JPEG SOF+EOI, XLSX/ZIP/CSV)
// - Workbook helpers, canonical units 9161..9174, BigInt paise math, applyMappedColumns, exceljs row images
// - BOQ parser (DM-W300 cross-store, DM-W457 Haiku fallback & newItemCodes, DM-W458 extra_fields_json)
// - Rate card (9311), Uploaded PO (9319, 9112 refusal, computeBoqPoCoverage DM-W430), Schedule (9314, DM-W446/447)
// - All 20 active s_ml_* master lists + List 6 refusal (DM-W428), People Roster (9378), Geography (9379)
// - RFC4180 CSV export (BOM, CRLF, formula-injection guard, automatic extra_fields_json columns)

import { deflateRawSync, deflateSync } from 'node:zlib';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import XLSX from 'xlsx';

import { csvFilename, escapeCsvField, toCsv } from '../src/export/csv.js';
import { sniffMime, validateDocumentFile, validateFilename } from '../src/files/validate.js';
import { parseBoqWorkbook, parseBoqWorkbookWithImages } from '../src/parsers/boq.js';
import {
  computeBoqPoCoverage,
  parseRateCardWorkbook,
  parseScheduleWorkbook,
  parseUploadedPoWorkbook,
} from '../src/parsers/commercial-sheets.js';
import {
  ACTIVE_MASTER_LIST_NUMBERS,
  parseGeographyWorkbook,
  parseMasterListWorkbook,
  parsePeopleRosterWorkbook,
} from '../src/parsers/master-lists.js';
import {
  applyMappedColumns,
  extractXlsxRowImages,
  multiplyQtyRatePaise,
  normalizeUnit,
  parseMoneyToPaise,
} from '../src/parsers/workbook.js';

// --- Binary Fixture Builders (Pure In-Memory) -------------------------------------------------

function makeWorkbookBuffer(
  sheets: ReadonlyArray<{ name: string; rows: unknown[][] }>,
  bookType: 'xlsx' | 'biff8' | 'csv' = 'xlsx',
): Buffer {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType }) as Buffer;
}

function makeCsvBuffer(rows: unknown[][]): Buffer {
  return makeWorkbookBuffer([{ name: 'Sheet1', rows }], 'csv');
}

function makeMinimalPdf(extraBody = ''): Buffer {
  const header = '%PDF-1.7\n';
  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R' + (extraBody ? ' ' + extraBody : '') + ' >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n';
  const body = header + obj1 + obj2;
  const xrefOffset = Buffer.byteLength(body, 'latin1');
  const xref =
    'xref\n0 3\n0000000000 65535 f \n0000000009 00000 n \n0000000060 00000 n \n' +
    `trailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body + xref, 'latin1');
}

function crc32Bytes(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]!;
    for (let b = 0; b < 8; b++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcPayload = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32Bytes(crcPayload), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeValidPng(width = 2, height = 2): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const rawScanlines = Buffer.alloc(height * (1 + width * 3), 0); // filter byte 0 + black pixels
  const idat = deflateSync(rawScanlines);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function makeValidJpeg(width = 16, height = 12): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  // SOF0 segment: length=11 (2 + 1 precision + 2 height + 2 width + 1 components + 3 comp info)
  const sof0 = Buffer.alloc(2 + 11);
  sof0[0] = 0xff;
  sof0[1] = 0xc0;
  sof0.writeUInt16BE(11, 2);
  sof0[4] = 8;
  sof0.writeUInt16BE(height, 5);
  sof0.writeUInt16BE(width, 7);
  sof0[9] = 1;
  sof0[10] = 1;
  sof0[11] = 0x11;
  sof0[12] = 0;
  // SOS segment: length=8 + minimal entropy data + EOI
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x55, 0xaa]);
  const eoi = Buffer.from([0xff, 0xd9]);
  return Buffer.concat([soi, sof0, sos, eoi]);
}

function makeSimpleZip(entries: ReadonlyArray<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32Bytes(entry.data);
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 8); // store
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(entry.data.length, 18);
    lfh.writeUInt32LE(entry.data.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    localParts.push(lfh, nameBuf, entry.data);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0, 10);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(entry.data.length, 20);
    cdh.writeUInt32LE(entry.data.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE(offset, 42);
    cdParts.push(cdh, nameBuf);

    offset += 30 + nameBuf.length + entry.data.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

function make39ActivityScheduleRows(options?: {
  maxEndDay?: number;
  holdDays?: readonly [number, number, number, number, number];
  extraCol?: boolean;
}): unknown[][] {
  const maxDay = options?.maxEndDay ?? 16;
  const holdDays = options?.holdDays ?? [1, 6, 12, 14, 16];
  const header = [
    'ID',
    'Phase',
    'Activity',
    'Responsible',
    'Start Day',
    'End Day',
    'Hold Point',
    'Quality Stage',
    ...(options?.extraCol ? ['Crew Size'] : []),
  ];
  const rows: unknown[][] = [header];
  const phases = [
    '1. Mobilise',
    '2. Civil & MEP rough-in',
    '3. Finishes & false ceiling',
    '4. Fixtures & signage',
    '5. Test and handover',
  ];
  const holdRowIndices = new Map<number, { stage: number; day: number }>([
    [3, { stage: 1, day: holdDays[0] }],
    [12, { stage: 2, day: holdDays[1] }],
    [24, { stage: 3, day: holdDays[2] }],
    [32, { stage: 4, day: holdDays[3] }],
    [39, { stage: 5, day: holdDays[4] }],
  ]);

  for (let i = 1; i <= 39; i++) {
    const phase = phases[Math.min(4, Math.floor((i - 1) / 8))]!;
    const hold = holdRowIndices.get(i);
    let startDay: number;
    let endDay: number;
    if (hold) {
      startDay = Math.max(1, hold.day - 1);
      endDay = hold.day;
    } else if (i === 38) {
      startDay = Math.max(1, maxDay - 1);
      endDay = maxDay;
    } else {
      const scaled = Math.max(1, Math.min(maxDay, Math.ceil((i / 39) * maxDay)));
      startDay = Math.max(1, scaled - 1);
      endDay = scaled;
    }
    rows.push([
      String(i),
      phase,
      `Activity ${i}`,
      i % 2 === 0 ? 'PM' : 'Vendor',
      startDay,
      endDay,
      hold ? 'Yes' : 'No',
      hold ? hold.stage : '',
      ...(options?.extraCol ? [i % 3 === 0 ? 4 : 2] : []),
    ]);
  }
  return rows;
}

// ==============================================================================================
// 1. Structural File Validation (validate.ts)
// ==============================================================================================

describe('structural file validation', () => {
  it('accepts clean PDF and refuses /JavaScript, hex-escaped /Java#53cript, /OpenAction, /Launch, /EmbeddedFile, /XFA', () => {
    const clean = makeMinimalPdf();
    expect(sniffMime(clean)).toBe('application/pdf');
    expect(validateDocumentFile(clean, 'application/pdf')).toMatchObject({
      ok: true,
      mime: 'application/pdf',
    });

    const dangerousPayloads = [
      '/JavaScript << /Names [] >>',
      '/Java#53cript << /Names [] >>',
      '/Open#41ction << /S /Launch >>',
      '/Launch << /F (cmd.exe) >>',
      '/EmbeddedFile << /Length 1 >>',
      '/XFA << /Length 1 >>',
    ];
    for (const payload of dangerousPayloads) {
      const badPdf = makeMinimalPdf(payload);
      const res = validateDocumentFile(badPdf, 'application/pdf');
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.status).toBe(415);
        expect(res.reason).toBe('pdf_active_content_blocked');
      }
    }
  });

  it('validates PNG IHDR + CRC-32 + IDAT inflation and rejects corrupted CRC', () => {
    const validPng = makeValidPng(4, 3);
    const ok = validateDocumentFile(validPng, 'image/png');
    expect(ok).toMatchObject({ ok: true, mime: 'image/png', details: { width: 4, height: 3 } });

    const corrupted = Buffer.from(validPng);
    corrupted[29] = corrupted[29]! ^ 0xff; // flip IHDR CRC byte
    const bad = validateDocumentFile(corrupted, 'image/png');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).toBe('corrupt_image');
  });

  it('validates JPEG SOF + SOS + EOI and rejects missing EOI', () => {
    const validJpg = makeValidJpeg(32, 24);
    const ok = validateDocumentFile(validJpg, 'image/jpeg');
    expect(ok).toMatchObject({ ok: true, mime: 'image/jpeg', details: { width: 32, height: 24 } });

    const truncated = validJpg.subarray(0, validJpg.length - 2);
    const bad = validateDocumentFile(truncated, 'image/jpeg');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.reason).toBe('corrupt_image');
  });

  it('validates .xlsx, blocks VBA macros (vbaProject.bin) and ZIP path traversal, and checks CSV', () => {
    const xlsxBuf = makeWorkbookBuffer([{ name: 'S1', rows: [['Item', 'Qty'], ['A', 1]] }], 'xlsx');
    expect(validateDocumentFile(xlsxBuf)).toMatchObject({
      ok: true,
      mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    const macroXlsx = makeSimpleZip([
      { name: '[Content_Types].xml', data: Buffer.from('<Types/>') },
      { name: 'xl/workbook.xml', data: Buffer.from('<workbook/>') },
      { name: 'xl/vbaProject.bin', data: Buffer.from('MACRO') },
    ]);
    const macroRes = validateDocumentFile(macroXlsx);
    expect(macroRes.ok).toBe(false);
    if (!macroRes.ok) expect(macroRes.reason).toBe('office_macro_blocked');

    const traversalZip = makeSimpleZip([{ name: '../evil.txt', data: Buffer.from('x') }]);
    const travRes = validateDocumentFile(traversalZip);
    expect(travRes.ok).toBe(false);
    if (!travRes.ok) expect(travRes.reason).toBe('corrupt_archive');

    const csvBuf = Buffer.from('a,b\n1,2\n', 'utf8');
    expect(validateDocumentFile(csvBuf, 'text/csv')).toMatchObject({ ok: true, mime: 'text/csv' });

    const nulBuf = Buffer.from([0x61, 0x2c, 0x00, 0x62]);
    expect(validateDocumentFile(nulBuf).ok).toBe(false);

    expect(validateFilename('boq-blr0001.xlsx').ok).toBe(true);
    expect(validateFilename('../secret.pdf').ok).toBe(false);
    expect(validateFilename('sub/dir.pdf').ok).toBe(false);

    // Spoofed central-directory DEFLATE ZIP bomb is blocked by inflateRawSync maxOutputLength
    const rawZeros = Buffer.alloc(2 * 1024 * 1024, 0x41);
    const compressedBomb = deflateRawSync(rawZeros);
    const bombName = Buffer.from('payload.xml', 'utf8');
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(8, 8); // DEFLATE
    lfh.writeUInt32LE(crc32Bytes(rawZeros), 14);
    lfh.writeUInt32LE(compressedBomb.length, 18);
    lfh.writeUInt32LE(128, 22); // spoofed uncompressedSize!
    lfh.writeUInt16LE(bombName.length, 26);
    const cdOffset = 30 + bombName.length + compressedBomb.length;
    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(8, 10); // DEFLATE
    cdh.writeUInt32LE(crc32Bytes(rawZeros), 16);
    cdh.writeUInt32LE(compressedBomb.length, 20);
    cdh.writeUInt32LE(128, 24); // spoofed uncompressedSize!
    cdh.writeUInt16LE(bombName.length, 28);
    cdh.writeUInt32LE(0, 42);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(1, 8);
    eocd.writeUInt16LE(1, 10);
    eocd.writeUInt32LE(cdh.length + bombName.length, 12);
    eocd.writeUInt32LE(cdOffset, 16);
    const spoofedZipBomb = Buffer.concat([lfh, bombName, compressedBomb, cdh, bombName, eocd]);
    const bombRes = validateDocumentFile(spoofedZipBomb);
    expect(bombRes).toMatchObject({
      ok: false,
      status: 415,
      reason: 'corrupt_archive',
    });
  });
});

// ==============================================================================================
// 2. Workbook Units, BigInt Paise, applyMappedColumns & exceljs Row Images (workbook.ts)
// ==============================================================================================

describe('workbook primitives and Haiku applyMappedColumns', () => {
  it('normalizes all 14 canonical units (9161..9174) and computes exact BigInt paise', () => {
    expect(normalizeUnit('sft')).toEqual({ unitCode: 9161, unit: 'Sq.ft', schemaUnit: 'sqft' });
    expect(normalizeUnit('r.ft.')).toEqual({ unitCode: 9162, unit: 'Rft', schemaUnit: 'rft' });
    expect(normalizeUnit('no.')).toEqual({ unitCode: 9163, unit: 'Nos', schemaUnit: 'nos' });
    expect(normalizeUnit('Lump Sum')).toEqual({ unitCode: 9164, unit: 'LS', schemaUnit: 'ls' });
    expect(normalizeUnit('lots')).toEqual({ unitCode: 9165, unit: 'Lot', schemaUnit: 'lot' });
    expect(normalizeUnit('sets')).toEqual({ unitCode: 9166, unit: 'Set', schemaUnit: 'set' });
    expect(normalizeUnit('kgs')).toEqual({ unitCode: 9167, unit: 'Kg', schemaUnit: 'kg' });
    expect(normalizeUnit('cft')).toEqual({ unitCode: 9168, unit: 'Cu.ft', schemaUnit: 'cuft' });
    expect(normalizeUnit('pts')).toEqual({ unitCode: 9169, unit: 'Points', schemaUnit: 'points' });
    expect(normalizeUnit('man-days')).toEqual({ unitCode: 9170, unit: 'Days', schemaUnit: 'days' });
    expect(normalizeUnit('sq m')).toEqual({ unitCode: 9171, unit: 'Sq.m', schemaUnit: 'sqm' });
    expect(normalizeUnit('running mtr')).toEqual({ unitCode: 9172, unit: 'Rmt', schemaUnit: 'rmt' });
    expect(normalizeUnit('pairs')).toEqual({ unitCode: 9173, unit: 'Pair', schemaUnit: 'pair' });
    expect(normalizeUnit('ea')).toEqual({ unitCode: 9174, unit: 'Each', schemaUnit: 'each' });

    expect(parseMoneyToPaise('₹1,23,456.78')).toBe(12345678);
    expect(parseMoneyToPaise('10.005')).toBe(1001); // half-up
    expect(multiplyQtyRatePaise('12.5', 345)).toBe(4313); // 12.5 * 345 = 4312.5 -> 4313 half-up
  });

  it('runs deterministic applyMappedColumns on Haiku-mapped rawGrid', () => {
    const rawGrid: string[][] = [
      ['Vendor Sheet Banner'],
      ['ColA', 'ColB', 'ColC', 'ColD', 'ColE', 'ColF', 'Custom Make'],
      ['CIV-01', 'Civil', 'sft', '10', '250.50', '2505.00', 'Asian Paints'],
      ['CIV-02', 'Services', 'no.', '2', '500', '1500', 'Philips'], // intentional arithmetic mismatch
    ];
    const applied = applyMappedColumns(rawGrid, {
      headerRowIndex: 1,
      columns: {
        item_code: 0,
        package: 1,
        unit: 2,
        quantity: 3,
        rate_paise: 4,
        amount_paise: 5,
      },
      packageField: 'package',
      unitField: 'unit',
      quantityField: 'quantity',
      rateField: 'rate_paise',
      amountField: 'amount_paise',
    });

    expect(applied.field_errors).toEqual([]);
    expect(applied.extra_columns).toEqual(['Custom Make']);
    expect(applied.rows).toHaveLength(2);
    expect(applied.rows[0]).toMatchObject({
      unit: 'Sq.ft',
      unit_code: 9161,
      package_code: 9151,
      quantity: '10',
      computed_amount_paise: 250500,
      arithmetic_mismatch: false,
      extra_fields_json: { 'Custom Make': 'Asian Paints' },
    });
    expect(applied.rows[1]).toMatchObject({
      unit: 'Nos',
      unit_code: 9163,
      package_code: 9158,
      computed_amount_paise: 100000,
      arithmetic_mismatch: true,
    });
    expect(applied.warnings.some((w) => w.code === 'LINE_ARITHMETIC_MISMATCH')).toBe(true);
  });

  it('extracts anchored row images from .xlsx via exceljs in memory', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Furniture and fixtures');
    ws.addRow(['LOCATION - Midtown']);
    ws.addRow(['Code', 'Item', 'Image', 'Qty', 'Unit', 'Rate', 'Amount']);
    ws.addRow(['FUR-01', 'Reception Counter', '', 1, 'Nos', 45000, 45000]);
    const pngBytes = makeValidPng(4, 4);
    const imageId = wb.addImage({
      buffer: pngBytes as unknown as ArrayBuffer,
      extension: 'png',
    });
    ws.addImage(imageId, {
      tl: { col: 2, row: 2 }, // 0-indexed row 2 => Excel row 3
      ext: { width: 40, height: 40 },
    });
    const rawBuf = Buffer.from(await wb.xlsx.writeBuffer());

    const extracted = await extractXlsxRowImages(rawBuf);
    expect(extracted).toHaveLength(1);
    expect(extracted[0]).toMatchObject({ sheetName: 'Furniture and fixtures', rowNo: 3, extension: 'png' });

    const parsed = await parseBoqWorkbookWithImages(rawBuf, {
      expectedStoreHint: { storeName: 'Midtown' },
    });
    expect(parsed.status).toBe('parsed');
    if (parsed.status === 'parsed') {
      expect(parsed.items[0]?.embedded_image?.rowNo).toBe(3);
    }
  });
});

// ==============================================================================================
// 3. BOQ Parser (boq.ts: DM-W300, DM-W457, DM-W458)
// ==============================================================================================

describe('BOQ workbook parser', () => {
  const boqSheets = [
    {
      name: 'Summary',
      rows: [
        ['LOCATION - NorthstarOps Midtown ServiceHub'],
        ['CARPET AREA - 220 sq ft'],
        ['Sr', 'Package', 'Amount', 'Rate/Sft', 'RC Amount'],
        [1, 'Civil and interiors', 110000, 500, 100000],
        ['', 'BOQ Total', 110000, 500, 100000],
        ['', 'HVAC', 85000, '', ''],
        ['', 'UPS and battery', 42000, '', ''],
      ],
    },
    {
      name: 'Civil and interiors',
      rows: [
        ['LOCATION - Midtown'],
        ['Code', 'Work Title', 'Specification', 'Unit', 'Qty', 'Rate', 'Amount', 'RC Rate', 'RC Amount', 'Remarks', 'Brand Spec'],
        ['A', 'Demolition and dismantling', '', '', '', '', '', '', '', '', ''],
        ['CIV-01', 'Wall demolition', '115mm brick wall', 'sft', 100, 150, 15000, 140, 14000, 'incl disposal', 'UltraTech'],
        ['CIV-01', 'Wall demolition repeat', 'Second room', 'sq ft', 50, 150, 7500, 'No RC', '', 'phase 2', 'ACC'],
        ['NEW-99', 'Acoustic panel', 'Custom felt baffle', 'no.', 10, 1200, 15000, '', '', 'math off', 'Saint-Gobain'],
      ],
    },
    {
      name: 'Furniture and fixtures',
      rows: [
        ['LOCATION - Midtown'],
        ['Code', 'Description', 'Size', 'Finish', 'Quantity', 'Unit', 'Unit Price', 'Total', 'Vendor Note'],
        // Shifted layout: Qty before Unit (as in BOQ-FORMAT.md)
        ['FUR-01', 'Phlebotomy chair', '900x600', 'Matte laminate', 2, 'Nos', 18000, 36000, 'Custom colour'],
      ],
    },
  ];

  it('parses real .xlsx and .xls BOQ with repeated codes, shifted qty/unit, No RC, outside-BOQ, newItemCodes, and extra_fields_json', () => {
    for (const bookType of ['xlsx', 'biff8'] as const) {
      const buf = makeWorkbookBuffer(boqSheets, bookType);
      const res = parseBoqWorkbook(buf, {
        expectedStoreHint: { storeCode: 'BLR0001', storeName: 'Midtown' },
        knownItemCodes: new Set(['civ-01', 'fur-01']),
      });

      expect(res.status).toBe('parsed');
      if (res.status !== 'parsed') continue;
      expect(res.parserKindCode).toBe(9810);
      expect(res.is_priced).toBe(true);
      expect(res.location_header).toBe('NorthstarOps Midtown ServiceHub');
      expect(res.carpet_area_sqft).toBe(220);
      expect(res.started_from_sqft).toBe(200);
      expect(res.outside_boq_packages.map((p) => p.po_type_code)).toEqual([9103, 9107]);

      // Keeps repeated CIV-01 rows + FUR-01 + NEW-99
      expect(res.items).toHaveLength(4);
      expect(res.items[0]).toMatchObject({
        code: 'CIV-01',
        package_code: 9151,
        work_category: 'A Demolition and dismantling',
        unit: 'Sq.ft',
        unit_code: 9161,
        quantity: '100',
        quoted_rate_paise: 15000,
        quoted_amount_paise: 1500000,
        rc_rate_paise: 14000,
        is_no_rc: false,
        is_new_catalogue_item: false,
        extra_fields_json: { 'Brand Spec': 'UltraTech' },
      });
      expect(res.items[1]).toMatchObject({
        code: 'CIV-01',
        is_no_rc: true,
        extra_fields_json: { 'Brand Spec': 'ACC' },
      });
      // DM-W457: unknown item_code NEW-99 is flagged in newItemCodes, never rejected
      expect(res.newItemCodes).toEqual(['NEW-99']);
      expect(res.items[2]?.is_new_catalogue_item).toBe(true);
      expect(res.items[2]?.warnings).toContain('LINE_ARITHMETIC_MISMATCH');

      // Shifted qty-before-unit on Furniture tab
      expect(res.items[3]).toMatchObject({
        code: 'FUR-01',
        package_code: 9156,
        unit: 'Nos',
        unit_code: 9163,
        quantity: '2',
        size_spec: '900x600',
        finish_spec: 'Matte laminate',
        extra_fields_json: { 'Vendor Note': 'Custom colour' },
      });
      expect(res.extra_columns).toEqual(['Brand Spec', 'Vendor Note']);
    }
  });

  it('refuses cross-store BOQ workbook when ANY tab names another store (DM-W300)', () => {
    const badSheets = [
      boqSheets[0]!,
      {
        name: 'Services',
        rows: [
          ['Project Name: Oakridge ServiceHub'],
          ['Code', 'Title', 'Unit', 'Qty', 'Rate', 'Amount'],
          ['EL-01', 'DB Box', 'Nos', 1, 5000, 5000],
        ],
      },
    ];
    const buf = makeWorkbookBuffer(badSheets, 'xlsx');
    const res = parseBoqWorkbook(buf, {
      expectedStoreHint: { storeCode: 'BLR0001', storeName: 'Midtown' },
    });
    expect(res).toMatchObject({
      status: 'rejected',
      errorCode: 'CROSS_STORE_WORKBOOK',
      sheetName: 'Services',
      foundStoreLabel: 'Oakridge ServiceHub',
    });
  });

  it('returns Haiku 9820 layout fallback when BOQ headers do not match known aliases (DM-W457)', () => {
    const weirdCsv = makeCsvBuffer([
      ['Random Vendor Quote Sheet'],
      ['ColX', 'ColY', 'ColZ'],
      ['Line 1', '100', '500'],
    ]);
    const res = parseBoqWorkbook(weirdCsv, { filename: 'vendor-quote.csv' });
    expect(res).toMatchObject({
      status: 'needs_ai_layout_fallback',
      parserKindCode: 9820,
      featureKindCode: 9858,
    });
    if (res.status === 'needs_ai_layout_fallback') {
      expect(res.rawGrid.length).toBe(3);
      expect(res.sheetNames.length).toBe(1);
    }

    // Multi-tab workbook with one recognized tab + one unrecognized non-empty tab routes to 9820 with sheetGrids
    const partialWb = makeWorkbookBuffer([
      boqSheets[1]!,
      {
        name: 'Custom Vendor Sheet',
        rows: [
          ['WeirdCol1', 'WeirdCol2'],
          ['X1', 999],
        ],
      },
    ]);
    const partialRes = parseBoqWorkbook(partialWb, {
      expectedStoreHint: { storeCode: 'BLR0001', storeName: 'Midtown' },
    });
    expect(partialRes.status).toBe('needs_ai_layout_fallback');
    if (partialRes.status === 'needs_ai_layout_fallback') {
      expect(Object.keys(partialRes.sheetGrids)).toHaveLength(2);
    }

    // DM-W300 word-boundary check: BLR010 must NOT match expected BLR01
    const prefixCollisionWb = makeWorkbookBuffer([
      {
        name: 'Civil and interiors - BLR010',
        rows: [
          ['Code', 'Work Title', 'Unit', 'Qty', 'Rate', 'Amount'],
          ['CIV-01', 'Wall', 'sft', 10, 100, 1000],
        ],
      },
    ]);
    const prefixRes = parseBoqWorkbook(prefixCollisionWb, {
      expectedStoreHint: { storeCode: 'BLR01', storeName: 'Midtown' },
    });
    expect(prefixRes).toMatchObject({
      status: 'rejected',
      errorCode: 'CROSS_STORE_WORKBOOK',
    });
  });
});

// ==============================================================================================
// 4. Rate Card, Uploaded PO + Coverage, and Schedule (commercial-sheets.ts)
// ==============================================================================================

describe('commercial sheets: rate card, uploaded PO, coverage, and schedule', () => {
  it('parses Rate Card (9311) with optional blank end_date, extra_fields_json, newItemCodes, and refuses 9112', () => {
    const rcBuf = makeWorkbookBuffer([
      {
        name: 'Rates',
        rows: [
          ['Vendor', 'City', 'Item Code', 'Trade', 'Specification', 'Unit', 'Rate (without GST)', 'GST %', 'Start Date', 'End Date', 'Make / Brand'],
          ['BuildCo', 'BLR', 'CIV-01', 'Civil', 'Brick partition 115mm', 'sft', '450.50', '18%', '2026-11-01', '', 'Ultratech'],
          ['BuildCo', 'MUM', 'CIV-NEW-1', '9101', 'Acoustic gypsum ceiling', 'sq ft', '620', '18', '2026-11-01', '2027-03-31', 'Saint-Gobain'],
        ],
      },
    ]);

    const res = parseRateCardWorkbook(rcBuf, {
      knownItemCodes: new Set(['civ-01']),
      priorRatesPaise: new Map([['BLR|civ-01', 42000]]),
    });
    expect(res.status).toBe('parsed');
    if (res.status !== 'parsed') return;
    expect(res.newItemCodes).toEqual(['CIV-NEW-1']);
    expect(res.extra_columns).toEqual(['Make / Brand']);
    expect(res.rows[0]).toMatchObject({
      city_code: 'BLR',
      rate_paise: 45050,
      tax_bp: 1800,
      end_date: null,
      prior_rate_paise: 42000,
      is_new_item_code: false,
      extra_fields_json: { 'Make / Brand': 'Ultratech' },
    });
    expect(res.rows[1]).toMatchObject({
      city_code: 'MUM',
      unit: 'Sq.ft',
      unit_code: 9161,
      end_date: '2027-03-31',
      is_new_item_code: true,
    });

    // Refuses retired 9112
    const retiredBuf = makeCsvBuffer([
      ['Vendor', 'City', 'Item Code', 'Trade', 'Specification', 'Unit', 'Rate', 'GST %', 'Start Date'],
      ['DesignCo', 'BLR', 'DES-01', '9112', 'Design fee', 'LS', '50000', '18%', '2026-11-01'],
    ]);
    const retiredRes = parseRateCardWorkbook(retiredBuf, { filename: 'rc.csv' });
    expect(retiredRes).toMatchObject({ status: 'rejected', errorCode: 'RETIRED_CODE', code: 9112 });

    // Rejects end_date < start_date
    const badDateBuf = makeCsvBuffer([
      ['Vendor', 'City', 'Item Code', 'Trade', 'Specification', 'Unit', 'Rate', 'GST %', 'Start Date', 'End Date'],
      ['BuildCo', 'BLR', 'CIV-01', '9101', 'Wall', 'sft', '100', '18', '2026-11-15', '2026-11-01'],
    ]);
    const badDateRes = parseRateCardWorkbook(badDateBuf, { filename: 'rc.csv' });
    expect(badDateRes).toMatchObject({ status: 'validation_failed', errorCode: 'VALIDATION_FAILED' });
  });

  it('parses Uploaded PO (9319), refuses 9112, matches BOQ lines, and computes BOQ PO coverage (DM-W430)', () => {
    const poBuf = makeWorkbookBuffer([
      {
        name: 'PO',
        rows: [
          ['PO Number:', 'ORG-PO-2026-0091', '', 'Issued Date:', '2026-11-20'],
          ['Vendor:', 'BuildCo Infra', '', 'PO Type:', '9101'],
          ['Retention %:', '5%', '', 'Retention Months:', '6'],
          ['Item Code', 'Description', 'Unit', 'Qty', 'Rate', 'GST %', 'Amount', 'HSN Code'],
          ['CIV-01', 'Wall demolition 115mm', 'sft', 100, 150, 18, 15000, '9954'],
          ['', 'Phlebotomy gypsum ceiling baffle', 'nos', 4, 2500, 18, 10000, '9954'],
        ],
      },
    ]);

    const boqCandidates = [
      { id: 101, item_code: 'CIV-01', title: 'Wall demolition', unit: 'Sq.ft' },
      { id: 102, item_code: 'CIV-02', title: 'Phlebotomy gypsum ceiling baffle', unit: 'Nos' },
      { id: 103, item_code: 'EL-01', title: 'Main distribution board', unit: 'Nos' },
    ];

    const parsedPo = parseUploadedPoWorkbook(poBuf, { boqLines: boqCandidates });
    expect(parsedPo.status).toBe('parsed');
    if (parsedPo.status !== 'parsed') return;
    expect(parsedPo.po_number).toBe('ORG-PO-2026-0091');
    expect(parsedPo.po_type_code).toBe(9101);
    expect(parsedPo.retention_bps).toBe(500);
    expect(parsedPo.base_amount_paise).toBe(2500000);
    expect(parsedPo.tax_paise).toBe(450000);
    expect(parsedPo.gross_total_paise).toBe(2950000);
    expect(parsedPo.extra_columns).toEqual(['HSN Code']);
    expect(parsedPo.lines[0]).toMatchObject({
      store_boq_line_id: 101,
      match_kind: 'exact_code_unit',
      extra_fields_json: { 'HSN Code': '9954' },
    });
    expect(parsedPo.lines[1]).toMatchObject({
      store_boq_line_id: 102,
      match_kind: 'token_score',
    });

    // Refuses PO type 9112 (DM-W428)
    const retiredPo = makeWorkbookBuffer([
      {
        name: 'PO',
        rows: [
          ['PO Type:', '9112'],
          ['Description', 'Qty', 'Rate'],
          ['Design drawings', 1, 50000],
        ],
      },
    ]);
    expect(parseUploadedPoWorkbook(retiredPo)).toMatchObject({
      status: 'rejected',
      errorCode: 'RETIRED_CODE',
      code: 9112,
    });

    // computeBoqPoCoverage marks po_uploaded vs po_not_uploaded and ignores cancelled 3104 POs
    const coverage = computeBoqPoCoverage(boqCandidates, [
      { uploaded_po_id: 5001, po_number: 'ORG-PO-2026-0091', po_status_code: 3102, store_boq_line_id: 101 },
      { uploaded_po_id: 5002, po_number: 'ORG-PO-2026-0092', po_status_code: 3103, store_boq_line_id: 101 },
      { uploaded_po_id: 5003, po_number: 'ORG-PO-CANCELLED', po_status_code: 3104, store_boq_line_id: 103 },
    ]);
    expect(coverage.total_boq_lines).toBe(3);
    expect(coverage.po_uploaded_lines).toBe(1);
    expect(coverage.po_not_uploaded_lines).toBe(2);
    expect(coverage.all_covered).toBe(false);
    expect(coverage.lines[0]).toMatchObject({
      store_boq_line_id: 101,
      coverage_status: 'po_uploaded',
      po_uploaded: true,
      uploaded_po_ids: [5001, 5002],
      po_numbers: ['ORG-PO-2026-0091', 'ORG-PO-2026-0092'],
    });
    expect(coverage.lines[1]).toMatchObject({
      store_boq_line_id: 102,
      coverage_status: 'po_not_uploaded',
      po_uploaded: false,
    });
    expect(coverage.lines[2]).toMatchObject({
      store_boq_line_id: 103,
      coverage_status: 'po_not_uploaded',
      po_uploaded: false,
    });
  });

  it('enforces Schedule ServiceHub <=16d cap (DM-W446), Days [1,6,12,14,16] (DM-W447), and non-ServiceHub custom templates', () => {
    // Valid 39-activity 16-day ServiceHub schedule
    const validOccBuf = makeWorkbookBuffer([
      { name: 'Schedule', rows: make39ActivityScheduleRows({ maxEndDay: 16, holdDays: [1, 6, 12, 14, 16], extraCol: true }) },
    ]);
    const okOcc = parseScheduleWorkbook(validOccBuf);
    expect(okOcc.status).toBe('parsed');
    if (okOcc.status === 'parsed') {
      expect(okOcc.items).toHaveLength(39);
      expect(okOcc.observed_max_end_day).toBe(16);
      expect(okOcc.quality_stage_days).toEqual([1, 6, 12, 14, 16]);
      expect(okOcc.extra_columns).toEqual(['Crew Size']);
      expect(okOcc.items[2]?.extra_fields_json).toEqual({ 'Crew Size': 4 });
    }

    // DM-W446: ServiceHub >16 days refused
    const over16Buf = makeWorkbookBuffer([
      { name: 'Schedule', rows: make39ActivityScheduleRows({ maxEndDay: 17, holdDays: [1, 6, 12, 14, 16] }) },
    ]);
    const over16 = parseScheduleWorkbook(over16Buf);
    expect(over16.status).toBe('validation_failed');
    if (over16.status === 'validation_failed') {
      expect(over16.field_errors.some((e) => e.reason === 'occ_duration_exceeds_16_days')).toBe(true);
    }

    // DM-W447: Superseded ServiceHub hold days [1, 4, 11, 14, 16] refused
    const oldHoldsBuf = makeWorkbookBuffer([
      { name: 'Schedule', rows: make39ActivityScheduleRows({ maxEndDay: 16, holdDays: [1, 4, 11, 14, 16] }) },
    ]);
    const oldHolds = parseScheduleWorkbook(oldHoldsBuf);
    expect(oldHolds.status).toBe('validation_failed');
    if (oldHolds.status === 'validation_failed') {
      expect(oldHolds.field_errors.some((e) => e.reason.includes('invalid_quality_hold_point_day'))).toBe(true);
    }

    // Non-ServiceHub custom capital project (45d, stages [1, 10, 22, 35, 45]) passes
    const labBuf = makeWorkbookBuffer([
      { name: 'Schedule', rows: make39ActivityScheduleRows({ maxEndDay: 45, holdDays: [1, 10, 22, 35, 45] }) },
    ]);
    const labOk = parseScheduleWorkbook(labBuf, {
      isOccStore: false,
      projectTypeCode: 9737,
      maxDurationDays: 45,
      qualityStageDays: [1, 10, 22, 35, 45],
    });
    expect(labOk.status).toBe('parsed');
    if (labOk.status === 'parsed') {
      expect(labOk.observed_max_end_day).toBe(45);
      expect(labOk.quality_stage_days).toEqual([1, 10, 22, 35, 45]);
    }
  });
});

// ==============================================================================================
// 5. All 20 Active Master Lists + List 6 Refusal + People Roster (9378) + Geography (9379)
// ==============================================================================================

describe('master lists (20 active + List 6 retired), people roster (9378), and geography (9379)', () => {
  it('refuses retired List 6 (s_ml_6) with 404 NOT_FOUND (DM-W428) and lists exactly 20 active lists', () => {
    expect(ACTIVE_MASTER_LIST_NUMBERS).toHaveLength(20);
    const dummy = makeCsvBuffer([['a'], ['1']]);
    expect(parseMasterListWorkbook(6, dummy)).toMatchObject({
      status: 'rejected',
      httpStatus: 404,
      errorCode: 'NOT_FOUND',
      listNo: 6,
    });
  });

  it('parses all 20 active master lists and enforces key domain validations', () => {
    // List 1 (dual-tab Part A + Documents)
    const l1 = parseMasterListWorkbook(
      1,
      makeWorkbookBuffer([
        {
          name: 'Part A',
          rows: [
            ['id', 'section', 'question', 'photo_needed', 'blocker', 'Risk Hint'],
            ['A1', 'A. Access', 'Main road visibility', 'Yes', 'No', 'Corner plot preferred'],
          ],
        },
        {
          name: 'Documents',
          rows: [
            ['id', 'document_name', 'who_brings', 'when_needed'],
            ['1', 'Title deed copy', 'Landlord', 'Before TDD Part C'],
          ],
        },
      ]),
    );
    expect(l1.status).toBe('parsed');
    if (l1.status === 'parsed' && 'document_rows' in l1) {
      expect(l1.rows).toHaveLength(1);
      expect(l1.document_rows).toHaveLength(1);
      expect(l1.extra_columns).toEqual(['Risk Hint']);
    }

    // List 2 (TDD Part B)
    const l2 = parseMasterListWorkbook(
      2,
      makeCsvBuffer([
        ['id', 'section', 'item', 'type', 'pass_rule'],
        ['C1', 'C. Civil', 'Slab levelness', 'BLOCKER', 'Within 5mm tolerance'],
      ]),
    );
    expect(l2.status).toBe('parsed');
    const l2Bad = parseMasterListWorkbook(
      2,
      makeCsvBuffer([
        ['id', 'section', 'item', 'type', 'pass_rule'],
        ['C1', 'C. Civil', 'Slab levelness', 'WARN', 'Within 5mm'],
      ]),
    );
    expect(l2Bad.status).toBe('validation_failed');

    // List 3 (TDD Part C)
    expect(
      parseMasterListWorkbook(
        3,
        makeCsvBuffer([
          ['id', 'part', 'field', 'filled_by', 'notes'],
          ['PC1', '1. Property ID', 'Carpet area', 'Engineering', 'Measured by laser'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 9 (SDR format)
    expect(
      parseMasterListWorkbook(9, makeWorkbookBuffer([{ name: 'SDR Template', rows: [['Field', 'Value'], ['Power kW', '']] }])).status,
    ).toBe('parsed');

    // List 10 (3D checklists)
    expect(
      parseMasterListWorkbook(
        10,
        makeCsvBuffer([
          ['checklist_name', 'item_no', 'check_text', 'checked_by', 'must_pass', 'notes'],
          ['fixture_cl', '1', 'Reception counter clearance', 'Retail Coordinator', 'Yes', 'Min 1200mm'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 12 (Rate Card via dispatcher)
    expect(
      parseMasterListWorkbook(
        12,
        makeCsvBuffer([
          ['Vendor', 'City', 'Item Code', 'Trade', 'Specification', 'Unit', 'Rate', 'GST %', 'Start Date'],
          ['BuildCo', 'BLR', 'CIV-01', '9101', 'Brick wall', 'sqft', '250', '18', '2026-11-01'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 13 (Template BOQ with newItemCodes)
    const l13 = parseMasterListWorkbook(
      13,
      makeCsvBuffer([
        ['package_code', 'work_category', 'item_code', 'title', 'specification', 'unit', 'default_qty', 'scaling_kind_code', 'Brand'],
        ['Civil', 'Flooring', 'CIV-NEW', 'Vitrified tiles', '600x600 matte tiles', 'sft', '200', 'Area-scaled', 'Kajaria'],
      ]),
      { nominalSqft: 200, knownItemCodes: new Set(['civ-01']) },
    );
    expect(l13.status).toBe('parsed');
    if (l13.status === 'parsed' && 'newItemCodes' in l13) {
      expect(l13.newItemCodes).toEqual(['CIV-NEW']);
      expect(l13.extra_columns).toEqual(['Brand']);
    }

    // List 15 (Past BOQ benchmarks)
    expect(
      parseMasterListWorkbook(
        15,
        makeCsvBuffer([
          ['city_code', 'reference_store_name', 'package_code', 'item_code', 'specification', 'unit', 'quantity', 'rate', 'total', 'vendor_name'],
          ['BLR', 'Midtown', '9151', 'CIV-01', 'Partition', 'sqft', '10', '500', '5000', 'BuildCo'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 16 (Schedule via dispatcher)
    expect(
      parseMasterListWorkbook(
        16,
        makeWorkbookBuffer([{ name: 'Schedule', rows: make39ActivityScheduleRows() }]),
      ).status,
    ).toBe('parsed');

    // List 17 (Quality checklist)
    expect(
      parseMasterListWorkbook(
        17,
        makeCsvBuffer([
          ['id', 'stage_no', 'check_text', 'pass_when', 'how_to_check', 'tools_needed'],
          ['1', '1', 'Layout marking check', 'Matches GFC', 'Measure diagonal', 'Laser meter'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 20 & List 21 (Takeover checklists: drops Old # per DM-W415, keeps free-text photo_group per DM-W448)
    const takeoverRows = [
      [
        'Old #',
        'Item ID',
        'Section',
        'Element',
        'Standard to pass',
        'How to check',
        'Compare with',
        'Severity (tool)',
        'Grade',
        'Fix owner',
        'Photo group',
        'Photo condition',
        'Photo instruction',
        'Reading to record',
        'Applies to',
        'Related item',
        'Section K overlap',
        'Result options',
        'Pilot Tag',
      ],
      [
        '99',
        'ADM-001',
        'A. Power',
        'DB earthing',
        '< 2 Ohm',
        'Earth tester',
        'GFC E-01',
        'Critical',
        'A',
        'Electrical vendor',
        'Post-Pilot-Custom-Group-7',
        'Always',
        'Photo of meter display',
        'Ohm reading',
        'All stores',
        'None',
        'K2',
        'OK / Not OK',
        'Wave1',
      ],
    ];
    for (const listNo of [20, 21] as const) {
      const res = parseMasterListWorkbook(listNo, makeCsvBuffer(takeoverRows));
      expect(res.status).toBe('parsed');
      if (res.status === 'parsed' && 'rows' in res) {
        expect(res.extra_columns).toEqual(['Pilot Tag']); // Old # excluded!
        const first = res.rows[0] as { photo_group: string; extra_fields_json: Record<string, unknown> };
        expect(first.photo_group).toBe('Post-Pilot-Custom-Group-7');
        expect(first.extra_fields_json).toEqual({ 'Pilot Tag': 'Wave1' });
      }
    }

    // List 22 (Compliance Section K)
    expect(
      parseMasterListWorkbook(
        22,
        makeCsvBuffer([
          ['item_code', 'licence_name', 'authority_or_scope', 'blocks_go_live', 'proof_required'],
          ['K1', 'Shops & Establishment', 'Municipal Corp', 'Yes', 'Registration PDF'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 23 (FM 30-day visit)
    expect(
      parseMasterListWorkbook(
        23,
        makeCsvBuffer([
          ['item_code', 'zone', 'check_text', 'standard_to_pass', 'photo_kind', 'photo_instruction', 'reading_to_record', 'severity_code'],
          ['VIS-01', 'Reception', 'AC cooling', 'Temp <= 24C', 'Reading', 'Photo thermostat', 'Temp C', 'High'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 33 (Vendors & people)
    expect(
      parseMasterListWorkbook(
        33,
        makeCsvBuffer([
          ['vendor_name', 'kind', 'trades', 'cities', 'person_name', 'person_email', 'active', 'MSME Category'],
          ['BuildCo', 'Build vendor', 'Civil, HVAC', 'BLR, MUM', 'Ravi Kumar', 'ravi@buildco.test', 'Yes', 'Small'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 42 (Handover slots)
    expect(
      parseMasterListWorkbook(
        42,
        makeCsvBuffer([
          ['slot_name', 'supplier_role', 'template_file', 'version_label', 'effective_from_ist'],
          ['As-built GFC', 'PM', 'asbuilt-template.pdf', 'v1.0', '2026-11-27'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 43 (Store review contents)
    expect(
      parseMasterListWorkbook(
        43,
        makeCsvBuffer([
          ['section_name', 'source_link', 'version_label', 'effective_from_ist'],
          ['Cost vs Capex', 'store_estimate', 'v1.0', '2026-11-27'],
        ]),
      ).status,
    ).toBe('parsed');

    // List 55 (Cities: validates ^[A-Z]{2,4}$)
    expect(
      parseMasterListWorkbook(
        55,
        makeCsvBuffer([
          ['city_name', 'city_code', 'zone_code', 'Region Lead Note'],
          ['Bengaluru', 'BLR', 'SOUTH', 'Primary hub'],
        ]),
      ).status,
    ).toBe('parsed');
    expect(
      parseMasterListWorkbook(
        55,
        makeCsvBuffer([
          ['city_name', 'city_code'],
          ['Bengaluru', 'bengaluru'],
        ]),
      ).status,
    ).toBe('validation_failed');

    // List 56 (Item catalogue: canonical units + 9112 refusal)
    const l56 = parseMasterListWorkbook(
      56,
      makeCsvBuffer([
        ['item_code', 'default_po_type_code', 'unit', 'specification', 'HSN Code'],
        ['CIV-014', '9101', 'sq ft', 'Gypsum board partition 75mm', '9954'],
        ['EL-002', '9101', 'running mtr', 'Armoured power cable 4 core', '8544'],
      ]),
    );
    expect(l56.status).toBe('parsed');
    if (l56.status === 'parsed' && 'rows' in l56) {
      const r0 = l56.rows[0] as { schema_unit: string; unit_code: number; extra_fields_json: Record<string, unknown> };
      const r1 = l56.rows[1] as { schema_unit: string; unit_code: number };
      expect(r0.schema_unit).toBe('sqft');
      expect(r0.unit_code).toBe(9161);
      expect(r0.extra_fields_json).toEqual({ 'HSN Code': '9954' });
      expect(r1.schema_unit).toBe('rmt');
      expect(r1.unit_code).toBe(9172);
    }
    expect(
      parseMasterListWorkbook(
        56,
        makeCsvBuffer([
          ['item_code', 'default_po_type_code', 'unit', 'specification'],
          ['DES-01', '9112', 'ls', 'Design package'],
        ]),
      ),
    ).toMatchObject({ status: 'rejected', errorCode: 'RETIRED_CODE', code: 9112 });

    // List 58 (Layout templates: only 100 | 200 | 300)
    expect(
      parseMasterListWorkbook(
        58,
        makeCsvBuffer([
          ['template_sqft', 'file_ref', 'version_label', 'effective_from_ist', 'change_reason'],
          ['200', 'layout-200.pdf', 'v1', '2026-11-27', 'Initial'],
        ]),
      ).status,
    ).toBe('parsed');
    expect(
      parseMasterListWorkbook(
        58,
        makeCsvBuffer([
          ['template_sqft', 'file_ref', 'version_label', 'effective_from_ist', 'change_reason'],
          ['250', 'layout-250.pdf', 'v1', '2026-11-27', 'Bad band'],
        ]),
      ).status,
    ).toBe('validation_failed');
  });

  it('parses People Roster (9378, DM-W459) using DB-supplied activeRoles and extra_fields_json', () => {
    const rosterBuf = makeWorkbookBuffer([
      {
        name: 'People',
        rows: [
          ['Email', 'Display Name', 'Role', 'Zone', 'City', 'Cluster', 'Is Outside', 'Vendor Company', 'Employee Code'],
          ['anita@tvastar.test', 'Anita Rao', 'Retail Head', 'SOUTH', '', '', 'No', '', 'EMP-101'],
          ['suresh@tvastar.test', 'Suresh Nair', 'Custom City Ops', '', 'BLR', 'BLR-SOUTH', 'No', '', 'EMP-102'],
          ['vendor1@partner.test', 'Kiran Build', 'Build Vendor', '', 'BLR', '', 'Yes', 'BuildCo Infra', 'EXT-09'],
        ],
      },
    ]);

    const res = parsePeopleRosterWorkbook(rosterBuf, {
      activeRoles: [
        { role_code: 9005, alias: 'Retail Head', active: true, is_outside: false },
        { role_code: 9026, alias: 'Custom City Ops', active: true, is_outside: false },
        { role_code: 9019, alias: 'Build Vendor', active: true, is_outside: true },
      ],
    });
    expect(res.status).toBe('parsed');
    if (res.status !== 'parsed') return;
    expect(res.documentKindCode).toBe(9378);
    expect(res.extra_columns).toEqual(['Employee Code']);
    expect(res.rows[0]).toMatchObject({
      email_ci: 'anita@tvastar.test',
      role_codes: [9005],
      zone_code: 'SOUTH',
      extra_fields_json: { 'Employee Code': 'EMP-101' },
    });
    expect(res.rows[1]).toMatchObject({
      role_codes: [9026],
      city_code: 'BLR',
      cluster_code: 'BLR-SOUTH',
    });
    expect(res.rows[2]).toMatchObject({
      is_outside: true,
      vendor_company: 'BuildCo Infra',
    });
  });

  it('parses Geography Hierarchy (9379, Zone -> City -> Cluster, DM-W460) in multi-sheet and flat formats', () => {
    const multiSheetBuf = makeWorkbookBuffer([
      {
        name: 'Zones',
        rows: [
          ['zone_code', 'zone_name', 'Region Owner Note'],
          ['SOUTH', 'South India', 'High density'],
        ],
      },
      {
        name: 'Cities',
        rows: [
          ['city_code', 'city_name', 'zone_code', 'Launch Tier'],
          ['BLR', 'Bengaluru', 'SOUTH', 'Tier-1'],
        ],
      },
      {
        name: 'Clusters',
        rows: [
          ['cluster_code', 'cluster_name', 'city_code', 'store_manager_email'],
          ['BLR-SOUTH', 'Bengaluru South', 'BLR', 'sm.south@tvastar.test'],
        ],
      },
      {
        name: 'Stores',
        rows: [
          ['store_code', 'store_name', 'city_code', 'cluster_code', 'store_manager_email'],
          ['BLR0001', 'Midtown ServiceHub', 'BLR', 'BLR-SOUTH', 'override.sm@tvastar.test'],
        ],
      },
    ]);

    const res = parseGeographyWorkbook(multiSheetBuf);
    expect(res.status).toBe('parsed');
    if (res.status !== 'parsed') return;
    expect(res.documentKindCode).toBe(9379);
    expect(res.zones).toHaveLength(1);
    expect(res.cities).toHaveLength(1);
    expect(res.clusters).toHaveLength(1);
    expect(res.stores).toHaveLength(1);
    expect(res.stores[0]).toMatchObject({
      store_code: 'BLR0001',
      city_code: 'BLR',
      cluster_code: 'BLR-SOUTH',
      store_manager_email: 'override.sm@tvastar.test',
    });
    expect(res.cities[0]?.extra_fields_json).toEqual({ 'Launch Tier': 'Tier-1' });
    expect(res.clusters[0]?.store_manager_email).toBe('sm.south@tvastar.test');
    expect(res.extra_columns).toEqual(['Region Owner Note', 'Launch Tier']);

    // Flat sheet with orphan city fails validation
    const orphanBuf = makeWorkbookBuffer([
      {
        name: 'Clusters',
        rows: [
          ['cluster_code', 'cluster_name', 'city_code'],
          ['DEL-WEST', 'Delhi West', 'DEL'],
        ],
      },
    ]);
    expect(parseGeographyWorkbook(orphanBuf, { knownCityCodes: new Set(['BLR']) }).status).toBe(
      'validation_failed',
    );
  });
});

// ==============================================================================================
// 6. CSV Export (export/csv.ts)
// ==============================================================================================

describe('CSV export', () => {
  it('emits UTF-8 BOM, CRLF, RFC4180 quoting, formula-injection guard, and auto-appends extra_fields_json columns', () => {
    const rows = [
      {
        code: 'CIV-01',
        title: 'Wall, "115mm"\nBrick',
        delta: -42,
        signedStr: '-12.50',
        formulaEq: '=SUM(A1:A2)',
        formulaPlus: '+cmd|\'/C calc\'!A0',
        formulaMinus: '-1+1',
        formulaAt: '@SUM(1+1)',
        extra_fields_json: { 'Brand Spec': 'UltraTech', 'HSN Code': '9954' },
      },
      {
        code: 'CIV-02',
        title: 'Ceiling',
        delta: 100,
        signedStr: '+100',
        formulaEq: 'safe',
        formulaPlus: 'safe',
        formulaMinus: 'safe',
        formulaAt: 'safe',
        extra_fields_json: { 'Brand Spec': '=HYPERLINK("http://evil")', 'Warranty Years': 5 },
      },
    ];

    const csv = toCsv(rows, [
      { key: 'code', label: 'Code' },
      { key: 'title', label: 'Title' },
      { key: 'delta', label: 'Delta' },
      { key: 'signedStr', label: 'Signed' },
      { key: 'formulaEq', label: 'Eq' },
      { key: 'formulaPlus', label: 'Plus' },
      { key: 'formulaMinus', label: 'Minus' },
      { key: 'formulaAt', label: 'At' },
    ]);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv.endsWith('\r\n')).toBe(true);

    // Inspect lines (note row 1 contains an embedded \n inside quoted field)
    const withoutBom = csv.slice(1);
    const headerLine = withoutBom.split('\r\n')[0];
    expect(headerLine).toBe('Code,Title,Delta,Signed,Eq,Plus,Minus,At,Brand Spec,HSN Code,Warranty Years');

    // Formula-injection neutralization vs numeric preservation
    expect(escapeCsvField('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvField('+cmd')).toBe("'+cmd");
    expect(escapeCsvField('-1+1')).toBe("'-1+1");
    expect(escapeCsvField('@SUM(1)')).toBe("'@SUM(1)");
    expect(escapeCsvField(-42)).toBe('-42');
    expect(escapeCsvField('-12.50')).toBe('-12.50');
    expect(escapeCsvField('+100')).toBe('+100');

    // Extra field formula guard & RFC4180 quoting
    expect(csv).toContain('"Wall, ""115mm""\nBrick"');
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');
    expect(csv).toContain(',UltraTech,9954,\r\n');
    expect(csv).toContain(',,5\r\n');

    expect(csvFilename('BOQ Coverage!', new Date('2026-11-27T10:00:00Z'))).toBe(
      'tvastar-boq-coverage-2026-11-27.csv',
    );
  });
});
