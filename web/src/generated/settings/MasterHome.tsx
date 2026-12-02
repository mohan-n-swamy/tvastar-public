// GENERATED from "specs/012-tvastra-master/design/canvas/MasterHome.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MasterHome"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Accordion, Alert, BarChart, Button, ChartFrame, EmptyState, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './MasterHome.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2860}

class MasterHome extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2860px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"settings"} header={"Tvastar"} footer={"Project Head"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Settings"} breadcrumbs={"Settings"} subtitle={"Master data home · Project Head · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                      {"\n            "}
                      <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                        </span>
                        {"Ask Tvastar"}
                      </a>
                      {"\n            "}
                      <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                        </span>
                        {"Profile"}
                      </a>
                      {"\n          "}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <nav className={"s-nav"} aria-label={"Settings sections"} style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-4)","borderBottom":"1px solid var(--border-subtle)"}}>
                    {"\n          "}
                    {Arr(R(v," navTabs ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <a href={R(v11," t.href ")} data-active={R(v11," t.active ")} style={{"display":"inline-flex","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","lineHeight":"1.272","whiteSpace":"nowrap","textDecoration":"none"}}>
                          {T(v11," t.label ")}
                        </a>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </nav>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Could not load"}>
                        {"Master lists could not be loaded. Nothing was changed."}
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
                      {" Edits need a connection. Counts from 10:40 IST shown below."}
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
                      {"No master lists loaded yet."}
                    </span>
                    {" Open a list screen to upload Excel, PDF or image."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clock"} title={"No master list loaded"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"All 20 file-loaded lists open on their own screen, parse uploaded files and confirm in one tap."}
                      </p>
                      {"\n          "}
                      <a href={"MasterListVendors.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"}>
                            {"Open a list screen"}
                          </__DS.Button>
                        </span>
                      </a>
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
                    <div style={{"width":"190px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Kept by"} options={R(v," keeperOpts ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"State"} options={R(v," stateOpts ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"list-checks"}>
                          {"My Tasks"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {T(v," answer.owed ")}
                      {" of "}
                      {T(v," answer.total ")}
                      {" entries awaited,"}
                    </span>
                    {" plus 2 cutover loads. "}
                    <span style={{"fontWeight":"700"}}>
                      {T(v," answer.mine ")}
                      {" sit with you"}
                    </span>
                    {" (Project Head)."}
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
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ",""]))}>
                              {T(v11," f.n ")}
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
                  <section id={"lists"} aria-label={"Every master list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"Master entries ("}
                          {T(v," answer.total ")}
                          {")"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Master entries"} title={"Own screens vs Settings"} text={"All 20 file-loaded lists parse Excel, PDF or image for one-tap save (no row typing). Settings sections hold limits, PO upload days and House rules H1 to H27."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Yours first"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Master entries table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.9fr) 118px 96px 86px 134px 138px 16px","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-2) var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Entry"}
                        </span>
                        <span role={"cell"}>
                          {"Kept by"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Rows"}
                        </span>
                        <span role={"cell"}>
                          {"Version"}
                        </span>
                        <span role={"cell"}>
                          {"Owed / note"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," sections ")).map((__it, __i) => { const v12 = { ...v, "g": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                            <__DS.Accordion title={R(v12," g.label ")} subtitle={R(v12," g.note ")} defaultOpen={R(v12," g.open ")}>
                              {"\n              "}
                              {Arr(R(v12," g.rows ")).map((__it, __i) => { const v16 = { ...v12, "r": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  {"\n                "}
                                  <a href={R(v16," r.href ")} style={S(Rs(v16,["display: grid; grid-template-columns: 24px minmax(0, 1.9fr) 118px 96px 86px 134px 138px 16px; gap: var(--sp-3); align-items: start; min-height: 52px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-3); border-top: 1px solid var(--border-subtle); border-left: 1.5px solid "," r.edge ","; text-decoration: none; color: var(--text-body); border-bottom: 0"]))}>
                                    {"\n                  "}
                                    <span style={S(Rs(v16,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                                      <span className="sc-host-x" style={{ display: "contents" }}>
                                        <__DS.Icon name={R(v16," r.icon ")} size={R(v16," sixteen ")} />
                                      </span>
                                    </span>
                                    {"\n                  "}
                                    <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                      <span style={S(Rs(v16,["font-size: var(--ft-4); "," r.nameSt ",""]))}>
                                        {T(v16," r.lead ")}
                                      </span>
                                      <span style={{"color":"var(--text-muted)"}}>
                                        {T(v16," r.sec ")}
                                      </span>
                                    </span>
                                    {"\n                  "}
                                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                      {T(v16," r.keeper ")}
                                    </span>
                                    {"\n                  "}
                                    <span style={S(Rs(v16,["font-size: var(--ft-3); line-height: 1.272; "," r.stStyle ",""]))}>
                                      {T(v16," r.state ")}
                                    </span>
                                    {"\n                  "}
                                    <span style={S(Rs(v16,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," r.rowInk ",""]))}>
                                      {T(v16," r.rows ")}
                                    </span>
                                    {"\n                  "}
                                    <span style={S(Rs(v16,["font-size: var(--ft-3); line-height: 1.272; "," r.saveSt ",""]))}>
                                      {T(v16," r.save ")}
                                    </span>
                                    {"\n                  "}
                                    <span style={S(Rs(v16,["font-size: var(--ft-3); line-height: 1.272; color: "," r.owedInk ",""]))}>
                                      {T(v16," r.owed ")}
                                    </span>
                                    {"\n                  "}
                                    <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                                      <span className="sc-host-x" style={{ display: "contents" }}>
                                        <__DS.Icon name={"chevron-right"} size={R(v16," sixteen ")} />
                                      </span>
                                    </span>
                                    {"\n                "}
                                  </a>
                                  {"\n              "}
                                </React.Fragment>
                              ) })}
                              {"\n            "}
                            </__DS.Accordion>
                          </span></span>
                          {"\n          "}
                        </React.Fragment>
                      ) })}
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"cutover"} aria-label={"Go-live cutover loads"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Go-live cutover (2)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Go-live cutover"} title={"One-time launch loads"} text={"Existing open stores, carry-over open POs for stores in build or closure, and past BOQs load once at go-live so live stores enter Chapter 7 cleanly."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Cutover loads table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.8fr) 160px 100px 90px 160px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Load"}
                        </span>
                        <span role={"cell"}>
                          {"Kept by"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Count"}
                        </span>
                        <span role={"cell"}>
                          {"When"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," cutovers ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1.8fr) 160px 100px 90px 160px","gap":"var(--sp-3)","alignItems":"start","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"paddingTop":"var(--sp-1)","color":"var(--text-accent)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," c.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," c.name ")}
                              </span>
                              <span style={{"color":"var(--text-muted)"}}>
                                {T(v12," c.desc ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," c.keeper ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                              {"Awaited"}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontWeight":"600","color":"var(--text-danger)"}}>
                              {T(v12," c.count ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-body)"}}>
                              {T(v12," c.when ")}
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
                  <section id={"cities"} aria-label={"City readiness"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span>
                          {"City readiness (5 checks)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"City readiness"} title={"5 checks to start a store"} text={"Checks 1 to 3 gate Chapter 1 (city listed, 4 heads set, PM assigned); Check 4 gates vendor pick (vendors per PO type); Check 5 gates pricing (active rates per PO type)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </h2>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-5)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-accent)","fontWeight":"600"}}>
                          {"Sample cities"}
                        </span>
                        {"\n            "}
                        <a href={"MasterListCities.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                          {"List: Cities"}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                          </span>
                        </a>
                        {"\n          "}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"City readiness table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"150px repeat(5, minmax(0, 1fr)) 130px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"City"}
                        </span>
                        <span role={"cell"}>
                          {"City list"}
                        </span>
                        <span role={"cell"}>
                          {"4 heads"}
                        </span>
                        <span role={"cell"}>
                          {"PM"}
                        </span>
                        <span role={"cell"}>
                          {"Vendors"}
                        </span>
                        <span role={"cell"}>
                          {"Rates"}
                        </span>
                        <span role={"cell"}>
                          {"Ready"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," cityRows ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"MasterListCities.dc.html"} style={{"display":"grid","gridTemplateColumns":"150px repeat(5, minmax(0, 1fr)) 130px","gap":"var(--sp-3)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                            {"\n              "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," c.name ")}
                              {" ("}
                              {T(v12," c.code ")}
                              {")"}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," c.checks ")).map((__it, __i) => { const v15 = { ...v12, "k": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <span style={S(Rs(v15,["display: inline-flex; align-items: center; gap: var(--sp-2); font-weight: 700; color: "," k.ink ",""]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v15," k.icon ")} size={R(v15," sixteen ")} />
                                  </span>
                                  {T(v15," k.word ")}
                                </span>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                            <span style={S(Rs(v12,["font-weight: 700; color: "," c.stInk ",""]))}>
                              {T(v12," c.answer ")}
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Last 5 saves & chart"}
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
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.1fr) minmax(0, 1fr)","gap":"var(--sp-7)","padding":"var(--sp-3) 0","alignItems":"start"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Last 5 saves"}
                          </span>
                          {"\n              "}
                          {Arr(R(v," saves ")).map((__it, __i) => { const v14 = { ...v, "e": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                {"\n                  "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," e.when ")}
                                  {" · "}
                                  {T(v14," e.what ")}
                                </span>
                                {"\n                  "}
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v14," e.why ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ChartFrame title={"Awaited entries by keeper"} subtitle={R(v," chartSub ")} series={R(v," noSeries ")} source={"Data as of Tue 24 Nov, 10:40 IST."}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," owedData ")} max={R(v," owedMax ")} height={R(v," chartH ")} tone={"var(--text-accent)"} />
                            </span>
                            {"\n            "}
                          </__DS.ChartFrame>
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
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
const nav = (label, href, active) => ({ label, href, active: active ? "true" : "false" });
const navTabs = [
  nav("Master home", "MasterHome.dc.html", true),
  nav("Vendors", "MasterVendors.dc.html", false),
  nav("Rates & PO", "MasterRates.dc.html", false),
  nav("BOQ & layouts", "MasterBoq.dc.html", false),
  nav("Cities & design", "MasterDesign.dc.html", false),
  nav("Checklists", "MasterChecklists.dc.html", false),
  nav("Day limits & rules", "MasterCalendar.dc.html", false),
  nav("Money & points", "MasterMoney.dc.html", false),
  nav("Upkeep", "MasterUpkeep.dc.html", false)
];
const SEL = "List of vendors and the emails of their people";
const DAYS = ["Mon 16 Nov", "Tue 17 Nov", "Wed 18 Nov", "Thu 19 Nov", "Fri 20 Nov", "Mon 23 Nov"];
const raw = [
  ["House rules (H1 to H27)", "VP of Projects", "loaded", "27 rules", "Settings: Day limits & rules", "MasterCalendar.dc.html#house-rules", "Rules drawer reads live"],
  ["Day limits (31 steps, calendar days)", "VP of Projects", "loaded", "31 steps", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Running stores keep start"],
  ["Thresholds on watched numbers", "VP of Projects", "v1", "3 values", "Settings: Money & points", "MasterMoney.dc.html", "Miss 3, PM 6, at risk 2 d"],
  ["External PO upload limit (3.6)", "Procurement", "loaded", "3 days", "Settings: Rates & PO", "MasterRates.dc.html#po-limit", "Item-wise Excel proof"],
  ["Fitment score values & severity scale", "Project Head", "awaited", "0 rows", "Settings: Money & points", "MasterMoney.dc.html", "First load"],
  ["Vendor point values (16 d build award)", "Project Head", "awaited", "0 rows", "Settings: Money & points", "MasterMoney.dc.html", "First load"],
  ["Agency points lost per revision", "Project Head", "awaited", "0 rows", "Settings: Money & points", "MasterMoney.dc.html", "First load"],
  ["Delay reasons (10 fixed reasons)", "Project Head", "v1", "10 rows", "Settings: Money & points", "MasterMoney.dc.html", "Loaded v1"],
  ["Store opening target (city & quarter)", "Retail Head", "awaited", "0 rows", "Settings: Cities & design", "MasterDesign.dc.html", "First save is baseline"],
  ["Past BOQs, estimates and rates", "Procurement", "awaited", "0 rows", "List: Past BOQs", "MasterListPastBoq.dc.html", "Once at go-live"],
  ["Per-role store checklist & heads policy", "Function heads", "loaded", "3 kinds", "Settings: Checklists", "MasterChecklists.dc.html", "Heads add lists later"],
  ["TDD Part A checklist & 15-doc list", "Retail Head", "loaded", "35 + 15", "List: TDD Part A", "MasterListTddA.dc.html", "Current"],
  ["TDD Part B checklist", "Project Head", "loaded", "58 items", "List: TDD Part B", "MasterListTddB.dc.html", "Current"],
  ["TDD Part C form (decision & risk)", "Project Head", "loaded", "44 fields", "List: TDD Part C", "MasterListTddC.dc.html", "Current"],
  ["City approvers (4 heads per city)", "Tool admin", "awaited", "0 rows", "Users and access", "../../004-tvastra-shared/design/canvas/Users.dc.html", "First load"],
  ["SDR format (offline file)", "Project Head", "awaited", "0 files", "List: SDR format", "MasterListSdrFormat.dc.html", "First load"],
  ["3D checklists (with fixture layout)", "Retail Head", "awaited", "0 rows", "List: 3D checklists", "MasterList3dChecklists.dc.html", "First load"],
  ["Design rule book", "Retail Head", "kept", "Sample", "Settings: Cities & design", "MasterDesign.dc.html", "Kept current"],
  ["Rate list (per-vendor, no GST)", "Procurement", "awaited", "0 rows", "List: Rate list", "MasterListRateList.dc.html", "Live on start date"],
  ["Template BOQs (100, 200 & 300 sq ft)", "PM", "awaited", "0 rows", "List: Template BOQs", "MasterListTemplateBoq.dc.html", "First load"],
  ["Capex & store cost approval threshold", "VP of Projects", "loaded", "1 value", "Settings: Money & points", "MasterMoney.dc.html", "Alerts CEO at once"],
  ["Construction schedule (Day 1 to Day 16)", "Project Head", "loaded", "39 rows", "List: Schedule", "MasterListSchedule.dc.html", "5 phases, 5 hold points"],
  ["Quality checklist (5 stages)", "Project Head", "loaded", "45 items", "List: Quality", "MasterListQuality.dc.html", "Current"],
  ["Admin takeover checklist", "Central FM", "loaded", "155 items", "List: Admin takeover", "MasterListTakeoverAdmin.dc.html", "Current"],
  ["Retail takeover checklist", "Retail Head", "loaded", "44 items", "List: Retail takeover", "MasterListTakeoverRetail.dc.html", "Current"],
  ["Compliance checklist, section K", "Central FM", "loaded", "11 items", "List: Compliance", "MasterListCompliance.dc.html", "Current"],
  ["FM 30-day visit checklist", "Central FM", "loaded", "24 items", "List: FM 30-day visit", "MasterListFmVisit.dc.html", "Current"],
  ["Returns before escalation (2)", "Project Head", "loaded", "1 value", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Current"],
  ["Property engineering limits", "Project Head", "loaded", "4 limits", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Current"],
  ["Design file kinds", "Retail Head", "awaited", "0 rows", "Settings: Cities & design", "MasterDesign.dc.html", "First load"],
  ["Default GC early advance (PI)", "VP of Projects", "loaded", "1 value", "Settings: Money & points", "MasterMoney.dc.html", "Paid outside Tvastar"],
  ["List of vendors and the emails of their people", "Procurement", "kept", "Sample", "List: Vendors & emails", "MasterListVendors.dc.html", "PM manages outside people"],
  ["PO types & package mapping", "Procurement", "loaded", "12 + 1", "Settings: Rates & PO", "MasterRates.dc.html", "External PO tracking"],
  ["BOQ check thresholds", "VP of Projects", "loaded", "3 limits", "Settings: Money & points", "MasterMoney.dc.html", "Current"],
  ["GFC legend check categories", "Project Head", "loaded", "Sample", "Settings: Checklists", "MasterChecklists.dc.html", "Current"],
  ["Late-task reminder & escalation ladder", "Project Head", "loaded", "1 ladder", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Current"],
  ["Retention rate and period", "VP of Projects", "loaded", "2 values", "Settings: Money & points", "MasterMoney.dc.html", "Tracked for Ch 6 closure"],
  ["Handover document contents & Ch 6 templates", "Project Head", "awaited", "0 rows", "List: Handover docs", "MasterListHandoverDocs.dc.html", "First load"],
  ["Store review contents", "Project Head", "awaited", "0 rows", "List: Store review", "MasterListStoreReview.dc.html", "First load"],
  ["Asset QR re-check days", "Central FM", "loaded", "1 value", "Settings: Upkeep", "MasterUpkeep.dc.html", "Current"],
  ["Upkeep calendar intervals", "Central FM", "loaded", "5 values", "Settings: Upkeep", "MasterUpkeep.dc.html", "Current"],
  ["Paint choices & least upkeep photos", "PM", "awaited", "0 rows", "Settings: Upkeep", "MasterUpkeep.dc.html", "First load"],
  ["Repeat fault window (30 days)", "Central FM", "loaded", "1 value", "Settings: Upkeep", "MasterUpkeep.dc.html", "Current"],
  ["Monday programme pack schedule", "VP of Projects", "loaded", "Auto Mon", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Auto-sent Monday 09:00"],
  ["Monday pack readers group", "Tool admin", "kept", "5+ staff", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Staff login only"],
  ["Project health rules (counts only)", "VP of Projects", "awaited", "0 values", "Settings: Money & points", "MasterMoney.dc.html", "Editable anytime"],
  ["Kaizen window & min finished stores", "VP of Projects", "loaded", "2 values", "Settings: Money & points", "MasterMoney.dc.html", "Current"],
  ["Staff session limits", "Tool admin", "loaded", "2 limits", "Users and access", "../../004-tvastra-shared/design/canvas/Users.dc.html", "Current"],
  ["Outside phone sign-in days (30 d)", "Tool admin", "loaded", "30 days", "Users and access", "../../004-tvastra-shared/design/canvas/Users.dc.html", "Current"],
  ["Delivery retries", "Tool admin", "awaited", "0 rows", "Settings: Day limits & rules", "MasterCalendar.dc.html", "Draft: 3 retries"],
  ["List of cities", "Retail Head", "awaited", "0 rows", "List: Cities", "MasterListCities.dc.html", "All active cities"],
  ["Item catalogue", "Procurement", "awaited", "0 rows", "List: Item catalogue", "MasterListItemCatalogue.dc.html", "First load"],
  ["Layout templates (100, 200 & 300 sq ft)", "Retail Head", "awaited", "0 files", "List: Layout templates", "MasterListLayoutTemplates.dc.html", "First load"]
];
let k = 0;
const items = raw.map((x) => {
  const [lead, keeper, state, rows, sec, href, owed] = x;
  const awaited = state === "awaited";
  const i = k++;
  const day = DAYS[i % DAYS.length];
  const sel = lead === SEL;
  return {
    lead, keeper, rows, sec, href, owed, awaited, sel,
    edge: sel ? "var(--text-heading)" : "var(--surface-page)",
    icon: awaited ? (keeper === "Project Head" ? "clock" : "hourglass") : "check",
    ink: awaited ? "var(--text-accent)" : "var(--text-success)",
    nameSt: awaited || sel ? "font-weight: 700; color: var(--text-heading)" : "font-weight: 400; color: var(--text-heading)",
    stStyle: awaited ? "font-weight: 700; color: var(--text-accent)" : "font-weight: 400; color: var(--text-success)",
    rowInk: awaited ? "var(--text-muted)" : "var(--text-heading)",
    state: awaited ? "Awaited" : (state === "v1" ? "Loaded v1" : (state === "loaded" ? "Loaded" : "Kept current")),
    save: awaited ? "Not loaded" : (state === "v1" ? "v1, Wed 25 Nov" : (sel ? "v5, Tue 24 Nov" : ("v" + (1 + (i % 3)) + ", " + day))),
    saveSt: awaited ? "color: var(--text-muted)" : "font-weight: 400; color: var(--text-heading)",
    owedInk: awaited ? "var(--text-heading)" : "var(--text-muted)"
  };
});
const totalN = items.length;
const rank = (r) => r.keeper === "Project Head" ? 0 : 1;
const owed = items.filter((r) => r.awaited).sort((a, b) => rank(a) - rank(b));
const kept = items.filter((r) => r.state === "Kept current");
const done = items.filter((r) => r.state === "Loaded" || r.state === "Loaded v1");
const byKeeper = {};
owed.forEach((r) => { byKeeper[r.keeper] = (byKeeper[r.keeper] || 0) + 1; });
const keys = Object.keys(byKeeper).sort((a, b) => byKeeper[b] - byKeeper[a]);
const mineRows = owed.filter((r) => r.keeper === "Project Head");
const barColour = (n) => n >= 5 ? "var(--text-danger)" : (n >= 3 ? "var(--text-accent)" : "var(--border-strong)");
const M = { word: "Met", icon: "check", ink: "var(--text-success)" };
const O = { word: "Owed", icon: "hourglass", ink: "var(--text-accent)" };
const ck = (arr) => arr.map((x) => ({ word: x.word, icon: x.icon, ink: x.ink }));
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const RL = (k, v) => ({ k, v });
return {
  yes: true, no: false, theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  sixteen: 16, chartH: 150, owedMax: 8, noSeries: [],
  navTabs,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  keeperOpts: ["All", "Project Head", "Retail Head", "Procurement", "PM", "VP of Projects", "Central FM", "Tool admin"],
  stateOpts: ["All", "Awaited", "Kept current", "Loaded"],
  answer: { total: String(totalN), owed: String(owed.length), mine: String(mineRows.length) },
  chartSub: owed.length + " awaited across " + keys.length + " keepers",
  figures: [
    { label: "Owed", n: String(owed.length), sub: "Of " + totalN + " entries", ink: "var(--text-danger)", href: "#lists", hasTip: false, ...cell(0) },
    { label: "Yours to load", n: String(mineRows.length), sub: "Project Head", ink: "var(--text-accent)", href: "#lists", hasTip: false, ...cell(1) },
    { label: "File lists", n: "20", sub: "Upload & parse", ink: "var(--text-heading)", href: "#lists", hasTip: true, tipAbout: "File-loaded lists", tipTitle: "20 upload-and-parse list screens", tipText: "Upload Excel, PDF or image on all 20 List screens. Tvastar parses filled rows for one-tap save, or says Could not read this file. Only Rate list end date is optional.", ...cell(2) },
    { label: "House rules", n: "27", sub: "H1-H27 (CPO)", ink: "var(--text-success)", href: "MasterCalendar.dc.html#house-rules", hasTip: true, tipAbout: "House rules", tipTitle: "House rules (H1 to H27)", tipText: "VP of Projects keeps House rules H1 to H27 versioned with reason and effective date. Every screen's closed Rules drawer reads the active version.", ...cell(3) }
  ],
  owedData: keys.map((x) => ({ label: x + ", " + byKeeper[x], value: byKeeper[x], colour: barColour(byKeeper[x]) })),
  cutovers: [
    { icon: "store", name: "Existing open stores load", desc: "Open stores enter Chapter 7 with go-live date; asset register built at first visit.", keeper: "Tool admin (PH confirms)", count: "0 stores", when: "Before first visit" },
    { icon: "shopping-cart", name: "Carry-over open POs at go-live", desc: "Externally issued open POs uploaded once as Excel proof for stores in build or closure.", keeper: "Procurement", count: "0 POs", when: "At go-live cutover" }
  ],
  cityRows: [
    { name: "Sample city 1", code: "CT1", checks: ck([M, M, M, O, O]), answer: "Ch 1 open", stInk: "var(--text-accent)" },
    { name: "Sample city 2", code: "CT2", checks: ck([M, M, O, O, O]), answer: "Not ready", stInk: "var(--text-danger)" },
    { name: "Sample city 3", code: "CT3", checks: ck([M, O, O, O, O]), answer: "Not ready", stInk: "var(--text-danger)" }
  ],
  sections: [
    { label: "Owed (" + owed.length + ")", note: "Awaited before first store that needs each", open: true, rows: owed },
    { label: "Kept current (" + kept.length + ")", note: "Ongoing lists and books", open: true, rows: kept },
    { label: "Loaded (" + done.length + ")", note: "Closed by default", open: false, rows: done }
  ],
  saves: [
    { when: "Mon 16 Nov, 10:15 IST", what: "Procurement loaded first vendors", why: "First load" },
    { when: "Wed 18 Nov, 15:40 IST", what: "Procurement added a build vendor", why: "New vendor" },
    { when: "Fri 20 Nov, 12:05 IST", what: "Procurement updated a vendor contact", why: "Contact changed" },
    { when: "Mon 23 Nov, 09:30 IST", what: "Procurement added the design agency", why: "Single vendor master" },
    { when: "Tue 24 Nov, 08:50 IST", what: "Procurement added an OSNE vendor (v5)", why: "PO type 13 added" }
  ],
  rules: [
    RL("Portal only, no PO issuing", "Tvastar never generates, numbers, issues or sends POs or makes payment promises. External POs upload as item-wise Excels; PO pool and printed terms are retired."),
    RL("Corrections after save", "Fix any wrong master entry by saving a corrected dated version. The tool lists every store that used the wrong entry so people fix them."),
    RL("Function-head ownership", "Retail Head keeps TDD A, 3D and Retail takeover; Central FM keeps Admin takeover, Section K and FM visit; Project Head keeps TDD B/C, 16-day schedule and quality."),
    RL("Versioning & calendar days", "Every save creates a dated version with reason and effective date. Running stores keep the versions and limits they started with. All limits count calendar days in IST.")
  ]
};
}
}

export default MasterHome
