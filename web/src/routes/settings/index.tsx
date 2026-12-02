// rigor: small (leaf worker under repo-root .rigor.md)
// Thin data-wiring route components for Slice 012 Settings & Master Lists.
// - Mounts all 9 `s_settings_*` compiled boards from `../../generated/settings/`.
// - Mounts all 20 active `s_ml_<n>` compiled boards at `/settings/lists/:listNo` wired with `ParseReviewPane`.
// - Mounts retired `/settings/lists/6` static notice board (`DM-W428`) without calling retired endpoints.
// - Wires open `Zone -> City -> Cluster -> Store` geography management (`DM-W460`) with Excel parse/confirm (`9379`).
// - Zero hardcoded role maps (`DM-W459`), zero commercial leaks (`DM-W307`).

import * as React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  RETIRED_LIST_NO,
  isActiveListNo,
  type ActiveListNo,
} from '@tvastar/contracts';
import {
  indiaDateFromInstant,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type IsoDate,
} from '@tvastar/core';
import {
  MasterBoq,
  MasterBoqFixtureProps,
  MasterCalendar,
  MasterCalendarFixtureProps,
  MasterChecklists,
  MasterChecklistsFixtureProps,
  MasterDesign,
  MasterDesignFixtureProps,
  MasterHome,
  MasterHomeFixtureProps,
  MasterList3dChecklists,
  MasterList3dChecklistsFixtureProps,
  MasterListCities,
  MasterListCitiesFixtureProps,
  MasterListCompliance,
  MasterListComplianceFixtureProps,
  MasterListFmVisit,
  MasterListFmVisitFixtureProps,
  MasterListHandoverDocs,
  MasterListHandoverDocsFixtureProps,
  MasterListItemCatalogue,
  MasterListItemCatalogueFixtureProps,
  MasterListLayoutTemplates,
  MasterListLayoutTemplatesFixtureProps,
  MasterListPastBoq,
  MasterListPastBoqFixtureProps,
  MasterListPoNumbers,
  MasterListPoNumbersFixtureProps,
  MasterListQuality,
  MasterListQualityFixtureProps,
  MasterListRateList,
  MasterListRateListFixtureProps,
  MasterListSchedule,
  MasterListScheduleFixtureProps,
  MasterListSdrFormat,
  MasterListSdrFormatFixtureProps,
  MasterListStoreReview,
  MasterListStoreReviewFixtureProps,
  MasterListTakeoverAdmin,
  MasterListTakeoverAdminFixtureProps,
  MasterListTakeoverRetail,
  MasterListTakeoverRetailFixtureProps,
  MasterListTddA,
  MasterListTddAFixtureProps,
  MasterListTddB,
  MasterListTddBFixtureProps,
  MasterListTddC,
  MasterListTddCFixtureProps,
  MasterListTemplateBoq,
  MasterListTemplateBoqFixtureProps,
  MasterListVendors,
  MasterListVendorsFixtureProps,
  MasterMoney,
  MasterMoneyFixtureProps,
  MasterRates,
  MasterRatesFixtureProps,
  MasterUpkeep,
  MasterUpkeepFixtureProps,
  MasterVendors,
  MasterVendorsFixtureProps,
} from '../../generated/settings';
import {
  MasterListPolicyMatrix,
  MasterListPolicyMatrixFixtureProps,
  MasterListRepairRates,
  MasterListRepairRatesFixtureProps,
  MasterListTicketingTaxonomy,
  MasterListTicketingTaxonomyFixtureProps,
} from '../../generated/cpo';
import {
  confirmGeographyWorkbookApi,
  confirmMasterListApi,
  createCityApi,
  createClusterApi,
  createZoneApi,
  getMasterListAffectedStoresApi,
  getMasterListApi,
  getMasterListTemplateUrl,
  getMasterListVersionsApi,
  getSettingsSectionApi,
  hasAllowedAction,
  isApiClientError,
  listCitiesApi,
  listClustersApi,
  listZonesApi,
  parseGeographyWorkbookApi,
  parseMasterListApi,
  patchClusterApi,
  patchZoneApi,
  postSettingsActionApi,
  subscribeInvalidations,
  uploadFileThreeStep,
  type CityGeoRow,
  type ClusterRow,
  type ParsedDocumentPreview,
  type ZoneRow,
} from '../../api/client';
import {
  ParseReviewPane,
  collectDynamicExtraColumns,
  type ParseReviewConfirmPayload,
} from '../../components/ParseReviewPane';
import {
  CompiledBoardShell,
  useAuthSession,
  useOnlineStatus,
} from '../shell';

// ---------------------------------------------------------------------------
// Complete 20-list Master List Registry (List 6 retired under DM-W428)
// ---------------------------------------------------------------------------

/**
 * Phase 2 CPO ticketing lists (016 / C05). `ActiveListNo` in `@tvastar/contracts` still enumerates the
 * original 20 lists, so the registry widens it locally; API-client calls narrow back via `apiListNo`.
 */
export type CpoMasterListNo = 61 | 62 | 63;
export type RegistryListNo = ActiveListNo | CpoMasterListNo;

const CPO_MASTER_LIST_NOS: readonly CpoMasterListNo[] = [61, 62, 63];

function isRegistryListNo(value: number): value is RegistryListNo {
  return isActiveListNo(value) || (CPO_MASTER_LIST_NOS as readonly number[]).includes(value);
}

export interface MasterListRegistryEntry {
  readonly listNo: RegistryListNo;
  readonly screenId: string;
  readonly title: string;
  readonly documentKindCode: CodeInt;
  readonly isCommercial: boolean;
  readonly hasSecondaryFile: boolean;
  readonly supportsAutoUpsertItemCodes: boolean;
  // biome-ignore lint/suspicious/noExplicitAny: compiled board components accept dynamic fixture props
  readonly Board: React.ComponentType<any>;
  readonly fixtureProps: Readonly<Record<string, unknown>>;
}

