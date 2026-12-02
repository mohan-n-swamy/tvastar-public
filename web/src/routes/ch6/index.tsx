// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 010 Chapter 6 (Closure, Final Bills, Handover, and Assets) web routes
// (`specs/015-tvastra-lld/26-ch6.md` §1.3). Thin data-wiring components that mount the compiled
// `.dc.html` boards from `../../generated/ch6/` (`E7`, `U0`, `DM-W444`) for all 10 screens:
//   `Ch6FinalBill*` (6.A), `Ch6BillCheck*` (6.B-6.D), `Ch6OverPoApproval*` (6.G), `Ch6Payment*` (6.E),
//   `Ch6Ndc*` (6.F), `Ch6Retention*` (6.K), `Ch6HandoverDoc*` (6.H/6.I), `Ch6AssetRegister*` (6.J),
//   `Ch6CompanyRegister*` (6.J), `Ch6Closure*` (6.M/6.L).
// Composes `StageLine`, `RulesDrawer`, `ParseReviewPane` (dynamic `extra_fields_json` columns, `DM-W458`)
// and `AiPausedBanner` (`DM-W436`). Commercial boards (final bill, bill check, over-PO, payment,
// retention) are never mounted unless the DB `role_policy` grants `commercial_allowed` (`DM-W307`,
// `DM-W459`) so their static fixture rupee figures never reach non-commercial viewers.
// Post-Paid NDC gate notice (`DM-W450`), 3-day City FM handover clock with zero Day-7 auto-transfer
// (`DM-W434`) and immutable `<store_code>-<category_code>-<running_number>` asset tags (`DM-W452`).
// Web is strictly online-only (`16` §11): every write is disabled while the browser is offline.

import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CAPTURE_SOURCE,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  paiseFromWireNumber,
  paiseToRupeesString,
  type ExtraFieldsMap,
} from '@tvastar/core';
import {
  Ch6AssetRegister,
  Ch6AssetRegisterDesk,
  Ch6AssetRegisterDeskFixtureProps,
  Ch6AssetRegisterFixtureProps,
  Ch6BillCheck,
  Ch6BillCheckDesk,
  Ch6BillCheckDeskFixtureProps,
  Ch6BillCheckFixtureProps,
  Ch6Closure,
  Ch6ClosureDesk,
  Ch6ClosureDeskFixtureProps,
  Ch6ClosureFixtureProps,
  Ch6CompanyRegister,
  Ch6CompanyRegisterDesk,
  Ch6CompanyRegisterDeskFixtureProps,
  Ch6CompanyRegisterFixtureProps,
  Ch6FinalBill,
  Ch6FinalBillDesk,
  Ch6FinalBillDeskFixtureProps,
  Ch6FinalBillFixtureProps,
  Ch6HandoverDoc,
  Ch6HandoverDocDesk,
  Ch6HandoverDocDeskFixtureProps,
  Ch6HandoverDocFixtureProps,
  Ch6Ndc,
  Ch6NdcDesk,
  Ch6NdcDeskFixtureProps,
  Ch6NdcFixtureProps,
  Ch6OverPoApproval,
  Ch6OverPoApprovalDesk,
  Ch6OverPoApprovalDeskFixtureProps,
  Ch6OverPoApprovalFixtureProps,
  Ch6Payment,
  Ch6PaymentDesk,
  Ch6PaymentDeskFixtureProps,
  Ch6PaymentFixtureProps,
  Ch6Retention,
  Ch6RetentionDesk,
  Ch6RetentionDeskFixtureProps,
  Ch6RetentionFixtureProps,
} from '../../generated/ch6';
import {
  apiGet,
  apiPatch,
  apiPost,
  confirmParsedDocument,
  getStoreDetailApi,
  submitOrQueueFieldMutation,
  hasAllowedAction,
  hasAllowedScreen,
  isApiClientError,
  subscribeInvalidations,
  uploadFileThreeStep,
  type AuthMePayload,
  type ParsedDocumentPreview,
} from '../../api/client';
import { AiPausedBanner } from '../../components/AiPausedBanner';
import {
  ParseReviewPane,
  collectDynamicExtraColumns,
  type ParseReviewConfirmPayload,
} from '../../components/ParseReviewPane';
import {
  acquireCameraGeoOutcome,
  captureLiveCameraFrameViaWebRtc,
  scanQrTagViaWebRtc,
} from '../../lib/camera-stamp';
import { RulesDrawer } from '../../components/RulesDrawer';
import { StageLine, type StageLineData } from '../../components/StageLine';
import { CompiledBoardShell, useAuthSession, useIsDesktop, useOnlineStatus } from '../shell';

// ---------------------------------------------------------------------------
// Chapter 6 canonical codes & copy (`26-ch6.md` §2.2, `10-schema.sql` §15A — E1)
// ---------------------------------------------------------------------------

export const CH6_BILL_STATUS = {
  UPLOADED: 6001,
  CHECKING: 6002,
  RETURNED: 6003,
  AWAITING_OVER_PO: 6004,
  RATIFIED: 6005,
  PASSED_TO_FINANCE: 6006,
  PAID: 6007,
  NDC_RECEIVED: 6008,
} as const;

export const CH6_HANDOVER_STATUS = {
  DRAFT: 6101,
  SUBMITTED: 6102,
  SIGNED: 6103,
  /** Retired by `DM-W434`: Day-7 auto-transfer never exists. */
  RETIRED_AUTO_TRANSFER: 6104,
} as const;

export const CH6_RETENTION_STATUS = {
  HELD: 6301,
  DUE: 6302,
  DEFECT_HOLD: 6303,
  RELEASED: 6304,
} as const;

export const CH6_ASSET_STATUS = {
  ACTIVE: 6201,
  TRANSFERRED: 6202,
  DISPOSED: 6203,
} as const;

export const CH6_ARTIFACT_KIND = {
  FINAL_BILL: 9321,
  SIGNED_JMR: 9322,
  SIGNED_NDC: 9328,
  HANDOVER_SLOT_FILE: 9329,
} as const;

export const CH6_LINE_FLAG_LABEL: Readonly<Record<number, string>> = {
  9561: 'Matches PO',
  9562: 'Qty exceeds PO',
  9563: 'Rate exceeds PO',
  9564: 'Extra item',
};

export const CH6_ASSET_CATEGORY_OPTIONS: ReadonlyArray<{ readonly code: number; readonly label: string }> = [
  { code: 9581, label: 'HVAC' },
  { code: 9582, label: 'UPS' },
  { code: 9583, label: 'CCTV' },
  { code: 9584, label: 'Signage' },
  { code: 9585, label: 'Water' },
  { code: 9586, label: 'Clinical equipment' },
  { code: 9587, label: 'IT' },
  { code: 9588, label: 'Fire safety' },
  { code: 9589, label: 'Furniture' },
  { code: 9590, label: 'Other' },
];

export const CH6_ONLINE_ONLY_COPY = 'Needs internet connection to record this decision.' as const;
export const CH6_PORTAL_BOUNDARY_NOTICE =
  'Tvastar never generates, numbers, issues, or sends POs, bills, payment advice, or No Due Certificates (DM-W428–DM-W431). Every external document enters as an uploaded file.' as const;
export const CH6_NDC_GATE_NOTICE =
  'No Due Certificate upload and verification open only after Finance records Paid (6007) on the ratified final bill. Retention is tracked separately and never blocks Paid, NDC, or closure (DM-W450).' as const;
export const CH6_HANDOVER_CLOCK_NOTICE =
  'City FM has 3 calendar days from PM submission to sign or return (DM-W37, DM-W434). Overdue handovers escalate to the reporting manager and Central FM; custody never auto-transfers at Day 7 (6104 retired).' as const;
export const CH6_ASSET_TAG_NOTICE =
  'Asset IDs are minted as <store_code>-<category_code>-<running_number>, are immutable, and are never reused on transfer or disposal (DM-W452).' as const;
export const CH6_MOBILE_CAPTURE_NOTICE =
  'QR scans and transfer or disposal proof photos are live camera captures (rear camera, GPS and time burned in). They queue on this device when offline and sync on reconnect.' as const;

// ---------------------------------------------------------------------------
// Visual tokens (token-only; zero hand-rolled palette)
// ---------------------------------------------------------------------------

const CARD_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

const INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '6px 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};

const PRIMARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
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

const SECONDARY_BTN_STYLE = (disabled: boolean): React.CSSProperties => ({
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

const CELL_STYLE: React.CSSProperties = {
  padding: '8px 10px',
  borderBottom: '1px solid var(--border-subtle)',
  textAlign: 'left',
  fontSize: 'var(--ft-2)',
  verticalAlign: 'top',
};

const MUTED_TEXT: React.CSSProperties = { margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-muted)' };
const ROW_STYLE: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--sp-2)',
  alignItems: 'center',
};

// ---------------------------------------------------------------------------
// Safe runtime readers & formatters
// ---------------------------------------------------------------------------

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}
function asNullableString(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null;
}
function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}
function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

