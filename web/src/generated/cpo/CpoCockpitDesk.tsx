// GENERATED from "specs/016-tvastra-cpo-ticketing/design/canvas/CpoCockpitDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "CpoCockpitDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, ExportMenu, Icon, Input, NavRail, Select, Switch, Tabs, Tag, TopBar
import InfoTip from '../shared/InfoTip'
import RulesDrawer from '../shared/RulesDrawer'
import './CpoCockpitDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1242}

class CpoCockpitDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1242px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"fm"} header={"Tvastar"} footer={"Central FM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Facility triage cockpit"} breadcrumbs={"Views / FM / Facility triage cockpit"} subtitle={"Central FM · All zones & site kinds · Tue 30 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#governance"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Honesty queues & sync"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Ask Tvastar"}
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"user"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Profile"}
                      </span>
                    </a>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Batch action not saved"}>
                        {"Your 3 selected issues and executor choice are kept on this device."}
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
                      {" Selections stay on this device. Assigning executors or batch closing needs a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No facility issues match the active filters."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wrench"} title={"No facility issues match filters"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Reset filters or switch to All issues ledger (206) to audit closed tickets and costs."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"filter"}>
                          {"Reset cockpit filters"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Tabs tabs={R(v," viewTabs ")} active={R(v," activeTab ")} onSelect={R(v," pickTab ")} />
                    </span>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Switch label={"Restoration clock view"} checked={R(v," isRestore ")} onChange={R(v," toggleClock ")} />
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Filters"} style={{"display":"grid","gridTemplateColumns":"112px 124px 134px 124px 118px minmax(0, 1fr)","gap":"var(--sp-3)","alignItems":"end"}}>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Zone"} options={R(v," zoneOpts ")} defaultValue={"All zones"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All cities"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Site kind"} options={R(v," kindOpts ")} defaultValue={"All kinds"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Trade"} options={R(v," tradeOpts ")} defaultValue={"All trades"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"Band"} options={R(v," bandOpts ")} defaultValue={"All bands"} />
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Input label={"Search"} icon={"search"} placeholder={"Ticket, store, zone, or BOQ code"} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"4 breached, 3 at risk"}
                    </span>
                    {" across 18 open issues. "}
                    <span style={{"fontWeight":"700"}}>
                      {"3 floor-confirmed fixes"}
                    </span>
                    {" are selected to accept and close."}
                  </p>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline triage counts"} style={{"display":"grid","gridTemplateColumns":"repeat(7, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," tiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={"#urgency-table"} style={S(Rs(v11,["padding: var(--sp-3) var(--sp-2); border-left: "," t.rule ","; min-height: 44px; display: flex; flex-direction: column; gap: var(--sp-2); text-decoration: none; border-bottom: 0"]))}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," t.label ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: inline-flex; align-items: center; gap: var(--sp-2); color: "," t.ink ",""]))}>
                            {"\n              "}
                            {R(v11," t.hasIcon ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," t.icon ")} size={R(v11," sixteen ")} />
                              </span>
                            </>) : null}
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                              {T(v11," t.count ")}
                            </span>
                            {"\n            "}
                          </span>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," t.sub ")}
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tag icon={"triangle-alert"}>
                          {"Over BOQ ceiling: 2"}
                        </__DS.Tag>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tag icon={"shield-check"}>
                          {"Contractor DLP active: 3"}
                        </__DS.Tag>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Tag icon={"receipt-indian-rupee"}>
                          {"Closed cost unknown: 9"}
                        </__DS.Tag>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"DLP and ceiling chips"} title={"Warranty and ceiling guards"} text={"Flags issues where contractor retention is still held in Tvastar or where repair quotes exceed List 62 BOQ ceilings."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Cost known: 38 of 47 closed"}
                      </span>
                      {" · Vendor assigned: 16 of 18 open"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Action bar"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)"}}>
                    {"\n        "}
                    <div style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} icon={"badge-check"} disabled={R(v," offlineOn ")}>
                          {"Accept and close 3 selected"}
                        </__DS.Button>
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Atomic batch close"} title={"Atomic batch up to 50"} text={"Closes up to 50 floor-confirmed repairs in one transaction once stamped photos and Store manager confirmation are recorded."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"width":"190px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select options={R(v," execOpts ")} defaultValue={"CoolAir Systems"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"md"} icon={"user-plus"} disabled={R(v," offlineOn ")}>
                        {"Assign executor"}
                      </__DS.Button>
                    </span>
                    {"\n        "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Max 50 issues per atomic batch · Calendar hours IST"}
                    </span>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section id={"urgency-table"} aria-label={"Urgency board table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div role={"table"} aria-label={"Facility triage rows"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 72px 134px minmax(0, 1.5fr) 86px 118px 132px 124px","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-default)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Ticket"}
                        </span>
                        <span role={"cell"}>
                          {"Facility & kind"}
                        </span>
                        <span role={"cell"}>
                          {"3D zone & issue"}
                        </span>
                        <span role={"cell"}>
                          {"Sev / band"}
                        </span>
                        <span role={"cell"}>
                          {"Countdown"}
                        </span>
                        <span role={"cell"}>
                          {"DLP / warranty"}
                        </span>
                        <span role={"cell"}>
                          {"Executor"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"26px 72px 134px minmax(0, 1.5fr) 86px 118px 132px 124px","gap":"var(--sp-3)","alignItems":"start"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"paddingTop":"var(--sp-1)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Checkbox defaultChecked={R(v12," r.picked ")} aria-label={R(v12," r.aria ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <a href={"#dossier"} role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)","textDecoration":"none","borderBottom":"0"}}>
                              <span>
                                {T(v12," r.ticket ")}
                              </span>
                            </a>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.site ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.kindCity ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.compFault ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.zoneTrade ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.sev ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.band ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["display: inline-flex; align-items: center; gap: var(--sp-1); font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.clockInk ",""]))}>
                                {"\n                  "}
                                {R(v12," r.lateIcon ") ? (<>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </>) : null}
                                {"\n                  "}
                                <span>
                                  {T(v12," r.clock ")}
                                </span>
                                {"\n                "}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.clockSub ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," r.dlpInk ",""]))}>
                                {T(v12," r.dlp ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.dlpSub ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: "," r.execInk ",""]))}>
                                {T(v12," r.exec ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.execSub ")}
                              </span>
                              {"\n              "}
                            </div>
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
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"All issues ledger columns (14-column audit & CSV schema · 206 issues)"}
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
                    <div style={{"padding":"var(--sp-2) 0 var(--sp-3)","display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3) var(--sp-6)"}}>
                      {"\n          "}
                      {Arr(R(v," ledgerCols ")).map((__it, __i) => { const v12 = { ...v, "c": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," c.group ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," c.cols ")}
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
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <RulesDrawer scope={"ch7"} size={"desk"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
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

constructor(p) {
  super(p);
  this.state = { tab: "urgency", restore: false };
}
renderVals() {
const st = this.props.state ?? "main";
const restore = !!(this.state && this.state.restore);
const T = (n) => "\u0023" + n;
const line = "1px solid var(--border-subtle)";
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty",
  showEmpty: st === "empty",
  showAlert: st === "failed",
  showOffline: st === "offline",
  offlineOn: st === "offline",
  yes: true,
  no: false,
  sixteen: 16,
  activeTab: (this.state && this.state.tab) || "urgency",
  isRestore: restore,
  pickTab: (id) => this.setState({ tab: id }),
  toggleClock: () => this.setState((s) => ({ restore: !s.restore })),
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "assignments", label: "Store assignments", icon: "users" }, { id: "users", label: "Users and access", icon: "key" }, { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  viewTabs: [
    { id: "urgency", label: "Urgency board (18)" },
    { id: "ledger", label: "All issues ledger (206)" }
  ],
  zoneOpts: ["All zones", "South", "West", "North"],
  cityOpts: ["All cities", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad"],
  kindOpts: ["All kinds", "ServiceHub", "Lab", "Office", "Hub"],
  tradeOpts: ["All trades", "HVAC", "Electrical", "Plumbing", "IT", "Civil", "Signage"],
  bandOpts: ["All bands", "E1 (8 h)", "E2 (24 h)", "E3 (72 h)", "E4 (7 d)", "E5 (14 d)"],
  execOpts: ["CoolAir Systems", "City FM", "PowerGrid AMC", "BuildRight Civil", "FiberNet ISP"],
  tiles: [
    { label: "Breached", count: "4", sub: "Past SLA limit", ink: "var(--text-danger)", hasIcon: true, icon: "alarm-clock", rule: "0" },
    { label: "At risk <=25%", count: "3", sub: "Window closing", ink: "var(--text-accent)", hasIcon: true, icon: "triangle-alert", rule: line },
    { label: "Sev 1 to 2 open", count: "6", sub: "Ops or safety", ink: "var(--text-heading)", hasIcon: false, icon: "info", rule: line },
    { label: "Awaiting closure", count: "5", sub: "Floor confirmed", ink: "var(--text-success)", hasIcon: false, icon: "info", rule: line },
    { label: "Pending AI", count: "2", sub: "Classifier queue", ink: "var(--text-heading)", hasIcon: false, icon: "info", rule: line },
    { label: "Underivable site", count: "1", sub: "Needs store link", ink: "var(--text-accent)", hasIcon: false, icon: "info", rule: line },
    { label: "Quarantined", count: "1", sub: "Classifier fault", ink: "var(--text-danger)", hasIcon: false, icon: "info", rule: line }
  ],
  rows: [
    {
      picked: false,
      aria: "Select ticket 003409",
      ticket: T("003409"),
      site: "Midtown 3",
      kindCity: "ServiceHub · Bengaluru",
      compFault: "ISP Router · Fiber cut",
      zoneTrade: "Reception · IT",
      sev: "Sev 1",
      band: "E1 · 8 h",
      clock: restore ? "5 d left" : "19 h late",
      clockSub: restore ? "Cure 7 d" : "Promised 29 Nov",
      clockInk: "var(--text-danger)",
      lateIcon: true,
      icon: "alarm-clock",
      dlp: "ISP SLA active",
      dlpSub: "Zero repair bill",
      dlpInk: "var(--text-heading)",
      exec: "City FM",
      execSub: "Escalated",
      execInk: "var(--text-heading)"
    },
    {
      picked: false,
      aria: "Select ticket 003421",
      ticket: T("003421"),
      site: "Central Lab",
      kindCity: "Lab · Bengaluru",
      compFault: "Sample Fridge · Temp alarm",
      zoneTrade: "Cold chain bay · HVAC",
      sev: "Sev 1",
      band: "E1 · 8 h",
      clock: restore ? "6 d left" : "1 h 45 m left",
      clockSub: "Visit 13:00 IST",
      clockInk: "var(--text-accent)",
      lateIcon: true,
      icon: "triangle-alert",
      dlp: "AMC: ColdChain",
      dlpSub: "Covered till Sep 2027",
      dlpInk: "var(--text-success)",
      exec: "ColdChain tech",
      execSub: "En route",
      execInk: "var(--text-heading)"
    },
    {
      picked: true,
      aria: "Select ticket 003418",
      ticket: T("003418"),
      site: "Midtown 3",
      kindCity: "ServiceHub · Bengaluru",
      compFault: "Split AC · Drain leak",
      zoneTrade: "Collection Room 1 · HVAC",
      sev: "Sev 2",
      band: "E2 · 24 h",
      clock: restore ? "13 d left" : "Contained",
      clockSub: "SM confirmed 29 Nov",
      clockInk: "var(--text-success)",
      lateIcon: false,
      icon: "check",
      dlp: "DLP held: CoolAir",
      dlpSub: "Retention \u20B918,500",
      dlpInk: "var(--text-accent)",
      exec: "CoolAir Systems",
      execSub: "2 photos stamped",
      execInk: "var(--text-heading)"
    },
    {
      picked: true,
      aria: "Select ticket 003412",
      ticket: T("003412"),
      site: "Oakridge 5",
      kindCity: "ServiceHub · Bengaluru",
      compFault: "Glass Door · Closer leak",
      zoneTrade: "Entry ramp · Civil",
      sev: "Sev 3",
      band: "E3 · 72 h",
      clock: "Contained",
      clockSub: "SM confirmed 29 Nov",
      clockInk: "var(--text-success)",
      lateIcon: false,
      icon: "check",
      dlp: "DLP held: BuildRight",
      dlpSub: "Retention \u20B924,000",
      dlpInk: "var(--text-accent)",
      exec: "BuildRight Civil",
      execSub: "2 photos stamped",
      execInk: "var(--text-heading)"
    },
    {
      picked: true,
      aria: "Select ticket 003406",
      ticket: T("003406"),
      site: "Peenya Hub",
      kindCity: "Hub · Bengaluru",
      compFault: "Online UPS · Cell fault",
      zoneTrade: "Electrical DB · Electrical",
      sev: "Sev 2",
      band: "E2 · 24 h",
      clock: "Contained",
      clockSub: "Floor confirmed 29 Nov",
      clockInk: "var(--text-success)",
      lateIcon: false,
      icon: "check",
      dlp: "Warranty active",
      dlpSub: "Till 18 Nov 2027",
      dlpInk: "var(--text-success)",
      exec: "PowerGrid AMC",
      execSub: "1 photo + report",
      execInk: "var(--text-heading)"
    },
    {
      picked: false,
      aria: "Select ticket 003424",
      ticket: T("003424"),
      site: "Westside 4",
      kindCity: "ServiceHub · Bengaluru",
      compFault: "Glow Sign · Driver burnt",
      zoneTrade: "Facade & Entry · Signage",
      sev: "Sev 3",
      band: "E3 · 72 h",
      clock: "4 h late",
      clockSub: "Over ceiling (\u20B914,800)",
      clockInk: "var(--text-danger)",
      lateIcon: true,
      icon: "alarm-clock",
      dlp: "Out of DLP",
      dlpSub: "Expired Aug 2026",
      dlpInk: "var(--text-muted)",
      exec: "Unassigned",
      execSub: "Needs executor",
      execInk: "var(--text-danger)"
    }
  ],
  ledgerCols: [
    { group: "Columns 1 to 4 · Identity & site", cols: "1. Ticket number · 2. Facility & code · 3. Site kind · 4. 3D zone & BOQ line" },
    { group: "Columns 5 to 8 · Taxonomy & SLA", cols: "5. Trade, component & fault · 6. Severity & band · 7. Containment clock · 8. Restoration cure clock" },
    { group: "Columns 9 to 11 · Ownership & proof", cols: "9. Current status · 10. Assigned executor & promised visit · 11. Stamped photo & floor confirm" },
    { group: "Columns 12 to 14 · Commercial & chain", cols: "12. Contractor DLP / warranty · 13. Verified cost & Upkeep PO · 14. Recurrence / Ch 7 provenance" }
  ]
};
}
}

export default CpoCockpitDesk
