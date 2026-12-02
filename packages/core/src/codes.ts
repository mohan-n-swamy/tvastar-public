// packages/core/src/codes.ts
// xxyy SMALLINT constants (E1, E1a). Seeded in specs/015-tvastra-lld/10-schema.sql §15A.
// Aliases and meanings live in `tvastar.state_codes`; code never branches on an alias.
// Pure TypeScript: no I/O, no framework imports (A1).

/** Place = first two digits of a code (`code / 100`, generated column `state_codes.place`). */
export function placeOf(code: number): number {
  return Math.floor(code / 100);
}

/** True for an integer `xxyy` in 1000..9999 (E1). */
export function isCodeInRange(code: unknown): code is number {
  return typeof code === 'number' && Number.isInteger(code) && code >= 1000 && code <= 9999;
}

// --- Retired / parked codes (E1: codes are permanent, retired with active = false) -------------

/** Auto weather-API delay approval, parked for Release 1 (DM-W130, DM-W402). */
export const RETIRED_CODE_PARKED_WEATHER_API = 4302 as const;
/** Day-7 automatic FM custody transfer, retired (DM-W434). */
export const RETIRED_CODE_AUTO_FM_TRANSFER = 6104 as const;
/** Design PO type, never generated or tracked in Tvastar (DM-W428, DM-W432). */
export const RETIRED_CODE_DESIGN_PO_TYPE = 9112 as const;
/** Retired place 85 (PO number pool): codes 8500..8599 (DM-W428). */
export const RETIRED_PLACE_PO_POOL = 85 as const;
export const RETIRED_PLACE_PO_POOL_MIN = 8500 as const;
export const RETIRED_PLACE_PO_POOL_MAX = 8599 as const;

export const RETIRED_CODES: readonly number[] = [
  RETIRED_CODE_PARKED_WEATHER_API,
  RETIRED_CODE_AUTO_FM_TRANSFER,
  RETIRED_CODE_DESIGN_PO_TYPE,
];

const RETIRED_CODE_SET: ReadonlySet<number> = new Set(RETIRED_CODES);

/** True for any integer code in the permanently retired place `85` (`8500..8599`). */
export function isRetiredPlace85(code: number): boolean {
  return Number.isInteger(code) && code >= RETIRED_PLACE_PO_POOL_MIN && code <= RETIRED_PLACE_PO_POOL_MAX;
}

/**
 * Static retired check used before the DB lookup (16 §10 step 1). The DB remains authoritative
 * for any other code with `state_codes.active = false`.
 */
export function isRetiredCode(code: number): boolean {
  return Number.isInteger(code) && (RETIRED_CODE_SET.has(code) || isRetiredPlace85(code));
}

// --- Place 10: store_status -------------------------------------------------------------------

export const STORE_STATUS = {
  SHORTLISTED: 1001,
  TDD_PART_A_FILLED: 1002,
  TDD_PART_B_FILLED: 1003,
  WITH_APPROVERS: 1004,
  SIGNED_OFF_M1: 1005,
  REJECTED: 1006,
  FROZEN_BY_HARD_BLOCKER: 1007,
  CANCELLED: 1008,
  CLOSED: 1009,
} as const;

/** Stores marked by a Retail Head, undoable for 1 IST calendar day only (DM-W420, DM-W438). */
export const STORE_UNDOABLE_MARK_CODES: readonly number[] = [
  STORE_STATUS.CANCELLED,
  STORE_STATUS.CLOSED,
];

// --- Place 11-15: approvals, agreement, handover conditions, hard blockers ----------------------

export const APPROVAL_TURN_STATUS = {
  WAITING: 1101,
  APPROVED: 1102,
  SENT_FOR_REVISION: 1103,
  OVERRULED_WITH_JUSTIFICATION: 1104,
  REJECTED: 1105,
} as const;

export const AGREEMENT_STATUS = {
  NOT_SIGNED: 1201,
  SIGNED_M2: 1202,
} as const;

