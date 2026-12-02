// rigor: small (leaf worker under repo-root .rigor.md)
// Shared helpers, frame, navigation strip, StageLine & RulesDrawer composition,
// dynamic `extra_fields_json` helpers (`DM-W458`), Go-live/licence freeze banners (`DM-W398`),
// and `.dc.html` link resolver for Slice `009-tvastra-ch5` (`specs/015-tvastra-lld/25-ch5.md`).

import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AI_RUN_STATUS,
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  CHECKLIST_ANSWER_RESULT,
  GO_LIVE_STATUS,
  HANDOVER_OFFER_STATUS,
  LICENCE_STATUS,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  ROLE_CODE,
  SNAG_SOURCE_KIND,
  SNAG_STATUS,
  STORE_STATUS,
  UNFIT_RECOVERY_STATUS,
  WALKTHROUGH_STATUS,
  indiaDateFromInstant,
  rupeesToPaise,
  safePaiseNumber,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
  type Paise,
} from '@tvastar/core';
import {
  hasAllowedScreen,
  type AuthMePayload,
  type ParsedDocumentPreview,
} from '../../api/client';
import { collectDynamicExtraColumns } from '../../components/ParseReviewPane';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell } from '../shell';

// ---------------------------------------------------------------------------
// Chapter 5 Canonical Codes & Constants (`25-ch5.md` §2.1, `10-schema.sql`)
// ---------------------------------------------------------------------------

export {
  AI_RUN_STATUS,
  APPROVAL_TURN_STATUS,
  CAPTURE_SOURCE,
  CHECKLIST_ANSWER_RESULT,
  GO_LIVE_STATUS,
  HANDOVER_OFFER_STATUS,
  LICENCE_STATUS,
  PARSED_DOCUMENT_STATUS,
  ROLE_CODE,
  SNAG_SOURCE_KIND,
  SNAG_STATUS,
  STORE_STATUS,
  UNFIT_RECOVERY_STATUS,
  WALKTHROUGH_STATUS,
};

/** Place 54: `walkthrough_photo_pair.pair_status_code` (`25-ch5.md` §2.1). */
export const WALKTHROUGH_PAIR_STATUS = {
  RENDER_SEEDED: 5410,
  SITE_PHOTO_UPLOADED: 5420,
  AI_MATCHED: 5430,
  AI_FLAGGED_DIFFERENCE: 5440,
  AI_FAILED_OR_SKIPPED: 5450,
  MANUALLY_CLEARED_MATCHING: 5460,
  DIFFERENCE_RESOLVED_OR_REFERRED: 5470,
} as const;

/** Place 56: `compliance_gap_flag.status_code` (`25-ch5.md` §2.1, Q60). */
export const COMPLIANCE_GAP_FLAG_STATUS = {
  OPEN: 5610,
  CLOSED: 5620,
} as const;

/** `walkthrough_photo_pair.clearance_kind_code` (`25-ch5.md` §2.1). */
export const DESIGN_CHECK_CLEARANCE_KIND = {
  RECTIFIED_ON_SITE: 9505,
  FALSE_POSITIVE: 9506,
  REFERRED_TO_DESIGN_DEVIATION: 9507,
} as const;

/** `compliance_item_state.review_status_code` (`25-ch5.md` §2.1, DM-W225). */
export const SECTION_K_REVIEW_STATUS = {
  REVIEW_PENDING: 9508,
  ACCEPTED: 9509,
  MARKED_INVALID: 9510,
} as const;

/** `licence_record.resolved_kind_code` (`25-ch5.md` §2.1, DM-W399). */
export const LICENCE_RESOLUTION_KIND = {
  RECEIVED_LICENCE: 9303,
  AUTHORITY_LETTER: 9304,
  WRITTEN_WAIVER: 9305,
} as const;

/** Chapter 5 artifact codes (`25-ch5.md` §2.1). */
export const CH5_ARTIFACT_KIND = {
  WALKTHROUGH_VIDEO: 9326,
  WALKTHROUGH_MATCHED_PHOTO: 9327,
  LICENCE_DOCUMENT: 9330,
  SUPPORTING_ATTACHMENT: 9335,
  ADMIN_TAKEOVER_ZONE_PHOTO: 9351,
  RETAIL_TAKEOVER_ZONE_PHOTO: 9352,
  SNAG_PHOTO: 9353,
  SECTION_K_PROOF: 9370,
  UNFIT_RECOVERY_PROOF: 9371,
} as const;

