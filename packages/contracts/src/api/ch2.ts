// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 2 request schemas (slice 006). The API keeps a local copy until the
 * parent wave rebuilds the contracts barrel.
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, UuidV7Schema } from '../error-codes.js';

export const Ch2SdrCreateSchema = z
  .object({
    file_id: UuidV7Schema,
    parsed_document_id: BigIntIdSchema.optional(),
  })
  .strict();
export type Ch2SdrCreate = z.infer<typeof Ch2SdrCreateSchema>;

export const Ch2DesignSetCreateSchema = z
  .object({
    render_file_id: UuidV7Schema,
    gfc_file_id: UuidV7Schema,
    boq_parsed_document_id: BigIntIdSchema,
  })
  .strict();
export type Ch2DesignSetCreate = z.infer<typeof Ch2DesignSetCreateSchema>;

export const Ch2StoreCodeConfirmSchema = z
  .object({
    expected_version: z.number().int().min(1),
    confirmed_store_name: z.string().trim().min(1).max(200),
    previewed_store_code: z
      .string()
      .trim()
      .regex(/^[A-Z]{2,4}\d{4}$/)
      .optional(),
  })
  .strict();
export type Ch2StoreCodeConfirm = z.infer<typeof Ch2StoreCodeConfirmSchema>;

export const Ch2AdvancePiCreateSchema = z
  .object({
    vendor_company_id: BigIntIdSchema,
    po_type_code: CodeIntSchema.optional(),
  })
  .strict();
export type Ch2AdvancePiCreate = z.infer<typeof Ch2AdvancePiCreateSchema>;

export const Ch2VendorAllocationCreateSchema = z
  .object({
    vendor_company_id: BigIntIdSchema,
    po_type_code: CodeIntSchema,
  })
  .strict();
export type Ch2VendorAllocationCreate = z.infer<typeof Ch2VendorAllocationCreateSchema>;

export const Ch2VmFileCreateSchema = z
  .object({
    vm_slot_code: z.number().int().min(9515).max(9519),
    file_id: UuidV7Schema,
    expected_version: z.number().int().min(1),
  })
  .strict();
export type Ch2VmFileCreate = z.infer<typeof Ch2VmFileCreateSchema>;

export const Ch2DeviationCreateSchema = z
  .object({
    description: z.string().trim().min(1).max(2000),
  })
  .strict();
export type Ch2DeviationCreate = z.infer<typeof Ch2DeviationCreateSchema>;

export const Ch2TransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: z.number().int().min(1),
    payload: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type Ch2Transition = z.infer<typeof Ch2TransitionSchema>;