export const HANDOVER_CONDITION_STATUS = {
  WRITTEN_BY_PM: 1301,
  ACKNOWLEDGED_BY_HUNTING: 1302,
  MET: 1303,
  NOT_MET: 1304,
} as const;

// --- Place 14: site_handover_status -----------------------------------------------------------

export const HANDOVER_CLAIM_STATUS = {
  CLAIMED: 1401,
  CONFIRMED: 1402,
  REFUSED: 1403,
} as const;

export const HARD_BLOCKER_STATUS = {
  OPEN: 1510,
  DEVIATION_APPROVED: 1520,
  REMOVAL_PROOF_SUBMITTED: 1530,
  RELEASED_BY_HEAD: 1540,
} as const;

// --- Place 20-22: design deliverables and design pack -----------------------------------------

export const DESIGN_DELIVERABLE_STATUS = {
  NOT_STARTED: 2001,
  SUBMITTED: 2002,
  SENT_BACK: 2003,
  ACCEPTED: 2004,
  ESCALATED_AFTER_2_REVISIONS: 2005,
  SDR_ACKNOWLEDGED: 2006,
} as const;

export const DESIGN_PACK_STATUS = {
  NOT_RELEASED: 2201,
  RELEASED_TO_PM: 2202,
  CHANGE_REQUESTED: 2203,
  ACCEPTED_BY_PM: 2204,
} as const;

// --- Place 30-31: estimate and uploaded PO ----------------------------------------------------

export const STORE_ESTIMATE_STATUS = {
  DRAFT: 3001,
  SUBMITTED: 3002,
  APPROVED: 3003,
  RETURNED: 3004,
  REJECTED: 3005,
} as const;

export const UPLOADED_PO_STATUS = {
  REQUESTED: 3101,
  UPLOADED_AND_CONFIRMED: 3102,
  ADVANCE_PAID: 3103,
  CANCELLED: 3104,
} as const;

// --- Place 40-44: construction schedule, checklist, quality, delay, daily update --------------

export const SCHEDULE_ACTIVITY_STATUS = {
  NOT_STARTED: 4001,
  IN_PROGRESS: 4002,
  DONE: 4003,
  BLOCKED: 4004,
} as const;

export const CHECKLIST_ANSWER_RESULT = {
  PASS: 4101,
  FAIL: 4102,
  NOT_APPLICABLE: 4103,
  CONDITIONAL: 4104,
} as const;

export const QUALITY_STAGE_STATUS = {
  LOCKED: 4201,
  OPEN: 4202,
  SIGNED: 4203,
} as const;

export const DELAY_CLAIM_STATUS = {
  REQUESTED: 4301,
  APPROVED_BY_PM: 4303,
  NOT_APPROVED: 4304,
  RETURNED_FOR_CORRECTION: 4310,
} as const;

export const DAILY_UPDATE_STATUS = {
  DUE_DRAFT: 4401,
  SUBMITTED: 4402,
  CONFIRMED_BY_PM: 4403,
  MISSED: 4404,
  RETURNED_FOR_CORRECTION: 4410,
} as const;

// --- Place 50-55: snags, go-live, licences, walkthrough, recovery -----------------------------

export const SNAG_STATUS = {
  RAISED: 5001,
  RECTIFIED_PHOTO_UPLOADED: 5002,
  CLOSED_BY_RAISER: 5003,
  VERIFIED_BY_PM: 5004,
  FIX_CONFIRMED_BY_PM: 5005,
  RETURNED_TO_RAISER: 5006,
} as const;

export const GO_LIVE_STATUS = {
  PENDING: 5101,
  FIT: 5102,
  UNFIT: 5103,
  LIVE: 5104,
} as const;

export const LICENCE_STATUS = {
  APPLIED: 5201,
  RECEIVED: 5202,
  REFUSED: 5203,
  RESOLVED: 5204,
} as const;

export const WALKTHROUGH_STATUS = {
  IN_PROGRESS: 5310,
  SUBMITTED: 5320,
  RETURNED: 5330,
  VIRTUALLY_SIGNED_OFF: 5340,
} as const;

