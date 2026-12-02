// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4ScheduleDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4ScheduleDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch4ScheduleDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2192}

class Ch4ScheduleDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2192px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"board"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Construction schedule"} subtitle={Tc(v,"PM · Southgate 2, Bengaluru · Tue 24 Nov 2026, 10:40 IST")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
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
                {R(v," showAlert ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Schedule change was not saved or Excel template could not be read. Inputs are kept on this device."}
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
                      {" Showing schedule saved 10:40 IST. Decisions need a connection."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={S(Rs(v,["font-weight: 700; color: "," leadInk ",""]))}>
                    {T(v," leadBold ")}
                  </span>
                  {" "}
                  {T(v," leadRest ")}
                </p>
                {"\n\n      "}
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n          "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                            {T(v11," s.date ")}
                          </span>
                          {"\n              "}
                          <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                            {"\n                "}
                            <span style={S(Rs(v11,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                            {T(v11," s.name ")}
                          </span>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                            {T(v11," s.note ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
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
                          {" 4 days gone before handover; projected end Tue 1 Dec."}
                        </span>
                        {"\n              "}
                        <span style={{"color":"var(--text-muted)"}}>
                          {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Ch 3 closed 13 Nov"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"\n              "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span>
                          {"Line: "}
                          <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                            {"past usual, within max"}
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
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"calendar"} title={"No schedule yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Set Day 1 once all 5 entry conditions clear (agreement, Design Pack & GFC, handover, Ch 3 POs and advances)."}
                      </p>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Builds the 16-calendar-day schedule (39 activities, 5 phases) from the uploaded Excel template and opens Stage 1 (Day 1)."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} icon={"calendar"}>
                          {"Set Day 1"}
                        </__DS.Button>
                      </span>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showMain ") ? (<>
                  {"\n\n        "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n          "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div style={S(Rs(v11,["padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," f.rule ","; padding-left: "," f.pad ",""]))}>
                          {"\n              "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," f.label ")}
                            </span>
                            {"\n                "}
                            {R(v11," f.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," f.tipAbout ")} title={R(v11," f.tipTitle ")} text={R(v11," f.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <a href={R(v11," f.href ")} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n                "}
                            <span style={S(Rs(v11,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," f.ink ","; white-space: nowrap"]))}>
                              {T(v11," f.n ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," f.sub ")}
                            </span>
                            {"\n              "}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n          "}
                    <a href={"Ch4ConfirmUpdatesDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"Review daily updates (3)"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n          "}
                    <a href={"Ch4TodayDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Today"}
                    </a>
                    {"\n          "}
                    <a href={"Ch4DprDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"DPR"}
                    </a>
                    {"\n          "}
                    <a href={"Ch4DelayDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Delays"}
                    </a>
                    {"\n          "}
                    <a href={"Ch4PointsDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Vendor points"}
                    </a>
                    {"\n          "}
                    <a href={"ProjectTimelineDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0","marginLeft":"auto"}}>
                      {"Project timeline"}
                    </a>
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <section aria-label={"Schedule by phase"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Schedule by phase"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Freshness and slip"} title={"Slip and forecast"} text={"Slip compares latest worked activity with planned completion in calendar days; planned baseline stays fixed. Unfit recovery stays with Project Head and VP of Projects."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Gantt phase table"} style={{"display":"flex","flexDirection":"column","border":"1px solid var(--border-subtle)","padding":"var(--sp-4)"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"226px minmax(0, 1fr) 260px","gap":"var(--sp-5)","paddingBottom":"var(--sp-3)","alignItems":"center"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Phase"}
                        </span>
                        {"\n              "}
                        <div role={"cell"} style={{"position":"relative","height":"18px"}}>
                          {"\n                "}
                          {Arr(R(v," ticks ")).map((__it, __i) => { const v14 = { ...v, "t": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              <span style={S(Rs(v14,["position: absolute; left: "," t.at ","; font-size: var(--ft-3); line-height: 1.272; font-weight: 600; color: var(--text-muted); white-space: nowrap"]))}>
                                {T(v14," t.d ")}
                              </span>
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Planned / Expected / Actual"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," phases ")).map((__it, __i) => { const v12 = { ...v, "ph": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"226px minmax(0, 1fr) 260px","gap":"var(--sp-5)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n                "}
                            <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," ph.name ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," ph.note ")}
                              </span>
                            </span>
                            {"\n                "}
                            <div role={"cell"} style={{"position":"relative","display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-1) 0"}}>
                              {"\n                  "}
                              <span style={{"position":"absolute","top":"0","bottom":"0","left":"55.56%","width":"1.5px","background":"var(--text-heading)"}} />
                              {"\n                  "}
                              {Arr(R(v12," ph.bars ")).map((__it, __i) => { const v16 = { ...v12, "b": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  <span style={S(Rs(v16,["display: block; height: 8px; margin-left: "," b.ml ","; width: "," b.w ","; background: "," b.bg ",""]))} />
                                </React.Fragment>
                              ) })}
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","fontSize":"var(--ft-3)","lineHeight":"1.272"}}>
                              {"\n                  "}
                              {Arr(R(v12," ph.lines ")).map((__it, __i) => { const v16 = { ...v12, "l": __it, $index: __i }; return (
                                <React.Fragment key={__i}>
                                  {"\n                    "}
                                  <span style={{"display":"flex","gap":"var(--sp-3)"}}>
                                    <span style={{"width":"68px","flexShrink":"0","color":"var(--text-muted)"}}>
                                      {T(v16," l.k ")}
                                    </span>
                                    <span style={{"color":"var(--text-body)"}}>
                                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                        {T(v16," l.v ")}
                                      </span>
                                      <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                                        {T(v16," l.late ")}
                                      </span>
                                    </span>
                                  </span>
                                  {"\n                  "}
                                </React.Fragment>
                              ) })}
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-5)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Drawn 10:40 IST"}
                        </span>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Reports 24 Nov"}
                        </span>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Unconfirmed 1 d"}
                        </span>
                        {"\n              "}
                        <span role={"cell"}>
                          {"Excel template v2"}
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-danger)","fontWeight":"700"}}>
                          {"1 unapproved miss"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"What moves handover"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Moves handover (3)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"What moves handover"} title={"Handover dependencies"} text={"Activities linked to Day 16 handover by dependency, with days of slack left before handover moves."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Handover movers table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) 120px 120px 140px 150px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Activity"}
                        </span>
                        <span role={"cell"}>
                          {"Planned"}
                        </span>
                        <span role={"cell"}>
                          {"Expected"}
                        </span>
                        <span role={"cell"}>
                          {"Slack"}
                        </span>
                        <span role={"cell"}>
                          {"Held by"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," movers ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Ch4DprDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) 120px 120px 140px 150px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," r.act ")}
                            </span>
                            {"\n                "}
                            <span>
                              {T(v12," r.planned ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," r.forecast ")}
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-weight: 700; color: "," r.slackInk ",""]))}>
                              {T(v12," r.slack ")}
                            </span>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," r.holder ")}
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
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Quality stages"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Hold points (5) & 4.L"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Quality hold points"} title={"Hold points & Day 16 sign-off"} text={"Five quality hold points sit on Days 1, 6, 12, 14 and 16. After Stage 5 Handover is signed on Day 16, PM sign-off (4.L) closes Chapter 4 and opens Chapter 5."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Quality stages table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) minmax(0, 1.2fr) minmax(0, 1.4fr) 76px 110px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Stage"}
                        </span>
                        <span role={"cell"}>
                          {"State"}
                        </span>
                        <span role={"cell"}>
                          {"Proof"}
                        </span>
                        <span role={"cell"}>
                          {"Day"}
                        </span>
                        <span role={"cell"}>
                          {"Date"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," qStages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Ch4QualityDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.8fr) minmax(0, 1.2fr) minmax(0, 1.4fr) 76px 110px","gap":"var(--sp-4)","alignItems":"center","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)","fontSize":"var(--ft-3)"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["color: "," s.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.name ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.state ")}
                            </span>
                            {"\n                "}
                            <span style={{"color":"var(--text-muted)"}}>
                              {T(v12," s.proof ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," s.d ")}
                            </span>
                            {"\n                "}
                            <span>
                              {T(v12," s.date ")}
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
                  </section>
                  {"\n\n        "}
                  <section aria-label={"Three-miss flag"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Three-miss flag (1)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Three-miss flag"} title={"Inspect in place, record fix"} text={"Three consecutive misses alert PM, Project Head, Procurement Head and CPO. Procurement Head inspects source misses, evidence and delay decisions here, then opens Procurement view or Vendor and agency view to record fix."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Three-miss flag table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.5fr) minmax(0, 1.2fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Vendor & misses"}
                        </span>
                        <span role={"cell"}>
                          {"Evidence & delay decision"}
                        </span>
                        <span role={"cell"}>
                          {"Record cause, owner & fix-by date"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px minmax(0, 1.3fr) minmax(0, 1.5fr) minmax(0, 1.2fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","fontSize":"var(--ft-3)"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-danger)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Main contractor"}
                          </span>
                          <span style={{"color":"var(--text-danger)","fontWeight":"700"}}>
                            {"3 consecutive misses (21 to 23 Nov)"}
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"color":"var(--text-body)"}}>
                          {"6 stamped photos · 1 delay unapproved (PM holds)"}
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"display":"flex","flexDirection":"column","fontWeight":"600"}}>
                          {"\n                "}
                          <a href={"ViewProcurementDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                            {"Procurement view"}
                          </a>
                          {"\n                "}
                          <a href={"ViewVendorAgencyDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","textDecoration":"none","borderBottom":"0"}}>
                            {"Vendor and agency view"}
                          </a>
                          {"\n              "}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"History & start conditions (5/5)"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) minmax(0, 1fr)","gap":"var(--sp-6)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"What happened"}
                          </span>
                          {"\n                "}
                          {Arr(R(v," events ")).map((__it, __i) => { const v14 = { ...v, "e": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," e.when ")}
                                </span>
                                {"\n                    "}
                                <span style={{"color":"var(--text-body)"}}>
                                  {T(v14," e.what ")}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Start conditions (5 of 5 met)"}
                          </span>
                          {"\n                "}
                          {Arr(R(v," conditions ")).map((__it, __i) => { const v14 = { ...v, "c": __it, $index: __i }; return (
                            <React.Fragment key={__i}>
                              {"\n                  "}
                              <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                                {"\n                    "}
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v14," c.what ")}
                                </span>
                                {"\n                    "}
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v14," c.who ")}
                                </span>
                                {"\n                  "}
                              </div>
                              {"\n                "}
                            </React.Fragment>
                          ) })}
                          {"\n              "}
                        </div>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Request design change"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"260px minmax(0, 1fr) auto","gap":"var(--sp-4)","alignItems":"end","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Select label={"Activity"} options={R(v," activityOptions ")} />
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Input label={"What should change"} placeholder={"Describe change for deviation record"} />
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"}>
                            {"Send request"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                          {"Rules"}
                        </span>
                        {"\n              "}
                        <span style={{"marginLeft":"auto","display":"inline-flex","color":"var(--text-muted)"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n            "}
                      </summary>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4) var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n              "}
                        {Arr(R(v," rules ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                                {T(v13," r.k ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                                {T(v13," r.v ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n        "}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const dates = ["20 Oct", "6 Nov", "8 Nov", "13 Nov", "1 Dec", "4 Dec", "18 Dec", "19 Dec", "19 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, A, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 4;
  const isDone = i > 0 && i < 4;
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
    note: (isCur && st !== "empty") ? "Day 11/16" : ""
  };
});
const bar = (s, e, bg) => ({ ml: ((s - 1) * 100 / 18) + "%", w: ((e - s + 1) * 100 / 18) + "%", bg });
const pl = "var(--border-strong)", fc = G, fa = "var(--accent)", ac = head;
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  leadBold: st === "empty" ? "No schedule yet." : "Handover Tue 1 Dec (2 days late).",
  leadRest: st === "empty" ? "Set Day 1 once Ch 3 POs and advances are in place." : "Review 3 updates first.",
  leadInk: st === "empty" ? head : R,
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
  figures: [
    { label: "Handover", n: "+2 d", sub: "Tue 1 Dec (plan Day 16)", ink: R, hasTip: false, tipAbout: "", tipTitle: "", tipText: "", href: "Ch4DprDesk.dc.html", rule: "0", pad: "0" },
    { label: "Build day", n: "11 of 16", sub: "Started Sat 14 Nov", ink: head, hasTip: true, tipAbout: "Build plan and template", tipTitle: "16-day schedule (Excel)", tipText: "Set Day 1 builds 39 activities in 5 phases (Days 1 to 16) from the uploaded Excel template once all 5 entry conditions clear. Day 1 edits close on report 1.", href: "Ch4DprDesk.dc.html", rule: line, pad },
    { label: "Confirmed", n: "22 / 39", sub: "26 reported done", ink: head, hasTip: true, tipAbout: "Reported vs confirmed", tipTitle: "Auto-updated Gantt", tipText: "Daily reports update the Gantt and expected completion immediately on receipt. Reported Done counts only after PM confirmation; baseline planned dates stay fixed.", href: "Ch4DprDesk.dc.html", rule: line, pad },
    { label: "Hold points", n: "2 of 5", sub: "Stage 3 due Day 12", ink: A, hasTip: false, tipAbout: "", tipTitle: "", tipText: "", href: "Ch4QualityDesk.dc.html", rule: line, pad }
  ],
  ticks: [1, 4, 8, 11, 16].map((d) => ({ d: "Day " + d, at: ((d - 1) * 100 / 18) + "%" })),
  phases: [
    { name: "1. Mobilise", note: "Day 1 · 4 items", bars: [bar(1, 1, pl), bar(1, 1, fc), bar(1, 1, ac)], lines: [ { k: "Planned", v: "Day 1 (14 Nov)", late: "" }, { k: "Expected", v: "Day 1", late: "" }, { k: "Actual", v: "Done", late: "" } ] },
    { name: "2. Civil & first fix", note: "Days 1 to 6 · 10 items", bars: [bar(1, 6, pl), bar(1, 6, fc), bar(1, 6, ac)], lines: [ { k: "Planned", v: "Days 1 to 6 (19 Nov)", late: "" }, { k: "Expected", v: "Days 1 to 6", late: "" }, { k: "Actual", v: "Done", late: "" } ] },
    { name: "3. Ceiling & finishes", note: "Days 6 to 12 · 7 items", bars: [bar(6, 12, pl), bar(6, 14, fa), bar(6, 11, ac)], lines: [ { k: "Planned", v: "Days 6 to 12 (25 Nov)", late: "" }, { k: "Expected", v: "Days 6 to 14 ", late: "(+2 d)" }, { k: "Actual", v: "Day 11 in progress", late: "" } ] },
    { name: "4. Fixtures & branding", note: "Days 10 to 14 · 11 items", bars: [bar(10, 14, pl), bar(10, 16, fa), bar(10, 11, ac)], lines: [ { k: "Planned", v: "Days 10 to 14 (27 Nov)", late: "" }, { k: "Expected", v: "Days 10 to 16 ", late: "(+2 d)" }, { k: "Actual", v: "Day 11 in progress", late: "" } ] },
    { name: "5. Test, snag & handover", note: "Days 14 to 16 · 7 items", bars: [bar(14, 16, pl), bar(16, 18, fa)], lines: [ { k: "Planned", v: "Days 14 to 16 (29 Nov)", late: "" }, { k: "Expected", v: "Days 16 to 18 ", late: "(+2 d)" }, { k: "Actual", v: "Not yet", late: "" } ] }
  ],
  movers: [
    { icon: "alarm-clock", ink: R, act: "Vinyl flooring and skirting", planned: "Tue 24 Nov", forecast: "Thu 26 Nov", slack: "0 d slack", slackInk: R, holder: "Main contractor" },
    { icon: "clock", ink: muted, act: "Doors, glass partitions & door", planned: "Wed 25 Nov", forecast: "Fri 27 Nov", slack: "1 d slack", slackInk: head, holder: "Main contractor" },
    { icon: "clock", ink: muted, act: "Final paint and wallpaper", planned: "Thu 26 Nov", forecast: "Sat 28 Nov", slack: "2 d slack", slackInk: head, holder: "Main contractor" }
  ],
  qStages: [
    { icon: "check", ink: G, name: "1 Site start", state: "Signed", proof: "PM, Sat 14 Nov, 17:20", d: "Day 1", date: "Sat 14 Nov" },
    { icon: "check", ink: G, name: "2 First fix (hold)", state: "Signed", proof: "PM, Tue 17 Nov, 17:45", d: "Day 6", date: "Tue 17 Nov" },
    { icon: "sun", ink: A, name: "3 Finishes vs 3D (hold)", state: "Due today (2 warn)", proof: "Checks open", d: "Day 12", date: "Tue 24 Nov" },
    { icon: "clock", ink: muted, name: "4 Services & testing (hold)", state: "Not started", proof: "Joint snag walk", d: "Day 14", date: "Fri 27 Nov" },
    { icon: "clock", ink: muted, name: "5 Handover (hold)", state: "Not started", proof: "PM & contractor", d: "Day 16", date: "Sun 29 Nov" },
    { icon: "badge-check", ink: muted, name: "PM sign-off (4.L)", state: "Locked", proof: "Sign Stage 5 & close Ch 4", d: "Day 16", date: "Sun 29 Nov" }
  ],
  events: [
    { when: "Sat 14 Nov, 09:00 IST", what: "PM set Day 1 after Ch 3 POs and advances cleared. Built 16-day schedule (39 activities, 5 phases) and opened Stage 1." },
    { when: "Tue 17 Nov, 17:45 IST", what: "PM signed Stage 2 first fix (Day 6 hold point, all checks passed)." },
    { when: "Mon 23 Nov, 20:15 IST", what: "Vendor reported vinyl flooring late (6 photos)." },
    { when: "Tue 24 Nov, 10:05 IST", what: "Expected handover moved to Tue 1 Dec (3 updates wait)." }
  ],
  conditions: [
    { what: "Agreement signed", who: "Hunting, Thu 29 Oct · Signed agreement" },
    { what: "Design Pack & GFC accepted", who: "PM, Sun 8 Nov · Pack v2 & GFC" },
    { what: "Landlord handover confirmed", who: "PM on site, Thu 6 Nov · Handover photo" },
    { what: "Ch 3 POs uploaded", who: "Procurement, Wed 11 Nov · Item-wise PO Excel" },
    { what: "Ch 3 advances paid", who: "Finance tracker, Fri 13 Nov · Payment status" }
  ],
  activityOptions: ["Vinyl flooring and skirting", "Doors, glass partitions and glass door", "Final coat of paint and wallpaper"],
  rules: [
    RL("Start gate (5 conditions)", "Starts only after agreement, site handover, Design Pack and GFC, Ch 3 POs uploaded and advances paid; unmet conditions name who holds each."),
    RL("Template check & calendar", "Missing or invalid uploaded Excel template blocks creation; activity and phase counts are template content, not fixed validation limits. Calendar days in IST, no holiday list."),
    RL("After Day 16 & visibility", "Daily reporting continues after Day 16 while unfinished; completed PM desk work needs no repeat. Vendors see only their own work, never budget or other vendors' amounts."),
    RL("Design changes & blockers", "Anyone may request a design change (Retail Coordinator decides design; Project Head confirms cost/days). Both heads decide hard blockers Days 1 to 16.")
  ]
};
}
}

export default Ch4ScheduleDesk
