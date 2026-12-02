// rigor: small (leaf worker under repo-root .rigor.md)
// Shared StageLine component rendering `@tvastar/core` stage dots, 43-day project line,
// 30-day site-to-Retail clock, and zero-RAG rent-free band (H12, H17, DM-W315, DM-W317, DM-W345).
// Every colour dot/badge is paired with explicit text (`+Nd`, `10d`, `On track`, etc.).

import * as React from 'react';
import {
  DEFAULT_DAY_LIMITS_V1,
  STATUS_LIGHT,
  computeProjectLine,
  computeRentFreeBand,
  computeSiteToRetailClock,
  computeStageDot,
  type DayLimitsV1,
  type ProjectLineInput,
  type ProjectLineOutput,
  type RentFreeBandInput,
  type RentFreeBandOutput,
  type SiteToRetailClockInput,
  type SiteToRetailClockOutput,
  type StageDotInput,
  type StageDotOutput,
  type StatusLightCode,
} from '@tvastar/core';
import GeneratedStageLine, {
  FIXTURE_PROPS as STAGE_LINE_FIXTURE_PROPS,
} from '../generated/shared/StageLine';

export interface StageLineDotView {
  readonly key: string;
  readonly name: string;
  readonly shortName: string;
  readonly dateLabel: string;
  readonly dot: StageDotOutput;
}

export interface StageLineData {
  readonly dots: readonly StageLineDotView[];
  readonly projectLine: ProjectLineOutput;
  readonly siteToRetail: SiteToRetailClockOutput;
  /** Zero-RAG rent-free band metrics (DM-W315): never emits green/amber/red status codes. */
  readonly rentFreeBand: RentFreeBandOutput | null;
  readonly startDateLabel?: string;
  readonly endDateLabel?: string;
  readonly bufferRemainingDays?: number | null;
  readonly bufferTotalDays?: number | null;
  readonly dayLimitsVersionNo?: number | null;
}

export interface StageLineProps {
  readonly data?: StageLineData | null;
  readonly size?: 'desk' | 'phone' | 'row';
  readonly theme?: 'dark' | 'light';
  /** Fallback canvas preview props when live `data` is absent. */
  readonly at?: 'site' | 'design' | 'buy' | 'build' | 'open' | 'close' | 'live';
  readonly whole?: 'g' | 'a' | 'r';
}

export interface BuildStageLineInput {
  readonly stages: ReadonlyArray<{
    readonly key: string;
    readonly name: string;
    readonly shortName: string;
    readonly dateLabel: string;
    readonly input: StageDotInput;
  }>;
  readonly projectLine: ProjectLineInput;
  readonly siteToRetail: SiteToRetailClockInput;
  readonly rentFreeBand: RentFreeBandInput | null;
  readonly limits?: DayLimitsV1;
  readonly startDateLabel?: string;
  readonly endDateLabel?: string;
  readonly bufferRemainingDays?: number | null;
}

/** Deterministic helper computing a `StageLineData` view purely from `@tvastar/core`. */
export function buildStageLineFromCore(input: BuildStageLineInput): StageLineData {
  const limits = input.limits ?? DEFAULT_DAY_LIMITS_V1;
  const dots: StageLineDotView[] = input.stages.map((s) => ({
    key: s.key,
    name: s.name,
    shortName: s.shortName,
    dateLabel: s.dateLabel,
    dot: computeStageDot(s.input, limits.singleLimitAmberGraceDays),
  }));
  return {
    dots,
    projectLine: computeProjectLine(input.projectLine, limits),
    siteToRetail: computeSiteToRetailClock(input.siteToRetail, limits),
    rentFreeBand: input.rentFreeBand ? computeRentFreeBand(input.rentFreeBand) : null,
    startDateLabel: input.startDateLabel,
    endDateLabel: input.endDateLabel,
    bufferRemainingDays: input.bufferRemainingDays ?? null,
    bufferTotalDays: limits.bufferDays,
    dayLimitsVersionNo: limits.versionNo,
  };
}