/** Virtual sign-off complete on the walkthrough (step `5.5`, DM-W449). */
export const WALKTHROUGH_VIRTUALLY_SIGNED_OFF = WALKTHROUGH_STATUS.VIRTUALLY_SIGNED_OFF;

export const UNFIT_RECOVERY_STATUS = {
  ASSIGNED: 5510,
  ACKNOWLEDGED: 5520,
  DISPUTED: 5530,
  MARKED_DONE: 5540,
  CLOSED_ON_FIT: 5550,
} as const;

// --- Place 60-63: final bill, handover doc, asset, retention ----------------------------------

export const FINAL_BILL_STATUS = {
  UPLOADED: 6001,
  CHECKING: 6002,
  RETURNED: 6003,
  AWAITING_OVER_PO_APPROVAL: 6004,
  RATIFIED: 6005,
  PASSED_TO_FINANCE: 6006,
  PAID: 6007,
  NDC_RECEIVED: 6008,
} as const;

export const HANDOVER_DOCUMENT_STATUS = {
  DRAFT: 6101,
  SUBMITTED_TO_CITY_FM: 6102,
  SIGNED_OFF_BY_FM: 6103,
} as const;

export const ASSET_STATUS = {
  ACTIVE: 6201,
  MOVED: 6202,
  WRITTEN_OFF: 6203,
} as const;

export const RETENTION_STATUS = {
  HELD: 6301,
  DUE_FOR_RELEASE: 6302,
  HELD_FOR_OPEN_DEFECT: 6303,
  RELEASED_AND_PAID: 6304,
} as const;

// --- Place 70-72: live store FM upkeep --------------------------------------------------------

export const FM_VISIT_STATUS = {
  DUE: 7001,
  VISITED: 7002,
  OVERDUE: 7003,
  DECLINED_BY_SM: 7004,
  CANCELLED_STORE_CLOSED: 7005,
} as const;

export const FM_ACTION_STATUS = {
  OPEN: 7101,
  CLOSED_BY_CENTRAL_FM: 7102,
  FIX_RECORDED_AWAITS_SM: 7103,
  REOPENED_BY_SM: 7104,
  SM_CONFIRMED_AWAITS_CENTRAL_FM: 7105,
} as const;

export const UPKEEP_EVENT_STATUS = {
  DUE: 7201,
  MARKED_DONE: 7202,
  CANCELLED_STORE_CLOSED: 7203,
} as const;

// --- Place 80: board_health (stage line / RAG) -------------------------------------------------

export const STATUS_LIGHT = {
  /** On track (Green) */
  ON_TRACK: 8001,
  /** Behind (Amber) */
  BEHIND: 8002,
  /** Flagged (Red) */
  FLAGGED: 8003,
  /** Neutral (No limit) */
  NEUTRAL: 8004,
} as const;

export type StatusLightCode = (typeof STATUS_LIGHT)[keyof typeof STATUS_LIGHT];

// --- Place 82/83: task handover offer and task status ------------------------------------------

export const HANDOVER_OFFER_STATUS = {
  OFFERED: 8201,
  ACCEPTED: 8202,
  DECLINED: 8203,
} as const;

export const TASK_STATUS = {
  OPEN: 8310,
  OVERDUE: 8320,
  COMPLETED: 8330,
  CANCELLED: 8340,
} as const;

// --- Place 84: notification_outbox -------------------------------------------------------------

export const OUTBOX_STATUS = {
  PENDING: 8410,
  SENT: 8420,
  RETRYING: 8430,
  DEAD_LETTER: 8440,
} as const;

// --- Place 87/89: parsed_document and ai_run ---------------------------------------------------

export const PARSED_DOCUMENT_STATUS = {
  QUEUED: 8710,
  AWAITING_CONFIRMATION: 8720,
  CONFIRMED: 8730,
  FAILED_MANUAL_PATH: 8740,
} as const;

export const AI_RUN_STATUS = {
  RUNNING: 8910,
  SUCCEEDED: 8920,
  FAILED: 8930,
  BUDGET_HARD_STOP: 8940,
  REFUSED_OR_INVALID_SCHEMA: 8950,
} as const;

