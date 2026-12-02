// GENERATED from "specs/008-tvastra-ch4/design/canvas/Ch4Schedule.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch4Schedule"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Meter, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch4Schedule.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1372}

class Ch4Schedule extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1372px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"padding":"var(--sp-2) var(--sp-5) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <a href={"Store.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                  </span>
                  {"Store"}
                </a>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Construction schedule"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={S(Rs(v,["font-weight: 700; color: "," leadInk ",""]))}>
                    {T(v," leadBold ")}
                  </span>
                  {" "}
                  {T(v," leadRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <div style={{"alignSelf":"stretch"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Schedule not saved or Excel template could not be read. Inputs stay on this phone."}
                      </__DS.Alert>
                    </span>
                  </div>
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
                <div style={{"margin":"0 var(--sp-5)","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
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
                    {" Saved 10:40 IST. Decisions need a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              <section aria-label={"Stage progress"} style={{"padding":"0 var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                {"\n      "}
                <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                  {"\n        "}
                  {Arr(R(v," stages ")).map((__it, __i) => { const v10 = { ...v, "s": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n          "}
                      <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                        {"\n            "}
                        <span style={S(Rs(v10,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                          {T(v10," s.date ")}
                        </span>
                        {"\n            "}
                        <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                          {"\n              "}
                          <span style={S(Rs(v10,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                          {"\n              "}
                          <span style={S(Rs(v10,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                          {"\n              "}
                          <span style={S(Rs(v10,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span style={S(Rs(v10,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                          {T(v10," s.name ")}
                        </span>
                        {"\n            "}
                        <span style={S(Rs(v10,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                          {T(v10," s.note ")}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </React.Fragment>
                  ) })}
                  {"\n      "}
                </div>
                {"\n      "}
                <details className={"tv-fold"} style={{"padding":"0 var(--sp-3)"}}>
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
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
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
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Rent-free loss:"}
                      </span>
                      {" 4 d gone before handover; projected end Tue 1 Dec."}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Ch 3 closed 13 Nov"}
                    </span>
                    {"\n          "}
                    <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"\n            "}
                      {Arr(R(v," legend ")).map((__it, __i) => { const v12 = { ...v, "k": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            <span style={S(Rs(v12,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                            {T(v12," k.word ")}
                          </span>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <span>
                        {"Line: "}
                        <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                          {"past usual, within max"}
                        </span>
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </details>
                {"\n    "}
              </section>
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <div style={{"padding":"var(--sp-3) var(--sp-5) 0"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"calendar"} title={"No schedule yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-2)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Set Day 1 once all 5 entry gates clear: agreement, Design Pack & GFC, handover, Ch 3 POs and advances."}
                      </p>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Builds 16 calendar days (39 activities, 5 phases) from the uploaded Excel template."}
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
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n      "}
                <div style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                  {"\n\n        "}
                  <section aria-label={"Start here"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div style={{"flexGrow":"1"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," eleven ")} max={R(v," sixteen ")} label={"Day 11 of 16 · 22/39 confirmed"} tone={"var(--border-strong)"} />
                        </span>
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Build plan and template"} title={"16-day schedule (Excel)"} text={"Set Day 1 builds 39 activities in 5 phases (Days 1 to 16) from the uploaded Excel template once Ch 3 POs and advances clear. Daily reports update forecast; planned dates stay fixed."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <a href={"Ch4ConfirmUpdates.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                          {"Review daily updates"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <section aria-label={"What moves handover"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Moves handover & due"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Moves handover"} title={"Dependencies and recovery"} text={"Shows activities linked to Day 16 handover with days of slack left and 1 unapproved miss. PM has no recovery action here; Unfit recovery stays with Project Head and VP of Projects."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Blockers and due stages table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 76px","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Item"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Slack"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      {Arr(R(v," movers ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," r.href ")} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 76px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n                "}
                            <span style={S(Rs(v12,["padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.act ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," r.sub ")}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," r.slackInk ","; text-align: right"]))}>
                              {T(v12," r.slack ")}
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
                  <section aria-label={"Three-miss flag"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <span>
                        {"Three-miss flag (1)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Three-miss flag"} title={"Inspect & record fix"} text={"Procurement Head inspects source misses, evidence and delay decisions here, then opens Procurement view or Vendor and agency view to record cause, named owner and fix-by date."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </h2>
                    {"\n          "}
                    <div role={"table"} aria-label={"Three-miss flag table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"24px minmax(0, 1fr) 76px","gap":"var(--sp-3)","alignItems":"start","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                        {"\n              "}
                        <span role={"cell"} style={{"paddingTop":"var(--sp-1)","color":"var(--text-danger)","display":"inline-flex"}}>
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Icon name={"triangle-alert"} size={R(v," sixteen ")} />
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                          <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Main contractor · 3 misses"}
                          </span>
                          <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                            {"21 to 23 Nov · 6 photos · 1 delay unapproved"}
                          </span>
                        </span>
                        {"\n              "}
                        <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-danger)","textAlign":"right"}}>
                          {"Flagged"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"ViewProcurement.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"shopping-cart"} size={R(v," sixteen ")} />
                        </span>
                        {"\n              "}
                        <span style={{"flexGrow":"1"}}>
                          {"Record fix in Procurement view"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                        {"\n            "}
                      </a>
                      </span></span>
                      {"\n            "}
                      <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                      <a href={"ViewVendorAgency.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"briefcase"} size={R(v," sixteen ")} />
                        </span>
                        {"\n              "}
                        <span style={{"flexGrow":"1"}}>
                          {"Record fix in Vendor and agency view"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                        {"\n            "}
                      </a>
                      </span></span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </section>
                  {"\n\n        "}
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Phases, hold points & start (5/5)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"5 phases (39 activities, Days 1 to 16)"}
                        </span>
                        {"\n              "}
                        {Arr(R(v," phases ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," p.name ")}
                                </span>
                                {" · "}
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," p.meta ")}
                                </span>
                              </span>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v13," p.state ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)"}}>
                          {"Hold points (5) & Day 16 sign-off"}
                        </span>
                        {"\n              "}
                        {Arr(R(v," qStages ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <a href={"Ch4Quality.dc.html"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                              {"\n                  "}
                              <span>
                                <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                  {T(v13," s.name ")}
                                </span>
                                {" · "}
                                <span style={{"color":"var(--text-muted)"}}>
                                  {T(v13," s.state ")}
                                </span>
                              </span>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                                {T(v13," s.d ")}
                              </span>
                              {"\n                "}
                            </a>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)"}}>
                          {"Start conditions (5 of 5 met)"}
                        </span>
                        {"\n              "}
                        {Arr(R(v," conditions ")).map((__it, __i) => { const v13 = { ...v, "c": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span style={{"color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," c.what ")}
                                {":"}
                              </span>
                              {" "}
                              {T(v13," c.who ")}
                            </span>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </details>
                    {"\n\n          "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n            "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Screens, history & design change"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","fontSize":"var(--ft-3)"}}>
                        {"\n              "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                          {"\n                "}
                          <a href={"ProjectTimeline.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"Open Project timeline"}
                          </a>
                          {"\n                "}
                          <a href={"Ch4Today.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"Open Today"}
                          </a>
                          {"\n                "}
                          <a href={"Ch4Dpr.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"View activity records (DPR)"}
                          </a>
                          {"\n                "}
                          <a href={"Ch4Delay.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"View delays"}
                          </a>
                          {"\n                "}
                          <a href={"Ch4Points.dc.html"} style={{"minHeight":"44px","display":"flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                            {"View vendor points"}
                          </a>
                          {"\n              "}
                        </div>
                        {"\n              "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.when ")}
                              </span>
                              {"\n                  "}
                              <span style={{"color":"var(--text-body)"}}>
                                {T(v13," e.what ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n              "}
                          </React.Fragment>
                        ) })}
                        {"\n              "}
                        <div style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n                "}
                          <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                            {"Request design change"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Select label={"Activity"} options={R(v," activityOptions ")} />
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Input label={"What should change"} multiline={R(v," yes ")} rows={R(v," two ")} />
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} block={R(v," yes ")}>
                              {"Send request"}
                            </__DS.Button>
                          </span>
                          {"\n              "}
                        </div>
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                </div>
                {"\n    "}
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["20/10", "6/11", "8/11", "13/11", "1/12", "4/12", "18/12", "19/12", "19/12"];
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
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, two: 2, eleven: 11,
  leadBold: st === "empty" ? "No schedule yet." : "2 d late (Tue 1 Dec).",
  leadRest: st === "empty" ? "Set Day 1 after Ch 3 clears." : "Review 3 updates first.",
  leadInk: st === "empty" ? head : R,
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  activityOptions: ["Vinyl flooring and skirting", "Doors, glass partitions and glass door", "Final coat of paint and wallpaper"],
  movers: [
    { icon: "alarm-clock", ink: R, act: "Vinyl flooring & skirting", sub: "Phase 3 · Plan 24 Nov · Exp 26 Nov", slack: "0 d", slackInk: R, href: "Ch4Dpr.dc.html" },
    { icon: "clock", ink: muted, act: "Doors & glass partitions", sub: "Phase 3 · Plan 25 Nov · Exp 27 Nov", slack: "1 d", slackInk: head, href: "Ch4Dpr.dc.html" },
    { icon: "clock", ink: muted, act: "Final paint & wallpaper", sub: "Phase 4 · Plan 26 Nov · Exp 28 Nov", slack: "2 d", slackInk: head, href: "Ch4Dpr.dc.html" },
    { icon: "sun", ink: A, act: "Stage 3 Finishes (Day 12)", sub: "Due today · 2 activity warnings", slack: "Due", slackInk: A, href: "Ch4Quality.dc.html" }
  ],
  phases: [
    { name: "1. Mobilise", meta: "Day 1 · 4 items", state: "Done" },
    { name: "2. Civil & first fix", meta: "Days 1 to 6 · 10 items", state: "Done" },
    { name: "3. Ceiling & finishes", meta: "Days 6 to 12 · 7 items", state: "+2 d" },
    { name: "4. Fixtures & branding", meta: "Days 10 to 14 · 11 items", state: "+2 d" },
    { name: "5. Test, snag & handover", meta: "Days 14 to 16 · 7 items", state: "Not yet" }
  ],
  qStages: [
    { name: "1 Site start", state: "Signed Sat 14 Nov", d: "Day 1" },
    { name: "2 First fix (hold)", state: "Signed Tue 17 Nov", d: "Day 6" },
    { name: "3 Finishes vs 3D (hold)", state: "Due today (2 warnings)", d: "Day 12" },
    { name: "4 Services & testing (hold)", state: "Not started", d: "Day 14" },
    { name: "5 Handover (hold)", state: "Not started", d: "Day 16" },
    { name: "PM sign-off (4.L)", state: "After Stage 5 · closes Ch 4", d: "Day 16" }
  ],
  events: [
    { when: "Sat 14 Nov, 09:00 IST", what: "PM set Day 1 after Ch 3 POs and advances cleared. Built 16-day schedule (39 activities, 5 phases) and opened Stage 1." },
    { when: "Tue 17 Nov, 17:45 IST", what: "PM signed Stage 2 first fix (Day 6 hold point)." },
    { when: "Mon 23 Nov, 20:15 IST", what: "Vendor reported vinyl flooring late (6 photos)." },
    { when: "Tue 24 Nov, 10:05 IST", what: "Expected handover moved to Tue 1 Dec (2 days late)." }
  ],
  conditions: [
    { what: "Agreement signed", who: "Hunting, Thu 29 Oct · Signed agreement" },
    { what: "Design Pack & GFC accepted", who: "PM, Sun 8 Nov · Pack v2 & GFC" },
    { what: "Landlord handover confirmed", who: "PM on site, Thu 6 Nov · Handover photo" },
    { what: "Ch 3 POs uploaded", who: "Procurement, Wed 11 Nov · Item-wise PO Excel" },
    { what: "Ch 3 advances paid", who: "Finance tracker, Fri 13 Nov · Payment status" }
  ],
  rules: [
    RL("Start gate (5 conditions)", "Starts only after agreement, site handover, Design Pack and GFC, Ch 3 POs uploaded and advances paid; unmet gates name who holds each."),
    RL("Template check & calendar", "Missing or invalid Excel schedule template blocks creation; activity and phase counts are not fixed validation limits. Calendar days in IST."),
    RL("Hold points & Day 16 sign-off", "Hold points sit on Days 1, 6, 12, 14 and 16. PM Stage 5 sign-off on Day 16 (4.L) closes Ch 4 and opens Ch 5."),
    RL("Day 1 lock & design changes", "Setting Day 1 opens Stage 1 and daily updates (Days 1 to 16). Day 1 edits close on report 1; anyone may request a design change."),
    RL("Escalations & after Day 16", "Misses alert PM and Project Head; 3 in a row also alert Procurement Head and CPO. Daily reporting continues after Day 16 if open.")
  ]
};
}
}

export default Ch4Schedule