function statusInk(code: StatusLightCode | null): string {
  switch (code) {
    case STATUS_LIGHT.ON_TRACK:
      return 'var(--text-success)';
    case STATUS_LIGHT.BEHIND:
      return 'var(--text-accent)';
    case STATUS_LIGHT.FLAGGED:
      return 'var(--text-danger)';
    case STATUS_LIGHT.NEUTRAL:
    default:
      return 'var(--border-strong)';
  }
}

function statusTextInk(code: StatusLightCode | null): string {
  switch (code) {
    case STATUS_LIGHT.ON_TRACK:
      return 'var(--text-success)';
    case STATUS_LIGHT.BEHIND:
      return 'var(--text-accent)';
    case STATUS_LIGHT.FLAGGED:
      return 'var(--text-danger)';
    case STATUS_LIGHT.NEUTRAL:
    default:
      return 'var(--text-muted)';
  }
}

function statusTextLabel(code: StatusLightCode | null): string {
  switch (code) {
    case STATUS_LIGHT.ON_TRACK:
      return 'On track';
    case STATUS_LIGHT.BEHIND:
      return 'Past usual';
    case STATUS_LIGHT.FLAGGED:
      return 'Past max';
    case STATUS_LIGHT.NEUTRAL:
      return 'No limit';
    default:
      return 'Not started';
  }
}

function formatProjectLineCopy(projectLine: ProjectLineOutput): string {
  if (projectLine.statusCode === null || projectLine.projectsDays === null) {
    return `${projectLine.planDays}-day plan not started`;
  }
  if (projectLine.daysOverPlan > 0) {
    return `${projectLine.labelText} (${projectLine.projectsDays}d vs ${projectLine.planDays}d plan)`;
  }
  return `Within ${projectLine.planDays}d plan (${projectLine.projectsDays}d)`;
}

function formatSiteToRetailCopy(clock: SiteToRetailClockOutput): string {
  switch (clock.state) {
    case 'not_handed_over':
      return '30d site-to-Retail: waiting for handover';
    case 'awaiting_pm_confirm': {
      const waitText = clock.pmWaitDays !== null ? ` (${clock.pmWaitDays}d wait)` : '';
      const pmLabel = clock.pmConfirmDot?.labelText ? ` · PM ${clock.pmConfirmDot.labelText}` : '';
      return `30d site-to-Retail: awaiting PM confirm${waitText}${pmLabel}`;
    }
    case 'completed':
      return clock.daysOverMax > 0
        ? `30d site-to-Retail: ${clock.labelText} (${clock.elapsedDays ?? 0}d, completed)`
        : `30d site-to-Retail: ${clock.elapsedDays ?? 0}d / 30d (completed)`;
    case 'running':
      return clock.daysOverMax > 0
        ? `30d site-to-Retail: ${clock.labelText} (${clock.elapsedDays ?? 0}d / 30d)`
        : `30d site-to-Retail: ${clock.elapsedDays ?? 0}d / 30d`;
  }
}