// --- Place 90-99: roles, capture source, parser kinds, jobs -----------------------------------
// Identity constants only. What a role may see or do comes from DB `tvastar.role_policy` (DM-W459).

export const ROLE_CODE = {
  HUNTING_TEAM: 9001,
  PM: 9002,
  PROJECT_HEAD: 9003,
  CITY_HEAD: 9004,
  RETAIL_HEAD: 9005,
  RETAIL_COORDINATOR: 9006,
  RETAIL_REP: 9007,
  PROCUREMENT_TEAM: 9008,
  PROCUREMENT_HEAD: 9009,
  FINANCE: 9010,
  COMPLIANCE_MANAGER: 9011,
  CITY_FM: 9012,
  CENTRAL_FM: 9013,
  STORE_MANAGER: 9014,
  CFO: 9015,
  CPO: 9016,
  CEO: 9017,
  DESIGN_AGENCY: 9018,
  BUILD_VENDOR: 9019,
  TOOL_ADMIN: 9020,
  VENDOR_SITE_SUPERVISOR: 9021,
  EXTERNAL_PARTY: 9022,
  TVASTAR_SYSTEM: 9023,
  VP_RETAIL: 9024,
  OPENING_TEAM: 9025,
} as const;

export const ROLE_CODE_MIN = 9001 as const;
export const ROLE_CODE_MAX = 9099 as const;

export const CAPTURE_SOURCE = {
  /** Live camera capture with timestamp (DM-W309) */
  CAMERA: 9301,
  UPLOADED_FILE: 9302,
} as const;

export const PARSER_KIND = {
  /** Deterministic Excel/CSV code in packages/core (A1) */
  DETERMINISTIC_EXCEL: 9810,
  /** Bedrock Haiku PDF/image and Excel header fallback (DM-W457) */
  BEDROCK_HAIKU: 9820,
  /** Bedrock Sonnet PDF/image */
  BEDROCK_SONNET: 9830,
} as const;

/** Map unmatched Excel/CSV layout to canonical schema (DM-W457). */
export const AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK = 9858 as const;

export const JOB_RUN_TRIGGER = {
  SCHEDULE: 9491,
  MANUAL: 9492,
  REPLAY: 9493,
} as const;

// --- Schedule rules (DM-W446, DM-W447) ---------------------------------------------------------

/** ServiceHub construction schedule hard cap in calendar days (DM-W446). */
export const OCC_MAX_SCHEDULE_DAY = 16 as const;
/** ServiceHub quality hold-point days: 4.B, 4.F, 4.G, 4.H, 4.I/4.L (DM-W447). */
export const OCC_HOLD_POINT_DAYS: readonly number[] = [1, 6, 12, 14, 16];

// --- Undo window (DM-W420, DM-W438) -------------------------------------------------------------

/** Store cancel/close stays undoable while `diffCalendarDays(marked, today) <= 1`. */
export const UNDO_WINDOW_CALENDAR_DAYS = 1 as const;

// --- Additional seeded vocabularies (10-schema.sql §15A, 14-worker §1.6) ------------------------

export const ADVANCE_PI_STATUS = {
  REQUESTED: 2101,
  UPLOADED_AWAITING_CHECK: 2102,
  VERIFIED_PASSED_TO_FINANCE: 2103,
  PAID_UTR_REFLECTED: 2104,
  RETURNED_FOR_CORRECTION: 2105,
} as const;

export const FINANCE_HANDOFF_STATUS = {
  QUEUED: 8810,
  PASSED_TO_FINANCE: 8820,
  PAID_UTR_REFLECTED: 8830,
  FAILED: 8840,
} as const;

export const PO_TYPE = {
  CIVIL_AND_INTERIORS: 9101,
  CCTV: 9102,
  HVAC: 9103,
  SIGNAGE_AND_VM: 9104,
  STATIONERY: 9105,
  WATER_DISPENSER: 9106,
  UPS: 9107,
  BLOOD_MIXER: 9108,
  CLINICAL_CHEMICALS: 9109,
  IT_ASSETS: 9110,
  UPKEEP: 9111,
  OSNE: 9113,
} as const;

