/**
 * @tvastar/contracts — parsed-document (place 87) contracts.
 *
 * Sources: specs/015-tvastra-lld/28-master.md §2.3 (preview / save meta / confirm body),
 * 15-files-and-parse.md §7.1 / §7.1a / §7.3 / §7.4 / §10.2 (confirm contract and extraction shapes),
 * 14-worker-and-clocks.md Job 14 (9858 column-map shape), 25-ch5 licence parse (9853).
 *
 * A1: these schemas validate what Bedrock/Track A hands back. They never compute totals; every rupee
 * amount is recomputed in deterministic integer paise by packages/core on confirm (E3).
 */
import { z } from 'zod';
import {
  BigIntIdSchema,
  CodeIntSchema,
  ExtraFieldsMapSchema,
  FieldErrorSchema,
  IsoDateSchema,
  PaiseSchema,
  RoleCodeSchema,
  UuidV7Schema,
} from './error-codes.js';

// ---------------------------------------------------------------------------
// Master Lists (28-master §2.3)
// ---------------------------------------------------------------------------

/** The 20 active `s_ml_*` lists. List 6 (Purchase order numbers) is retired and absent (DM-W428). */
export const ACTIVE_LIST_NOS = [
  1, 2, 3, 9, 10, 12, 13, 15, 16, 17, 20, 21, 22, 23, 33, 42, 43, 55, 56, 58,
] as const;
export type ActiveListNo = (typeof ACTIVE_LIST_NOS)[number];

/** Retired list: every `/settings/lists/6/*` endpoint returns 404 NOT_FOUND (DM-W428). */
export const RETIRED_LIST_NO = 6 as const;

export function isActiveListNo(value: number): value is ActiveListNo {
  return (ACTIVE_LIST_NOS as readonly number[]).includes(value);
}

export const ActiveListNoSchema = z
  .number()
  .int()
  .refine(isActiveListNo, { message: 'must be one of the 20 active master list numbers' });

// ---------------------------------------------------------------------------
// Status and parser kind codes (place 87 / place 98)
// ---------------------------------------------------------------------------

/** 8710 Queued, 8720 Parsed, 8730 Confirmed by human, 8740 Parse failed. */
export const PARSED_DOCUMENT_STATUS_CODES = [8710, 8720, 8730, 8740] as const;
export const ParsedDocumentStatusCodeSchema = z.union([
  z.literal(8710),
  z.literal(8720),
  z.literal(8730),
  z.literal(8740),
]);
export type ParsedDocumentStatusCode = z.infer<typeof ParsedDocumentStatusCodeSchema>;

/** 9810 deterministic TS (ai_run_id NULL), 9820 Bedrock Haiku 4.5, 9830 Bedrock Sonnet 5. */
export const PARSER_KIND_CODES = [9810, 9820, 9830] as const;
export const ParserKindCodeSchema = z.union([z.literal(9810), z.literal(9820), z.literal(9830)]);
export type ParserKindCode = z.infer<typeof ParserKindCodeSchema>;

/** `parsed_document.document_kind_code` range (10-schema.sql CHECK 9311..9379). */
export const DocumentKindCodeSchema = CodeIntSchema.min(9311).max(9379);

/** Fixed-decimal quantity string, NUMERIC(12,3) (16 §3). Never an IEEE-754 number. */
export const DecimalQtySchema = z.string().regex(/^-?\d{1,9}(\.\d{1,3})?$/, 'must be a fixed decimal string (max 3dp)');
export type DecimalQty = z.infer<typeof DecimalQtySchema>;

const CurrencyInrSchema = z.literal('INR');
const TaxBpSchema = z.number().int().min(0).max(10000);
const NonNegativeIntSchema = z.number().int().min(0);
const OptionalTextSchema = z.string().nullable();

// ---------------------------------------------------------------------------
// ParsedDocumentPreview<TRow> (28-master §2.3)
// ---------------------------------------------------------------------------

