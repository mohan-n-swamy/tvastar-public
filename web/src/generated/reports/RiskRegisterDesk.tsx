// GENERATED from "specs/013-tvastra-reports/design/canvas/RiskRegisterDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "RiskRegisterDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, BarChart, Button, ChartFrame, EmptyState, Icon, NavRail, Select, Tag, TopBar
import InfoTip from '../shared/InfoTip'
import './RiskRegisterDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1584}

class RiskRegisterDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1584px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"insights"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Risk register"} subtitle={"Project Head · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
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
                  <a href={"RiskRegisterDesk.dc.html"} className={"is-on"}>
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh risks. Last loaded figures and filters stay below."}
                      </__DS.Alert>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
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
                      {" Showing risks saved Tue 24 Nov, 10:40 IST."}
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
                      {"No risks match."}
                    </span>
                    {" Clear filters to see the register."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"triangle-alert"} title={"No risks in this view"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Open programme risks appear here, oldest first."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"x"}>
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
                    <div style={{"width":"155px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cities ")} defaultValue={"Bengaluru"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"155px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Kind"} options={R(v," kinds ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"155px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Owner"} options={R(v," owners ")} defaultValue={"All"} />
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
                      {"10 open risks"}
                    </span>
                    {", 4 past limit, 1 refused licence. Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Westside 4")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Store health counts"} style={{"display":"flex","alignItems":"center","flexWrap":"wrap","gap":"var(--sp-5)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Store health (7)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Store health counts"} title={"Store health counts"} text={"Store counts from Day limits v2 and Project health rules (effective 1 Nov 2026; green on pace, amber up to 2 d over, red past max until loaded). No single programme colour."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    {Arr(R(v," healthCounts ")).map((__it, __i) => { const v11 = { ...v, "h": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={"ProgrammeProgressDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: inline-flex; color: "," h.ink ",""]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," h.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-5); line-height: 1; font-weight: 700; color: "," h.ink ",""]))}>
                            {T(v11," h.n ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                            {T(v11," h.label ")}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," h.sub ")}
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Day limits v2, Project health rules (1 Nov 2026)"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Risks by kind"} style={{"display":"grid","gridTemplateColumns":"repeat(6, minmax(0, 1fr))","borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," tiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-3) var(--sp-3) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.12em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," t.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," t.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," t.tipAbout ")} title={R(v11," t.tipTitle ")} text={R(v11," t.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={"#risks"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-6); line-height: 1; font-weight: 700; color: "," t.ink ",""]))}>
                              {T(v11," t.n ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," t.sub ")}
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
                  <section id={"risks"} aria-label={"Open risks"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Open risks (10)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Open risks"} title={"Oldest first, read only"} text={"Sorted oldest first; age counts calendar days with no separate risk deadline. Each row opens its source record. Severity scale values are not yet set."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Open risks table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"140px 175px minmax(0, 1fr) 165px 110px 92px 115px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Kind"}
                        </span>
                        <span role={"cell"}>
                          {"Owner"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Age (days)"}
                        </span>
                        <span role={"cell"}>
                          {"Over"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Stage"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Stage dots"} title={"Stage colours"} text={"Dots run Site, Design, Buy, Build, Go-live, Closure, Live; ring marks current stage. Coloured by the store health rules shown above."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"StoreDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"140px 175px minmax(0, 1fr) 165px 110px 92px 115px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," r.store ")}
                            </span>
                            {"\n              "}
                            <span>
                              {R(v12," r.hasIcon ") ? (<>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Tag icon={R(v12," r.icon ")}>
                                    {T(v12," r.kind ")}
                                  </__DS.Tag>
                                </span>
                              </>) : null}
                              {R(v12," r.noIcon ") ? (<>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Tag>
                                    {T(v12," r.kind ")}
                                  </__DS.Tag>
                                </span>
                              </>) : null}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," r.owner ")}
                            </span>
                            {"\n              "}
                            <span>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={"neutral"}>
                                  {T(v12," r.state ")}
                                </__DS.Badge>
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.ageText ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.since ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span>
                              {"\n                "}
                              {R(v12," r.isLate ") ? (<>
                                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                                  </span>
                                  {T(v12," r.overText ")}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span role={"img"} aria-label={R(v12," r.dotsLabel ")} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                {Arr(R(v12," r.dots ")).map((__it, __i) => { const v17 = { ...v12, "d": __it, $index: __i }; return (
                                  <React.Fragment key={__i}>
                                    <span style={S(Rs(v17,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," d.fill ","; border: 1.5px solid "," d.ring ","; outline: "," d.out ","; outline-offset: 1.5px"]))} />
                                  </React.Fragment>
                                ) })}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.stage ")}
                              </span>
                              {"\n              "}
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
                  <section aria-label={"Open risks by kind"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ChartFrame title={"Open risks by kind"} series={R(v," kindSeries ")}>
                        {"\n          "}
                        <a href={"#risks"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.BarChart data={R(v," kindData ")} max={R(v," three ")} height={R(v," chartH ")} tone={"var(--text-heading)"} />
                          </span>
                        </a>
                        {"\n        "}
                      </__DS.ChartFrame>
                    </span>
                    {"\n      "}
                  </section>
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
const S = {
  "Westside 4": { st: "Build", t: "Build +5 d", m: "g r g r n n n" },
  "Oakridge 5": { st: "Buy", t: "Buy +4 d", m: "g g r n n n n" },
  "Midtown 3": { st: "Build", t: "Build +2 d", m: "g g a a n n n" },
  "Southgate 2": { st: "Design", t: "Design +1 d", m: "g a n n n n n" },
  "Northwood 1": { st: "Open", t: "Open", m: "g g g g g n n" },
  "Parkside 2": { st: "Site", t: "Site", m: "g n n n n n n" },
  "Greenwood 6": { st: "Live", t: "Live", m: "g g g g g g g" }
};
const K = {
  tdd: { kind: "Accepted TDD risk", icon: "triangle-alert", short: "TDD" },
  blk: { kind: "Blocker & handover", icon: "ban", short: "Blocker" },
  late: { kind: "Late store", icon: "alarm-clock", short: "Late" },
  unfit: { kind: "Unfit store", icon: "", short: "Unfit" },
  bill: { kind: "Bill above PO", icon: "receipt-indian-rupee", short: "Over PO" },
  gap: { kind: "Licence & custody", icon: "file-text", short: "Licence" }
};
const dates = { 12: "12 Nov", 9: "15 Nov", 7: "17 Nov", 6: "18 Nov", 5: "19 Nov", 4: "20 Nov", 3: "21 Nov", 2: "22 Nov", 1: "23 Nov" };
const mk = (store, k, state, owner, age, over) => {
  const s = S[store], cur = names.indexOf(s.st), marks = s.m.split(" ");
  return {
    store, kind: K[k].kind, icon: K[k].icon, hasIcon: K[k].icon !== "", noIcon: K[k].icon === "",
    state, owner, age, since: dates[age], over, isLate: over > 0, overText: "+" + over + " d",
    ageText: age + " d", stage: s.t,
    dots: marks.map((m, i) => ({ fill: m === "n" ? none : ink[m], ring: ink[m], out: i === cur ? "1.5px solid " + ink[m] : "0" })),
    dotsLabel: "Stages: " + names.map((n, i) => n + " " + word[marks[i]] + (i === cur ? ", now" : "")).join(", ")
  };
};
const items = [
  mk("Midtown 3", "tdd", "Accepted", "Retail Head", 12, 0),
  mk("Westside 4", "blk", "Frozen", "Project Head, Retail Head", 9, 0),
  mk("Southgate 2", "gap", "Refused (frozen)", "Central FM", 6, 0),
  mk("Greenwood 6", "gap", "FM warn D5", "Central FM", 6, 0),
  mk("Westside 4", "late", "Behind", "PM", 5, 5),
  mk("Northwood 1", "unfit", "Needs direction", "Project Head, VP of Projects", 5, 1),
  mk("Oakridge 5", "late", "Behind", "PM", 4, 4),
  mk("Parkside 2", "blk", "Handover refused", "Hunting (2 d)", 2, 0),
  mk("Northwood 1", "gap", "Licence past date", "Central FM", 2, 2),
  mk("Oakridge 5", "bill", "Awaiting approval", "Project Head, VP of Projects", 1, 0)
];
const keys = ["tdd", "blk", "late", "unfit", "bill", "gap"];
const cnt = (k) => items.filter((r) => r.kind === K[k].kind).length;
const line = "1px solid var(--border-subtle)", pad = "var(--sp-3)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const healthCounts = [
  { icon: "alarm-clock", n: "2", label: "Red", sub: ">2 d", ink: R },
  { icon: "triangle-alert", n: "2", label: "Amber", sub: "up to +2 d", ink: A },
  { icon: "circle-check", n: "3", label: "Green", sub: "On pace", ink: G }
];
const tiles = [
  { label: "TDD risks", n: "1", sub: "Accepted", ink: head, hasTip: false, ...cell(0) },
  { label: "Blockers", n: "2", sub: "1 frozen", ink: R, hasTip: true, tipAbout: "Blockers and handover", tipTitle: "Hard blockers & handover", tipText: "Hard blocker freezes the project until a head accepts evidence. Refused handover goes to Hunting (2 d), escalates to Retail Head, and pauses the 30-day clock.", ...cell(1) },
  { label: "Late", n: "2", sub: "2 past max", ink: R, hasTip: false, ...cell(2) },
  { label: "Unfit", n: "1", sub: "Recovery", ink: R, hasTip: true, tipAbout: "Unfit stores", tipTitle: "Unfit recovery", tipText: "Project Head and VP of Projects own recovery until City Head marks the store Fit.", ...cell(3) },
  { label: "Over PO", n: "1", sub: "Approval", ink: A, hasTip: false, ...cell(4) },
  { label: "Licences", n: "3", sub: "1 refused", ink: R, hasTip: true, tipAbout: "Licences and custody", tipTitle: "Licences & FM custody", tipText: "Refused licence freezes go-live until Central FM marks Resolved with proof. City FM signs handover in 3 d (no auto-transfer).", ...cell(5) }
];
const kindData = keys.map((k) => ({ label: K[k].short, value: cnt(k), colour: (k === "late" || k === "unfit" || k === "gap") ? R : (k === "blk" || k === "bill" ? A : N) }));
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, three: 3, chartH: 135,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cities: ["Bengaluru"], kinds: ["All"].concat(keys.map((k) => K[k].kind)), owners: ["All", "PM", "Hunting team", "Project Head", "Retail Head", "VP of Projects", "Central FM"],
  healthCounts, tiles, rows: items, kindData,
  kindSeries: [{ label: "Within", colour: N }, { label: "Open", colour: A }, { label: "Past limit", colour: R }],
  rules: [
    RL("TDD & over-PO bills", "Accepted TDD risks are Critical or Blocker items accepted by Retail Head with decision date. Bills certified above PO need Project Head and VP of Projects approval."),
    RL("Access & calendar days", "Read-only for Project Head, Retail Head, VP of Retail, VP of Projects, CFO and CEO within city scope. All ages count calendar days in IST.")
  ]
};
}
}

export default RiskRegisterDesk