export const MASTER_LIST_REGISTRY: Readonly<Record<RegistryListNo, MasterListRegistryEntry>> = {
  1: {
    listNo: 1,
    screenId: 's_ml_1',
    title: 'List: TDD Part A & 15 documents',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: true,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTddA,
    fixtureProps: MasterListTddAFixtureProps,
  },
  2: {
    listNo: 2,
    screenId: 's_ml_2',
    title: 'List: TDD Part B checklist',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTddB,
    fixtureProps: MasterListTddBFixtureProps,
  },
  3: {
    listNo: 3,
    screenId: 's_ml_3',
    title: 'List: TDD Part C form',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTddC,
    fixtureProps: MasterListTddCFixtureProps,
  },
  9: {
    listNo: 9,
    screenId: 's_ml_9',
    title: 'List: SDR format',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListSdrFormat,
    fixtureProps: MasterListSdrFormatFixtureProps,
  },
  10: {
    listNo: 10,
    screenId: 's_ml_10',
    title: 'List: 3D checklists',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterList3dChecklists,
    fixtureProps: MasterList3dChecklistsFixtureProps,
  },
  12: {
    listNo: 12,
    screenId: 's_ml_12',
    title: 'List: Rate list',
    documentKindCode: 9311,
    isCommercial: true,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: true,
    Board: MasterListRateList,
    fixtureProps: MasterListRateListFixtureProps,
  },
  13: {
    listNo: 13,
    screenId: 's_ml_13',
    title: 'List: Template BOQs',
    documentKindCode: 9312,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: true,
    Board: MasterListTemplateBoq,
    fixtureProps: MasterListTemplateBoqFixtureProps,
  },
  15: {
    listNo: 15,
    screenId: 's_ml_15',
    title: 'List: Past BOQs & benchmarks',
    documentKindCode: 9313,
    isCommercial: true,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListPastBoq,
    fixtureProps: MasterListPastBoqFixtureProps,
  },
  16: {
    listNo: 16,
    screenId: 's_ml_16',
    title: 'List: Construction schedule (16d ServiceHub cap)',
    documentKindCode: 9314,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListSchedule,
    fixtureProps: MasterListScheduleFixtureProps,
  },
  17: {
    listNo: 17,
    screenId: 's_ml_17',
    title: 'List: Quality checklist & SOP',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: true,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListQuality,
    fixtureProps: MasterListQualityFixtureProps,
  },
  20: {
    listNo: 20,
    screenId: 's_ml_20',
    title: 'List: Admin takeover checklist',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTakeoverAdmin,
    fixtureProps: MasterListTakeoverAdminFixtureProps,
  },
  21: {
    listNo: 21,
    screenId: 's_ml_21',
    title: 'List: Retail takeover checklist',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTakeoverRetail,
    fixtureProps: MasterListTakeoverRetailFixtureProps,
  },
  22: {
    listNo: 22,
    screenId: 's_ml_22',
    title: 'List: Compliance checklist (Section K)',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListCompliance,
    fixtureProps: MasterListComplianceFixtureProps,
  },
  23: {
    listNo: 23,
    screenId: 's_ml_23',
    title: 'List: FM 30-day visit checklist',
    documentKindCode: 9316,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListFmVisit,
    fixtureProps: MasterListFmVisitFixtureProps,
  },
  33: {
    listNo: 33,
    screenId: 's_ml_33',
    title: 'List: Vendors & contacts',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListVendors,
    fixtureProps: MasterListVendorsFixtureProps,
  },
  42: {
    listNo: 42,
    screenId: 's_ml_42',
    title: 'List: Handover document contents',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListHandoverDocs,
    fixtureProps: MasterListHandoverDocsFixtureProps,
  },
  43: {
    listNo: 43,
    screenId: 's_ml_43',
    title: 'List: Store review contents',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListStoreReview,
    fixtureProps: MasterListStoreReviewFixtureProps,
  },
  55: {
    listNo: 55,
    screenId: 's_ml_55',
    title: 'List: Cities & open geography',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListCities,
    fixtureProps: MasterListCitiesFixtureProps,
  },
  56: {
    listNo: 56,
    screenId: 's_ml_56',
    title: 'List: Item catalogue',
    documentKindCode: 9315,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListItemCatalogue,
    fixtureProps: MasterListItemCatalogueFixtureProps,
  },
  58: {
    listNo: 58,
    screenId: 's_ml_58',
    title: 'List: Layout templates (100 / 200 / 300 sq ft)',
    documentKindCode: 9375,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListLayoutTemplates,
    fixtureProps: MasterListLayoutTemplatesFixtureProps,
  },
  61: {
    listNo: 61,
    screenId: 's_ml_61',
    title: 'List: CPO Severity & Entitlement Policy Matrix',
    documentKindCode: 9369,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListPolicyMatrix,
    fixtureProps: MasterListPolicyMatrixFixtureProps,
  },
  62: {
    listNo: 62,
    screenId: 's_ml_62',
    title: 'List: CPO Repair & BOQ Ceiling Rate Card',
    documentKindCode: 9380,
    isCommercial: true,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListRepairRates,
    fixtureProps: MasterListRepairRatesFixtureProps,
  },
  63: {
    listNo: 63,
    screenId: 's_ml_63',
    title: 'List: CPO Trades, BOQ & 3D Zone Taxonomy',
    documentKindCode: 9369,
    isCommercial: false,
    hasSecondaryFile: false,
    supportsAutoUpsertItemCodes: false,
    Board: MasterListTicketingTaxonomy,
    fixtureProps: MasterListTicketingTaxonomyFixtureProps,
  },
};

// ---------------------------------------------------------------------------
// Shared visual helpers
// ---------------------------------------------------------------------------

const PANEL_STYLE: React.CSSProperties = {
  border: '1px solid var(--border-subtle)',
  background: 'var(--surface-card)',
  borderRadius: 'var(--r-sm, 6px)',
  padding: 'var(--sp-4)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--sp-3)',
};

const FIELD_INPUT_STYLE: React.CSSProperties = {
  minHeight: '38px',
  padding: '0 10px',
  borderRadius: '4px',
  border: '1px solid var(--border-default)',
  background: 'var(--surface-page)',
  color: 'var(--text-heading)',
  fontFamily: 'inherit',
  fontSize: 'var(--ft-3)',
};