export const ParsedDocumentSummarySchema = z.object({
  total_rows: NonNegativeIntSchema,
  valid_rows: NonNegativeIntSchema,
  failing_rows: NonNegativeIntSchema,
  added_count: NonNegativeIntSchema,
  changed_count: NonNegativeIntSchema,
  retired_count: NonNegativeIntSchema,
  /** s_ml_12 and s_ml_13: unknown item_codes flagged for auto-upsert (DM-W457). */
  new_item_code_count: NonNegativeIntSchema.optional(),
});
export type ParsedDocumentSummary = z.infer<typeof ParsedDocumentSummarySchema>;

/** Preview factory so each list/document kind can type its own `rows`. */
export function createParsedDocumentPreviewSchema<TRow extends z.ZodTypeAny>(rowSchema: TRow) {
  return z
    .object({
      parsed_document_id: BigIntIdSchema,
      file_id: UuidV7Schema,
      /** s_ml_1 (docs file) and s_ml_17 (SOP file). */
      secondary_file_id: UuidV7Schema.nullable(),
      document_kind_code: CodeIntSchema,
      document_kind_alias: z.string(),
      parser_kind_code: ParserKindCodeSchema,
      parser_kind_alias: z.string(),
      /** NULL iff 9810 deterministic pass; non-NULL on 9820/9830 incl. 9858 Excel Haiku fallback (DM-W457). */
      ai_run_id: BigIntIdSchema.nullable(),
      status_code: ParsedDocumentStatusCodeSchema,
      status_alias: z.string(),
      /** Optimistic concurrency version on parsed_document. */
      version: z.number().int().min(1),
      /** true when Bedrock hit the $50 stop (ai_run.status_code = 8940, DM-W436). */
      ai_budget_paused: z.boolean(),
      error_text: z.string().nullable(),
      summary: ParsedDocumentSummarySchema,
      /** Unmapped non-empty spreadsheet headers preserved in row.extra_fields_json (DM-W458, DM-W459, DM-W460). */
      extra_columns: z.array(z.string()),
      /** s_ml_12 and s_ml_13: flagged item_codes auto-upserted into item_catalogue on confirm (DM-W457). */
      new_item_codes: z.array(z.string()).optional(),
      field_errors: z.array(FieldErrorSchema),
      rows: z.array(rowSchema),
    })
    .superRefine((preview, ctx) => {
      // 10-schema.sql: parser 9810 => ai_run_id IS NULL; parser 9820/9830 => ai_run_id IS NOT NULL.
      if (preview.parser_kind_code === 9810 && preview.ai_run_id !== null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ai_run_id'],
          message: 'ai_run_id must be null for deterministic parser 9810',
        });
      }
      if (preview.parser_kind_code !== 9810 && preview.ai_run_id === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ai_run_id'],
          message: 'ai_run_id is required for AI parsers 9820/9830',
        });
      }
    });
}

/** Row shape is list-specific; the generic preview carries opaque rows with optional `extra_fields_json`. */
export const ParsedDocumentPreviewRowSchema = z
  .object({ extra_fields_json: ExtraFieldsMapSchema.optional() })
  .passthrough();
export type ParsedDocumentPreviewRow = z.infer<typeof ParsedDocumentPreviewRowSchema>;

export const ParsedDocumentPreviewSchema = createParsedDocumentPreviewSchema(ParsedDocumentPreviewRowSchema);
export type ParsedDocumentPreview = z.infer<typeof ParsedDocumentPreviewSchema>;

// ---------------------------------------------------------------------------
// Save meta + confirm request (28-master §2.3 row 7)
// ---------------------------------------------------------------------------

export const MasterListSaveMetaSchema = z.object({
  change_reason: z.string().trim().min(3).max(500),
  /** YYYY-MM-DD in Asia/Kolkata; default UTC instant = 00:00:00+05:30. */
  effective_from_ist: IsoDateSchema,
  /** Proposal: on a same-date collision the server allocates the ruled next timestamp. */
  allow_same_day_supersede: z.boolean().optional(),
});
export type MasterListSaveMeta = z.infer<typeof MasterListSaveMetaSchema>;

/**
 * One hand-keyed row for the 8740 -> 8730 fallback. Canonical fields are list-specific and
 * validated by packages/core per list (DM-W407); this contract only guarantees the extra-column map.
 * NOTE (spec inconsistency, kept as written): 28-master preview rows use `extra_fields_json`,
 * 15 §7.1a confirmed_payload lines use `extra_fields`. Both are accepted and validated as flat maps.
 */
