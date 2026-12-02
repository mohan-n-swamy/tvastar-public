// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoAnalyticsDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoAnalyticsDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, DataTable, DefinitionsPanel, EmptyState, ExportMenu, Icon, LineChart, NavRail, Select, Tabs, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoAnalyticsDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1894}

class CpoAnalyticsDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1894px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Facility SLA adherence"} breadcrumbs={"Views / Insights"} subtitle={R(v," topSub ")} />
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
                  <a href={"CpoAnalyticsDesk.dc.html"} className={"is-on"}>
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
                  <a href={"CpoWeeklyDigestDesk.dc.html"}>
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
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh SLA adherence figures. Last loaded baseline and active filters stay below."}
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
                      {" Showing SLA figures saved Mon 30 Nov, 10:40 IST. Live exports require a connection."}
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
                      {"No facility issues match."}
                    </span>
                    {" Clear filters to inspect fleet SLA adherence."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"gauge"} title={"No closed or breached issues in this slice"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Reset zone, city, site kind or trade filters to view the 1,893 closed issues baseline."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"x"}>
                          {"Clear filters"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"118px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Zone"} options={R(v," zones ")} defaultValue={"All zones"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"114px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Site kind"} options={R(v," siteKinds ")} defaultValue={"All kinds"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"120px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Trade"} options={R(v," trades ")} defaultValue={"All trades"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"132px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periods ")} defaultValue={"12 mo baseline"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"40px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"SLA filters"} title={"24/7 calendar-hour clocks"} text={"Containment clocks (E1 8 h to E5 14 d) run 24/7 raw calendar hours in IST. Filters respect role and city access."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                    </span>
                    {"\n        "}
                    <a href={"CpoIssueDossierDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {T(v," primaryLabel ")}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"21.4% of E1"}
                    </span>
                    {" (46 of 215) met 8 h containment. Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {T(v," worstTicket ")}
                      {" Ridgeview ServiceHub"}
                    </span>
                    {" (+19.5 h late)."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline SLA figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={"#breaches"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v11," f.icon ")} size={R(v11," twenty ")} />
                                </span>
                              </span>
                              <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                {T(v11," f.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Adherence matrix"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Adherence matrix (E1 to E5)"}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Low-sample rule"} title={"Under 12 closed withheld"} text={"Any cell with fewer than 12 closed issues withholds its percentage as <12 sample withheld so small counts never distort SLA rankings."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tabs tabs={R(v," matrixTabs ")} active={R(v," activeMatrixTab ")} onSelect={R(v," onSelectMatrixTab ")} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Band adherence matrix"}>
                      {"\n          "}
                      <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                        <__DS.DataTable columns={R(v," matrixCols ")} rows={R(v," matrixRows ")} caption={"Every cell pairs percent met with closed numerator and denominator (E4 = 7 d, E5 = 14 d)."} />
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","paddingTop":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700"}}>
                          {"E4 (7 d) met: 65.8%"}
                        </span>
                        {" (389 of 591) · "}
                        <span style={{"fontWeight":"700"}}>
                          {"E5 (14 d) met: 78.6%"}
                        </span>
                        {" (164 of 209)"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-danger)","fontWeight":"600"}}>
                        {"ServiceHub overall breach: 61.1% (665 of 1,089)"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Monthly containment compliance trend"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ChartFrame title={"Monthly containment compliance (%)"} subtitle={"Share of closed issues meeting band clock (Jun to Nov 2026)"} series={R(v," trendSeries ")} source={"1,893 closed issues across 79 sites; camera-stamped containment settles E1 to E5."}>
                        {"\n          "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.LineChart data={R(v," trendData ")} min={R(v," zero ")} max={R(v," hundred ")} height={R(v," lineH ")} tone={"var(--text-success)"} benchmark={R(v," eighty ")} benchmarkLabel={"80% target"} format={R(v," pctFmt ")} />
                        </span>
                        {"\n        "}
                      </__DS.ChartFrame>
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ChartFrame title={"Containment met by band (%)"} subtitle={"12-month fleet baseline across E1 (8 h) through E5 (14 d)"} series={R(v," bandSeries ")} source={"E1 (215), E2 (460), E3 (418), E4 (591), E5 (209) closed issues."}>
                        {"\n          "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.BarChart data={R(v," bandData ")} max={R(v," hundred ")} height={R(v," barH ")} format={R(v," pctFmt ")} />
                        </span>
                        {"\n        "}
                      </__DS.ChartFrame>
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"breaches"} aria-label={"Worst open breaches"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Worst open breaches (ordered by containment due, showing top 6 of 14)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Containment breaches"} title={"Containment vs restoration"} text={"Ordered by hours past containment due. Marking an issue contained with a stamped photo stops this clock while BIS cure runs."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"3,046 cumulative tickets · 14 breached open now"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Worst open breaches table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"86px minmax(0, 1.15fr) minmax(0, 1.55fr) 114px 118px minmax(0, 1.2fr) 18px","columnGap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Ticket"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Site"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Trade · Component · Fault"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Sev & band"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Overdue"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Executor"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," breaches ")).map((__it, __i) => { const v12 = { ...v, "b": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"CpoIssueDossierDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: 86px minmax(0, 1.15fr) minmax(0, 1.55fr) 114px 118px minmax(0, 1.2fr) 18px; column-gap: var(--sp-3); align-items: center; min-height: 54px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-left: 1.5px solid "," b.edge ","; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," b.ticket ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," b.site ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," b.cityKind ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," b.compFault ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," b.tradeImpact ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," b.sevInk ",""]))}>
                                {T(v12," b.sevBand ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," b.clock ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","color":"var(--text-danger)"}}>
                              {"\n                "}
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700"}}>
                                {T(v12," b.overdue ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," b.executor ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," b.execSub ")}
                              </span>
                              {"\n              "}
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
                    <__DS.DefinitionsPanel title={"Definitions, formulas and sources"} items={R(v," defItems ")} notes={"Percentages always show closed numerator and denominator. Slices under 12 closed issues withhold percentages."} sources={"Tvastar facility issue ledger synced with osTicket (1,893 closed of 3,046 cumulative tickets as of Mon 30 Nov 2026)."} />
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

constructor(props) {
  super(props);
  this.state = { matrixTab: "city" };
  this._onMatrixTab = (id) => this.setState({ matrixTab: id });
}
renderVals() {
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", head = "var(--text-heading)";
const tk = (n) => "#" + n;
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const figures = [
  { label: "E1 (8 h) met", icon: "alarm-clock", n: "21.4%", sub: "46 of 215 met · 89% ServiceHub Sev 1 breached", ink: R, hasTip: true, tipAbout: "E1 8-hour band", tipTitle: "Business-stopping containment", tipText: "8 raw calendar hours from intake to stamped containment proof. Across OCCs, 191 of 215 Sev 1 issues breached.", ...cell(0) },
  { label: "E2 (24 h) met", icon: "triangle-alert", n: "30.9%", sub: "142 of 460 closed · Safety & impaired", ink: R, hasTip: false, ...cell(1) },
  { label: "E3 (72 h) met", icon: "hourglass", n: "48.8%", sub: "204 of 418 closed · Customer impression", ink: A, hasTip: false, ...cell(2) },
  { label: "P50 / P90 closure", icon: "clock", n: "74.9 h / 686.6 h", sub: "1,893 closed, never averages · 406 >14 d", ink: head, hasTip: true, tipAbout: "Closure percentiles", tipTitle: "P50 and P90 only", tipText: "Median 74.9 h and 90th percentile 686.6 h across 1,893 closed issues (never averages). 21.4% (406 of 1,893) exceeded 336 h.", ...cell(3) }
];
const cityRows = [
  { slice: "Bengaluru (912)", e1: "24.1% (28/116)", e2: "33.8% (75/222)", e3: "52.0% (104/200)", e4: "68.4% (171/250)", e5: "81.5% (101/124)", p50p90: "68.2 h / 612.0 h" },
  { slice: "Hyderabad (614)", e1: "16.9% (13/77)", e2: "26.8% (41/153)", e3: "44.2% (61/138)", e4: "62.7% (104/166)", e5: "75.0% (60/80)", p50p90: "88.4 h / 742.5 h" },
  { slice: "Delhi NCR (284)", e1: "27.8% (5/18)", e2: "32.9% (23/70)", e3: "49.2% (32/65)", e4: "65.1% (82/126)", e5: "<12 sample withheld (n=5)", p50p90: "71.0 h / 648.0 h" },
  { slice: "Mumbai (83)", e1: "<12 sample withheld (n=4)", e2: "20.0% (3/15)", e3: "46.7% (7/15)", e4: "65.3% (32/49)", e5: "<12 sample withheld (n=0)", p50p90: "79.5 h / 704.2 h" }
];
const kindRows = [
  { slice: "ServiceHub (1,089 · 74 sites)", e1: "11.2% (18/161)", e2: "27.4% (78/285)", e3: "45.1% (110/244)", e4: "63.2% (184/291)", e5: "76.9% (83/108)", p50p90: "84.6 h / 728.4 h" },
  { slice: "Lab (492 · 5 sites)", e1: "52.1% (25/48)", e2: "38.5% (42/109)", e3: "55.4% (62/112)", e4: "70.1% (115/164)", e5: "81.4% (48/59)", p50p90: "58.0 h / 540.2 h" },
  { slice: "Office (228 · 4 sites)", e1: "<12 sample withheld (n=4)", e2: "34.6% (18/52)", e3: "52.1% (25/48)", e4: "66.7% (64/96)", e5: "82.1% (23/28)", p50p90: "69.4 h / 618.0 h" },
  { slice: "Hub (84 · 6 sites)", e1: "<12 sample withheld (n=2)", e2: "28.6% (4/14)", e3: "50.0% (7/14)", e4: "65.0% (26/40)", e5: "71.4% (10/14)", p50p90: "77.2 h / 664.5 h" }
];
const tab = (this.state && this.state.matrixTab) || "city";
const matrixCols = [
  { key: "slice", label: tab === "city" ? "City (closed)" : "Site kind (closed)", min: 130, flex: 1.3 },
  { key: "e1", label: "E1 (8 h)", min: 98 },
  { key: "e2", label: "E2 (24 h)", min: 96 },
  { key: "e3", label: "E3 (72 h)", min: 96 },
  { key: "e4", label: "E4 (7 d)", min: 96 },
  { key: "e5", label: "E5 (14 d)", min: 112 },
  { key: "p50p90", label: "P50 / P90", min: 112, align: "right" }
];
const breaches = [
  { ticket: tk("003391"), site: "Ridgeview ServiceHub", cityKind: "Hyderabad · ServiceHub", compFault: "Internet router · Link down", tradeImpact: "IT · Billing & diagnostics stopped", sevBand: "Sev 1 · E1", clock: "8 h limit", sevInk: R, overdue: "+19.5 h late", executor: "HYD ISP vendor", execSub: "Promised visit missed · Chased", edge: head },
  { ticket: tk("003402"), site: "Westside 4 ServiceHub", cityKind: "Bengaluru · ServiceHub", compFault: "AC split indoor · Water leakage", tradeImpact: "HVAC · Collection bay impaired", sevBand: "Sev 1 · E1", clock: "8 h limit", sevInk: R, overdue: "+14.2 h late", executor: "BLR HVAC vendor", execSub: "Technician dispatched 09:15 IST", edge: "var(--surface-page)" },
  { ticket: tk("003418"), site: "BLR Lab 2", cityKind: "Bengaluru · Lab", compFault: "Cold-chain UPS · Battery fault", tradeImpact: "Electrical · Sample bay backup risk", sevBand: "Sev 1 · E1", clock: "8 h limit", sevInk: R, overdue: "+9.8 h late", executor: "City FM (Bengaluru)", execSub: "Awaiting stamped containment proof", edge: "var(--surface-page)" },
  { ticket: tk("003427"), site: "Midtown 3 ServiceHub", cityKind: "Bengaluru · ServiceHub", compFault: "Phlebotomy basin · Drain choke", tradeImpact: "Plumbing · Safety & hygiene floor", sevBand: "Sev 2 · E2", clock: "24 h limit", sevInk: R, overdue: "+8.4 h late", executor: "BLR plumbing vendor", execSub: "Promised visit 12:30 IST today", edge: "var(--surface-page)" },
  { ticket: tk("003435"), site: "Hillcrest 1 ServiceHub", cityKind: "Hyderabad · ServiceHub", compFault: "MCB / DB breaker · Frequent trip", tradeImpact: "Electrical · Reception circuit", sevBand: "Sev 2 · E2", clock: "24 h limit", sevInk: R, overdue: "+6.1 h late", executor: "HYD electrical vendor", execSub: "Assigned · Part check in progress", edge: "var(--surface-page)" },
  { ticket: tk("003449"), site: "Oakridge 5 ServiceHub", cityKind: "Bengaluru · ServiceHub", compFault: "Reception ceiling · Dampness", tradeImpact: "Civil · Customer impression", sevBand: "Sev 3 · E3", clock: "72 h limit", sevInk: A, overdue: "+4.0 h late", executor: "Build GC (DLP hold)", execSub: "Held against Ch 6 build retention", edge: "var(--surface-page)" }
];
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, zero: 0, eighty: 80, hundred: 100, lineH: 132, barH: 124,
  topSub: "VP of Projects · All zones · " + (st === "empty" ? "0 issues" : "1,893 closed, 14 breached open") + " · Mon 30 Nov 2026, 10:40 IST",
  primaryLabel: "Open worst breach (" + tk("003391") + ")",
  worstTicket: tk("003391"),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  zones: ["All zones", "South", "North & West"],
  cities: ["All cities", "Bengaluru", "Hyderabad", "Delhi NCR", "Mumbai"],
  siteKinds: ["All kinds", "ServiceHub", "Lab", "Office", "Hub"],
  trades: ["All trades", "IT", "HVAC", "Electrical", "Plumbing", "Civil"],
  periods: ["12 mo baseline", "Nov 2026", "Q4 2026", "Last 30 d"],
  figures,
  matrixTabs: [{ id: "city", label: "By city", count: 4 }, { id: "kind", label: "By site kind", count: 4 }],
  activeMatrixTab: tab,
  onSelectMatrixTab: this._onMatrixTab,
  matrixCols,
  matrixRows: tab === "city" ? cityRows : kindRows,
  trendSeries: [{ label: "Containment met %", colour: G }, { label: "80% target", colour: "var(--chart-axis)" }],
  trendData: [
    { label: "Jun", value: 41.2 }, { label: "Jul", value: 43.8 }, { label: "Aug", value: 45.1 },
    { label: "Sep", value: 47.9 }, { label: "Oct", value: 50.4 }, { label: "Nov", value: 53.6 }
  ],
  bandSeries: [{ label: "Below 40%", colour: R }, { label: "40% to 69%", colour: A }, { label: "70%+", colour: G }],
  bandData: [
    { label: "E1 (8h)", value: 21.4, colour: R },
    { label: "E2 (24h)", value: 30.9, colour: R },
    { label: "E3 (72h)", value: 48.8, colour: A },
    { label: "E4 (7d)", value: 65.8, colour: A },
    { label: "E5 (14d)", value: 78.6, colour: G }
  ],
  pctFmt: (v) => v + "%",
  breaches,
  defItems: [
    { term: "Containment clock (E1 to E5)", definition: "Raw 24/7 calendar hours from issue intake to rear-camera containment proof.", formula: "E1=8h, E2=24h, E3=72h, E4=168h (7d), E5=336h (14d)" },
    { term: "BIS restoration cure clock", definition: "Runs after containment when plaster, concrete or waterproofing cure applies (7 d to 28 d).", formula: "IS 1661=168h, IS 3067=240h, IS 456=336h, IS 2395=672h" },
    { term: "P50 & P90 closure hours", definition: "50th and 90th percentile hours from intake to Store Manager confirmed closure; never averages.", formula: "Baseline: P50 74.9 h, P90 686.6 h (n = 1,893)" },
    { term: "Low-sample withholding", definition: "Cells with fewer than 12 closed issues withhold SLA % to prevent noisy small-sample swings.", formula: "Shown when closed_count < 12" }
  ]
};
}
}

export default CpoAnalyticsDesk