const BTN_PRIMARY = (disabled: boolean): React.CSSProperties => ({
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

const BTN_SECONDARY = (disabled: boolean): React.CSSProperties => ({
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

function stateForBoard(
  online: boolean,
  error: unknown,
  isEmpty: boolean,
): 'main' | 'empty' | 'failed' | 'offline' {
  if (!online) return 'offline';
  if (error) return 'failed';
  if (isEmpty) return 'empty';
  return 'main';
}

function asArray<T = Record<string, unknown>>(v: unknown): readonly T[] {
  return Array.isArray(v) ? (v as readonly T[]) : [];
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function useSettingsSectionData(
  sectionPath:
    | 'home'
    | 'vendors'
    | 'rates'
    | 'boq'
    | 'design'
    | 'checklists'
    | 'calendar'
    | 'money'
    | 'upkeep',
  query?: Record<string, string | number | boolean | null | undefined>,
): {
  readonly data: Record<string, unknown> | null;
  readonly error: unknown;
  readonly reload: () => void;
} {
  const [data, setData] = React.useState<Record<string, unknown> | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [tick, setTick] = React.useState(0);
  const reload = React.useCallback(() => setTick((t) => t + 1), []);
  const queryKey = JSON.stringify(query ?? {});

  React.useEffect(() => {
    const controller = new AbortController();
    void getSettingsSectionApi(sectionPath, query, controller.signal)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [sectionPath, queryKey, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      tables: ['master_version', 'zone', 'city', 'cluster', 'design_rule_book_row', 'house_rule_row'],
    });
  }, [reload]);

  return { data, error, reload };
}

function SettingsNavStrip(): React.ReactElement {
  return (
    <nav
      aria-label="Settings sections"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--sp-3)',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: 'var(--sp-2)',
        fontSize: 'var(--ft-2)',
      }}
    >
      {[
        { to: '/settings', label: 'Master home' },
        { to: '/settings/vendors', label: 'Vendors' },
        { to: '/settings/rates', label: 'Rates & PO' },
        { to: '/settings/boq', label: 'BOQ & layouts' },
        { to: '/settings/design', label: 'Cities & design' },
        { to: '/settings/checklists', label: 'Checklists' },
        { to: '/settings/calendar', label: 'Day limits & rules' },
        { to: '/settings/money', label: 'Money & points' },
        { to: '/settings/upkeep', label: 'Upkeep' },
        { to: '/settings/geography', label: 'Zones & Clusters' },
        { to: '/admin/users', label: 'People & Access' },
      ].map((item) => (
        <Link
          key={item.to}
          to={item.to}
          style={{ color: 'var(--text-heading)', textDecoration: 'none', fontWeight: 600 }}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// 1–9. The 9 `s_settings_*` route components
// ---------------------------------------------------------------------------

type SettingsBoardState = 'main' | 'empty' | 'failed' | 'offline';

/** Live metadata for settings boards: real board state and programme-level subtitle. */
function settingsLive(state: SettingsBoardState): Record<string, unknown> {
  return {
    state,
    subtitle: 'Programme master data',
    ...(state === 'offline' ? { answerLead: 'You are offline. Master data is read-only until you reconnect.' } : {}),
    ...(state === 'failed' ? { answerLead: 'Master data could not be loaded.' } : {}),
    ...(state === 'empty' ? { answerLead: 'No master data rows yet.' } : {}),
  };
}

export function SettingsHomeRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { data, error, reload } = useSettingsSectionData('home');
  const [cutoverPreview, setCutoverPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [cutoverKind, setCutoverKind] = React.useState<'open-stores' | 'carryover-pos'>('open-stores');
  const [cutoverError, setCutoverError] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const handleCutoverUpload = async (
    kind: 'open-stores' | 'carryover-pos',
    e: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online) return;
    setCutoverKind(kind);
    setCutoverError(null);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: 9372,
        capture_source_code: 9302,
        parse_context: {
          carryover_kind: kind === 'open-stores' ? 'live_stores' : 'open_pos',
        },
      });
      const parsed = await postSettingsActionApi(`/cutover/${kind}/parse`, {
        file_id: uploaded.file_id,
      });
      setCutoverPreview(parsed.data as unknown as ParsedDocumentPreview);
    } catch (err) {
      setCutoverError(err);
    }
  };

  const handleCutoverConfirm = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online) return;
    setCutoverError(null);
    try {
      await postSettingsActionApi(`/cutover/${cutoverKind}/confirm`, {
        parsed_document_id: payload.parsed_document_id,
        expected_version: payload.expected_version,
        change_reason: payload.change_reason,
        effective_from_ist: payload.effective_from_ist,
        allow_same_day_supersede: payload.allow_same_day_supersede,
        resolutions: [],
      });
      setStatusMsg(`Go-live cutover (${cutoverKind}) confirmed.`);
      setCutoverPreview(null);
      reload();
    } catch (err) {
      setCutoverError(err);
    }
  };

  const boardState = stateForBoard(online, error, false);

  return (
    <CompiledBoardShell
      screenId="s_settings_home"
      online={online}
      offlineContext="Master data home and cutover imports"
      live={settingsLive(boardState)}
      board={<MasterHome {...MasterHomeFixtureProps} state={boardState} />}
    >
      <SettingsNavStrip />

      <section style={PANEL_STYLE} aria-label="All 23 active file-loaded master lists">
        <strong style={{ color: 'var(--text-heading)' }}>
          23 active file-loaded master lists (20 core + 3 CPO ticketing; List 6 retired under DM-W428)
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 'var(--sp-2)' }}>
          {Object.values(MASTER_LIST_REGISTRY).map((entry) => (
            <Link
              key={entry.listNo}
              to={`/settings/lists/${entry.listNo}`}
              style={{
                padding: '8px 10px',
                borderRadius: '4px',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-heading)',
                textDecoration: 'none',
                fontSize: 'var(--ft-2)',
              }}
            >
              <strong>#{entry.listNo}</strong> · {entry.title.replace(/^List:\s*/, '')}
            </Link>
          ))}
        </div>
      </section>

      <section style={PANEL_STYLE} aria-label="Go-live cutover uploads (H16 & H18)">
        <strong style={{ color: 'var(--text-heading)' }}>Go-live cutover uploads (H16 open stores &amp; H18 carryover POs)</strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
          <label style={{ ...BTN_SECONDARY(!online), display: 'inline-flex', alignItems: 'center' }}>
            Upload existing open stores (H16)
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!online}
              onChange={(e) => void handleCutoverUpload('open-stores', e)}
              style={{ display: 'none' }}
            />
          </label>
          <label style={{ ...BTN_SECONDARY(!online), display: 'inline-flex', alignItems: 'center' }}>
            Upload carry-over open POs (H18)
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!online}
              onChange={(e) => void handleCutoverUpload('carryover-pos', e)}
              style={{ display: 'none' }}
            />
          </label>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {cutoverPreview || cutoverError ? (
          <ParseReviewPane
            preview={cutoverPreview}
            parseError={cutoverError}
            isOffline={!online}
            onConfirm={handleCutoverConfirm}
          />
        ) : null}
      </section>

      {data ? (
        <div style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          City readiness loaded for {asArray(data['city_readiness']).length} active cities.
        </div>
      ) : null}
    </CompiledBoardShell>
  );
}

export function SettingsVendorsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { data, error } = useSettingsSectionData('vendors');
  const vendors = asArray<Record<string, unknown>>(data?.['vendors']);
  const extraCols = React.useMemo(
    () =>
      collectDynamicExtraColumns(
        undefined,
        vendors as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
      ),
    [vendors],
  );

  return (
    <CompiledBoardShell
      screenId="s_settings_vendors"
      online={online}
      live={settingsLive(stateForBoard(online, error, vendors.length === 0))}
      board={<MasterVendors {...MasterVendorsFixtureProps} state={stateForBoard(online, error, vendors.length === 0)} />}
    >
      <SettingsNavStrip />
      <section style={PANEL_STYLE}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>Vendor master summary ({vendors.length})</strong>
          <Link to="/settings/lists/33" style={{ color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
            Open List 33: Vendors &amp; contacts
          </Link>
        </div>
        {data?.['commercial_hidden'] === true ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Rate amounts hidden for your role (DM-W307).
          </span>
        ) : null}
        {extraCols.length > 0 ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-accent)' }}>
            Extra vendor columns preserved: {extraCols.join(', ')}
          </span>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

export function SettingsRatesRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { data, error, reload } = useSettingsSectionData('rates');
  const [maxDays, setMaxDays] = React.useState('3');
  const [reason, setReason] = React.useState('');
  // Hydrate from the fetched active master version (M7).
  const fetchedMaxDays = asRecord(data?.['po_upload_limit'])?.['max_days'] ?? asRecord(data?.['day_limit_3_6'])?.['max_days'];
  React.useEffect(() => {
    if (typeof fetchedMaxDays === 'number' && Number.isFinite(fetchedMaxDays)) setMaxDays(String(fetchedMaxDays));
  }, [fetchedMaxDays]);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<unknown>(null);

  const canSave = hasAllowedAction(me, 'settings.rates.save');

  const handleSaveUploadLimit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canSave) return;
    setSaveErr(null);
    try {
      await postSettingsActionApi('/rates/po-upload-limit', {
        max_days: Number(maxDays),
        change_reason: reason.trim(),
        effective_from_ist: indiaDateFromInstant(new Date()),
        expected_version_no: Number(asRecord(data?.['day_limit_3_6'])?.['version_no'] ?? 1),
      });
      setStatusMsg('External PO upload limit (3.6) saved.');
      setReason('');
      reload();
    } catch (err) {
      setSaveErr(err);
    }
  };

  return (
    <CompiledBoardShell
      screenId="s_settings_rates"
      online={online}
      offlineContext="PO types and external PO upload limit"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterRates {...MasterRatesFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <form onSubmit={(e) => void handleSaveUploadLimit(e)} style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          External PO Excel upload limit (Step 3.6 · DM-W428 portal boundary)
        </strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <input type="number" min={1} max={30} required value={maxDays} onChange={(e) => setMaxDays(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '100px' }} />
          <input type="text" required minLength={3} placeholder="Change reason" value={reason} onChange={(e) => setReason(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 220px' }} />
          <button type="submit" disabled={!online || !canSave} style={BTN_PRIMARY(!online || !canSave)}>
            Save 3.6 limit
          </button>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {saveErr ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(saveErr) ? saveErr.message : 'Could not save PO upload limit.'}
          </span>
        ) : null}
      </form>
    </CompiledBoardShell>
  );
}

