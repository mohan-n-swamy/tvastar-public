// GENERATED from "specs/013-tvastra-reports/design/canvas/ProjectTimelineDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ProjectTimelineDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, BarChart, Button, ChartFrame, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './ProjectTimelineDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1940}

class ProjectTimelineDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1940px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"board"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Project timeline"} subtitle={Tc(v,"Southgate 2 · PM · Tue 24 Nov 2026, 10:40 IST")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-6)"}}>
                    {"\n          "}
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                <nav aria-label={"Reports"} className={"rep-nav"}>
                  {"\n        "}
                  <a href={"ProgrammeProgressDesk.dc.html"}>
                    {"Programme progress"}
                  </a>
                  {"\n        "}
                  <a href={"ProjectTimelineDesk.dc.html"} className={"is-on"}>
                    {"Project timeline"}
                  </a>
                  {"\n        "}
                  <a href={"BottlenecksDesk.dc.html"}>
                    {"Bottlenecks"}
                  </a>
                  {"\n        "}
                  <a href={"RiskRegisterDesk.dc.html"}>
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
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh timeline. Last saved view stays below."}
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
                      {" Saved Tue 24 Nov, 10:40 IST. Read only."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No stage has started for "}
                    <span style={{"fontWeight":"700"}}>
                      {Tc(v,"Southgate 2")}
                    </span>
                    {"."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"history"} title={"No stage has started"}>
                      {"\n          "}
                      <p style={{"margin":"0","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                        {"The timeline fills in as each stage starts."}
                      </p>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Build Day 11/16 (+2 d)."}
                      </span>
                      {" Check delays."}
                    </p>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <a href={"Ch4DelayDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"View delays"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n          "}
                      <a href={"Ch4ScheduleDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"calendar"}>
                            {"16-day schedule"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n          "}
                      <a href={"Ch4DprDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"history"}>
                            {"Records"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"flexGrow":"1","display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                        {"\n            "}
                        {Arr(R(v," stageDots ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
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
                        <InfoTip about={"Stage line"} title={"43-day plan & buffer"} text={"10 d design, 5 d buy, 16 d build, 7 d snag and 5 d buffer. Design ends on Retail Coordinator accept; up to 3 d rework uses buffer (3 of 5 d left)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free loss:"}
                            </span>
                            {" 4 d gone before handover; projected build end Tue 1 Dec."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 3/5 d"}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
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
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," tiles ")).map((__it, __i) => { const v11 = { ...v, "t": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," t.rule ","; padding-left: "," t.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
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
                          <a href={R(v11," t.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-6); line-height: 1; font-weight: 700; color: "," t.ink ",""]))}>
                              {T(v11," t.value ")}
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
                  <section id={"stage"} aria-label={"Stages in order"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","padding":"var(--sp-2) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Stages (7)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage limits"} title={"Limits outside build"} text={"Outside construction, expected end is start plus the stage limit in Day limits v2 (effective 1 Nov 2026, calendar days; no fake planned dates). Design is 10 d; Step 2.G is 3 d separately."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Stages table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px 168px 175px minmax(0, 1fr) 265px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","borderLeft":"1.5px solid transparent","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Stage"}
                        </span>
                        <span role={"cell"}>
                          {"Dates"}
                        </span>
                        <span role={"cell"}>
                          {"Used vs limit"}
                        </span>
                        <span role={"cell"}>
                          {"Standing"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#dpr"} style={S(Rs(v12,["display: grid; grid-template-columns: 24px 168px 175px minmax(0, 1fr) 265px; gap: var(--sp-4); align-items: center; min-height: 52px; padding: var(--sp-3) 0; border-top: 1px solid var(--border-subtle); border-bottom: 0; border-left: 1.5px solid "," s.edge ","; text-decoration: none; color: var(--text-body)"]))}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," s.iconInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," s.name ")}
                              </span>
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," s.cInk ",""]))}>
                                {T(v12," s.cK ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," s.range ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column"}}>
                              {"\n                "}
                              {R(v12," s.hasBar ") ? (<>
                                {"\n                  "}
                                <span style={{"position":"relative","display":"block","height":"var(--sp-4)"}}>
                                  {"\n                    "}
                                  <span style={S(Rs(v12,["position: absolute; left: 0; top: 0; height: 100%; width: "," s.win ","; background: var(--surface-inset)"]))} />
                                  {"\n                    "}
                                  <span style={S(Rs(v12,["position: absolute; left: 0; top: 0; height: 100%; width: "," s.fill ","; background: "," s.ink ",""]))} />
                                  {"\n                    "}
                                  {R(v12," s.hasExt ") ? (<>
                                    <span style={S(Rs(v12,["position: absolute; top: 0; height: 100%; box-sizing: border-box; left: "," s.fill ","; width: "," s.extW ","; border: 1.5px dashed "," s.ink ",""]))} />
                                  </>) : null}
                                  {"\n                    "}
                                  <span style={S(Rs(v12,["position: absolute; top: calc(-1 * var(--sp-2)); bottom: calc(-1 * var(--sp-2)); width: 1.5px; background: var(--text-heading); left: "," s.win ",""]))} />
                                  {"\n                  "}
                                </span>
                                {"\n                "}
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," s.note ")}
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
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-7)","alignItems":"start","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                      {"\n          "}
                      <section aria-label={"Days used chart"}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.ChartFrame title={"Used vs limit (d)"} series={R(v," bandSeries ")}>
                            {"\n              "}
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.BarChart data={R(v," usedData ")} max={R(v," fifteen ")} height={R(v," chartH ")} tone={"var(--text-heading)"} />
                            </span>
                            {"\n            "}
                          </__DS.ChartFrame>
                        </span>
                        {"\n          "}
                      </section>
                      {"\n\n          "}
                      <section id={"dpr"} aria-label={"Construction Gantt"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                        {"\n            "}
                        <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span>
                            {"Build Gantt (Day 1 to 16)"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Construction Gantt"} title={"Fixed Day 1 to Day 16 schedule"} text={"16 calendar days, 39 activities in 5 phases from Excel template; hold points Days 1, 6, 12, 14, 16 and Day 16 PM sign-off. Unstarted forecast shifts by latest slip; activity rows stay on 16-day schedule."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n            "}
                        </h2>
                        {"\n            "}
                        <div role={"table"} aria-label={"Construction phase bars"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"flex","gap":"var(--sp-4)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"flexShrink":"0","width":"184px","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {"5 phases (39 items)"}
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"position":"relative","flexGrow":"1","height":"var(--sp-5)"}}>
                              {"\n                  "}
                              {Arr(R(v," ruler ")).map((__it, __i) => { const v16 = { ...v, "r": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  {"\n                    "}
                                  <span style={S(Rs(v16,["position: absolute; top: 0; left: "," r.at ","; white-space: nowrap; font-size: var(--ft-3); "," r.st ",""]))}>
                                    {T(v16," r.t ")}
                                  </span>
                                  {"\n                  "}
                                </React.Fragment>
                              ) })}
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          {Arr(R(v," phases ")).map((__it, __i) => { const v14 = { ...v, "ph": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                "}
                              <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                              <a href={"Ch4ScheduleDesk.dc.html"} style={{"display":"flex","gap":"var(--sp-4)","alignItems":"center","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                                {"\n                  "}
                                <div style={{"flexShrink":"0","width":"184px","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                  {"\n                    "}
                                  <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v14," ph.name ")}
                                  </span>
                                  {"\n                    "}
                                  <span style={S(Rs(v14,["font-size: var(--ft-3); color: "," ph.noteInk ",""]))}>
                                    {T(v14," ph.note ")}
                                  </span>
                                  {"\n                  "}
                                </div>
                                {"\n                  "}
                                <div style={{"position":"relative","flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-1) 0"}}>
                                  {"\n                    "}
                                  <span style={{"position":"absolute","top":"0","bottom":"0","width":"1.5px","left":"55.56%","background":"var(--text-faint)"}} />
                                  {"\n                    "}
                                  {Arr(R(v14," ph.bars ")).map((__it, __i) => { const v18 = { ...v14, "b": __it, $index: __i }; return (
                                    <React.Fragment key={__i}>
                                      {"\n                      "}
                                      <span style={S(Rs(v18,["display: block; height: 6px; margin-left: "," b.ml ","; width: "," b.w ","; background: "," b.bg ",""]))} />
                                      {"\n                    "}
                                    </React.Fragment>
                                  ) })}
                                  {"\n                  "}
                                </div>
                                {"\n                "}
                              </a>
                              </span></span>
                              {"\n              "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Plan Day 16"}
                            </span>
                            <span role="cell">{" (29 Nov) · "}</span>
                            <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                              {"Forecast Tue 1 Dec (+2 d)"}
                            </span>
                            <span role="cell">{" · Actual Day 10"}</span>
                          </div>
                          {"\n              "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-2) var(--sp-4)"}}>
                            {"\n                "}
                            {Arr(R(v," fresh ")).map((__it, __i) => { const v15 = { ...v, "f": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v15," f.k ")}
                                  {": "}
                                  <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v15," f.v ")}
                                  </span>
                                </span>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </section>
                      {"\n        "}
                    </div>
                    {"\n\n        "}
                    <section aria-label={"Event history"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Events (5)"}
                      </h2>
                      {"\n          "}
                      <div role={"table"} aria-label={"Event history table"} style={{"display":"flex","flexDirection":"column"}}>
                        {"\n            "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div role={"row"} style={{"display":"flex","gap":"var(--sp-4)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                              {"\n                "}
                              <span role={"cell"} style={{"flexShrink":"0","width":"22px","paddingTop":"var(--sp-1)","color":"var(--text-muted)","display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v13," e.icon ")} size={R(v13," sixteen ")} />
                                </span>
                              </span>
                              {"\n                "}
                              <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," e.date ")}
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-heading)"}}>
                                  {T(v13," e.what ")}
                                  <span style={{"fontWeight":"700"}}>
                                    {T(v13," e.k ")}
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                  {T(v13," e.proof ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </section>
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", M = "var(--text-muted)", head = "var(--text-heading)";
const st = this.props.state ?? "main";
const pct = (d) => (d * 5) + "%";
const bar = (s, e, bg) => ({ ml: ((s - 1) * 100 / 18).toFixed(2) + "%", w: ((e - s + 1) * 100 / 18).toFixed(2) + "%", bg });
const dates = ["20 Oct", "6 Nov", "8 Nov", "13 Nov", "1 Dec", "4 Dec", "18 Dec", "19 Dec", "19 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, A, N, N, N, A];
const stageDots = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 4, isDone = i < 4, c = inks[i];
  return {
    date: d, dateInk: i > 4 && !isEnd ? M : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"), dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%", fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : M, name: names[i],
    nameInk: isCur || isEnd ? head : M, note: isCur ? "Day 11/16" : ""
  };
});
const stages = [
  { name: "Site", edge: "transparent", icon: "check", iconInk: G, cK: "5/5 d limit", cInk: G, range: "20 Oct to 6 Nov", hasBar: true, win: pct(5), fill: pct(5), ink: G, hasExt: false, extW: "0", note: "TDD Part C 1 d; PM confirm 1 to 2 d; 4 d landlord wait apart." },
  { name: "Design", edge: "transparent", icon: "alarm-clock", iconInk: A, cK: "12/10 d limit", cInk: A, range: "27 Oct to 8 Nov", hasBar: true, win: pct(10), fill: pct(12), ink: A, hasExt: false, extW: "0", note: "Ends on RC accept; 2 of 3 d rework from 5 d buffer (3/5 d left)." },
  { name: "Step 2.G Review", edge: "transparent", icon: "check", iconInk: G, cK: "3/3 d limit", cInk: G, range: "8 Nov to 11 Nov", hasBar: true, win: pct(3), fill: pct(3), ink: G, hasExt: false, extW: "0", note: "Separate from Design dot; done 11 Nov = design ready." },
  { name: "Buy", edge: "transparent", icon: "check", iconInk: G, cK: "5/5 d limit", cInk: G, range: "9 Nov to 13 Nov", hasBar: true, win: pct(5), fill: pct(5), ink: G, hasExt: false, extW: "0", note: "Est 1 d, Capex 1 d, PO Excel upload 3 d & advances paid." },
  { name: "Build", edge: A, icon: "alarm-clock", iconInk: A, cK: "Day 11/16 (+2 d)", cInk: A, range: "14 Nov to 29 Nov", hasBar: true, win: pct(16), fill: pct(11), ink: A, hasExt: true, extW: pct(7), note: "Planned Day 16 Sun 29 Nov; forecast Tue 1 Dec (39 items)." },
  { name: "Go-live", edge: "transparent", icon: "clock", iconInk: M, cK: "Not started", cInk: M, range: "7 d snag + buffer", hasBar: false, win: "0", fill: "0", ink: G, hasExt: false, extW: "0", note: "Takeovers 2 d, walkthrough 2 d, snags 7 d, go-live 1 d." },
  { name: "Closure", edge: "transparent", icon: "clock", iconInk: M, cK: "Not started", cInk: M, range: "After go-live", hasBar: false, win: "0", fill: "0", ink: G, hasExt: false, extW: "0", note: "Bill 15 d, ratify 7 d, PM handover 7 d, City FM 3 d sign (no auto)." }
];
const events = [
  { icon: "camera", date: "Mon 23 Nov, 21:40 IST", what: "Vendor filed Day 10 work. Forecast: ", k: "Tue 1 Dec", proof: "6 stamped photos · 2 d behind plan" },
  { icon: "hard-hat", date: "Sat 14 Nov, 09:00 IST", what: "PM set Day 1 from Excel template; started ", k: "Day 1/16", proof: "Planned Day 16 Sun 29 Nov · 5 start gates met" },
  { icon: "shopping-cart", date: "Fri 13 Nov, 16:00 IST", what: "Item-wise PO Excels uploaded & advances ", k: "recorded paid", proof: "External POs proof · Finance tracker · clears Ch 4" },
  { icon: "ruler", date: "Sun 8 Nov, 18:00 IST", what: "Retail Coordinator accepted design in ", k: "12 d", proof: "2 d rework from 5 d buffer (3/5 d left)" },
  { icon: "badge-check", date: "Fri 6 Nov, 11:00 IST", what: "PM confirmed landlord handover; ", k: "4 rent-free d lost", proof: "Camera-first photos · wait tracked apart" }
];
const phases = [
  { name: "1. Mobilise", note: "Day 1 · 4 items · Done", noteInk: M, bars: [bar(1, 1, N), bar(1, 1, G), bar(1, 1, head)] },
  { name: "2. Civil & first fix", note: "D1 to 6 · 10 items · Done", noteInk: M, bars: [bar(1, 6, N), bar(1, 6, G), bar(1, 6, head)] },
  { name: "3. Ceiling & finishes", note: "D6 to 14 (+2 d) · 7 items", noteInk: A, bars: [bar(6, 12, N), bar(6, 14, A), bar(6, 11, head)] },
  { name: "4. Fixtures & branding", note: "D10 to 16 (+2 d) · 11 items", noteInk: A, bars: [bar(10, 14, N), bar(10, 16, A), bar(10, 11, head)] },
  { name: "5. Test, snag & handover", note: "D16 to 18 (+2 d) · 7 items", noteInk: A, bars: [bar(14, 16, N), bar(16, 18, A)] }
];
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const tiles = [
  { label: "43-day plan", value: "Day 28", sub: "Buffer 3/5 d", href: "#stage", ink: A, hasTip: false, ...cell(0) },
  { label: "Site to Retail", value: "Day 13", sub: "Of 30 d max", href: "#dpr", ink: head, hasTip: true, tipAbout: "30-day max clock", tipTitle: "30-day max clock", tipText: "Starts at the later of PM pack review done (11 Nov) and landlord handover (6 Nov); ends at Retail takeover.", ...cell(1) },
  { label: "Build", value: "Day 11/16", sub: "Forecast 1 Dec", href: "#dpr", ink: A, hasTip: false, ...cell(2) },
  { label: "Landlord wait", value: "4 d", sub: "Tracked apart", href: "#stage", ink: head, hasTip: true, tipAbout: "Landlord wait", tipTitle: "Rent-free wait apart", tipText: "Rent-free days lost waiting for landlord handover are tracked apart from the 43-day plan.", ...cell(3) }
];
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, fifteen: 16, chartH: 115,
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  stageDots, stages, events, tiles, phases,
  fresh: [
    { k: "Drawn", v: "24 Nov 10:40 IST" },
    { k: "Reports", v: "Through 23 Nov" },
    { k: "Unconfirmed", v: "1 d awaiting PM" },
    { k: "Template", v: "Excel v2 (39 items)" },
    { k: "Missed", v: "1 no reason" }
  ],
  bandSeries: [{ label: "Pace", colour: G }, { label: "Over", colour: A }],
  usedData: [{ label: "Site", value: 5, colour: G }, { label: "Design", value: 12, colour: A }, { label: "2.G", value: 3, colour: G }, { label: "Buy", value: 5, colour: G }, { label: "Build", value: 11, colour: A }],
  ruler: [
    { t: "Day 1", at: "0%", st: "font-weight: 400; color: var(--text-muted)" },
    { t: "Day 6", at: "27.78%", st: "transform: translateX(-50%); font-weight: 400; color: var(--text-muted)" },
    { t: "Day 11", at: "55.56%", st: "transform: translateX(-50%); font-weight: 700; color: var(--text-heading)" },
    { t: "Day 16", at: "83.33%", st: "transform: translateX(-50%); font-weight: 400; color: var(--text-muted)" }
  ],
  rules: [
    RL("Procurement & build gate", "External PO Excels upload in 3 d; advances pass to Finance tracker. Build starts after M2, handover, Design Pack, POs and advances."),
    RL("Thresholds, FM & calendar", "At risk 2 d before limit; PM load 6 sites; PH direction 1 d. City FM signs handover in 3 d (no auto transfer). Read only; calendar days IST.")
  ]
};
}
}

export default ProjectTimelineDesk