/** Seeded snag categories (`9531..9539`) — overridden by live `state_codes` aliases from API. */
export const CH5_SNAG_CATEGORY_OPTIONS: ReadonlyArray<{
  readonly code: CodeInt;
  readonly label: string;
}> = [
  { code: 9531, label: 'Civil & finishing' },
  { code: 9532, label: 'Electrical & lighting' },
  { code: 9533, label: 'Plumbing & water' },
  { code: 9534, label: 'HVAC / AC' },
  { code: 9535, label: 'Signage & branding' },
  { code: 9536, label: 'Furniture & fixtures' },
  { code: 9537, label: 'CCTV & security' },
  { code: 9538, label: 'IT & UPS' },
  { code: 9539, label: 'Cleaning & other' },
];

/** Seeded licence types (`9451..9460`) — overridden by live `state_codes` aliases from API. */
export const CH5_LICENCE_TYPE_OPTIONS: ReadonlyArray<{
  readonly code: CodeInt;
  readonly label: string;
}> = [
  { code: 9451, label: 'Shops and Establishment' },
  { code: 9452, label: 'Trade licence' },
  { code: 9453, label: 'Biomedical waste authorization' },
  { code: 9454, label: 'Clinical Establishment Act (CEA)' },
  { code: 9455, label: 'Fire NOC / safety certificate' },
  { code: 9456, label: 'Signage / municipal display permit' },
  { code: 9457, label: 'Pollution Control Board consent' },
  { code: 9458, label: 'FSSAI / pantry registration' },
  { code: 9459, label: 'Landlord / society / mall NOC' },
  { code: 9460, label: 'Other statutory licence' },
];

/** Separation-of-duties roles permanently excluded from closing/disputing snags (`DM-W131`, `DM-W437`). */
export const CH5_SNAG_CLOSER_DENIED_ROLE_CODES: ReadonlySet<number> = new Set([
  ROLE_CODE.PM,
  ROLE_CODE.BUILD_VENDOR,
  ROLE_CODE.VENDOR_SITE_SUPERVISOR,
  ROLE_CODE.OPENING_TEAM,
]);

export const CH5_ONLINE_ONLY_COPY = 'Needs internet connection to record this decision.' as const;
export const CH5_CAPTURE_NOTICE =
  'Click live site camera photos and videos on this device (DM-W309): GPS + IST + login stamped; queued offline and synced when back online.' as const;
export const CH5_R3_DISABLED_COPY =
  'AI design check is part of Release 3. This store moved directly to Virtual Sign-off.' as const;
export const CH5_PORTAL_BOUNDARY_NOTICE =
  'Tvastar never generates, numbers, issues, or sends POs or commercial invoices (DM-W428–DM-W431).' as const;
export const CH5_VIDEO_WATCH_MIN_RATIO = 0.8 as const;

// ---------------------------------------------------------------------------
// Feature flag resolver (`ch5_design_check_r3`, E22)
// ---------------------------------------------------------------------------

export function isCh5DesignCheckR3Enabled(
  serverFlag?: boolean | null,
  propOverride?: boolean,
): boolean {
  if (typeof propOverride === 'boolean') return propOverride;
  if (typeof serverFlag === 'boolean') return serverFlag;
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  if (metaEnv && metaEnv['VITE_CH5_DESIGN_CHECK_R3'] === 'true') return true;
  if (typeof window !== 'undefined') {
    const flags = (window as unknown as { __TVASTAR_FLAGS__?: Record<string, unknown> })
      .__TVASTAR_FLAGS__;
    if (flags && flags['ch5_design_check_r3'] === true) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Shared visual styles (token-only, zero hand-rolled palette overrides)
// ---------------------------------------------------------------------------

export const CARD_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

export const INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '6px 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};

export const PRIMARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '40px',
  padding: '0 14px',
  borderRadius: '4px',
  border: 0,
  background: disabled ? 'var(--border-default)' : 'var(--accent)',
  color: disabled ? 'var(--text-muted)' : 'var(--text-on-accent)',
  fontWeight: 700,
  fontSize: 'var(--ft-3)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

export const SECONDARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '38px',
  padding: '0 12px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: disabled ? 'var(--text-muted)' : 'var(--text-heading)',
  fontWeight: 600,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

export const DANGER_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
  minHeight: '38px',
  padding: '0 12px',
  borderRadius: '4px',
  border: '1px solid var(--text-danger)',
  background: 'transparent',
  color: disabled ? 'var(--text-muted)' : 'var(--text-danger)',
  fontWeight: 700,
  fontSize: 'var(--ft-2)',
  cursor: disabled ? 'not-allowed' : 'pointer',
  fontFamily: 'inherit',
});