export function SettingsBoqRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const [band, setBand] = React.useState<100 | 200 | 300>(200);
  const { data, error } = useSettingsSectionData('boq', { band });

  return (
    <CompiledBoardShell
      screenId="s_settings_boq"
      online={online}
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterBoq {...MasterBoqFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <section style={PANEL_STYLE}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <strong style={{ color: 'var(--text-heading)' }}>BOQ size band preview:</strong>
          {([100, 200, 300] as const).map((sqft) => (
            <button
              key={sqft}
              type="button"
              onClick={() => setBand(sqft)}
              style={band === sqft ? BTN_PRIMARY(false) : BTN_SECONDARY(false)}
            >
              {sqft} sq ft
            </button>
          ))}
          <Link to="/settings/lists/13" style={{ marginLeft: 'auto', color: 'var(--text-accent)', fontSize: 'var(--ft-2)' }}>
            Open List 13: Template BOQs
          </Link>
        </div>
        {data?.['commercial_hidden'] === true ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Rate columns hidden for your role (DM-W307).
          </span>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

export function SettingsDesignRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { data, error, reload } = useSettingsSectionData('design');
  const [category, setCategory] = React.useState('');
  const [proposedText, setProposedText] = React.useState('');
  const [rationale, setRationale] = React.useState('');
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<unknown>(null);

  const canPropose = hasAllowedAction(me, 'settings.design_rule.propose');

  const handlePropose = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canPropose) return;
    setSaveErr(null);
    try {
      await postSettingsActionApi('/design/rule-proposals', {
        target_rule_code: null,
        category: category.trim(),
        proposed_text: proposedText.trim(),
        rationale: rationale.trim(),
      });
      setStatusMsg('Design rule proposal submitted to Retail Head.');
      setCategory('');
      setProposedText('');
      setRationale('');
      reload();
    } catch (err) {
      setSaveErr(err);
    }
  };

  return (
    <CompiledBoardShell
      screenId="s_settings_design"
      online={online}
      offlineContext="Design Rule Book and opening targets"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterDesign {...MasterDesignFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <section style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          Design Rule Book ({asArray(data?.['rule_book']).length} active rules ·{' '}
          {asArray(data?.['proposals']).length} open proposals)
        </strong>
        {canPropose ? (
          <form onSubmit={(e) => void handlePropose(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <input required placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} style={FIELD_INPUT_STYLE} />
            <input required placeholder="Proposed rule text" value={proposedText} onChange={(e) => setProposedText(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 220px' }} />
            <input required placeholder="Rationale" value={rationale} onChange={(e) => setRationale(e.target.value)} style={FIELD_INPUT_STYLE} />
            <button type="submit" disabled={!online} style={BTN_PRIMARY(!online)}>
              Propose rule
            </button>
          </form>
        ) : null}
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {saveErr ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(saveErr) ? saveErr.message : 'Design rule action failed.'}
          </span>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

export function SettingsChecklistsRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { error, reload } = useSettingsSectionData('checklists');
  const [scopeCode, setScopeCode] = React.useState<9385 | 9386 | 9387>(9387);
  const [note, setNote] = React.useState('');
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<unknown>(null);

  const canUploadMemo = hasAllowedAction(me, 'settings.hr_memo.upload');

  const handleMemoUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !canUploadMemo) return;
    setSaveErr(null);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: 9367,
        capture_source_code: 9302,
      });
      await postSettingsActionApi('/checklists/hr-legal-memo', {
        file_id: uploaded.file_id,
        review_scope_code: scopeCode,
        approved_on: indiaDateFromInstant(new Date()),
        note: note.trim() || 'HR and Legal written review memo uploaded',
      });
      setStatusMsg('HR & Legal review memo recorded.');
      setNote('');
      reload();
    } catch (err) {
      setSaveErr(err);
    }
  };

  return (
    <CompiledBoardShell
      screenId="s_settings_checklists"
      online={online}
      offlineContext="Checklist settings and HR/Legal memo"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterChecklists {...MasterChecklistsFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <section style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          HR &amp; Legal written review memo (DM-W29 · integer review_scope_code 9385–9387)
        </strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'center' }}>
          <select
            aria-label="Review scope code"
            value={scopeCode}
            onChange={(e) => setScopeCode(Number(e.target.value) as 9385 | 9386 | 9387)}
            style={FIELD_INPUT_STYLE}
          >
            <option value={9385}>9385 — HR review</option>
            <option value={9386}>9386 — Legal review</option>
            <option value={9387}>9387 — HR and Legal review</option>
          </select>
          <input placeholder="Memo note" value={note} onChange={(e) => setNote(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 200px' }} />
          <label style={{ ...BTN_PRIMARY(!online || !canUploadMemo), display: 'inline-flex', alignItems: 'center' }}>
            Upload memo PDF
            <input
              type="file"
              accept=".pdf,image/*"
              disabled={!online || !canUploadMemo}
              onChange={(e) => void handleMemoUpload(e)}
              style={{ display: 'none' }}
            />
          </label>
        </div>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Note (DM-W448): Initial takeover photo groups on Lists 20 &amp; 21 are provisional and editable in Settings without code changes.
        </span>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {saveErr ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(saveErr) ? saveErr.message : 'Memo upload failed.'}
          </span>
        ) : null}
      </section>
    </CompiledBoardShell>
  );
}

export function SettingsCalendarRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { data, error } = useSettingsSectionData('calendar');

  return (
    <CompiledBoardShell
      screenId="s_settings_calendar"
      online={online}
      offlineContext="Day limits, house rules, and clocks"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterCalendar {...MasterCalendarFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <section style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          Day limits (9701), House Rules H1–H27 (9705), and 6 clock cards (9734)
        </strong>
        <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
          Running stores stay pinned to their starting day_limits_version_id (DM-W336). Active day-limit rows:{' '}
          {asArray(data?.['day_limits']).length}. Active house rules: {asArray(data?.['house_rules']).length}.
        </span>
      </section>
    </CompiledBoardShell>
  );
}

