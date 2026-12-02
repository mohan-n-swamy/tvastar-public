// rigor: small — scoped Wave 0 Job 0D unit tests inside packages/contracts/
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ACTIVE_LIST_NOS,
  AI_BUDGET_EXHAUSTED_MESSAGE,
  API_ERROR_CODES,
  API_ERROR_META,
  ActiveListNoSchema,
  ApiErrorCodeSchema,
  ApiErrorEnvelopeSchema,
  ApiMetaSchema,
  BigIntIdSchema,
  CodeIntSchema,
  EXTRA_FIELDS_MAX_COLUMNS,
  EntityIdSchema,
  ExtraFieldValueSchema,
  ExtraFieldsMapSchema,
  ExtractedAdvancePiSchema,
  ExtractedExcelColumnMapSchema,
  ExtractedFinalBillSchema,
  ExtractedLeaseAgreementSchema,
  ExtractedLicenceSchema,
  ExtractedRateCardSchema,
  ExtractedUploadedPoSchema,
  FieldErrorSchema,
  FileUploadCompleteRequestSchema,
  FileUploadInitRequestSchema,
  GeographyRowSchema,
  IsoDateSchema,
  MasterListSaveMetaSchema,
  PaiseSchema,
  PaginationQuerySchema,
  ParsedDocConfirmRequestSchema,
  ParsedDocumentPreviewSchema,
  ParsedDocumentStatusCodeSchema,
  ParserKindCodeSchema,
  PeopleRosterRowSchema,
  RETIRED_LIST_NO,
  RolePolicyUpdateSchema,
  StateTransitionRequestSchema,
  UtcInstantSchema,
  UuidV7Schema,
  WriteReceiptSchema,
  apiListSuccessSchema,
  apiSuccessSchema,
  apiWriteSuccessSchema,
  isActiveListNo,
} from '../src/index.js';

const VALID_UUID_V7 = '0193b8a1-2e40-7b12-8a34-56789abcdef0';
const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const VALID_UTC = '2026-11-26T13:12:04.123Z';
const VALID_SHA256 = 'a'.repeat(64);

describe('error-codes registry & API_ERROR_META', () => {
  it('defines the exact 29 closed API error codes from 16 §4–§5', () => {
    expect(API_ERROR_CODES).toHaveLength(29);
    expect(new Set(API_ERROR_CODES).size).toBe(29);
    expect(API_ERROR_CODES[0]).toBe('AUTH_REQUIRED');
    expect(API_ERROR_CODES[API_ERROR_CODES.length - 1]).toBe('INTERNAL_ERROR');
    expect(Object.keys(API_ERROR_META).sort()).toEqual([...API_ERROR_CODES].sort());

    for (const code of API_ERROR_CODES) {
      expect(ApiErrorCodeSchema.parse(code)).toBe(code);
    }
    expect(ApiErrorCodeSchema.safeParse('CUSTOM_SLICE_ERROR').success).toBe(false);
  });

  it('maps HTTP statuses and defaultRetryable flags accurately per 16 §5', () => {
    expect(API_ERROR_META.AI_BUDGET_EXHAUSTED).toEqual({ status: 503, defaultRetryable: false });
    expect(API_ERROR_META.AI_UPSTREAM_FAILED).toEqual({ status: 503, defaultRetryable: true });
    expect(API_ERROR_META.STORAGE_UNAVAILABLE).toEqual({ status: 503, defaultRetryable: true });
    expect(API_ERROR_META.DEPENDENCY_UNAVAILABLE).toEqual({ status: 503, defaultRetryable: true });
    expect(API_ERROR_META.INTERNAL_ERROR).toEqual({ status: 500, defaultRetryable: true });
    expect(API_ERROR_META.PRECONDITION_REQUIRED).toEqual({ status: 428, defaultRetryable: false });
    expect(API_ERROR_META.PAYLOAD_TOO_LARGE).toEqual({ status: 413, defaultRetryable: false });
    expect(API_ERROR_META.UNSUPPORTED_MEDIA_TYPE).toEqual({ status: 415, defaultRetryable: false });
    expect(API_ERROR_META.RATE_LIMITED).toEqual({ status: 429, defaultRetryable: true });

    for (const code of [
      'VERSION_CONFLICT',
      'ILLEGAL_TRANSITION',
      'DUPLICATE_CONFLICT',
      'GUARD_FAILED',
      'IDEMPOTENCY_KEY_REUSED_MISMATCH',
    ] as const) {
      expect(API_ERROR_META[code]).toEqual({ status: 409, defaultRetryable: false });
    }
    expect(API_ERROR_META.IDEMPOTENCY_IN_PROGRESS).toEqual({ status: 409, defaultRetryable: true });

    for (const code of [
      'CAMERA_PROOF_REQUIRED',
      'CROSS_STORE_WORKBOOK',
      'RETIRED_CODE',
      'PARSE_UNCONFIRMED',
      'VALIDATION_FAILED',
    ] as const) {
      expect(API_ERROR_META[code]).toEqual({ status: 422, defaultRetryable: false });
    }

    expect(AI_BUDGET_EXHAUSTED_MESSAGE).toBe(
      'AI assistance is paused because the monthly AI budget is spent.',
    );
  });
});