export const TABLE_CELL_STYLE: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border-subtle)',
  textAlign: 'left',
  fontSize: 'var(--ft-2)',
  verticalAlign: 'top',
};

// ---------------------------------------------------------------------------
// Safe runtime readers & dynamic extra_fields_json helpers (`DM-W458`)
// ---------------------------------------------------------------------------

export function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

export function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}

export function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

export function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

export function deriveCh5BoardState(
  online: boolean,
  error: unknown,
  isEmpty: boolean,
): 'main' | 'empty' | 'failed' | 'offline' {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

export function todayIstDate(): IsoDate {
  return indiaDateFromInstant(new Date());
}

export function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export function collectCh5ExtraColumns(
  rows: readonly Record<string, unknown>[],
  declared?: readonly string[],
): string[] {
  return collectDynamicExtraColumns(
    declared,
    rows as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
  );
}

export function parseRupeesInputToPaise(raw: string): Paise | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!trimmed) return 0;
  try {
    return safePaiseNumber(rupeesToPaise(trimmed));
  } catch {
    return null;
  }
}

// rigor: small (leaf worker under repo-root .rigor.md)
export function coerceCh5ParsedPreview(raw: unknown): ParsedDocumentPreview | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const parsedId = asNullableString(rec['parsed_document_id']) ?? asNullableString(rec['id']);
  const fileId = asNullableString(rec['file_id']);
  if (!parsedId || !fileId) return null;
  const rowsRaw = asArray<Record<string, unknown>>(rec['rows']);
  const extracted = asRecord(rec['extracted_json']);
  const rows: Record<string, unknown>[] =
    rowsRaw.length > 0 ? [...rowsRaw] : extracted ? [extracted] : [];
  const summaryRec = asRecord(rec['summary']);
  const rawStatus = asNumber(rec['status_code'], PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION);
  const statusCode: ParsedDocumentPreview['status_code'] =
    rawStatus === 8710 || rawStatus === 8720 || rawStatus === 8730 || rawStatus === 8740
      ? rawStatus
      : PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION;
  const rawParser = asNumber(rec['parser_kind_code'], PARSER_KIND.BEDROCK_HAIKU);
  const parserKindCode: ParsedDocumentPreview['parser_kind_code'] =
    rawParser === 9810 || rawParser === 9820 || rawParser === 9830
      ? rawParser
      : PARSER_KIND.BEDROCK_HAIKU;

  // rigor: small (leaf worker under repo-root .rigor.md)
  return {
    parsed_document_id: parsedId,
    file_id: fileId,
    secondary_file_id: asNullableString(rec['secondary_file_id']),
    document_kind_code: asNumber(rec['document_kind_code'], CH5_ARTIFACT_KIND.LICENCE_DOCUMENT),
    document_kind_alias: asString(
      rec['document_kind_alias'],
      'Licence application or certificate',
    ),
    status_code: statusCode,
    status_alias: asString(rec['status_alias'], 'Parsed'),
    parser_kind_code: parserKindCode,
    parser_kind_alias: asString(rec['parser_kind_alias'], 'Bedrock Haiku'),
    version: asNumber(rec['version'], 1),
    summary: {
      total_rows: asNumber(summaryRec?.['total_rows'], rows.length),
      valid_rows: asNumber(summaryRec?.['valid_rows'], rows.length),
      failing_rows: asNumber(summaryRec?.['failing_rows'], 0),
      added_count: asNumber(summaryRec?.['added_count'], rows.length),
      changed_count: asNumber(summaryRec?.['changed_count'], 0),
      retired_count: asNumber(summaryRec?.['retired_count'], 0),
    },
    rows: rows as ParsedDocumentPreview['rows'],
    extra_columns: [...asArray<string>(rec['extra_columns'])],
    new_item_codes: [...asArray<string>(rec['new_item_codes'])],
    field_errors: [...asArray(rec['field_errors'])] as ParsedDocumentPreview['field_errors'],
    ai_budget_paused: asBoolean(rec['ai_budget_paused']),
    ai_run_id: asNullableString(rec['ai_run_id']),
    error_text: asNullableString(rec['error_text']),
  };
}