export const ManualRowSchema = z
  .object({
    extra_fields_json: ExtraFieldsMapSchema.optional(),
    extra_fields: ExtraFieldsMapSchema.optional(),
  })
  .passthrough();
export type ManualRow = z.infer<typeof ManualRowSchema>;

const ItemCodeSchema = z.string().trim().min(1).max(120);
const ExtraColumnHeaderSchema = z.string().trim().min(1).max(200);

/**
 * POST /api/v1/settings/lists/:listNo/confirm body.
 *  - 8720 -> 8730 (1-tap): send `parsed_document_id`, `expected_version`, `change_reason`, `effective_from_ist`.
 *  - 8740 -> 8730 (manual fallback after the $50 Bedrock stop DM-W436 or an unreadable PDF): also send `manual_rows`.
 * The 8720/8740 status lives on the locked DB row, so `manual_rows` stays optional here.
 */
export const ParsedDocConfirmRequestSchema = MasterListSaveMetaSchema.extend({
  parsed_document_id: BigIntIdSchema,
  expected_version: z.number().int().min(1),
  manual_rows: z.array(ManualRowSchema).min(1).optional(),
  list_meta: z.record(z.string(), z.unknown()).optional(),
  /** Lists 12/13: item_codes to auto-upsert into item_catalogue on confirm instead of 422 (DM-W457). */
  new_item_codes: z.array(ItemCodeSchema).optional(),
  /** Unmapped column headers persisted to extra_fields_json on confirm (DM-W458). */
  extra_columns: z.array(ExtraColumnHeaderSchema).max(64).optional(),
});
export type ParsedDocConfirmRequest = z.infer<typeof ParsedDocConfirmRequestSchema>;

// ---------------------------------------------------------------------------
// Structured extraction (Bedrock output validated at the boundary, A12 / I10)
// ---------------------------------------------------------------------------

const GstinSchema = z.string().trim().max(15).nullable();
const WarningsSchema = z.array(z.string()).default([]);

/** 9843 Parse advance PI PDF/image (15 §7.1a `9320` payload fields). */
export const ExtractedAdvancePiSchema = z.object({
  vendor_name: OptionalTextSchema,
  gstin: GstinSchema,
  pi_number: OptionalTextSchema,
  pi_date: IsoDateSchema.nullable(),
  pi_amount_paise: PaiseSchema.nullable(),
  tax_paise: PaiseSchema.nullable(),
  currency_code: CurrencyInrSchema,
  warnings: WarningsSchema,
});
export type ExtractedAdvancePi = z.infer<typeof ExtractedAdvancePiSchema>;

const FinalBillLineSchema = z.object({
  line_no: z.number().int().min(1),
  item_code: OptionalTextSchema.optional(),
  description: z.string(),
  unit: OptionalTextSchema,
  billed_qty: DecimalQtySchema.nullable(),
  jmr_qty: DecimalQtySchema.nullable(),
  billed_rate_paise: PaiseSchema.nullable(),
  amount_paise: PaiseSchema.nullable(),
  extra_fields: ExtraFieldsMapSchema.optional(),
});

/** 9844 Parse final bill / JMR (15 §7.1a `9321`/`9322`, §10.2 row 3). */
export const ExtractedFinalBillSchema = z.object({
  bill_no: OptionalTextSchema,
  bill_date: IsoDateSchema.nullable(),
  vendor_name: OptionalTextSchema,
  gstin: GstinSchema,
  po_number: OptionalTextSchema,
  billed_base_paise: PaiseSchema.nullable(),
  billed_tax_paise: PaiseSchema.nullable(),
  currency_code: CurrencyInrSchema,
  lines: z.array(FinalBillLineSchema),
  warnings: WarningsSchema,
});
export type ExtractedFinalBill = z.infer<typeof ExtractedFinalBillSchema>;

const RateCardLineSchema = z.object({
  item_code: z.string(),
  default_po_type_code: CodeIntSchema.nullable().optional(),
  unit: z.string(),
  specification: z.string(),
  rate_paise: PaiseSchema,
  tax_bp: TaxBpSchema,
  currency_code: CurrencyInrSchema,
  is_new_catalogue_item: z.boolean().optional(),
  extra_fields: ExtraFieldsMapSchema.optional(),
});

