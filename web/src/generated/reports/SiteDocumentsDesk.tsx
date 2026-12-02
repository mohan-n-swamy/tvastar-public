// GENERATED from "specs/013-tvastra-reports/design/canvas/SiteDocumentsDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "SiteDocumentsDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, DataTable, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './SiteDocumentsDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":2070}

class SiteDocumentsDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"2070px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"board"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Site documents"} breadcrumbs={Tc(v,"Board / Southgate 2")} subtitle={Tc(v,"PM · Southgate 2 · Tue 24 Nov 2026, 10:40 IST")} />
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
                  <a href={"PhotoReviewDesk.dc.html"}>
                    {"Daily photos"}
                  </a>
                  {"\n        "}
                  <a href={"SiteDocumentsDesk.dc.html"} className={"is-on"}>
                    {"Site documents"}
                  </a>
                  {"\n        "}
                  <a href={"PaymentsReportDesk.dc.html"}>
                    {"Payments"}
                  </a>
                  {"\n      "}
                </nav>
                {"\n\n      "}
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                        {"Could not refresh site documents. Last saved list stays below."}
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
                  <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","display":"flex","alignItems":"center","gap":"var(--sp-4)","minHeight":"44px"}}>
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
                      {" List saved 10:40 IST."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                    {"No documents listed for this store yet."}
                  </p>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"file-text"} title={"No documents listed"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-5)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Documents and photo sets appear here as requested and uploaded."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"store"}>
                          {"Open store"}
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
                  <div style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-5)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                      <span style={{"fontWeight":"700"}}>
                        {"5 owed"}
                      </span>
                      {", 2 late."}
                    </p>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                      {"\n          "}
                      <a href={"#owed"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                            {"Open 15-doc list"}
                          </__DS.Button>
                        </span>
                      </a>
                      {"\n          "}
                      <a href={"Ch6HandoverDocDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"}>
                            {"Handover doc"}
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
                        <InfoTip about={"Stage line"} title={"Store stages"} text={"43-day plan fixed: 10 d design, 5 d buy, 16 d build, 7 d snag, 5 d buffer (3 of 5 d left). Landlord handover wait sits apart."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                            {" 4 d gone before handover; build ends 3 d after rent starts."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec"}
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
                    {Arr(R(v," counts ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={S(Rs(v11,["min-height: 44px; padding: var(--sp-4) var(--sp-4) var(--sp-4) 0; display: flex; flex-direction: column; gap: var(--sp-2); border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                          {"\n            "}
                          <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v11," c.label ")}
                            </span>
                            {"\n              "}
                            {R(v11," c.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={R(v11," c.tipAbout ")} title={R(v11," c.tipTitle ")} text={R(v11," c.tipText ")} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n            "}
                          </div>
                          {"\n            "}
                          <a href={"#owed"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-1)","textDecoration":"none","borderBottom":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v11,["display: flex; align-items: center; gap: var(--sp-2); color: "," c.ink ",""]))}>
                              <span style={{"display":"inline-flex"}}>
                                <span className="sc-host-x" style={{ display: "contents" }}>
                                  <__DS.Icon name={R(v11," c.icon ")} size={R(v11," twenty ")} />
                                </span>
                              </span>
                              <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700"}}>
                                {T(v11," c.n ")}
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," c.sub ")}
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
                  <section id={"owed"} aria-label={"Documents by stage"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-5)"}}>
                    {"\n        "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "g": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                          {"\n            "}
                          <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                            {"\n              "}
                            <span>
                              {T(v11," g.label ")}
                              {" ("}
                              {T(v11," g.count ")}
                              {")"}
                            </span>
                            {"\n              "}
                            {R(v11," g.hasTip ") ? (<>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <InfoTip about={"Stage document set"} title={"Owed rows first"} text={"Owed rows sit bold at top with who owes each and the date asked. Reads TDD Part A checklist and 15-document list v1 (effective 1 Nov 2026) and the 60 artifacts. Photo sets show counts only."} theme={R(v11," theme ")} side={"top"} commercialAllowed={Boolean(v11.__commercialAllowed)} />
                              </span>
                            </>) : null}
                            {"\n              "}
                            {R(v11," g.hasVer ") ? (<>
                              <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","fontWeight":"400","letterSpacing":"0","textTransform":"none","color":"var(--text-muted)"}}>
                                {T(v11," g.verNote ")}
                              </span>
                            </>) : null}
                            {"\n            "}
                          </h2>
                          {"\n            "}
                          <div role={"table"} aria-label={"Stage documents table"}>
                            <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                              <__DS.DataTable columns={R(v11," cols ")} rows={R(v11," g.rows ")} minWidth={R(v11," floor ")} />
                            </span></span>
                          </div>
                          {"\n          "}
                        </div>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Handover"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <span>
                        {"Handover"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"City FM custody"} title={"Handover & FM custody"} text={"4 sections in order; reads Handover document contents v1 (effective 1 Nov 2026). Takeovers (2 d visit each) are camera first. PM submits in 7 d; Central FM signs in 7 d (warn D5, auto D7)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                      <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","fontWeight":"400","letterSpacing":"0","textTransform":"none","color":"var(--text-muted)"}}>
                        {"Contents v1 (1 Nov 2026)"}
                      </span>
                      {"\n        "}
                    </h2>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"1. Landlord handover (3/3)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div role={"table"} aria-label={"Landlord handover table"} style={{"paddingBottom":"var(--sp-3)"}}>
                        <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                          <__DS.DataTable columns={R(v," cols ")} rows={R(v," landlordRows ")} minWidth={R(v," floor ")} />
                        </span></span>
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"2. Takeovers (0/2)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div role={"table"} aria-label={"Takeover checklists table"} style={{"paddingBottom":"var(--sp-3)"}}>
                        <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                          <__DS.DataTable columns={R(v," cols ")} rows={R(v," takeoverRows ")} minWidth={R(v," floor ")} />
                        </span></span>
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"3. FM handover doc (3/10)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","paddingBottom":"var(--sp-3)"}}>
                        {"\n            "}
                        <div role={"table"} aria-label={"FM handover document table"}>
                          <span className="sc-host-x" role="row" style={{ display: "contents" }}><span role="cell">
                            <__DS.DataTable columns={R(v," cols ")} rows={R(v," fmRows ")} minWidth={R(v," floor ")} />
                          </span></span>
                        </div>
                        {"\n            "}
                        <div>
                          <a href={"Ch6HandoverDocDesk.dc.html"} style={{"textDecoration":"none","display":"inline-block","borderBottom":"0"}}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"}>
                                {"Open handover document"}
                              </__DS.Button>
                            </span>
                          </a>
                        </div>
                        {"\n          "}
                      </div>
                      {"\n        "}
                    </details>
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"\n            "}
                        <span>
                          {"4. Three statuses (0/3)"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                        </span>
                        {"\n          "}
                      </summary>
                      {"\n          "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","gap":"var(--sp-6)","padding":"var(--sp-3) 0"}}>
                        {"\n            "}
                        {Arr(R(v," statuses ")).map((__it, __i) => { const v13 = { ...v, "s": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," s.name ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," s.state ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," s.note ")}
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
                    {"\n\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)"}}>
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
                  </section>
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", M = "var(--text-muted)", head = "var(--text-heading)";
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const sNames = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const sInks = [A, G, A, G, A, N, N, N, A];
const stageDots = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8, isCur = i === 4, isDone = i < 4, c = sInks[i];
  return {
    date: d, dateInk: i > 4 && !isEnd ? M : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"), dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%", fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c, halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 4 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 4 ? "1" : "0.35",
    ring: isCur ? c : M, name: sNames[i],
    nameInk: isCur || isEnd ? head : M, note: isCur ? "D11/16" : ""
  };
});
const K = () => window["NorthstarOpsDesignSystem_7cbced"];
const h = (...a) => window["React"].createElement(...a);
const owed = (name, note, by, asked, due, over, extra, ver) => ({ name, note, ver: ver ?? "", kind: "owed", owedBy: by, asked, due, over: over ?? 0, extra });
const inRow = (name, ver, by, when, note) => ({ name, note: note ?? "", ver, kind: "in", madeBy: by, madeOn: when, over: 0 });
const notYet = (name, note, by, due) => ({ name, note, ver: "", kind: "not", owedBy: by, due, over: 0 });
const rank = (r) => (r.kind === "owed" ? 0 - r.over / 100 : r.kind === "not" ? 2 : 3);
const ic = (n) => h(K().Icon, { name: n, size: 16, style: { display: "inline-flex" } });
const bd = (tone, icon, words, ink) => h(K().Badge, { tone, dot: icon === "", style: { color: ink } }, icon ? ic(icon) : null, words);
const status = (v, r) => {
  const late = "Late +" + r.over + " d";
  if (r.kind === "in") return bd("success", "", "In");
  if (r.kind === "not") return bd("neutral", "", "Not started");
  if (2 < r.over) return bd("danger", "alarm-clock", late, R);
  if (0 < r.over) return bd("neutral", "alarm-clock", late, A);
  if (r.extra === "today") return bd("neutral", "sun", "Due today");
  return bd("neutral", "", "Owed");
};
const t3 = { fontSize: "var(--ft-3)", lineHeight: 1.272 };
const stack = (...k) => h("span", { style: { display: "flex", flexDirection: "column", gap: "var(--sp-1)", ...t3 } }, ...k);
const txt = (words, ink, weight) => h("span", { style: { ...t3, color: ink, fontWeight: weight || 400 } }, words);
const isOwed = (r) => r.kind === "owed";
const nameCell = (v, r) => stack(h("a", { href: "#open", style: { fontWeight: isOwed(r) ? 700 : 400, color: isOwed(r) ? head : "var(--text-body)", textDecoration: "none", borderBottom: 0 } }, v), r.note ? txt(r.note, M) : "");
const plain = (ink) => (v) => (v ? txt(v, ink, 400) : "");
const dueCell = (v, r) => (v ? txt(v, 2 < r.over ? R : head, r.kind === "owed" ? 700 : 400) : null);
const whoCell = (v, r) => (r.kind === "in" ? txt(r.madeBy, head) : r.kind === "owed" ? txt("Owed: " + r.owedBy, head, 700) : r.owedBy ? txt(r.owedBy, M) : "");
const whenCell = (v, r) => (r.kind === "in" ? txt(r.madeOn, "var(--text-body)") : r.kind === "owed" ? txt("Asked " + r.asked, M) : "");
const cols = [
  { key: "name", label: "Document or photo set", min: 185, flex: 1.6, render: nameCell },
  { key: "ver", label: "Version", min: 100, flex: 0.3, render: plain("var(--text-body)") },
  { key: "kind", label: "Status", min: 104, flex: 0.3, render: status },
  { key: "who", label: "Who", min: 145, flex: 0.7, render: whoCell },
  { key: "when", label: "Date", min: 112, flex: 0.45, render: whenCell },
  { key: "due", label: "Due", min: 112, flex: 0.55, render: dueCell }
];
const sortOwed = (rows) => [...rows].sort((a, b) => rank(a) - rank(b));
const stage = (label, rows, hasTip, verNote) => {
  const rs = sortOwed(rows), total = rs.length, inN = rs.filter((r) => r.kind === "in").length;
  return { label, count: inN + "/" + total, rows: rs, hasTip: !!hasTip, hasVer: !!verNote, verNote: verNote || "" };
};
const site = stage("Site", [
  inRow("Property record", "v2", "PM", "2 Nov"),
  inRow("TDD Part A responses", "v1", "PM", "5 Nov"),
  inRow("TDD Part B readings", "v2", "PM", "12 Nov"),
  inRow("TDD photo report", "24 photos", "PM", "13 Nov"),
  inRow("TDD decision", "v1", "Project Head", "16 Nov"),
  inRow("Signed agreement", "v1", "Landlord", "17 Nov"),
  owed("15-document list", "13 of 15 in · TDD Part A (1 Nov 2026)", "Landlord", "17 Nov", "20 Nov", 4, "", "v1")
], true, "15-doc list v1 (1 Nov 2026)");
const design = stage("Design", [
  inRow("SDR file", "v1", "Design agency", "12 Nov", "One SDR file row"),
  inRow("Fixture layout", "v3", "Design agency", "16 Nov"),
  inRow("3D render", "v4", "Design agency", "18 Nov"),
  inRow("Unpriced BOQ", "v2", "Design agency", "19 Nov"),
  inRow("GFC drawings", "v2", "Design agency", "20 Nov"),
  inRow("PI & advance status", "v1", "Design agency", "20 Nov"),
  inRow("Design pack", "v1", "Retail Coordinator", "23 Nov", "Reviewed by PM"),
  owed("RFIs on SDR", "2 open", "Design agency", "19 Nov", "22 Nov", 2)
], false);
const buy = stage("Buy", [
  inRow("Priced BOQ", "v2", "Procurement", "20 Nov"),
  inRow("Store estimate", "v1", "PM", "20 Nov"),
  inRow("Estimate approval", "v1", "VP of Projects", "23 Nov"),
  inRow("Procurement tracker", "v3", "Procurement", "23 Nov"),
  owed("PO documents", "Auto-raised on capex", "Procurement", "23 Nov", "25 Nov", 0)
], false);
const build = stage("Build", [
  inRow("Construction schedule", "v2", "PM", "16 Nov"),
  inRow("DPR 23 Nov", "31 photos", "Vendor", "23 Nov"),
  inRow("Quality sign-off, stage 1", "v1", "PM", "19 Nov"),
  inRow("Quality sign-off, stage 2", "v1", "PM", "23 Nov"),
  owed("Daily update 23 Nov", "", "Vendor", "24 Nov", "12:00 IST", 0, "today", "12 photos"),
  owed("Quality sign-off, stage 3", "", "PM", "23 Nov", "18:00 IST", 0, "today", "10 checks")
], false);
const stages = [site, design, buy, build];
const landlordRows = [
  inRow("Handover conditions list", "v1", "PM", "13 Nov"),
  inRow("Site handover record", "v1", "PM", "16 Nov", "Camera-first confirmed"),
  inRow("Rent commencement record", "v1", "Hunting team", "16 Nov", "With signed agreement")
];
const takeoverRows = [
  notYet("Admin takeover checklist", "155 checks, 43 photos, 29 critical", "City FM", "2 d (visit)"),
  notYet("Retail takeover checklist", "44 checks, 11 photos, 7 critical", "Retail rep", "2 d (visit)")
];
const fmRows = [
  inRow("Approved 3D", "v4", "Retail Coordinator", "18 Nov", "With VM design files"),
  inRow("GFC drawings", "v2", "Design agency", "20 Nov"),
  inRow("POs", "", "Tool", "23 Nov", "Number, date, status"),
  notYet("Asset register", "Collated at go-live", "Tool", ""),
  notYet("Escalation matrix", "Made at submission", "Tool", ""),
  notYet("Service warranties", "", "Tool", ""),
  notYet("O&M manuals", "", "Tool", ""),
  notYet("As-built drawings", "", "Tool", ""),
  notYet("Test records", "", "Tool", ""),
  notYet("Keys & utility details", "", "Tool", "")
];
const line = "1px solid var(--border-subtle)", pad = "var(--sp-4)";
const cell = (i) => ({ rule: i === 0 ? "0" : line, pad: i === 0 ? "0" : pad });
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16, twenty: 20.4, floor: 860,
  stageDots, cols, stages, landlordRows, takeoverRows, fmRows,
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
  counts: [
    { label: "Late", icon: "alarm-clock", n: "2", sub: "Past due", ink: R, hasTip: false, ...cell(0) },
    { label: "Today", icon: "sun", n: "2", sub: "24 Nov", ink: A, hasTip: false, ...cell(1) },
    { label: "Later", icon: "calendar", n: "1", sub: "PO docs", ink: head, hasTip: false, ...cell(2) },
    { label: "Owner", icon: "user", n: "PM", sub: "Until FM", ink: head, hasTip: true, tipAbout: "Document ownership", tipTitle: "Ownership transfer", tipText: "Assigned PM owns the store document set until handover; then Central FM accepts the handover checklist and owns it.", ...cell(3) }
  ],
  statuses: [
    { name: "Ready to trade", state: "Not reached", note: "PM, Retail, City FM and Central FM read the same status." },
    { name: "PM submission", state: "Awaiting PM", note: "7 calendar days from go-live to submit." },
    { name: "City FM custody", state: "Not open", note: "3 d to sign (no auto-transfer)." }
  ],
  rules: [
    RL("Access & PO terms", "Seen by PM, Project Head, City FM and Central FM. PO commercial terms open to Projects, Procurement, Finance, CEO, CFO and Central FM in handover doc; vendors see only their own files."),
    RL("Versions & calendar", "Nothing is deleted; earlier versions open from each row with maker and IST timestamp. Quality sign-offs 4 and 5 open later in build. Read only; calendar days in IST.")
  ]
};
}
}

export default SiteDocumentsDesk