function formatExtraScalar(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

/** Integer paise -> `₹` text with Indian digit grouping (`E3`, zero float math). */
function formatInrPaise(wirePaise: number): string {
  const text = paiseToRupeesString(paiseFromWireNumber(wirePaise));
  const negative = text.startsWith('-');
  const unsigned = negative ? text.slice(1) : text;
  const [whole = '0', frac = '00'] = unsigned.split('.');
  const grouped =
    whole.length > 3
      ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${whole.slice(-3)}`
      : whole;
  return `${negative ? '-' : ''}₹${grouped}.${frac}`;
}

function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole = '0', frac = ''] = trimmed.split('.');
  const paise = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}

type BoardState = 'main' | 'empty' | 'failed' | 'offline';

function deriveBoardState(online: boolean, error: unknown, isEmpty: boolean): BoardState {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

function describeError(err: unknown, fallback: string): string {
  return isApiClientError(err) ? `${err.message} (${err.code})` : fallback;
}

function guardKeyOf(err: unknown): string | null {
  return isApiClientError(err) ? (err.details?.blocked_by?.guard_key ?? null) : null;
}

function extractStageLine(root: Record<string, unknown> | null): StageLineData | null {
  const raw = asRecord(root?.['stage_line']);
  if (raw && Array.isArray(raw['dots']) && raw['projectLine'] && raw['siteToRetail']) {
    return raw as unknown as StageLineData;
  }
  return null;
}

function collectExtraColumns(rows: readonly Record<string, unknown>[]): string[] {
  return collectDynamicExtraColumns(
    undefined,
    rows as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
  );
}

/** Rounded whole calendar days from now until `iso` (display only; server receipt time governs, `DM-W19`). */
function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86_400_000);
}

function coerceParsedPreview(
  raw: unknown,
  fileId: string,
  documentKindCode: number,
  documentKindAlias: string,
): ParsedDocumentPreview | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const parsedId = asNullableString(rec['parsed_document_id']) ?? asNullableString(rec['id']);
  if (!parsedId) return null;
  const rowsRaw = asArray<Record<string, unknown>>(rec['rows']);
  const extracted = asRecord(rec['extracted_json']);
  const rows: Record<string, unknown>[] =
    rowsRaw.length > 0 ? [...rowsRaw] : extracted ? [extracted] : [];
  const summary = asRecord(rec['summary']);
  const rawStatus = asNumber(rec['status_code'], PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION);
  const statusCode: ParsedDocumentPreview['status_code'] =
    rawStatus === 8710 || rawStatus === 8720 || rawStatus === 8730 || rawStatus === 8740
      ? rawStatus
      : PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION;
  const rawParser = asNumber(rec['parser_kind_code'], PARSER_KIND.BEDROCK_HAIKU);
  const parserKind: ParsedDocumentPreview['parser_kind_code'] =
    rawParser === 9810 || rawParser === 9820 || rawParser === 9830
      ? rawParser
      : PARSER_KIND.BEDROCK_HAIKU;
  return {
    parsed_document_id: parsedId,
    file_id: asNullableString(rec['file_id']) ?? fileId,
    secondary_file_id: asNullableString(rec['secondary_file_id']),
    document_kind_code: asNumber(rec['document_kind_code'], documentKindCode),
    document_kind_alias: asString(rec['document_kind_alias'], documentKindAlias),
    status_code: statusCode,
    status_alias: asString(rec['status_alias'], 'Parsed'),
    parser_kind_code: parserKind,
    parser_kind_alias: asString(rec['parser_kind_alias'], 'Parser'),
    version: asNumber(rec['version'], 1),
    summary: {
      total_rows: asNumber(summary?.['total_rows'], rows.length),
      valid_rows: asNumber(summary?.['valid_rows'], rows.length),
      failing_rows: asNumber(summary?.['failing_rows'], 0),
      added_count: asNumber(summary?.['added_count'], rows.length),
      changed_count: asNumber(summary?.['changed_count'], 0),
      retired_count: asNumber(summary?.['retired_count'], 0),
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

// ---------------------------------------------------------------------------
// `.dc.html` link resolver (boards link between screens by file name)
// ---------------------------------------------------------------------------

export function resolveCh6DcLink(rawHref: string | null, storeId: string | null): string | null {
  if (!rawHref) return null;
  const base = (rawHref.split('#')[0]?.split('?')[0] ?? '').split('/').pop() ?? '';
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const store = (segment: string): string | null => (sid ? `/stores/${sid}/ch6/${segment}` : null);
  switch (base) {
    case 'Ch6FinalBill.dc.html':
    case 'Ch6FinalBillDesk.dc.html':
      return store('final-bill');
    case 'Ch6BillCheck.dc.html':
    case 'Ch6BillCheckDesk.dc.html':
      return store('bill-check');
    case 'Ch6OverPoApproval.dc.html':
    case 'Ch6OverPoApprovalDesk.dc.html':
      return store('over-po');
    case 'Ch6Payment.dc.html':
    case 'Ch6PaymentDesk.dc.html':
      return store('payments');
    case 'Ch6Ndc.dc.html':
    case 'Ch6NdcDesk.dc.html':
      return store('ndc');
    case 'Ch6Retention.dc.html':
    case 'Ch6RetentionDesk.dc.html':
      return store('retention');
    case 'Ch6HandoverDoc.dc.html':
    case 'Ch6HandoverDocDesk.dc.html':
      return store('handover-doc');
    case 'Ch6AssetRegister.dc.html':
    case 'Ch6AssetRegisterDesk.dc.html':
      return store('assets');
    case 'Ch6CompanyRegister.dc.html':
    case 'Ch6CompanyRegisterDesk.dc.html':
      return '/assets';
    case 'Ch6Closure.dc.html':
    case 'Ch6ClosureDesk.dc.html':
      return store('closure');
    case 'Main.dc.html':
    case 'MainDesk.dc.html':
      return '/tasks';
    case 'Store.dc.html':
    case 'StoreDesk.dc.html':
      return sid ? `/stores/${sid}` : '/board';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Data hooks
// ---------------------------------------------------------------------------

interface Ch6Read<T> {
  readonly data: T | null;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
}

/** GET wiring with SSE invalidation. A `null` path skips the fetch (e.g. commercial data for non-commercial viewers). */
function useCh6Read<T>(
  path: string | null,
  tables: readonly string[],
  storeId: string | null,
): Ch6Read<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [loading, setLoading] = React.useState<boolean>(path !== null);
  const [tick, setTick] = React.useState<number>(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);
  const tablesKey = tables.join(',');

  React.useEffect(() => {
    if (path === null) {
      setData(null);
      setError(null);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    void apiGet<T>(path, undefined, { signal: controller.signal })
      .then((res) => {
        setData(res.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setData(null);
        setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, tick]);

  React.useEffect(() => {
    if (path === null) return undefined;
    return subscribeInvalidations(
      () => reload(),
      storeId ? { storeId, tables: tablesKey.split(',') } : { tables: tablesKey.split(',') },
    );
  }, [path, storeId, tablesKey, reload]);

  return { data, error, loading, reload };
}

interface Ch6Actions {
  readonly busy: boolean;
  readonly error: unknown;
  readonly message: string | null;
  readonly guardKey: string | null;
  readonly run: (fn: () => Promise<unknown>, okMessage: string) => Promise<boolean>;
  readonly fail: (err: unknown) => void;
}

function useCh6Actions(online: boolean, reload: () => void): Ch6Actions {
  const [busy, setBusy] = React.useState<boolean>(false);
  const [error, setError] = React.useState<unknown>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const run = React.useCallback(
    async (fn: () => Promise<unknown>, okMessage: string): Promise<boolean> => {
      if (!online || busy) return false;
      setBusy(true);
      setError(null);
      setMessage(null);
      try {
        await fn();
        setMessage(okMessage);
        reload();
        return true;
      } catch (err) {
        setError(err);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [online, busy, reload],
  );

  return { busy, error, message, guardKey: guardKeyOf(error), run, fail: setError };
}

// ---------------------------------------------------------------------------
// Shared presentational pieces
// ---------------------------------------------------------------------------

function ErrorBanner({
  message,
  onRetry,
}: {
  readonly message: string | null;
  readonly onRetry?: () => void;
}): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid="ch6-error-banner"
      style={{
        ...ROW_STYLE,
        border: '1px solid var(--text-danger)',
        color: 'var(--text-danger)',
        background: 'var(--surface-inset)',
        padding: 'var(--sp-3) var(--sp-4)',
        borderRadius: 'var(--r-sm, 6px)',
        fontSize: 'var(--ft-3)',
      }}
    >
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry} style={{ ...SECONDARY_BTN_STYLE(false), marginLeft: 'auto' }}>
          Retry
        </button>
      ) : null}
    </div>
  );
}

function ActionNotice({ message }: { readonly message: string | null }): React.ReactElement | null {
  if (!message) return null;
  return (
    <div
      role="status"
      data-testid="ch6-action-notice"
      style={{
        border: '1px solid var(--text-success)',
        borderRadius: 'var(--r-sm, 6px)',
        padding: 'var(--sp-2) var(--sp-4)',
        fontSize: 'var(--ft-2)',
        color: 'var(--text-heading)',
      }}
    >
      {message}
    </div>
  );
}

function OnlineOnlyHint({ online }: { readonly online: boolean }): React.ReactElement | null {
  return online ? null : <span style={MUTED_TEXT}>{CH6_ONLINE_ONLY_COPY}</span>;
}

function ExtraFieldsBadges({
  extra,
}: {
  readonly extra: Record<string, unknown> | null;
}): React.ReactElement | null {
  if (!extra) return null;
  const entries = Object.entries(extra).filter(([, v]) => v !== null && v !== '');
  if (entries.length === 0) return null;
  return (
    <span style={{ ...ROW_STYLE, gap: '4px' }}>
      {entries.map(([k, v]) => (
        <span
          key={k}
          style={{
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            padding: '1px 6px',
            fontSize: 'var(--ft-2)',
          }}
        >
          {k}: {formatExtraScalar(v)}
        </span>
      ))}
    </span>
  );
}

function CommercialRestricted({ screenId }: { readonly screenId: string }): React.ReactElement {
  return (
    <div role="alert" data-testid="ch6-commercial-restricted" style={CARD_STYLE}>
      <strong style={{ color: 'var(--text-heading)' }}>Commercial figures are hidden for your role.</strong>
      <span style={MUTED_TEXT}>
        Your active DB <code>role_policy</code> does not grant commercial access for <code>{screenId}</code>{' '}
        (DM-W307, DM-W459). Bills, payments, retention and PO values stay server-redacted.
      </span>
    </div>
  );
}

function Ch6NavStrip({
  storeId,
  activeScreenId,
}: {
  readonly storeId: string | null;
  readonly activeScreenId: string;
}): React.ReactElement {
  const sid = storeId ? encodeURIComponent(storeId) : null;
  const links: ReadonlyArray<{ readonly id: string; readonly label: string; readonly to: string }> = sid
    ? [
        { id: 's_store', label: 'Store home', to: `/stores/${sid}` },
        { id: 's_ch6_final_bill', label: 'Final bill (6.A)', to: `/stores/${sid}/ch6/final-bill` },
        { id: 's_ch6_bill_check', label: 'Bill check (6.B–6.D)', to: `/stores/${sid}/ch6/bill-check` },
        { id: 's_ch6_over_po_approval', label: 'Over-PO (6.G)', to: `/stores/${sid}/ch6/over-po` },
        { id: 's_ch6_payment', label: 'Payment (6.E)', to: `/stores/${sid}/ch6/payments` },
        { id: 's_ch6_ndc', label: 'NDC (6.F)', to: `/stores/${sid}/ch6/ndc` },
        { id: 's_ch6_retention', label: 'Retention (6.K)', to: `/stores/${sid}/ch6/retention` },
        { id: 's_ch6_handover_doc', label: 'Handover (6.H/6.I)', to: `/stores/${sid}/ch6/handover-doc` },
        { id: 's_ch6_asset_register', label: 'Assets (6.J)', to: `/stores/${sid}/ch6/assets` },
        { id: 's_ch6_closure', label: 'Closure (6.M)', to: `/stores/${sid}/ch6/closure` },
        { id: 's_ch6_company_register', label: 'Company assets', to: '/assets' },
      ]
    : [
        { id: 's_tasks', label: 'My Tasks', to: '/tasks' },
        { id: 's_ch6_company_register', label: 'Company assets', to: '/assets' },
      ];
  return (
    <nav
      aria-label="Chapter 6 Closure and Assets navigation"
      style={{
        ...ROW_STYLE,
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: 'var(--sp-3)',
      }}
    >
      {links.map((item) => {
        const current = item.id === activeScreenId;
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={current ? 'page' : undefined}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              border: current ? '1px solid var(--border-accent)' : '1px solid var(--border-subtle)',
              background: current ? 'var(--surface-accent-soft)' : 'var(--surface-page)',
              color: current ? 'var(--text-heading)' : 'var(--text-muted)',
              fontSize: 'var(--ft-2)',
              fontWeight: current ? 700 : 600,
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

interface Ch6FrameProps {
  readonly screenId: string;
  readonly storeId: string | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly offlineContext: string;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  /** `true` for boards whose static markup carries fixture rupee figures. */
  readonly commercial: boolean;
  readonly stageData?: Record<string, unknown> | null;
  readonly board: React.ReactNode;
  /** Live API values merged over fixture `renderVals()` (keys match the compiled board). */
  readonly live?: Record<string, unknown>;
  readonly children: React.ReactNode;
}


/** Live store context for compiled boards: real store name / city instead of fixture strings. */
function useStoreLive(storeId: string | null, online: boolean): Record<string, unknown> {
  const [store, setStore] = React.useState<Record<string, unknown> | null>(null);
  React.useEffect(() => {
    if (!storeId || !online) return undefined;
    const controller = new AbortController();
    void getStoreDetailApi(storeId, controller.signal)
      .then((data) => setStore(data as unknown as Record<string, unknown>))
      .catch(() => undefined);
    return () => controller.abort();
  }, [storeId, online]);
  if (!store) return {};
  const name = typeof store['name'] === 'string' ? (store['name'] as string) : '';
  const city = typeof store['city_name'] === 'string' ? (store['city_name'] as string) : '';
  const code =
    typeof store['code'] === 'string' ? (store['code'] as string) : typeof store['store_code'] === 'string' ? (store['store_code'] as string) : '';
  return {
    store,
    storeName: name,
    storeCode: code,
    city,
    ...(name ? { subtitle: city ? `${name}, ${city}` : name } : {}),
  };
}

function Ch6Frame({
  screenId,
  storeId,
  online,
  isDesktop,
  offlineContext,
  me,
  authLoading,
  commercial,
  stageData = null,
  board,
  live,
  children,
}: Ch6FrameProps): React.ReactElement {
  const navigate = useNavigate();
  // `DM-W307`: fail closed. Unknown / loading identity never sees commercial board markup.
  const commercialAllowed = me?.user.effective_permissions.commercial_allowed === true;
  const screenAllowed = me === null || hasAllowedScreen(me, screenId);
  const storeLive = useStoreLive(storeId, online);
  const mergedLive: Record<string, unknown> = {
    ...storeLive,
    ...(online ? {} : { state: 'offline' }),
    ...(live ?? {}),
  };

  const handleBoardClick = (evt: React.MouseEvent<HTMLDivElement>): void => {
    const anchor = (evt.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const mapped = resolveCh6DcLink(anchor.getAttribute('href'), storeId);
    if (mapped) {
      evt.preventDefault();
      evt.stopPropagation();
      void navigate(mapped);
    }
  };

  const boardNode: React.ReactNode =
    commercial && !commercialAllowed ? (
      authLoading ? (
        <div style={{ padding: 'var(--sp-4)' }} data-testid="ch6-access-check">
          Checking access…
        </div>
      ) : (
        <CommercialRestricted screenId={screenId} />
      )
    ) : (
      board
    );

  return (
    <CompiledBoardShell
      screenId={screenId}
      storeId={storeId}
      online={online}
      offlineContext={offlineContext}
      showRulesDrawer={false}
      live={mergedLive}
      board={<div onClick={handleBoardClick}>{boardNode}</div>}
    >
      <Ch6NavStrip storeId={storeId} activeScreenId={screenId} />

      <div data-testid={`ch6-stage-line-${screenId}`}>
        <StageLine data={extractStageLine(stageData)} at="open" size={isDesktop ? 'desk' : 'phone'} />
      </div>

      {!screenAllowed ? (
        <div role="alert" data-testid="ch6-role-policy-restricted" style={CARD_STYLE}>
          <strong>Access restricted by role policy.</strong>
          <span>
            Your active DB <code>role_policy</code> does not admit screen <code>{screenId}</code>.
          </span>
        </div>
      ) : null}

      {children}

      <p style={{ margin: 0, fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>
        {CH6_PORTAL_BOUNDARY_NOTICE}
      </p>

      <RulesDrawer screenId={screenId} storeId={storeId} size={isDesktop ? 'desk' : 'phone'} />
    </CompiledBoardShell>
  );
}

/** Common per-route setup: ids, online status, auth session and commercial flag. */
function useCh6Route(): {
  readonly storeId: string | null;
  readonly online: boolean;
  readonly isDesktop: boolean;
  readonly me: AuthMePayload | null;
  readonly authLoading: boolean;
  readonly commercialAllowed: boolean;
} {
  const params = useParams<{ storeId: string }>();
  const online = useOnlineStatus();
  const isDesktop = useIsDesktop();
  const { me, loading } = useAuthSession();
  return {
    storeId: params.storeId ?? null,
    online,
    isDesktop,
    me,
    authLoading: loading,
    commercialAllowed: me?.user.effective_permissions.commercial_allowed === true,
  };
}

function storePath(storeId: string | null, segment: string, commercialGate = true): string | null {
  if (!storeId || !commercialGate) return null;
  return `/stores/${encodeURIComponent(storeId)}/ch6/${segment}`;
}

// ---------------------------------------------------------------------------
// Bill list panel (shared by Final bill, Bill check, Over-PO, Payment)
// ---------------------------------------------------------------------------

function billStatusLabel(code: number): string {
  switch (code) {
    case CH6_BILL_STATUS.UPLOADED:
      return 'Uploaded';
    case CH6_BILL_STATUS.CHECKING:
      return 'Being checked';
    case CH6_BILL_STATUS.RETURNED:
      return 'Returned to vendor';
    case CH6_BILL_STATUS.AWAITING_OVER_PO:
      return 'Awaiting over-PO approval';
    case CH6_BILL_STATUS.RATIFIED:
      return 'Ratified';
    case CH6_BILL_STATUS.PASSED_TO_FINANCE:
      return 'Passed to Finance';
    case CH6_BILL_STATUS.PAID:
      return 'Paid';
    case CH6_BILL_STATUS.NDC_RECEIVED:
      return 'NDC received';
    default:
      return 'Unknown';
  }
}

function BillSummary({ bill }: { readonly bill: Record<string, unknown> }): React.ReactElement {
  const status = asNumber(bill['status_code']);
  return (
    <div style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
      <strong style={{ color: 'var(--text-heading)' }}>Bill #{asString(bill['id'])}</strong>
      <span>
        {billStatusLabel(status)} ({status})
      </span>
      {asBoolean(bill['is_over_po']) ? (
        <span style={{ color: 'var(--text-accent)', fontWeight: 700 }}>Over PO</span>
      ) : null}
      <span>Payable base {formatInrPaise(asNumber(bill['payable_base_paise']))}</span>
      <span>Tax {formatInrPaise(asNumber(bill['payable_tax_paise']))}</span>
      <span>Retention {formatInrPaise(asNumber(bill['retention_held_paise']))}</span>
      <strong>Due now {formatInrPaise(asNumber(bill['due_now_paise']))}</strong>
    </div>
  );
}

function BillLinesTable({
  lines,
  editable,
  busy,
  online,
  onToggleChecked,
}: {
  readonly lines: readonly Record<string, unknown>[];
  readonly editable: boolean;
  readonly busy: boolean;
  readonly online: boolean;
  readonly onToggleChecked?: (line: Record<string, unknown>) => void;
}): React.ReactElement {
  // `DM-W458`: every unmapped Excel column renders without a code change.
  const extraColumns = React.useMemo(() => collectExtraColumns(lines), [lines]);
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }} data-testid="ch6-bill-lines">
        <thead>
          <tr>
            <th style={CELL_STYLE}>#</th>
            <th style={CELL_STYLE}>Flag</th>
            <th style={CELL_STYLE}>Qty</th>
            <th style={CELL_STYLE}>Rate</th>
            {extraColumns.map((col) => (
              <th key={col} style={CELL_STYLE} data-testid="ch6-extra-col">
                {col}
              </th>
            ))}
            <th style={CELL_STYLE}>Manual check</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const extra = asRecord(line['extra_fields_json']);
            const flag = line['flag_code'];
            return (
              <tr key={asString(line['id'])}>
                <td style={CELL_STYLE}>{asNumber(line['line_no'])}</td>
                <td style={CELL_STYLE}>
                  {typeof flag === 'number' ? (CH6_LINE_FLAG_LABEL[flag] ?? String(flag)) : '—'}
                </td>
                <td style={CELL_STYLE}>{asString(line['billed_qty'], '—')}</td>
                <td style={CELL_STYLE}>{formatInrPaise(asNumber(line['billed_rate_paise']))}</td>
                {extraColumns.map((col) => (
                  <td key={col} style={CELL_STYLE}>
                    {formatExtraScalar(extra?.[col])}
                  </td>
                ))}
                <td style={CELL_STYLE}>
                  <input
                    type="checkbox"
                    aria-label={`Manual check line ${asNumber(line['line_no'])}`}
                    checked={asBoolean(line['manual_checked'])}
                    disabled={!editable || busy || !online}
                    onChange={() => onToggleChecked?.(line)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. Ch6FinalBillRoute (`s_ch6_final_bill`, 6.A)
// ---------------------------------------------------------------------------

interface BillsData {
  readonly bills: readonly Record<string, unknown>[];
  readonly features?: Record<string, unknown>;
}

function buildBillLines(
  preview: ParsedDocumentPreview,
  manualRows: readonly unknown[] | undefined,
): Array<Record<string, unknown>> {
  const source: Record<string, unknown>[] = [
    ...(preview.rows as unknown as Record<string, unknown>[]),
    ...asArray<Record<string, unknown>>(manualRows),
  ];
  const lines: Array<Record<string, unknown>> = [];
  for (const row of source) {
    const description = asString(row['description']).trim();
    const unit = asString(row['unit']).trim();
    const qtyRaw = row['billed_qty'] ?? row['qty'];
    const billedQty = typeof qtyRaw === 'number' ? String(qtyRaw) : asString(qtyRaw).trim();
    const rate = asNumber(row['billed_rate_paise'], -1);
    if (!description || !unit || !/^\d{1,9}(\.\d{1,3})?$/.test(billedQty) || rate < 0) continue;
    const jmrRaw = row['jmr_qty'];
    const jmrQty = typeof jmrRaw === 'number' ? String(jmrRaw) : asString(jmrRaw).trim();
    const extra = asRecord(row['extra_fields_json']) ?? asRecord(row['extra_fields']);
    lines.push({
      description,
      unit,
      billed_qty: billedQty,
      billed_rate_paise: rate,
      ...(/^\d{1,9}(\.\d{1,3})?$/.test(jmrQty) ? { jmr_qty: jmrQty } : {}),
      ...(extra ? { extra_fields: extra } : {}),
    });
  }
  return lines;
}

export function Ch6FinalBillRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading, commercialAllowed } = useCh6Route();
  const read = useCh6Read<BillsData>(
    storePath(storeId, 'final-bills', commercialAllowed),
    ['final_bill', 'final_bill_line', 'task', 'store'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [billNo, setBillNo] = React.useState<string>('');
  const [billFileId, setBillFileId] = React.useState<string | null>(null);
  const [jmrFileId, setJmrFileId] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [filename, setFilename] = React.useState<string>('');
  const [parseError, setParseError] = React.useState<unknown>(null);
  const [confirmError, setConfirmError] = React.useState<unknown>(null);

  const bills = read.data?.bills ?? [];
  const canUpload = hasAllowedAction(me, 'ch6.bill.upload');
  const canConfirm = hasAllowedAction(me, 'ch6.bill.confirm_parse');
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && bills.length === 0);

  const handleBillFile = async (file: File): Promise<void> => {
    if (!online || !storeId) return;
    setParseError(null);
    setConfirmError(null);
    setFilename(file.name);
    try {
      const done = await uploadFileThreeStep(
        file,
        {
          store_id: storeId,
          artifact_kind_code: CH6_ARTIFACT_KIND.FINAL_BILL,
          capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
        },
        {
          parse: { document_kind_code: CH6_ARTIFACT_KIND.FINAL_BILL } as Record<string, unknown> as {
            document_kind_code: number;
          },
        },
      );
      setBillFileId(done.file_id);
      setPreview(coerceParsedPreview(done.parsed_document, done.file_id, 9321, 'Vendor final bill'));
    } catch (err) {
      setParseError(err);
    }
  };

  const handleJmrFile = async (file: File): Promise<void> => {
    if (!online || !storeId) return;
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH6_ARTIFACT_KIND.SIGNED_JMR,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setJmrFileId(done.file_id);
    } catch (err) {
      actions.fail(err);
    }
  };

  const handleConfirm = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online || !storeId || !preview || !billFileId) return;
    setConfirmError(null);
    const lines = buildBillLines(preview, payload.manual_rows);
    if (billNo.trim().length === 0 || lines.length === 0) {
      setConfirmError(new Error('Enter the vendor bill number and keep at least one complete line.'));
      return;
    }
    const ok = await actions.run(async () => {
      await confirmParsedDocument(payload.parsed_document_id, {
        expected_version: payload.expected_version,
        store_id: storeId,
        manual_rows: payload.manual_rows,
        extra_columns: payload.extra_columns,
      });
      await apiPost(`/stores/${encodeURIComponent(storeId)}/ch6/final-bills`, {
        bill_no: billNo.trim(),
        bill_file_id: billFileId,
        ...(jmrFileId ? { jmr_file_id: jmrFileId } : {}),
        lines,
      });
    }, 'Final bill confirmed (6001). PM check starts next.');
    if (ok) {
      setPreview(null);
      setBillFileId(null);
      setJmrFileId(null);
      setBillNo('');
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load final bills.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;
  const uploadDisabled = !online || actions.busy || !canUpload;

  return (
    <Ch6Frame
      screenId="s_ch6_final_bill"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Confirming the final bill"
      me={me}
      authLoading={authLoading}
      commercial
      board={
        isDesktop ? (
          <Ch6FinalBillDesk {...Ch6FinalBillDeskFixtureProps} state={state} />
        ) : (
          <Ch6FinalBill {...Ch6FinalBillFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />
      <AiPausedBanner
        error={parseError ?? actions.error}
        aiBudgetPaused={preview?.ai_budget_paused === true}
        parsedDocumentId={preview?.parsed_document_id ?? null}
      />

      {commercialAllowed ? (
        <>
          <section style={CARD_STYLE} aria-label="Upload final bill and JMR" data-testid="ch6-final-bill-upload">
            <strong style={{ color: 'var(--text-heading)' }}>Upload final bill (9321) and signed JMR (9322)</strong>
            <div style={ROW_STYLE}>
              <input
                type="text"
                aria-label="Vendor bill number"
                placeholder="Vendor bill number"
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
                style={INPUT_STYLE}
                disabled={uploadDisabled}
              />
              <label style={{ fontSize: 'var(--ft-2)' }}>
                Bill (.xlsx, .xls, .csv, PDF, image){' '}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  disabled={uploadDisabled}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleBillFile(file);
                  }}
                />
              </label>
              <label style={{ fontSize: 'var(--ft-2)' }}>
                Signed JMR{' '}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  disabled={uploadDisabled}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleJmrFile(file);
                  }}
                />
              </label>
              {jmrFileId ? <span style={MUTED_TEXT}>JMR attached.</span> : null}
              <OnlineOnlyHint online={online} />
            </div>
          </section>

          {preview || parseError || confirmError ? (
            <ParseReviewPane
              preview={preview}
              sourceFilename={filename}
              parseError={parseError}
              confirmError={confirmError}
              isOffline={!online || !canConfirm}
              isConfirming={actions.busy}
              requireSaveMeta={false}
              onConfirm={handleConfirm}
            />
          ) : null}

          <section style={CARD_STYLE} aria-label="Final bills">
            <strong style={{ color: 'var(--text-heading)' }}>Final bills ({bills.length})</strong>
            {bills.length === 0 ? (
              <p style={MUTED_TEXT}>
                No final bill yet. It opens after construction ends and snags are closed (6.A).
              </p>
            ) : (
              bills.map((bill) => (
                <div key={asString(bill['id'])} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                  <BillSummary bill={bill} />
                  <BillLinesTable
                    lines={asArray<Record<string, unknown>>(bill['lines'])}
                    editable={false}
                    busy={actions.busy}
                    online={online}
                  />
                  {asNumber(bill['status_code']) === CH6_BILL_STATUS.RETURNED ? (
                    <p style={{ ...MUTED_TEXT, color: 'var(--text-accent)' }}>
                      Returned (6003). Upload a corrected bill to resubmit.
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </section>
        </>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 2. Ch6BillCheckRoute (`s_ch6_bill_check`, 6.B / 6.C / 6.D)
// ---------------------------------------------------------------------------

export function Ch6BillCheckRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading, commercialAllowed } = useCh6Route();
  const read = useCh6Read<BillsData>(
    storePath(storeId, 'final-bills', commercialAllowed),
    ['final_bill', 'final_bill_line', 'approval_turn', 'task', 'store'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [returnNote, setReturnNote] = React.useState<string>('');

  const bills = read.data?.bills ?? [];
  const aiCheckOn = read.data?.features?.['FEATURE_CH6_AI_BILL_CHECK_R2'] === true;
  const canRatify = hasAllowedAction(me, 'ch6.bill.ratify_send');
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && bills.length === 0);
  const base = storeId ? `/stores/${encodeURIComponent(storeId)}/ch6/final-bills` : '';

  const transition = (bill: Record<string, unknown>, toCode: number, label: string): void => {
    void actions.run(
      () =>
        apiPost(`${base}/${encodeURIComponent(asString(bill['id']))}/transitions`, {
          to_code: toCode,
          expected_version: asNumber(bill['version'], 1),
          ...(toCode === CH6_BILL_STATUS.RETURNED ? { payload: { return_note: returnNote.trim() } } : {}),
        }),
      label,
    );
  };

  const toggleChecked = (bill: Record<string, unknown>, line: Record<string, unknown>): void => {
    void actions.run(
      () =>
        apiPatch(`${base}/${encodeURIComponent(asString(bill['id']))}/lines/${encodeURIComponent(asString(line['id']))}`, {
          expected_version: asNumber(line['version'], 1),
          manual_checked: !asBoolean(line['manual_checked']),
        }),
      'Manual check saved.',
    );
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load the bill check.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_bill_check"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Ratifying or returning the final bill"
      me={me}
      authLoading={authLoading}
      commercial
      board={
        isDesktop ? (
          <Ch6BillCheckDesk {...Ch6BillCheckDeskFixtureProps} state={state} />
        ) : (
          <Ch6BillCheck {...Ch6BillCheckFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {commercialAllowed ? (
        <section style={CARD_STYLE} aria-label="Bill check and ratification">
          <strong style={{ color: 'var(--text-heading)' }}>Bill check ({bills.length})</strong>
          {bills.length === 0 ? <p style={MUTED_TEXT}>Opens after the vendor confirms a final bill (6.A).</p> : null}
          {bills.map((bill) => {
            const status = asNumber(bill['status_code']);
            const overPo = asBoolean(bill['is_over_po']);
            const open = status === CH6_BILL_STATUS.UPLOADED || status === CH6_BILL_STATUS.CHECKING;
            const disabled = !online || actions.busy || !canRatify;
            return (
              <div key={asString(bill['id'])} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <BillSummary bill={bill} />
                <BillLinesTable
                  lines={asArray<Record<string, unknown>>(bill['lines'])}
                  editable={open && canRatify}
                  busy={actions.busy}
                  online={online}
                  onToggleChecked={(line) => toggleChecked(bill, line)}
                />
                <div style={ROW_STYLE}>
                  {open && aiCheckOn ? (
                    <button
                      type="button"
                      disabled={disabled}
                      style={SECONDARY_BTN_STYLE(disabled)}
                      onClick={() =>
                        void actions.run(
                          () => apiPost(`${base}/${encodeURIComponent(asString(bill['id']))}/ai-check`, {}),
                          'AI bill check queued (6.B, Release 2).',
                        )
                      }
                    >
                      Run AI bill check (6.B)
                    </button>
                  ) : null}
                  {open ? (
                    <>
                      <input
                        type="text"
                        aria-label="Return points"
                        placeholder="Points to fix before return"
                        value={returnNote}
                        onChange={(e) => setReturnNote(e.target.value)}
                        style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                      />
                      <button
                        type="button"
                        disabled={disabled || returnNote.trim().length === 0}
                        style={SECONDARY_BTN_STYLE(disabled || returnNote.trim().length === 0)}
                        onClick={() => transition(bill, CH6_BILL_STATUS.RETURNED, 'Bill returned to vendor (6003).')}
                      >
                        Return bill (6003)
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        style={PRIMARY_BTN_STYLE(disabled)}
                        onClick={() =>
                          transition(
                            bill,
                            overPo ? CH6_BILL_STATUS.AWAITING_OVER_PO : CH6_BILL_STATUS.RATIFIED,
                            overPo ? 'Sent for over-PO approval (6004).' : 'Bill ratified (6005).',
                          )
                        }
                      >
                        {overPo ? 'Send for over-PO approval (6004)' : 'Ratify bill (6005)'}
                      </button>
                    </>
                  ) : null}
                  {status === CH6_BILL_STATUS.RATIFIED ? (
                    <button
                      type="button"
                      disabled={disabled}
                      style={PRIMARY_BTN_STYLE(disabled)}
                      onClick={() =>
                        transition(bill, CH6_BILL_STATUS.PASSED_TO_FINANCE, 'Passed to Finance tracker (6006).')
                      }
                    >
                      Pass to Finance (6006)
                    </button>
                  ) : null}
                  <OnlineOnlyHint online={online} />
                </div>
              </div>
            );
          })}
        </section>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 3. Ch6OverPoApprovalRoute (`s_ch6_over_po_approval`, 6.G)
// ---------------------------------------------------------------------------

export function Ch6OverPoApprovalRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading, commercialAllowed } = useCh6Route();
  const read = useCh6Read<BillsData>(
    storePath(storeId, 'over-po', commercialAllowed),
    ['final_bill', 'approval_cycle', 'approval_turn', 'task'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [pointText, setPointText] = React.useState<string>('');

  const bills = read.data?.bills ?? [];
  const canDecide = hasAllowedAction(me, 'ch6.over_po.decide');
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && bills.length === 0);

  const decide = (bill: Record<string, unknown>, decision: 'approve' | 'return'): void => {
    if (!storeId) return;
    void actions.run(
      () =>
        apiPost(
          `/stores/${encodeURIComponent(storeId)}/ch6/over-po/${encodeURIComponent(asString(bill['id']))}/decisions`,
          {
            decision,
            expected_version: asNumber(bill['version'], 1),
            ...(decision === 'return' ? { point_text: pointText.trim() } : {}),
          },
        ),
      decision === 'approve' ? 'Over-PO bill approved (1102).' : 'Over-PO bill returned for revision (1103).',
    );
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load over-PO approvals.')
    : actions.error
      ? describeError(actions.error, 'Could not record this decision.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_over_po_approval"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Recording an over-PO decision"
      me={me}
      authLoading={authLoading}
      commercial
      board={
        isDesktop ? (
          <Ch6OverPoApprovalDesk {...Ch6OverPoApprovalDeskFixtureProps} state={state} />
        ) : (
          <Ch6OverPoApproval {...Ch6OverPoApprovalFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {commercialAllowed ? (
        <section style={CARD_STYLE} aria-label="Over-PO final bills">
          <strong style={{ color: 'var(--text-heading)' }}>Over-PO final bills ({bills.length})</strong>
          {bills.length === 0 ? <p style={MUTED_TEXT}>No final bill is over its PO.</p> : null}
          {bills.map((bill) => {
            const awaiting = asNumber(bill['status_code']) === CH6_BILL_STATUS.AWAITING_OVER_PO;
            const disabled = !online || actions.busy || !canDecide || !awaiting;
            return (
              <div key={asString(bill['id'])} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <BillSummary bill={bill} />
                <span style={MUTED_TEXT}>PO base {formatInrPaise(asNumber(bill['po_base_paise']))}</span>
                <div style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                  {asArray<Record<string, unknown>>(bill['turns']).map((turn) => (
                    <span
                      key={`${asNumber(turn['cycle_no'])}-${asNumber(turn['approver_role_code'])}`}
                      style={{ border: '1px solid var(--border-subtle)', borderRadius: '4px', padding: '1px 6px' }}
                    >
                      Cycle {asNumber(turn['cycle_no'])} · role {asNumber(turn['approver_role_code'])} · status{' '}
                      {asNumber(turn['status_code'])}
                    </span>
                  ))}
                </div>
                <BillLinesTable
                  lines={asArray<Record<string, unknown>>(bill['lines'])}
                  editable={false}
                  busy={actions.busy}
                  online={online}
                />
                {awaiting ? (
                  <div style={ROW_STYLE}>
                    <input
                      type="text"
                      aria-label="Return point"
                      placeholder="Point to fix (required to return)"
                      value={pointText}
                      onChange={(e) => setPointText(e.target.value)}
                      style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
                    />
                    <button
                      type="button"
                      disabled={disabled || pointText.trim().length === 0}
                      style={SECONDARY_BTN_STYLE(disabled || pointText.trim().length === 0)}
                      onClick={() => decide(bill, 'return')}
                    >
                      Request revision (1103)
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      style={PRIMARY_BTN_STYLE(disabled)}
                      onClick={() => decide(bill, 'approve')}
                    >
                      Approve over-PO (1102)
                    </button>
                    <OnlineOnlyHint online={online} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 4. Ch6PaymentRoute (`s_ch6_payment`, 6.E)
// ---------------------------------------------------------------------------

export function Ch6PaymentRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading, commercialAllowed } = useCh6Route();
  const payments = useCh6Read<{ payments: readonly Record<string, unknown>[] }>(
    storePath(storeId, 'payments', commercialAllowed),
    ['payment_record', 'final_bill', 'finance_tracker_handoff'],
    storeId,
  );
  const billsRead = useCh6Read<BillsData>(
    storePath(storeId, 'final-bills', commercialAllowed),
    ['final_bill', 'finance_tracker_handoff'],
    storeId,
  );
  const reloadAll = React.useCallback(() => {
    payments.reload();
    billsRead.reload();
  }, [payments, billsRead]);
  const actions = useCh6Actions(online, reloadAll);
  const [billId, setBillId] = React.useState<string>('');
  const [amount, setAmount] = React.useState<string>('');
  const [utr, setUtr] = React.useState<string>('');
  const [paidOn, setPaidOn] = React.useState<string>('');

  const rows = payments.data?.payments ?? [];
  const payable = (billsRead.data?.bills ?? []).filter((b) => {
    const s = asNumber(b['status_code']);
    return s === CH6_BILL_STATUS.PASSED_TO_FINANCE || s === CH6_BILL_STATUS.PAID;
  });
  const canRecord = hasAllowedAction(me, 'ch6.payment.record');
  const loadError = payments.error ?? billsRead.error;
  const state = deriveBoardState(online, loadError ?? actions.error, payments.data !== null && rows.length === 0 && payable.length === 0);
  const amountPaise = parseRupeesToPaise(amount);
  const selectedBill = payable.find((b) => asString(b['id']) === billId) ?? null;
  const formInvalid =
    !selectedBill || amountPaise === null || amountPaise <= 0 || utr.trim().length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(paidOn);

  const record = (evt: React.FormEvent): void => {
    evt.preventDefault();
    if (!storeId || formInvalid || !selectedBill || amountPaise === null) return;
    void actions.run(
      () =>
        apiPost(`/stores/${encodeURIComponent(storeId)}/ch6/payments`, {
          final_bill_id: billId,
          amount_paise: amountPaise,
          utr_ref: utr.trim(),
          paid_on: paidOn,
          expected_version: asNumber(selectedBill['version'], 1),
        }),
      'Payment recorded from the Finance tracker (read-only status, no payment date promise).',
    ).then((ok) => {
      if (ok) {
        setAmount('');
        setUtr('');
      }
    });
  };

  const errorText = loadError
    ? describeError(loadError, 'Could not load payments.')
    : actions.error
      ? describeError(actions.error, 'Could not record the payment.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_payment"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Recording a payment"
      me={me}
      authLoading={authLoading}
      commercial
      board={
        isDesktop ? (
          <Ch6PaymentDesk {...Ch6PaymentDeskFixtureProps} state={state} />
        ) : (
          <Ch6Payment {...Ch6PaymentFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={reloadAll} />
      <ActionNotice message={actions.message} />

      {commercialAllowed ? (
        <>
          <section style={CARD_STYLE} aria-label="Synced payments">
            <strong style={{ color: 'var(--text-heading)' }}>Payments ({rows.length})</strong>
            <p style={MUTED_TEXT}>
              Tvastar reflects Finance status and bank UTR read-only and never shows an expected payment date (DM-W431).
            </p>
            {rows.length === 0 ? <p style={MUTED_TEXT}>No payment recorded yet.</p> : null}
            {rows.map((row) => (
              <div key={asString(row['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                <strong>Payment #{asString(row['id'])}</strong>
                <span>Bill #{asString(row['final_bill_id'], '—')}</span>
                <span>{formatInrPaise(asNumber(row['amount_paise']))}</span>
              </div>
            ))}
          </section>

          {canRecord ? (
            <form onSubmit={record} style={CARD_STYLE} aria-label="Record payment" data-testid="ch6-payment-form">
              <strong style={{ color: 'var(--text-heading)' }}>Record payment (Finance, 6007)</strong>
              <div style={ROW_STYLE}>
                <select aria-label="Final bill" value={billId} onChange={(e) => setBillId(e.target.value)} style={INPUT_STYLE}>
                  <option value="">Choose bill</option>
                  {payable.map((b) => (
                    <option key={asString(b['id'])} value={asString(b['id'])}>
                      Bill #{asString(b['id'])} — due {formatInrPaise(asNumber(b['due_now_paise']))}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Amount in rupees"
                  placeholder="Amount (₹)"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input
                  type="text"
                  aria-label="Bank UTR"
                  placeholder="Bank UTR"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  style={INPUT_STYLE}
                />
                <input type="date" aria-label="Paid on" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} style={INPUT_STYLE} />
                <button
                  type="submit"
                  disabled={!online || actions.busy || formInvalid}
                  style={PRIMARY_BTN_STYLE(!online || actions.busy || formInvalid)}
                >
                  Record payment
                </button>
                <OnlineOnlyHint online={online} />
              </div>
            </form>
          ) : null}
        </>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 5. Ch6NdcRoute (`s_ch6_ndc`, 6.F) — post-Paid gate (`DM-W450`)
// ---------------------------------------------------------------------------

export function Ch6NdcRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading } = useCh6Route();
  const read = useCh6Read<{ ndc: readonly Record<string, unknown>[] }>(
    storePath(storeId, 'ndc'),
    ['ndc_record', 'final_bill', 'task'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [signedOn, setSignedOn] = React.useState<string>('');
  const [signedFileId, setSignedFileId] = React.useState<string | null>(null);

  const rows = read.data?.ndc ?? [];
  const canUpload = hasAllowedAction(me, 'ch6.ndc.upload');
  const gateBlocked = actions.guardKey === 'ndc_requires_finance_paid';
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && rows.length === 0);

  const handleFile = async (file: File): Promise<void> => {
    if (!online || !storeId) return;
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: storeId,
        artifact_kind_code: CH6_ARTIFACT_KIND.SIGNED_NDC,
        capture_source_code: CAPTURE_SOURCE.UPLOADED_FILE,
      });
      setSignedFileId(done.file_id);
    } catch (err) {
      actions.fail(err);
    }
  };

  const submit = (): void => {
    if (!storeId || !signedFileId || !/^\d{4}-\d{2}-\d{2}$/.test(signedOn)) return;
    void actions.run(
      () =>
        apiPost(`/stores/${encodeURIComponent(storeId)}/ch6/ndc`, {
          signed_file_id: signedFileId,
          signed_on: signedOn,
        }),
      'Signed No Due Certificate uploaded.',
    ).then((ok) => {
      if (ok) setSignedFileId(null);
    });
  };

  const verify = (row: Record<string, unknown>): void => {
    if (!storeId) return;
    void actions.run(
      () =>
        apiPost(`/stores/${encodeURIComponent(storeId)}/ch6/ndc/${encodeURIComponent(asString(row['id']))}/verify`, {
          expected_version: asNumber(row['version'], 1),
        }),
      'No Due Certificate verified (6008).',
    );
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load the No Due Certificate.')
    : actions.error && !gateBlocked
      ? describeError(actions.error, 'Could not record this action.')
      : null;
  const uploadDisabled = !online || actions.busy || !canUpload;

  return (
    <Ch6Frame
      screenId="s_ch6_ndc"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Verifying the No Due Certificate"
      me={me}
      authLoading={authLoading}
      commercial={true}
      board={
        isDesktop ? (
          <Ch6NdcDesk {...Ch6NdcDeskFixtureProps} state={state} />
        ) : (
          <Ch6Ndc {...Ch6NdcFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      <section style={CARD_STYLE} aria-label="No Due Certificate gate" data-testid="ch6-ndc-gate">
        <strong style={{ color: gateBlocked ? 'var(--text-danger)' : 'var(--text-heading)' }}>
          {gateBlocked ? 'Blocked: Finance has not recorded Paid yet.' : 'Post-Paid gate (DM-W450)'}
        </strong>
        <p style={MUTED_TEXT}>{CH6_NDC_GATE_NOTICE}</p>
      </section>

      <section style={CARD_STYLE} aria-label="No Due Certificates">
        <strong style={{ color: 'var(--text-heading)' }}>No Due Certificates ({rows.length})</strong>
        {rows.length === 0 ? <p style={MUTED_TEXT}>No signed certificate uploaded yet.</p> : null}
        {rows.map((row) => {
          const verified = asNullableString(row['verified_at']);
          const disabled = !online || actions.busy || verified !== null || !canUpload;
          return (
            <div key={asString(row['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
              <strong>NDC #{asString(row['id'])}</strong>
              <span>PO #{asString(row['uploaded_po_id'], '—')}</span>
              <span>{verified ? `Verified ${verified}` : 'Awaiting verification'}</span>
              {!verified ? (
                <button type="button" disabled={disabled} style={PRIMARY_BTN_STYLE(disabled)} onClick={() => verify(row)}>
                  Verify NDC (6008)
                </button>
              ) : null}
            </div>
          );
        })}
      </section>

      {canUpload ? (
        <section style={CARD_STYLE} aria-label="Upload signed No Due Certificate">
          <strong style={{ color: 'var(--text-heading)' }}>Upload signed No Due Certificate (9328)</strong>
          <div style={ROW_STYLE}>
            <input
              type="file"
              accept=".pdf,image/*"
              disabled={uploadDisabled}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <input type="date" aria-label="Signed on" value={signedOn} onChange={(e) => setSignedOn(e.target.value)} style={INPUT_STYLE} />
            <button
              type="button"
              disabled={uploadDisabled || !signedFileId || !/^\d{4}-\d{2}-\d{2}$/.test(signedOn)}
              style={PRIMARY_BTN_STYLE(uploadDisabled || !signedFileId || !/^\d{4}-\d{2}-\d{2}$/.test(signedOn))}
              onClick={submit}
            >
              Submit certificate
            </button>
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 6. Ch6RetentionRoute (`s_ch6_retention`, 6.K)
// ---------------------------------------------------------------------------

function retentionLabel(code: number): string {
  switch (code) {
    case CH6_RETENTION_STATUS.HELD:
      return 'Held';
    case CH6_RETENTION_STATUS.DUE:
      return 'Due for release';
    case CH6_RETENTION_STATUS.DEFECT_HOLD:
      return 'Defect hold';
    case CH6_RETENTION_STATUS.RELEASED:
      return 'Released';
    default:
      return 'Unknown';
  }
}

export function Ch6RetentionRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading, commercialAllowed } = useCh6Route();
  const read = useCh6Read<{ retentions: readonly Record<string, unknown>[] }>(
    storePath(storeId, 'retentions', commercialAllowed),
    ['retention_record', 'final_bill', 'task'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [holdReason, setHoldReason] = React.useState<string>('');
  const [utr, setUtr] = React.useState<string>('');
  const [paidOn, setPaidOn] = React.useState<string>('');

  const rows = read.data?.retentions ?? [];
  const canRelease = hasAllowedAction(me, 'ch6.ret.release');
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && rows.length === 0);

  const act = (row: Record<string, unknown>, verb: 'hold' | 'lift' | 'release', label: string): void => {
    if (!storeId) return;
    const paise = verb === 'release' ? asNumber(row['held_amount_paise']) : 0;
    void actions.run(
      () =>
        apiPost(
          `/stores/${encodeURIComponent(storeId)}/ch6/retentions/${encodeURIComponent(asString(row['id']))}/${verb}`,
          {
            expected_version: asNumber(row['version'], 1),
            ...(verb === 'hold' ? { hold_reason: holdReason.trim() } : {}),
            ...(verb === 'release' ? { utr_ref: utr.trim(), paid_on: paidOn, amount_paise: paise } : {}),
          },
        ),
      label,
    );
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load retention.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_retention"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Releasing retention"
      me={me}
      authLoading={authLoading}
      commercial
      board={
        isDesktop ? (
          <Ch6RetentionDesk {...Ch6RetentionDeskFixtureProps} state={state} />
        ) : (
          <Ch6Retention {...Ch6RetentionFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {commercialAllowed ? (
        <section style={CARD_STYLE} aria-label="Retention tracker">
          <strong style={{ color: 'var(--text-heading)' }}>Retention ({rows.length})</strong>
          <p style={MUTED_TEXT}>Retention never blocks Paid, NDC, or closure (DM-W450).</p>
          {rows.length === 0 ? <p style={MUTED_TEXT}>No retention is held for this store.</p> : null}
          {rows.map((row) => {
            const status = asNumber(row['status_code']);
            const disabled = !online || actions.busy || !canRelease;
            const releaseInvalid = utr.trim().length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(paidOn);
            return (
              <div key={asString(row['id'])} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <div style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                  <strong>Retention #{asString(row['id'])}</strong>
                  <span>Bill #{asString(row['final_bill_id'])}</span>
                  <span>
                    {retentionLabel(status)} ({status})
                  </span>
                  <strong>{formatInrPaise(asNumber(row['held_amount_paise']))}</strong>
                </div>
                {status !== CH6_RETENTION_STATUS.RELEASED ? (
                  <div style={ROW_STYLE}>
                    {status === CH6_RETENTION_STATUS.DEFECT_HOLD ? (
                      <button
                        type="button"
                        disabled={disabled}
                        style={SECONDARY_BTN_STYLE(disabled)}
                        onClick={() => act(row, 'lift', 'Defect hold lifted (6302).')}
                      >
                        Lift defect hold
                      </button>
                    ) : (
                      <>
                        <input
                          type="text"
                          aria-label="Hold reason"
                          placeholder="Defect hold reason"
                          value={holdReason}
                          onChange={(e) => setHoldReason(e.target.value)}
                          style={INPUT_STYLE}
                        />
                        <button
                          type="button"
                          disabled={disabled || holdReason.trim().length === 0}
                          style={SECONDARY_BTN_STYLE(disabled || holdReason.trim().length === 0)}
                          onClick={() => act(row, 'hold', 'Defect hold placed (6303).')}
                        >
                          Place defect hold
                        </button>
                        <input type="text" aria-label="Release UTR" placeholder="Bank UTR" value={utr} onChange={(e) => setUtr(e.target.value)} style={INPUT_STYLE} />
                        <input type="date" aria-label="Released on" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} style={INPUT_STYLE} />
                        <button
                          type="button"
                          disabled={disabled || releaseInvalid}
                          style={PRIMARY_BTN_STYLE(disabled || releaseInvalid)}
                          onClick={() => act(row, 'release', 'Retention released (6304).')}
                        >
                          Release retention (6304)
                        </button>
                      </>
                    )}
                    <OnlineOnlyHint online={online} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 7. Ch6HandoverDocRoute (`s_ch6_handover_doc`, 6.H / 6.I) — 3-day clock, zero Day-7 transfer (`DM-W434`)
// ---------------------------------------------------------------------------

function handoverLabel(code: number): string {
  switch (code) {
    case CH6_HANDOVER_STATUS.DRAFT:
      return 'Draft (PM)';
    case CH6_HANDOVER_STATUS.SUBMITTED:
      return 'Submitted (City FM to sign)';
    case CH6_HANDOVER_STATUS.SIGNED:
      return 'Signed by City FM';
    case CH6_HANDOVER_STATUS.RETIRED_AUTO_TRANSFER:
      return 'Retired code 6104';
    default:
      return 'Unknown';
  }
}

export function Ch6HandoverDocRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading } = useCh6Route();
  const read = useCh6Read<Record<string, unknown>>(
    storePath(storeId, 'handover'),
    ['handover_document', 'handover_supplier_slot', 'task', 'store'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [returnNote, setReturnNote] = React.useState<string>('');
  const [emptyRegister, setEmptyRegister] = React.useState<boolean>(false);

  const noDossier = isApiClientError(read.error) && read.error.code === 'NOT_FOUND';
  const loadError = noDossier ? null : read.error;
  const doc = read.data;
  const status = asNumber(doc?.['status_code']);
  const version = asNumber(doc?.['version'], 1);
  const dueAt = asNullableString(doc?.['signoff_due_at']);
  const daysLeft = status === CH6_HANDOVER_STATUS.SUBMITTED ? daysUntil(dueAt) : null;
  const slots = asArray<Record<string, unknown>>(doc?.['slots']);
  const snapshot = asRecord(doc?.['po_snapshot']);
  const snapshotRows = asArray<Record<string, unknown>>(snapshot?.['po_summary_snapshot_json']);
  const state = deriveBoardState(online, loadError ?? actions.error, noDossier);
  const base = storeId ? `/stores/${encodeURIComponent(storeId)}/ch6/handover` : '';

  const canPmSubmit = hasAllowedAction(me, 'ch6.hdoc.pm_submit');
  const canFmSign = hasAllowedAction(me, 'ch6.hdoc.fm_sign');
  const disabledBase = !online || actions.busy;

  const open = (): void => {
    void actions.run(() => apiPost(base, {}), 'Handover dossier opened (6101).');
  };
  const transition = (toCode: number, label: string, payload?: Record<string, unknown>): void => {
    void actions.run(
      () =>
        apiPost(`${base}/${encodeURIComponent(asString(doc?.['id']))}/transitions`, {
          to_code: toCode,
          expected_version: version,
          ...(payload ? { payload } : {}),
        }),
      label,
    );
  };

  const errorText = loadError
    ? describeError(loadError, 'Could not load the handover document.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_handover_doc"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Submitting or signing the handover document"
      me={me}
      authLoading={authLoading}
      commercial={false}
      board={
        isDesktop ? (
          <Ch6HandoverDocDesk {...Ch6HandoverDocDeskFixtureProps} state={state} />
        ) : (
          <Ch6HandoverDoc {...Ch6HandoverDocFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      <section style={CARD_STYLE} aria-label="Handover sign-off clock" data-testid="ch6-handover-clock">
        <strong style={{ color: 'var(--text-heading)' }}>City FM 3-day sign-off clock (DM-W434)</strong>
        <p style={MUTED_TEXT}>{CH6_HANDOVER_CLOCK_NOTICE}</p>
        {status === CH6_HANDOVER_STATUS.SUBMITTED && dueAt ? (
          <div
            style={{
              ...ROW_STYLE,
              fontSize: 'var(--ft-3)',
              color: daysLeft !== null && daysLeft < 0 ? 'var(--text-danger)' : 'var(--text-heading)',
            }}
          >
            <span>Sign-off due {dueAt}</span>
            {daysLeft !== null ? (
              <strong>
                {daysLeft < 0
                  ? `Overdue by ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? '' : 's'}; escalated to reporting manager and Central FM. Custody unchanged.`
                  : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
              </strong>
            ) : null}
          </div>
        ) : null}
        {status === CH6_HANDOVER_STATUS.RETIRED_AUTO_TRANSFER ? (
          <p role="alert" style={{ ...MUTED_TEXT, color: 'var(--text-danger)' }}>
            Status 6104 is retired and refused (RETIRED_CODE). There is no automatic transfer.
          </p>
        ) : null}
      </section>

      {noDossier ? (
        <section style={CARD_STYLE} aria-label="Open handover dossier">
          <p style={MUTED_TEXT}>No handover dossier yet. PM opens it after go-live (6.H).</p>
          <div style={ROW_STYLE}>
            <button
              type="button"
              disabled={disabledBase || !canPmSubmit}
              style={PRIMARY_BTN_STYLE(disabledBase || !canPmSubmit)}
              onClick={open}
            >
              Open handover dossier
            </button>
            <OnlineOnlyHint online={online} />
          </div>
        </section>
      ) : null}

      {doc ? (
        <section style={CARD_STYLE} aria-label="Handover dossier">
          <div style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
            <strong style={{ color: 'var(--text-heading)' }}>Dossier #{asString(doc['id'])}</strong>
            <span>
              {handoverLabel(status)} ({status})
            </span>
            <span>Custodian role {asNumber(doc['document_custodian_role_code'])}</span>
            {asNullableString(doc['technical_closed_at']) ? (
              <span style={{ color: 'var(--text-success)' }}>
                Technical closure {asString(doc['technical_closed_at'])}
              </span>
            ) : null}
          </div>

          {slots.length > 0 ? (
            <div data-testid="ch6-handover-slots" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <strong style={{ fontSize: 'var(--ft-2)' }}>Supplier slots ({slots.length})</strong>
              {slots.map((slot) => (
                <div key={asString(slot['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
                  <span>{asString(slot['label'], `Slot #${asString(slot['id'])}`)}</span>
                  <span>status {asNumber(slot['status_code'])}</span>
                  <ExtraFieldsBadges extra={asRecord(slot['extra_fields_json'])} />
                </div>
              ))}
            </div>
          ) : null}

          {snapshotRows.length > 0 ? (
            <div data-testid="ch6-handover-po-snapshot" style={{ overflowX: 'auto' }}>
              <strong style={{ fontSize: 'var(--ft-2)' }}>PO summary (frozen at PM submit, DM-W307)</strong>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  {snapshotRows.map((po, idx) => (
                    <tr key={`${asString(po['po_number'])}-${idx}`}>
                      <td style={CELL_STYLE}>{asString(po['po_number'])}</td>
                      <td style={CELL_STYLE}>{asString(po['vendor_name'])}</td>
                      <td style={CELL_STYLE}>{formatInrPaise(asNumber(po['base_amount_paise']))}</td>
                      <td style={CELL_STYLE}>Retention {asNumber(po['retention_bps'])} bp</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {status === CH6_HANDOVER_STATUS.DRAFT && canPmSubmit ? (
            <div style={ROW_STYLE}>
              <label style={{ fontSize: 'var(--ft-2)' }}>
                <input
                  type="checkbox"
                  checked={emptyRegister}
                  onChange={(e) => setEmptyRegister(e.target.checked)}
                />{' '}
                Declare empty asset register
              </label>
              <button
                type="button"
                disabled={disabledBase}
                style={PRIMARY_BTN_STYLE(disabledBase)}
                onClick={() =>
                  transition(CH6_HANDOVER_STATUS.SUBMITTED, 'Handover submitted to City FM (6102).', {
                    empty_register_declared: emptyRegister,
                  })
                }
              >
                Submit to City FM (6102)
              </button>
              <OnlineOnlyHint online={online} />
            </div>
          ) : null}

          {status === CH6_HANDOVER_STATUS.SUBMITTED && canFmSign ? (
            <div style={ROW_STYLE}>
              <input
                type="text"
                aria-label="Return note"
                placeholder="What must PM fix (required to return)"
                value={returnNote}
                onChange={(e) => setReturnNote(e.target.value)}
                style={{ ...INPUT_STYLE, flex: '1 1 220px' }}
              />
              <button
                type="button"
                disabled={disabledBase || returnNote.trim().length === 0}
                style={SECONDARY_BTN_STYLE(disabledBase || returnNote.trim().length === 0)}
                onClick={() =>
                  transition(CH6_HANDOVER_STATUS.DRAFT, 'Handover returned to PM (6101).', {
                    return_note: returnNote.trim(),
                  })
                }
              >
                Return to PM (6101)
              </button>
              <button
                type="button"
                disabled={disabledBase}
                style={PRIMARY_BTN_STYLE(disabledBase)}
                onClick={() => transition(CH6_HANDOVER_STATUS.SIGNED, 'Handover signed by City FM (6103).')}
              >
                Sign handover (6103)
              </button>
              <OnlineOnlyHint online={online} />
            </div>
          ) : null}
        </section>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 8. Ch6AssetRegisterRoute (`s_ch6_asset_register`, 6.J) — immutable tags (`DM-W452`)
// ---------------------------------------------------------------------------

function assetStatusLabel(code: number): string {
  switch (code) {
    case CH6_ASSET_STATUS.ACTIVE:
      return 'Active';
    case CH6_ASSET_STATUS.TRANSFERRED:
      return 'Transferred';
    case CH6_ASSET_STATUS.DISPOSED:
      return 'Disposed';
    default:
      return 'Unknown';
  }
}

function categoryLabel(code: number): string {
  return CH6_ASSET_CATEGORY_OPTIONS.find((c) => c.code === code)?.label ?? String(code);
}

function AssetTag({ tag }: { readonly tag: string }): React.ReactElement {
  return (
    <code
      data-testid="ch6-asset-tag"
      title="Immutable asset ID (DM-W452)"
      style={{ fontWeight: 700, color: 'var(--text-heading)' }}
    >
      {tag}
    </code>
  );
}

export function Ch6AssetRegisterRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading } = useCh6Route();
  const read = useCh6Read<{ assets: readonly Record<string, unknown>[] }>(
    storePath(storeId, 'assets'),
    ['asset', 'asset_change_request', 'asset_verification_round', 'asset_verification_scan'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [category, setCategory] = React.useState<number>(CH6_ASSET_CATEGORY_OPTIONS[0]?.code ?? 9581);
  const [name, setName] = React.useState<string>('');
  const [changeReason, setChangeReason] = React.useState<string>('');
  const [roundId, setRoundId] = React.useState<string | null>(null);
  const [proofFileId, setProofFileId] = React.useState<string | null>(null);
  const [captureBusy, setCaptureBusy] = React.useState<boolean>(false);
  const [captureNote, setCaptureNote] = React.useState<string | null>(null);

  const assets = read.data?.assets ?? [];
  const canCreate = hasAllowedAction(me, 'ch6.asset.create_tag');
  const canRequestMove = hasAllowedAction(me, 'ch6.asset.req_move');
  const state = deriveBoardState(online, read.error ?? actions.error, read.data !== null && assets.length === 0);
  const base = storeId ? `/stores/${encodeURIComponent(storeId)}/ch6` : '';

  const create = (evt: React.FormEvent): void => {
    evt.preventDefault();
    if (!storeId || name.trim().length === 0) return;
    void actions.run(
      () => apiPost(`${base}/assets`, { category_code: category, name: name.trim() }),
      'Asset tag minted. It never changes or gets reused (DM-W452).',
    ).then((ok) => {
      if (ok) setName('');
    });
  };

  const requestChange = (asset: Record<string, unknown>, isTransfer: boolean): void => {
    void actions.run(
      () =>
        submitOrQueueFieldMutation('POST', `${base}/assets/${encodeURIComponent(asString(asset['id']))}/change-requests`, {
          is_transfer: isTransfer,
          reason: changeReason.trim(),
          ...(proofFileId ? { origin_proof_file_id: proofFileId } : {}),
        }, { storeId: storeId ?? undefined, screenId: 's_ch6_asset_register', label: `${isTransfer ? 'Transfer' : 'Disposal'} request ${asString(asset['asset_tag_code'])}` }),
      isTransfer ? 'Transfer requested (6202 on approval).' : 'Disposal requested (6203 on approval).',
    );
  };

  const openRound = (): void => {
    void actions.run(async () => {
      const res = await apiPost<{ id?: string }>(`${base}/verification-rounds`, {});
      const id = res.data?.id;
      if (typeof id === 'string') setRoundId(id);
    }, 'QR verification round opened.');
  };

  /** Live camera proof for transfer / write-off / disposal (`9361`). */
  const captureMoveProof = async (): Promise<void> => {
    if (!storeId || captureBusy) return;
    setCaptureBusy(true);
    setCaptureNote(null);
    try {
      const photo = await captureLiveCameraFrameViaWebRtc();
      if (!photo) return;
      const up = await uploadFileThreeStep(
        photo,
        { store_id: storeId, artifact_kind_code: 9361, capture_source_code: CAPTURE_SOURCE.CAMERA },
        {},
        { allowOfflineQueue: true, screenId: 's_ch6_asset_register', label: 'Asset move proof photo' },
      );
      setProofFileId(up.file_id);
      setCaptureNote(up.queued_offline ? 'Proof photo saved on this device; it uploads when you are back online.' : 'Proof photo captured.');
    } catch (err) {
      actions.fail(err);
    } finally {
      setCaptureBusy(false);
    }
  };

  /** Live QR scan + sighting photo (`9360`), then verification scan (queued offline). */
  const scanAndVerify = async (asset: Record<string, unknown>): Promise<void> => {
    if (!storeId || captureBusy) return;
    const assetCode = asString(asset['asset_tag_code']);
    if (!roundId) {
      setCaptureNote('Open a QR verification round first, then scan.');
      return;
    }
    setCaptureBusy(true);
    setCaptureNote(null);
    try {
      const scan = await scanQrTagViaWebRtc(assetCode);
      if (!scan) return;
      const up = await uploadFileThreeStep(
        scan.proofPhoto,
        { store_id: storeId, artifact_kind_code: 9360, capture_source_code: CAPTURE_SOURCE.CAMERA },
        {},
        { allowOfflineQueue: true, screenId: 's_ch6_asset_register', label: `QR verify ${assetCode}` },
      );
      const geoOutcome = await acquireCameraGeoOutcome();
      const res = await submitOrQueueFieldMutation(
        'POST',
        `${base}/verification-rounds/${encodeURIComponent(roundId)}/scans`,
        {
          asset_id: asString(asset['id']),
          scanned_tag_code: scan.qrPayload.trim() || assetCode,
          photo_file_id: up.file_id,
          gps_lat_e6: geoOutcome.geo?.gpsLatE6 ?? null,
          gps_lng_e6: geoOutcome.geo?.gpsLngE6 ?? null,
          gps_accuracy_m: geoOutcome.geo?.gpsAccuracyM ?? null,
        },
        { storeId, screenId: 's_ch6_asset_register', label: `QR verify ${assetCode}` },
      );
      setCaptureNote(res.queued_offline ? `QR check for ${assetCode} queued on this device; it syncs when online.` : `QR check recorded for ${assetCode}.`);
      read.reload();
    } catch (err) {
      actions.fail(err);
    } finally {
      setCaptureBusy(false);
    }
  };

  const errorText = read.error
    ? describeError(read.error, 'Could not load the asset register.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;
  const disabled = !online || actions.busy;

  return (
    <Ch6Frame
      screenId="s_ch6_asset_register"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Changing the asset register"
      me={me}
      authLoading={authLoading}
      commercial={false}
      board={
        isDesktop ? (
          <Ch6AssetRegisterDesk {...Ch6AssetRegisterDeskFixtureProps} state={state} />
        ) : (
          <Ch6AssetRegister {...Ch6AssetRegisterFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      <section style={CARD_STYLE} aria-label="Asset register" data-testid="ch6-asset-register">
        <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
          <strong style={{ color: 'var(--text-heading)' }}>Assets ({assets.length})</strong>
          {storeId ? (
            <Link
              to={'/issues/new?storeId=' + storeId}
              data-testid="ch6-report-fault"
              style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
            >
              Report fault
            </Link>
          ) : null}
          {storeId ? (
            <a
              href={`/api/v1/stores/${encodeURIComponent(storeId)}/ch6/assets/export.csv`}
              style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
            >
              Download CSV
            </a>
          ) : null}
        </div>
        <p style={MUTED_TEXT}>{CH6_ASSET_TAG_NOTICE}</p>
        <p style={MUTED_TEXT}>{CH6_MOBILE_CAPTURE_NOTICE}</p>
        {captureNote ? <p style={MUTED_TEXT} role="status" data-testid="ch6-capture-note">{captureNote}</p> : null}
        {assets.length === 0 ? <p style={MUTED_TEXT}>No assets registered yet.</p> : null}
        {assets.map((asset) => {
          const status = asNumber(asset['status_code']);
          const due = asNullableString(asset['next_qr_check_due_on']);
          return (
            <div key={asString(asset['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
              <AssetTag tag={asString(asset['asset_tag_code'])} />
              <span>{categoryLabel(asNumber(asset['category_code']))}</span>
              <span>
                {assetStatusLabel(status)} ({status})
              </span>
              <span>{due ? `Next QR check ${due}` : 'QR check not scheduled'}</span>
              {storeId && asString(asset['id']) ? (
                <Link
                  to={'/issues/new?storeId=' + storeId + (asString(asset['id']) ? '&assetId=' + asString(asset['id']) : '')}
                  data-testid="ch6-report-fault-asset"
                  style={{ color: 'var(--text-accent)', fontWeight: 700 }}
                >
                  Report fault
                </Link>
              ) : null}
              {status === CH6_ASSET_STATUS.ACTIVE && canRequestMove ? (
                <button
                  type="button"
                  data-testid="ch6-scan-qr-verify"
                  disabled={captureBusy || actions.busy || !roundId}
                  style={SECONDARY_BTN_STYLE(captureBusy || actions.busy || !roundId)}
                  onClick={() => void scanAndVerify(asset)}
                >
                  Scan QR &amp; Verify Asset
                </button>
              ) : null}
              {status === CH6_ASSET_STATUS.ACTIVE && canRequestMove ? (
                <>
                  <button
                    type="button"
                    disabled={disabled || changeReason.trim().length === 0}
                    style={SECONDARY_BTN_STYLE(disabled || changeReason.trim().length === 0)}
                    onClick={() => requestChange(asset, true)}
                  >
                    Request transfer
                  </button>
                  <button
                    type="button"
                    disabled={disabled || changeReason.trim().length === 0}
                    style={SECONDARY_BTN_STYLE(disabled || changeReason.trim().length === 0)}
                    onClick={() => requestChange(asset, false)}
                  >
                    Request disposal
                  </button>
                </>
              ) : null}
            </div>
          );
        })}
        {canRequestMove ? (
          <div style={ROW_STYLE}>
            <button
              type="button"
              data-testid="ch6-capture-move-proof"
              disabled={captureBusy}
              style={SECONDARY_BTN_STYLE(captureBusy)}
              onClick={() => void captureMoveProof()}
            >
              {proofFileId ? 'Retake proof photo (9361)' : 'Capture proof photo (9361)'}
            </button>
            {proofFileId ? <span style={MUTED_TEXT}>Proof photo attached to the next transfer or disposal request.</span> : null}
          </div>
        ) : null}
        {canRequestMove ? (
          <input
            type="text"
            aria-label="Reason for transfer or disposal"
            placeholder="Reason for transfer or disposal"
            value={changeReason}
            onChange={(e) => setChangeReason(e.target.value)}
            style={INPUT_STYLE}
          />
        ) : null}
        <div style={ROW_STYLE}>
          <button
            type="button"
            disabled={disabled || !canRequestMove}
            style={SECONDARY_BTN_STYLE(disabled || !canRequestMove)}
            onClick={openRound}
          >
            Open QR verification round
          </button>
          <OnlineOnlyHint online={online} />
        </div>
      </section>

      {canCreate ? (
        <form onSubmit={create} style={CARD_STYLE} aria-label="Add asset">
          <strong style={{ color: 'var(--text-heading)' }}>Add asset</strong>
          <div style={ROW_STYLE}>
            <select
              aria-label="Asset category"
              value={category}
              onChange={(e) => setCategory(Number(e.target.value))}
              style={INPUT_STYLE}
            >
              {CH6_ASSET_CATEGORY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.code})
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Asset name"
              placeholder="Asset name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={INPUT_STYLE}
            />
            <button
              type="submit"
              disabled={disabled || name.trim().length === 0}
              style={PRIMARY_BTN_STYLE(disabled || name.trim().length === 0)}
            >
              Mint asset tag
            </button>
          </div>
        </form>
      ) : null}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 9. Ch6CompanyRegisterRoute (`s_ch6_company_register`, 6.J, all stores)
// ---------------------------------------------------------------------------

export function Ch6CompanyRegisterRoute(): React.ReactElement {
  const { online, isDesktop, me, authLoading } = useCh6Route();
  const read = useCh6Read<{ assets: readonly Record<string, unknown>[] }>(
    '/assets',
    ['asset', 'store'],
    null,
  );
  const [query, setQuery] = React.useState<string>('');
  const assets = read.data?.assets ?? [];
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? assets.filter((a) => asString(a['asset_tag_code']).toLowerCase().includes(needle))
    : assets;
  const state = deriveBoardState(online, read.error, read.data !== null && assets.length === 0);

  return (
    <Ch6Frame
      screenId="s_ch6_company_register"
      storeId={null}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Downloading the company asset register"
      me={me}
      authLoading={authLoading}
      commercial={true}
      board={
        isDesktop ? (
          <Ch6CompanyRegisterDesk {...Ch6CompanyRegisterDeskFixtureProps} state={state} />
        ) : (
          <Ch6CompanyRegister {...Ch6CompanyRegisterFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner
        message={read.error ? describeError(read.error, 'Could not load the company asset register.') : null}
        onRetry={read.reload}
      />
      <section style={CARD_STYLE} aria-label="Company asset register" data-testid="ch6-company-register">
        <div style={{ ...ROW_STYLE, justifyContent: 'space-between' }}>
          <strong style={{ color: 'var(--text-heading)' }}>
            Company assets ({filtered.length}
            {needle ? ` of ${assets.length}` : ''})
          </strong>
          <a
            href="/api/v1/assets/export.csv"
            style={{ color: 'var(--text-accent)', fontWeight: 700, fontSize: 'var(--ft-2)' }}
          >
            Download CSV
          </a>
        </div>
        <p style={MUTED_TEXT}>{CH6_ASSET_TAG_NOTICE}</p>
        <input
          type="search"
          aria-label="Filter by asset ID"
          placeholder="Filter by asset ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={INPUT_STYLE}
        />
        {filtered.length === 0 ? <p style={MUTED_TEXT}>No assets match.</p> : null}
        {filtered.map((asset) => (
          <div key={asString(asset['id'])} style={{ ...ROW_STYLE, fontSize: 'var(--ft-2)' }}>
            <AssetTag tag={asString(asset['asset_tag_code'])} />
            <span>{categoryLabel(asNumber(asset['category_code']))}</span>
            <span>{assetStatusLabel(asNumber(asset['status_code']))}</span>
            <Link
              to={`/stores/${encodeURIComponent(asString(asset['store_id']))}/ch6/assets`}
              style={{ color: 'var(--text-accent)', fontWeight: 600 }}
            >
              Store register
            </Link>
          </div>
        ))}
      </section>
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// 10. Ch6ClosureRoute (`s_ch6_closure`, 6.M / 6.L)
// ---------------------------------------------------------------------------

function ClosureChip({
  label,
  closed,
  closedAt,
  blockedBy,
}: {
  readonly label: string;
  readonly closed: boolean;
  readonly closedAt: string | null;
  readonly blockedBy: readonly string[];
}): React.ReactElement {
  return (
    <div style={{ ...CARD_STYLE, flex: '1 1 260px' }} data-testid={`ch6-closure-${label.toLowerCase()}`}>
      <strong style={{ color: closed ? 'var(--text-success)' : 'var(--text-heading)' }}>
        {label} closure: {closed ? 'Closed' : 'Open'}
      </strong>
      {closedAt ? <span style={MUTED_TEXT}>Closed {closedAt}</span> : null}
      {blockedBy.length > 0 ? (
        <ul style={{ margin: 0, paddingLeft: '18px', fontSize: 'var(--ft-2)' }}>
          {blockedBy.map((b) => (
            <li key={b}>{b.replace(/_/g, ' ')}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Ch6ClosureRoute(): React.ReactElement {
  const { storeId, online, isDesktop, me, authLoading } = useCh6Route();
  const read = useCh6Read<Record<string, unknown>>(
    storePath(storeId, 'closure'),
    ['store', 'final_bill', 'handover_document', 'store_review', 'lesson_learnt'],
    storeId,
  );
  const actions = useCh6Actions(online, read.reload);
  const [summary, setSummary] = React.useState<string>('');
  const [lesson, setLesson] = React.useState<string>('');

  const data = read.data;
  const r3On = asRecord(data?.['features'])?.['FEATURE_CH6_STORE_REVIEW_R3'] === true;
  const state = deriveBoardState(online, read.error ?? actions.error, false);

  const saveReview = (evt: React.FormEvent): void => {
    evt.preventDefault();
    if (!storeId || summary.trim().length === 0) return;
    void actions.run(
      () =>
        apiPost(`/stores/${encodeURIComponent(storeId)}/ch6/closure/store-reviews`, {
          overall_summary: summary.trim(),
          ...(lesson.trim() ? { lesson_text: lesson.trim() } : {}),
        }),
      'Store review saved (6.L, Release 3).',
    ).then((ok) => {
      if (ok) {
        setSummary('');
        setLesson('');
      }
    });
  };

  const commercialClosed = data ? asBoolean(data['commercial_closed']) : false;
  const technicalClosed = data ? asBoolean(data['technical_closed']) : false;
  const closureLive: Record<string, unknown> = data
    ? {
        closure: data,
        answerLead: `${commercialClosed ? 'Commercial closure done' : 'Commercial closure open'}; ${technicalClosed ? 'technical closure done' : 'technical closure open'}.`,
      }
    : {};

  const errorText = read.error
    ? describeError(read.error, 'Could not load closure.')
    : actions.error
      ? describeError(actions.error, 'Could not record this action.')
      : null;

  return (
    <Ch6Frame
      screenId="s_ch6_closure"
      storeId={storeId}
      online={online}
      isDesktop={isDesktop}
      offlineContext="Completing the store review"
      me={me}
      authLoading={authLoading}
      commercial={true}
      stageData={data}
      live={closureLive}
      board={
        isDesktop ? (
          <Ch6ClosureDesk {...Ch6ClosureDeskFixtureProps} state={state} />
        ) : (
          <Ch6Closure {...Ch6ClosureFixtureProps} state={state} />
        )
      }
    >
      <ErrorBanner message={errorText} onRetry={read.reload} />
      <ActionNotice message={actions.message} />

      {data ? (
        <section style={{ ...ROW_STYLE, alignItems: 'stretch' }} aria-label="Closure status">
          <ClosureChip
            label="Commercial"
            closed={asBoolean(data['commercial_closed'])}
            closedAt={asNullableString(data['commercial_closed_at'])}
            blockedBy={asArray<string>(data['commercial_blocked_by'])}
          />
          <ClosureChip
            label="Technical"
            closed={asBoolean(data['technical_closed'])}
            closedAt={asNullableString(data['technical_closed_at'])}
            blockedBy={asArray<string>(data['technical_blocked_by'])}
          />
        </section>
      ) : null}

      <p style={MUTED_TEXT}>
        Closure never changes the store status; the store stays live for Chapter 7 upkeep. Commercial closure needs the
        post-Paid NDC (DM-W450); technical closure needs the City FM signature (DM-W434).
      </p>

      {r3On ? (
        <form onSubmit={saveReview} style={CARD_STYLE} aria-label="Store review and lessons">
          <strong style={{ color: 'var(--text-heading)' }}>Store review and lessons (6.L, Release 3)</strong>
          <textarea
            aria-label="Overall summary"
            placeholder="Overall summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            style={INPUT_STYLE}
          />
          <textarea
            aria-label="Lesson learnt"
            placeholder="Lesson learnt (optional)"
            value={lesson}
            onChange={(e) => setLesson(e.target.value)}
            rows={2}
            style={INPUT_STYLE}
          />
          <div style={ROW_STYLE}>
            <button
              type="submit"
              disabled={!online || actions.busy || summary.trim().length === 0}
              style={PRIMARY_BTN_STYLE(!online || actions.busy || summary.trim().length === 0)}
            >
              Save store review
            </button>
            <OnlineOnlyHint online={online} />
          </div>
        </form>
      ) : (
        <p style={MUTED_TEXT} data-testid="ch6-r3-disabled">
          Store review and lessons (6.L) ship in Release 3.
        </p>
      )}
    </Ch6Frame>
  );
}

// ---------------------------------------------------------------------------
// Route manifest (consumed by the parent orchestrator's router wiring)
// ---------------------------------------------------------------------------

export interface Ch6WebRouteManifestEntry {
  readonly screenId: string;
  readonly path: string;
  readonly Component: React.ComponentType;
}

export const CH6_WEB_ROUTE_MANIFEST: readonly Ch6WebRouteManifestEntry[] = [
  { screenId: 's_ch6_final_bill', path: '/stores/:storeId/ch6/final-bill', Component: Ch6FinalBillRoute },
  { screenId: 's_ch6_bill_check', path: '/stores/:storeId/ch6/bill-check', Component: Ch6BillCheckRoute },
  { screenId: 's_ch6_over_po_approval', path: '/stores/:storeId/ch6/over-po', Component: Ch6OverPoApprovalRoute },
  { screenId: 's_ch6_payment', path: '/stores/:storeId/ch6/payments', Component: Ch6PaymentRoute },
  { screenId: 's_ch6_ndc', path: '/stores/:storeId/ch6/ndc', Component: Ch6NdcRoute },
  { screenId: 's_ch6_retention', path: '/stores/:storeId/ch6/retention', Component: Ch6RetentionRoute },
  { screenId: 's_ch6_handover_doc', path: '/stores/:storeId/ch6/handover-doc', Component: Ch6HandoverDocRoute },
  { screenId: 's_ch6_asset_register', path: '/stores/:storeId/ch6/assets', Component: Ch6AssetRegisterRoute },
  { screenId: 's_ch6_company_register', path: '/assets', Component: Ch6CompanyRegisterRoute },
  { screenId: 's_ch6_closure', path: '/stores/:storeId/ch6/closure', Component: Ch6ClosureRoute },
] as const;