export const WORK_KIND = {
  VISIT: 9410,
  DESK: 9420,
  SYSTEM: 9430,
} as const;

export const SNAG_SOURCE_KIND = {
  ADMIN_TAKEOVER: 9521,
  RETAIL_TAKEOVER: 9522,
} as const;

export const PAYMENT_KIND = {
  CH2_GC_EARLY_ADVANCE: 9571,
  CH3_PACKAGE_ADVANCE: 9572,
  FINAL_BILL_SETTLEMENT: 9573,
  RETENTION_RELEASE: 9574,
} as const;

export const UPKEEP_EVENT_KIND = {
  DEEP_CLEAN_180D: 9610,
  PAINT_ASSESSMENT_180D: 9620,
  PEST_COMPULSORY_180D: 9630,
  PEST_OPTIONAL_90D: 9635,
} as const;

export const SERVICE_KIND = {
  AC_SERVICING_90D: 9640,
  INVERTER_WATER_90D: 9650,
  INVERTER_BATTERY_24M: 9660,
  ASSET_QR_RECHECK: 9670,
} as const;

export const MIS_CADENCE = {
  WEEKLY_MONDAY: 9641,
  MONTHLY_FIRST: 9642,
} as const;

export const PROJECT_TYPE = {
  NEW_STORE_BUILDOUT: 9736,
  RELOCATION_OR_RENOVATION: 9737,
} as const;

export const NOTIFICATION_CHANNEL = {
  SLACK: 9751,
  EXPO_PUSH: 9752,
  EMAIL: 9753,
  IN_APP_INBOX: 9754,
} as const;

export const FINANCE_HANDOFF_KIND = {
  GC_ADVANCE_PI: 9797,
  CH3_VENDOR_ADVANCE: 9798,
  FINAL_BILL: 9799,
} as const;

export const PUSH_PLATFORM = {
  ANDROID: 9873,
  IOS: 9874,
} as const;

export const ROLE_SCOPE_KIND = {
  ALL_STORES: 9881,
  ZONE_OR_CITY_OR_ALL_INDIA: 9882,
  CITY: 9883,
  CLUSTER_OR_STORE: 9884,
  ASSIGNED_STORES: 9885,
  ASSIGNED_STORES_OUTSIDE_AGENCY: 9886,
  ASSIGNED_STORES_OWN_VENDOR: 9887,
  NO_STORE_SCOPE: 9888,
} as const;

export const AUDIT_ORIGIN = {
  API: 9901,
  WORKER: 9902,
  IMPORT: 9903,
} as const;

// --- Phase 2 CPO Ticketing & osTicket Control Plane xxyy constants (016-tvastra-cpo-ticketing) ---

/** Place 36: Store 3D View Zones (R11, walkthrough_photo_pair & design_deliverable 9747). */
export const CPO_ZONE_3D = {
  FACADE_ENTRY: 3610,
  RECEPTION_WAITING: 3620,
  COLLECTION_ROOM: 3630,
  LAB_PROCESSING: 3640,
  WASHROOM_UTILITY: 3650,
  POWER_IT_RACK: 3660,
  WHOLE_FACILITY: 3670,
} as const;

/** Place 37: Facility Trades mapped to BOQ packages 9151..9159 & PO types 9101..9113 (R10). */
export const CPO_TRADE = {
  CIVIL: 3710,
  PLUMBING: 3720,
  ELECTRICAL: 3730,
  HVAC: 3740,
  FURNITURE: 3750,
  SIGNAGE: 3760,
  IT: 3770,
  SAFETY: 3780,
  HOUSEKEEPING: 3790,
} as const;

