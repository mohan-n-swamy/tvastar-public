// GENERATED from "specs/004-tvastra-shared/design/canvas/BoardDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "BoardDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './BoardDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1771}

class BoardDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1771px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"board"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Running projects board"} breadcrumbs={"Work, Board"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <a href={"ProgrammeProgressDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"gauge"} size={R(v," sixteen ")} />
                      </span>
                      {"Programme progress"}
                    </a>
                    {"\n          "}
                    <a href={"RiskRegisterDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                      </span>
                      {"Risk register"}
                    </a>
                    {"\n          "}
                    <a href={"AssistantDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh stores. Last loaded board stays below."}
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
                {R(v," isOffline ") ? (<>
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
                      {" Saved on this device at 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No stores open to you yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"layout-dashboard"} title={"No stores on your board"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Stores appear once a property is shortlisted for your role and city."}
                      </p>
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"}>
                            {"Open My Tasks"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"140px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Role"} options={R(v," roleOpts ")} defaultValue={"All roles"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"132px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"138px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"This quarter"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Board filters"} title={"Role-scoped filters"} text={"City Head lands filtered to their city, with no browsing deadline. Filters narrow the stores you can see without expanding access."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"MainDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"My Tasks"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"7 stores: 1 flagged, 1 behind."}
                    </span>
                    {" Start with "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Stores by status"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," c.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={"#stores"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," c.icon ")} size={R(v11," twenty ")} />
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                                {T(v11," c.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," c.sub ")}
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
                  <section aria-label={"Start here"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Start here"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Start here"} title={"Direct gate entry"} text={"Flagged stores sit first, then Behind, then On track. Opening a gate or due delegated visit goes straight to its form without a Store-page hop."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.1fr) auto","gap":"var(--sp-6)","alignItems":"center"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Review design pack"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {Tc(v,"Southgate 2, Bengaluru · Held by PM")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                        {"\n            "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                          </span>
                          {"2 days late (limit 3 d)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"5 of 3 days used"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#gate"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open design pack"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <StageLine size={"row"} at={"design"} whole={"r"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"stores"} aria-label={"Running projects"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      <span>
                        {"Running stores (7)"}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Running stores"} title={"Store manager & opening team"} text={"Store managers see one card per assigned store. Opening team members see only stores assigned by City Head on Store assignments, with non-commercial status only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Running stores table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1.3fr) minmax(0, 1.5fr) 170px 16px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"}>
                          {"Next gate"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Due"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Store limits"} title={"16-day build and 30-day max"} text={"10 d design first version; 16-day build (Day 1 to Day 16, 5 hold points, Day 16 sign-off) starts after POs and advances. 30-day max ends at Retail takeover."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," storeRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"rowgroup"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            {R(v12," r.isGroup ") ? (<>
                              {"\n                "}
                              <div style={{"minHeight":"40px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                <span>
                                  {T(v12," r.group ")}
                                </span>
                                <span>
                                  {T(v12," r.order ")}
                                </span>
                              </div>
                              {"\n              "}
                            </>) : null}
                            {"\n              "}
                            {R(v12," r.isRow ") ? (<>
                              {"\n                "}
                              <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.4fr) minmax(0, 1.3fr) minmax(0, 1.5fr) 170px 16px","gap":"var(--sp-4)","alignItems":"start","minHeight":"56px","padding":"var(--sp-3) 0"}}>
                                {"\n                  "}
                                <span role={"cell"} style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.sIcon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <a href={"StoreDesk.dc.html"} role={"cell"} style={{"textDecoration":"none","borderBottom":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.store ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v12," r.chapter ")}
                                  </span>
                                  {"\n                  "}
                                </a>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.state ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v12," r.detail ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","minWidth":"0"}}>
                                  {"\n                    "}
                                  {R(v12," r.noGate ") ? (<>
                                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                      {"No pending gate"}
                                    </span>
                                  </>) : null}
                                  {"\n                    "}
                                  {Arr(R(v12," r.gates ")).map((__it, __i) => { const v18 = { ...v12, "g2": __it, $index: __i }; return (
                                    <React.Fragment key={__i}>
                                      {"\n                      "}
                                      <a href={"#gate"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                                        {"\n                        "}
                                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-link)"}}>
                                          {T(v18," g2.gate ")}
                                        </span>
                                        {"\n                        "}
                                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                          {T(v18," g2.owner ")}
                                        </span>
                                        {"\n                      "}
                                      </a>
                                      {"\n                    "}
                                    </React.Fragment>
                                  ) })}
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                                  {"\n                    "}
                                  {Arr(R(v12," r.gates ")).map((__it, __i) => { const v18 = { ...v12, "g2": __it, $index: __i }; return (
                                    <React.Fragment key={__i}>
                                      {"\n                      "}
                                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                        {"\n                        "}
                                        <span style={S(Rs(v18,["display: inline-flex; align-items: center; gap: var(--sp-1); font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," g2.dueInk ",""]))}>
                                          {T(v18," g2.due ")}
                                        </span>
                                        {"\n                        "}
                                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                          {T(v18," g2.when ")}
                                        </span>
                                        {"\n                      "}
                                      </div>
                                      {"\n                    "}
                                    </React.Fragment>
                                  ) })}
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <a href={"StoreDesk.dc.html"} aria-label={"Open store"} role={"cell"} style={{"textDecoration":"none","borderBottom":"0","paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"chevron-right"} size={R(v12," sixteen ")} />
                                  </span>
                                </a>
                                {"\n                  "}
                                <div role={"cell"} style={{"gridColumn":"2 / 6","minWidth":"0"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <StageLine size={"row"} at={R(v12," r.at ")} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                  </span>
                                </div>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </>) : null}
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
                  <section aria-label={"Watch lists"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Watch lists (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Watch lists"} title={"Statutory and ID alerts"} text={"Section K tracks licences needed before go-live (Fire NOC blocks go-live). Expiring licences alert at 30, 60 and 90 days. Store ID auto-generates on confirm."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Watch lists table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"220px minmax(0, 1fr)","gap":"var(--sp-5)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"List"}
                        </span>
                        <span role={"cell"}>
                          {"Stores"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," watchRows ")).map((__it, __i) => { const v12 = { ...v, "w": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"220px minmax(0, 1fr)","gap":"var(--sp-5)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","alignItems":"baseline"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," w.name ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," w.items ")}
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", ok = "var(--text-success)", head = "var(--text-heading)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const state = this.props.state ?? "main";
const grp = (group, order) => ({ isGroup: true, isRow: false, group, order });
const row = (o) => ({ isGroup: false, isRow: true, noGate: false, ...o });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  cityOpts: ["All cities", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad"],
  roleOpts: ["All roles", "PM", "Project Head", "Store manager", "Opening team member"],
  pmOpts: ["All PMs", "The PM"],
  vendorOpts: ["All vendors", "Vendor 1", "Vendor 2", "Vendor 3"],
  periodOpts: ["This quarter", "Last 30 days"],
  counts: [
    { n: "1", icon: "triangle-alert", label: "Flagged", sub: "2 d past limit", ink: bad, hasTip: true, tipAbout: "Store health counts", tipTitle: "Counts only", tipText: "Programme health is green, amber and red store counts only, never one colour. A store flags at risk 2 days before its limit.", ...cell(0) },
    { n: "1", icon: "alarm-clock", label: "Behind", sub: "Slip shifts handover", ink: warn, hasTip: false, ...cell(1) },
    { n: "5", icon: "circle-check", label: "On track", sub: "Within plan", ink: ok, hasTip: false, ...cell(2) }
  ],
  storeRows: [
    grp("Flagged", "Most late first"),
    row({ sIcon: "triangle-alert", ink: bad, at: "design", whole: "r", store: "Southgate 2, Bengaluru", chapter: "Design", state: "Flagged", detail: "Pack review 2 d past limit", gates: [ { gate: "Review design pack", owner: "PM", due: "2 days late", dueInk: bad, when: "Limit 3 d" } ] }),
    grp("Behind", "Most late first"),
    row({ sIcon: "alarm-clock", ink: warn, at: "build", whole: "a", store: "Midtown 3, Bengaluru", chapter: "Build (Day 11/16)", state: "Behind", detail: "Handover moves later by slip", gates: [ { gate: "Update daily work", owner: "PM", due: "2 days late", dueInk: bad, when: "Due Fri 20 Nov" }, { gate: "Sign quality stage 3", owner: "PM", due: "1 day late", dueInk: bad, when: "Due Mon 23 Nov" } ] }),
    grp("On track", "Next limit first"),
    row({ sIcon: "circle-check", ink: ok, at: "build", whole: "g", store: "Oakridge 5, Bengaluru", chapter: "Build", state: "On track", detail: "Risk accepted by Retail Head Fri 20 Nov", gates: [ { gate: "Sign quality stage 2", owner: "PM", due: "Today", dueInk: head, when: "Blocks vendor" } ] }),
    row({ sIcon: "circle-check", ink: ok, at: "build", whole: "g", store: "Greenwood 6, Bengaluru", chapter: "Build", state: "On track", detail: "Handover as planned", gates: [ { gate: "Update daily work", owner: "PM", due: "Today", dueInk: head, when: "Due Tue 24 Nov" } ] }),
    row({ sIcon: "circle-check", ink: ok, at: "design", whole: "g", store: "Westside 4, Bengaluru", chapter: "Design", state: "On track", detail: "Buffer: 6 of 8 d left (2 d revisions)", gates: [ { gate: "Correct returned work", owner: "PM", due: "Wed 25 Nov", dueInk: head, when: "Returned" } ] }),
    row({ sIcon: "circle-check", ink: ok, at: "buy", whole: "g", store: "Parkside 2, Bengaluru", chapter: "Procurement", state: "On track", detail: "External PO Excels: 4/6 packages uploaded (3 d)", noGate: true, gates: [] }),
    row({ sIcon: "circle-check", ink: ok, at: "close", whole: "g", store: "Northwood 1, Bengaluru", chapter: "Closure", state: "On track", detail: "City FM signs handover doc in 3 d (no auto transfer)", noGate: true, gates: [] })
  ],
  watchRows: [
    { name: "Section K pending", items: "Southgate 2: 8 of 11 (Fire NOC blocks go-live) · Midtown 3: 9 of 11 (Trade licence open)" },
    { name: "Licences expiring", items: "30 d: Greenwood 6 (Bio-medical) · 60 d: Northwood 1 (Shop act) · 90 d: Oakridge 5 (Fire NOC)" },
    { name: "Store ID pending", items: "Westside 4 (Design) · Southgate 2 (Design)" }
  ],
  rules: [
    RL("Design & build slip", "10 d design first version; up to 3 d revisions shrink buffer. Build slip shifts unstarted work and projected handover by calendar days."),
    RL("16-day build schedule", "Day 1 to Day 16 (39 activities in 5 phases, 5 hold points, Day 16 PM sign-off) start after M2, handover, Design Pack and Ch 3 POs & advances. Calendar days, IST."),
    RL("Dot colours", "Green stays within usual pace, amber is past usual pace, red is past max limit."),
    RL("Access & leadership", "Programme progress and Risk register open for leadership. Opening team members read assigned stores with non-commercial status only.")
  ]
};
}
}

export default BoardDesk