/** 9841 Parse rate card PDF/image (15 §7.1a `9311`). */
export const ExtractedRateCardSchema = z.object({
  vendor_name: OptionalTextSchema,
  city_name: OptionalTextSchema,
  start_date: IsoDateSchema.nullable(),
  end_date: IsoDateSchema.nullable(),
  lines: z.array(RateCardLineSchema),
  extra_columns: z.array(z.string()).default([]),
  new_item_codes: z.array(z.string()).optional(),
  warnings: WarningsSchema,
});
export type ExtractedRateCard = z.infer<typeof ExtractedRateCardSchema>;

const UploadedPoLineSchema = z.object({
  line_no: z.number().int().min(1),
  item_code: OptionalTextSchema.optional(),
  description: z.string(),
  unit: z.string(),
  quantity: DecimalQtySchema,
  rate_paise: PaiseSchema.nullable(),
  tax_bp: TaxBpSchema.nullable(),
  amount_paise: PaiseSchema.nullable(),
  extra_fields: ExtraFieldsMapSchema.optional(),
});

/** 9842 Parse uploaded PO PDF/image (15 §7.1a `9319`). Tvastar never issues POs (DM-W428); this only reads them. */
export const ExtractedUploadedPoSchema = z.object({
  po_number: OptionalTextSchema,
  issued_date: IsoDateSchema.nullable(),
  vendor_name: OptionalTextSchema,
  po_type_code: CodeIntSchema.nullable(),
  retention_bps: z.number().int().min(0).max(10000).nullable(),
  retention_months: NonNegativeIntSchema.nullable(),
  base_amount_paise: PaiseSchema.nullable(),
  tax_paise: PaiseSchema.nullable(),
  currency_code: CurrencyInrSchema,
  lines: z.array(UploadedPoLineSchema),
  warnings: WarningsSchema,
});
export type ExtractedUploadedPo = z.infer<typeof ExtractedUploadedPoSchema>;

/**
 * 9852 Parse lease agreement dates and rent clause (Melento signed agreement, 21-ch1).
 * Derived, not spec-defined: field names follow the `agreement_record` columns in 10-schema.sql.
 */
export const ExtractedLeaseAgreementSchema = z.object({
  signed_on: IsoDateSchema.nullable(),
  committed_handover_date: IsoDateSchema.nullable(),
  rent_free_start_date: IsoDateSchema.nullable(),
  rent_free_days: NonNegativeIntSchema.nullable(),
  rent_start_date: IsoDateSchema.nullable(),
  monthly_rent_paise: PaiseSchema.nullable(),
  currency_code: CurrencyInrSchema,
  handover_source_clause: OptionalTextSchema,
  rent_source_clause: OptionalTextSchema,
  melento_ref: OptionalTextSchema,
  warnings: WarningsSchema,
});
export type ExtractedLeaseAgreement = z.infer<typeof ExtractedLeaseAgreementSchema>;

/** 9853 Parse licence certificate dates (25-ch5: `{ licence_type_code, applied_on, received_on, expiry_on, authority_ref }`). */
export const ExtractedLicenceSchema = z.object({
  licence_type_code: CodeIntSchema.nullable(),
  applied_on: IsoDateSchema.nullable(),
  received_on: IsoDateSchema.nullable(),
  expiry_on: IsoDateSchema.nullable(),
  authority_ref: OptionalTextSchema,
  warnings: WarningsSchema,
});
export type ExtractedLicence = z.infer<typeof ExtractedLicenceSchema>;

/**
 * 9858 Map unmatched Excel/CSV layout to canonical schema (DM-W457). Haiku is asked ONLY for
 * `{ header_row_index, canonical_column_map, extra_columns }` (14-worker Job 14); deterministic TS then reads
 * every data row. `canonical_column_map` maps canonical field name -> source header label or column index.
 * Index base is not fixed by the spec; the worker owns the convention.
 */
