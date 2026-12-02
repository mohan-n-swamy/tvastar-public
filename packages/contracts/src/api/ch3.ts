// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 3 wire schemas (slice 007).
 * The API module keeps its own copy until the parent barrel rebuild.
 * Sources: specs/015-tvastra-lld/23-ch3.md.
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema } from '../error-codes.js';

export const Ch3StoreParamsSchema = z
  .object({
    storeId: BigIntIdSchema,
  })
  .strict();

export const Ch3EstimateParamsSchema = z
  .object({
    storeId: BigIntIdSchema,
    estId: BigIntIdSchema,
  })
  .strict();

export const Ch3UploadedPoParamsSchema = z
  .object({
    storeId: BigIntIdSchema,
    poId: BigIntIdSchema,
  })
  .strict();

export const PriceBoqRequestSchema = z
  .object({
    boq_version_no: z.number().int().min(1).default(1),
    preserve_pm_overrides: z.boolean().default(true),
  })
  .strict();
export type PriceBoqRequest = z.infer<typeof PriceBoqRequestSchema>;

export const NoRcLineSchema = z
  .object({
    store_boq_line_id: BigIntIdSchema,
    rate_paise: z.number().int().nonnegative(),
    tax_bp: z.number().int().min(0).max(10000).optional(),
  })
  .strict();

export const ConfirmNoRcRequestSchema = z
  .object({
    lines: z.array(NoRcLineSchema).min(1).max(500),
  })
  .strict();
export type ConfirmNoRcRequest = z.infer<typeof ConfirmNoRcRequestSchema>;

export const EstimateTransitionRequestSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    reason: z.string().trim().min(1).max(2000).optional(),
    point_text: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();
export type EstimateTransitionRequest = z.infer<typeof EstimateTransitionRequestSchema>;

export const FixedPackageRequestSchema = z
  .object({
    po_type_code: CodeIntSchema,
    package_label: z.string().trim().min(2).max(120),
    base_amount_paise: z.number().int().nonnegative(),
    tax_paise: z.number().int().nonnegative().default(0),
    vendor_company_id: BigIntIdSchema.optional(),
  })
  .strict();
export type FixedPackageRequest = z.infer<typeof FixedPackageRequestSchema>;

export const PassRequirementsRequestSchema = z
  .object({
    po_type_code: CodeIntSchema,
    vendor_company_id: BigIntIdSchema.optional(),
  })
  .strict();
export type PassRequirementsRequest = z.infer<typeof PassRequirementsRequestSchema>;

export const ConfirmPoExcelRequestSchema = z
  .object({
    uploaded_po_id: BigIntIdSchema,
    csv_text: z.string().min(1).max(2_000_000),
    filename: z.string().trim().min(1).max(180).default('uploaded-po.csv'),
    vendor_company_id: BigIntIdSchema,
    po_number: z.string().trim().min(1).max(80).optional(),
  })
  .strict();
export type ConfirmPoExcelRequest = z.infer<typeof ConfirmPoExcelRequestSchema>;

export const ConfirmAdvancePiRequestSchema = z
  .object({
    pi_number: z.string().trim().min(1).max(80),
    pi_amount_paise: z.number().int().positive(),
    tax_paise: z.number().int().nonnegative().default(0),
    is_zero_advance: z.boolean().default(false),
  })
  .strict();
export type ConfirmAdvancePiRequest = z.infer<typeof ConfirmAdvancePiRequestSchema>;

export const UploadedPoTransitionRequestSchema = z
  .object({
    to_code: CodeIntSchema.optional(),
    expected_version: z.number().int().min(1),
    mode: z.enum(['utr_paid', 'ch2_gc_credit', 'advance_adjusted']).optional(),
    utr_ref: z.string().trim().min(1).max(80).optional(),
    paid_on: IsoDateSchema.optional(),
    amount_paise: z.number().int().positive().optional(),
    reason: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();
export type UploadedPoTransitionRequest = z.infer<typeof UploadedPoTransitionRequestSchema>;

export const SiteInstructionRequestSchema = z
  .object({
    instruction_text: z.string().trim().min(1).max(4000),
    estimated_extra_paise: z.number().int().nonnegative().optional(),
  })
  .strict();
export type SiteInstructionRequest = z.infer<typeof SiteInstructionRequestSchema>;

export interface Ch3CoverageLine {
  store_boq_line_id: string;
  item_code: string | null;
  line_no: number;
  po_uploaded: boolean;
  uploaded_po_id: string | null;
  po_number: string | null;
  po_status_code: number | null;
}

export interface Ch3PosHeader {
  id: string;
  po_number: string | null;
  status_code: number;
  po_type_code: number;
  vendor_company_id: string | null;
  version: number;
  base_amount_paise: number | null;
  tax_paise: number | null;
  held_advance_paise: number | null;
}