export function extractCh5StageLine(
  root: Record<string, unknown> | null | undefined,
): StageLineData | null {
  const container = asRecord(root?.['header']) ?? root;
  const raw = container?.['stage_line'];
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if (Array.isArray(rec['dots']) && rec['projectLine'] && rec['siteToRetail']) {
    return raw as StageLineData;
  }
  const serverDots = rec['stage_dots'];
  const projectLine = rec['project_line'];
  const siteToRetail = rec['site_to_retail_clock'];
  if (Array.isArray(serverDots) && projectLine && siteToRetail) {
    const stageMeta: Record<
      number,
      { readonly key: string; readonly name: string; readonly shortName: string }
    > = {
      9741: { key: 'design', name: 'Design', shortName: 'Des' },
      9744: { key: 'buy', name: 'Buying', shortName: 'Buy' },
      9742: { key: 'build', name: 'Construction', shortName: 'Bld' },
      9743: { key: 'open', name: 'Opening', shortName: 'Opn' },
    };
    const dots = serverDots.map((item, idx) => {
      const itemRec = asRecord(item) ?? {};
      if (itemRec['dot'] && typeof itemRec['key'] === 'string') {
        return item as unknown as StageLineData['dots'][number];
      }
      const code = asNumber(itemRec['stageCode'] ?? itemRec['stage_code'], 0);
      const meta = stageMeta[code] ?? {
        key: `stage-${idx + 1}`,
        name: `Stage ${idx + 1}`,
        shortName: `S${idx + 1}`,
      };
      return {
        key: meta.key,
        name: meta.name,
        shortName: meta.shortName,
        dateLabel: asString(itemRec['date_label'], '—'),
        dot: item as unknown as StageLineData['dots'][number]['dot'],
      };
    });
    return {
      dots,
      projectLine: projectLine as StageLineData['projectLine'],
      siteToRetail: siteToRetail as StageLineData['siteToRetail'],
      rentFreeBand: (rec['rent_free_band'] as StageLineData['rentFreeBand']) ?? null,
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Compiled Board `.dc.html` Link Interceptor (`25-ch5.md` §1.3)
// ---------------------------------------------------------------------------

export function resolveCh5DcLink(rawHref: string | null, storeId: BigIntId | null): string | null {
  if (!rawHref) return null;
  const clean = rawHref.split('#')[0]?.split('?')[0] ?? '';
  const base = clean.split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;

  switch (base) {
    case 'Ch5TakeoverAdmin.dc.html':
    case 'Ch5TakeoverAdminDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/takeover-admin` : null;
    case 'Ch5TakeoverRetail.dc.html':
    case 'Ch5TakeoverRetailDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/takeover-retail` : null;
    case 'Ch5Snag.dc.html':
    case 'Ch5SnagDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/snags` : null;
    case 'Ch5Walkthrough.dc.html':
    case 'Ch5WalkthroughDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/walkthrough` : null;
    case 'Ch5DesignCheck.dc.html':
    case 'Ch5DesignCheckDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/design-check` : null;
    case 'Ch5VirtualSignoff.dc.html':
    case 'Ch5VirtualSignoffDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/virtual-signoff` : null;
    case 'Ch5Golive.dc.html':
    case 'Ch5GoliveDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/go-live` : null;
    case 'Ch5Compliance.dc.html':
    case 'Ch5ComplianceDesk.dc.html':
      return sid ? `/stores/${sid}/ch5/compliance` : null;
    case 'Assignments.dc.html':
      return '/assignments';
    case 'Main.dc.html':
    case 'MainDesk.dc.html':
      return '/tasks';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return sid ? `/stores/${sid}` : '/board';
    case 'Ch4Quality.dc.html':
    case 'Ch4QualityDesk.dc.html':
      return sid ? `/stores/${sid}/ch4/quality/5` : null;
    case 'MasterListTakeoverAdmin.dc.html':
      return '/settings/lists/20';
    case 'MasterListTakeoverRetail.dc.html':
      return '/settings/lists/21';
    case 'MasterListCompliance.dc.html':
      return '/settings/lists/22';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Shared Banners & Frame Components
// ---------------------------------------------------------------------------

export function Ch5ErrorRetryBanner({
  message,
  onRetry,
  actionLabel = 'Retry',
}: {
  readonly message: string | null;
  readonly onRetry?: () => void;
  readonly actionLabel?: string;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid="ch5-error-banner"
      style={{
        border: '1px solid var(--text-danger)',
        background: 'var(--surface-inset)',
        color: 'var(--text-danger)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--sp-3)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} style={SECONDARY_BTN_STYLE(false)}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function Ch5ActionNotice({
  message,
}: {
  readonly message: string | null;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="status"
      data-testid="ch5-action-notice"
      style={{
        border: '1px solid var(--text-success)',
        background: 'var(--surface-inset)',
        color: 'var(--text-heading)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-3)',
        fontWeight: 600,
      }}
    >
      {message}
    </div>
  );
}

export function Ch5ExtraFieldsBadges({
  extraFields,
}: {
  readonly extraFields: ExtraFieldsMap | Record<string, unknown> | null | undefined;
}): React.ReactElement | null {
  const map = asRecord(extraFields);
  if (!map) return null;
  const entries = Object.entries(map).filter(([k]) => k.trim().length > 0);
  if (entries.length === 0) return null;
  return (
    <div
      data-testid="ch5-extra-fields"
      style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', fontSize: 'var(--ft-2)' }}
    >
      {entries.map(([key, val]) => (
        <span
          key={key}
          style={{
            border: '1px solid var(--border-subtle)',
            background: 'var(--surface-inset)',
            borderRadius: '4px',
            padding: '2px 8px',
            color: 'var(--text-body)',
          }}
        >
          <strong>{key}:</strong> {formatExtraScalar(val)}
        </span>
      ))}
    </div>
  );
}

export function Ch5BannerStrip({
  banner,
  storeId,
}: {
  readonly banner: Record<string, unknown> | null | undefined;
  readonly storeId: BigIntId | null;
}): React.ReactElement | null {
  if (!banner) return null;
  const goLive = asRecord(banner['go_live_status']);
  const storeStatus = asRecord(banner['store_status']);
  const ch5Closed = asBoolean(banner['ch5_closed']);
  const retailDate = asNullableString(banner['retail_handover_date']);
  const adminWaitStart = asNullableString(banner['admin_takeover_wait_started_at_utc']);
  const adminWaitEnd = asNullableString(banner['admin_takeover_wait_ended_at_utc']);
  const openRetailCrit = asNumber(banner['open_retail_critical_snags'], 0);
  const openAdminCrit = asNumber(banner['open_admin_critical_snags'], 0);
  const refusedLicences = asNumber(banner['refused_licences_count'], 0);
  const goLiveDate = asNullableString(banner['go_live_date']);
  const sid = storeId ? encodeURIComponent(storeId) : null;

  return (
    <section
      data-testid="ch5-banner-strip"
      aria-label="Chapter 5 handover status"
      style={{
        ...CARD_STYLE,
        gap: 'var(--sp-2)',
        padding: 'var(--sp-3) var(--sp-4)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--sp-3)',
          alignItems: 'center',
          fontSize: 'var(--ft-2)',
        }}
      >
        <strong style={{ color: 'var(--text-heading)' }}>
          {asNullableString(banner['store_code']) ?? asString(banner['store_name'], 'Store')}
        </strong>
        {storeStatus ? (
          <span>
            Store: {asString(storeStatus['alias'])} ({asNumber(storeStatus['code'])})
          </span>
        ) : null}
        {goLive ? (
          <span>
            Go-live: <strong>{asString(goLive['alias'])}</strong> ({asNumber(goLive['code'])})
            {goLiveDate ? ` · ${goLiveDate}` : ''}
          </span>
        ) : null}
        {retailDate ? (
          <span style={{ color: 'var(--text-success)', fontWeight: 600 }}>
            30d Retail clock stopped: {retailDate} IST
          </span>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>30d Retail clock running</span>
        )}
        {adminWaitStart ? (
          <span style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
            Admin wait ({adminWaitEnd ? 'closed' : 'active'}): started {adminWaitStart}
            {adminWaitEnd ? ` → ended ${adminWaitEnd}` : ''}
          </span>
        ) : null}
        <span
          data-testid="ch5-closed-chip"
          style={{
            marginLeft: 'auto',
            padding: '2px 8px',
            borderRadius: '4px',
            border: ch5Closed
              ? '1px solid var(--text-success)'
              : '1px solid var(--border-subtle)',
            color: ch5Closed ? 'var(--text-success)' : 'var(--text-muted)',
            fontWeight: 700,
          }}
        >
          {ch5Closed ? 'Chapter 5 closed' : 'Chapter 5 open'}
        </span>
      </div>

      {refusedLicences > 0 ? (
        <div
          role="alert"
          data-testid="ch5-licence-freeze-banner"
          style={{
            border: '1px solid var(--text-danger)',
            background: 'var(--surface-danger-soft, var(--surface-inset))',
            color: 'var(--text-heading)',
            borderRadius: '4px',
            padding: 'var(--sp-2) var(--sp-3)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--sp-3)',
            fontSize: 'var(--ft-2)',
          }}
        >
          <strong style={{ color: 'var(--text-danger)' }}>
            Go-live frozen: {refusedLicences} refused authority licence
            {refusedLicences === 1 ? '' : 's'} (5203).
          </strong>
          <span>Central FM must resolve with a received licence, authority letter, or written waiver (DM-W398, DM-W399).</span>
          {sid ? (
            <Link
              to={`/stores/${sid}/ch5/compliance`}
              style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
            >
              Open Compliance & Licences
            </Link>
          ) : null}
        </div>
      ) : null}

      {openRetailCrit > 0 || openAdminCrit > 0 ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--sp-3)',
            fontSize: 'var(--ft-2)',
            color: openRetailCrit > 0 ? 'var(--text-danger)' : 'var(--text-accent)',
          }}
        >
          {openRetailCrit > 0 ? (
            <strong>
              {openRetailCrit} open Retail critical snag{openRetailCrit === 1 ? '' : 's'} (blocks Go-live Fit & final bill)
            </strong>
          ) : null}
          {openAdminCrit > 0 ? (
            <span>
              {openAdminCrit} open Admin critical snag{openAdminCrit === 1 ? '' : 's'} (non-blocking for Fit with confirmation; blocks final bill 6.C)
            </span>
          ) : null}
          {sid ? (
            <Link
              to={`/stores/${sid}/ch5/snags`}
              style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 600 }}
            >
              Open Snag list
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function Ch5FrozenStoreBanner({
  storeId,
  storeStatusCode,
}: {
  readonly storeId: BigIntId | null;
  readonly storeStatusCode: number;
}): React.ReactElement | null {
  if (
    storeStatusCode !== STORE_STATUS.FROZEN_BY_HARD_BLOCKER &&
    storeStatusCode !== STORE_STATUS.CANCELLED &&
    storeStatusCode !== STORE_STATUS.CLOSED
  ) {
    return null;
  }
  const label =
    storeStatusCode === STORE_STATUS.FROZEN_BY_HARD_BLOCKER
      ? 'Store frozen by hard blocker (1007).'
      : storeStatusCode === STORE_STATUS.CANCELLED
        ? 'Store cancelled (1008).'
        : 'Store closed (1009).';
  return (
    <div
      role="alert"
      data-testid="ch5-frozen-banner"
      style={{
        border: '1px solid var(--text-danger)',
        background: 'var(--surface-danger-soft, var(--surface-inset))',
        color: 'var(--text-heading)',
        borderRadius: 'var(--r-sm, 6px)',
        padding: 'var(--sp-3) var(--sp-4)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--sp-3)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <strong>{label}</strong>
      <span>Chapter 5 mutating submissions and Go-live decisions stay blocked until active.</span>
      {storeId && storeStatusCode === STORE_STATUS.FROZEN_BY_HARD_BLOCKER ? (
        <Link
          to={`/stores/${encodeURIComponent(storeId)}/ch1/blockers`}
          style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontWeight: 700 }}
        >
          Open blocker decision
        </Link>
      ) : null}
    </div>
  );
}

export function Ch5NavStrip({
  storeId,
  activeScreenId,
}: {
  readonly storeId: BigIntId | null;
  readonly activeScreenId: string;
}): React.ReactElement {
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const links: Array<{ readonly id: string; readonly label: string; readonly to: string }> = sid
    ? [
        { id: 's_store', label: 'Store home', to: `/stores/${sid}` },
        { id: 's_ch5_takeover_admin', label: 'Admin takeover (5.1)', to: `/stores/${sid}/ch5/takeover-admin` },
        { id: 's_ch5_takeover_retail', label: 'Retail takeover (5.2)', to: `/stores/${sid}/ch5/takeover-retail` },
        { id: 's_ch5_snag', label: 'Snags (5.A)', to: `/stores/${sid}/ch5/snags` },
        { id: 's_ch5_walkthrough', label: 'Walkthrough (5.3)', to: `/stores/${sid}/ch5/walkthrough` },
        { id: 's_ch5_design_check', label: 'Design check (5.4 R3)', to: `/stores/${sid}/ch5/design-check` },
        { id: 's_ch5_virtual_signoff', label: 'Virtual sign-off (5.5)', to: `/stores/${sid}/ch5/virtual-signoff` },
        { id: 's_ch5_golive', label: 'Go-live (5.6 / 5.C)', to: `/stores/${sid}/ch5/go-live` },
        { id: 's_ch5_compliance', label: 'Compliance & licences (5.7)', to: `/stores/${sid}/ch5/compliance` },
      ]
    : [{ id: 's_tasks', label: 'My Tasks', to: '/tasks' }];

  return (
    <nav
      aria-label="Chapter 5 Handover and Go-live navigation"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--sp-2)',
        alignItems: 'center',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: 'var(--sp-3)',
      }}
    >
      {links.map((item) => {
        const isCurrent = item.id === activeScreenId;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={isCurrent ? 'page' : undefined}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              border: isCurrent
                ? '1px solid var(--border-accent)'
                : '1px solid var(--border-subtle)',
              background: isCurrent ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
              color: isCurrent ? 'var(--text-heading)' : 'var(--text-muted)',
              fontSize: 'var(--ft-2)',
              fontWeight: isCurrent ? 700 : 600,
              textDecoration: 'none',
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export interface Ch5ScreenFrameProps {
  readonly screenId: string;
  readonly storeId: BigIntId | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly me?: AuthMePayload | null;
  readonly stageData?: Record<string, unknown> | null;
  readonly banner?: Record<string, unknown> | null;
  readonly board: React.ReactNode;
  /** Optional live board props merged over derived store name/subtitle. */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}

function deriveChLive(
  source: Record<string, unknown> | null | undefined,
  online: boolean,
  live: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const rec = (v: unknown): Record<string, unknown> | null =>
    v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  const str = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim().length > 0 ? v.trim() : undefined;
  const store = rec(source?.['store']);
  const storeName = str(source?.['store_name']) ?? str(store?.['name']) ?? str(store?.['store_name']);
  const city = str(source?.['city']) ?? str(store?.['city']);
  const subtitle = storeName ? `${storeName}${city ? `, ${city}` : ''}` : undefined;
  const answerLead = str(source?.['answer_lead']);
  const answerRest = str(source?.['answer_rest']);
  const state = !online ? 'offline' : source ? 'main' : 'empty';
  return {
    ...(storeName ? { storeName } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(answerLead ? { answerLead } : {}),
    ...(answerRest ? { answerRest } : {}),
    state,
    ...(live ?? {}),
  };
}

export function Ch5ScreenFrame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  me = null,
  stageData = null,
  banner = null,
  board,
  live,
  children,
}: Ch5ScreenFrameProps): React.ReactElement {
  const navigate = useNavigate();

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const target = evt.target as HTMLElement | null;
    const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh5DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  const screenAllowed = me === null || hasAllowedScreen(me, screenId);
  const storeStatusCode = asNumber(asRecord(banner?.['store_status'])?.['code'], 0);

  return (
    <CompiledBoardShell
      live={deriveChLive(stageData as Record<string, unknown> | null | undefined, online, live)}
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext={offlineContext}
      showRulesDrawer={false}
      board={<div onClick={handleBoardClick}>{board}</div>}
    >
      <Ch5NavStrip storeId={storeId} activeScreenId={screenId} />

      <div data-testid={`ch5-stage-line-${screenId}`}>
        <StageLine
          data={extractCh5StageLine(stageData)}
          at="open"
          size={isDesktop ? 'desk' : 'phone'}
        />
      </div>

      {!screenAllowed ? (
        <div role="alert" data-testid="ch5-role-policy-restricted" style={CARD_STYLE}>
          <strong>Access restricted by role policy.</strong>
          <span>
            Your active DB <code>role_policy</code> does not admit screen <code>{screenId}</code>.
          </span>
        </div>
      ) : null}

      <Ch5BannerStrip banner={banner} storeId={storeId} />
      <Ch5FrozenStoreBanner storeId={storeId} storeStatusCode={storeStatusCode} />

      {children}

      <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>
        {CH5_PORTAL_BOUNDARY_NOTICE}
      </p>

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}
