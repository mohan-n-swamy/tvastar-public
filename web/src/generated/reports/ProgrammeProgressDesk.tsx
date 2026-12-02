// GENERATED from "specs/013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ProgrammeProgressDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, DataTable, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './ProgrammeProgressDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1748}

class ProgrammeProgressDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1748px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Programme progress"} breadcrumbs={"Views / Insights"} subtitle={R(v," topSub ")} />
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
                <nav aria-label={"Reports"} className={"rep-nav"}>
                  {"\n        "}
                  <a href={"ProgrammeProgressDesk.dc.html"} className={"is-on"}>
                    {"Programme progress"}
                  </a>
                  {"\n        "}
                  <a href={"ProjectTimelineDesk.dc.html"}>
                    {"Project timeline"}
                  </a>
                  {"\n        "}
                  <a href={"BottlenecksDesk.dc.html"}>
                    {"Bottlenecks"}
                  </a>
                  {"\n        "}
                  <a href={"RiskRegisterDesk.dc.html"}>
                    {"Risk register"}
                  </a>
                  {"\n        "}
                  <a href={"PhotoReviewDesk.dc.html"}>
                    {"Daily photos"}
                  </a>
                  {"\n        "}
                  <a href={"SiteDocumentsDesk.dc.html"}>
                    {"Site documents"}
                  </a>
                  {"\n        "}
                  <a href={"PaymentsReportDesk.dc.html"}>
                    {"Payments"}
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
                        {"Could not refresh programme figures. Last loaded figures and filters stay below."}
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
                      {" Showing programme figures saved Tue 24 Nov, 10:40 IST."}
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
                      {"No stores match."}
                    </span>
                    {" Clear filters to see the programme."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"gauge"} title={"No stores in this view"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Clear the filters to view all running stores."}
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
                    <div style={{"width":"112px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Type"} options={R(v," types ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"132px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"108px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pms ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"122px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendors ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"120px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periods ")} defaultValue={"Q4 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Programme filters"} title={"Scoped filters"} text={"Filters apply within existing role and city access across ServiceHub and Lab projects. Read-only view; edits happen on the source store record."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"StoreDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {Tc(v,"Open Westside 4")}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 red, 2 amber, 3 green."}
                    </span>
                    {" Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Westside 4")}
                    </span>
                    {" (+5 d)."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                          <a href={"#stores"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v11," f.icon ")} size={R(v11," twenty ")} />
                                </span>
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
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
                  <section id={"stores"} aria-label={"Stores worst first"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Stores (7, worst first)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Stores table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 2.2fr) 86px 64px 86px 64px 124px 168px 98px 16px","gap":"var(--sp-3)","alignItems":"center","paddingBottom":"var(--sp-2)","paddingLeft":"var(--sp-3)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"City"}
                        </span>
                        <span role={"cell"}>
                          {"PM"}
                        </span>
                        <span role={"cell"}>
                          {"Vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Stage"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Dots"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage dots"} title={"Stage colours"} text={"Dots run Site, Design, Buy, Build, Go-live, Closure, Live; ring marks current stage. Design ends on Retail Coordinator accept; up to 3 d rework uses the 8 d buffer."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Forecast go-live"}
                        </span>
                        <span role={"cell"}>
                          {"Over"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: 24px minmax(0, 2.2fr) 86px 64px 86px 64px 124px 168px 98px 16px; gap: var(--sp-3); align-items: start; min-height: 52px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-left: 1.5px solid "," r.edge ","; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.figInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," r.name ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.city ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.pm ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.vendor ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," r.stage ")}
                            </span>
                            {"\n              "}
                            <span role={"img"} aria-label={R(v12," r.dotsLabel ")} style={{"display":"flex","gap":"var(--sp-2)","alignItems":"center","paddingTop":"var(--sp-1)"}}>
                              {"\n                "}
                              {Arr(R(v12," r.dots ")).map((__it, __i) => { const v16 = { ...v12, "d": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  <span style={S(Rs(v16,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," d.fill ","; border: 1.5px solid "," d.ring ","; outline: "," d.halo ","; outline-offset: 1.5px"]))} />
                                </React.Fragment>
                              ) })}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.pre ")}
                                {T(v12," r.date ")}
                              </span>
                              {"\n                "}
                              {R(v12," r.hasRent ") ? (<>
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-accent)","fontWeight":"600"}}>
                                  {T(v12," r.rentNote ")}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-4); font-weight: 700; color: "," r.figInk ",""]))}>
                              {T(v12," r.fig ")}
                            </span>
                            {"\n              "}
                            <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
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
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section aria-label={"Stores by stage"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Stages"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"By stage"} series={R(v," bandSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," stageData ")} max={R(v," three ")} height={R(v," chartH ")} tone={"var(--text-heading)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </section>
                    {"\n        "}
                    <section aria-label={"Forecast openings"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Q4 openings"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Forecast openings"} title={"Quarter bounds (Q4 2026)"} text={Tc(v,"5 of 7 stores open inside 1 Oct to 31 Dec 2026; 2 open after quarter end (Oakridge 5 on 6 Jan, Parkside 2 on 28 Jan).")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={"Openings"} series={R(v," monthSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," monthData ")} max={R(v," four ")} height={R(v," chartH ")} tone={"var(--text-heading)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Load by PM and vendor"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Load by PM & vendor"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"PM and vendor load"} title={"Assigned store counts"} text={"Counts only, with no capacity figure invented. PM load high threshold is 6 open sites (Thresholds v1, effective 1 Nov 2026)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start"}}>
                      {"\n          "}
                      <div role={"table"} aria-label={"Stores per PM"}>
                        <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                          <__DS.DataTable columns={R(v," pmCols ")} rows={R(v," pmRows ")} />
                        </span></span>
                      </div>
                      {"\n          "}
                      <div role={"table"} aria-label={"Stores per vendor"}>
                        <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                          <__DS.DataTable columns={R(v," vCols ")} rows={R(v," vRows ")} />
                        </span></span>
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"Gantt, cost & risks"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-5)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"43-day plan (14 stores)"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-accent)"}}>
                              {"Median 41 d · 90th pct 45 d"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Landlord handover wait (apart)"}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Median 5 d · 90th pct 11 d"}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {Tc(v,"Cost: ₹3.8 cr committed of ₹4.2 cr approved (₹1.9 cr paid)")}
                            </span>
                            {"\n                "}
                            <a href={"PaymentsReportDesk.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Open Payments report"}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Risks: 2 late, 3 accepted, 1 critical snag, 4 compliance pending"}
                            </span>
                            {"\n                "}
                            <a href={"RiskRegisterDesk.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Open Risk register"}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Gantt freshness: drawn Tue 24 Nov 10:40 IST · reports through Mon 23 Nov · Schedule v3 · 1 d awaiting PM · 2 missed dates without approved reason."}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n            "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </div>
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", none = "transparent";
const ink = { g: G, a: A, r: R, n: N };
const names = ["Site", "Design", "Buy", "Build", "Open", "Close", "Live"];
const word = { g: "on pace", a: "up to 2 d over", r: "past max", n: "not started" };
const mk = (name, stage, over, date, pm, vendor, marks, rentNote) => {
  const band = over > 2 ? "r" : (over > 0 ? "a" : "g"), cur = names.indexOf(stage);
  const states = marks.split(" ");
  return {
    name, over, band, stage, pre: stage === "Live" ? "Opened " : "",
    edge: name === "Westside 4" ? head : "var(--surface-page)", date,
    rentNote: rentNote || "", hasRent: !!rentNote, city: "Bengaluru", pm, vendor,
    icon: band === "r" ? "alarm-clock" : (band === "a" ? "triangle-alert" : "circle-check"),
    fig: over > 0 ? "+" + over + " d" : "0 d",
    figInk: band === "r" ? R : (band === "a" ? A : G),
    dotsLabel: "Stages: " + names.map((n, i) => n + " " + word[states[i]] + (i === cur ? ", now" : "")).join(", "),
    dots: states.map((s, i) => ({ fill: s === "n" ? none : ink[s], ring: ink[s], halo: i === cur ? "1.5px solid " + ink[s] : "0" }))
  };
};
const stores = [
  mk("Westside 4", "Build", 5, "14 Dec", "PM 2", "Vendor 1", "g r g r n n n", "Rent since 16 Nov"),
  mk("Oakridge 5", "Buy", 4, "6 Jan", "PM 2", "Vendor 2", "g g r n n n n", "Rent since 19 Nov"),
  mk("Midtown 3", "Build", 2, "4 Dec", "PM 1", "Vendor 2", "g g a a n n n", ""),
  mk("Southgate 2", "Design", 1, "15 Dec", "PM 1", "Vendor 1", "g a n n n n n", ""),
  mk("Northwood 1", "Open", 0, "2 Dec", "PM 3", "Vendor 3", "g g g g g n n", ""),
  mk("Parkside 2", "Site", 0, "28 Jan", "PM 3", "Vendor 3", "g n n n n n n", ""),
  mk("Greenwood 6", "Live", 0, "16 Nov", "PM 1", "Vendor 1", "g g g g g g g", "")
];
const rows = stores.slice().sort((x, y) => y.over - x.over);
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const figures = [
  { label: "Red", icon: "alarm-clock", n: "2", sub: ">2 d over", ink: R, hasTip: true, tipAbout: "Health counts", tipTitle: "Counts only", tipText: "Programme health shows green, amber and red store counts only, never one programme colour. Green on pace, amber up to 2 d over, red more than 2 d over.", ...cell(0) },
  { label: "Amber", icon: "triangle-alert", n: "2", sub: "Up to +2 d", ink: A, hasTip: false, ...cell(1) },
  { label: "Green", icon: "circle-check", n: "3", sub: "On limit", ink: G, hasTip: false, ...cell(2) },
  { label: "Site to Retail", icon: "clock", n: "24 d", sub: "90th pct 29 d (14)", ink: head, hasTip: true, tipAbout: "Site to Retail", tipTitle: "30-day max clock", tipText: "Starts at the later of landlord handover and PM pack review done; ends at Retail takeover (30 calendar days max). Cross-store times show median, 90th percentile and count, never averages.", ...cell(3) }
];
const stageData = [["Site", 1, "g"], ["Design", 1, "a"], ["Buy", 1, "r"], ["Build", 2, "r"], ["Open", 1, "g"], ["Close", 0, "n"], ["Live", 1, "g"]].map((x) => ({ label: x[0], value: x[1], colour: ink[x[2]] }));
const monthData = [{ label: "Oct", value: 0, colour: G }, { label: "Nov", value: 1, colour: G }, { label: "Dec", value: 4, colour: G }, { label: "Jan", value: 2, colour: A }];
const cols = (first, ks) => [{ key: "stage", label: first, min: 72 }].concat(ks.map((k, i) => ({ key: "c" + i, label: k, min: 52, align: "right" })), [{ key: "tot", label: "Total", min: 52, align: "right" }]);
const rowsOf = (m) => names.map((n, i) => { const o = { stage: n, tot: String(m[i].reduce((a, b) => a + b, 0)) }; m[i].forEach((v, j) => { o["c" + j] = String(v); }); return o; });
const pm = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [0, 0, 0], [1, 0, 0]];
const vd = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [0, 0, 0], [1, 0, 0]];
const sum = (m) => ({ stage: "All stages", tot: "7", c0: String(m.reduce((a, r) => a + r[0], 0)), c1: String(m.reduce((a, r) => a + r[1], 0)), c2: String(m.reduce((a, r) => a + r[2], 0)) });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3, four: 4, chartH: 145,
  topSub: "Project Head · Bengaluru · Q4 2026 · " + (st === "empty" ? "0 stores" : "7 stores") + " · Tue 24 Nov, 10:40 IST",
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  figures, rows, stageData, monthData,
  bandSeries: [{ label: "Green", colour: G }, { label: "Amber", colour: A }, { label: "Red", colour: R }],
  monthSeries: [{ label: "In Q4", colour: G }, { label: "After Q4", colour: A }],
  types: ["All", "ServiceHub", "Lab"], cities: ["Bengaluru"], pms: ["All", "PM 1", "PM 2", "PM 3"], vendors: ["All", "Vendor 1", "Vendor 2", "Vendor 3"], periods: ["Q4 2026", "Q1 2027", "Last 30 d"],
  pmCols: cols("PM", ["PM 1", "PM 2", "PM 3"]), pmRows: rowsOf(pm).concat([sum(pm)]),
  vCols: cols("Vendor", ["V1", "V2", "V3"]), vRows: rowsOf(vd).concat([sum(vd)]),
  rules: [
    RL("Leadership home & Monday pack", "Single programme home for Project Head, CFO, VP of Projects, CEO, Retail Head and VP of Retail. Tool auto-sends the Monday 09:00 IST pack to pack readers."),
    RL("Master versions & plan", "Reads Day limits v2 (effective 1 Nov 2026), Store opening target v1 (effective 1 Oct 2026) and Thresholds v1 (at risk 2 d before limit, 3 vendor misses). 43-day plan fixed; calendar days in IST.")
  ]
};
}
}

export default ProgrammeProgressDesk