export function SettingsMoneyRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { data, error, reload } = useSettingsSectionData('money');
  const [capexRupees, setCapexRupees] = React.useState('1200000');
  const [reason, setReason] = React.useState('');
  // Hydrate from the fetched active capex threshold (M7); wire value is integer paise.
  const fetchedCapexPaise = asRecord(asRecord(data?.['capex_threshold'])?.['payload_json'])?.['capex_ceo_threshold_paise'];
  React.useEffect(() => {
    const paise = typeof fetchedCapexPaise === 'string' ? Number(fetchedCapexPaise) : fetchedCapexPaise;
    if (typeof paise === 'number' && Number.isSafeInteger(paise) && paise > 0) {
      setCapexRupees(String(Math.floor(paise / 100)));
    }
  }, [fetchedCapexPaise]);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<unknown>(null);

  const canSaveMoney = hasAllowedAction(me, 'settings.money.save');

  const handleSaveCapex = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canSaveMoney) return;
    const rupeesInt = Number.parseInt(capexRupees, 10);
    if (!Number.isSafeInteger(rupeesInt) || rupeesInt <= 0) return;
    setSaveErr(null);
    try {
      await postSettingsActionApi('/money/capex-threshold', {
        capex_ceo_threshold_paise: rupeesInt * 100,
        currency_code: 'INR',
        change_reason: reason.trim(),
        effective_from_ist: indiaDateFromInstant(new Date()),
      });
      setStatusMsg('Capex threshold saved; CEO notified immediately (DM-W365).');
      setReason('');
      reload();
    } catch (err) {
      setSaveErr(err);
    }
  };

  return (
    <CompiledBoardShell
      screenId="s_settings_money"
      online={online}
      offlineContext="Money limits, thresholds, delay reasons, and points"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterMoney {...MasterMoneyFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <form onSubmit={(e) => void handleSaveCapex(e)} style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          Capex CEO threshold (9714 · integer paise E3 · alerts CEO immediately DM-W365)
        </strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <input type="number" min={1} step={1} required value={capexRupees} onChange={(e) => setCapexRupees(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '160px' }} />
          <input type="text" required minLength={3} placeholder="Reason for capex threshold change" value={reason} onChange={(e) => setReason(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 220px' }} />
          <button type="submit" disabled={!online || !canSaveMoney} style={BTN_PRIMARY(!online || !canSaveMoney)}>
            Save capex limit
          </button>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {saveErr ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(saveErr) ? saveErr.message : 'Could not save capex threshold.'}
          </span>
        ) : null}
      </form>
    </CompiledBoardShell>
  );
}

