// rigor: small (leaf worker under repo-root .rigor.md)
// Closed-by-default shared RulesDrawer component (DM-W318, DM-W366, DM-W426).
// Fetches `GET /api/v1/settings/rules-drawer?screen_id=...&store_id=...` lazily on open
// and invalidates its session cache via SSE when house_rule_row / day_limit_row updates.

import * as React from 'react';
import {
  fetchRulesDrawer,
  isApiClientError,
  subscribeInvalidations,
  type BigIntId,
  type RulesDrawerDayLimitRow,
  type RulesDrawerHouseRuleRow,
  type RulesDrawerPayload,
} from '../api/client';

export interface RulesDrawerProps {
  readonly screenId: string;
  readonly storeId?: BigIntId | null;
  readonly size?: 'desk' | 'phone';
  readonly theme?: 'dark' | 'light';
  readonly subtitle?: string;
}

interface NormalizedRulesView {
  readonly dayLimitsVersionNo: number | null;
  readonly pinnedToStore: boolean;
  readonly houseRulesVersionNo: number | null;
  readonly dayLimits: readonly RulesDrawerDayLimitRow[];
  readonly houseRules: readonly RulesDrawerHouseRuleRow[];
}

const rulesDrawerCache = new Map<string, RulesDrawerPayload>();

