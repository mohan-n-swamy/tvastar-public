// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoHealthMatrixDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoHealthMatrixDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, DataTable, DefinitionsPanel, EmptyState, ExportMenu, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoHealthMatrixDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2051}

class CpoHealthMatrixDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2051px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"VP of Projects"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"ServiceHub facility health matrix"} breadcrumbs={"Views / Insights"} subtitle={R(v," topSub ")} />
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
                  <a href={"CpoHealthMatrixDesk.dc.html"} className={"is-on"}>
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
                        {"Could not refresh facility health matrix or repeat chains. Last loaded baseline and toggles stay below."}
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
                      {" Showing facility health matrix saved Mon 30 Nov, 10:40 IST. Live exports require a connection."}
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
                      {"No sites match."}
                    </span>
                    {" Clear filters to inspect ServiceHub and Lab chronic hotspots."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"store"} title={"No facility health rows in this slice"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Reset axis, metric or city filters to view the 74 OCCs and 5 Labs health matrix."}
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
                  <div role={"group"} aria-label={"Matrix toggles and actions"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"172px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Axis"} options={R(v," axisOptions ")} defaultValue={"Months x Trade"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"164px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Metric"} options={R(v," metricOptions ")} defaultValue={"Issue count"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"132px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"40px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Matrix toggles"} title={"Axis & metric switches"} text={"Pivot Site Kind -> City -> Store against Months x Trade, Components or Severity, valued by Issue count, Sev 1 to 2, Recurrence % or Cost known %."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                          {"Inspect Ridgeview ServiceHub"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"41.0% of ServiceHub issues"}
                    </span>
                    {" (478 of 1,173) are repeats across "}
                    <span style={{"fontWeight":"700"}}>
                      {"119 chronic pairs"}
                    </span>
                    {". Inspect "}
                    <span style={{"fontWeight":"700"}}>
                      {"Ridgeview ServiceHub"}
                    </span>
                    {" (108 issues)."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline facility health figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                          <a href={"#heat-matrix"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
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
                  <section id={"heat-matrix"} aria-label={"Grouped facility heat matrix"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Heat matrix · Site kind -> City -> Store (Months x Trade · Issue count)"}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Red bold marks chronic >=3x site-component pairs · Amber bold marks elevated trade load"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div role={"table"} aria-label={"Facility health heat matrix"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 2.2fr) repeat(5, 76px) 84px minmax(0, 1.15fr)","columnGap":"var(--sp-3)","alignItems":"center","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Site kind / City / Store"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"IT"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"HVAC"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Elec"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Plumb"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Civil+"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Total"}
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Repeat & chronic flag"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," heatRows ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"CpoIssueDossierDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: minmax(0, 2.2fr) repeat(5, 76px) 84px minmax(0, 1.15fr); column-gap: var(--sp-3); align-items: center; min-height: 48px; padding: var(--sp-3) var(--sp-2) var(--sp-3) "," h.indent ","; background: "," h.bg ","; border-left: 1.5px solid "," h.edge ","; border-top: 1px solid "," h.topRule ","; text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," h.titleInk ",""]))}>
                                {T(v12," h.name ")}
                              </span>
                              {"\n                "}
                              {R(v12," h.hasNote ") ? (<>
                                <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; color: "," h.noteInk ","; font-weight: 600"]))}>
                                  {T(v12," h.note ")}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," h.cells ")).map((__it, __i) => { const v15 = { ...v12, "c": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <span style={S(Rs(v15,["display: flex; flex-direction: column; align-items: flex-end; gap: var(--sp-1); padding: var(--sp-1) var(--sp-2); background: "," c.tint ","; border-left: 1px solid "," c.bar ",""]))}>
                                  {"\n                  "}
                                  <span style={S(Rs(v15,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," c.ink ",""]))}>
                                    {T(v15," c.v ")}
                                  </span>
                                  {"\n                  "}
                                  {R(v15," c.hasTag ") ? (<>
                                    <span style={S(Rs(v15,["font-size: var(--ft-2); line-height: 1; font-weight: 600; color: "," c.ink ",""]))}>
                                      {T(v15," c.tag ")}
                                    </span>
                                  </>) : null}
                                  {"\n                "}
                                </span>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," h.tot ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," h.repInk ",""]))}>
                              {T(v12," h.repeat ")}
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
                  <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.15fr) minmax(0, 1fr)","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section aria-label={"Failed fixes table"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Failed fixes (<=30 d reopen / repeat · top 5 of 34)"}
                        </h2>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Failed fixes"} title={"30-day failed-fix test"} text={"Pairs a closed repair with any reopen or new ticket on the same store and QR asset or component within 30 calendar days."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div role={"table"} aria-label={"Failed fixes under 30 days"}>
                        {"\n            "}
                        <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                          <__DS.DataTable columns={R(v," failCols ")} rows={R(v," failRows ")} />
                        </span></span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
                    {"\n\n        "}
                    <section aria-label={"Recurrence chain drill-down"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Recurrence chain drill-down"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Ridgeview ServiceHub · Internet connectivity: 5 linked incidents, median gap 11 d, ISP swap recommended"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," chainEvents ")).map((__it, __i) => { const v13 = { ...v, "ev": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1fr)","columnGap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["padding-top: var(--sp-1); color: "," ev.ink ","; display: inline-flex"]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," ev.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," ev.when ")}
                                  {" · "}
                                  {T(v13," ev.ticket ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                                  {T(v13," ev.what ")}
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; color: "," ev.subInk ","; font-weight: 600"]))}>
                                  {T(v13," ev.outcome ")}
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
                  <section aria-label={"Store downtime scorecards"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Store downtime scorecards"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Downtime proxy"} title={"Sev 1 to 2 containment hours/month proxy"} text={"Until POS downtime telemetry lands, store downtime uses total raw calendar hours spent uncontained on Sev 1 and Sev 2 issues per month."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Metric: Sev 1 to 2 containment hours/month proxy"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)"}}>
                      {"\n          "}
                      {Arr(R(v," scorecards ")).map((__it, __i) => { const v12 = { ...v, "sc": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <a href={"CpoIssueDossierDesk.dc.html"} style={S(Rs(v12,["display: flex; flex-direction: column; gap: var(--sp-2); padding-top: var(--sp-3); border-top: 1.5px solid "," sc.topEdge ","; text-decoration: none; border-bottom: 0; color: var(--text-body)"]))}>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," sc.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," sc.cityKind ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"baseline","gap":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-6); line-height: 1; font-weight: 700; color: "," sc.ink ",""]))}>
                                {T(v12," sc.hours ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Sev 1 to 2 containment hours/month proxy"}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                              <span style={{"fontWeight":"700"}}>
                                {T(v12," sc.incidents ")}
                              </span>
                              {" · "}
                              {T(v12," sc.metShare ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," sc.driver ")}
                            </span>
                            {"\n            "}
                          </a>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.DefinitionsPanel title={"Definitions, formulas and sources"} items={R(v," defItems ")} notes={"Chronic pairs (>=3x) separate recurring site infrastructure defects from isolated wear and tear."} sources={"Classified ServiceHub & Lab issue corpus (1,173 ServiceHub issues across 74 OCCs + 184 Lab issues across 5 Labs as of Mon 30 Nov 2026)."} />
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", head = "var(--text-heading)", mut = "var(--text-muted)", page = "var(--surface-page)", sub = "var(--border-subtle)";
const tk = (n) => "#" + n;
const cell = (i) => ({ rule: i === 0 ? "0" : "1px solid var(--border-subtle)", pad: i === 0 ? "0" : "var(--sp-4)" });
const figures = [
  { label: "ServiceHub repeat share", icon: "refresh-cw", n: "41.0% (478)", sub: "Of 1,173 ServiceHub issues (74 sites)", ink: R, hasTip: false, ...cell(0) },
  { label: "Chronic pairs (>=3x)", icon: "triangle-alert", n: "119 pairs", sub: "469 issues · 40.0% of ServiceHub volume", ink: R, hasTip: true, tipAbout: "Chronic pairs", tipTitle: "3 or more repeats on one component", tipText: "119 store-component pairs failed 3 or more times and account for 40% of all classified ServiceHub faults.", ...cell(1) },
  { label: "Failed fixes (<=30 d)", icon: "undo-2", n: "34 reopens", sub: "Median 9 d apart · 11 vendors", ink: A, hasTip: true, tipAbout: "Failed fixes", tipTitle: "Reopen or repeat within 30 days", tipText: "Flags vendor workmanship that fails again within 30 calendar days so rework happens under zero-bill guarantee.", ...cell(2) },
  { label: "Top hotspot store", icon: "store", n: "108 issues", sub: "Ridgeview ServiceHub · 27 internet faults", ink: R, hasTip: false, ...cell(3) }
];
const hc = (v, lvl, tag) => ({
  v: String(v), ink: lvl === "r" ? R : (lvl === "a" ? A : head),
  tint: lvl === "r" ? "var(--surface-danger-soft)" : (lvl === "a" ? "var(--surface-accent-soft)" : "transparent"),
  bar: lvl === "r" ? R : (lvl === "a" ? A : sub), hasTag: !!tag, tag: tag || ""
});
const hr = (name, note, noteInk, indent, bg, edge, topRule, tot, repeat, repInk, cells) => ({
  name, note, hasNote: !!note, noteInk, titleInk: head, indent, bg, edge, topRule, tot, repeat, repInk, cells
});
const heatRows = [
  hr("ServiceHub (74 sites · 1,173 issues · 41% repeat)", "Fleet ServiceHub rollup · 665 of 1,089 closed breached SLA", mut, "var(--sp-3)", "var(--surface-inset)", "var(--border-strong)", "var(--border-default)", "1,173", "478 repeats (119 chronic >=3x)", R, [hc(342, "a", "29%"), hc(289, "a", "25%"), hc(214, "n", ""), hc(176, "n", ""), hc(152, "n", "")]),
  hr("Hyderabad (26 OCCs)", "", mut, "var(--sp-5)", "transparent", page, sub, "462", "44.6% repeat (206 of 462)", A, [hc(148, "a", ""), hc(112, "a", ""), hc(84, "n", ""), hc(66, "n", ""), hc(52, "n", "")]),
  hr("Ridgeview ServiceHub [108 issues · 27 internet · chronic >=3x]", "Selected hotspot · 5 linked ISP outages + split AC drain chain", R, "var(--sp-6)", "transparent", head, sub, "108", "53.7% (58/108) · Chronic >=3x", R, [hc(27, "r", ">=3x"), hc(24, "r", ">=3x"), hc(21, "a", ">=3x"), hc(19, "a", ""), hc(17, "n", "")]),
  hr("Hillcrest 1 ServiceHub", "", mut, "var(--sp-6)", "transparent", page, sub, "42", "40.5% (17/42) · 2 pairs >=3x", A, [hc(9, "n", ""), hc(14, "r", ">=3x"), hc(8, "n", ""), hc(6, "n", ""), hc(5, "n", "")]),
  hr("Bengaluru (34 OCCs)", "", mut, "var(--sp-5)", "transparent", page, sub, "518", "39.0% repeat (202 of 518)", A, [hc(136, "a", ""), hc(134, "a", ""), hc(98, "n", ""), hc(82, "n", ""), hc(68, "n", "")]),
  hr("Midtown 3 ServiceHub", "Chronic phlebotomy drain & AC condensate pair", mut, "var(--sp-6)", "transparent", page, sub, "50", "42.0% (21/50) · 3 pairs >=3x", R, [hc(11, "a", ">=3x"), hc(16, "r", ">=3x"), hc(9, "n", ""), hc(8, "a", ">=3x"), hc(6, "n", "")]),
  hr("Westside 4 ServiceHub", "Split AC indoor replacement ratified over List 62 cap", mut, "var(--sp-6)", "transparent", page, sub, "46", "43.5% (20/46) · 2 pairs >=3x", R, [hc(8, "n", ""), hc(15, "r", ">=3x"), hc(11, "r", ">=3x"), hc(7, "n", ""), hc(5, "n", "")]),
  hr("Lab (5 sites · 184 issues · 22% repeat)", "Diagnostics labs · Strict 8 h E1 cold-chain & UPS priority", mut, "var(--sp-3)", "var(--surface-inset)", "var(--border-strong)", "var(--border-default)", "184", "41 repeats (6 pairs >=3x)", G, [hc(38, "n", ""), hc(64, "a", "35%"), hc(46, "a", "25%"), hc(22, "n", ""), hc(14, "n", "")]),
  hr("BLR Lab 2", "Bengaluru · Cold-chain bay UPS battery bank flagged", A, "var(--sp-6)", "transparent", page, sub, "56", "28.6% (16/56) · 2 pairs >=3x", A, [hc(9, "n", ""), hc(21, "r", ">=3x"), hc(16, "r", ">=3x"), hc(6, "n", ""), hc(4, "n", "")])
];
const failCols = [
  { key: "orig", label: "Orig #", min: 76 },
  { key: "rep", label: "Repeat #", min: 80 },
  { key: "gap", label: "Days apart", min: 80, align: "right" },
  { key: "comp", label: "Component", min: 152, flex: 1.4 },
  { key: "vendor", label: "Vendor", min: 118, flex: 1 }
];
const failRows = [
  { orig: tk("003112"), rep: tk("003391"), gap: "9 d", comp: "Ridgeview ServiceHub · Internet router", vendor: "HYD ISP vendor" },
  { orig: tk("003198"), rep: tk("003402"), gap: "12 d", comp: "Westside 4 ServiceHub · AC split indoor", vendor: "BLR HVAC vendor" },
  { orig: tk("003204"), rep: tk("003388"), gap: "7 d", comp: "Midtown 3 ServiceHub · Basin drain", vendor: "BLR plumbing vendor" },
  { orig: tk("003241"), rep: tk("003418"), gap: "18 d", comp: "BLR Lab 2 · Cold-chain UPS battery", vendor: "BLR power vendor" },
  { orig: tk("003269"), rep: tk("003435"), gap: "14 d", comp: "Hillcrest 1 ServiceHub · MCB breaker", vendor: "HYD electrical vendor" }
];
const chainEvents = [
  { icon: "alarm-clock", ink: R, when: "Mon 30 Nov, 08:15 IST", ticket: tk("003391"), what: "Primary fiber link down · Billing & diagnostics stopped", outcome: "Open now (+19.5 h late, 9 d after prior fix)", subInk: R },
  { icon: "undo-2", ink: A, when: "Sat 21 Nov, 14:20 IST", ticket: tk("003112"), what: "ONT router rebooted without drop-cable replacement", outcome: "Closed · Failed again in 9 d (gap: 11 d from prior)", subInk: A },
  { icon: "wrench", ink: head, when: "Tue 10 Nov, 09:45 IST", ticket: tk("002984"), what: "Outdoor junction splice dampness patched", outcome: "Closed · Temporary tape fix (gap: 13 d)", subInk: "var(--text-muted)" },
  { icon: "wrench", ink: head, when: "Wed 28 Oct, 11:10 IST", ticket: tk("002819"), what: "High packet loss during morning phlebotomy peak", outcome: "Closed · Adapter swapped (gap: 9 d)", subInk: "var(--text-muted)" },
  { icon: "lightbulb", ink: G, when: "Mon 19 Oct, 10:05 IST", ticket: tk("002702"), what: "Chain origin · Overhead street fiber snag", outcome: "Action: Swap ISP to dual-WAN & bind QR router asset", subInk: G }
];
const scorecards = [
  { store: "Ridgeview ServiceHub", cityKind: "Hyderabad · ServiceHub", hours: "64.5 h", ink: R, topEdge: R, incidents: "7 Sev 1 to 2 issues in Nov", metShare: "2 of 7 met containment", driver: "Top driver: Internet link (4) & split AC leak (3)" },
  { store: "Westside 4 ServiceHub", cityKind: "Bengaluru · ServiceHub", hours: "38.2 h", ink: A, topEdge: A, incidents: "4 Sev 1 to 2 issues in Nov", metShare: "1 of 4 met containment", driver: "Top driver: Collection bay AC indoor unit & DB trip" },
  { store: "BLR Lab 2", cityKind: "Bengaluru · Lab", hours: "29.4 h", ink: A, topEdge: A, incidents: "3 Sev 1 to 2 issues in Nov", metShare: "2 of 3 met containment", driver: "Top driver: Cold-chain UPS battery bank & chiller" }
];
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  topSub: "VP of Projects · 79 sites (74 OCCs, 5 Labs) · " + (st === "empty" ? "0 issues" : "1,173 ServiceHub issues, 119 chronic pairs") + " · Mon 30 Nov 2026, 10:40 IST",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  axisOptions: ["Months x Trade", "Components", "Severity"],
  metricOptions: ["Issue count", "Sev 1 to 2", "Recurrence %", "Cost known %"],
  cities: ["All cities", "Hyderabad", "Bengaluru", "Delhi NCR", "Mumbai"],
  figures,
  heatRows,
  failCols,
  failRows,
  chainEvents,
  scorecards,
  defItems: [
    { term: "Chronic pair (>=3x)", definition: "Any store + component combination logging 3 or more incidents in the rolling 12-month window.", formula: "119 pairs = 469 of 1,173 ServiceHub issues (40.0%)" },
    { term: "Failed fix (<=30 d)", definition: "Closed issue followed within 30 calendar days by a reopen or repeat on the same component or QR asset.", formula: "gap_days <= 30 after sm_confirmed_at" },
    { term: "Recurrence chain median gap", definition: "Median calendar days between consecutive incidents in a linked site-component chain.", formula: "Ridgeview internet chain: 5 incidents, P50 gap 11 d" },
    { term: "Sev 1 to 2 containment hours/month proxy", definition: "Monthly sum of uncontained raw calendar hours across Sev 1 and Sev 2 issues on a store.", formula: "Sum(min(containment_met_at, now) - created_at)" }
  ]
};
}
}

export default CpoHealthMatrixDesk
