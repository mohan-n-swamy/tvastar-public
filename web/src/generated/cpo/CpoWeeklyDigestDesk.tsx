// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoWeeklyDigestDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoWeeklyDigestDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, DataTable, DefinitionsPanel, EmptyState, ExportMenu, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoWeeklyDigestDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2527}

class CpoWeeklyDigestDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2527px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Weekly facility health digest"} breadcrumbs={"Views / Insights"} subtitle={R(v," topSub ")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      {"Profile"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <nav aria-label={"Facility reports"} className={"rep-nav"}>
                  {"\n        "}
                  <a href={"ProgrammeProgressDesk.dc.html"}>
                    {"Programme progress"}
                  </a>
                  {"\n        "}
                  <a href={"CpoAnalyticsDesk.dc.html"}>
                    {"SLA adherence"}
                  </a>
                  {"\n        "}
                  <a href={"CpoCostTcoDesk.dc.html"}>
                    {"Upkeep cost & BOQ variance"}
                  </a>
                  {"\n        "}
                  <a href={"CpoHealthMatrixDesk.dc.html"}>
                    {"Facility health matrix"}
                  </a>
                  {"\n        "}
                  <a href={"CpoWeeklyDigestDesk.dc.html"} className={"is-on"}>
                    {"Weekly Monday digest"}
                  </a>
                  {"\n      "}
                </nav>
                {"\n\n      "}
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Dispatch retry needed"}>
                        {"Slack or email resend did not complete. Stored Monday snapshot remains live below and safe to retry."}
                      </__DS.Alert>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
                        {"Try again"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showOffline ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                    {"\n          "}
                    <span style={{"width":"26px","flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Showing stored digest for Week of Mon 23 Nov 2026. Test send and resend require a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"No digest snapshot generated yet."}
                    </span>
                    {" Pick a completed Monday week to view all 7 sections."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"mail"} title={"No weekly digest for this selection"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"The Monday 09:00 IST worker builds idempotent 7-section snapshots for every completed week."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"calendar"}>
                          {"Select latest week"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Digest week and dispatch controls"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"224px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Digest week"} options={R(v," weeks ")} defaultValue={"Week of Mon 23 Nov 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"40px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"color":"var(--text-success)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"circle-check"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                        <span style={{"fontWeight":"700"}}>
                          {"Sent to #facility-health-reports & 8 leaders Mon 09:00 IST"}
                        </span>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Digest dispatch"} title={"Idempotent Monday 09:00 IST job"} text={"Worker builds one frozen snapshot per week and posts to Slack #facility-health-reports plus leadership email. Resend reuses the snapshot."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"mail"}>
                        {"Send test to me"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"share-2"}>
                        {"Resend digest now"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"01 Executive headline"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"01 · Executive headline (16 to 22 Nov 2026)"}
                    </h2>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Backlog fell by 7"}
                      </span>
                      {" (64 opened, 71 closed); "}
                      <span style={{"fontWeight":"700"}}>
                        {"E1 to E2 met rose +6.2 pts"}
                      </span>
                      {" while Ridgeview ISP stays chronic."}
                    </p>
                    {"\n        "}
                    <div role={"group"} aria-label={"Digest headline KPIs"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                      {"\n          "}
                      {Arr(R(v," headlineKpis ")).map((__it, __i) => { const v12 = { ...v, "k": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={S(Rs(v12,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," k.rule ","; padding-left: "," k.pad ",""]))}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," k.label ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["display: flex; align-items: center; gap: var(--sp-2); color: "," k.ink ",""]))}>
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v12," k.icon ")} size={R(v12," twenty ")} />
                                </span>
                              </span>
                              <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                {T(v12," k.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," k.sub ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"02 Six-week volume and breach BarChart"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"02 · Six-week volume & breach trend (19 Oct to 23 Nov 2026)"}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"Weekly intake volume (issues)"} subtitle={"Deduplicated issues opened per Monday-to-Sunday week across 79 sites"} series={R(v," volSeries ")} source={"Week of 23 Nov dropped to 64 issues (-11.1% vs prior week)."}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," volData ")} max={R(v," ninety ")} height={R(v," chartH ")} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"Weekly containment breaches"} subtitle={"Issues missing E1 (8 h) through E5 (14 d) containment deadline"} series={R(v," breachSeries ")} source={"Breaches fell from 41 (02 Nov) to 24 (23 Nov) after camera containment rollout."}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," breachData ")} max={R(v," fifty ")} height={R(v," chartH ")} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"03 Eight-indicator scorecard"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"03 · Eight-indicator leadership scorecard"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Eight-indicator scorecard"} title={"Percentiles & paired counts"} text={"All 8 weekly leadership indicators show numerator/denominator pairs or P50/P90 hours against ratified Policy Matrix v1 targets."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Eight-indicator scorecard table"}>
                      {"\n          "}
                      <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                        <__DS.DataTable columns={R(v," indCols ")} rows={R(v," indRows ")} />
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"04 Month-to-date vs prior 2 months"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"04 · Month-to-date vs prior 2 months (Nov MTD vs Oct & Sep 2026)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Month-to-date comparison table"}>
                      {"\n          "}
                      <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                        <__DS.DataTable columns={R(v," mtdCols ")} rows={R(v," mtdRows ")} />
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"05 City, site-kind and trade splits"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"05 · City, site-kind & trade splits (64 issues opened this week)"}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                      {"\n          "}
                      {Arr(R(v," splitColumns ")).map((__it, __i) => { const v12 = { ...v, "col": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," col.heading ")}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," col.items ")).map((__it, __i) => { const v15 = { ...v12, "it": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                                    {T(v15," it.k ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={S(Rs(v15,["font-size: var(--ft-3); color: "," it.ink ","; font-weight: 700"]))}>
                                    {T(v15," it.v ")}
                                  </span>
                                  {"\n                "}
                                </div>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"06 Sev 1 to 2 and contractor DLP highlights"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"06 · Sev 1 to 2 & contractor DLP highlights"}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start"}}>
                      {"\n          "}
                      {Arr(R(v," highlightGroups ")).map((__it, __i) => { const v12 = { ...v, "hg": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column"}}>
                            {"\n              "}
                            <span style={{"paddingBottom":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," hg.title ")}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," hg.rows ")).map((__it, __i) => { const v15 = { ...v12, "h": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <div style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr)","columnGap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                                  {"\n                  "}
                                  <span style={S(Rs(v15,["padding-top: var(--sp-1); color: "," h.ink ","; display: inline-flex"]))}>
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <__DS.Icon name={R(v15," h.icon ")} size={R(v15," sixteen ")} />
                                    </span>
                                  </span>
                                  {"\n                  "}
                                  <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v15," h.lead ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                      {T(v15," h.detail ")}
                                    </span>
                                    {"\n                  "}
                                  </span>
                                  {"\n                "}
                                </div>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"07 Top chronic hotspot and over-ceiling chains"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"07 · Top chronic hotspot & over-ceiling chains (click to open dossier)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Chronic hotspot and over-ceiling chains"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) 168px minmax(0, 1.4fr) minmax(0, 1.3fr) 18px","columnGap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Site · Component"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Chain kind"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Evidence & BOQ benchmark"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Required leadership action"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," chainRows ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," c.href ")} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) 168px minmax(0, 1.4fr) minmax(0, 1.3fr) 18px","columnGap":"var(--sp-3)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," c.siteComp ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," c.kindInk ",""]))}>
                              {T(v12," c.kind ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," c.evidence ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," c.action ")}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.DefinitionsPanel title={"Definitions, formulas and sources"} items={R(v," defItems ")} notes={"Pack readers membership is managed via 1-calendar-day Tool Admin request on Programme packs."} sources={"Frozen weekly snapshot generated Mon 23 Nov 2026, 09:00 IST from Tvastar issue, cost and retention ledgers."} />
                  </span>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"reports"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n\n      "}
                </>) : null}
                {"\n    "}
              </main>
              {"\n  "}
            </div>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", head = "var(--text-heading)", barN = "var(--border-strong)";
const tk = (n) => "#" + n;
const cell = (i) => ({ rule: i === 0 ? "0" : "1px solid var(--border-subtle)", pad: i === 0 ? "0" : "var(--sp-4)" });
const headlineKpis = [
  { label: "Opened this week", icon: "wrench", n: "64 issues", sub: "-8 vs prior wk · 49 ServiceHub, 15 Lab/Off", ink: head, ...cell(0) },
  { label: "Closed & verified", icon: "circle-check", n: "71 issues", sub: "Net backlog -7 · 100% SM confirmed", ink: G, ...cell(1) },
  { label: "E1 to E2 met", icon: "alarm-clock", n: "38.1%", sub: "16 of 42 met · +6.2 pts vs prior wk", ink: R, ...cell(2) },
  { label: "Verified week spend", icon: "indian-rupee", n: "₹1.18 L", sub: "31 of 36 costed · ₹42k DLP saved", ink: head, ...cell(3) }
];
const indCols = [
  { key: "ind", label: "Indicator", min: 204, flex: 1.5 },
  { key: "cur", label: "Week of 23 Nov", min: 132, align: "right" },
  { key: "prev", label: "Prior week", min: 128, align: "right" },
  { key: "base", label: "12-mo baseline", min: 128, align: "right" },
  { key: "target", label: "Policy target", min: 118, align: "right" },
  { key: "verdict", label: "Reading", min: 138 }
];
const ir = (ind, cur, prev, base, target, verdict) => ({ ind, cur, prev, base, target, verdict });
const indRows = [
  ir("01. E1 (8 h) containment met", "27.3% (3 of 11)", "20.0% (2 of 10)", "21.4% (46/215)", ">=85.0%", "Behind (+7.3 pts)"),
  ir("02. E2 (24 h) containment met", "41.9% (13 of 31)", "34.4% (11 of 32)", "30.9% (142/460)", ">=85.0%", "Improving (+7.5 pts)"),
  ir("03. Closure latency (P50 / P90)", "61.4 h / 492.0 h", "68.0 h / 540.2 h", "74.9 h / 686.6 h", "<=72.0 h P50", "Met P50 (-6.6 h)"),
  ir("04. Failed-fix reopen rate (<=30 d)", "5.6% (4 of 71)", "8.8% (6 of 68)", "7.9% (150/1,893)", "<=5.0%", "Near target (-3.2 pts)"),
  ir("05. Chronic repeat share (>=3x)", "35.9% (23 of 64)", "38.9% (28 of 72)", "40.0% (469/1,173)", "<=20.0%", "High (-3.0 pts)"),
  ir("06. Verified cost coverage", "86.1% (31 of 36)", "80.9% (38 of 47)", "78.4% (rolling)", ">=90.0%", "Improving (+5.2 pts)"),
  ir("07. Over-ceiling bill share", "6.5% (2 of 31)", "7.9% (3 of 38)", "8.4% (rolling)", "CPO ratified", "Controlled (2 ratified)"),
  ir("08. Honesty queue open rows", "3 rows", "7 rows", "6 rows P50", "<=2 calendar d", "On pace (-4 rows)")
];
const mtdCols = [
  { key: "metric", label: "Month-to-date metric", min: 210, flex: 1.5 },
  { key: "nov", label: "Nov 2026 MTD (23 d)", min: 148, align: "right" },
  { key: "oct", label: "Oct 2026 (full)", min: 140, align: "right" },
  { key: "sep", label: "Sep 2026 (full)", min: 140, align: "right" },
  { key: "delta", label: "Pace vs Oct", min: 152 }
];
const mr = (metric, nov, oct, sep, delta) => ({ metric, nov, oct, sep, delta });
const mtdRows = [
  mr("Issues opened (all site kinds)", "221 issues", "312 issues", "298 issues", "-7.6% daily pace"),
  mr("All-band containment met", "53.6% (112 of 209)", "50.4% (151 of 300)", "47.9% (136 of 284)", "+3.2 pts vs Oct"),
  mr("Closure hours (P50 / P90)", "64.8 h / 518.0 h", "71.2 h / 612.4 h", "76.5 h / 668.0 h", "-6.4 h faster P50"),
  mr("ServiceHub repeat fault share", "38.2% (68 of 178)", "41.4% (101 of 244)", "42.1% (99 of 235)", "-3.2 pts repeat drop"),
  mr("Verified upkeep spend & DLP saved", "₹4.82 L · ₹1.64 L DLP", "₹6.14 L · ₹1.12 L DLP", "₹5.88 L · ₹0.84 L DLP", "+₹0.52 L more DLP held")
];
const splitColumns = [
  { heading: "By city (64 opened)", items: [
    { k: "Bengaluru (34 ServiceHub, 3 Lab)", v: "28 (43.8%) · 9 late", ink: head },
    { k: "Hyderabad (26 ServiceHub, 1 Lab)", v: "22 (34.4%) · 11 late", ink: R },
    { k: "Delhi NCR (10 ServiceHub, 1 Lab)", v: "10 (15.6%) · 3 late", ink: head },
    { k: "Mumbai (4 ServiceHub)", v: "4 (6.3%) · 1 late", ink: G }
  ]},
  { heading: "By site kind (64 opened)", items: [
    { k: "ServiceHub collection centres (74)", v: "49 (76.6%) · 20 late", ink: R },
    { k: "Diagnostics labs (5)", v: "10 (15.6%) · 3 late", ink: A },
    { k: "Regional offices (4)", v: "3 (4.7%) · 1 late", ink: head },
    { k: "Logistics hubs (6)", v: "2 (3.1%) · 0 late", ink: G }
  ]},
  { heading: "By trade (64 opened)", items: [
    { k: "IT (routers, printers, CCTV)", v: "18 (28.1%) · 8 late", ink: R },
    { k: "HVAC (split AC, cold chain)", v: "16 (25.0%) · 7 late", ink: A },
    { k: "Electrical (DB, UPS, LED)", v: "12 (18.8%) · 4 late", ink: head },
    { k: "Plumbing & Civil", v: "18 (28.1%) · 5 late", ink: head }
  ]}
];
const highlightGroups = [
  { title: "Sev 1 to 2 containment callouts (42 closed, 16 met)", rows: [
    { icon: "alarm-clock", ink: R, lead: tk("003391") + " Ridgeview ServiceHub · Sev 1 fiber outage (+19.5 h late)", detail: "5th link drop in 42 days; promised ISP visit missed, escalated to dual-WAN swap." },
    { icon: "triangle-alert", ink: A, lead: tk("003402") + " Westside 4 ServiceHub · Sev 1 split AC leak (+14.2 h late)", detail: "Collection bay 1 paused; replacement indoor unit ratified at ₹86,500 (+7.0% vs BOQ)." },
    { icon: "circle-check", ink: G, lead: tk("003376") + " BLR Lab 2 · Sev 1 cold-chain UPS contained in 5.4 h", detail: "Met 8 h E1 target with rear-camera containment proof; OEM battery bank swap scheduled." }
  ]},
  { title: "Contractor DLP & OEM warranty recoveries (₹42,000 this week)", rows: [
    { icon: "shield-check", ink: G, lead: "Westside 4 ServiceHub · ₹24,000 held against GC build retention", detail: "Reception ceiling dampness & toilet door closer routed to build vendor at ₹0 ORG bill." },
    { icon: "shield-check", ink: G, lead: "Hillcrest 1 ServiceHub · ₹18,000 held on plumbing shaft seepage", detail: "Flagged inside 12-month Ch 6 retention window; BIS IS 3067 10 d cure clock active." },
    { icon: "badge-check", ink: G, lead: "BLR Lab 2 · ₹36,000 covered under OEM chiller AMC", detail: "Asset QR scan matched active AMC expiry; zero-cost reason verified before closure." }
  ]}
];
const chainRows = [
  { siteComp: "Ridgeview ServiceHub · Internet router", kind: "Chronic hotspot (5x)", kindInk: R, evidence: "Median gap 11 d · 27 of 108 store issues in IT", action: "Approve secondary ISP & QR asset tag", href: "CpoHealthMatrixDesk.dc.html" },
  { siteComp: "Westside 4 ServiceHub · AC split indoor", kind: "Over-ceiling + 3x", kindInk: A, evidence: "₹86,500 actual vs ₹80,812 List 62 BOQ ceiling (+7.0%)", action: "CPO ratified; inspect condensate slope", href: "CpoCostTcoDesk.dc.html" },
  { siteComp: "Midtown 3 ServiceHub · Basin drain", kind: "Failed fix (7 d)", kindInk: R, evidence: "Reopened 7 d after flush (" + tk("003204") + " -> " + tk("003388") + ")", action: "Enforce zero-bill vendor trap replacement", href: "CpoIssueDossierDesk.dc.html" },
  { siteComp: "BLR Lab 2 · Cold-chain UPS", kind: "Lab Sev 1 chain (3x)", kindInk: A, evidence: "18 d apart · 29.4 h/mo Sev 1 to 2 proxy", action: "Complete OEM battery bank swap Thu 03 Dec", href: "CpoIssueDossierDesk.dc.html" }
];
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, fifty: 50, ninety: 90, chartH: 136,
  topSub: "VP of Projects · Week of Mon 23 Nov 2026 · " + (st === "empty" ? "No snapshot" : "7 sections · Dispatched Mon 09:00 IST"),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  weeks: ["Week of Mon 23 Nov 2026", "Week of Mon 16 Nov 2026", "Week of Mon 09 Nov 2026", "Week of Mon 02 Nov 2026"],
  headlineKpis,
  volSeries: [{ label: "Prior 5 weeks", colour: barN }, { label: "Selected week", colour: G }],
  volData: [["19 Oct", 78, barN], ["26 Oct", 74, barN], ["02 Nov", 81, barN], ["09 Nov", 69, barN], ["16 Nov", 72, barN], ["23 Nov", 64, G]].map((x) => ({ label: x[0], value: x[1], colour: x[2] })),
  breachSeries: [{ label: "Above 30 breaches", colour: R }, { label: "25 to 30", colour: A }, { label: "Under 25", colour: G }],
  breachData: [["19 Oct", 39, R], ["26 Oct", 36, R], ["02 Nov", 41, R], ["09 Nov", 31, R], ["16 Nov", 29, A], ["23 Nov", 24, G]].map((x) => ({ label: x[0], value: x[1], colour: x[2] })),
  indCols, indRows, mtdCols, mtdRows, splitColumns, highlightGroups, chainRows,
  defItems: [
    { term: "Idempotent Monday 09:00 IST run", definition: "Cron worker locks on week_start_ist, stores all 7 sections once, and logs Slack and email receipts.", formula: "Key: UNIQUE (week_start_ist)" },
    { term: "Send test vs Resend now", definition: "Send test delivers only to the signed-in caller; Resend dispatches the stored snapshot to #facility-health-reports and 8 leaders.", formula: "Zero recomputation drift on resend" },
    { term: "Net backlog delta", definition: "Opened issues minus Store Manager confirmed closures inside the Monday-to-Sunday IST window.", formula: "64 opened - 71 closed = -7 net" },
    { term: "DLP & BOQ feed", definition: "Pulls verified Ch 6 build-retention holds and List 62 Nagarabhavi BOQ ceiling variances into Sections 06 and 07.", formula: "Nov MTD: ₹1.64 L DLP saved" }
  ]
};
}
}

export default CpoWeeklyDigestDesk