export const ExtractedExcelColumnMapSchema = z.object({
  header_row_index: NonNegativeIntSchema,
  canonical_column_map: z.record(
    z.string().min(1),
    z.union([z.string().min(1), NonNegativeIntSchema]),
  ),
  extra_columns: z.array(ExtraColumnHeaderSchema).max(64),
  sheet_name: z.string().optional(),
});
export type ExtractedExcelColumnMap = z.infer<typeof ExtractedExcelColumnMapSchema>;

// ---------------------------------------------------------------------------
// People roster (9378, DM-W459) and Geography hierarchy (9379, DM-W460)
// ---------------------------------------------------------------------------

const RoleGrantSchema = z.object({
  /** 9001..9099, validated against active DB role_policy at confirm; no role map lives in code (DM-W459). */
  role_code: RoleCodeSchema,
  zone_id: BigIntIdSchema.nullable().optional(),
  city_id: BigIntIdSchema.nullable().optional(),
  cluster_id: BigIntIdSchema.nullable().optional(),
});

const StoreAssignmentSchema = z.object({
  store_id: BigIntIdSchema,
  role_code: RoleCodeSchema,
  po_type_code: CodeIntSchema.nullable().optional(),
});

const EmailCiSchema = z.string().trim().toLowerCase().email().max(254);

/** One row of the People roster workbook (15 §7.1a `9378`). `is_commercial = false`; PII never enters audit deltas (E19). */
export const PeopleRosterRowSchema = z.object({
  email_ci: EmailCiSchema,
  display_name: z.string().trim().min(1).max(200),
  phone: z.string().trim().max(32).nullable().optional(),
  is_outside: z.boolean(),
  vendor_company_id: BigIntIdSchema.nullable().optional(),
  reporting_manager_email: EmailCiSchema.nullable().optional(),
  active: z.boolean().optional(),
  role_grants: z.array(RoleGrantSchema),
  store_assignments: z.array(StoreAssignmentSchema).optional(),
  managed_cluster_ids: z.array(BigIntIdSchema).optional(),
  extra_fields: ExtraFieldsMapSchema.optional(),
});
export type PeopleRosterRow = z.infer<typeof PeopleRosterRowSchema>;

export const GEOGRAPHY_ENTITY_KINDS = ['zone', 'city', 'cluster', 'store'] as const;
export const GeographyEntityKindSchema = z.enum(GEOGRAPHY_ENTITY_KINDS);
export type GeographyEntityKind = z.infer<typeof GeographyEntityKindSchema>;

const CodeTextSchema = z.string().trim().min(1).max(32);
const NameTextSchema = z.string().trim().min(1).max(200);

/**
 * One row of the open Zone -> City -> Cluster (-> Store) hierarchy workbook (15 §7.1a `9379`, DM-W460).
 * A zone is optional above a city (`city.zone_id` is nullable); a cluster belongs to exactly one city.
 */
export const GeographyRowSchema = z
  .object({
    entity_kind: GeographyEntityKindSchema.optional(),
    zone_code: CodeTextSchema.nullable().optional(),
    zone_name: NameTextSchema.nullable().optional(),
    /** `city.city_code` CHECK `^[A-Z]{2,4}$` (10-schema.sql). */
    city_code: z.string().trim().regex(/^[A-Z]{2,4}$/).nullable().optional(),
    city_name: NameTextSchema.nullable().optional(),
    cluster_code: CodeTextSchema.nullable().optional(),
    cluster_name: NameTextSchema.nullable().optional(),
    /** 1 Store Manager (9014) per cluster (DM-W460). */
    store_manager_email: EmailCiSchema.nullable().optional(),
    store_code: CodeTextSchema.nullable().optional(),
    active: z.boolean().optional(),
    extra_fields: ExtraFieldsMapSchema.optional(),
  })
  .superRefine((row, ctx) => {
    const has = (value: string | null | undefined) => typeof value === 'string' && value.length > 0;
    if (!has(row.zone_code) && !has(row.city_code) && !has(row.cluster_code) && !has(row.store_code)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'row must name a zone, city, cluster, or store',
      });
    }
    if (has(row.cluster_code) && !has(row.city_code)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['city_code'],
        message: 'a cluster row must name its city',
      });
    }
  });
export type GeographyRow = z.infer<typeof GeographyRowSchema>;