/** Place 38 (3810..3840): osTicket DynamicFormField bitmask presets (R12, CPO-16). */
export const OSTICKET_FIELD_PRESET = {
  PUBLIC_AND_AGENT_REQUIRED: 3810, // 0x07701 = 30465
  PUBLIC_AND_AGENT_OPTIONAL: 3820, // 0x03301 = 13057
  AGENT_AND_API_ONLY: 3830,        // 0x03001 = 12289
  RETIRED: 3840,                   // 0x00000 = 0
} as const;

export const OSTICKET_FIELD_PRESET_FLAGS: Readonly<Record<number, number>> = {
  [OSTICKET_FIELD_PRESET.PUBLIC_AND_AGENT_REQUIRED]: 0x07701,
  [OSTICKET_FIELD_PRESET.PUBLIC_AND_AGENT_OPTIONAL]: 0x03301,
  [OSTICKET_FIELD_PRESET.AGENT_AND_API_ONLY]: 0x03001,
  [OSTICKET_FIELD_PRESET.RETIRED]: 0x00000,
};

/** Place 38 (3845..3855): osticket_sync_map.entity_kind_code (E1/E1a SMALLINT, never TEXT). */
export const OSTICKET_ENTITY_KIND = {
  CITY: 3845,
  SITE_KIND: 3846,
  STORE: 3847,
  TRADE: 3848,
  COMPONENT: 3849,
  FAULT: 3850,
  ZONE_3D: 3851,
  SLA_PLAN: 3852,
  HELP_TOPIC: 3853,
  EMAIL_FILTER: 3854,
  DEPARTMENT: 3855,
} as const;

/** Place 38 (3860..3890): cpo_osticket_sync_run.status_code (R12). */
export const OSTICKET_SYNC_RUN_STATUS = {
  PREVIEW_DIFF_READY: 3860,
  APPLIED_AND_VERIFIED: 3870,
  ROLLED_BACK: 3880,
  FAILED_RETRYABLE: 3890,
} as const;

/** Place 46: cpo_issue.intake_source_code (CPO-03, CPO-04, CPO-05, R09). */
export const CPO_INTAKE_SOURCE = {
  TVASTAR_WEB_PHONE: 4610,
  TVASTAR_QR_ASSET: 4620,
  SOS_10_CAT_WALK: 4630,
  OSTICKET_LEGACY_INBOUND: 4640,
  CH7_FM_ACTION_PROMOTED: 4650,
} as const;

/** Place 47: store.site_kind_code (CPO-01, CPO-16). */
export const SITE_KIND = {
  ServiceHub: 4710,
  LAB: 4720,
  OFFICE: 4730,
  HUB: 4740,
} as const;

/** Place 48: cpo_issue.severity_code (CPO-01, CPO-07). */
export const CPO_SEVERITY = {
  SEV_1_BUSINESS_STOPPED: 4810,
  SEV_2_BUSINESS_IMPAIRED_OR_SAFETY: 4820,
  SEV_3_CUSTOMER_IMPRESSION: 4830,
  SEV_4_OPERATOR_INCONVENIENCE: 4840,
  SEV_5_PREVENTIVE_OR_COSMETIC: 4850,
} as const;

/** Place 49: cpo_issue.entitlement_band_code (R05: E1=8h, E2=24h, E3=72h, E4=168h, E5=336h). */
export const CPO_ENTITLEMENT_BAND = {
  E1: 4910,
  E2: 4920,
  E3: 4930,
  E4: 4940,
  E5: 4950,
} as const;

export const CPO_ENTITLEMENT_HOURS: Readonly<Record<number, number>> = {
  [CPO_ENTITLEMENT_BAND.E1]: 8,
  [CPO_ENTITLEMENT_BAND.E2]: 24,
  [CPO_ENTITLEMENT_BAND.E3]: 72,
  [CPO_ENTITLEMENT_BAND.E4]: 168,
  [CPO_ENTITLEMENT_BAND.E5]: 336,
};

