// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoCostTcoDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoCostTcoDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, DataTable, DefinitionsPanel, EmptyState, ExportMenu, Icon, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoCostTcoDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2075}

class CpoCostTcoDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2075px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Finance"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Upkeep cost, BOQ variance and TCO"} breadcrumbs={"Views / Insights"} subtitle={R(v," topSub ")} />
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
                  <a href={"CpoCostTcoDesk.dc.html"} className={"is-on"}>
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
                      <__DS.Alert tone={"danger"} title={"Handoff or refresh failed"}>
                        {"Could not refresh upkeep spend or complete Finance handoff. Verified bill selections stay preserved below."}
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
                      {" Showing upkeep cost figures saved Mon 30 Nov, 10:40 IST. Finance handoff requires a live connection."}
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
                      {"No upkeep cost records match."}
                    </span>
                    {" Clear filters to inspect verified spend and TCO."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"indian-rupee"} title={"No closed upkeep records in this slice"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Reset city, site kind or trade filters to view verified bills, BOQ ceilings and store TCO."}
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
                    <div style={{"width":"132px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"120px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Site kind"} options={R(v," siteKinds ")} defaultValue={"All kinds"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"130px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Trade"} options={R(v," trades ")} defaultValue={"All trades"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"126px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periods ")} defaultValue={"Nov 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"receipt-indian-rupee"}>
                        {"Hand off 4 verified bills to Finance"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"4 verified bills (₹68,400)")}
                    </span>
                    {" are ready for Finance; "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"₹1.64 L")}
                    </span>
                    {" held on contractor DLP."}
                  </p>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1fr) minmax(0, 1.15fr)","gap":"var(--sp-6)","alignItems":"center","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Meter value={R(v," thirtyEight ")} max={R(v," fortySeven ")} tone={"var(--text-success)"} label={"Verified cost coverage across closed maintenance issues"} showValue={R(v," yes ")} absolute={"38 of 47 closed"} />
                    </span>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span style={{"width":"20.4px","flexShrink":"0","color":"var(--text-accent)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"shield-check"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                        <span style={{"fontWeight":"700"}}>
                          {"Honesty rule:"}
                        </span>
                        {Tc(v," BOQ ceilings are ITC-grade caps, not a flat bill; unknown costs stay \"unknown\", never ₹0.")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline upkeep cost figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                          <a href={"#store-tco"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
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
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.15fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start"}}>
                    {"\n        "}
                    <section aria-label={"Spend by trade"}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={Tc(v,"Spend by trade (₹ thousand)")} subtitle={"Verified invoices + single-count Upkeep PO lines across 38 costed issues"} series={R(v," tradeSeries ")} source={Tc(v,"Total ₹4.82 L (₹482k) in Nov 2026; 9 uncosted issues kept as unknown.")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," tradeData ")} max={R(v," maxTrade ")} height={R(v," chartH ")} format={R(v," kFmt ")} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <section aria-label={"Where cost is missing and zero-bill claims"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Where cost is missing (9 of 47 closed) & zero-bill reasons"}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Missing vs zero cost"} title={Tc(v,"Unknown never becomes ₹0")} text={Tc(v," ₹0 requires an explicit DLP retention, OEM warranty or AMC reason. Unbilled closed issues stay Unknown and chase the owner in 2 calendar days.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," missingRows ")).map((__it, __i) => { const v13 = { ...v, "m": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"22px minmax(0, 1.3fr) 128px","columnGap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["padding-top: var(--sp-1); color: "," m.ink ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," m.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," m.reason ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v13," m.next ")}
                                </span>
                                {"\n                "}
                              </span>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","textAlign":"right"}}>
                                {"\n                  "}
                                <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," m.ink ",""]))}>
                                  {T(v13," m.countShare ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v13," m.tag ")}
                                </span>
                                {"\n                "}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"BOQ and rate-card variance"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"BOQ & rate-card variance (List 62 ceiling vs actual P50)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"List 62 BOQ ceilings"} title={"Unit-mismatch & ceiling guard"} text={Tc(v,"48 replacement ceilings come from Nagarabhavi ServiceHub master BOQ. Replacement ₹/each caps never apply to ₹/job service or gas top-up work.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"List 62 v1 · 48 BOQ ceilings + 522 service rows (commercial gated)"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"BOQ ceiling variance table"}>
                      {"\n          "}
                      <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                        <__DS.DataTable columns={R(v," varCols ")} rows={R(v," varRows ")} />
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"store-tco"} aria-label={"Per-store upkeep TCO and Upkeep PO single-count ledger"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Per-store upkeep TCO & Upkeep PO single-count ledger (top 5 stores)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Single-count Upkeep PO"} title={"Deduplicated Upkeep PO lines"} text={"Each external Upkeep PO line links to at most one facility issue cost row so store TCO never double-counts invoice and PO spend."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {Tc(v,"4 verified bills (₹68,400) queued for Finance tracker")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Per-store upkeep TCO table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.25fr) 116px 118px minmax(0, 1.25fr) 118px 112px 132px 18px","columnGap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store & city"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Known / closed"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Repair bills"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Upkeep PO (single-count)"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"DLP / AMC saved"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store TCO"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Finance handoff"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," storeRows ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"CpoIssueDossierDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: minmax(0, 1.25fr) 116px 118px minmax(0, 1.25fr) 118px 112px 132px 18px; column-gap: var(--sp-3); align-items: center; min-height: 54px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-left: 1.5px solid "," s.edge ","; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," s.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," s.cityKind ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," s.known ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.bills ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," s.poLine ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," s.poNote ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," s.dlpInk ",""]))}>
                              {T(v12," s.dlp ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.tco ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," s.finInk ",""]))}>
                              {T(v12," s.finStatus ")}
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
                    <__DS.DefinitionsPanel title={"Definitions, formulas and sources"} items={R(v," defItems ")} notes={"Raw List 62 rate cards stay commercial-gated; Store Managers and Floor Reporters see zero rupee figures."} sources={"Tvastar issue cost ledger, List 62 Nagarabhavi BOQ ceilings, Ch 3 Upkeep POs and Ch 6 retention records (30 Nov 2026)."} />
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const figures = [
  { label: "Verified upkeep spend", icon: "indian-rupee", n: "₹4.82 L", sub: "38 of 47 closed · 9 unknown", ink: head, hasTip: false, ...cell(0) },
  { label: "Median store TCO", icon: "store", n: "₹6,400 / mo", sub: "P90 ₹18,900 / mo (79 sites)", ink: head, hasTip: true, tipAbout: "Store monthly TCO", tipTitle: "P50 & P90 monthly upkeep", tipText: "Combines verified repair bills and single-count Upkeep PO lines per live site. Shows median and 90th percentile, never averages.", ...cell(1) },
  { label: "Contractor DLP & warranty saved", icon: "shield-check", n: "₹1.64 L", sub: "6 claims held against build retention", ink: G, hasTip: true, tipAbout: "DLP & warranty savings", tipTitle: "Recovered from contractor or OEM", tipText: "Defects inside Ch 6 build retention or QR-linked OEM warranty are repaired at zero NorthstarOps spend and tracked against the vendor.", ...cell(2) },
  { label: "Ready for Finance", icon: "file-check", n: "4 bills · ₹68,400", sub: "Verified & within or CPO-approved cap", ink: A, hasTip: false, ...cell(3) }
];
const varCols = [
  { key: "pair", label: "Component · Fault", min: 196, flex: 1.5 },
  { key: "unit", label: "Trade & unit", min: 108 },
  { key: "ceiling", label: "List 62 ceiling", min: 112, align: "right" },
  { key: "p50", label: "Actual P50", min: 116, align: "right" },
  { key: "variance", label: "Variance %", min: 118, align: "right" },
  { key: "source", label: "BOQ source", min: 196, flex: 1.3 }
];
const varRows = [
  { pair: "AC split indoor · Needs replacement", unit: "HVAC · ₹/each", ceiling: "₹80,812", p50: "₹86,500 (n=3)", variance: "+7.0% (CPO ratified)", source: "Nagarabhavi BOQ: New indoor 80812" },
  { pair: "MCB / DB breaker · Needs replacement", unit: "Electrical · ₹/each", ceiling: "₹28,595", p50: "₹24,200 (n=4)", variance: "-15.4% within cap", source: "Nagarabhavi BOQ: Whole DB (not 1 MCB)" },
  { pair: "Door & closer · Broken / damaged", unit: "Civil · ₹/each", ceiling: "₹29,217", p50: "₹18,400 (n=5)", variance: "-37.0% within cap", source: "Nagarabhavi BOQ: Toilet door 29217" },
  { pair: "CCTV dome camera · Needs replacement", unit: "IT · ₹/each", ceiling: "₹4,351", p50: "₹4,600 (n=4)", variance: "+5.7% (CPO ratified)", source: "Nagarabhavi BOQ: Dome 4351" },
  { pair: "Interior LED downlight · Replacement", unit: "Electrical · ₹/each", ceiling: "₹2,300", p50: "₹1,950 (n=9)", variance: "-15.2% within cap", source: "Nagarabhavi BOQ: Downlight 2300" },
  { pair: "AC split · Refrigerant top-up", unit: "HVAC · ₹/job", ceiling: "Uncosted service", p50: "₹3,200 (n=8)", variance: "Unit guard active", source: "Service row · Never inherits ₹80,812 cap" }
];
const missingRows = [
  { icon: "hourglass", ink: A, reason: "Vendor invoice awaited", next: "2 calendar-day upload chase on assigned vendor", countShare: "5 of 47 (10.6%)", tag: "Kept unknown" },
  { icon: "file-text", ink: A, reason: "Service row uncosted in List 62", next: "Queued for Procurement specialist rate upload", countShare: "3 of 47 (6.4%)", tag: "Kept unknown" },
  { icon: "triangle-alert", ink: R, reason: "Legacy inbound before cost gate", next: "Held in Central FM commercial audit queue", countShare: "1 of 47 (2.1%)", tag: "Kept unknown" },
  { icon: "shield-check", ink: G, reason: "Contractor DLP build retention hold", next: "4 claims deducted on Ch 6 GC retention release", countShare: "₹1.18 L saved", tag: "Verified ₹0 bill" },
  { icon: "badge-check", ink: G, reason: "OEM warranty & AMC cover", next: "2 claims verified against asset QR expiry", countShare: "₹0.46 L saved", tag: "Verified ₹0 bill" }
];
const storeRows = [
  { store: "Ridgeview ServiceHub", cityKind: "Hyderabad · ServiceHub", known: "8 of 9 closed", bills: "₹14,800 (2)", poLine: "PO-UPK-0412 · ₹9,600", poNote: "1 line linked · single-count", dlp: "₹0", dlpInk: "var(--text-muted)", tco: "₹24,400 / mo", finStatus: "2 bills ready (₹14,800)", finInk: A, edge: head },
  { store: "Westside 4 ServiceHub", cityKind: "Bengaluru · ServiceHub", known: "6 of 6 closed", bills: "₹22,600 (1)", poLine: "No Upkeep PO linked", poNote: "Direct vendor invoice", dlp: "₹48,000 (2 DLP)", dlpInk: G, tco: "₹22,600 / mo", finStatus: "1 bill ready (₹22,600)", finInk: A, edge: "var(--surface-page)" },
  { store: "BLR Lab 2", cityKind: "Bengaluru · Lab", known: "5 of 5 closed", bills: "₹31,000 (1)", poLine: "PO-UPK-0398 · ₹12,400", poNote: "1 line linked · single-count", dlp: "₹36,000 (1 AMC)", dlpInk: G, tco: "₹43,400 / mo", finStatus: "1 bill ready (₹31,000)", finInk: A, edge: "var(--surface-page)" },
  { store: "Midtown 3 ServiceHub", cityKind: "Bengaluru · ServiceHub", known: "3 of 4 closed", bills: "₹8,200 (2)", poLine: "No Upkeep PO linked", poNote: "1 bill awaited (unknown)", dlp: "₹29,200 (1 DLP)", dlpInk: G, tco: "₹8,200 / mo", finStatus: "Passed 25 Nov", finInk: G, edge: "var(--surface-page)" },
  { store: "Hillcrest 1 ServiceHub", cityKind: "Hyderabad · ServiceHub", known: "2 of 3 closed", bills: "Unknown (1)", poLine: "PO-UPK-0419 · ₹6,400", poNote: "1 line linked · single-count", dlp: "₹50,800 (2 DLP)", dlpInk: G, tco: "₹6,400 / mo", finStatus: "Awaiting 1 bill", finInk: "var(--text-muted)", edge: "var(--surface-page)" }
];
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, thirtyEight: 38, fortySeven: 47, maxTrade: 180, chartH: 156,
  topSub: "Finance · All cities · Nov 2026 · " + (st === "empty" ? "0 closed issues" : "38 of 47 closed costed") + " · Mon 30 Nov 2026, 10:40 IST",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  cities: ["All cities", "Bengaluru", "Hyderabad", "Delhi NCR", "Mumbai"],
  siteKinds: ["All kinds", "ServiceHub", "Lab", "Office", "Hub"],
  trades: ["All trades", "HVAC", "Electrical", "Plumbing", "Civil", "IT"],
  periods: ["Nov 2026", "Q4 2026", "Last 90 d", "12 mo baseline"],
  figures,
  tradeSeries: [{ label: "Has over-ceiling bill", colour: A }, { label: "Within List 62 cap", colour: G }],
  tradeData: [
    { label: "HVAC (11)", value: 168, colour: A },
    { label: "Electrical (9)", value: 114, colour: G },
    { label: "Plumbing (7)", value: 82, colour: G },
    { label: "Civil (6)", value: 69, colour: G },
    { label: "IT (5)", value: 49, colour: A }
  ],
  kFmt: (v) => "₹" + v + "k",
  missingRows,
  varCols,
  varRows,
  storeRows,
  defItems: [
    { term: "BOQ ceiling vs service rate", definition: "List 62 holds 48 ITC-grade replacement caps from Nagarabhavi ServiceHub BOQ; ₹/each caps never default onto ₹/job servicing.", formula: "Variance % = (Actual P50 - Ceiling) / Ceiling" },
    { term: "Single-count Upkeep PO", definition: "Each external Upkeep PO line links to at most one non-superseded issue cost row to prevent double-counting.", formula: "UNIQUE (uploaded_po_line_id) active" },
    { term: "Unknown vs ₹0 cost", definition: "Unbilled closed issues stay NULL (Unknown); ₹0 requires a verified DLP retention, OEM warranty or AMC reason.", formula: "Coverage = 38 / 47 (80.9%)" },
    { term: "Finance tracker handoff", definition: "Passes verified within-cap and CPO-ratified over-cap bills into Tvastar Finance payment tracker in one batch.", formula: "Ready now: 4 bills · ₹68,400" }
  ]
};
}
}

export default CpoCostTcoDesk