export function SettingsUpkeepRoute(): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const { data, error, reload } = useSettingsSectionData('upkeep');
  const [qrIntervalDays, setQrIntervalDays] = React.useState('180');
  const [reason, setReason] = React.useState('');
  // Hydrate from the fetched active QR re-check interval (M7).
  const fetchedQrDays = asRecord(asRecord(data?.['qr_recheck'])?.['payload_json'])?.['qr_verification_interval_days'];
  React.useEffect(() => {
    if (typeof fetchedQrDays === 'number' && Number.isFinite(fetchedQrDays)) setQrIntervalDays(String(fetchedQrDays));
  }, [fetchedQrDays]);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<unknown>(null);

  const canSaveUpkeep = hasAllowedAction(me, 'settings.upkeep.save');

  const handleSaveQrInterval = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canSaveUpkeep) return;
    setSaveErr(null);
    try {
      await postSettingsActionApi('/upkeep/qr-recheck', {
        qr_verification_interval_days: Number.parseInt(qrIntervalDays, 10),
        change_reason: reason.trim(),
        effective_from_ist: indiaDateFromInstant(new Date()),
      });
      setStatusMsg('Periodic QR asset verification interval saved (DM-W451).');
      setReason('');
      reload();
    } catch (err) {
      setSaveErr(err);
    }
  };

  return (
    <CompiledBoardShell
      screenId="s_settings_upkeep"
      online={online}
      offlineContext="Upkeep calendar and QR asset recheck"
      live={settingsLive(stateForBoard(online, error, false))}
      board={<MasterUpkeep {...MasterUpkeepFixtureProps} state={stateForBoard(online, error, false)} />}
    >
      <SettingsNavStrip />
      <form onSubmit={(e) => void handleSaveQrInterval(e)} style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          Periodic QR asset verification interval (default 180 calendar days from FM handover · DM-W451)
        </strong>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
          <input type="number" min={1} max={365} required value={qrIntervalDays} onChange={(e) => setQrIntervalDays(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '120px' }} />
          <input type="text" required minLength={3} placeholder="Change reason" value={reason} onChange={(e) => setReason(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 220px' }} />
          <button type="submit" disabled={!online || !canSaveUpkeep} style={BTN_PRIMARY(!online || !canSaveUpkeep)}>
            Save QR interval
          </button>
        </div>
        {statusMsg ? <span style={{ color: 'var(--text-success)', fontSize: 'var(--ft-2)' }}>{statusMsg}</span> : null}
        {saveErr ? (
          <span role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-2)' }}>
            {isApiClientError(saveErr) ? saveErr.message : 'Could not save upkeep setting.'}
          </span>
        ) : null}
      </form>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// Open Geography Management (`Zone -> City -> Cluster -> Store`, DM-W460)
// Mounted on `/settings/zones`, `/settings/clusters`, and inline beside `s_ml_55`
// ---------------------------------------------------------------------------

export function GeographyManagementPanel({
  online,
}: {
  readonly online: boolean;
}): React.ReactElement {
  const { me } = useAuthSession();
  const [zones, setZones] = React.useState<readonly ZoneRow[]>([]);
  const [cities, setCities] = React.useState<readonly CityGeoRow[]>([]);
  const [clusters, setClusters] = React.useState<readonly ClusterRow[]>([]);
  const [tick, setTick] = React.useState(0);

  const [zoneCode, setZoneCode] = React.useState('');
  const [zoneName, setZoneName] = React.useState('');
  const [cityCode, setCityCode] = React.useState('');
  const [cityName, setCityName] = React.useState('');
  const [cityZoneId, setCityZoneId] = React.useState('');
  const [clusterCityId, setClusterCityId] = React.useState('');
  const [clusterCode, setClusterCode] = React.useState('');
  const [clusterName, setClusterName] = React.useState('');
  const [clusterSmUserId, setClusterSmUserId] = React.useState('');

  const [geoPreview, setGeoPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [geoFilename, setGeoFilename] = React.useState('');
  const [geoParseErr, setGeoParseErr] = React.useState<unknown>(null);
  const [geoConfirmErr, setGeoConfirmErr] = React.useState<unknown>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<unknown>(null);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      listZonesApi(controller.signal).catch(() => [] as readonly ZoneRow[]),
      listCitiesApi(undefined, controller.signal).catch(() => [] as readonly CityGeoRow[]),
      listClustersApi(undefined, controller.signal).catch(() => [] as readonly ClusterRow[]),
    ]).then(([z, c, cl]) => {
      setZones(z);
      setCities(c);
      setClusters(cl);
    });
    return () => controller.abort();
  }, [tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), { tables: ['zone', 'city', 'cluster'] });
  }, [reload]);

  const canWriteGeo = hasAllowedAction(me, 'settings.geography.save');

  const handleCreateZone = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canWriteGeo) return;
    setError(null);
    try {
      await createZoneApi({ zone_code: zoneCode.trim().toUpperCase(), name: zoneName.trim() });
      setZoneCode('');
      setZoneName('');
      setStatusMsg('Zone created.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleCreateCity = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canWriteGeo) return;
    setError(null);
    try {
      await createCityApi({
        city_code: cityCode.trim().toUpperCase(),
        name: cityName.trim(),
        zone_id: cityZoneId.trim() || null,
      });
      setCityCode('');
      setCityName('');
      setCityZoneId('');
      setStatusMsg('City created.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleCreateCluster = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!online || !canWriteGeo) return;
    setError(null);
    try {
      await createClusterApi({
        city_id: clusterCityId.trim(),
        cluster_code: clusterCode.trim().toUpperCase(),
        name: clusterName.trim(),
        store_manager_user_id: clusterSmUserId.trim() || null,
      });
      setClusterCode('');
      setClusterName('');
      setClusterSmUserId('');
      setStatusMsg('Cluster created.');
      reload();
    } catch (err) {
      setError(err);
    }
  };

  const handleGeoExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online || !canWriteGeo) return;
    setGeoParseErr(null);
    setGeoConfirmErr(null);
    setGeoFilename(file.name);
    try {
      const uploaded = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: 9379,
        capture_source_code: 9302,
      });
      const parsed = await parseGeographyWorkbookApi(uploaded.file_id);
      setGeoPreview(parsed.data);
    } catch (err) {
      setGeoParseErr(err);
    }
  };

  const handleGeoConfirm = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online) return;
    setGeoConfirmErr(null);
    try {
      let groupedManualRows:
        | {
            zones?: Record<string, unknown>[];
            cities?: Record<string, unknown>[];
            clusters?: Record<string, unknown>[];
            stores?: Record<string, unknown>[];
          }
        | undefined;
      if (payload.manual_rows && payload.manual_rows.length > 0) {
        const zones: Record<string, unknown>[] = [];
        const cities: Record<string, unknown>[] = [];
        const clusters: Record<string, unknown>[] = [];
        const stores: Record<string, unknown>[] = [];
        payload.manual_rows.forEach((rawRow, idx) => {
          const rec: Record<string, unknown> = { ...(rawRow as Record<string, unknown>), row_no: idx + 1 };
          const explicitKind = typeof rec['entity_kind'] === 'string' ? rec['entity_kind'].trim().toLowerCase() : '';
          if (explicitKind === 'store' || explicitKind === 'stores' || (!explicitKind && rec['store_code'])) {
            stores.push(rec);
          } else if (explicitKind === 'cluster' || explicitKind === 'clusters' || (!explicitKind && rec['cluster_code'])) {
            clusters.push(rec);
          } else if (explicitKind === 'city' || explicitKind === 'cities' || (!explicitKind && rec['city_code'])) {
            cities.push(rec);
          } else {
            zones.push(rec);
          }
        });
        groupedManualRows = {
          ...(zones.length > 0 ? { zones } : {}),
          ...(cities.length > 0 ? { cities } : {}),
          ...(clusters.length > 0 ? { clusters } : {}),
          ...(stores.length > 0 ? { stores } : {}),
        };
      }
      await confirmGeographyWorkbookApi({
        parsed_document_id: payload.parsed_document_id,
        expected_version: payload.expected_version,
        change_reason: payload.change_reason,
        effective_from_ist: payload.effective_from_ist,
        allow_same_day_supersede: payload.allow_same_day_supersede,
        ...(groupedManualRows !== undefined ? { manual_rows: groupedManualRows } : {}),
      });
      setStatusMsg('Geography workbook confirmed.');
      setGeoPreview(null);
      reload();
    } catch (err) {
      setGeoConfirmErr(err);
    }
  };

  return (
    <section
      data-testid="geography-management-panel"
      aria-label="Zone, City, and Cluster geography management"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}
    >
      {statusMsg ? <div style={{ color: 'var(--text-success)', fontSize: 'var(--ft-3)' }}>{statusMsg}</div> : null}
      {error ? (
        <div role="alert" style={{ color: 'var(--text-danger)', fontSize: 'var(--ft-3)' }}>
          {isApiClientError(error) ? error.message : 'Geography change failed.'}
        </div>
      ) : null}

      {/* Zones */}
      <div style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>Zones ({zones.length}) — Open hierarchy (DM-W460)</strong>
        {canWriteGeo ? (
          <form onSubmit={(e) => void handleCreateZone(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <input required placeholder="Zone code (e.g. SOUTH)" value={zoneCode} onChange={(e) => setZoneCode(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '160px' }} />
            <input required placeholder="Zone name" value={zoneName} onChange={(e) => setZoneName(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 180px' }} />
            <button type="submit" disabled={!online} style={BTN_PRIMARY(!online)}>Add zone</button>
          </form>
        ) : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--ft-2)' }}>
          {zones.map((z) => (
            <div key={z.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              <strong style={{ color: 'var(--text-heading)' }}>{z.name} ({z.zone_code})</strong>
              <span style={{ color: 'var(--text-muted)' }}>
                {z.city_count ?? 0} cities · Retail Heads: {(z.retail_head_names ?? []).join(', ') || 'None'}
              </span>
              {canWriteGeo ? (
                <button
                  type="button"
                  disabled={!online}
                  onClick={() => {
                    void patchZoneApi(z.id, { active: !z.active, expected_version: z.version })
                      .then(() => reload())
                      .catch((err) => setError(err));
                  }}
                  style={{ ...BTN_SECONDARY(!online), marginLeft: 'auto' }}
                >
                  {z.active ? 'Retire' : 'Re-activate'}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Cities */}
      <div style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>Cities ({cities.length}) — Optional parent Zone</strong>
        {canWriteGeo ? (
          <form onSubmit={(e) => void handleCreateCity(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <input required placeholder="City code (2-4 caps)" value={cityCode} onChange={(e) => setCityCode(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '150px' }} />
            <input required placeholder="City name" value={cityName} onChange={(e) => setCityName(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 160px' }} />
            <select aria-label="Parent zone" value={cityZoneId} onChange={(e) => setCityZoneId(e.target.value)} style={FIELD_INPUT_STYLE}>
              <option value="">No zone (unassigned)</option>
              {zones.filter((z) => z.active).map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.zone_code})
                </option>
              ))}
            </select>
            <button type="submit" disabled={!online} style={BTN_PRIMARY(!online)}>Add city</button>
          </form>
        ) : null}
      </div>

      {/* Clusters (1 Store Manager 9014 per Cluster) */}
      <div style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          Clusters ({clusters.length}) — 1 Store Manager (9014) per Cluster
        </strong>
        {canWriteGeo ? (
          <form onSubmit={(e) => void handleCreateCluster(e)} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <select required aria-label="Cluster city" value={clusterCityId} onChange={(e) => setClusterCityId(e.target.value)} style={FIELD_INPUT_STYLE}>
              <option value="">Select city</option>
              {cities.filter((c) => c.active).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city_code})
                </option>
              ))}
            </select>
            <input required placeholder="Cluster code" value={clusterCode} onChange={(e) => setClusterCode(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '140px' }} />
            <input required placeholder="Cluster name" value={clusterName} onChange={(e) => setClusterName(e.target.value)} style={{ ...FIELD_INPUT_STYLE, flex: '1 1 160px' }} />
            <input placeholder="Store Mgr User ID (optional)" value={clusterSmUserId} onChange={(e) => setClusterSmUserId(e.target.value)} style={{ ...FIELD_INPUT_STYLE, width: '180px' }} />
            <button type="submit" disabled={!online} style={BTN_PRIMARY(!online)}>Add cluster</button>
          </form>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--ft-2)' }}>
          {clusters.map((cl) => (
            <div key={cl.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: '6px' }}>
              <strong style={{ color: 'var(--text-heading)' }}>{cl.name} ({cl.cluster_code})</strong>
              <span style={{ color: 'var(--text-muted)' }}>
                City: {cl.city_name ?? cl.city_code ?? cl.city_id} · Store Mgr:{' '}
                {cl.store_manager_name ?? cl.store_manager_user_id ?? 'Unassigned'}
              </span>
              {canWriteGeo ? (
                <button
                  type="button"
                  disabled={!online}
                  onClick={() => {
                    void patchClusterApi(cl.id, { active: !cl.active, expected_version: cl.version })
                      .then(() => reload())
                      .catch((err) => setError(err));
                  }}
                  style={{ ...BTN_SECONDARY(!online), marginLeft: 'auto' }}
                >
                  {cl.active ? 'Retire' : 'Re-activate'}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Bulk Geography Excel Upload (9379) */}
      <div style={PANEL_STYLE}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-2)' }}>
          <strong style={{ color: 'var(--text-heading)' }}>Bulk Geography Excel Upload (9379)</strong>
          <label style={{ ...BTN_SECONDARY(!online || !canWriteGeo), display: 'inline-flex', alignItems: 'center' }}>
            Upload geography Excel (.xlsx / .csv)
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!online || !canWriteGeo}
              onChange={(e) => void handleGeoExcelUpload(e)}
              style={{ display: 'none' }}
            />
          </label>
        </div>
        <ParseReviewPane
          preview={geoPreview}
          sourceFilename={geoFilename}
          canonicalColumns={[
            { key: 'entity_kind', label: 'Entity (zone/city/cluster/store)' },
            { key: 'zone_code', label: 'Zone code' },
            { key: 'city_code', label: 'City code' },
            { key: 'cluster_code', label: 'Cluster code' },
            { key: 'store_code', label: 'Store code' },
            { key: 'name', label: 'Name' },
            { key: 'store_manager_email', label: 'Store Mgr email' },
          ]}
          parseError={geoParseErr}
          confirmError={geoConfirmErr}
          isOffline={!online}
          onConfirm={handleGeoConfirm}
        />
      </div>
    </section>
  );
}

export function SettingsGeographyRoute(): React.ReactElement {
  const online = useOnlineStatus();
  return (
    <CompiledBoardShell
      screenId="s_ml_55"
      online={online}
      offlineContext="Zone, City, and Cluster geography edits"
      live={settingsLive(online ? 'main' : 'offline')}
      board={<MasterListCities {...MasterListCitiesFixtureProps} state={online ? 'main' : 'offline'} />}
    >
      <SettingsNavStrip />
      <GeographyManagementPanel online={online} />
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// Retired List 6 Notice (`/settings/lists/6`, DM-W428) — ZERO API calls
// ---------------------------------------------------------------------------

export function RetiredList6Route(): React.ReactElement {
  const online = useOnlineStatus();
  return (
    <CompiledBoardShell
      screenId="s_ml_6"
      online={online}
      showRulesDrawer={false}
      live={settingsLive(online ? 'main' : 'offline')}
      board={<MasterListPoNumbers {...MasterListPoNumbersFixtureProps} state={online ? 'main' : 'offline'} />}
    >
      <SettingsNavStrip />
      <section role="status" data-testid="retired-list-6-notice" style={PANEL_STYLE}>
        <strong style={{ color: 'var(--text-heading)' }}>
          List 6 is retired (DM-W428).
        </strong>
        <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-body)' }}>
          Tvastar never generates, numbers, issues, or sends purchase orders. Upload item-wise
          external PO Excel files on Procurement tracker, or manage PO types in Settings: Rates &amp; PO.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
          <Link to="/settings" style={{ color: 'var(--text-accent)' }}>Open Master home</Link>
          <Link to="/settings/rates" style={{ color: 'var(--text-accent)' }}>Open Settings: Rates &amp; PO</Link>
        </div>
      </section>
    </CompiledBoardShell>
  );
}

// ---------------------------------------------------------------------------
// Generic Active Master List Route (`/settings/lists/:listNo`)
// Covers all 20 active `s_ml_<n>` screens + retired List 6 redirect guard
// ---------------------------------------------------------------------------

export function MasterListRoute({
  fixedListNo,
}: {
  readonly fixedListNo?: number;
} = {}): React.ReactElement {
  const params = useParams<{ listNo: string }>();
  const parsedNo = fixedListNo ?? Number.parseInt(params.listNo ?? '', 10);

  if (parsedNo === RETIRED_LIST_NO) {
    return <RetiredList6Route />;
  }
  if (!Number.isInteger(parsedNo) || !isRegistryListNo(parsedNo)) {
    return (
      <div style={{ padding: 'var(--sp-6)', fontFamily: 'var(--font-brand)', color: 'var(--text-body)' }}>
        <h1 style={{ color: 'var(--text-heading)' }}>Master list not found</h1>
        <p>List #{String(params.listNo ?? '')} is not an active master list.</p>
        <Link to="/settings">Return to Master home</Link>
      </div>
    );
  }

  return <ActiveMasterListScreen entry={MASTER_LIST_REGISTRY[parsedNo]} />;
}

function ActiveMasterListScreen({
  entry,
}: {
  readonly entry: MasterListRegistryEntry;
}): React.ReactElement {
  const online = useOnlineStatus();
  const { me } = useAuthSession();
  const apiListNo = entry.listNo as ActiveListNo;

  const [listData, setListData] = React.useState<Record<string, unknown> | null>(null);
  const [versionsData, setVersionsData] = React.useState<Record<string, unknown> | null>(null);
  const [affectedData, setAffectedData] = React.useState<Record<string, unknown> | null>(null);
  const [loadError, setLoadError] = React.useState<unknown>(null);

  const [preview, setPreview] = React.useState<ParsedDocumentPreview | null>(null);
  const [uploadedFilename, setUploadedFilename] = React.useState('');
  const [secondaryFileId, setSecondaryFileId] = React.useState<string | null>(null);
  const [nominalSqft, setNominalSqft] = React.useState<100 | 200 | 300>(200);
  const [vendorCompanyId, setVendorCompanyId] = React.useState('');

  const [uploading, setUploading] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [parseError, setParseError] = React.useState<unknown>(null);
  const [confirmError, setConfirmError] = React.useState<unknown>(null);
  const [confirmSuccessMsg, setConfirmSuccessMsg] = React.useState<string | null>(null);
  const [tick, setTick] = React.useState(0);

  const reload = React.useCallback(() => setTick((t) => t + 1), []);

  React.useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      getMasterListApi(apiListNo, undefined, controller.signal),
      getMasterListVersionsApi(apiListNo, undefined, controller.signal).catch(() => null),
      getMasterListAffectedStoresApi(apiListNo, undefined, controller.signal).catch(() => null),
    ])
      .then(([mainRes, versRes, affRes]) => {
        setListData(mainRes);
        setVersionsData(versRes);
        setAffectedData(affRes);
        const openDoc = asRecord(mainRes['open_parsed_document']);
        if (openDoc) {
          setPreview(openDoc as unknown as ParsedDocumentPreview);
        }
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setLoadError(err);
      });
    return () => controller.abort();
  }, [entry.listNo, tick]);

  React.useEffect(() => {
    return subscribeInvalidations(() => reload(), {
      tables: ['master_version', 'parsed_document'],
    });
  }, [reload]);

  const canManageList =
    (me?.user.effective_permissions.settings_keeper ?? false) ||
    hasAllowedAction(me, `ml.${entry.listNo}.manage`);

  const activeRows = asArray<Record<string, unknown>>(listData?.['rows']);
  const declaredExtraCols = Array.isArray(listData?.['extra_columns'])
    ? (listData['extra_columns'] as readonly string[])
    : undefined;
  const activeExtraCols = React.useMemo(
    () =>
      collectDynamicExtraColumns(
        declaredExtraCols,
        activeRows as readonly (Record<string, unknown> & { extra_fields_json?: ExtraFieldsMap })[],
      ),
    [declaredExtraCols, activeRows],
  );

  const handleUploadSecondary = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online) return;
    setParseError(null);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: entry.documentKindCode,
        capture_source_code: 9302,
      });
      setSecondaryFileId(done.file_id);
      setConfirmSuccessMsg(`Paired secondary file uploaded (${file.name}).`);
    } catch (err) {
      setParseError(err);
    }
  };

  const handleUploadPrimary = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !online) return;
    setUploading(true);
    setParseError(null);
    setConfirmError(null);
    setConfirmSuccessMsg(null);
    setUploadedFilename(file.name);
    try {
      const done = await uploadFileThreeStep(file, {
        store_id: null,
        artifact_kind_code: entry.documentKindCode,
        capture_source_code: 9302,
      });
      const parsed = await parseMasterListApi(apiListNo, {
        file_id: done.file_id,
        secondary_file_id: secondaryFileId,
        nominal_sqft: entry.listNo === 13 || entry.listNo === 58 ? nominalSqft : undefined,
        vendor_company_id:
          entry.listNo === 12 && vendorCompanyId.trim().length > 0
            ? (vendorCompanyId.trim() as BigIntId)
            : undefined,
      });
      setPreview(parsed.data);
    } catch (err) {
      setParseError(err);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirm = async (payload: ParseReviewConfirmPayload): Promise<void> => {
    if (!online) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const res = await confirmMasterListApi(apiListNo, {
        parsed_document_id: payload.parsed_document_id,
        expected_version: payload.expected_version,
        change_reason: payload.change_reason,
        effective_from_ist: payload.effective_from_ist,
        allow_same_day_supersede: payload.allow_same_day_supersede,
        manual_rows: payload.manual_rows ? [...payload.manual_rows] : undefined,
        new_item_codes: payload.new_item_codes ? [...payload.new_item_codes] : undefined,
        extra_columns: payload.extra_columns ? [...payload.extra_columns] : undefined,
      });
      const upserted = asArray<string>(res.data['auto_upserted_item_codes']);
      setConfirmSuccessMsg(
        upserted.length > 0
          ? `Version saved. Auto-upserted ${upserted.length} new item code(s) into Item Catalogue: ${upserted.join(', ')}.`
          : 'New version confirmed and saved.',
      );
      setPreview(null);
      reload();
    } catch (err) {
      setConfirmError(err);
    } finally {
      setConfirming(false);
    }
  };

  const isCommercialForbidden =
    isApiClientError(loadError) && loadError.code === 'FORBIDDEN_COMMERCIAL';
  const boardState = stateForBoard(
    online,
    loadError && !isCommercialForbidden ? loadError : parseError,
    activeRows.length === 0 && preview === null,
  );
  const BoardComponent = entry.Board;
  const affectedStores = asArray<Record<string, unknown>>(affectedData?.['affected_stores']);
  const versions = asArray<Record<string, unknown>>(versionsData?.['versions']);

  return (
    <CompiledBoardShell
      screenId={entry.screenId}
      online={online}
      offlineContext={`${entry.title} upload and confirmation`}
      live={{ ...settingsLive(boardState), subtitle: entry.title }}
      board={
        isCommercialForbidden ? (
          // DM-W307: never mount the compiled board (its fixture carries ₹ figures) on FORBIDDEN_COMMERCIAL.
          <div data-testid="commercial-board-withheld" style={{ padding: 'var(--sp-4)', color: 'var(--text-muted)' }}>
            {entry.title}: commercial figures withheld for your role.
          </div>
        ) : (
          <BoardComponent {...entry.fixtureProps} state={boardState} />
        )
      }
    >
      <SettingsNavStrip />

      {isCommercialForbidden ? (
        <div role="alert" style={PANEL_STYLE}>
          <strong style={{ color: 'var(--text-heading)' }}>Commercial access required (DM-W307)</strong>
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
            Your role policy does not permit reading commercial rate or past BOQ rows.
          </span>
        </div>
      ) : (
        <>
          {/* Upload & ParseReviewPane (DM-W429: file upload + 1-tap confirm, zero line-by-line typing) */}
          <section style={PANEL_STYLE} aria-label={`${entry.title} upload and parse`}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--sp-3)' }}>
              <strong style={{ color: 'var(--text-heading)' }}>
                #{entry.listNo} · {entry.title}
              </strong>
              <a
                href={getMasterListTemplateUrl(apiListNo)}
                download
                style={{
                  ...BTN_SECONDARY(false),
                  display: 'inline-flex',
                  alignItems: 'center',
                  textDecoration: 'none',
                }}
              >
                Download .xlsx template
              </a>

              {entry.listNo === 13 || entry.listNo === 58 ? (
                <select
                  aria-label="Nominal store sq ft band"
                  value={nominalSqft}
                  onChange={(e) => setNominalSqft(Number(e.target.value) as 100 | 200 | 300)}
                  style={FIELD_INPUT_STYLE}
                >
                  <option value={100}>100 sq ft</option>
                  <option value={200}>200 sq ft</option>
                  <option value={300}>300 sq ft</option>
                </select>
              ) : null}

              {entry.listNo === 12 ? (
                <input
                  type="text"
                  placeholder="Vendor Company ID"
                  value={vendorCompanyId}
                  onChange={(e) => setVendorCompanyId(e.target.value)}
                  style={{ ...FIELD_INPUT_STYLE, width: '170px' }}
                />
              ) : null}

              {entry.hasSecondaryFile ? (
                <label style={{ ...BTN_SECONDARY(!online || !canManageList), display: 'inline-flex', alignItems: 'center' }}>
                  {secondaryFileId ? 'Secondary file attached ✓' : 'Attach secondary file'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.pdf,image/*"
                    disabled={!online || !canManageList}
                    onChange={(e) => void handleUploadSecondary(e)}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : null}

              <label
                style={{
                  ...BTN_PRIMARY(!online || !canManageList || uploading),
                  display: 'inline-flex',
                  alignItems: 'center',
                  marginLeft: 'auto',
                }}
              >
                {uploading ? 'Parsing file…' : 'Upload Excel, PDF or image'}
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,image/*"
                  disabled={!online || !canManageList || uploading}
                  onChange={(e) => void handleUploadPrimary(e)}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {confirmSuccessMsg ? (
              <div style={{ color: 'var(--text-success)', fontSize: 'var(--ft-3)' }}>
                {confirmSuccessMsg}
              </div>
            ) : null}

            <ParseReviewPane
              preview={preview}
              sourceFilename={uploadedFilename}
              parseError={parseError}
              confirmError={confirmError}
              isOffline={!online}
              isConfirming={confirming}
              templateDownloadUrl={getMasterListTemplateUrl(apiListNo)}
              onConfirm={handleConfirm}
              onRetryParse={
                preview
                  ? () => {
                      void parseMasterListApi(apiListNo, {
                        file_id: preview.file_id,
                        retry_parsed_document_id: preview.parsed_document_id,
                      })
                        .then((r) => setPreview(r.data))
                        .catch((err) => setParseError(err));
                    }
                  : undefined
              }
            />
          </section>

          {/* Active saved rows summary with dynamic extra_fields_json columns (DM-W458) */}
          <section style={PANEL_STYLE} aria-label="Active version rows and history">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-4)', fontSize: 'var(--ft-2)', color: 'var(--text-muted)' }}>
              <span>
                <strong style={{ color: 'var(--text-heading)' }}>{activeRows.length}</strong> active rows loaded
              </span>
              <span>Versions saved: {versions.length}</span>
              <span>Running stores on older version (DM-W313): {affectedStores.length}</span>
              {activeExtraCols.length > 0 ? (
                <span style={{ color: 'var(--text-accent)' }}>
                  Dynamic extra columns: {activeExtraCols.join(', ')}
                </span>
              ) : null}
            </div>
          </section>

          {/* Companion Zone/Cluster management panel on List 55 (Cities, DM-W460) */}
          {entry.listNo === 55 ? <GeographyManagementPanel online={online} /> : null}
        </>
      )}
    </CompiledBoardShell>
  );
}
