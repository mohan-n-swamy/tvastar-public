// GENERATED from "specs/004-tvastra-shared/design/canvas/ViewProcurement.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ViewProcurement"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './ViewProcurement.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1310}

class ViewProcurement extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1310px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","alignSelf":"flex-start","borderBottom":"0","color":"var(--text-link)"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600"}}>
                  {"My Tasks"}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Procurement view"}
                </h1>
                {"\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    {"All BOQ items covered; no non-RC waits."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," hasContent ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 POs late (18 items)."}
                    </span>
                    {" 2 non-RC, 1 expired."}
                  </p>
                  {"\n        "}
                  <a href={"../../007-tvastra-ch3/design/canvas/Ch3ProcTracker.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {Tc(v,"Open Midtown 3")}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Your change was not saved. What you entered is kept."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"lg"} icon={"refresh-cw"} block={R(v," yes ")}>
                      {"Try again"}
                    </__DS.Button>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                    <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                      {"No signal."}
                    </span>
                    {" Saved at 10:40 IST. Nothing queued."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <div style={{"paddingTop":"var(--sp-4)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"shopping-cart"} title={"No active procurement tasks"}>
                      {"\n          "}
                      <span style={{"display":"block"}}>
                        {"Overdue 3-day PO Excel uploads, non-RC pricing and expired rate cards appear here."}
                      </span>
                      {"\n          "}
                      <span style={{"display":"block","height":"var(--sp-4)"}} />
                      {"\n          "}
                      <a href={"Main.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
                            {"Open My Tasks"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Procurement summary"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["padding: var(--sp-3) var(--sp-3) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); border-top: "," c.top ","; border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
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
                          <span style={S(Rs(v11,["font-size: var(--ft-6); line-height: 1.1; font-weight: 700; color: "," c.ink ",""]))}>
                            {T(v11," c.n ")}
                          </span>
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
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                    {"\n        "}
                    <span>
                      {"Day limits "}
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"v1"}
                      </span>
                      {" (23 Nov)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Day limits"} title={"Day limits version"} text={"Step limits come from Day limits v1, saved by VP of Projects on Mon 23 Nov 2026 (3 calendar days for PO Excel upload, 2 days for non-RC pricing, 1 day for cause and fix)."} side={"top"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"list"} aria-label={"Active alerts"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Alerts"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Procurement alerts table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 92px","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Alert"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," activeRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"../../007-tvastra-ch3/design/canvas/Ch3ProcTracker.dc.html"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 92px","gap":"var(--sp-2)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.act ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.dueInk ","; text-align: right"]))}>
                                {T(v12," r.due ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," r.note ")}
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
                          {"Cause, fix"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {Tc(v,"Midtown 3 civil PO Excel:")}
                          </span>
                          {" 4 of 3 calendar days (1 d late, held by Procurement)."}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"Cause"} defaultValue={"12 BOQ items missing external PO"} disabled={R(v," isOffline ")} />
                        </span>
                        {"\n            "}
                        <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Named owner"} options={R(v," ownerOptions ")} />
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"Fix-by date"} icon={"calendar"} defaultValue={"Wed 25 Nov"} disabled={R(v," isOffline ")} />
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"check"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                            {"Record cause and fix"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Procurement Head act (1 d limit); tracks if fix worked. Vendor chasing stays outside Tvastar."}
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
                          {"Pending, lists"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        {Arr(R(v," pendingRows ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={"../../007-tvastra-ch3/design/canvas/Ch3ProcTracker.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," r.act ")}
                                </span>
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," r.store ")}
                                </span>
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," r.dueInk ","; white-space: nowrap"]))}>
                                {T(v13," r.due ")}
                              </span>
                              {"\n              "}
                            </a>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <span style={{"paddingTop":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"PO upload trend (target 3 d)"}
                        </span>
                        {"\n            "}
                        {Arr(R(v," trend ")).map((__it, __i) => { const v13 = { ...v, "t": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"color":"var(--text-body)"}}>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," t.period ")}
                                </span>
                                {" ("}
                                {T(v13," t.sent ")}
                                {") · "}
                                {T(v13," t.note ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-weight: 700; color: "," t.ink ","; white-space: nowrap"]))}>
                                {T(v13," t.days ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterCalendar.dc.html"} style={{"paddingTop":"var(--sp-2)","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"Settings: Day limits v1 (VP of Projects, 23 Nov)"}
                        </a>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterListRateList.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"List: Rate list (desktop)"}
                        </a>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterListItemCatalogue.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"List: Item catalogue (desktop)"}
                        </a>
                        {"\n            "}
                        <a href={"../../012-tvastra-master/design/canvas/MasterListPastBoq.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                          {"List: Past BOQs (desktop)"}
                        </a>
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
                          {"Filters"}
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
                      <div style={{"padding":"var(--sp-3) 0","display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"City"} options={R(v," cityOptions ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"PM"} options={R(v," pmOptions ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"Vendor"} options={R(v," vendorOptions ")} />
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"Period"} options={R(v," periodOptions ")} />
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                  {"\n\n    "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"more"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)", good = "var(--text-success)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-3)";
const st = this.props.state ?? "main";
const R = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  cityOptions: ["All cities", "Bengaluru"],
  pmOptions: ["All PMs", "PM for Southgate 2", "PM for Midtown 3"],
  vendorOptions: ["All vendors", "Civil vendor", "Electrical vendor", "HVAC vendor"],
  periodOptions: ["1 to 30 Nov 2026", "October 2026", "September 2026"],
  ownerOptions: ["Procurement buyer", "Procurement lead", "PM for Midtown 3"],
  counts: [
    { n: "2", label: "Overdue POs", sub: "18 BOQ (3 d)", ink: bad, rule: "0", pad: "0", top: "0", hasTip: true, tipAlign: "left", tipAbout: "PO Excel upload coverage", tipTitle: "3-day item-wise PO Excel", tipText: "POs are generated and sent outside Tvastar, then uploaded as item-wise Excel within 3 calendar days. Any missing BOQ item means PO not sent." },
    { n: "64/82", label: "PO coverage", sub: "BOQ uploaded", ink: head, rule: line, pad, top: "0", hasTip: false },
    { n: "2", label: "Overdue non-RC", sub: "2 d, 1 open", ink: bad, rule: "0", pad: "0", top: line, hasTip: true, tipAlign: "left", tipAbout: "Non-RC pricing", tipTitle: "2-day pricing before capex", tipText: "Items off rate contract route to Procurement (2 calendar days) before capex approval. Waiting sits with whoever holds the step." },
    { n: "1/1", label: "Rate, PI", sub: "Bengaluru, vendor", ink: warn, rule: line, pad, top: line, hasTip: true, tipAlign: "auto", tipAbout: "Expired rates and PI", tipTitle: "Rates and Finance tracker", tipText: "Expired rates stay usable while uploading a new rate card Excel. Verified PIs pass to Finance tracker with no payment promise." }
  ],
  activeRows: [
    { act: "Civil PO Excel missing", due: "1 d late", dueInk: bad, note: "Midtown 3 · 12/24 BOQ items uploaded · Held by Procurement" },
    { act: "HVAC PO Excel missing", due: "1 d late", dueInk: bad, note: "Westside 4 · 0/6 BOQ items uploaded · Held by Finance" },
    { act: "Civil non-RC pricing", due: "1 d late", dueInk: bad, note: "Parkside 2 · 4 BOQ lines · 2 d limit · Held by Procurement" },
    { act: "Tiles rate ran out 14 Nov", due: "Renew", dueInk: warn, note: "Bengaluru (1 expired) · Usable while uploading new rate card" },
    { act: "Civil PI missing (EXT-1039)", due: "PI 2 d late", dueInk: bad, note: "Parkside 2 · PO Excel uploaded 20 Nov · PI owed by vendor" }
  ],
  pendingRows: [
    { act: "Fit-out non-RC (Northwood 1)", store: "2 d limit · Due Wed 25 Nov", due: "1 d left", dueInk: head },
    { act: "PO EXT-1041 uploaded (Southgate 2)", store: "34/34 BOQ items · 19 Nov, 15:10 IST · Finance paid (UTR)", due: "Uploaded", dueInk: good },
    { act: "PO EXT-1042 uploaded (Oakridge 5)", store: "14/14 BOQ items · 23 Nov, 11:20 IST · Passed to Finance tracker", due: "PI parsed", dueInk: head }
  ],
  trend: [
    { period: "Sep", sent: "11", days: "Med 3.1 d", ink: bad, note: "p90 4.0 d" },
    { period: "Oct", sent: "10", days: "Med 2.6 d", ink: head, note: "p90 3.2 d" },
    { period: "Nov", sent: "9", days: "Med 2.2 d", ink: head, note: "p90 2.9 d" }
  ],
  rules: [
    R("Portal rule & master lists", "Tvastar never generates, numbers or sends POs, and makes no payment promise. Procurement keeps Rate list, Item catalogue and Past BOQs."),
    R("Percentiles & Finance tracker", "Cycle times show median, 90th percentile and count, never averages. Verified PIs pass to Finance tracker; Finance records UTR back."),
    R("Away routing & calendar days", "Away owner tasks route to their reporting manager; if also away or unset, they wait there. Calendar days, IST.")
  ]
};
}
}

export default ViewProcurement