function cacheKeyOf(screenId: string, storeId?: BigIntId | null): string {
  return `${screenId}::${storeId ?? ''}`;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function extractDayLimitRows(payload: RulesDrawerPayload): {
  readonly rows: readonly RulesDrawerDayLimitRow[];
  readonly versionNo: number | null;
  readonly pinned: boolean;
} {
  if (Array.isArray(payload.day_limits)) {
    return {
      rows: payload.day_limits as readonly RulesDrawerDayLimitRow[],
      versionNo: null,
      pinned: false,
    };
  }
  const block = asRecord(payload.day_limits);
  if (!block) return { rows: [], versionNo: null, pinned: false };

  const versionNo = typeof block['version_no'] === 'number' ? block['version_no'] : null;
  const pinned = block['pinned_to_store'] === true;
  const inner = asRecord(block['payload']);
  if (!inner) return { rows: [], versionNo, pinned };

  const rawRows = inner['rows'];
  if (Array.isArray(rawRows)) {
    const parsed: RulesDrawerDayLimitRow[] = [];
    for (const item of rawRows) {
      const rec = asRecord(item);
      if (!rec || typeof rec['step_key'] !== 'string') continue;
      parsed.push({
        step_key: rec['step_key'],
        work_kind_code:
          typeof rec['work_kind_code'] === 'number' ? rec['work_kind_code'] : undefined,
        work_kind_alias:
          typeof rec['work_kind_alias'] === 'string' ? rec['work_kind_alias'] : undefined,
        usual_days: typeof rec['usual_days'] === 'number' ? rec['usual_days'] : null,
        max_days: typeof rec['max_days'] === 'number' ? rec['max_days'] : null,
        remind_every_days:
          typeof rec['remind_every_days'] === 'number' ? rec['remind_every_days'] : null,
      });
    }
    return { rows: parsed, versionNo, pinned };
  }

  // Fallback for key -> numeric day limit scalar payloads
  const derived: RulesDrawerDayLimitRow[] = [];
  for (const [key, val] of Object.entries(inner)) {
    if (typeof val === 'number') {
      derived.push({
        step_key: key,
        usual_days: val,
        max_days: val,
        remind_every_days: null,
      });
    }
  }
  return { rows: derived, versionNo, pinned };
}

function extractHouseRuleRows(
  payload: RulesDrawerPayload,
  screenId: string,
): { readonly rows: readonly RulesDrawerHouseRuleRow[]; readonly versionNo: number | null } {
  if (Array.isArray(payload.house_rules)) {
    return {
      rows: payload.house_rules as readonly RulesDrawerHouseRuleRow[],
      versionNo: null,
    };
  }
  const block = asRecord(payload.house_rules);
  if (!block) return { rows: [], versionNo: null };

  const versionNo = typeof block['version_no'] === 'number' ? block['version_no'] : null;
  const inner = asRecord(block['payload']);
  if (!inner) return { rows: [], versionNo };

  const rawRows = inner['rows'];
  if (Array.isArray(rawRows)) {
    const parsed: RulesDrawerHouseRuleRow[] = [];
    for (const item of rawRows) {
      const rec = asRecord(item);
      if (!rec || typeof rec['rule_key'] !== 'string' || typeof rec['rule_text'] !== 'string') {
        continue;
      }
      const screenIds = Array.isArray(rec['screen_ids'])
        ? rec['screen_ids'].filter((s): s is string => typeof s === 'string')
        : undefined;
      if (screenIds && !screenIds.includes('*') && !screenIds.includes(screenId)) {
        continue;
      }
      parsed.push({
        rule_key: rec['rule_key'],
        rule_text: rec['rule_text'],
        screen_ids: screenIds,
      });
    }
    return { rows: parsed, versionNo };
  }

  const derived: RulesDrawerHouseRuleRow[] = [];
  for (const [key, val] of Object.entries(inner)) {
    if (typeof val === 'string' && val.trim().length > 0) {
      derived.push({ rule_key: key, rule_text: val });
    }
  }
  return { rows: derived, versionNo };
}

function normalizeRulesDrawer(payload: RulesDrawerPayload, screenId: string): NormalizedRulesView {
  const dl = extractDayLimitRows(payload);
  const hr = extractHouseRuleRows(payload, screenId);
  return {
    dayLimitsVersionNo: dl.versionNo,
    pinnedToStore: dl.pinned,
    houseRulesVersionNo: hr.versionNo,
    dayLimits: dl.rows,
    houseRules: hr.rows,
  };
}

function formatDayLimitText(row: RulesDrawerDayLimitRow): string {
  const parts: string[] = [];
  if (row.usual_days !== null && row.max_days !== null && row.usual_days !== row.max_days) {
    parts.push(`${row.usual_days}d usual · ${row.max_days}d max`);
  } else if (row.max_days !== null) {
    parts.push(`${row.max_days}d limit`);
  } else if (row.usual_days !== null) {
    parts.push(`${row.usual_days}d usual`);
  } else {
    parts.push('No day limit');
  }
  if (row.remind_every_days !== null) {
    parts.push(`remind every ${row.remind_every_days}d`);
  }
  if (row.work_kind_alias) {
    parts.push(row.work_kind_alias);
  }
  return parts.join(' · ');
}

export function RulesDrawer({
  screenId,
  storeId = null,
  size = 'desk',
  theme = 'dark',
  subtitle = 'Day limits (md_73) & house rules (H1–H27)',
}: RulesDrawerProps): React.ReactElement {
  // Strictly closed by default on every screen (DM-W318, DM-W366, DM-W426).
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errorText, setErrorText] = React.useState<string | null>(null);
  const [data, setData] = React.useState<RulesDrawerPayload | null>(null);
  const [reloadTick, setReloadTick] = React.useState(0);

  const key = cacheKeyOf(screenId, storeId);

  // Invalidate cache on SSE updates to house_rule_row, day_limit_row, or master_version.
  React.useEffect(() => {
    return subscribeInvalidations(
      () => {
        rulesDrawerCache.delete(key);
        if (isOpen) {
          setReloadTick((t) => t + 1);
        }
      },
      { tables: ['house_rule_row', 'day_limit_row', 'master_version'] },
    );
  }, [key, isOpen]);

  // Fetch lazily only when the drawer is opened.
  React.useEffect(() => {
    if (!isOpen) return;
    const cached = rulesDrawerCache.get(key);
    if (cached && reloadTick === 0) {
      setData(cached);
      setErrorText(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorText(null);

    void fetchRulesDrawer(screenId, storeId, controller.signal)
      .then((res) => {
        rulesDrawerCache.set(key, res);
        setData(res);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setErrorText(
          isApiClientError(err) ? err.message : 'Could not load active rules for this screen.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [isOpen, key, screenId, storeId, reloadTick]);

  const normalized = React.useMemo(
    () => (data ? normalizeRulesDrawer(data, screenId) : null),
    [data, screenId],
  );

  const isPhone = size === 'phone';

  return (
    <section
      data-theme={theme}
      data-testid="rules-drawer"
      data-screen-id={screenId}
      aria-label="Rules drawer"
      style={{
        width: '100%',
        boxSizing: 'border-box',
        background: 'var(--surface-page)',
        color: 'var(--text-body)',
        fontFamily: 'var(--font-brand)',
        borderTop: '1px solid var(--border-subtle)',
        padding: 'var(--sp-2) 0',
      }}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          width: '100%',
          minHeight: '44px',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--sp-3)',
          background: 'transparent',
          border: 0,
          padding: 'var(--sp-2) 0',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          textAlign: 'left',
          fontFamily: 'inherit',
        }}
      >
        <span
          style={{
            fontSize: 'var(--ft-2)',
            fontWeight: 600,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
          }}
        >
          Rules
        </span>
        {!isPhone ? (
          <span style={{ fontSize: 'var(--ft-2)', color: 'var(--text-faint)' }}>{subtitle}</span>
        ) : null}
        <span style={{ marginLeft: 'auto', fontSize: 'var(--ft-2)', fontWeight: 600 }}>
          {isOpen ? 'Hide' : 'Show'}
        </span>
      </button>

      {isOpen ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-4)',
            paddingTop: 'var(--sp-3)',
            paddingBottom: 'var(--sp-2)',
          }}
        >
          {loading ? (
            <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
              Loading active day limits and house rules…
            </p>
          ) : null}

          {errorText ? (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--sp-3)',
                fontSize: 'var(--ft-3)',
                color: 'var(--text-danger)',
              }}
            >
              <span>{errorText}</span>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-heading)',
                  padding: '4px 10px',
                  borderRadius: 'var(--r-sm, 4px)',
                  cursor: 'pointer',
                  fontSize: 'var(--ft-2)',
                }}
              >
                Try again
              </button>
            </div>
          ) : null}

          {normalized ? (
            <>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--sp-3)',
                  fontSize: 'var(--ft-2)',
                  color: 'var(--text-faint)',
                }}
              >
                <span>Screen: {screenId}</span>
                {normalized.dayLimitsVersionNo !== null ? (
                  <span>
                    Day limits v{normalized.dayLimitsVersionNo}
                    {normalized.pinnedToStore ? ' (pinned to this store)' : ''}
                  </span>
                ) : null}
                {normalized.houseRulesVersionNo !== null ? (
                  <span>House rules v{normalized.houseRulesVersionNo}</span>
                ) : null}
              </div>

              {normalized.houseRules.length > 0 ? (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isPhone ? '1fr' : 'repeat(2, minmax(0, 1fr))',
                    gap: 'var(--sp-4) var(--sp-6)',
                  }}
                >
                  {normalized.houseRules.map((rule) => (
                    <div
                      key={rule.rule_key}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--sp-1)',
                        borderTop: '1px solid var(--border-subtle)',
                        paddingTop: 'var(--sp-2)',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 'var(--ft-2)',
                          fontWeight: 600,
                          letterSpacing: '0.14em',
                          textTransform: 'uppercase',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {rule.rule_key}
                      </span>
                      <span style={{ fontSize: 'var(--ft-3)', lineHeight: 1.35, color: 'var(--text-body)' }}>
                        {rule.rule_text}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {normalized.dayLimits.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                  <span
                    style={{
                      fontSize: 'var(--ft-2)',
                      fontWeight: 600,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Active day limits (IST calendar days)
                  </span>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: isPhone ? '1fr' : 'repeat(3, minmax(0, 1fr))',
                      gap: 'var(--sp-2) var(--sp-5)',
                    }}
                  >
                    {normalized.dayLimits.map((dl) => (
                      <div
                        key={dl.step_key}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 'var(--sp-2)',
                          borderTop: '1px solid var(--border-subtle)',
                          paddingTop: 'var(--sp-2)',
                          fontSize: 'var(--ft-2)',
                        }}
                      >
                        <strong style={{ color: 'var(--text-heading)' }}>{dl.step_key}</strong>
                        <span style={{ color: 'var(--text-muted)' }}>{formatDayLimitText(dl)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {normalized.houseRules.length === 0 && normalized.dayLimits.length === 0 ? (
                <p style={{ margin: 0, fontSize: 'var(--ft-3)', color: 'var(--text-muted)' }}>
                  Calendar days in IST (no holiday table). No screen-specific overrides stored yet.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default RulesDrawer;
