// GENERATED from "specs/013-tvastra-reports/design/canvas/PhotoReviewDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "PhotoReviewDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, DataTable, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './PhotoReviewDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2180}

class PhotoReviewDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2180px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"today"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Daily photos"} subtitle={"PM · Bengaluru · Mon 23 Nov · Tue 24 Nov 2026, 10:40 IST"} />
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
                    <a href={"#assistant"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"message-circle"} size={R(v," sixteen ")} />
                      </span>
                      {"Ask Tvastar"}
                    </a>
                    {"\n          "}
                    <a href={"#profile"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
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
                  <a href={"ProjectTimelineDesk.dc.html"}>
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
                  <a href={"PhotoReviewDesk.dc.html"} className={"is-on"}>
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
                        {"Could not refresh daily photos. Last loaded reports stay below."}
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
                      {" Photos saved 10:40 IST. Browse only; review stays on Confirm daily updates."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No reports for this day yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"camera"} title={"No photos for this day"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Vendor photos appear here by store, day and activity."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"calendar"}>
                          {"Pick another day"}
                        </__DS.Button>
                      </span>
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
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Day"} defaultValue={"23 Nov 2026"} icon={"calendar"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"145px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Store"} options={R(v," storeOpts ")} defaultValue={R(v," storeDefault ")} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"130px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendors ")} defaultValue={"All"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open Confirm daily updates"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Browse only"} title={"Browse only; review elsewhere"} text={"Daily photos is browse only. Photo review, confirmation and request correction stay on Confirm daily updates with no photo grade added; only returned points go back."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"2 missed 22:00 IST."}
                    </span>
                    {" "}
                    <span style={{"fontWeight":"700"}}>
                      {"2 await PM"}
                    </span>
                    {" on Confirm daily updates (browse only)."}
                  </p>
                  {"\n\n      "}
                  {R(v," showSingle ") ? (<>
                    {"\n        "}
                    <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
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
                      <details className={"tv-fold"}>
                        {"\n            "}
                        <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"\n              "}
                          <span>
                            {"What the colours mean"}
                          </span>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                          {"\n            "}
                        </summary>
                        {"\n            "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                          {"\n              "}
                          <div style={{"position":"relative","width":"100%","height":"18px"}}>
                            {"\n                "}
                            <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                            {"\n                "}
                            <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                            {"\n                "}
                            <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                            {"\n                "}
                            <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                            {"\n                "}
                            <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {Tc(v,"Southgate 2: 4 rent-free days lost before handover; build ends 3 d after rent starts. Buffer 6 of 8 d left.")}
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"\n                "}
                            {Arr(R(v," legend ")).map((__it, __i) => { const v15 = { ...v, "k": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                  "}
                                <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                  <span style={S(Rs(v15,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                                  {T(v15," k.word ")}
                                </span>
                                {"\n                "}
                              </React.Fragment>
                            ) })}
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </details>
                      {"\n        "}
                    </section>
                    {"\n      "}
                  </>) : null}
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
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
                          <a href={"#records"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v11," f.icon ")} size={R(v11," twenty ")} />
                                </span>
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","whiteSpace":"nowrap"}}>
                                {T(v11," f.n ")}
                              </span>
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
                  <section aria-label={"No report by 22:00"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"No report by 22:00 (2)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"No report vendors"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.6fr) minmax(0, 1.2fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Store & vendor"}
                        </span>
                        <span role={"cell"}>
                          {"Late"}
                        </span>
                        <span role={"cell"}>
                          {"Stage"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," missing ")).map((__it, __i) => { const v12 = { ...v, "m": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.2fr) minmax(0, 1.6fr) minmax(0, 1.2fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"color":"var(--text-danger)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={"alarm-clock"} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," m.store ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," m.vendor ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                                {T(v12," m.late ")}
                              </span>
                              {" · 0 photos"}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              {Arr(R(v12," m.dots ")).map((__it, __i) => { const v16 = { ...v12, "d": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  <span style={S(Rs(v16,["flex-shrink: 0; width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," d.fill ","; border: 1.5px solid "," d.ink ","; outline: "," d.halo ","; outline-offset: 1.5px"]))} />
                                </React.Fragment>
                              ) })}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","paddingLeft":"var(--sp-2)"}}>
                                {T(v12," m.stage ")}
                              </span>
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," m.overInk ",""]))}>
                                {T(v12," m.over ")}
                              </span>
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
                  <section id={"records"} aria-label={"All 7 stores"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"All 7 stores"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Stage dots"} title={"Stage dots"} text={"Dots run Site, Design, Buy, Build, Go-live, Closure, Live; ring marks current stage. Green on pace, amber up to 2 d over, red past max."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"All 7 stores table"}>
                      {"\n          "}
                      <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                        <__DS.DataTable columns={R(v," cols ")} rows={R(v," rows ")} />
                      </span></span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Photos by store"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Photos by store (5)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Photo tiles"} title={"Stamped photo tiles"} text={"Each tile carries camera-stamped date, IST time, site location, taker, linked activity and quality check. Activities reported with no photo are flagged inline."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Store photo grid"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-6) var(--sp-5)"}}>
                      {"\n          "}
                      {Arr(R(v," tiles ")).map((__it, __i) => { const v12 = { ...v, "t": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              <span style={{"flexGrow":"1","fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," t.store ")}
                              </span>
                              {"\n                "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={R(v12," t.tone ")} dot={R(v12," yes ")}>
                                  {T(v12," t.status ")}
                                </__DS.Badge>
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," t.vendor ")}
                              {" · "}
                              {T(v12," t.received ")}
                              {" · "}
                              {T(v12," t.place ")}
                              {" site · "}
                              {T(v12," t.checks ")}
                            </span>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                              {"\n                "}
                              {Arr(R(v12," t.photos ")).map((__it, __i) => { const v16 = { ...v12, "p": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  {"\n                  "}
                                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                    {"\n                    "}
                                    <span style={{"aspectRatio":"4 / 3","display":"flex","alignItems":"center","justifyContent":"center","boxSizing":"border-box","border":"1px solid var(--border-default)","background":"var(--surface-inset)","color":"var(--text-faint)"}}>
                                      <span className="sc-host-x" style={{ display: "contents" }}>
                                        <__DS.Icon name={"camera"} size={R(v16," twenty ")} />
                                      </span>
                                    </span>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                      {T(v16," p.act ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                      {T(v16," p.time ")}
                                      {" · "}
                                      {T(v16," p.who ")}
                                    </span>
                                    {"\n                    "}
                                    <span style={S(Rs(v16,["font-size: var(--ft-3); color: "," p.chkInk ",""]))}>
                                      {T(v16," p.chkText ")}
                                    </span>
                                    {"\n                  "}
                                  </div>
                                  {"\n                "}
                                </React.Fragment>
                              ) })}
                              {"\n              "}
                            </div>
                            {"\n              "}
                            {R(v12," t.hasMissingPhoto ") ? (<>
                              {"\n                "}
                              <div role={"cell"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-2)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                                {"\n                  "}
                                <span style={{"flexShrink":"0","color":"var(--text-accent)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"triangle-alert"} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," t.missingPhoto ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n              "}
                            </>) : null}
                            {"\n              "}
                            {R(v12," t.hasNote ") ? (<>
                              {"\n                "}
                              <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {"Returned: "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," t.point ")}
                                </span>
                                {" (PM: "}
                                {T(v12," t.fix ")}
                                {")"}
                              </span>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)";
const ink = { g: G, a: A, r: R, n: N };
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const sNames = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const sInks = [A, G, A, G, A, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 4, isDone = i < 4, c = sInks[i];
  return {
    date: d, dateInk: i > 4 && !isEnd ? "var(--text-muted)" : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"), dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%", fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : "var(--text-muted)", name: sNames[i],
    nameInk: isCur || isEnd ? head : "var(--text-muted)", note: isCur ? "Day 11 of 16" : ""
  };
});
const dots = (codes, cur) => codes.split("").map((c, i) => ({ ink: ink[c], fill: c === "n" ? "transparent" : ink[c], halo: i === cur ? "1.5px solid " + ink[c] : "0" }));
const stageName = ["Site", "Design", "Buy", "Build", "Open", "Close", "Live"];
const mk = (codes, cur, over) => ({ dots: dots(codes, cur), stage: stageName[cur], over, overInk: over ? (codes[cur] === "r" ? R : A) : head });
const missing = [
  Object.assign({ store: "Westside 4", vendor: "Civil vendor", late: "12 h 40 m late" }, mk("gggrnnn", 3, "+3 d")),
  Object.assign({ store: "Greenwood 6", vendor: "Electrical vendor", late: "12 h 40 m late" }, mk("ggggnnn", 3, ""))
];
const photo = (act, time, who, chk) => ({ act, time: time + " IST", who, chkText: chk ? "QC linked" : "No QC", chkInk: chk ? "var(--text-body)" : head });
const tiles = [
  { store: "Midtown 3", tone: "assigned", status: "Awaiting PM", vendor: "Interior vendor", received: "21:14 IST", place: "Midtown 3", checks: "2/2 QC", hasNote: false, hasMissingPhoto: false, missingPhoto: "", point: "", fix: "", photos: [photo("Ceiling grid", "16:05", "Supervisor", 1), photo("Plaster & tiles", "17:30", "Supervisor", 1)] },
  { store: "Southgate 2", tone: "assigned", status: "Awaiting PM", vendor: "Civil vendor", received: "19:55 IST", place: "Southgate 2", checks: "2/3 QC", hasNote: false, hasMissingPhoto: true, missingPhoto: "Reported without photo: Floor primer (0 photos)", point: "", fix: "", photos: [photo("Plumbing", "14:10", "Supervisor", 1), photo("Paint", "15:40", "Supervisor", 0), photo("Fixtures", "17:05", "Supervisor", 1)] },
  { store: "Oakridge 5", tone: "neutral", status: "Returned", vendor: "Civil vendor", received: "20:40 IST", place: "Oakridge 5", checks: "1/2 QC", hasNote: true, hasMissingPhoto: false, missingPhoto: "", fix: "Crew came late", point: "Add floor photo", photos: [photo("Partition", "15:20", "Supervisor", 1), photo("Conduit", "16:45", "PM", 0)] },
  { store: "Parkside 2", tone: "success", status: "Confirmed", vendor: "Electrical vendor", received: "18:30 IST", place: "Parkside 2", checks: "2/2 QC", hasNote: false, hasMissingPhoto: false, missingPhoto: "", point: "", fix: "", photos: [photo("Wiring", "12:15", "Supervisor", 1), photo("Lights", "16:50", "Supervisor", 1)] },
  { store: "Northwood 1", tone: "success", status: "Confirmed", vendor: "Interior vendor", received: "17:45 IST", place: "Northwood 1", checks: "2/2 QC", hasNote: false, hasMissingPhoto: false, missingPhoto: "", point: "", fix: "", photos: [photo("Counter", "11:30", "Supervisor", 1), photo("Shelving", "15:00", "Supervisor", 1)] }
];
const W = typeof window === "undefined" ? {} : window, NS = W.NorthstarOpsDesignSystem_7cbced, R_ = W.React;
const B = NS ? NS.Badge : null, I = NS ? NS.Icon : null;
const h = R_ ? R_.createElement : () => null;
const storeCell = (v, row) => h("span", { style: { display: "flex", alignItems: "flex-start", gap: "var(--sp-3)" } },
  row.late && I ? h("span", { style: { color: "var(--text-danger)", display: "inline-flex", paddingTop: "var(--sp-1)" } }, h(I, { name: "alarm-clock", size: 16 })) : null,
  h("span", { style: { display: "flex", flexDirection: "column", gap: "var(--sp-1)" } }, h("span", { style: { fontWeight: 700, color: "var(--text-heading)" } }, row.store), h("span", { style: { color: "var(--text-muted)" } }, row.vendor)));
const stageCell = (v, row) => h("span", { style: { display: "flex", alignItems: "center", gap: "var(--sp-2)" } },
  row.dots.map((d, i) => h("span", { key: i, style: { flexShrink: 0, width: "8px", height: "8px", boxSizing: "border-box", borderRadius: "50%", background: d.fill, border: "1.5px solid " + d.ink, outline: d.halo, outlineOffset: "1.5px" } })),
  h("span", { style: { fontWeight: 700, color: "var(--text-heading)", paddingLeft: "var(--sp-2)", whiteSpace: "nowrap" } }, row.stage + (row.over ? " " + row.over : "")));
const missCell = (v) => h("span", { style: { fontWeight: v === "0" ? 400 : 700, color: v === "0" ? "var(--text-muted)" : "var(--text-accent)" } }, v);
const cols = [
  { key: "store", label: "Store & vendor", min: 150, render: storeCell },
  { key: "status", label: "Status", min: 140, render: (v, row) => (B ? h(B, { tone: row.tone, dot: true }, v) : v) },
  { key: "filed", label: "Photos", min: 52, align: "right" },
  { key: "noPhoto", label: "No photo", min: 76, align: "right", render: missCell },
  { key: "checks", label: "QC linked", min: 72, align: "right" },
  { key: "received", label: "Time", unit: "IST", min: 64, align: "right" },
  { key: "stage", label: "Stage", min: 185, render: stageCell },
  { key: "holds", label: "Held by", min: 72 }
];
const sg = { w: ["gggrnnn", 3, "+3 d"], j: ["ggggnnn", 3, ""], i: ["gggannn", 3, "+1 d"], h: ["ggggnnn", 3, ""], k: ["gggrnnn", 3, "+4 d"], p: ["ggggnnn", 3, ""], m: ["gggannn", 3, "+1 d"] };
const row = (o, key) => { const m = mk.apply(null, sg[key]); return Object.assign(o, { dots: m.dots, stage: m.stage, over: m.over }); };
const rows = [
  row({ store: "Westside 4", vendor: "Civil vendor", status: "No report", tone: "danger", received: "None", late: true, filed: "0", noPhoto: "0", checks: "0", holds: "Vendor" }, "w"),
  row({ store: "Greenwood 6", vendor: "Electrical vendor", status: "No report", tone: "danger", received: "None", late: true, filed: "0", noPhoto: "0", checks: "0", holds: "Vendor" }, "j"),
  row({ store: "Midtown 3", vendor: "Interior vendor", status: "Awaiting PM", tone: "assigned", received: "21:14", filed: "2", noPhoto: "0", checks: "2", holds: "PM" }, "i"),
  row({ store: "Southgate 2", vendor: "Civil vendor", status: "Awaiting PM", tone: "assigned", received: "19:55", filed: "3", noPhoto: "1", checks: "2", holds: "PM" }, "h"),
  row({ store: "Oakridge 5", vendor: "Civil vendor", status: "Returned", tone: "neutral", received: "20:40", filed: "2", noPhoto: "0", checks: "1", holds: "Vendor" }, "k"),
  row({ store: "Parkside 2", vendor: "Electrical vendor", status: "Confirmed", tone: "success", received: "18:30", filed: "2", noPhoto: "0", checks: "2", holds: "PM" }, "p"),
  row({ store: "Northwood 1", vendor: "Interior vendor", status: "Confirmed", tone: "success", received: "17:45", filed: "2", noPhoto: "0", checks: "2", holds: "PM" }, "m")
];
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showSingle: st === "single", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  railGroups: [
    { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" }, { id: "today", label: "Today", icon: "hard-hat" } ] },
    { label: "Views", items: [ { id: "procurement", label: "Procurement", icon: "shopping-cart" }, { id: "fm", label: "FM", icon: "wrench" }, { id: "insights", label: "Insights", icon: "gauge" } ] },
    { label: "Admin", items: [ { id: "settings", label: "Settings", icon: "settings" } ] }
  ],
  storeOpts: ["All stores", "Westside 4", "Midtown 3", "Southgate 2", "Oakridge 5", "Parkside 2", "Northwood 1", "Greenwood 6"],
  storeDefault: st === "single" ? "Southgate 2" : "All stores",
  vendors: ["All", "Civil vendor", "Electrical vendor", "Interior vendor"],
  figures: [
    { label: "No report", icon: "alarm-clock", n: "2", sub: "Missed 22:00", ink: R, hasTip: true, tipAbout: "No report", tipTitle: "22:00 IST cut-off", tipText: "Vendors file daily updates with stamped photos before 22:00 IST. Three consecutive misses trigger a repeated-miss flag.", ...cell(0) },
    { label: "Awaiting PM", icon: "hourglass", n: "2", sub: "Due 12:00 IST", ink: A, hasTip: true, tipAbout: "Awaiting PM", tipTitle: "12:00 IST review", tipText: "PM confirms each daily update before 12:00 IST the next day. Work counts as done only after PM confirmation.", ...cell(1) },
    { label: "No photo", icon: "triangle-alert", n: "1", sub: "Southgate 2", ink: A, hasTip: true, tipAbout: "Activities without photo", tipTitle: "Missing photo flag", tipText: "Flags any daily update activity reported without a camera-stamped photo.", ...cell(2) },
    { label: "Returned", icon: "undo-2", n: "1", sub: "Oakridge 5", ink: A, hasTip: false, ...cell(3) },
    { label: "Confirmed", icon: "camera", n: "2", sub: "Of 7 stores", ink: G, hasTip: false, ...cell(4) }
  ],
  missing, tiles, cols, rows,
  rules: [
    RL("Camera first & SDR", "Strict camera first on quality checks, Admin and Retail takeovers, walkthrough, landlord handover confirm and FM 30-day visits. SDR remains file upload and RFIs only."),
    RL("Revisions & schedule", "Original deadline stands on returns; 2 revisions escalate to Project Head. Gantt and end date update as reports arrive. Reads Construction schedule template; calendar days in IST.")
  ]
};
}
}

export default PhotoReviewDesk
