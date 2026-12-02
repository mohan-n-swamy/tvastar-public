// GENERATED from "specs/004-tvastra-shared/design/canvas/Main.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Main"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './Main.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1450}

class Main extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1450px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"My Tasks"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Tasks not refreshed"}>
                      {"Last saved tasks stay on this phone."}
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
              {R(v," showOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" 2 changes wait to send. Approvals need signal."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"circle-check"} title={"No pending work"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Nothing waits on you now. Finished work stays in history."}
                    </p>
                    {"\n        "}
                    <a href={"DeliveryHistory.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"history"} block={R(v," yes ")}>
                          {"Show completed work"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n    "}
                <aside aria-label={"PM measures notice"} style={{"borderTop":"1px solid var(--border-subtle)","borderBottom":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                    {"PM measures"}
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"PM measures notice"} title={"Shown before collection"} text={"Covers PM-held gates and handovers; delays sit with who held the gate. Approved delays do not count against you; risk-accepted stores stay noted. No scores collect before written HR and Legal review."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                  <a href={"Profile.dc.html"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                    {"Profile"}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"arrow-right"} size={R(v," sixteen ")} />
                    </span>
                  </a>
                  {"\n    "}
                </aside>
                {"\n\n    "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px"}}>
                  {"\n      "}
                  <a href={"#filter"} style={{"flexGrow":"1","minWidth":"0","minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                    {"\n        "}
                    <span style={{"color":"var(--text-muted)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"filter"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Filters:"}
                      </span>
                      {" Store, city, role, PM, vendor, due"}
                    </span>
                    {"\n      "}
                  </a>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Task filters"} title={"Store manager & opening team"} text={"Store managers see work across all assigned stores, filterable by store. Opening team members see only handed-over open items on assigned stores and complete them here, with no approvals or other chapter tasks."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Start here"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Start here"}
                    </h2>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Start here"} title={"Direct chapter links"} text={"Overdue work sits first. Opening any row goes straight to its bound chapter form with store, version and round filled in."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Review TDD Part B"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {Tc(v,"Southgate 2, 12/58 open")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"site"} whole={"a"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                  <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"alarm-clock"} size={R(v," sixteen ")} />
                    </span>
                    {"2 d late (due 20 Nov)"}
                  </span>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Meter value={R(v," three ")} max={R(v," three ")} tone={"danger"} label={"5/3 d used"} />
                  </span>
                  {"\n      "}
                  <a href={"#part-b"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open Part B"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div role={"group"} aria-label={"Task counts"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                  {"\n      "}
                  {Arr(R(v," counts ")).map((__it, __i) => { const v10 = { ...v, "c": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <a href={"#tasks"} style={S(Rs(v10,["min-height: 44px; padding: var(--sp-3) var(--sp-3) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); text-decoration: none; border-bottom: 0; border-left: "," c.rule ","; padding-left: "," c.pad ","; border-top: "," c.top ",""]))}>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {T(v10," c.label ")}
                        </span>
                        {"\n          "}
                        <span style={S(Rs(v10,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={R(v10," c.icon ")} size={R(v10," sixteen ")} />
                          </span>
                          <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700"}}>
                            {T(v10," c.n ")}
                          </span>
                        </span>
                        {"\n        "}
                      </a>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section id={"tasks"} aria-label={"Pending tasks"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <div role={"table"} aria-label={"Overdue and due today tasks"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," groups ")).map((__it, __i) => { const v11 = { ...v, "g": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"rowgroup"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," g.label ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","color":"var(--text-faint)"}}>
                              {T(v11," g.order ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          {Arr(R(v11," g.rows ")).map((__it, __i) => { const v14 = { ...v11, "r": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n              "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"#open"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                                {"\n                "}
                                <div style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)"}}>
                                  {"\n                  "}
                                  <span style={{"flexShrink":"0","paddingTop":"var(--sp-1)","color":"var(--text-faint)","display":"inline-flex"}}>
                                    <span className="sc-host-x" style={{ display: "contents" }}>
                                      <__DS.Icon name={R(v14," r.icon ")} size={R(v14," sixteen ")} />
                                    </span>
                                  </span>
                                  {"\n                  "}
                                  <span style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v14," r.act ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                      {T(v14," r.store ")}
                                      {" · "}
                                      {T(v14," r.fact ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                                      {"\n                      "}
                                      <span style={S(Rs(v14,["font-weight: 700; color: "," r.dueInk ",""]))}>
                                        {T(v14," r.due ")}
                                      </span>
                                      {"\n                      "}
                                      <span style={{"color":"var(--text-muted)"}}>
                                        {T(v14," r.owner ")}
                                      </span>
                                      {"\n                    "}
                                    </span>
                                    {"\n                  "}
                                  </span>
                                  {"\n                "}
                                </div>
                                {"\n                "}
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <StageLine size={"row"} at={R(v14," r.at ")} whole={R(v14," r.whole ")} theme={R(v14," theme ")} commercialAllowed={Boolean(v14.__commercialAllowed)} />
                                </span>
                                {"\n              "}
                              </a>
                              </span></span>
                              {"\n            "}
                            </React.Fragment>
                          ) })}
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Later & waiting (8)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"This week and waiting tasks"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," laterGroups ")).map((__it, __i) => { const v12 = { ...v, "g": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"rowgroup"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                            {"\n              "}
                            <span style={{"display":"block","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," g.label ")}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," g.rows ")).map((__it, __i) => { const v15 = { ...v12, "r": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                                <a href={"#open"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                    {T(v15," r.act ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                    {T(v15," r.store ")}
                                    {" · "}
                                    {T(v15," r.fact ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                                    {"\n                    "}
                                    <span style={S(Rs(v15,["font-weight: 700; color: "," r.dueInk ",""]))}>
                                      {T(v15," r.due ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={{"color":"var(--text-muted)"}}>
                                      {T(v15," r.owner ")}
                                    </span>
                                    {"\n                  "}
                                  </span>
                                  {"\n                "}
                                </a>
                                </span></span>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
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
                  <div style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","padding":"var(--sp-1) 0","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <a href={"Store.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"clipboard-check"} size={R(v," sixteen ")} />
                        </span>
                        {"Checklist (14/22)"}
                      </a>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Store checklist"} title={"Per-role checklist"} text={"Stage-by-stage checklist per store for your role; ticks off as steps finish. Role-change approval sends one notice with no task."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </span>
                    {"\n        "}
                    <a href={"DeliveryHistory.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"history"} size={R(v," sixteen ")} />
                      </span>
                      {"History"}
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
                  {"\n    "}
                </div>
                {"\n\n    "}
              </>) : null}
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", warn = "var(--text-accent)", head = "var(--text-heading)", muted = "var(--text-muted)";
const st = this.props.state ?? "main";
const none = "0", line = "1px solid var(--border-subtle)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  answerLead: st === "empty" ? "No pending work." : "2 overdue of 8.",
  answerRest: st === "empty" ? "Finished work stays in history." : "Start: Southgate 2.",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, three: 3,
  counts: [
    { n: "2", icon: "alarm-clock", label: "Overdue", ink: bad, rule: none, pad: "0", top: none },
    { n: "3", icon: "sun", label: "Due today", ink: warn, rule: line, pad: "var(--sp-3)", top: none },
    { n: "3", icon: "calendar", label: "This week", ink: head, rule: none, pad: "0", top: line },
    { n: "5", icon: "hourglass", label: "Waiting", ink: head, rule: line, pad: "var(--sp-3)", top: line }
  ],
  groups: [
    { label: "Also overdue", order: "Oldest first", rows: [
      { at: "build", whole: "r", icon: "clipboard-check", act: "Confirm daily updates", store: "Midtown 3", fact: "Day 11/16 · 3 vendor reports", due: "22 h 40 m late", dueInk: bad, owner: "PM" }
    ] },
    { label: "Due today", order: "By 18:00 IST", rows: [
      { at: "site", whole: "a", icon: "map-pin", act: "Confirm landlord handover", store: "Westside 4", fact: "Claimed 23 Nov (camera-first)", due: "Today 18:00", dueInk: warn, owner: "PM" },
      { at: "build", whole: "g", icon: "badge-check", act: "Sign quality stage 2", store: "Oakridge 5", fact: "Day 6 hold point · 6/6 checks", due: "Today 18:00", dueInk: warn, owner: "PM" },
      { at: "design", whole: "g", icon: "reply", act: "Answer points on estimate", store: "Parkside 2", fact: "2 returned points", due: "Today 18:00", dueInk: warn, owner: "PM" }
    ] }
  ],
  laterGroups: [
    { label: "This week", rows: [
      { act: "Verify GC ₹6 L advance PI", store: "Parkside 2", fact: "Parsed upload; pass to Finance tracker", due: "Wed 25 Nov", dueInk: head, owner: "PM" },
      { act: "Ratify final bill & JMR", store: "Northwood 1", fact: "Parsed upload: 4 lines vs PO Excel", due: "Wed 25 Nov", dueInk: head, owner: "PM" },
      { act: "Submit handover document", store: "Greenwood 6", fact: "2/9 inputs owed; City FM signs 3 d", due: "Fri 27 Nov", dueInk: head, owner: "PM" }
    ] },
    { label: "Waiting on others (read-only)", rows: [
      { act: "Upload item-wise PO Excel", store: "Westside 4", fact: "External POs owed in 3 d (4/6 in)", due: "Due Tue 24 Nov", dueInk: muted, owner: "Procurement" },
      { act: "Capex approval", store: "Westside 4", fact: "1 d from estimate (no auto PO)", due: "Due Tue 24 Nov", dueInk: muted, owner: "VP of Projects" },
      { act: "Project Head design direction", store: "Westside 4", fact: "After 2nd design return (1 d)", due: "Due Wed 25 Nov", dueInk: muted, owner: "Project Head" },
      { act: "Agency days-charged challenge", store: "Westside 4", fact: "2 calendar days from challenge", due: "Due Thu 26 Nov", dueInk: muted, owner: "Project Head" },
      { act: "Asset modification approval", store: "Northwood 1", fact: "No day limit; 3-day reminder", due: "Reminder Fri 27 Nov", dueInk: muted, owner: "Project Head" }
    ] }
  ],
  rules: [
    RL("Portal, uploads & Finance", "Tvastar never issues POs or payment promises. External POs upload as item-wise Excel; parsed PIs and ratified bills pass to the Finance tracker."),
    RL("Handover & Settings", "City FM signs handover doc in 3 d (no auto transfer). Keepers including CPO edit Settings and house rules (H1 to H27) on desktop."),
    RL("Hand over open items", "Prefills store open items for the City Head-assigned Store manager or Opening team member (1 d, or same day if blocking); receiver accepts or declines."),
    RL("Programme packs (auto-sent)", "The tool builds and sends Monday weekly packs and 1st-of-month reviews itself via Slack links, with no Project Head review-and-Send act."),
    RL("Asset mods & agency challenges", "Asset modification approval has no day limit (3-calendar-day reminder). Project Head decides design-agency days challenges within 2 calendar days."),
    RL("Out of office & scope", "Away owner tasks route to reporting manager. Users see only their role, city and assigned stores; Programme and Insights grant no ownership."),
    RL("Notices & calendar days", "Staff get Slack reminders; outside users get push with email backup. From TDD Part A, field checks need photo and location. Calendar days, IST.")
  ]
};
}
}

export default Main