/** Place 57: cpo_issue_cost.status_code, zero_cost_reason_code, and cost_kind_code (CPO-10, DMW-233). */
export const CPO_ISSUE_COST_STATUS = {
  DRAFT_PARSED: 5710,
  VERIFIED_WITHIN_RATE_CARD: 5720,
  AWAITING_OVER_CEILING_APPROVAL: 5730,
  VERIFIED_OVER_CEILING_APPROVED: 5740,
  LINKED_UPKEEP_PO: 5750,
  HANDED_OFF_FINANCE_TRACKER: 5760,
  SUPERSEDED_OR_REFUSED: 5770,
} as const;

export const CPO_ZERO_COST_REASON = {
  WARRANTY_CLAIM: 5781,
  COVERED_BY_AMC: 5782,
  IN_HOUSE_ZERO_BILL_FIX: 5783,
} as const;

export const CPO_COST_KIND = {
  REPAIR_INVOICE: 5791,
  UPKEEP_PO_LINK: 5792,
  ZERO_COST_DECLARATION: 5793,
} as const;

/** Place 58: cpo_ticket.triage_state_code (CPO-05, CPO-09). */
export const CPO_TRIAGE_STATE = {
  CLASSIFIED_AND_ROUTED: 5810,
  PENDING_AI_CLASSIFICATION: 5820,
  UNDERIVABLE_SITE: 5830,
  QUARANTINED_CLASSIFIER_FAILURE: 5840,
  OUTBOX_PENDING_OSTICKET_CREATE: 5850,
} as const;

/** Place 59: cpo_issue.affected_code (5910..5925) & extent_code (5981..5983) (CPO-01, R06). */
export const CPO_AFFECTED = {
  SAMPLE_FLOW: 5910,
  LAB_ANALYSER_EQUIPMENT: 5911,
  SAMPLE_INTEGRITY_COLD_CHAIN: 5912,
  SAMPLE_COLLECTION_CLINICAL: 5913,
  SAMPLE_COLLECTION_WASHROOM: 5914,
  PATIENT_REGISTRATION_OPS: 5915,
  REPORT_GENERATION_DELIVERY: 5916,
  PAYMENT: 5917,
  SITE_SECURITY_ACCESS: 5918,
  SAFETY_HYGIENE: 5919,
  CUSTOMER_EXPERIENCE: 5920,
  STAFF_WORKING_CONDITIONS: 5921,
  BUILDING_FABRIC_ONLY: 5922,
  PREVENTIVE_SCHEDULED: 5923,
  RESERVED: 5924,
  NOT_STATED: 5925,
} as const;

export const CPO_EXTENT = {
  ONE_REDUNDANT_OR_HOTSPOT_WORKING: 5981,
  SEVERAL_UNITS: 5982,
  ALL_OR_SOLE_UNIT_NO_WORKAROUND: 5983,
} as const;

/** Place 67: cpo_taxonomy_proposal.status_code (CPO-12). */
export const CPO_PROPOSAL_STATUS = {
  PENDING_REVIEW: 6710,
  APPROVED_MINTED: 6720,
  MERGED_EXISTING: 6730,
  REJECTED_WITH_REASON: 6740,
} as const;

/** Place 68: cpo_policy_matrix_row.status_code (CPO-01, CPO-12, CPO-15). */
export const CPO_POLICY_ROW_STATUS = {
  DRAFT_CONTESTED: 6810,
  RATIFIED_ACTIVE: 6820,
  INACTIVE_PAUSED: 6830,
  SUPERSEDED_VERSION: 6840,
} as const;

/** Place 69: cpo_weekly_report.status_code (CPO-13). */
export const CPO_WEEKLY_REPORT_STATUS = {
  GENERATED: 6910,
  SLACK_AND_EMAIL_DISPATCHED: 6920,
  PARTIAL_DISPATCH_RETRYABLE: 6930,
  DISPATCH_FAILED_STORED_ACCESSIBLE: 6940,
} as const;