describe('scalar wire schemas & envelopes', () => {
  it('validates BigIntId, UuidV7, EntityId, UtcInstant, IsoDate, Paise, CodeInt', () => {
    expect(BigIntIdSchema.parse('42')).toBe('42');
    expect(BigIntIdSchema.parse('9223372036854775807')).toBe('9223372036854775807');
    expect(BigIntIdSchema.safeParse('0').success).toBe(false);
    expect(BigIntIdSchema.safeParse('01').success).toBe(false);
    expect(BigIntIdSchema.safeParse('12345678901234567890').success).toBe(false);
    expect(BigIntIdSchema.safeParse(42).success).toBe(false);

    expect(UuidV7Schema.parse(VALID_UUID_V7)).toBe(VALID_UUID_V7);
    expect(UuidV7Schema.safeParse(VALID_UUID_V4).success).toBe(false);
    expect(UuidV7Schema.safeParse(VALID_UUID_V7.toUpperCase()).success).toBe(false);

    expect(EntityIdSchema.parse('101')).toBe('101');
    expect(EntityIdSchema.parse(VALID_UUID_V7)).toBe(VALID_UUID_V7);
    expect(EntityIdSchema.safeParse('not-an-id').success).toBe(false);

    expect(UtcInstantSchema.parse(VALID_UTC)).toBe(VALID_UTC);
    expect(UtcInstantSchema.safeParse('2026-11-26T13:12:04Z').success).toBe(false);
    expect(UtcInstantSchema.safeParse('2026-11-26T13:12:04.123+05:30').success).toBe(false);
    expect(UtcInstantSchema.safeParse('2026-02-30T00:00:00.000Z').success).toBe(false);

    expect(IsoDateSchema.parse('2026-11-26')).toBe('2026-11-26');
    expect(IsoDateSchema.safeParse('2026-02-30').success).toBe(false);
    expect(IsoDateSchema.safeParse(VALID_UTC).success).toBe(false);

    expect(PaiseSchema.parse(0)).toBe(0);
    expect(PaiseSchema.parse(125050)).toBe(125050);
    expect(PaiseSchema.parse(-500)).toBe(-500);
    expect(PaiseSchema.safeParse(12.5).success).toBe(false);
    expect(PaiseSchema.safeParse(Number.MAX_SAFE_INTEGER + 1).success).toBe(false);

    expect(CodeIntSchema.parse(1000)).toBe(1000);
    expect(CodeIntSchema.parse(9999)).toBe(9999);
    expect(CodeIntSchema.safeParse(999).success).toBe(false);
    expect(CodeIntSchema.safeParse(10000).success).toBe(false);
  });

  it('enforces flat scalar ExtraFieldsMapSchema and rejects nested objects/arrays/prototype keys', () => {
    expect(ExtraFieldValueSchema.parse('Grade A')).toBe('Grade A');
    expect(ExtraFieldValueSchema.parse(12.5)).toBe(12.5);
    expect(ExtraFieldValueSchema.parse(true)).toBe(true);
    expect(ExtraFieldValueSchema.parse(null)).toBeNull();
    expect(ExtraFieldValueSchema.safeParse(Number.NaN).success).toBe(false);
    expect(ExtraFieldValueSchema.safeParse(Number.POSITIVE_INFINITY).success).toBe(false);

    const validMap = { Brand: 'Asian Paints', LeadDays: 7, Priority: true, Notes: null };
    expect(ExtraFieldsMapSchema.parse(validMap)).toEqual(validMap);

    expect(ExtraFieldsMapSchema.safeParse({ nested: { a: 1 } }).success).toBe(false);
    expect(ExtraFieldsMapSchema.safeParse({ list: ['a', 'b'] }).success).toBe(false);
    expect(ExtraFieldsMapSchema.safeParse({ ' untrimmed ': 'x' }).success).toBe(false);

    const protoObj = JSON.parse('{"__proto__":"polluted"}');
    expect(ExtraFieldsMapSchema.safeParse(protoObj).success).toBe(false);
    expect(ExtraFieldsMapSchema.safeParse({ constructor: 'x' }).success).toBe(false);
    expect(ExtraFieldsMapSchema.safeParse({ prototype: 'x' }).success).toBe(false);

    const tooMany: Record<string, string> = {};
    for (let i = 0; i <= EXTRA_FIELDS_MAX_COLUMNS; i += 1) {
      tooMany[`col_${i}`] = 'v';
    }
    expect(ExtraFieldsMapSchema.safeParse(tooMany).success).toBe(false);

    expect(ExtraFieldsMapSchema.safeParse({ huge: 'x'.repeat(17 * 1024) }).success).toBe(false);
  });

  it('validates API success, list, write-receipt, and error envelopes', () => {
    const meta = ApiMetaSchema.parse({
      request_id: VALID_UUID_V7,
      server_time_utc: VALID_UTC,
      api_version: 'v1',
      idempotent_replay: false,
    });

    const receipt = WriteReceiptSchema.parse({
      receipt_id: '5001',
      received_at_utc: VALID_UTC,
      version: 2,
      next_holder: {
        role_code: 9002,
        role_alias: 'Project Manager',
        user_id: '19',
        display_name: 'Asha',
        due_at_utc: null,
      },
    });

    const successEnvelope = apiSuccessSchema(z.object({ id: BigIntIdSchema })).parse({
      ok: true,
      data: { id: '7' },
      meta,
    });
    expect(successEnvelope.data.id).toBe('7');

    const listEnvelope = apiListSuccessSchema(z.object({ code: CodeIntSchema })).parse({
      ok: true,
      data: [{ code: 1001 }],
      page: { limit: 200, has_more: false, next_cursor: null, total_count: 1 },
      meta,
    });
    expect(listEnvelope.page.limit).toBe(200);

    const writeEnvelope = apiWriteSuccessSchema(z.object({ status_code: CodeIntSchema })).parse({
      ok: true,
      data: { status_code: 8730 },
      receipt,
      meta,
    });
    expect(writeEnvelope.receipt.receipt_id).toBe('5001');

    expect(FieldErrorSchema.parse({ field: 'rate_paise', reason: 'blank_required_cell', row: 4 })).toEqual({
      field: 'rate_paise',
      reason: 'blank_required_cell',
      row: 4,
    });
    expect(FieldErrorSchema.safeParse({ field: 'x', reason: 'y', row: 0 }).success).toBe(false);

    const errEnvelope = ApiErrorEnvelopeSchema.parse({
      ok: false,
      error: {
        code: 'AI_BUDGET_EXHAUSTED',
        message: AI_BUDGET_EXHAUSTED_MESSAGE,
        retryable: false,
        details: {
          ai_fallback: {
            manual_path_available: true,
            parsed_document_id: '88',
            ai_run_id: '91',
          },
        },
      },
      meta,
    });
    expect(errEnvelope.error.code).toBe('AI_BUDGET_EXHAUSTED');
  });
});

