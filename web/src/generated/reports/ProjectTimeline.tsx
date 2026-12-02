// GENERATED from "specs/013-tvastra-reports/design/canvas/ProjectTimeline.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "ProjectTimeline"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './ProjectTimeline.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1440}

class ProjectTimeline extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1440px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-3) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <a href={"Store.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","alignSelf":"flex-start","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                <span>
                  {Tc(v,"Southgate 2")}
                </span>
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Project timeline"}
                </h1>
                {"\n      "}
                {R(v," showMain ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Build Day 11/16 (+2 d)."}
                    </span>
                    {" Check delays."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No stage has started yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Could not refresh timeline. Last saved view stays below."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} icon={"refresh-cw"}>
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
                    {" Saved Tue 24 Nov, 10:40 IST. Read only."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"history"} title={"No stage has started"}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"The timeline fills in as each stage starts."}
                    </p>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n\n    "}
                <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n        "}
                    {Arr(R(v," stageDots ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                            {T(v11," s.date ")}
                          </span>
                          {"\n            "}
                          <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                            {"\n              "}
                            <span style={S(Rs(v11,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                            {"\n              "}
                            <span style={S(Rs(v11,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                            {T(v11," s.name ")}
                          </span>
                          {"\n            "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                            {T(v11," s.note ")}
                          </span>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <details className={"tv-fold"}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"What the colours mean"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <div style={{"position":"relative","width":"100%","height":"18px"}}>
                        {"\n            "}
                        <span style={{"position":"absolute","left":"0","right":"0","top":"8px","height":"2px","background":"var(--border-subtle)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"12.5%","width":"37.5%","top":"5px","height":"8px","borderRadius":"var(--r-pill)","background":"var(--border-strong)","opacity":"0.75"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"12.5%","width":"4.2%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"16.7%","top":"1px","width":"2px","height":"16px","background":"var(--text-heading)"}} />
                        {"\n            "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Rent-free loss: 4 d gone before handover; projected build end Tue 1 Dec (rent starts 2 Dec). Landlord wait sits apart."}
                      </span>
                      {"\n          "}
                      <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"\n            "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </details>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div role={"group"} aria-label={"Store clocks"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) var(--sp-3) var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"43-day plan"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"43-day plan"} title={"43-day store plan"} text={"10 d design, 5 d buy, 16 d build, 7 d snag, 5 d buffer. Design rework draws up to 3 d from buffer (3 of 5 d left); landlord wait sits apart."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-accent)"}}>
                      {"Day 28"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"Buffer 3/5 d"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n      "}
                  <div style={{"padding":"var(--sp-3) 0 var(--sp-3) var(--sp-3)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Site to Retail"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"30-day max clock"} title={"30-day max clock"} text={"Starts at the later of PM pack review done (11 Nov) and landlord handover (6 Nov); ends at Retail takeover."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {"Day 13"}
                    </span>
                    {"\n        "}
                    <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"Of 30 d max"}
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <a href={"Ch4Delay.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"View delays"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n      "}
                  <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <a href={"Ch4Schedule.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"calendar"} block={R(v," yes ")}>
                          {"16-day schedule"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n        "}
                    <a href={"Ch4Dpr.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"history"} block={R(v," yes ")}>
                          {"Records"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section aria-label={"Construction Gantt"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Build (Day 1 to 16)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Construction Gantt"} title={"16-day, 5-phase schedule"} text={"16 calendar days (Day 1 to Day 16), 39 activities in 5 phases from Excel template; hold points Days 1, 6, 12, 14, 16 and Day 16 PM sign-off. Activity rows stay on 16-day schedule."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Construction phase bars"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n        "}
                    <div role={"row"} style={{"display":"flex","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <span role={"cell"} style={{"flexShrink":"0","width":"138px","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"5 phases"}
                      </span>
                      {"\n          "}
                      <div role={"cell"} style={{"position":"relative","flexGrow":"1","height":"var(--sp-5)"}}>
                        {"\n            "}
                        {Arr(R(v," ruler ")).map((__it, __i) => { const v13 = { ...v, "r": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={S(Rs(v13,["position: absolute; top: 0; left: "," r.at ","; white-space: nowrap; font-size: var(--ft-3); line-height: 1.272; "," r.st ",""]))}>
                              {T(v13," r.t ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    {Arr(R(v," phases ")).map((__it, __i) => { const v11 = { ...v, "ph": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div role={"row"} style={{"display":"flex","gap":"var(--sp-3)","alignItems":"center"}}>
                          {"\n            "}
                          <div role={"cell"} style={{"flexShrink":"0","width":"138px","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," ph.name ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); color: "," ph.noteInk ",""]))}>
                              {T(v11," ph.note ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <div role={"cell"} style={{"position":"relative","flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-1) 0"}}>
                            {"\n              "}
                            <span style={{"position":"absolute","top":"0","bottom":"0","width":"1.5px","left":"55.56%","background":"var(--text-faint)"}} />
                            {"\n              "}
                            {Arr(R(v11," ph.bars ")).map((__it, __i) => { const v15 = { ...v11, "b": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <span style={S(Rs(v15,["display: block; height: 6px; margin-left: "," b.ml ","; width: "," b.w ","; background: "," b.bg ",""]))} />
                                {"\n              "}
                              </React.Fragment>
                            ) })}
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Plan Day 16"}
                      </span>
                      <span role="cell">{" (Sun 29 Nov) · "}</span>
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                        {"Forecast Tue 1 Dec (+2 d)"}
                      </span>
                      <span role="cell">{" · Actual Day 10"}</span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      <span role="cell">{"Drawn 24 Nov 10:40 IST · Reports through 23 Nov · 1 d unconfirmed · Excel template v2 (39 items) · 1 unapproved miss"}</span>
                    </div>
                    {"\n        "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Latest (Mon 23 Nov, 21:40 IST):"}
                      </span>
                      <span role="cell">{" Vendor filed Day 10 work (6 stamped photos); forecast Day 16 sign-off Tue 1 Dec (+2 d)."}</span>
                    </div>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </section>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"All 7 stages"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Stages in order"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"flex","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={S(Rs(v12,["flex-shrink: 0; width: 22px; padding-top: var(--sp-1); color: "," s.cInk ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," s.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div role={"cell"} style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                                {"\n                  "}
                                <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v12," s.name ")}
                                </span>
                                {"\n                  "}
                                <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," s.cInk ",""]))}>
                                  {T(v12," s.cK ")}
                                </span>
                                {"\n                "}
                              </div>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," s.range ")}
                                {" · "}
                                {T(v12," s.note ")}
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
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n          "}
                      <span>
                        {"Events (3)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Event history"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," events ")).map((__it, __i) => { const v12 = { ...v, "e": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"flex","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"flexShrink":"0","color":"var(--text-muted)","display":"inline-flex","paddingTop":"var(--sp-1)"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," e.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," e.date ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                                {T(v12," e.what ")}
                                {T(v12," e.k ")}
                                {" · "}
                                {T(v12," e.proof ")}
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
                  </details>
                  {"\n\n      "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                    {"\n        "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n          "}
                      <span>
                        {"Rules"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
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
              <PhoneNav active={"board"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", M = "var(--text-muted)", head = "var(--text-heading)";
const st = this.props.state ?? "main";
const bar = (s, e, bg) => ({ ml: ((s - 1) * 100 / 18).toFixed(2) + "%", w: ((e - s + 1) * 100 / 18).toFixed(2) + "%", bg });
const dates = ["20/10", "6/11", "8/11", "13/11", "1/12", "4/12", "18/12", "19/12", "19/12"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, A, N, N, N, A];
const stageDots = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 4, isDone = i < 4, c = inks[i];
  return {
    date: d, dateInk: i > 4 && !isEnd ? M : head,
    dot: isCur ? "13px" : (isEnd ? "10px" : "8px"), dotW: isEnd ? "2.5px" : (isCur ? "13px" : "8px"),
    round: isEnd ? "0" : "50%", fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : M, name: names[i],
    nameInk: isCur || isEnd ? head : M, note: isCur ? "11/16" : ""
  };
});
const stages = [
  { name: "Site", icon: "check", cK: "5/5 d limit", cInk: G, range: "20 Oct to 6 Nov", note: "4 d landlord wait tracked apart." },
  { name: "Design", icon: "alarm-clock", cK: "12/10 d limit", cInk: A, range: "27 Oct to 8 Nov", note: "Ends on RC accept; 2 d from 5 d buffer." },
  { name: "Step 2.G Pack review", icon: "check", cK: "3/3 d limit", cInk: G, range: "8 Nov to 11 Nov", note: "Design ready 11 Nov; starts 30 d clock." },
  { name: "Buy", icon: "check", cK: "5/5 d limit", cInk: G, range: "9 Nov to 13 Nov", note: "Est 1 d, Capex 1 d, PO Excel 3 d & advances." },
  { name: "Build", icon: "alarm-clock", cK: "Day 11/16 (+2 d)", cInk: A, range: "14 Nov to 29 Nov", note: "Forecast Day 16 sign-off Tue 1 Dec." },
  { name: "Go-live", icon: "clock", cK: "Not started", cInk: M, range: "7 d snag + buffer", note: "Takeovers 2 d, walk 2 d, snags 7 d." },
  { name: "Closure", icon: "clock", cK: "Not started", cInk: M, range: "After go-live", note: "Bill 15 d, ratify 7 d, PM 7 d, City FM 3 d sign." }
];
const events = [
  { icon: "camera", date: "Mon 23 Nov, 21:40 IST", what: "Vendor filed Day 10 work. Forecast: ", k: "Tue 1 Dec", proof: "6 photos, +2 d" },
  { icon: "hard-hat", date: "Sat 14 Nov, 09:00 IST", what: "PM set Day 1 from Excel template; started ", k: "Day 1/16", proof: "Planned Sun 29 Nov · 39 items, 5 phases" },
  { icon: "shopping-cart", date: "Fri 13 Nov, 16:00 IST", what: "PO Excels uploaded & advances ", k: "recorded paid", proof: "Ch 3 closed; 4.S cleared" }
];
const phases = [
  { name: "1. Mobilise", note: "Day 1 · Done", noteInk: M, bars: [bar(1, 1, N), bar(1, 1, G), bar(1, 1, head)] },
  { name: "2. Civil & first fix", note: "D1 to 6 · Done", noteInk: M, bars: [bar(1, 6, N), bar(1, 6, G), bar(1, 6, head)] },
  { name: "3. Ceiling & finish", note: "D6 to 14 (+2 d)", noteInk: A, bars: [bar(6, 12, N), bar(6, 14, A), bar(6, 11, head)] },
  { name: "4. Fixtures & sign", note: "D10 to 16 (+2 d)", noteInk: A, bars: [bar(10, 14, N), bar(10, 16, A), bar(10, 11, head)] },
  { name: "5. Test & handover", note: "D16 to 18 (+2 d)", noteInk: A, bars: [bar(14, 16, N), bar(16, 18, A)] }
];
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  stageDots, stages, events, phases,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  ruler: [
    { t: "Day 1", at: "0%", st: "font-weight: 400; color: var(--text-muted)" },
    { t: "Day 7", at: "33.33%", st: "transform: translateX(-50%); font-weight: 400; color: var(--text-muted)" },
    { t: "Day 11", at: "55.56%", st: "transform: translateX(-50%); font-weight: 700; color: var(--text-heading)" },
    { t: "Day 16", at: "83.33%", st: "transform: translateX(-50%); font-weight: 400; color: var(--text-muted)" }
  ],
  rules: [
    RL("Stage limits (outside build)", "Reads Day limits v2 (1 Nov 2026) in calendar days. Outside construction, expected end is start plus limit; no fake planned dates."),
    RL("Procurement & build gate", "External PO Excels upload in 3 d; advances pass to Finance tracker. Build starts after M2, handover, Design Pack, POs and advances."),
    RL("Thresholds, FM & calendar", "At risk 2 d before limit; PM load 6 sites; PH direction 1 d. City FM signs handover in 3 d (no auto transfer). Read only; calendar days IST.")
  ]
};
}
}

export default ProjectTimeline
