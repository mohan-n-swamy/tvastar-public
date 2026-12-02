// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewProcurementDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewProcurementDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, Input, Meter, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import StageLine from '../shared/StageLine'
import './ViewProcurementDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1660}

class ViewProcurementDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1660px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"procurement"} header={"Tvastar"} footer={"Procurement"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Procurement view"} subtitle={"Procurement · Bengaluru · 1 to 30 Nov 2026 · 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-5) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"../../012-tvastra-master/design/canvas/MasterHome.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                      </span>
                      {"Master lists (20)"}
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
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Your change was not saved. What you entered is kept."}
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
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"No signal."}
                      </span>
                      {" Saved at 10:40 IST. Nothing waiting in the queue."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"All BOQ items covered; no non-RC pricing waits."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shopping-cart"} title={"No active procurement tasks"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"Overdue 3-day PO Excel uploads, 2-day non-RC pricing tasks and expired rate cards appear here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <a href={"MainDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0","display":"inline-block"}}>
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
                  <div role={"group"} aria-label={"Filters"} style={{"borderBottom":"1px solid var(--border-subtle)","paddingBottom":"var(--sp-4)","display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"width":"164px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"City"} options={R(v," cityOptions ")} defaultValue={"All cities"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"164px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"PM"} options={R(v," pmOptions ")} defaultValue={"All PMs"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"164px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"175px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOptions ")} defaultValue={"1 to 30 Nov 2026"} />
                      </span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                        {"2 POs late (18 BOQ missing)."}
                      </span>
                      {" 2 non-RC, 1 rate expired."}
                    </p>
                    {"\n        "}
                    <a href={"../../007-tvastra-ch3/design/canvas/Ch3ProcTrackerDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"md"} iconAfter={"arrow-right"}>
                          {Tc(v,"Open Midtown 3 PO")}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Procurement summary"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-3) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," c.hasTip ") ? (<>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} side={"top"} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                              {"\n              "}
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={"#list"} style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," c.ink ","; text-decoration: none; border-bottom: 0"]))}>
                            {T(v11," c.n ")}
                          </a>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," c.sub ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"list"} aria-label={"Active procurement work"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-4)","padding":"var(--sp-2) 0 var(--sp-3)","flexWrap":"wrap"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Active work (7)"}
                      </h2>
                      {"\n          "}
                      <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterCalendar.dc.html"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Day limits v1"}
                        </a>
                        {"\n            "}
                        <span>
                          {"(VP of Projects, 23 Nov)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Day limits"} title={"Day limits version"} text={"Step limits come from Day limits v1, saved by VP of Projects on Mon 23 Nov 2026 (3 calendar days for item-wise PO Excel upload, 2 days for non-RC pricing, 1 day for cause and fix)."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Procurement work table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 0.85fr) minmax(0, 1.25fr) minmax(0, 1.5fr) 96px","gap":"var(--sp-4)","padding":"0 0 var(--sp-2) var(--sp-2)","borderLeft":"1.5px solid var(--surface-page)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Package & store"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        <span role={"cell"}>
                          {"BOQ & PO coverage"}
                        </span>
                        <span role={"cell"}>
                          {"PI & advance"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Time"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," workRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"../../007-tvastra-ch3/design/canvas/Ch3ProcTrackerDesk.dc.html"} style={S(Rs(v12,["display: grid; grid-template-columns: 26px minmax(0, 1.3fr) minmax(0, 0.85fr) minmax(0, 1.25fr) minmax(0, 1.5fr) 96px; gap: var(--sp-4); align-items: start; min-height: 52px; padding: var(--sp-3) 0 var(--sp-3) var(--sp-2); border-top: 1px solid var(--border-subtle); border-left: "," r.rule ","; border-bottom: 0; text-decoration: none; color: var(--text-body)"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," r.act ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.store ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.holder ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," r.detail ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); color: "," r.piInk ",""]))}>
                              {T(v12," r.piAdv ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," r.dueInk ",""]))}>
                              {T(v12," r.due ")}
                            </span>
                            {"\n              "}
                            {R(v12," r.hasStage ") ? (<>
                              {"\n                "}
                              <span style={{"gridColumn":"2 / 6","display":"block","paddingTop":"var(--sp-1)"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <StageLine size={"row"} at={"buy"} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
                                </span>
                              </span>
                              {"\n              "}
                            </>) : null}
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
                  <section aria-label={"Late packages and attribution"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Late attribution (3)"}
                      </h2>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Late attribution"} title={"How attribution works"} text={"Tool records whoever held the step when the calendar-day limit passed. Procurement Head can note disagreement without changing attribution."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Late packages table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.5fr) minmax(0, 1.2fr) 110px 160px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Package"}
                        </span>
                        <span role={"cell"}>
                          {"Store & vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Late"}
                        </span>
                        <span role={"cell"} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," lateHeld ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.5fr) minmax(0, 1.2fr) 110px 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-danger)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," h.pkg ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," h.where ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," h.holder ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"textAlign":"right","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                              {T(v12," h.late ")}
                            </span>
                            {"\n              "}
                            <a href={"#note"} role={"cell"} style={{"display":"inline-flex","alignItems":"center","justifyContent":"flex-end","gap":"var(--sp-2)","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                              {"Note disagreement"}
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Cause & fix (1 d)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"Prefilled: "}
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Midtown 3 civil PO Excel")}
                          </span>
                          {" (4 of 3 d, 1 d late, held by Procurement)."}
                        </span>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.4fr) minmax(0, 1fr) 170px auto","gap":"var(--sp-4)","alignItems":"end"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Cause"} defaultValue={"12 BOQ items missing external PO"} disabled={R(v," isOffline ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Named owner"} options={R(v," ownerOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Fix-by date"} icon={"calendar"} defaultValue={"Wed 25 Nov"} disabled={R(v," isOffline ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"check"} disabled={R(v," isOffline ")}>
                              {"Record cause and fix"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Due in 1 calendar day; tracks whether the fix worked. Vendor chasing stays outside Tvastar."}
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
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Charts, events & lists (Med 2.2 d)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)","padding":"var(--sp-4) 0"}}>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.ChartFrame title={"Calendar days at step (late)"} subtitle={"Limit: 3 d PO upload, 2 d non-RC"} source={"1 to 30 Nov 2026"}>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.BarChart data={R(v," stepData ")} max={R(v," five ")} height={R(v," chartH ")} tone={"var(--text-danger)"} />
                              </span>
                              {"\n              "}
                            </__DS.ChartFrame>
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.ChartFrame title={"PO upload median by month"} subtitle={"Target 3 d · No averages"} source={"Sep to Nov 2026"}>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.BarChart data={R(v," trendData ")} max={R(v," four ")} height={R(v," chartH ")} tone={"var(--accent)"} />
                              </span>
                              {"\n              "}
                            </__DS.ChartFrame>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6)","alignItems":"start"}}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {Tc(v,"Midtown 3 civil PO clock & events")}
                            </span>
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"Time used: 4 of 3 calendar days, 1 d late"} />
                            </span>
                            {"\n                "}
                            {Arr(R(v," startEvents ")).map((__it, __i) => { const v15 = { ...v, "e": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                  <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v15," e.when ")}
                                    {":"}
                                  </span>
                                  {" "}
                                  {T(v15," e.what ")}
                                </span>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"Procurement master lists"}
                            </span>
                            {"\n                "}
                            <a href={"../../012-tvastra-master/design/canvas/MasterCalendar.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"Settings: Day limits v1 (VP of Projects, 23 Nov)"}
                            </a>
                            {"\n                "}
                            <a href={"../../012-tvastra-master/design/canvas/MasterListRateList.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"List: Rate list"}
                            </a>
                            {"\n                "}
                            <a href={"../../012-tvastra-master/design/canvas/MasterListItemCatalogue.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"List: Item catalogue"}
                            </a>
                            {"\n                "}
                            <a href={"../../012-tvastra-master/design/canvas/MasterListPastBoq.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                              {"List: Past BOQs"}
                            </a>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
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
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)", good = "var(--text-success)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const sel = "1.5px solid var(--text-heading)", unsel = "1.5px solid var(--surface-page)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16, two: 2, three: 3, four: 4, five: 5, chartH: 150,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" } ] }
  ],
  cityOptions: ["All cities", "Bengaluru"],
  pmOptions: ["All PMs", "PM for Southgate 2", "PM for Midtown 3"],
  vendorOptions: ["All vendors", "Civil vendor", "Electrical vendor", "HVAC vendor"],
  periodOptions: ["1 to 30 Nov 2026", "October 2026", "September 2026"],
  ownerOptions: ["Procurement buyer", "Procurement lead", "PM for Midtown 3"],
  counts: [
    { n: "2", label: "Overdue POs", sub: "18 BOQ, 3 d", ink: bad, rule: "0", pad: "0", hasTip: true, tipAlign: "left", tipAbout: "PO Excel upload coverage", tipTitle: "3-day item-wise PO Excel", tipText: "POs are generated and sent outside Tvastar, then uploaded as item-wise Excel within 3 calendar days. Unuploaded BOQ items mean PO not sent." },
    { n: "64/82", label: "PO coverage", sub: "BOQ uploaded", ink: head, rule: line, pad, hasTip: false },
    { n: "2", label: "Overdue non-RC", sub: "2 d, 1 pending", ink: bad, rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Non-RC pricing", tipTitle: "2-day pricing before capex", tipText: "Items off rate contract route to Procurement (2 calendar days) before capex approval. Waiting sits with whoever holds the step." },
    { n: "1", label: "Expired rates", sub: "Bengaluru, Tiles", ink: warn, rule: line, pad, hasTip: true, tipAlign: "auto", tipAbout: "Expired rate cards", tipTitle: "Rate cards by city", tipText: "Uploaded as Excel, PDF or image and parsed. New rate versions go live on start date; expired rates stay usable while renewing." },
    { n: "1", label: "Late PI", sub: "Vendor, no promise", ink: bad, rule: line, pad, hasTip: false }
  ],
  workRows: [
    { hasStage: true, whole: "r", rule: sel, icon: "alarm-clock", iconInk: bad, act: "Civil PO Excel missing", store: "Midtown 3 · Civil vendor", holder: "Procurement (20 Nov)", detail: "12/24 BOQ items uploaded · 12 not sent · Passed 20 Nov", piAdv: "Awaits full PO upload", piInk: muted, due: "1 d late", dueInk: bad },
    { hasStage: true, whole: "r", rule: unsel, icon: "alarm-clock", iconInk: bad, act: "HVAC PO Excel missing", store: "Westside 4 · HVAC vendor", holder: "Finance (20 Nov)", detail: "0/6 BOQ items uploaded · 6 not sent · Passed 20 Nov", piAdv: "Awaits PO Excel upload", piInk: muted, due: "1 d late", dueInk: bad },
    { hasStage: true, whole: "r", rule: unsel, icon: "alarm-clock", iconInk: bad, act: "Non-RC pricing, civil", store: "Parkside 2 · 4 BOQ lines", holder: "Procurement (20 Nov)", detail: "Routed 20 Nov · 2-day limit passed 22 Nov", piAdv: "Before capex approval", piInk: muted, due: "1 d late", dueInk: bad },
    { hasStage: true, whole: "r", rule: unsel, icon: "alarm-clock", iconInk: bad, act: "Non-RC pricing, HVAC", store: "Oakridge 5 · 2 BOQ lines", holder: "Procurement", detail: "Routed from parsed BOQ 20 Nov", piAdv: "Before capex approval", piInk: muted, due: "1 d late", dueInk: bad },
    { hasStage: false, whole: "g", rule: unsel, icon: "triangle-alert", iconInk: warn, act: "Tiles rate ran out 14 Nov", store: "Bengaluru (1 expired) · Rate list", holder: "Procurement", detail: "Usable while uploading next rate card Excel", piAdv: "Rate card", piInk: muted, due: "Renew rate", dueInk: warn },
    { hasStage: true, whole: "r", rule: unsel, icon: "alarm-clock", iconInk: bad, act: "PI not received, civil", store: "Parkside 2 · Civil vendor", holder: "Civil vendor", detail: "EXT-1039 uploaded 20 Nov · 18/18 items", piAdv: "PI missing · No advance pass-through", piInk: bad, due: "2 d late", dueInk: bad },
    { hasStage: false, whole: "g", rule: unsel, icon: "check", iconInk: good, act: "PO EXT-1041 uploaded, tiles", store: "Southgate 2 · Tiles vendor", holder: "Uploaded 19 Nov, 15:10 IST", detail: "34/34 BOQ items uploaded (sent outside)", piAdv: "PI parsed 19 Nov · Finance tracker paid (UTR)", piInk: good, due: "Uploaded", dueInk: good }
  ],
  lateHeld: [
    { pkg: "Civil PO Excel upload", where: "Midtown 3 · Civil vendor (12/24 items)", holder: "Procurement team", late: "1 d late" },
    { pkg: "HVAC PO Excel upload", where: "Westside 4 · HVAC vendor (0/6 items)", holder: "Finance", late: "1 d late" },
    { pkg: "Civil non-RC pricing", where: "Parkside 2 · Civil vendor (4 lines)", holder: "Procurement team", late: "1 d late" }
  ],
  startEvents: [
    { when: "Fri 20 Nov, 10:15 IST", what: "Capex approved; PM passed approved BOQ requirements" },
    { when: "Sat 21 Nov, 14:30 IST", what: "Partial PO Excel uploaded (12 of 24 BOQ items)" },
    { when: "Mon 23 Nov, 10:15 IST", what: "3-day PO upload limit passed; 12 items still missing" }
  ],
  stepData: [ { label: "Civil PO Excel, 4 d", value: 4, colour: bad }, { label: "HVAC PO Excel, 4 d", value: 4, colour: bad }, { label: "Civil non-RC, 3 d", value: 3, colour: bad } ],
  trendData: [ { label: "Sep (11), p90 4.0", value: 3.1, colour: bad }, { label: "Oct (10), p90 3.2", value: 2.6, colour: warn }, { label: "Nov (9), p90 2.9", value: 2.2, colour: good } ],
  rules: [
    R("Portal rule & master lists", "Tvastar never generates, numbers or sends POs, and makes no payment promise. Procurement keeps Rate list, Item catalogue and Past BOQs."),
    R("Percentiles & Finance tracker", "Cycle times show median, 90th percentile and count, never averages. Verified PIs pass to Finance tracker; Finance records UTR back."),
    R("Away routing & calendar days", "Away owner tasks route to their reporting manager; if also away or unset, they wait there. Calendar days, IST.")
  ]
};
}
}

export default ViewProcurementDesk