export function StageLine({
  data,
  size = 'desk',
  theme = 'dark',
  at = 'build',
  whole = 'g',
}: StageLineProps): React.ReactElement {
  // When no live core data is supplied, mount the compiled canvas board directly (E7, U0).
  if (!data) {
    return (
      <GeneratedStageLine
        {...STAGE_LINE_FIXTURE_PROPS}
        theme={theme}
        size={size}
        at={at}
        whole={whole}
      />
    );
  }

  const isRow = size === 'row';
  const isPhone = size === 'phone';
  const lineInk = statusInk(data.projectLine.statusCode);
  const lineTextInk = statusTextInk(data.projectLine.statusCode);
  const projectCopy = formatProjectLineCopy(data.projectLine);
  const siteToRetailCopy = formatSiteToRetailCopy(data.siteToRetail);
  const siteToRetailTextInk = statusTextInk(data.siteToRetail.statusCode);

  const activeDotIndex = data.dots.findIndex((d) => d.dot.visualState === 'ringed');
  const currentDot =
    activeDotIndex >= 0 ? data.dots[activeDotIndex] : data.dots[data.dots.length - 1];

  if (isRow) {
    const rowBadgeLabel = currentDot
      ? `${currentDot.shortName}${currentDot.dot.labelText ? ` ${currentDot.dot.labelText}` : ''}`
      : projectCopy;
    const rowBadgeInk = currentDot ? statusTextInk(currentDot.dot.statusCode) : lineTextInk;

    return (
      <div
        data-theme={theme}
        data-testid="stage-line-row"
        role="list"
        aria-label={`Compact stage progress — ${projectCopy}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--sp-3)',
          width: '100%',
          minWidth: 0,
          padding: 'var(--sp-2) 0',
          fontFamily: 'var(--font-brand)',
          color: 'var(--text-body)',
        }}
      >
        {data.startDateLabel ? (
          <span
            style={{
              fontSize: 'var(--ft-2)',
              fontWeight: 600,
              color: 'var(--text-muted)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {data.startDateLabel}
          </span>
        ) : null}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, data.dots.length)}, minmax(0, 1fr))`,
            alignItems: 'center',
            flex: '1 1 auto',
            maxWidth: '240px',
            minWidth: '108px',
          }}
        >
          {data.dots.map((entry, idx) => {
            const ink = statusInk(entry.dot.statusCode);
            const isHollow = entry.dot.visualState === 'hollow';
            const isRinged = entry.dot.visualState === 'ringed';
            return (
              <div
                key={entry.key}
                role="listitem"
                title={`${entry.name}: ${entry.dot.labelText || statusTextLabel(entry.dot.statusCode)}`}
                style={{
                  position: 'relative',
                  height: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {idx > 0 ? (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: '50%',
                      top: '7px',
                      height: '2px',
                      background: lineInk,
                      opacity: isHollow ? 0.35 : 1,
                    }}
                  />
                ) : null}
                {idx < data.dots.length - 1 ? (
                  <span
                    style={{
                      position: 'absolute',
                      left: '50%',
                      right: 0,
                      top: '7px',
                      height: '2px',
                      background: lineInk,
                      opacity: entry.dot.visualState === 'filled' ? 1 : 0.35,
                    }}
                  />
                ) : null}
                <span
                  style={{
                    position: 'relative',
                    width: isRinged ? '10px' : '7px',
                    height: isRinged ? '10px' : '7px',
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    background: isHollow ? 'transparent' : isRinged ? 'var(--surface-page)' : ink,
                    border: `1.5px solid ${ink}`,
                    outline: isRinged ? `1.5px solid ${ink}` : 'none',
                  }}
                />
              </div>
            );
          })}
        </div>

        {data.endDateLabel ? (
          <span
            style={{
              fontSize: 'var(--ft-2)',
              fontWeight: 600,
              color: 'var(--text-muted)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {data.endDateLabel}
          </span>
        ) : null}

        <span
          style={{
            marginLeft: 'auto',
            fontSize: 'var(--ft-2)',
            fontWeight: 700,
            color: rowBadgeInk,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {rowBadgeLabel}
          {data.projectLine.daysOverPlan > 0 ? ` · Plan ${data.projectLine.labelText}` : ''}
        </span>
      </div>
    );
  }

  const rf = data.rentFreeBand;
  const rfLostPct =
    rf && rf.rentFreeDays > 0
      ? Math.min(100, Math.round((rf.rentFreeDaysLostBeforeHandover / rf.rentFreeDays) * 100))
      : 0;

  return (
    <div
      data-theme={theme}
      data-testid="stage-line"
      style={{
        width: '100%',
        boxSizing: 'border-box',
        background: 'var(--surface-page)',
        color: 'var(--text-body)',
        fontFamily: 'var(--font-brand)',
        padding: isPhone ? 'var(--sp-3) var(--sp-2)' : 'var(--sp-3) 0',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-3)',
      }}
    >
      {/* Stage dots row (H12 + H17: every colour paired with text +Nd / Nd) */}
      <div
        role="list"
        aria-label="Stages of this store, with dates and pace"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(1, data.dots.length)}, minmax(0, 1fr))`,
        }}
      >
        {data.dots.map((entry, idx) => {
          const ink = statusInk(entry.dot.statusCode);
          const isHollow = entry.dot.visualState === 'hollow';
          const isRinged = entry.dot.visualState === 'ringed';
          const paceNote =
            entry.dot.labelText.length > 0
              ? entry.dot.labelText
              : isHollow
                ? ''
                : statusTextLabel(entry.dot.statusCode);

          return (
            <div
              key={entry.key}
              role="listitem"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--sp-2)',
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontSize: isPhone ? 'var(--ft-2)' : 'var(--ft-3)',
                  lineHeight: 1.272,
                  fontWeight: 700,
                  color: isHollow ? 'var(--text-muted)' : 'var(--text-heading)',
                  whiteSpace: 'nowrap',
                }}
              >
                {entry.dateLabel}
              </span>

              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {idx > 0 ? (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: '50%',
                      top: '9px',
                      height: '2px',
                      background: lineInk,
                      opacity: isHollow ? 0.35 : 1,
                    }}
                  />
                ) : null}
                {idx < data.dots.length - 1 ? (
                  <span
                    style={{
                      position: 'absolute',
                      left: '50%',
                      right: 0,
                      top: '9px',
                      height: '2px',
                      background: lineInk,
                      opacity: entry.dot.visualState === 'filled' ? 1 : 0.35,
                    }}
                  />
                ) : null}
                <span
                  role="img"
                  aria-label={`${entry.name}: ${statusTextLabel(entry.dot.statusCode)} ${paceNote}`.trim()}
                  style={{
                    position: 'relative',
                    width: isRinged ? '15px' : '10px',
                    height: isRinged ? '15px' : '10px',
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    background: isHollow ? 'transparent' : isRinged ? 'var(--surface-page)' : ink,
                    border: `2px solid ${ink}`,
                    outline: isRinged ? `2px solid ${ink}` : 'none',
                  }}
                />
              </div>

              <span
                style={{
                  fontSize: 'var(--ft-2)',
                  lineHeight: 1.272,
                  fontWeight: 600,
                  color: isRinged ? 'var(--text-heading)' : 'var(--text-muted)',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                {isPhone ? entry.shortName : entry.name}
              </span>

              <span
                style={{
                  fontSize: 'var(--ft-2)',
                  lineHeight: 1.272,
                  fontWeight: 700,
                  color: statusTextInk(entry.dot.statusCode),
                  textAlign: 'center',
                  minHeight: '14px',
                  whiteSpace: 'nowrap',
                }}
              >
                {paceNote}
              </span>
            </div>
          );
        })}
      </div>

      {/* 43-day project line & 30-day site-to-Retail summary row (DM-W268, DM-W317, DM-W345) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 'var(--sp-2) var(--sp-5)',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: 'var(--sp-2)',
          fontSize: 'var(--ft-2)',
          lineHeight: 1.35,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{ width: '14px', height: '2px', background: lineInk, display: 'inline-block' }} />
          <span style={{ color: 'var(--text-muted)' }}>43d project line:</span>
          <strong style={{ color: lineTextInk, fontWeight: 700 }}>{projectCopy}</strong>
        </span>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{ color: 'var(--text-muted)' }}>|</span>
          <strong style={{ color: siteToRetailTextInk, fontWeight: 700 }}>{siteToRetailCopy}</strong>
        </span>

        {data.projectLine.postDesignLandlordGapDays > 0 ? (
          <span style={{ color: 'var(--text-muted)' }}>
            Landlord gap (apart from 43d plan): {data.projectLine.postDesignLandlordGapDays}d
          </span>
        ) : null}

        {data.bufferRemainingDays !== null &&
        data.bufferRemainingDays !== undefined &&
        data.bufferTotalDays !== null &&
        data.bufferTotalDays !== undefined ? (
          <span style={{ marginLeft: 'auto', color: 'var(--text-muted)' }}>
            Buffer {data.bufferRemainingDays}/{data.bufferTotalDays}d
            {data.dayLimitsVersionNo ? ` · Limits v${data.dayLimitsVersionNo}` : ''}
          </span>
        ) : null}
      </div>

      {/* Zero-RAG rent-free band (DM-W315, DM-W346): strictly neutral tokens, NEVER amber/red/green */}
      {rf !== null ? (
        <div
          role="group"
          data-testid="rent-free-band"
          aria-label="Rent-free window, handover mark and rent start (neutral, zero RAG)"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-1)',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 'var(--sp-2)',
          }}
        >
          <div style={{ position: 'relative', width: '100%', height: '16px' }}>
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: '7px',
                height: '2px',
                background: 'var(--border-subtle)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                width: '100%',
                top: '4px',
                height: '8px',
                borderRadius: 'var(--r-pill, 999px)',
                background: 'var(--border-strong)',
                opacity: 0.45,
              }}
            />
            {rfLostPct > 0 ? (
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  width: `${rfLostPct}%`,
                  top: '4px',
                  height: '8px',
                  boxSizing: 'border-box',
                  borderRadius: 'var(--r-pill, 999px)',
                  background: 'var(--surface-inset)',
                  border: '1px dashed var(--text-muted)',
                }}
              />
            ) : null}
            {rf.handoverMarkDate !== null ? (
              <span
                title={`Confirmed handover: ${rf.handoverMarkDate}`}
                style={{
                  position: 'absolute',
                  left: `${rfLostPct}%`,
                  top: 0,
                  width: '2px',
                  height: '16px',
                  background: 'var(--text-heading)',
                }}
              />
            ) : null}
            <span
              title={`Rent starts: ${rf.rentStartDate}`}
              style={{
                position: 'absolute',
                right: 0,
                top: '3px',
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderBottom: '9px solid var(--text-heading)',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--sp-1) var(--sp-4)',
              fontSize: 'var(--ft-2)',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              <strong style={{ color: 'var(--text-heading)', fontWeight: 700 }}>
                Rent-free band (info only):
              </strong>{' '}
              {rf.rentFreeDaysLostBeforeHandover}d lost before handover · build ends{' '}
              {rf.daysBuildEndsAfterRentStarts}d after rent starts
            </span>
            <span style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>
              Rent-free {rf.rentFreeStartDate} to {rf.rentStartDate} ({rf.rentFreeDays}d) ·{' '}
              {rf.handoverMarkDate ? `Handover ${rf.handoverMarkDate}` : 'Handover unconfirmed'}
            </span>
          </div>
        </div>
      ) : null}

      {/* Accessible colour+word legend (H17) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 'var(--sp-2) var(--sp-4)',
          fontSize: 'var(--ft-2)',
          color: 'var(--text-muted)',
        }}
      >
        {[
          { word: 'On track', fill: 'var(--text-success)', ring: 'var(--text-success)' },
          { word: 'Past usual (+Nd)', fill: 'var(--text-accent)', ring: 'var(--text-accent)' },
          { word: 'Past max (+Nd)', fill: 'var(--text-danger)', ring: 'var(--text-danger)' },
          { word: 'Not started / No limit', fill: 'transparent', ring: 'var(--border-strong)' },
        ].map((item) => (
          <span
            key={item.word}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-1)', whiteSpace: 'nowrap' }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                boxSizing: 'border-box',
                background: item.fill,
                border: `1.5px solid ${item.ring}`,
              }}
            />
            {item.word}
          </span>
        ))}
      </div>
    </div>
  );
}

export default StageLine;
