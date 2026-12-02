// GENERATED from "specs/007-tvastra-ch3/design/canvas/Ch3BudgetDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch3BudgetDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, ExportMenu, Icon, NavRail, Select, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch3BudgetDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1506}

class Ch3BudgetDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1506px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"Hunting team"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Budget view"} breadcrumbs={Tc(v,"Stores / Parkside 2 / Budget view")} subtitle={Tc(v,"Parkside 2, Bengaluru · 200 sq ft · Excl. tax · Tue 24 Nov 2026, 10:40 IST")} />
              </span>
              {"\n\n    "}
              <main style={{"flexGrow":"1","padding":"var(--sp-6) var(--sp-7) var(--sp-7)","display":"flex","flexDirection":"column","gap":"var(--sp-6)"}}>
                {"\n\n      "}
                <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)","minHeight":"44px"}}>
                  {"\n        "}
                  <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-6)"}}>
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
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                {R(v," isFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"The work was not saved. Your entries are kept."}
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
                  <div style={{"minHeight":"44px","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)"}}>
                    {"\n          "}
                    <span style={{"flexShrink":"0","width":"26px","color":"var(--text-accent)","display":"inline-flex"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                      </span>
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"Offline."}
                      </span>
                      {" Showing figures saved on this device at 10:40 IST."}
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
                      {"No estimate yet."}
                    </span>
                    {Tc(v," Nothing to compare on Parkside 2.")}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"wallet"} title={"No estimate yet"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Compares estimate, POs and ratified bills without tax once an estimate exists."}
                      </p>
                      {"\n          "}
                      <a href={"Ch3EstimateDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"}>
                            {"Open store estimate"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n        "}
                    </__DS.EmptyState>
                  </span>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showFull ") ? (<>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Store filters"} style={{"display":"flex","alignItems":"flex-end","gap":"var(--sp-4)"}}>
                    {"\n        "}
                    <div style={{"width":"170px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Category"} options={R(v," catOpts ")} defaultValue={"All packages"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"150px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Vendor"} options={R(v," vendorOpts ")} defaultValue={"All vendors"} />
                      </span>
                    </div>
                    {"\n        "}
                    <div style={{"width":"165px","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Select label={"Period"} options={R(v," periodOpts ")} defaultValue={"To 24 Nov"} />
                      </span>
                    </div>
                    {"\n        "}
                    <span style={{"flexGrow":"1"}} />
                    {"\n        "}
                    <a href={"../../013-tvastra-reports/design/canvas/ProgrammeProgressDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"}>
                          {"Programme progress"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.ExportMenu label={"Export"} size={"md"} align={"right"} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-6)"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {Tc(v,"Civil and interiors is ₹15,000 over its PO.")}
                      </span>
                      {Tc(v," 5 POs are ₹25,000 under estimate; Display screens awaits auto-PO.")}
                    </p>
                    {"\n        "}
                    <a href={"#source-event"} style={{"textDecoration":"none","borderBottom":"0","flexShrink":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"See Civil bill"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
                              {T(v12," s.date ")}
                            </span>
                            {"\n              "}
                            <div style={{"position":"relative","width":"100%","height":"20px","display":"flex","alignItems":"center","justifyContent":"center"}}>
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 0; right: 50%; top: 9px; height: 2px; opacity: "," s.fadeIn ","; background: "," s.lineIn ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: absolute; left: 50%; right: 0; top: 9px; height: 2px; opacity: "," s.fadeOut ","; background: "," s.lineOut ",""]))} />
                              {"\n                "}
                              <span style={S(Rs(v12,["position: relative; width: "," s.dotW ","; height: "," s.dot ","; box-sizing: border-box; border-radius: "," s.round ","; background: "," s.fill ","; border: "," s.edge ","; outline: "," s.halo ",""]))} />
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 600; color: "," s.nameInk ","; text-align: center; white-space: nowrap"]))}>
                              {T(v12," s.name ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.ring ","; text-align: center; min-height: 13px; white-space: nowrap"]))}>
                              {T(v12," s.note ")}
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
                            {" 4 days gone before handover; build ends 3 days after rent starts."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 6 of 8 d left"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(5, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    {Arr(R(v," figures ")).map((__it, __i) => { const v11 = { ...v, "f": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) "," f.pad ","; border-left: "," f.rule ","; display: flex; flex-direction: column; gap: var(--sp-2)"]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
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
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," f.ink ",""]))}>
                              {R(v11," f.hasIcon ") ? (<>
                                <span style={{"display":"inline-flex"}}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={"triangle-alert"} size={R(v11," twenty ")} />
                                  </span>
                                </span>
                              </>) : null}
                              <span style={{"fontSize":"var(--ft-6)","lineHeight":"1.05","fontWeight":"700","whiteSpace":"nowrap"}}>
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
                  <section id={"records"} aria-label={"Packages"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      <span>
                        {"Packages (6)"}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Package comparisons"} title={"Estimate, PO and final bill"} text={"Shows estimate, uploaded PO and Finance-ratified final bill side by side with proof. Open any row to view its source record or return a disputed claim."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Packages comparison table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) 120px 140px 140px minmax(0, 1.3fr) 124px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Package"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Estimate"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right","paddingRight":"var(--sp-3)"}}>
                          {"PO"}
                        </span>
                        <span role={"cell"}>
                          {"vs Estimate"}
                        </span>
                        <span role={"cell"}>
                          {"Final bill"}
                        </span>
                        <span role={"cell"}>
                          {"vs PO"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," rows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#source-event"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.2fr) 120px 140px 140px minmax(0, 1.3fr) 124px","gap":"var(--sp-4)","alignItems":"start","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," r.name ")}
                              </span>
                              <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                {T(v12," r.persq ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)","textAlign":"right"}}>
                              {T(v12," r.estimate ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["display: flex; align-items: center; justify-content: flex-end; gap: var(--sp-2); padding-right: var(--sp-3); font-size: var(--ft-3); line-height: 1.272; color: "," r.poInk ",""]))}>
                              <span style={S(Rs(v12,["display: inline-flex; color: "," r.pink ",""]))}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v12," r.picon ")} size={R(v12," sixteen ")} />
                                </span>
                              </span>
                              {T(v12," r.po ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.varInk ",""]))}>
                              {T(v12," r.variance ")}
                            </span>
                            {"\n              "}
                            <span style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                                <span style={S(Rs(v12,["display: inline-flex; color: "," r.ink ",""]))}>
                                  <span className="sc-host-x" style={{ display: "contents" }}>
                                    <__DS.Icon name={R(v12," r.icon ")} size={R(v12," sixteen ")} />
                                  </span>
                                </span>
                                {R(v12," r.hasBill ") ? (<>
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                    {T(v12," r.bill ")}
                                  </span>
                                </>) : null}
                                {R(v12," r.noBill ") ? (<>
                                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"400","color":"var(--text-muted)"}}>
                                    {T(v12," r.bill ")}
                                  </span>
                                </>) : null}
                              </span>
                              {"\n                "}
                              {R(v12," r.hasBill ") ? (<>
                                <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                                  {T(v12," r.proof ")}
                                </span>
                              </>) : null}
                              {"\n              "}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.bvarInk ",""]))}>
                              {T(v12," r.bvar ")}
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
                  <section aria-label={"Change log"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Change log (4)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Change log table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 180px minmax(0, 1.4fr) 160px minmax(0, 1.2fr)","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"When"}
                        </span>
                        <span role={"cell"}>
                          {"Event"}
                        </span>
                        <span role={"cell"}>
                          {"By"}
                        </span>
                        <span role={"cell"}>
                          {"Note"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," history ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"#source-event"} style={{"display":"grid","gridTemplateColumns":"26px 180px minmax(0, 1.4fr) 160px minmax(0, 1.2fr)","gap":"var(--sp-4)","alignItems":"center","minHeight":"48px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={{"color":"var(--text-faint)","display":"inline-flex"}}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," h.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," h.date ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v12," h.title ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," h.who ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," h.note ")}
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
const R = "var(--text-danger)", G = "var(--text-success)", A = "var(--text-accent)", N = "var(--border-strong)", faint = "var(--text-faint)", head = "var(--text-heading)", muted = "var(--text-muted)";
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [A, G, A, G, N, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 3, isDone = i < 3, c = inks[i];
  return {
    date: d, dateInk: i > 3 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 3 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 3 ? "1" : "0.35",
    ring: isCur ? c : muted, name: names[i],
    nameInk: isCur || isEnd ? head : muted, note: isCur ? "2 d" : ""
  };
});
const row = (o) => Object.assign({ picon: "shopping-cart", pink: faint, icon: "hourglass", ink: faint, poInk: head, hasBill: false, noBill: true, proof: "", bvar: "Pending", bvarInk: muted }, o);
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showFull: st !== "empty",
  yes: true, no: false, sixteen: 16, twenty: 20.4,
  catOpts: ["All packages", "Civil and interiors", "AC", "IT", "OSNE", "Display screens", "Signage"],
  vendorOpts: ["All vendors"],
  periodOpts: ["To 24 Nov"],
  railGroups: [ { label: "Work", items: [ { id: "tasks", label: "Tasks", icon: "list-checks" }, { id: "board", label: "Board", icon: "layout-dashboard" } ] } ],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  figures: [
    { label: "Estimate", n: "₹10,80,000", ink: head, hasIcon: false, sub: "₹5,400/sq ft, v3", href: "#records", hasTip: true, tipAbout: "Store estimate", tipTitle: "Estimate without tax", tipText: "Approved store estimate without tax on 200 sq ft carpet area. Variance is PO or ratified bill minus the figure it compares against.", ...cell(0) },
    { label: "Known POs", n: "₹9,85,000", ink: G, hasIcon: false, sub: "5/6, ₹25,000 under", href: "#records", hasTip: true, tipAbout: "Known PO subtotal", tipTitle: "Verified POs only", tipText: "5 of 6 packages raised against ₹10,10,000 estimated for the same 5. Display screens awaits auto-PO; missing figures are never zero.", ...cell(1) },
    { label: "Actual spend", n: "₹7,20,000", ink: head, hasIcon: false, sub: "2/6 bills ratified", href: "#records", hasTip: true, tipAbout: "Actual spend", tipTitle: "Ratified bills only", tipText: "Comes from Finance-ratified final certified bills without tax (2 of 6 packages). The other 4 are pending, never zero.", ...cell(2) },
    { label: "Over PO", n: "₹15,000", ink: R, hasIcon: true, sub: "Civil vs ₹6L PO", href: "#records", hasTip: false, tipAbout: "", tipTitle: "", tipText: "", ...cell(3) },
    { label: "Exposed", n: "₹9,85,000", ink: head, hasIcon: false, sub: "Until agreement signed", href: "#commitment-events", hasTip: true, tipAbout: "Exposed before agreement", tipTitle: "Exposed until M2 signed", tipText: "Raised PO values show as financial exposure until the agreement (M2) is signed, then count as committed. Each PO counts once, regardless of advances.", ...cell(4) }
  ],
  rows: [
    row({ name: "Civil and interiors", pink: G, icon: "triangle-alert", ink: R, persq: "₹3,100/sq ft", estimate: "₹6,20,000", po: "₹6,00,000", variance: "-₹20,000", varInk: G, bill: "₹6,15,000", hasBill: true, noBill: false, proof: "Finance, Mon 23 Nov 15:20 IST · final bill", bvar: "+₹15,000", bvarInk: R }),
    row({ name: "AC", persq: "₹700/sq ft", estimate: "₹1,40,000", po: "₹1,40,000", variance: "On est", varInk: head, bill: "Pending" }),
    row({ name: "IT", pink: G, icon: "check", ink: G, persq: "₹550/sq ft", estimate: "₹1,10,000", po: "₹1,05,000", variance: "-₹5,000", varInk: G, bill: "₹1,05,000", hasBill: true, noBill: false, proof: "Finance, Fri 20 Nov 12:05 IST · final bill", bvar: "On PO", bvarInk: G }),
    row({ name: "OSNE", picon: "triangle-alert", pink: R, icon: "triangle-alert", ink: R, persq: "₹400/sq ft", estimate: "₹80,000", po: "₹82,000", variance: "+₹2,000", varInk: R, bill: "Pending" }),
    row({ name: "Display screens", picon: "hourglass", pink: A, persq: "₹350/sq ft", estimate: "₹70,000", po: "Pending", poInk: A, variance: "Awaiting PO", varInk: A, bill: "Pending" }),
    row({ name: "Signage", pink: G, persq: "₹300/sq ft", estimate: "₹60,000", po: "₹58,000", variance: "-₹2,000", varInk: G, bill: "Pending" })
  ],
  history: [
    { icon: "wallet", date: "Tue 24 Nov, 10:40 IST", title: "Estimate v3, ₹10,80,000", who: "Tool priced", note: "Store ran on v2 until then." },
    { icon: "receipt-indian-rupee", date: "Mon 23 Nov, 15:20 IST", title: "Civil bill ratified at ₹6,15,000", who: "Finance", note: "Became actual spend." },
    { icon: "shopping-cart", date: "Fri 20 Nov, 11:30 IST", title: "OSNE PO updated to ₹82,000", who: "Tool on capex", note: "Earlier ₹80,000 stays on record." },
    { icon: "history", date: "Fri 20 Nov, 11:00 IST", title: "Estimate v2, ₹11,40,000", who: "Tool priced", note: "Sent back Mon 23 Nov." }
  ],
  rules: [
    RL("Access and hidden figures", "Opened from Store or Programme progress. Filters and exports obey role and city; hidden figures grant no PO document access."),
    RL("Who cannot view", "Vendors, vendor site supervisors and the design agency never see Budget view or other vendors' amounts."),
    RL("Auto-POs and capex limits", "The tool raises every PO automatically at capex approval. Settings capex limit edits save at once and alert the CEO."),
    RL("Versions and calendar days", "Earlier estimate, PO and bill versions stay open with actor, date and proof. Times are IST; limits count calendar days.")
  ]
};
}
}

export default Ch3BudgetDesk
