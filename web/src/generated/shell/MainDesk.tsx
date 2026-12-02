// GENERATED from "specs/004-tvastra-shared/design/canvas/MainDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "MainDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './MainDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2060}

class MainDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2060px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"My Tasks"} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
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
                    <a href={"AssistantDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"ProfileDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Tasks not refreshed"}>
                        {"Last saved tasks remain on this device."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
                    {"\n          "}
                    <span style={{"flexShrink":"0","width":"26px","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" 2 changes wait to send. Approvals need a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No pending work waits on you."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"circle-check"} title={"No pending work"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Nothing waits on you now. Finished work stays in history."}
                      </p>
                      {"\n          "}
                      <a href={"DeliveryHistoryDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"history"}>
                            {"Show completed work"}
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
                  <div role={"group"} aria-label={"Filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"width":"142px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Store"} options={R(v," storeOpts ")} defaultValue={"All stores"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"112px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Role"} options={R(v," roleOpts ")} defaultValue={"All roles"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"112px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOpts ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"124px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Due"} options={R(v," periodOpts ")} defaultValue={"All dates"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Task filters"} title={"Store manager & opening team"} text={"Store managers see work across all assigned stores, filterable by store. Opening team members see only handed-over open items on assigned stores and complete them here, with no approvals or other chapter tasks."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"#clear"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Clear"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 overdue"}
                    </span>
                    {" of 8. Start: "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Task counts"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                          <a href={"#tasks"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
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
                  <aside aria-label={"PM measures notice"} style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"PM measures"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"PM measures notice"} title={"Shown before collection"} text={"Covers PM-held gates and handovers; delays sit with who held the gate. Approved delays do not count against you; risk-accepted stores stay noted. No scores collect before written HR and Legal review."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                    <a href={"ProfileDesk.dc.html"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Profile"}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                      </span>
                    </a>
                    {"\n      "}
                  </aside>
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
                        <InfoTip about={"Start here"} title={"Direct chapter links"} text={"Overdue work sits first. Opening any row goes straight to its chapter form with store, version and round filled in."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.3fr) minmax(0, 1.2fr) auto","gap":"var(--sp-6)","alignItems":"center"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Review TDD Part B"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {Tc(v,"Southgate 2 · 12/58 open")}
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
                          {"2 d late (due 20 Nov)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"5/3 d used"} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"#part-b"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open Part B"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <StageLine size={"row"} at={"site"} whole={"a"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"tasks"} aria-label={"Pending tasks"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Pending tasks (12)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Pending tasks table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) minmax(0, 1.4fr) 170px 130px","gap":"var(--sp-4)","alignItems":"center","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Task and store"}
                        </span>
                        <span role={"cell"}>
                          {"Context"}
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                          <span>
                            {"Due"}
                          </span>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Task due dates"} title={"Calendar days in IST"} text={"Every limit counts calendar days in IST from its clock anchor. Approvals need a live connection; offline drafts retry automatically once online."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                        </span>
                        {"\n            "}
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Owner"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," taskRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"rowgroup"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            {R(v12," r.isGroup ") ? (<>
                              {"\n                "}
                              <div style={{"minHeight":"40px","display":"flex","alignItems":"center","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v12," r.group ")}
                              </div>
                              {"\n              "}
                            </>) : null}
                            {"\n              "}
                            {R(v12," r.isRow ") ? (<>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#open"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) minmax(0, 1.4fr) 170px 130px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                                {"\n                  "}
                                <span style={{"paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.act ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v12," r.store ")}
                                  </span>
                                  {"\n                    "}
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <StageLine size={"row"} at={R(v12," r.at ")} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                  </span>
                                  {"\n                  "}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                  {T(v12," r.fact ")}
                                </span>
                                {"\n                  "}
                                <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={S(Rs(v12,["display: inline-flex; align-items: center; gap: var(--sp-2); font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.dueInk ",""]))}>
                                    {R(v12," r.late ") ? (<>
                                      <span className="sc-host-x" style={{ display: "contents" }}>
                                        <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                                      </span>
                                    </>) : null}
                                    {T(v12," r.due ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                    {T(v12," r.anchor ")}
                                  </span>
                                  {"\n                  "}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textAlign":"right"}}>
                                  {T(v12," r.owner ")}
                                </span>
                                {"\n                "}
                              </a>
                              </span></span>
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
                  <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-6)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      <span style={{"color":"var(--text-success)","display":"inline-flex"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"circle-check"} size={R(v," sixteen ")} />
                        </span>
                      </span>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Role-change approved"}
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <a href={"StoreDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                        </span>
                        {"Checklist (14/22)"}
                      </a>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Store checklist"} title={"Per-role checklist"} text={"Stage-by-stage checklist for your role on each store. Ticks off automatically as steps finish; heads of function can add lists in Settings."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </span>
                    {"\n        "}
                    <a href={"DeliveryHistoryDesk.dc.html"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                      </span>
                      {"History"}
                    </a>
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)";
const st = this.props.state ?? "main";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const grp = (group) => ({ isGroup: true, isRow: false, group });
const row = (o) => ({ isGroup: false, isRow: true, late: false, ...o });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, three: 3,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  storeOpts: ["All stores", "Southgate 2", "Midtown 3", "Westside 4", "Oakridge 5", "Parkside 2", "Northwood 1", "Greenwood 6"],
  cityOpts: ["All cities", "Bengaluru"],
  roleOpts: ["All roles", "PM", "Store manager", "Opening team member"],
  pmOpts: ["All PMs", "The PM"],
  vendorOpts: ["All vendors"],
  periodOpts: ["All dates", "Due today", "This week"],
  counts: [
    { n: "2", icon: "alarm-clock", label: "Overdue", sub: "2 d late", ink: bad, hasTip: false, ...cell(0) },
    { n: "3", icon: "sun", label: "Due today", sub: "18:00 IST", ink: warn, hasTip: false, ...cell(1) },
    { n: "3", icon: "calendar", label: "This week", sub: "Wed to Fri", ink: head, hasTip: false, ...cell(2) },
    { n: "5", icon: "hourglass", label: "Waiting", sub: "Read-only", ink: head, hasTip: true, tipAbout: "Waiting on others", tipTitle: "Read-only visibility", tipText: "Reminders and escalations appear here automatically. Only tasks you own are actionable; rows held by others open permitted read-only context.", ...cell(3) }
  ],
  taskRows: [
    grp("Also overdue"),
    row({ at: "build", whole: "r", icon: "clipboard-check", act: "Confirm daily updates", store: "Midtown 3, Bengaluru", fact: "Day 11/16 · 3 vendor reports for Sun 22 Nov", due: "22 h 40 m late", late: true, dueInk: bad, anchor: "Due Mon 23 Nov, 12:00", owner: "PM" }),
    grp("Due today"),
    row({ at: "site", whole: "a", icon: "map-pin", act: "Confirm landlord handover", store: "Westside 4, Bengaluru", fact: "Retail claimed Mon 23 Nov (camera-first)", due: "Today 18:00 IST", dueInk: warn, anchor: "1 d usual, 2 d max", owner: "PM" }),
    row({ at: "build", whole: "g", icon: "badge-check", act: "Sign quality stage 2", store: "Oakridge 5, Bengaluru", fact: "Day 6 hold point · 6 of 6 checks with proof", due: "Today 18:00 IST", dueInk: warn, anchor: "Same day (blocks vendor)", owner: "PM" }),
    row({ at: "design", whole: "g", icon: "reply", act: "Answer points on estimate", store: "Parkside 2, Bengaluru", fact: "Retail Head returned 2 points on Org estimate", due: "Today 18:00 IST", dueInk: warn, anchor: "1 d from return", owner: "PM" }),
    grp("This week"),
    row({ at: "buy", whole: "g", icon: "file-text", act: "Verify GC ₹6 L advance PI", store: "Parkside 2, Bengaluru", fact: "Parsed Excel/PDF upload; pass to Finance tracker (no pay promise)", due: "Wed 25 Nov", dueInk: head, anchor: "1 d from PI upload", owner: "PM" }),
    row({ at: "close", whole: "g", icon: "receipt-indian-rupee", act: "Ratify final bill & JMR", store: "Northwood 1, Bengaluru", fact: "Parsed upload: 4 lines flagged vs uploaded item-wise PO Excel", due: "Wed 25 Nov", dueInk: head, anchor: "7 d from upload", owner: "PM" }),
    row({ at: "close", whole: "g", icon: "file-text", act: "Submit handover document", store: "Greenwood 6, Bengaluru", fact: "2 of 9 inputs owed; City FM signs in 3 d (no auto transfer)", due: "Fri 27 Nov", dueInk: head, anchor: "7 d from go-live", owner: "PM" }),
    grp("Waiting on others"),
    row({ at: "buy", whole: "a", icon: "shopping-cart", act: "Upload item-wise PO Excel", store: "Westside 4, Bengaluru", fact: "External POs owed in 3 d; 4 of 6 BOQ packages uploaded (read-only)", due: "Due Tue 24 Nov", dueInk: muted, anchor: "3 d from capex", owner: "Procurement" }),
    row({ at: "design", whole: "a", icon: "hourglass", act: "Capex approval", store: "Westside 4, Bengaluru", fact: "Waiting since Mon 23 Nov; no in-tool PO issued (read-only)", due: "Due Tue 24 Nov", dueInk: muted, anchor: "1 d from estimate", owner: "VP of Projects" }),
    row({ at: "design", whole: "a", icon: "hourglass", act: "Project Head design direction", store: "Westside 4, Bengaluru", fact: "After 2nd design return (read-only)", due: "Due Wed 25 Nov", dueInk: muted, anchor: "1 d from 2nd return", owner: "Project Head" }),
    row({ at: "design", whole: "a", icon: "hourglass", act: "Agency days-charged challenge", store: "Westside 4, Bengaluru", fact: "Design agency challenged days charged (read-only)", due: "Due Thu 26 Nov", dueInk: muted, anchor: "2 calendar days from challenge", owner: "Project Head" }),
    row({ at: "live", whole: "g", icon: "bell", act: "Asset modification approval", store: "Northwood 1, Bengaluru", fact: "No day limit; 3-calendar-day reminder (read-only)", due: "Reminder Fri 27 Nov", dueInk: muted, anchor: "Every 3 calendar days", owner: "Project Head" })
  ],
  rules: [
    RL("Portal, uploads & Finance", "Tvastar never issues POs or payment promises. External POs upload as item-wise Excel; parsed PIs and ratified bills pass to the Finance tracker."),
    RL("Handover & Settings", "City FM signs handover doc in 3 calendar days (no automatic transfer). Keepers including VP of Projects (CPO) edit Settings and house rules (H1 to H27) on desktop."),
    RL("Hand over open items", "Prefills store open items for the City Head-assigned Store manager or Opening team member (1 d, or same day if blocking); receiver accepts or declines."),
    RL("Programme packs (auto-sent)", "The tool builds and sends Monday weekly packs and 1st-of-month reviews itself via Slack links, with no Project Head review-and-Send act."),
    RL("Asset mods & agency challenges", "Asset modification approval has no day limit (3-calendar-day reminder). Project Head decides design-agency days challenges within 2 calendar days."),
    RL("Out of office & scope", "Away owner tasks route to reporting manager. Users see only their role, city and assigned stores; Programme and Insights grant no ownership."),
    RL("Notices & calendar days", "Staff get Slack reminders; outside users get push with email backup. From TDD Part A, field checks need photo and location. Calendar days, IST.")
  ]
};
}
}

export default MainDesk
