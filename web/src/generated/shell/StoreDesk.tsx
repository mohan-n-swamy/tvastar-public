// GENERATED from "specs/004-tvastra-shared/design/canvas/StoreDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "StoreDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import StageSteps from '../shared/StageSteps'
import './StoreDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2860}

class StoreDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2860px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"board"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={Tc(v,"Midtown 3")} breadcrumbs={Tc(v,"Work / Board / Midtown 3")} subtitle={"PM · Bengaluru · Tue 24 Nov 2026, 10:40 IST"} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","minHeight":"44px","flexWrap":"wrap"}}>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
                    {"\n          "}
                    <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                    {"\n          "}
                    <a href={"../../013-tvastra-reports/design/canvas/ProjectTimelineDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"calendar"} size={R(v," sixteen ")} />
                      </span>
                      {"Timeline"}
                    </a>
                    {"\n          "}
                    <a href={"../../013-tvastra-reports/design/canvas/PhotoReviewDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"camera"} size={R(v," sixteen ")} />
                      </span>
                      {"Photos"}
                    </a>
                    {"\n          "}
                    <a href={"../../013-tvastra-reports/design/canvas/SiteDocumentsDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"file-text"} size={R(v," sixteen ")} />
                      </span>
                      {"Documents"}
                    </a>
                    {"\n          "}
                    <a href={"../../013-tvastra-reports/design/canvas/RiskRegisterDesk.dc.html"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"44px","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                      </span>
                      {"Risks"}
                    </a>
                    {"\n        "}
                  </span>
                  {"\n        "}
                  <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)"}}>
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
                        {"Page did not refresh and your last change was not saved. Your entry is kept."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
                    {"\n          "}
                    <span style={{"color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Cached 10:40 IST · 2 site photos queued; desk decisions wait for signal."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," isEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"No store records yet."}
                    </span>
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"store"} title={"Nothing on this store yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Timeline, documents, checklists, snags, budget and assets appear as each chapter moves forward."}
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
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Build (Day 11/16), 2 days over pace."}
                    </span>
                    {" Behind, Day 16 sign-off 28 Nov."}
                  </p>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                        {"\n            "}
                        {Arr(R(v," stages ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                                {T(v13," s.date ")}
                              </span>
                              {"\n                "}
                              <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                                {"\n                  "}
                                <span style={S(Rs(v13,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                                {T(v13," s.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v13,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                                {T(v13," s.note ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage line"} title={"16-day build and 4.S gate"} text={"10 d design; 16-day build (Day 1 to Day 16, 39 activities, 5 hold points, Day 16 sign-off) starts after M2, handover, Design Pack and Ch 3 POs & advances."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <details className={"tv-fold"}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span>
                          {"What the colours mean"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n            "}
                        <div style={{"position":"relative","width":"100%","height":"18px"}}>
                          {"\n              "}
                          <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                          {"\n              "}
                          <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free loss:"}
                            </span>
                            {" 4 days gone before handover; build ends 3 days after rent starts."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 6/8 d left"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"\n              "}
                          {Arr(R(v," legend ")).map((__it, __i) => { const v14 = { ...v, "k": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v14,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                {T(v14," k.word ")}
                              </span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <span>
                            {"Line: "}
                            <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                              {"past usual pace, within max"}
                            </span>
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <a href={"../../008-tvastra-ch4/design/canvas/Ch4TodayDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"Open Today"}
                        </__DS.Button>
                      </span>
                    </a>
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) "," f.pad ","; border-left: "," f.rule ","; display: flex; flex-direction: column; gap: var(--sp-2)"]))}>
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
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; white-space: nowrap; color: "," f.ink ",""]))}>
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
                  <section id={"issues"} aria-label={"Issues"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Issues (5)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Issues table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) 170px minmax(0, 1.5fr) 100px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Issue"}
                        </span>
                        <span role={"cell"}>
                          {"Opened"}
                        </span>
                        <span role={"cell"}>
                          {"Held by & detail"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," issueRows ")).map((__it, __i) => { const v12 = { ...v, "is": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," is.href ")} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) 170px minmax(0, 1.5fr) 100px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," is.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," is.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," is.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," is.key ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," is.holder ")}
                              </span>
                              {" "}
                              {T(v12," is.detail ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," is.ink ",""]))}>
                              {T(v12," is.state ")}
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
                  <section aria-label={"Chapter actions"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Chapter actions (7)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Chapter actions table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.7fr) 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Act"}
                        </span>
                        <span role={"cell"}>
                          {"Detail"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," chapterActions ")).map((__it, __i) => { const v12 = { ...v, "a": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," a.href ")} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.7fr) 110px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," a.iInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," a.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," a.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," a.detail ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," a.rInk ",""]))}>
                              {T(v12," a.right ")}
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
                  <section id={"money"} aria-label={"Budget and purchase orders"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Budget & purchase orders"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Purchase orders table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) 140px minmax(0, 1.4fr) 120px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Item / PO"}
                        </span>
                        <span role={"cell"}>
                          {"Amount"}
                        </span>
                        <span role={"cell"}>
                          {"Advance & proof"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Status"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," poRows ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.5fr) 140px minmax(0, 1.4fr) 120px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," p.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <a href={"#po-records"} role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)","textDecoration":"none","borderBottom":"0"}}>
                              {T(v12," p.title ")}
                            </a>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," p.amt ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," p.detail ")}
                              {" "}
                              {R(v12," p.canFlag ") ? (<>
                                <a href={"#advance-discrepancy"} style={{"fontWeight":"600"}}>
                                  {"Raise discrepancy"}
                                </a>
                              </>) : null}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," p.sInk ",""]))}>
                              {T(v12," p.status ")}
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
                  <section id={"compliance"} aria-label={"Milestones, compliance and closure"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Milestones, compliance & closure"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Milestones and closure table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) 170px minmax(0, 1.5fr) 120px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Track"}
                        </span>
                        <span role={"cell"}>
                          {"Date / limit"}
                        </span>
                        <span role={"cell"}>
                          {"Detail"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," tracks ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," t.href ")} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) 170px minmax(0, 1.5fr) 120px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," t.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," t.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," t.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," t.when ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," t.detail ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; text-align: right; color: "," t.ink ",""]))}>
                              {T(v12," t.state ")}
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
                  <section id={"timeline"} aria-label={"Documents and history"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"History & key documents (7)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"History table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 150px minmax(0, 1.2fr) minmax(0, 1.4fr) 140px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"When"}
                        </span>
                        <span role={"cell"}>
                          {"Event / document"}
                        </span>
                        <span role={"cell"}>
                          {"Proof & detail"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Act"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," timeline ")).map((__it, __i) => { const v12 = { ...v, "ev": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 150px minmax(0, 1.2fr) minmax(0, 1.4fr) 140px","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["color: "," ev.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," ev.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," ev.when ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," ev.what ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," ev.proof ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"textAlign":"right"}}>
                              {R(v12," ev.canReport ") ? (<>
                                <a href={"#report-event"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                                  {"Report wrong"}
                                </a>
                              </>) : null}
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Stage hand-offs (Build)"}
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
                      <div style={{"padding":"var(--sp-3) 0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <StageSteps size={"desk"} stage={"build"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-danger)"}}>
                          {"Retail Head: cancel, close or undo"}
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
                      <div style={{"display":"flex","alignItems":"flex-start","justifyContent":"space-between","gap":"var(--sp-5)","padding":"var(--sp-3) 0","flexWrap":"wrap"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","maxWidth":"var(--measure)"}}>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Retail Head only (mandatory reason, live connection required)."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Cancel shows before go-live (1-day PO cancel tasks); Close shows once live (Central FM 3-day asset reminder)."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Undo cancel or close (1 calendar day):"}
                            </span>
                            {" never refused because downstream work already ran. Restores prior state and active open tasks."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Already-run records on undo:"}
                            </span>
                            {" any cancelled PO or moved/written-off asset stays in history and lists here to put right manually (none on this active store)."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"Closes unacted PO tasks or FM reminders; notifies Procurement or Central FM once. Final after 1 day (no reopen; return at TDD Part A)."}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","alignItems":"flex-end"}}>
                          {"\n              "}
                          <div style={{"display":"flex","gap":"var(--sp-3)","flexWrap":"wrap"}}>
                            {"\n                "}
                            {R(v," notLive ") ? (<>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} disabled={R(v," isOffline ")}>
                                  {"Cancel store"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </>) : null}
                            {"\n                "}
                            {R(v," isLive ") ? (<>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} disabled={R(v," isOffline ")}>
                                  {"Close store"}
                                </__DS.Button>
                              </span>
                              {"\n                "}
                            </>) : null}
                            {"\n                "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} disabled={R(v," yes ")}>
                                {"Undo cancel or close"}
                              </__DS.Button>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                            {"Undo opens only within 1 calendar day of Cancel or Close."}
                          </span>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const dates = ["20 Oct", "6 Nov", "8 Nov", "12 Nov", "28 Nov", "2 Dec", "16 Dec", "17 Dec", "17 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, A, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 4;
  const isDone = i < 4;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 4 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A,
    fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A,
    fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i],
    nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 11/16" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  isLive: false, notLive: true, yes: true, no: false, sixteen: 16,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  figures: [
    { label: "30-day clock", n: "18/30 d", sub: "Buffer 6/8 d left", ink: head, href: "#compliance", hasTip: true, tipAbout: "30-day clock", tipTitle: "30-day max clock", tipText: "Starts at the later of landlord handover and PM pack review done; ends at Retail takeover (after Day 16 sign-off, Sun 29 Nov). Landlord wait (4 d) sits apart.", ...cell(0) },
    { label: "Open issues", n: "5", sub: "Weather flagged", ink: R, href: "#issues", hasTip: false, ...cell(1) },
    { label: "Compliance", n: "10/11", sub: "1 gap · 2 docs owed", ink: A, href: "#compliance", hasTip: true, tipAbout: "Compliance", tipTitle: "Section K licences", tipText: "Central FM records Applied, Received, Refused or Resolved. Any refused licence freezes go-live until resolved.", ...cell(2) },
    { label: "Ordered", n: "₹24 L", sub: "Est ₹26 L · ₹6 L adv", ink: head, href: "#money", hasTip: true, tipAbout: "Budget and POs", tipTitle: "External PO uploads & access", tipText: "POs are made outside and uploaded as item-wise Excel files; BOQ items show PO uploaded or not. Verified PIs and bills pass to the Finance tracker (no pay promises). Compliance sees PO number, date and status only.", ...cell(3) },
    { label: "PM checklist", n: "14/22", sub: "Auto-ticks", ink: head, href: "#compliance", hasTip: false, ...cell(4) }
  ],
  issueRows: [
    { title: "Weather claim flagged", key: "Sun 22 Nov (2 d)", holder: "PM.", detail: "No independent site/date proof.", icon: "triangle-alert", ink: R, state: "Flagged", href: "#timeline" },
    { title: "Snags open (3)", key: "Fri 20 Nov (4 d)", holder: "Vendor.", detail: "1 fix waits for PM verification.", icon: "wrench", ink: A, state: "Open", href: "#snag-work" },
    { title: "Flooring delay, Day 10", key: "Mon 23 Nov (1 d)", holder: "PM.", detail: "Approve or refuse within 2 d.", icon: "hourglass", ink: muted, state: "Waiting", href: "#timeline" },
    { title: "Returned BOQ line 4", key: "Mon 23 Nov (1 d)", holder: "Maker.", detail: "Electrical BOQ line to correct.", icon: "undo-2", ink: A, state: "Returned", href: "RevisionDesk.dc.html" },
    { title: "Plaster date wrong, Day 9", key: "Mon 23 Nov (1 d)", holder: "Vendor.", detail: "To correct or answer.", icon: "hourglass", ink: muted, state: "With vendor", href: "#timeline" }
  ],
  chapterActions: [
    { title: "Correct returned work", detail: "Electrical BOQ line 4 returned Mon 23 Nov", icon: "undo-2", iInk: A, right: "Returned", rInk: A, href: "RevisionDesk.dc.html" },
    { title: "Open snag work", detail: "3 snags open; 1 fix waits for PM check", icon: "wrench", iInk: A, right: "Open", rInk: head, href: "#snag-work" },
    { title: "Design change request", detail: "PM adds cost/days; RC & Project Head decide together", icon: "pencil", iInk: faint, right: "Open form", rInk: head, href: "#design-change" },
    { title: "Design set v2 (3D, GFC, BOQ)", detail: "Reviewed once by PM on Wed 11 Nov", icon: "ruler", iInk: G, right: "Passed", rInk: G, href: "../../006-tvastra-ch2/design/canvas/Ch2RenderDesk.dc.html" },
    { title: "Handover document", detail: "PM submits in 7 d of go-live; City FM signs in 3 d (no auto transfer)", icon: "file-text", iInk: faint, right: "At go-live", rInk: muted, href: "#handover-doc" },
    { title: "180-day event photos", detail: "Any store reader uploads; City FM completes camera-first", icon: "camera", iInk: faint, right: "Live store", rInk: muted, href: "#event-photos" },
    { title: "Lessons library", detail: "One draft reviewed once at completed closure", icon: "lightbulb", iInk: faint, right: "At closure", rInk: muted, href: "LessonsDesk.dc.html" }
  ],
  poRows: [
    { icon: "wallet", title: "Store estimate (parsed BOQ + rate cards)", amt: "₹26,00,000", detail: "Approved without tax · 2 of 3 packages PO Excel uploaded", status: "Approved", sInk: G, canFlag: false },
    { icon: "shopping-cart", title: "PO-BLR-03-01 Civil & interiors", amt: "₹18,00,000", detail: "External PO Excel uploaded · Finance tracker: ₹6 L advance paid (UTR 4317820911) ·", status: "PO uploaded", sInk: G, canFlag: true },
    { icon: "shopping-cart", title: "PO-BLR-03-02 HVAC & electrical", amt: "₹6,00,000", detail: "External PO Excel uploaded · Finance tracker: zero advance recorded", status: "PO uploaded", sInk: G, canFlag: false },
    { icon: "triangle-alert", title: "Signage package (BOQ items)", amt: "₹2,00,000", detail: "External PO Excel not uploaded yet · 3-day clock with Procurement", status: "PO not uploaded", sInk: A, canFlag: false },
    { icon: "receipt-indian-rupee", title: "Extra work: glass partition", amt: "PO-BLR-03-01 v2", detail: "Written instruction Thu 19 Nov; Project Head approved Fri 20 Nov; Excel uploaded", status: "Use now", sInk: G, canFlag: false }
  ],
  tracks: [
    { icon: "file-text", title: "Agreement M2 & handover", when: "27 Oct · 6 Nov", detail: "4 d landlord wait sits apart from build timeline", state: "Confirmed", ink: G, href: "#agreement-record" },
    { icon: "ruler", title: "Design accepted & pack review", when: "11 Nov · 12 Nov", detail: "2 d back-and-forth used; 30-day clock started 12 Nov", state: "Done", ink: G, href: "../../006-tvastra-ch2/design/canvas/Ch2RenderDesk.dc.html" },
    { icon: "triangle-alert", title: "Section K: Fire NOC copy", when: "Mon 16 Nov (8 d)", detail: "10 of 11 items done; refusal freezes go-live", state: "Gap open", ink: R, href: "#waiting-item" },
    { icon: "hourglass", title: "Waiting: Signage artwork", when: "Thu 19 Nov (5 d)", detail: "Owed by Retail Coordinator", state: "Owed", ink: A, href: "#waiting-item" },
    { icon: "shield-check", title: "Ready to trade (Retail takeover)", when: "Planned Sun 29 Nov", detail: "After Day 16 sign-off · Ends 30-day max clock; camera-first", state: "Not reached", ink: muted, href: "#closure-records" },
    { icon: "file-text", title: "PM document submission", when: "7 d from go-live", detail: "Held by PM", state: "At go-live", ink: muted, href: "#closure-records" },
    { icon: "badge-check", title: "City FM custody signing", when: "3 d from PM doc", detail: "City FM / Admin rep signs to accept custody; no automatic unsigned transfer", state: "Waits on PM", ink: muted, href: "#closure-records" },
    { icon: "package", title: "Store assets & live upkeep", when: "Opens at handover", detail: "Central FM owns register & 30 d camera-first visits", state: "At handover", ink: muted, href: "#closure-records" }
  ],
  timeline: [
    { icon: "triangle-alert", ink: A, when: "Mon 23 Nov, 17:45", what: "Vendor: Day 10 flooring delay explained", proof: "2 challan photos; PM decides in 2 d", canReport: true },
    { icon: "hourglass", ink: muted, when: "Mon 23 Nov, 12:10", what: "PM: Day 9 plaster date reported wrong", proof: "With vendor to correct or answer", canReport: false },
    { icon: "triangle-alert", ink: R, when: "Sun 22 Nov, 11:10", what: "Vendor: weather claim flagged", proof: "No independent site/date proof; stays flagged", canReport: true },
    { icon: "check", ink: G, when: "Fri 13 Nov, 09:30", what: "PM: Day 1 build started (Day 16 sign-off)", proof: "4.S met: M2, handover photo, Design Pack 2.G, Ch 3 PO Excels & advances", canReport: true },
    { icon: "indian-rupee", ink: G, when: "Thu 12 Nov, 15:05", what: "Finance tracker: GC advance ₹6,00,000 paid", proof: "Verified PI passed to Finance · UTR 4317820911", canReport: true },
    { icon: "file-check", ink: G, when: "Wed 11 Nov", what: "Document: GFC drawings v2 (replaces v1)", proof: "Uploaded by design agency; approved by PM", canReport: false },
    { icon: "file-text", ink: faint, when: "Tue 27 Oct", what: "Document: Signed lease agreement v1", proof: "Uploaded by Hunting; active", canReport: false }
  ],
  rules: [
    RL("16-day build & delays", "Construction runs 16 calendar days (Day 1 to Day 16, 39 activities, 5 hold points, Day 16 sign-off) after 4.S clears. PM decides vendor delay reasons in 2 d."),
    RL("Custody signing", "PM submits handover docs within 7 d of go-live; City FM / Admin rep signs within 3 calendar days to accept custody. No automatic unsigned custody transfer."),
    RL("History & undo", "History is read-only and never rewritten. Undo cancel or close within 1 d is never refused and lists any already-run PO cancellations or asset moves/write-offs."),
    RL("Portal & Finance", "POs are made outside and uploaded as item-wise Excel. Verified PIs and ratified bills pass to the Finance tracker with no pay promises. Design agency invoicing stays outside."),
    RL("Store manager & opening team", "City Head assigns Store managers and Opening team members across stores. Opening team members read assigned stores (non-commercial) and finish handed items only.")
  ]
};
}
}

export default StoreDesk
