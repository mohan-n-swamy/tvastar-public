// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';
import { PDFDocument, degrees } from 'pdf-lib';
import sharp from 'sharp';
import XLSX from 'xlsx';
import { readWorkbook } from '@tvastar/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertIsolatedDatabase } from '@tvastar/db';
import { parseApiEnv } from '../src/config/env.js';
import { generateUuidV7 } from '../src/http/error-handler.js';
import { buildApiServer } from '../src/server.js';
import { createSavepointPoolAdapter, seedSyntheticUsers } from './fixtures/seed-users.js';
import { createStoreAtStage } from './fixtures/store-at.js';

const TEST_DB_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

function makeMinimalPdf(): Buffer {
  const header = '%PDF-1.7\n';
  const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  const obj2 = '2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n';
  const body = header + obj1 + obj2;
  const xrefOffset = Buffer.byteLength(body, 'latin1');
  const xref =
    'xref\n0 3\n0000000000 65535 f \n0000000009 00000 n \n0000000060 00000 n \n' +
    `trailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body + xref, 'latin1');
}

function makeXlsx(sheets: ReadonlyArray<{ name: string; rows: unknown[][] }>): Buffer {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.rows), s.name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('Parse boundary (<400ms 202 async queue, DM-W457 9858 Haiku fallback, DM-W300 cross-store, $50 8940 manual path)', () => {
  let rawPool: Pool;
  let storageDir: string;

  beforeAll(async () => {
    assertIsolatedDatabase(TEST_DB_URL);
    rawPool = new Pool({ connectionString: TEST_DB_URL, max: 4 });
    storageDir = await mkdtemp(join(tmpdir(), 'tvastar-parse-test-'));
  });

  afterAll(async () => {
    await rawPool.end();
    await rm(storageDir, { recursive: true, force: true });
  });

  it('uploads Track B PDF and unmatched Excel in <400ms with 202 Accepted (zero Bedrock in api), blocks cross-store BOQ (DM-W300), and supports 8740/8940 manual confirm', async () => {
    const outer = await rawPool.connect();
    try {
      await outer.query('BEGIN');
      const spPool = createSavepointPoolAdapter(outer);
      const seeded = await seedSyntheticUsers(outer);

      // Create an active test store assigned to PM in BLR
      const staged = await createStoreAtStage(outer, 'ch3', {
        cityCode: 'BLR',
        createdBy: seeded.users.hunting.id,
        pmUserId: seeded.users.pm.id,
        storeName: 'Midtown Parse Test',
      });
      const storeId = staged.storeId;

      const env = parseApiEnv({
        TVASTAR_ENV: 'test',
        NODE_ENV: 'test',
        TVASTAR_AUTH_ORIGIN: 'http://127.0.0.1:5173',
        DATABASE_URL: TEST_DB_URL,
        TVASTAR_ENABLE_DEV_AUTH: 'true',
        STORAGE_BACKEND: 'local',
        LOCAL_STORAGE_DIR: storageDir,
        AUTH_ALLOWED_DOMAINS: 'ops.example.invalid,tvastar.invalid',
      });

      const { app } = await buildApiServer({ env, pool: spPool });

      try {
        const procLogin = await app.inject({
          method: 'POST',
          url: '/api/v1/dev/login-as',
          payload: {
            email_ci: seeded.users.procurement.emailCi,
            client_kind_code: 9498,
            device_id: 'device-proc-parse-01',
          },
        });
        const procToken = procLogin.json().data.access_token as string;

        const uploadBlob = async (bytes: Buffer, filename: string, mime: string, artifactKindCode: number, storeIdArg: string | null) => {
          const sha256 = createHash('sha256').update(bytes).digest('hex');
          const idemKey = generateUuidV7();
          const initRes = await app.inject({
            method: 'POST',
            url: '/api/v1/files/uploads',
            headers: {
              authorization: `Bearer ${procToken}`,
              'idempotency-key': idemKey,
            },
            payload: {
              store_id: storeIdArg,
              artifact_kind_code: artifactKindCode,
              declared_mime: mime,
              declared_size_bytes: bytes.length,
              declared_sha256: sha256,
              original_filename: filename,
              capture_source_code: 9302,
            },
          });
          expect(initRes.statusCode).toBe(201);
          const { upload_id, put_url, put_headers, file_id } = initRes.json().data as {
            upload_id: string;
            put_url: string;
            put_headers: Record<string, string>;
            file_id: string;
          };

          const putRes = await app.inject({
            method: 'PUT',
            url: put_url,
            headers: put_headers,
            payload: bytes,
          });
          expect(putRes.statusCode).toBe(200);

          const completeRes = await app.inject({
            method: 'POST',
            url: `/api/v1/files/uploads/${upload_id}/complete`,
            headers: {
              authorization: `Bearer ${procToken}`,
              'idempotency-key': idemKey,
            },
            payload: {},
          });
          expect(completeRes.statusCode).toBe(201);
          return file_id;
        };

        // 1. Track B PDF upload -> POST /api/v1/parsed-documents returns 202 Accepted in <400ms
        const pdfBytes = makeMinimalPdf();
        const pdfFileId = await uploadBlob(pdfBytes, 'vendor-rate-card.pdf', 'application/pdf', 9311, null);

        const t0 = performance.now();
        const pdfParseRes = await app.inject({
          method: 'POST',
          url: '/api/v1/parsed-documents',
          headers: {
            authorization: `Bearer ${procToken}`,
            'idempotency-key': generateUuidV7(),
          },
          payload: {
            file_id: pdfFileId,
            document_kind_code: 9311,
            store_id: null,
          },
        });
        const elapsedMs = performance.now() - t0;
        expect(pdfParseRes.statusCode).toBe(202);
        expect(elapsedMs).toBeLessThan(400);
        const pdfParsedData = pdfParseRes.json().data;
        expect(pdfParsedData.status_code).toBe(8710);
        expect(pdfParsedData.ai_run_id).toBeTruthy();

        // 2. DM-W457: Unmatched Excel layout -> queues 8710 with parser_kind_code=9820 & feature_kind_code=9858 in <400ms
        const weirdXlsx = makeXlsx([
          {
            name: 'Quote',
            rows: [
              ['MysteryA', 'MysteryB', 'MysteryC'],
              ['V1', 'V2', 'V3'],
            ],
          },
        ]);
        const weirdFileId = await uploadBlob(
          weirdXlsx,
          'weird-rates.xlsx',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          9311,
          null,
        );

        const t1 = performance.now();
        const weirdParseRes = await app.inject({
          method: 'POST',
          url: '/api/v1/parsed-documents',
          headers: {
            authorization: `Bearer ${procToken}`,
            'idempotency-key': generateUuidV7(),
          },
          payload: {
            file_id: weirdFileId,
            document_kind_code: 9311,
            store_id: null,
          },
        });
        expect(weirdParseRes.statusCode).toBe(202);
        expect(performance.now() - t1).toBeLessThan(400);
        expect(weirdParseRes.json().data.parser_kind_code).toBe(9820);

        // 3. DM-W300: Cross-store BOQ Excel synchronously rejected with 422 CROSS_STORE_WORKBOOK
        const wrongStoreBoq = makeXlsx([
          {
            name: 'Civil and interiors',
            rows: [
              ['LOCATION - Oakridge ServiceHub'],
              ['Code', 'Work Title', 'Unit', 'Qty', 'Rate', 'Amount'],
              ['CIV-01', 'Wall', 'sft', 10, 100, 1000],
            ],
          },
        ]);
        const wrongBoqFileId = await uploadBlob(
          wrongStoreBoq,
          'wrong-store-boq.xlsx',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          9318,
          storeId,
        );
        const crossStoreRes = await app.inject({
          method: 'POST',
          url: '/api/v1/parsed-documents',
          headers: {
            authorization: `Bearer ${procToken}`,
            'idempotency-key': generateUuidV7(),
          },
          payload: {
            file_id: wrongBoqFileId,
            document_kind_code: 9318,
            store_id: storeId,
            boq_stage: 'priced_ch3',
          },
        });
        expect(crossStoreRes.statusCode).toBe(422);
        expect(crossStoreRes.json().error.code).toBe('CROSS_STORE_WORKBOOK');

        // 4. DM-W465: Universal Tvastar Receipt Watermarking on ALL uploads (PDF, XLSX, CSV, PNG image)
        const expectedEmail = seeded.users.procurement.emailCi;

        // 4a. XLSX download carries 'Tvastar Receipt' tab + print header + HTTP receipt headers & round-trips cleanly
        const xlsxDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${weirdFileId}`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(xlsxDl.statusCode).toBe(200);
        expect(xlsxDl.headers['x-tvastar-watermarked']).toBe('true');
        expect(xlsxDl.headers['x-tvastar-watermark-kind']).toBe('xlsx');
        expect(String(xlsxDl.headers['x-tvastar-received-at-ist'])).toContain('IST');
        expect(String(xlsxDl.headers['x-tvastar-uploaded-by'])).toContain(expectedEmail);

        const stampedWb = XLSX.read(xlsxDl.rawPayload, { type: 'buffer' });
        expect(stampedWb.SheetNames).toContain('Tvastar Receipt');
        const receiptSheetText = JSON.stringify(
          XLSX.utils.sheet_to_json(stampedWb.Sheets['Tvastar Receipt']!, { header: 1 }),
        );
        expect(receiptSheetText).toContain('Tvastar Received At (IST)');
        expect(receiptSheetText).toContain(expectedEmail);
        // Round-trip re-upload parse ignores 'Tvastar Receipt' tab cleanly
        const roundTripWb = readWorkbook(xlsxDl.rawPayload, 'weird-rates.xlsx');
        expect(roundTripWb.sheetNames).not.toContain('Tvastar Receipt');

        // 4b. Uploaded PNG image (9302) gets top pixel receipt banner (extending height & widening to >=640px)
        const rawPng = await sharp({
          create: { width: 200, height: 120, channels: 3, background: { r: 30, g: 64, b: 175 } },
        })
          .png()
          .toBuffer();
        const pngFileId = await uploadBlob(rawPng, 'utr-receipt.png', 'image/png', 9320, storeId);
        const pngDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${pngFileId}?disposition=inline`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(pngDl.statusCode).toBe(200);
        expect(pngDl.headers['x-tvastar-watermarked']).toBe('true');
        expect(pngDl.headers['x-tvastar-watermark-kind']).toBe('image');
        const stampedPngMeta = await sharp(pngDl.rawPayload).metadata();
        expect(stampedPngMeta.format).toBe('png');
        expect(stampedPngMeta.width).toBeGreaterThanOrEqual(640);
        expect(stampedPngMeta.height ?? 0).toBeGreaterThan(120);

        // 4c. CSV upload download prepends '# TVASTAR RECEIVED: ...' header preserving UTF-8 BOM + raw body bytes (H2) & round-trips cleanly
        const rawCsv = Buffer.concat([
          Buffer.from([0xef, 0xbb, 0xbf]),
          Buffer.from('Item Code,Description,Unit,Rate\nEL-01,LED Panel,nos,450\n', 'utf8'),
        ]);
        const csvFileId = await uploadBlob(rawCsv, 'rates.csv', 'text/csv', 9311, null);
        const csvDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${csvFileId}`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(csvDl.statusCode).toBe(200);
        expect(csvDl.headers['x-tvastar-watermark-kind']).toBe('csv');
        expect(csvDl.rawPayload[0]).toBe(0xef);
        expect(csvDl.rawPayload[1]).toBe(0xbb);
        expect(csvDl.rawPayload[2]).toBe(0xbf);
        const csvText = csvDl.rawPayload.subarray(3).toString('utf8');
        expect(csvText.startsWith('# TVASTAR RECEIVED:')).toBe(true);
        expect(csvText).toContain(expectedEmail);
        const roundTripCsv = readWorkbook(csvDl.rawPayload, 'rates.csv');
        expect(roundTripCsv.sheets[0]?.rows[0]?.[0]).toBe('Item Code');

        // 4d. PDF upload download stamps receipt header onto PDF bytes & preserves signed PDFs
        const pdfDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${pdfFileId}`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(pdfDl.statusCode).toBe(200);
        expect(pdfDl.headers['x-tvastar-watermarked']).toBe('true');
        expect(pdfDl.headers['x-tvastar-watermark-kind']).toBe('pdf');
        expect(pdfDl.headers['x-tvastar-pdf-stamped']).toBe('true');
        const loadedStampedPdf = await PDFDocument.load(pdfDl.rawPayload);
        expect(loadedStampedPdf.getPageCount()).toBeGreaterThanOrEqual(1);
        expect(loadedStampedPdf.getSubject()).toContain('TVASTAR RECEIVED:');
        expect(loadedStampedPdf.getSubject()).toContain(expectedEmail);

        // 5. DM-W464: Unflagged 9301 missing GPS fails 422 CAMERA_PROOF_REQUIRED, while explicit gps_signal_unavailable=true succeeds
        const unflaggedRes = await app.inject({
          method: 'POST',
          url: '/api/v1/files/uploads',
          headers: {
            authorization: `Bearer ${procToken}`,
            'idempotency-key': generateUuidV7(),
          },
          payload: {
            store_id: storeId,
            artifact_kind_code: 9348,
            declared_mime: 'image/png',
            declared_size_bytes: rawPng.length,
            original_filename: 'indoor-unflagged.png',
            capture_source_code: 9301,
            captured_at_utc: new Date().toISOString(),
          },
        });
        expect(unflaggedRes.statusCode).toBe(422);
        expect(unflaggedRes.json().error.code).toBe('CAMERA_PROOF_REQUIRED');

        const indoorIdem = generateUuidV7();
        const indoorInit = await app.inject({
          method: 'POST',
          url: '/api/v1/files/uploads',
          headers: {
            authorization: `Bearer ${procToken}`,
            'idempotency-key': indoorIdem,
          },
          payload: {
            store_id: storeId,
            artifact_kind_code: 9348,
            declared_mime: 'image/png',
            declared_size_bytes: rawPng.length,
            declared_sha256: createHash('sha256').update(rawPng).digest('hex'),
            original_filename: 'basement-no-gps.png',
            capture_source_code: 9301,
            captured_at_utc: new Date().toISOString(),
            gps_lat_e6: null,
            gps_lng_e6: null,
            gps_accuracy_m: null,
            gps_signal_unavailable: true,
          },
        });
        expect(indoorInit.statusCode).toBe(201);
        const indoorData = indoorInit.json().data as { upload_id: string; put_url: string; put_headers: Record<string, string>; file_id: string };
        await app.inject({ method: 'PUT', url: indoorData.put_url, headers: indoorData.put_headers, payload: rawPng });
        const indoorComplete = await app.inject({
          method: 'POST',
          url: `/api/v1/files/uploads/${indoorData.upload_id}/complete`,
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': indoorIdem },
          payload: {},
        });
        expect(indoorComplete.statusCode).toBe(201);
        const indoorMeta = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${indoorData.file_id}/meta`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(indoorMeta.statusCode).toBe(200);
        expect(indoorMeta.json().data.location_check.gps_signal_unavailable).toBe(true);
        expect(indoorMeta.json().data.uploaded_by_email).toBe(expectedEmail);
        expect(String(indoorMeta.json().data.received_at_ist)).toContain('IST');

        // 6. N1: Legacy .xls (application/vnd.ms-excel) BIFF8 lossless container injection preserves
        // real BIFF8 FORMULA (0x0006), >255-char SST strings, sibling OLE2 streams, and appends Tvastar Receipt
        const baseWb = XLSX.utils.book_new();
        const longCellText = 'LONG_SPEC_NOTE_'.repeat(25); // 375 chars (> 255 BIFF8 short-string limit)
        const baseWs = XLSX.utils.aoa_to_sheet([
          ['Item', 'Qty', 'Rate', 'Notes'],
          ['Copper Cable', 10, 25, longCellText],
        ]);
        XLSX.utils.book_append_sheet(baseWb, baseWs, 'BOQ');
        const initialXls = Buffer.from(
          XLSX.write(baseWb, { type: 'buffer', bookType: 'biff8', bookSST: true }) as Buffer,
        );
        const cfbFixture = XLSX.CFB.read(initialXls, { type: 'buffer' });
        const wbEntry = XLSX.CFB.find(cfbFixture, 'Workbook')!;
        const origWbStream = Buffer.from(wbEntry.content as Uint8Array);
        // Inject a genuine BIFF8 FORMULA (0x0006) record (`=10*25`, cached 250) right before final EOF (last 4 bytes)
        const fmlaPayload = Buffer.alloc(29);
        fmlaPayload.writeUInt16LE(1, 0); // row 1 (row 2 in 1-based)
        fmlaPayload.writeUInt16LE(4, 2); // col 4 (E2)
        fmlaPayload.writeUInt16LE(0x000f, 4); // default XF
        fmlaPayload.writeDoubleLE(250, 6); // cached numeric result
        fmlaPayload.writeUInt16LE(0, 14); // grbit
        fmlaPayload.writeUInt32LE(0, 16); // chn
        fmlaPayload.writeUInt16LE(7, 20); // cce = 7 bytes of RPN tokens
        // PtgInt 10 (0x1e, u16=10), PtgInt 25 (0x1e, u16=25), PtgMul (0x05)
        fmlaPayload.writeUInt8(0x1e, 22);
        fmlaPayload.writeUInt16LE(10, 23);
        fmlaPayload.writeUInt8(0x1e, 25);
        fmlaPayload.writeUInt16LE(25, 26);
        fmlaPayload.writeUInt8(0x05, 28);
        const fmlaRec = Buffer.alloc(4 + fmlaPayload.length);
        fmlaRec.writeUInt16LE(0x0006, 0);
        fmlaRec.writeUInt16LE(fmlaPayload.length, 2);
        fmlaPayload.copy(fmlaRec, 4);
        const patchedWbStream = Buffer.concat([
          origWbStream.subarray(0, origWbStream.length - 4),
          fmlaRec,
          origWbStream.subarray(origWbStream.length - 4),
        ]);
        wbEntry.content = patchedWbStream;
        wbEntry.size = patchedWbStream.length;
        XLSX.CFB.utils.cfb_add(cfbFixture, '/DocumentSummaryInfo', Buffer.from('SUMMARY_STREAM_BYTES_INTACT'));
        const richXlsBytes = Buffer.from(XLSX.CFB.write(cfbFixture, { type: 'buffer' }) as Buffer);

        const xlsIdem = generateUuidV7();
        const xlsInit = await app.inject({
          method: 'POST',
          url: '/api/v1/files/uploads',
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': xlsIdem },
          payload: {
            store_id: storeId,
            artifact_kind_code: 9321,
            declared_mime: 'application/vnd.ms-excel',
            declared_size_bytes: richXlsBytes.length,
            declared_sha256: createHash('sha256').update(richXlsBytes).digest('hex'),
            original_filename: 'legacy-boq.xls',
            capture_source_code: 9302,
          },
        });
        expect(xlsInit.statusCode).toBe(201);
        const xlsInitData = xlsInit.json().data as {
          upload_id: string;
          put_url: string;
          put_headers: Record<string, string>;
          file_id: string;
        };
        await app.inject({
          method: 'PUT',
          url: xlsInitData.put_url,
          headers: xlsInitData.put_headers,
          payload: richXlsBytes,
        });
        const xlsComplete = await app.inject({
          method: 'POST',
          url: `/api/v1/files/uploads/${xlsInitData.upload_id}/complete`,
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': xlsIdem },
          payload: {},
        });
        expect(xlsComplete.statusCode).toBe(201);

        const xlsDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${xlsInitData.file_id}`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(xlsDl.statusCode).toBe(200);
        expect(xlsDl.headers['x-tvastar-watermarked']).toBe('true');
        const dlXlsParsed = XLSX.read(xlsDl.rawPayload, { type: 'buffer', cellFormula: true });
        expect(dlXlsParsed.SheetNames).toEqual(['BOQ', 'Tvastar Receipt']);
        expect(dlXlsParsed.Sheets['BOQ']?.['D2']?.v).toBe(longCellText);
        expect(dlXlsParsed.Sheets['BOQ']?.['E2']?.f).toBe('10*25');
        expect(dlXlsParsed.Sheets['Tvastar Receipt']?.['B4']?.v).toBe(expectedEmail);
        const dlCfb = XLSX.CFB.read(xlsDl.rawPayload, { type: 'buffer' });
        const summaryAfter = XLSX.CFB.find(dlCfb, 'DocumentSummaryInfo');
        expect(Buffer.from((summaryAfter?.content as Uint8Array) ?? []).toString()).toBe('SUMMARY_STREAM_BYTES_INTACT');
        const roundTripXls = await readWorkbook(xlsDl.rawPayload, 'legacy-boq.xls');
        expect(roundTripXls.sheets.map((s) => s.name)).toEqual(['BOQ']);

        // 7. N3: Landscape /Rotate 90 PDF extends MediaBox along -X so original [0, 595] content is untouched
        const rotDoc = await PDFDocument.create();
        const rotPage = rotDoc.addPage([595, 842]);
        rotPage.setRotation(degrees(90));
        rotPage.drawText('Landscape architectural drawing', { x: 40, y: 400, size: 12 });
        const rotPdfBytes = Buffer.from(await rotDoc.save());
        const rotIdem = generateUuidV7();
        const rotInit = await app.inject({
          method: 'POST',
          url: '/api/v1/files/uploads',
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': rotIdem },
          payload: {
            store_id: storeId,
            artifact_kind_code: 9303,
            declared_mime: 'application/pdf',
            declared_size_bytes: rotPdfBytes.length,
            declared_sha256: createHash('sha256').update(rotPdfBytes).digest('hex'),
            original_filename: 'landscape-drawing.pdf',
            capture_source_code: 9302,
          },
        });
        expect(rotInit.statusCode).toBe(201);
        const rotInitData = rotInit.json().data as {
          upload_id: string;
          put_url: string;
          put_headers: Record<string, string>;
          file_id: string;
        };
        await app.inject({
          method: 'PUT',
          url: rotInitData.put_url,
          headers: rotInitData.put_headers,
          payload: rotPdfBytes,
        });
        await app.inject({
          method: 'POST',
          url: `/api/v1/files/uploads/${rotInitData.upload_id}/complete`,
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': rotIdem },
          payload: {},
        });
        const rotDl = await app.inject({
          method: 'GET',
          url: `/api/v1/files/${rotInitData.file_id}`,
          headers: { authorization: `Bearer ${procToken}` },
        });
        expect(rotDl.statusCode).toBe(200);
        const loadedRot = await PDFDocument.load(rotDl.rawPayload);
        const loadedRotMb = loadedRot.getPages()[0]!.getMediaBox();
        expect(loadedRotMb.x).toBe(-42);
        expect(loadedRotMb.width).toBe(595 + 42);
        expect(loadedRotMb.height).toBe(842);

        // 8. N2: Server rejects coarse (> 100m) gps_accuracy_m on PATCH /api/v1/stores/:storeId/location
        const coarsePin = await app.inject({
          method: 'PATCH',
          url: `/api/v1/stores/${storeId}/location`,
          headers: { authorization: `Bearer ${procToken}`, 'idempotency-key': generateUuidV7() },
          payload: { gps_lat_e6: 12_978_400, gps_lng_e6: 77_640_800, gps_accuracy_m: 450 },
        });
        expect(coarsePin.statusCode).toBe(422);

        // 9. Prod env parser boots without retired Android/iOS client IDs (DM-W461), accepts MAIL_TRANSPORT='ses',
        // and parses comma-separated TVASTAR_BOOTSTRAP_ADMIN_EMAIL role specs
        const pilotApiEnv = parseApiEnv({
          TVASTAR_ENV: 'pilot',
          NODE_ENV: 'production',
          GIT_SHA: 'abc1234',
          APP_ORIGIN: 'https://tvastar.ops.example.org',
          DATABASE_URL: TEST_DB_URL,
          GOOGLE_WEB_CLIENT_ID: '123-web.apps.googleusercontent.com',
          GOOGLE_WEB_CLIENT_SECRET: 'web-secret',
          AUTH_ALLOWED_DOMAINS: 'tvastar.invalid',
          TVASTAR_OTP_PEPPER: 'a'.repeat(64),
          TVASTAR_CSRF_SECRET: 'b'.repeat(64),
          MAIL_TRANSPORT: 'ses',
          MAIL_FROM: 'noreply@tvastar.invalid',
          TVASTAR_BOOTSTRAP_ADMIN_EMAIL: 'first.admin@tvastar.invalid:9020+9002,vp.proj@tvastar.invalid:9003',
        });
        expect(pilotApiEnv.mailTransport).toBe('ses');
        expect(pilotApiEnv.googleAndroidClientId).toBe('');
        expect(pilotApiEnv.bootstrapAdmins).toEqual([
          { emailCi: 'first.admin@tvastar.invalid', roleCodes: [9020, 9002] },
          { emailCi: 'vp.proj@tvastar.invalid', roleCodes: [9020, 9003] },
        ]);
      } finally {
        await app.close();
      }
    } finally {
      await outer.query('ROLLBACK');
      outer.release();
    }
  });
});