describe('parsed-document contracts', () => {
  it('exposes the exact 20 ACTIVE_LIST_NOS and excludes retired list 6 (DM-W428)', () => {
    expect(ACTIVE_LIST_NOS).toEqual([
      1, 2, 3, 9, 10, 12, 13, 15, 16, 17, 20, 21, 22, 23, 33, 42, 43, 55, 56, 58,
    ]);
    expect(ACTIVE_LIST_NOS).toHaveLength(20);
    expect(RETIRED_LIST_NO).toBe(6);
    expect(isActiveListNo(6)).toBe(false);
    expect(isActiveListNo(12)).toBe(true);
    expect(ActiveListNoSchema.safeParse(6).success).toBe(false);
    expect(ActiveListNoSchema.parse(56)).toBe(56);
  });

  it('validates status codes, parser codes, and ai_run_id invariants on ParsedDocumentPreviewSchema', () => {
    for (const code of [8710, 8720, 8730, 8740]) {
      expect(ParsedDocumentStatusCodeSchema.parse(code)).toBe(code);
    }
    expect(ParsedDocumentStatusCodeSchema.safeParse(8750).success).toBe(false);

    for (const code of [9810, 9820, 9830]) {
      expect(ParserKindCodeSchema.parse(code)).toBe(code);
    }
    expect(ParserKindCodeSchema.safeParse(9840).success).toBe(false);

    const basePreview = {
      parsed_document_id: '120',
      file_id: VALID_UUID_V7,
      secondary_file_id: null,
      document_kind_code: 9311,
      document_kind_alias: 'Rate card',
      parser_kind_code: 9810 as const,
      parser_kind_alias: 'Deterministic Excel/CSV code',
      ai_run_id: null,
      status_code: 8720 as const,
      status_alias: 'Parsed, awaiting human confirmation',
      version: 1,
      ai_budget_paused: false,
      error_text: null,
      summary: {
        total_rows: 10,
        valid_rows: 10,
        failing_rows: 0,
        added_count: 3,
        changed_count: 2,
        retired_count: 0,
        new_item_code_count: 1,
      },
      extra_columns: ['Warranty Months'],
      new_item_codes: ['CIV-999'],
      field_errors: [],
      rows: [{ item_code: 'CIV-999', extra_fields_json: { 'Warranty Months': 12 } }],
    };

    expect(ParsedDocumentPreviewSchema.parse(basePreview).ai_run_id).toBeNull();
    // 9810 with non-null ai_run_id violates 10-schema.sql L730
    expect(ParsedDocumentPreviewSchema.safeParse({ ...basePreview, ai_run_id: '99' }).success).toBe(false);
    // 9820 with null ai_run_id violates 10-schema.sql L731
    expect(
      ParsedDocumentPreviewSchema.safeParse({ ...basePreview, parser_kind_code: 9820, ai_run_id: null }).success,
    ).toBe(false);
    // 9820 with non-null ai_run_id passes
    expect(
      ParsedDocumentPreviewSchema.parse({ ...basePreview, parser_kind_code: 9820, ai_run_id: '45' }).ai_run_id,
    ).toBe('45');
  });

  it('supports both 8720->8730 1-tap confirm and 8740->8730 manual_rows fallback', () => {
    const meta = MasterListSaveMetaSchema.parse({
      change_reason: 'Q4 vendor rate card refresh',
      effective_from_ist: '2026-12-01',
      allow_same_day_supersede: true,
    });
    expect(meta.allow_same_day_supersede).toBe(true);
    expect(
      MasterListSaveMetaSchema.safeParse({ change_reason: 'no', effective_from_ist: '2026-12-01' }).success,
    ).toBe(false);

    // 1-tap confirm (8720 -> 8730)
    const oneTap = ParsedDocConfirmRequestSchema.parse({
      parsed_document_id: '55',
      expected_version: 1,
      change_reason: 'Initial rate card upload',
      effective_from_ist: '2026-12-01',
      new_item_codes: ['CIV-999'],
      extra_columns: ['Warranty Months'],
    });
    expect(oneTap.manual_rows).toBeUndefined();

    // Manual fallback (8740 -> 8730 after $50 stop DM-W436)
    const manual = ParsedDocConfirmRequestSchema.parse({
      parsed_document_id: '56',
      expected_version: 2,
      change_reason: 'Manual entry after monthly AI budget stop',
      effective_from_ist: '2026-12-01',
      manual_rows: [
        { item_code: 'CIV-101', rate_paise: 120000, extra_fields_json: { Remark: 'Verified' } },
      ],
    });
    expect(manual.manual_rows).toHaveLength(1);

    // Reject empty manual_rows or nested objects in extra_fields
    expect(
      ParsedDocConfirmRequestSchema.safeParse({ ...oneTap, manual_rows: [] }).success,
    ).toBe(false);
    expect(
      ParsedDocConfirmRequestSchema.safeParse({
        ...oneTap,
        manual_rows: [{ extra_fields: { bad: { nested: true } } }],
      }).success,
    ).toBe(false);
  });

  it('validates all structured extraction schemas (9841-9844, 9852-9853, 9858, 9378, 9379)', () => {
    expect(
      ExtractedAdvancePiSchema.parse({
        vendor_name: 'Apex Interiors',
        gstin: '29ABCDE1234F1Z5',
        pi_number: 'PI-2026-01',
        pi_date: '2026-11-20',
        pi_amount_paise: 5000000,
        tax_paise: 900000,
        currency_code: 'INR',
      }).warnings,
    ).toEqual([]);

    expect(
      ExtractedFinalBillSchema.parse({
        bill_no: 'INV-44',
        bill_date: '2026-11-25',
        vendor_name: 'Apex Interiors',
        gstin: null,
        po_number: 'PO-901',
        billed_base_paise: 1000000,
        billed_tax_paise: 180000,
        currency_code: 'INR',
        lines: [
          {
            line_no: 1,
            item_code: 'CIV-01',
            description: 'Tile flooring',
            unit: 'Sq.ft',
            billed_qty: '125.500',
            jmr_qty: '120.000',
            billed_rate_paise: 8500,
            amount_paise: 1066750,
            extra_fields: { Room: 'Reception' },
          },
        ],
      }).lines,
    ).toHaveLength(1);

    expect(
      ExtractedRateCardSchema.parse({
        vendor_name: 'Apex Interiors',
        city_name: 'Bengaluru',
        start_date: '2026-12-01',
        end_date: null,
        lines: [
          {
            item_code: 'CIV-01',
            default_po_type_code: 9101,
            unit: 'Sq.ft',
            specification: 'Vitrified tiles',
            rate_paise: 8500,
            tax_bp: 1800,
            currency_code: 'INR',
            is_new_catalogue_item: true,
            extra_fields: { Make: 'Kajaria' },
          },
        ],
        extra_columns: ['Make'],
        new_item_codes: ['CIV-01'],
      }).extra_columns,
    ).toEqual(['Make']);

    expect(
      ExtractedUploadedPoSchema.parse({
        po_number: 'PO-2026-88',
        issued_date: '2026-11-18',
        vendor_name: 'Apex Interiors',
        po_type_code: 9101,
        retention_bps: 500,
        retention_months: 6,
        base_amount_paise: 4500000,
        tax_paise: 810000,
        currency_code: 'INR',
        lines: [
          {
            line_no: 1,
            description: 'Civil package',
            unit: 'LS',
            quantity: '1',
            rate_paise: 4500000,
            tax_bp: 1800,
            amount_paise: 4500000,
          },
        ],
      }).retention_bps,
    ).toBe(500);

    expect(
      ExtractedLeaseAgreementSchema.parse({
        signed_on: '2026-11-01',
        committed_handover_date: '2026-11-10',
        rent_free_start_date: '2026-11-10',
        rent_free_days: 30,
        rent_start_date: '2026-12-10',
        monthly_rent_paise: 15000000,
        currency_code: 'INR',
        handover_source_clause: 'Clause 4.1',
        rent_source_clause: 'Clause 5.2',
        melento_ref: 'MEL-778',
      }).rent_free_days,
    ).toBe(30);

    expect(
      ExtractedLicenceSchema.parse({
        licence_type_code: 5210,
        applied_on: '2026-11-01',
        received_on: '2026-11-15',
        expiry_on: '2027-11-14',
        authority_ref: 'BBMP-2026-102',
      }).authority_ref,
    ).toBe('BBMP-2026-102');

    expect(
      ExtractedExcelColumnMapSchema.parse({
        header_row_index: 3,
        canonical_column_map: { item_code: 'Item #', rate_paise: 4 },
        extra_columns: ['Brand', 'Lead Time'],
        sheet_name: 'Civil',
      }).header_row_index,
    ).toBe(3);

    expect(
      PeopleRosterRowSchema.parse({
        email_ci: 'USER.ONE@EXAMPLE.COM',
        display_name: 'Asha Rao',
        phone: '+919999999999',
        is_outside: false,
        role_grants: [{ role_code: 9005, zone_id: '2', city_id: null, cluster_id: null }],
        store_assignments: [{ store_id: '14', role_code: 9002 }],
        managed_cluster_ids: ['7'],
        extra_fields: { EmployeeId: 'E-104' },
      }).email_ci,
    ).toBe('user.one@example.com');
    expect(
      PeopleRosterRowSchema.safeParse({
        email_ci: 'user@example.com',
        display_name: 'Bad Role',
        is_outside: false,
        role_grants: [{ role_code: 8999 }],
      }).success,
    ).toBe(false);

    expect(
      GeographyRowSchema.parse({
        entity_kind: 'cluster',
        zone_code: 'SOUTH',
        zone_name: 'South Zone',
        city_code: 'BLR',
        city_name: 'Bengaluru',
        cluster_code: 'BLR-EAST',
        cluster_name: 'Bengaluru East',
        store_manager_email: 'sm@example.com',
        extra_fields: { RegionTag: 'Tier-1' },
      }).cluster_code,
    ).toBe('BLR-EAST');

    // Geography validation rules: must name an entity, and cluster requires city_code
    expect(GeographyRowSchema.safeParse({}).success).toBe(false);
    expect(GeographyRowSchema.safeParse({ cluster_code: 'BLR-EAST' }).success).toBe(false);
    expect(GeographyRowSchema.safeParse({ city_code: 'blr' }).success).toBe(false);
  });
});

