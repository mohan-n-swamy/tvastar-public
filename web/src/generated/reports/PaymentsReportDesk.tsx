// GENERATED from "specs/013-tvastra-reports/design/canvas/PaymentsReportDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "PaymentsReportDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './PaymentsReportDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1450}

class PaymentsReportDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1450px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Finance"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Payments report"} subtitle={"Finance · Bengaluru · 1 to 24 Nov 2026 · Tue 24 Nov, 10:40 IST"} />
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
                  <a href={"ProgrammeProgressDesk.dc.html"}>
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
                  <a href={"PaymentsReportDesk.dc.html"} className={"is-on"}>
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
                        {"Could not refresh payment figures. Last loaded figures and filters stay below."}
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
                      {" Showing payment figures saved Tue 24 Nov, 10:40 IST."}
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
                      {"No payments match."}
                    </span>
                    {" Clear filters to see all projects."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"indian-rupee"} title={"No payments in this view"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Shows approved, paid and due money per store and vendor."}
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
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"125px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pms ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendors ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periods ")} defaultValue={"Nov 2026"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"Ch3ProcTrackerDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {Tc(v,"Open Oakridge 5")}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"₹20.5L due")}
                    </span>
                    {", 1 holds build. Start: "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Oakridge 5")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <section aria-label={"Payment figures"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div role={"group"} aria-label={"Payment flow figures"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      {Arr(R(v," tilesTop ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={S(Rs(v12,["min-height: 44px; padding: var(--sp-3) var(--sp-4) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," t.label ")}
                              </span>
                              {"\n                "}
                              {R(v12," t.hasTip ") ? (<>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <InfoTip about={R(v12," t.tipAbout ")} title={R(v12," t.tipTitle ")} text={R(v12," t.tipText ")} theme={R(v12," theme ")} side={"top"} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                </span>
                              </>) : null}
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <a href={"#table"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-6); line-height: 1; font-weight: 700; color: "," t.ink ","; white-space: nowrap"]))}>
                                {T(v12," t.value ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," t.sub ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"group"} aria-label={"Due and exception figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderBottom":"1px solid var(--border-default)"}}>
                      {"\n          "}
                      {Arr(R(v," tilesBot ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={S(Rs(v12,["min-height: 44px; padding: var(--sp-3) var(--sp-4) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                            {"\n              "}
                            <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," t.label ")}
                              </span>
                              {"\n                "}
                              {R(v12," t.hasTip ") ? (<>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <InfoTip about={R(v12," t.tipAbout ")} title={R(v12," t.tipTitle ")} text={R(v12," t.tipText ")} theme={R(v12," theme ")} side={"top"} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                </span>
                              </>) : null}
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <a href={R(v12," t.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-6); line-height: 1; font-weight: 700; color: "," t.ink ","; white-space: nowrap"]))}>
                                {T(v12," t.value ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," t.sub ")}
                              </span>
                              {"\n              "}
                            </a>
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
                  <section id={"table"} aria-label={"Projects and vendors"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {Tc(v,"Projects (6, ₹L)")}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Payments table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={S(Rs(v,["display: grid; grid-template-columns: "," gridCols ","; gap: var(--sp-2); align-items: center; padding-bottom: var(--sp-2); font-size: var(--ft-2); line-height: 1.272; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted)"]))}>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"}>
                          {"Project & vendor"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Stage"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage dots"} title={"Stage colours"} text={"Dots run Site, Design, Buy, Build, Go-live, Closure, Live; ring marks current stage. Design ends on Retail Coordinator accept; other stages use the +2 d rule."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Tracker"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Approved"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Committed"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Advance"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Paid"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Due now"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Retention"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Over PO"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," r.href ")} style={S(Rs(v12,["display: grid; grid-template-columns: "," gridCols ","; gap: var(--sp-2); align-items: start; min-height: 52px; padding: var(--sp-3) 0; border-top: 1px solid var(--border-subtle); text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.vendor ")}
                              </span>
                              {"\n                "}
                              {R(v12," r.hasAdvNote ") ? (<>
                                <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," r.noteInk ",""]))}>
                                  {T(v12," r.advNote ")}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span role={"img"} aria-label={R(v12," r.dotsLabel ")} style={{"display":"flex","gap":"var(--sp-2)","alignItems":"center","padding":"var(--sp-2) 0"}}>
                                {"\n                  "}
                                {Arr(R(v12," r.dots ")).map((__it, __i) => { const v17 = { ...v12, "d": __it, $index: __i }; return (
                                  <React.Fragment key={__i}>
                                    <span style={S(Rs(v17,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," d.fill ","; border: 1.5px solid "," d.ring ","; outline: "," d.halo ","; outline-offset: 1.5px"]))} />
                                  </React.Fragment>
                                ) })}
                                {"\n                "}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v12," r.stage ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.statusInk ",""]))}>
                                {T(v12," r.status ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.passed ")}
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," r.figs ")).map((__it, __i) => { const v15 = { ...v12, "f": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","textAlign":"right"}}>
                                  {"\n                  "}
                                  <span style={S(Rs(v15,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," f.ink ",""]))}>
                                    {T(v15," f.v ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v15," f.n ")}
                                  </span>
                                  {"\n                "}
                                </span>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n            "}
                          </a>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                      <div role={"row"} style={S(Rs(v,["display: grid; grid-template-columns: "," gridCols ","; gap: var(--sp-2); align-items: start; padding: var(--sp-3) 0; border-top: 1px solid var(--border-default)"]))}>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"All 6"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n            "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-danger)"}}>
                          {T(v," total.status ")}
                        </span>
                        {"\n            "}
                        {Arr(R(v," total.figs ")).map((__it, __i) => { const v13 = { ...v, "f": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v13," f.v ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <section aria-label={"Paid by project"}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={Tc(v,"Paid (₹L)")} series={R(v," paidSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," paidData ")} max={R(v," maxPaid ")} format={R(v," fmt ")} height={R(v," chartH ")} tone={"var(--text-success)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </section>
                    {"\n        "}
                    <section aria-label={"Due now by project"}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ChartFrame title={Tc(v,"Due (₹L)")} series={R(v," dueSeries ")}>
                          {"\n            "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," dueData ")} max={R(v," maxDue ")} format={R(v," fmt ")} height={R(v," chartH ")} tone={"var(--text-accent)"} />
                          </span>
                          {"\n          "}
                        </__DS.ChartFrame>
                      </span>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"Rules"}
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                      {"\n          "}
                      {Arr(R(v," rules ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," r.k ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," r.v ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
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
const L = (n) => n.toFixed(1);
const mk = (name, short, vendor, stage, over, marks, appr, comm, adv, paid, due, ret, above, advNote, href) => {
  const states = marks.split(" "), cur = names.indexOf(stage);
  return {
    name, short, vendor, stage, over, appr, comm, adv, paid, due, ret, above, states, cur,
    advNote: advNote || "", href: href || "StoreDesk.dc.html",
    stageWords: stage + (over > 0 ? " +" + over + " d" : ""),
    dotsLabel: "Stages: " + names.map((n, i) => n + " " + word[states[i]] + (i === cur ? ", now" : "")).join(", ")
  };
};
const all = [
  mk("Oakridge 5", "OR5", "Electrical vendor", "Buy", 4, "g g r n n n n", [9, 2], [12, 1], [2.0, 1], [4.5, 1], [3, 1, 1, "Holds build", "Passed 20 Nov"], [0.5, 1], [0.4, 1], "Held adv PO-0118 (₹1.5L) · Tracker", "Ch3ProcTrackerDesk.dc.html"),
  mk("Westside 4", "WS4", "Civil vendor", "Build", 5, "g r g r n n n", [18, 3], [24, 1], [3.5, 1], [10, 2], [5, 1, 0, "In tracker", "Passed 18 Nov"], [0.9, 1], [0.8, 1], ""),
  mk("Southgate 2", "SG2", "Civil vendor", "Design", 1, "g a n n n n n", [12, 2], [18, 1], [2.5, 1], [6, 1], [6, 1, 0, "In tracker", "Passed 21 Nov"], [0.6, 1], [0, 0], ""),
  mk("Midtown 3", "MT3", "Civil vendor", "Build", 2, "g g a a n n n", [15, 3], [20, 1], [2.0, 1], [12, 2], [3, 1, 0, "In tracker", "Passed 22 Nov"], [0.8, 1], [0, 0], ""),
  mk("Northwood 1", "NW1", "Civil vendor", "Open", 0, "g g g g g n n", [8, 2], [10, 1], [1.0, 1], [5.5, 1], [2.5, 1, 0, "Part paid", "Passed 19 Nov"], [0.4, 1], [0, 0], ""),
  mk("Parkside 2", "PS2", "Electrical vendor", "Site", 0, "g n n n n n n", [4, 1], [8, 1], [0.5, 1], [3, 1], [1, 1, 0, "In tracker", "Passed 23 Nov"], [0.2, 1], [0, 0], "")
];
const sum = (k) => [all.reduce((a, r) => a + r[k][0], 0), all.reduce((a, r) => a + r[k][1], 0)];
const T = { appr: sum("appr"), comm: sum("comm"), adv: sum("adv"), paid: sum("paid"), due: sum("due"), ret: sum("ret"), above: sum("above") };
const holdN = all.reduce((a, r) => a + r.due[2], 0);
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const tilesTop = [
  { label: "Approved", value: "₹" + L(T.appr[0]) + "L", sub: T.appr[1] + " bills", ink: head, hasTip: false, ...cell(0) },
  { label: "Committed", value: "₹" + L(T.comm[0]) + "L", sub: T.comm[1] + " POs", ink: head, hasTip: true, tipAbout: "Committed", tipTitle: "Uploaded build POs", tipText: "Sum of item-wise PO Excels uploaded as proof of externally sent build POs, plus carry-over open POs at go-live. Build packages only; design invoicing stays outside.", ...cell(1) },
  { label: "Advance", value: "₹" + L(T.adv[0]) + "L", sub: T.adv[1] + " paid", ink: head, hasTip: false, ...cell(2) },
  { label: "Billed", value: "₹51.0L", sub: "10 bills", ink: head, hasTip: false, ...cell(3) },
  { label: "Paid", value: "₹" + L(T.paid[0]) + "L", sub: T.paid[1] + " bills", ink: G, hasTip: false, ...cell(4) }
];
const tilesBot = [
  { label: "Due now", value: "₹" + L(T.due[0]) + "L", sub: T.due[1] + " open", ink: A, href: "#table", hasTip: true, tipAbout: "Due now", tipTitle: "Open in Finance tracker", tipText: "Balance left after advance set-offs and retention for advances and ratified bills passed to Finance tracker. Finance pays outside; Tvastar makes no payment-date promise.", ...cell(0) },
  { label: "Retention", value: "₹" + L(T.ret[0]) + "L", sub: T.ret[1] + " POs", ink: head, href: "#table", hasTip: true, tipAbout: "Retention", tipTitle: "Retention policy", tipText: "Held at 5% for 6 months or 1 year per VP of Projects policy v2 (effective 1 Nov 2026), read from uploaded external PO terms.", ...cell(1) },
  { label: "Over PO", value: "₹" + L(T.above[0]) + "L", sub: T.above[1] + " bills", ink: R, href: "#table", hasTip: true, tipAbout: "Bills above PO", tipTitle: "Bills above PO", tipText: "Bills certified above the uploaded purchase order value. Require approval by Project Head and VP of Projects before passing to Finance tracker.", ...cell(2) },
  { label: "Held adv", value: "₹1.5L", sub: "1 cancelled", ink: R, href: "Ch3ProcTrackerDesk.dc.html", hasTip: true, tipAbout: "Held advance", tipTitle: "Cancelled-PO advance", tipText: "Read-only held advance on cancelled PO-0118. Stays counted until Procurement or Finance clears it against the next PO on Procurement tracker.", ...cell(3) }
];
const byHold = (a, b) => b.due[2] - a.due[2] || b.above[0] - a.above[0] || b.due[0] - a.due[0];
const sorted = all.slice().sort(byHold);
const gridCols = "22px minmax(0, 1.3fr) 114px 100px repeat(7, 77px)";
const cnt = (n, u) => (n === 0 ? "0" : n + " " + u);
const figs = (r) => [
  { v: L(r.appr[0]), n: cnt(r.appr[1], "b"), ink: head },
  { v: L(r.comm[0]), n: cnt(r.comm[1], "PO"), ink: head },
  { v: L(r.adv[0]), n: cnt(r.adv[1], "adv"), ink: head },
  { v: L(r.paid[0]), n: cnt(r.paid[1], "b"), ink: head },
  { v: L(r.due[0]), n: r.due[2] > 0 ? "holds 4.S" : cnt(r.due[1], "open"), ink: r.due[2] > 0 ? R : head },
  { v: L(r.ret[0]), n: cnt(r.ret[1], "PO"), ink: head },
  { v: L(r.above[0]), n: cnt(r.above[1], "b"), ink: r.above[0] > 0 ? R : head }
];
const rows = sorted.map((r) => {
  const holds = r.due[2] > 0;
  return {
    name: r.name, vendor: r.vendor, advNote: r.advNote, hasAdvNote: r.advNote !== "",
    href: r.href, noteInk: r.advNote.startsWith("Held") ? A : "var(--text-muted)",
    icon: holds ? "triangle-alert" : "receipt-indian-rupee", iconInk: holds ? R : "var(--text-faint)",
    stage: r.stageWords, dotsLabel: r.dotsLabel,
    dots: r.states.map((s, i) => ({ fill: s === "n" ? none : ink[s], ring: ink[s], halo: i === r.cur ? "1.5px solid " + ink[s] : "0" })),
    status: r.due[3], statusInk: holds ? R : (r.due[3] === "Part paid" ? G : head),
    passed: r.due[4], figs: figs(r)
  };
});
const total = { status: holdN + " holds build", figs: figs({ ...T, due: [T.due[0], T.due[1], 0] }) };
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, gridCols, total, tilesTop, tilesBot, rows,
  chartH: 135, maxPaid: 12, maxDue: 6, fmt: (v) => v.toFixed(1),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "insights", label: "Insights", icon: "gauge" } ] }
  ],
  paidSeries: [],
  paidData: sorted.map((r) => ({ label: r.short, value: r.paid[0], colour: G })),
  dueSeries: [{ label: "Holds build", colour: R }, { label: "Open", colour: A }],
  dueData: sorted.map((r) => ({ label: r.short, value: r.due[0], colour: r.due[2] > 0 ? R : A })),
  cities: ["Bengaluru"], pms: ["All", "PM 1", "PM 2", "PM 3"], vendors: ["All", "Civil", "Electrical"], periods: ["Nov 2026", "Oct 2026"],
  rules: [
    RL("Readers & privacy", "Finance, CFO, PM, Project Head, VP of Projects, VP of Retail and CEO within city scope. Vendors never see this screen or other vendor amounts."),
    RL("Currency & read-only", "Figures in ₹ lakh without tax. Read only: open a row to act on the source record. Pre-agreement exposure sits on Budget view in Release 2."),
    RL("Bar codes & dates", "OR5 Oakridge, WS4 Westside, SG2 Southgate, MT3 Midtown, NW1 Northwood, PS2 Parkside. Passed dates record Finance tracker hand-off in IST.")
  ]
};
}
}

export default PaymentsReportDesk
