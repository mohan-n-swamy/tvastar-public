// GENERATED from "specs/004-tvastra-shared/design/canvas/Board.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Board"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageLine from '../shared/StageLine'
import './Board.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1244}

class Board extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1244px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
              {"\n    "}
              <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                {"Running projects"}
              </h1>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Last loaded stores stay below."}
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
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline."}
                    </span>
                    {" Saved 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  {"No stores open to you yet."}
                </p>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"layout-dashboard"} title={"No stores on your board"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Stores appear once assigned to your role and city."}
                    </p>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
                          {"Open My Tasks"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n\n    "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {"7 stores:"}
                  </span>
                  {" 1 flagged, 1 behind."}
                </p>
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
                      <InfoTip about={"Start here"} title={"Direct next gate"} text={"Flagged stores sit first, then Behind, then On track. Opening a gate or due delegated visit goes straight to its form without a Store-page hop."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Review design pack"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-danger)","fontWeight":"700"}}>
                      {Tc(v,"Southgate 2 · 2 d late (PM)")}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <StageLine size={"row"} at={"design"} whole={"r"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                  <a href={"#gate"} style={{"textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open design pack"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <section aria-label={"Stores by status"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Health"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Health counts"} title={"Counts only"} text={"Programme health is green, amber and red store counts only, never one colour. A store flags at risk 2 days before its limit."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div role={"group"} aria-label={"Status counts"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <a href={"#stores"} style={S(Rs(v11,["min-height: 44px; padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); text-decoration: none; border-bottom: 0; border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {T(v11," c.label ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," c.icon ")} size={R(v11," sixteen ")} />
                            </span>
                            <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700"}}>
                              {T(v11," c.n ")}
                            </span>
                          </span>
                          {"\n          "}
                        </a>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <div style={{"flexGrow":"1","minWidth":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Select label={"City"} options={R(v," cityOpts ")} defaultValue={"All cities"} />
                    </span>
                  </div>
                  {"\n      "}
                  <div style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"City filter"} title={"Role-scoped filters"} text={"City Head lands filtered to their city, with no browsing deadline. Filters narrow by city, role, PM, vendor and period without expanding access."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                  </div>
                  {"\n      "}
                  <a href={"#filter"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","whiteSpace":"nowrap"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"filter"} size={R(v," sixteen ")} />
                    </span>
                    {"Filters"}
                  </a>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section id={"stores"} aria-label={"Stores needing attention"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-3) 0 var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    <span>
                      {"Flagged and behind (2)"}
                    </span>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Assigned store cards"} title={"Store manager & opening team"} text={"Store managers see one card per assigned store. Opening team members see only stores assigned by City Head on Store assignments, with non-commercial status only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Flagged and behind stores"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," attentionRows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n            "}
                          <a href={"Store.dc.html"} role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v11," r.sIcon ")} size={R(v11," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," r.store ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v11," r.chapter ")}
                                {" · "}
                                <span style={S(Rs(v11,["font-weight: 700; color: "," r.ink ",""]))}>
                                  {T(v11," r.state ")}
                                </span>
                              </span>
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"chevron-right"} size={R(v11," sixteen ")} />
                              </span>
                            </span>
                            {"\n            "}
                          </a>
                          {"\n            "}
                          <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                            <StageLine size={"row"} at={R(v11," r.at ")} whole={R(v11," r.whole ")} theme={R(v11," theme ")} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                          {Arr(R(v11," r.gates ")).map((__it, __i) => { const v14 = { ...v11, "g2": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n              "}
                              <a href={"#gate"} role={"cell"} style={{"minHeight":"44px","paddingLeft":"var(--sp-5)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                                {"\n                "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-link)"}}>
                                  {T(v14," g2.gate ")}
                                </span>
                                {"\n                "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)","whiteSpace":"nowrap"}}>
                                  {T(v14," g2.due ")}
                                </span>
                                {"\n              "}
                              </a>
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
                        {"On track (5)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"On track stores"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," onTrackRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Store.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," r.store ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.chapter ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," r.detail ")}
                            </span>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <StageLine size={"row"} at={R(v12," r.at ")} whole={R(v12," r.whole ")} theme={R(v12," theme ")} commercialAllowed={Boolean(v12.__commercialAllowed)} />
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
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Watch lists (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Section K pending"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {Tc(v,"Southgate 2 (8 of 11, Fire NOC blocks go-live) · Midtown 3 (9 of 11)")}
                        </span>
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Licences expiring"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {Tc(v,"30 d: Greenwood 6 · 60 d: Northwood 1 · 90 d: Oakridge 5")}
                        </span>
                      </div>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Store ID pending"}
                        </span>
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {Tc(v,"Westside 4, Southgate 2")}
                        </span>
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n\n      "}
                  <div style={{"borderTop":"1px solid var(--border-subtle)","display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-3)","minHeight":"44px","padding":"var(--sp-1) 0"}}>
                    {"\n        "}
                    <a href={"ProgrammeProgressDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"gauge"} size={R(v," sixteen ")} />
                      </span>
                      {"Progress"}
                    </a>
                    {"\n        "}
                    <a href={"RiskRegisterDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                      </span>
                      {"Risks"}
                    </a>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"list-checks"} size={R(v," sixteen ")} />
                      </span>
                      {"Tasks"}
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
                    <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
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
              <PhoneNav active={"board"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const bad = "var(--text-danger)", warn = "var(--text-accent)", ok = "var(--text-success)";
const none = "0", line = "1px solid var(--border-subtle)";
const state = this.props.state ?? "main";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: state === "empty", hasContent: state !== "empty", isFailed: state === "failed", isOffline: state === "offline",
  yes: true, no: false, sixteen: 16,
  cityOpts: ["All cities", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad"],
  counts: [
    { n: "1", icon: "triangle-alert", label: "Flagged", ink: bad, rule: none, pad: "0" },
    { n: "1", icon: "alarm-clock", label: "Behind", ink: warn, rule: line, pad: "var(--sp-3)" },
    { n: "5", icon: "circle-check", label: "On track", ink: ok, rule: line, pad: "var(--sp-3)" }
  ],
  attentionRows: [
    { sIcon: "triangle-alert", ink: bad, at: "design", whole: "r", store: "Southgate 2, Bengaluru", chapter: "Design · Pack review", state: "2 d late", gates: [ { gate: "Review design pack (PM)", due: "2 d late" } ] },
    { sIcon: "alarm-clock", ink: warn, at: "build", whole: "a", store: "Midtown 3, Bengaluru", chapter: "Build Day 11/16 · Handover shifts", state: "2 d behind", gates: [ { gate: "Update daily work (PM)", due: "2 d late" }, { gate: "Sign quality stage 3 (PM)", due: "1 d late" } ] }
  ],
  onTrackRows: [
    { at: "build", whole: "g", store: "Oakridge 5", chapter: "Build", detail: "On plan · Risk accepted Fri 20 Nov" },
    { at: "build", whole: "g", store: "Greenwood 6", chapter: "Build", detail: "On plan · Within 30-day clock" },
    { at: "design", whole: "g", store: "Westside 4", chapter: "Design", detail: "Buffer: 6 of 8 d left" },
    { at: "buy", whole: "g", store: "Parkside 2", chapter: "Buy", detail: "External PO Excels: 4/6 packages uploaded" },
    { at: "close", whole: "g", store: "Northwood 1", chapter: "Closure", detail: "Handover doc with City FM (3 d sign)" }
  ],
  rules: [
    RL("16-day build schedule", "Day 1 to Day 16 (39 activities in 5 phases, 5 hold points, Day 16 sign-off) start after M2, handover, Design Pack and Ch 3 POs & advances."),
    RL("30-day max clock", "Runs from later of PM pack review done and landlord handover to Retail takeover."),
    RL("Design & build slip", "10 d design (first version). Build slip from latest worked activity shifts unstarted work and projected handover by calendar days."),
    RL("Access & leadership", "Users see only stores of their role, city and assignments. Opening team members read assigned stores (non-commercial only)."),
    RL("Calendar days (IST)", "All limits and construction days count calendar days in IST. As of Tue 24 Nov, 10:40 IST.")
  ]
};
}
}

export default Board