describe('api/common request schemas', () => {
  it('validates StateTransitionRequestSchema and PaginationQuerySchema', () => {
    const tr = StateTransitionRequestSchema.parse({
      to_code: 1004,
      expected_version: 3,
      effective_at_utc: VALID_UTC,
      reason: '  Approved after inspection  ',
      payload: { note_id: '9' },
    });
    expect(tr.reason).toBe('Approved after inspection');
    expect(StateTransitionRequestSchema.safeParse({ to_code: 1004, expected_version: 0 }).success).toBe(false);

    expect(PaginationQuerySchema.parse({})).toEqual({ limit: 50 });
    expect(PaginationQuerySchema.parse({ limit: '25', cursor: 'eyJ2IjoxfQ' })).toEqual({
      limit: 25,
      cursor: 'eyJ2IjoxfQ',
    });
    expect(PaginationQuerySchema.safeParse({ limit: '101' }).success).toBe(false);
    expect(PaginationQuerySchema.safeParse({ cursor: 'not valid!' }).success).toBe(false);
  });

  it('validates RolePolicyUpdateSchema (DM-W459)', () => {
    const policy = RolePolicyUpdateSchema.parse({
      role_code: 9005,
      scope_kind_code: 9882,
      commercial_allowed: false,
      settings_keeper: true,
      allowed_screens: ['s_settings_home', 's_ml_55'],
      allowed_actions: ['ml.55.manage'],
      expected_version: 1,
      extra_fields_json: { Department: 'Retail' },
    });
    expect(policy.role_code).toBe(9005);

    expect(
      RolePolicyUpdateSchema.safeParse({ ...policy, role_code: 9100 }).success,
    ).toBe(false);
    expect(
      RolePolicyUpdateSchema.safeParse({ ...policy, scope_kind_code: 9889 }).success,
    ).toBe(false);
    expect(
      RolePolicyUpdateSchema.safeParse({
        ...policy,
        extra_fields_json: { bad: ['nested'] },
      }).success,
    ).toBe(false);
  });

  it('validates FileUploadInitRequestSchema & FileUploadCompleteRequestSchema strictly (15 §5.1)', () => {
    const validInit = {
      file_id: VALID_UUID_V7,
      store_id: '42',
      artifact_kind_code: 9318,
      photo_slot_code: null,
      subject_ref: { subject_table: 'store', subject_id: '42' },
      parse_context: { boq_stage: 'priced_ch3' as const },
      declared_mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      declared_size_bytes: 204800,
      declared_sha256: VALID_SHA256,
      original_filename: 'store_boq_v1.xlsx',
      capture_source_code: 9302 as const,
      captured_at_utc: null,
      gps_lat_e6: null,
      gps_lng_e6: null,
      gps_accuracy_m: null,
    };
    expect(FileUploadInitRequestSchema.parse(validInit).store_id).toBe('42');

    // Reject client-supplied is_commercial or vendor_company_id
    expect(FileUploadInitRequestSchema.safeParse({ ...validInit, is_commercial: false }).success).toBe(false);
    expect(
      FileUploadInitRequestSchema.safeParse({ ...validInit, vendor_company_id: '10' }).success,
    ).toBe(false);

    // Reject path traversal / control characters in original_filename
    for (const badName of ['../evil.xlsx', 'dir/file.xlsx', 'dir\\file.xlsx', '.', '..', 'a\nb.xlsx']) {
      expect(
        FileUploadInitRequestSchema.safeParse({ ...validInit, original_filename: badName }).success,
      ).toBe(false);
    }

    // Complete request: BOQ (9318) requires boq_stage; Carryover (9372) requires carryover_kind
    expect(
      FileUploadCompleteRequestSchema.parse({
        link: { subject_table: 'store', subject_id: '42', photo_slot_code: null },
        parse: { document_kind_code: 9318, boq_stage: 'priced_ch3' },
      }).parse?.boq_stage,
    ).toBe('priced_ch3');

    expect(
      FileUploadCompleteRequestSchema.safeParse({
        parse: { document_kind_code: 9318 },
      }).success,
    ).toBe(false);
    expect(
      FileUploadCompleteRequestSchema.safeParse({
        parse: { document_kind_code: 9372 },
      }).success,
    ).toBe(false);
    // rigor: small — carryover_kind passes when provided
    expect(
      FileUploadCompleteRequestSchema.parse({
        parse: { document_kind_code: 9372, carryover_kind: 'open_pos' },
      }).parse?.carryover_kind,
    ).toBe('open_pos');

    // List 6 must reach server for 404 NOT_FOUND
    expect(
      FileUploadCompleteRequestSchema.parse({
        parse: { document_kind_code: 9375, master_list_no: 6 },
      }).parse?.master_list_no,
    ).toBe(6);

    // Reject forbidden string document_kind / photo_slot keys (E1)
    expect(
      FileUploadCompleteRequestSchema.safeParse({
        parse: { document_kind: 'boq_priced', document_kind_code: 9318, boq_stage: 'priced_ch3' },
      }).success,
    ).toBe(false);
    expect(
      FileUploadCompleteRequestSchema.safeParse({
        link: { subject_table: 'upkeep_event', subject_id: '9', photo_slot: 'before' },
      }).success,
    ).toBe(false);
  });
});