/** Place 74: cpo_issue.status_code & cpo_issue_link.link_kind_code (DMW-188, DMW-190, DMW-231, DMW-232). */
export const CPO_ISSUE_STATUS = {
  OPEN_AWAITING_ASSIGNMENT: 7410,
  ASSIGNED_IN_PROGRESS: 7420,
  CONTAINED_AWAITING_RESTORATION: 7430,
  FIX_RECORDED_AWAITS_CONFIRMER: 7440,
  CONFIRMER_ACCEPTED_AWAITS_CENTRAL_FM: 7450,
  CLOSED_AND_ACCEPTED: 7460,
  REOPENED_FAILED_FIX: 7470,
  RETIRED_STORE_PERMANENTLY_CLOSED: 7480,
} as const;

export const CPO_ISSUE_LINK_KIND = {
  FAILED_FIX: 7491,
  RECURRENCE_30D: 7492,
  SOS_WALK_SIBLING: 7493,
  TWIN_FILING_DEDUPE: 7494,
} as const;

/** Role 9026: baseline signed-in corporate staff reporter & non-ServiceHub site confirmer (R08). */
export const ROLE_CODE_CPO_REPORTER = 9026 as const;

/** Place 93: CPO workbook document kinds (CPO-15, DM-W307). */
export const DOCUMENT_KIND_CPO = {
  POLICY_AND_TAXONOMY_WORKBOOK: 9369, // is_commercial = false
  REPAIR_RATE_CARD_WORKBOOK: 9380,    // is_commercial = true
} as const;

/** Place 97: CPO Settings Master List kinds (s_ml_61..63) & Finance handoff kind. */
export const MASTER_KIND_CPO = {
  POLICY_MATRIX: 9755,        // s_ml_61
  REPAIR_RATE_CARD: 9756,     // s_ml_62
  TICKETING_TAXONOMY: 9757,   // s_ml_63
} as const;

export const FINANCE_HANDOFF_KIND_CPO_REPAIR_BILL = 9790 as const;

/** Place 98: Bedrock India Haiku free-text osTicket inbound classifier & invoice parser feature kinds (CPO-05, DMW-457). */
export const AI_FEATURE_KIND_CPO_CLASSIFIER = 9859 as const;
export const AI_FEATURE_KIND_CPO_INVOICE_PARSE = 9860 as const;

/** Place 99: audit_event.event_type_code for CPO Ticketing (E5, E19). */
export const AUDIT_EVENT_CPO = {
  ISSUE_CREATED_OR_TRIAGED: 9942,
  ISSUE_TRANSITION_OR_ESCALATION: 9943,
  ISSUE_COST_OR_CEILING_ACTION: 9944,
  POLICY_MATRIX_PUBLISHED: 9945,
  REPAIR_RATE_CARD_PUBLISHED: 9946,
  TAXONOMY_PROPOSAL_DECIDED: 9947,
  WEEKLY_REPORT_DISPATCHED: 9948,
  OSTICKET_SYNC_RECONCILED: 9949,
} as const;

// --- Compatibility aliases demanded by downstream C02..C08 callers ----------------------------
// (spec names remain canonical; aliases are the same object references, never new codes.)

/** Alias of CPO_ISSUE_COST_STATUS (place 57). */
export const CPO_COST_STATUS = CPO_ISSUE_COST_STATUS;
/** Alias of CPO_POLICY_ROW_STATUS (place 68). */
export const CPO_RULE_STATUS = CPO_POLICY_ROW_STATUS;
/** Alias of ROLE_CODE_CPO_REPORTER (role 9026). */
export const ROLE_REPORTER = ROLE_CODE_CPO_REPORTER;
/** Alias of OSTICKET_FIELD_PRESET (place 38, 3810..3840). */
export const OSTICKET_VISIBILITY_PRESET = OSTICKET_FIELD_PRESET;
export const OSTICKET_VISIBILITY_PRESET_FLAGS = OSTICKET_FIELD_PRESET_FLAGS;

/**
 * Place 95 notice kinds reused by CPO notifications (no new codes minted: the existing
 * notice_kind 9525..9527 seeded in migration 0001; C06/C08 emit 9525 and 9526).
 */
export const NOTICE_KIND_CPO = {
  TASK_OR_REMINDER: 9525,
  ESCALATION_OR_EXCEPTION: 9526,
  PACK_OR_DIGEST_SUMMARY: 9527,
} as const;
