// GENERATED from "specs/010-tvastra-ch6/design/canvas/Ch6ClosureDesk.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch6ClosureDesk"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, NavRail, TopBar
import InfoTip from '../shared/InfoTip'
import './Ch6ClosureDesk.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":1280,"height":1426}

class Ch6ClosureDesk extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"row","maxWidth":"1280px","minHeight":"1426px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <__DS.NavRail groups={R(v," railGroups ")} active={"tasks"} header={"Tvastar"} footer={"PM"} />
            </span>
            {"\n\n  "}
            <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column"}}>
              {"\n    "}
              <span className="sc-host-x" style={{ display: "contents" }}>
                <__DS.TopBar title={"Closure status"} breadcrumbs={Tc(v,"Tasks / Northwood 1 / Closure status")} subtitle={Tc(v,"PM · Northwood 1, Bengaluru · Tue 24 Nov 2026, 10:40 IST")} />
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
                {R(v," showFailed ") ? (<>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)","alignItems":"flex-start"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Alert tone={"danger"} title={"Not saved"}>
                        {"Your entry stays on this device."}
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
                      {" Saved status shown below (read-only)."}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </>) : null}
                {"\n\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"var(--measure)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.EmptyState icon={"clipboard-check"} title={"No closure to show"}>
                      {"\n          "}
                      <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        {"Shows commercial and technical closure once bills, NDCs and handover begin."}
                      </p>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} icon={"chevron-left"}>
                          {"Back to store"}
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
                            {" 4 days gone before handover; build ended 3 days after rent started."}
                          </span>
                          {"\n              "}
                          <span style={{"color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec"}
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
                            <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                              {"within 43-day plan"}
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
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(4, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) var(--sp-4) var(--sp-4) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Bills paid"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Bills paid"} title={"Due-now clearance"} text={Tc(v,"Paid requires Finance-confirmed due-now clearance. Withheld retention (₹40,000) stays tracked separately and never blocks Paid or Chapter 6 closure.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"Ch6PaymentDesk.dc.html"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-accent)"}}>
                          {"1 of 2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {Tc(v,"₹2,60,000 due Fri 27 Nov")}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"NDCs in"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"NDCs in"} title={"Commercial closure gate"} text={"Commercial closure finishes when every bill is Paid and every vendor's signed NDC is received. NDC has no day limit; tool reminds every 3 days."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"Ch6NdcDesk.dc.html"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-accent)"}}>
                          {"1 of 2"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"1 held by PM"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Technical"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Technical closure"} title={"City FM custody"} text={"City FM signs handover within 3 calendar days of PM submit and owns the store document set; custody never auto-transfers."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"Ch6HandoverDocDesk.dc.html"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-success)"}}>
                          {"Signed"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"Central FM · Mon 23 Nov"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"minHeight":"44px","padding":"var(--sp-4) 0 var(--sp-4) var(--sp-4)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Open tasks"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Open handover tasks"} title={"Non-blocking tasks"} text={"Accepted administrative gaps and FM objections remain open tasks with owners without holding technical closure open."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <a href={"Ch6HandoverDocDesk.dc.html"} style={{"minHeight":"44px","display":"flex","flexDirection":"column","gap":"var(--sp-2)","textDecoration":"none","borderBottom":"0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1"}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                          {"AC warranty · PM"}
                        </span>
                        {"\n          "}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section aria-label={"Actions"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-4)","flexWrap":"wrap"}}>
                    {"\n        "}
                    <a href={"Ch6NdcDesk.dc.html"} style={{"textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"}>
                          {"Open NDC"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n        "}
                    <a href={"Ch6BillCheckDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Outstanding bill"}
                    </a>
                    {"\n        "}
                    <a href={"Ch6PaymentDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Payment status"}
                    </a>
                    {"\n        "}
                    <a href={"Ch6HandoverDocDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Handover"}
                    </a>
                    {"\n        "}
                    <a href={"Ch6RetentionDesk.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {Tc(v,"Retention (₹40,000)")}
                    </a>
                    {"\n        "}
                    <a href={"#review"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Store review"}
                    </a>
                    {"\n        "}
                    <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <a href={"#lessons"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Open lessons"}
                      </a>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Open lessons"} title={"Closure lessons review (Release 3)"} text={"Completed Chapter 6 closure opens an in-tool task on My Tasks and a Slack link for Project Head to Lessons learnt library for one review, with no deadline; later lessons append dated."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n        "}
                    </span>
                    {"\n        "}
                    <a href={"#store"} style={{"marginLeft":"auto","minHeight":"44px","display":"inline-flex","alignItems":"center","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      {"Back to store"}
                    </a>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <section aria-label={"Handover files"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                      {"Handover files (3)"}
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Handover files table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"26px 160px minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"} />
                        <span role={"cell"}>
                          {"Version"}
                        </span>
                        <span role={"cell"}>
                          {"Status"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Stamp"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," files ")).map((__it, __i) => { const v12 = { ...v, "f": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={"Ch6HandoverDocDesk.dc.html"} style={{"display":"grid","gridTemplateColumns":"26px 160px minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"center","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","color":"var(--text-body)"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["color: "," f.ink ","; display: inline-flex"]))}>
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Icon name={R(v12," f.icon ")} size={R(v12," sixteen ")} />
                              </span>
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," f.ver ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," f.text ")}
                            </span>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," f.ink ","; text-align: right"]))}>
                              {T(v12," f.stamp ")}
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
                  <section id={"review"} aria-label={"Store review"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <h2 style={{"margin":"0","borderTop":"1px solid var(--border-default)","padding":"var(--sp-4) 0 var(--sp-3)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      <span>
                        {"Store review (6 sections)"}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Store review"} title={"Auto-built at go-live (Release 3)"} text={"Auto-compiled at City Head go-live independently of lessons; later evidence adds a new version with source links and pending actuals."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                    </h2>
                    {"\n        "}
                    <div role={"table"} aria-label={"Store review table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"240px minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Section"}
                        </span>
                        <span role={"cell"}>
                          {"Summary"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"Source"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," review ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"grid","gridTemplateColumns":"240px minmax(0, 1.4fr) 160px","gap":"var(--sp-4)","alignItems":"baseline","minHeight":"44px","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," r.lead ")}
                            </span>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.text ")}
                            </span>
                            {"\n              "}
                            <a href={"#source"} role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textAlign":"right","textDecoration":"none","borderBottom":"0"}}>
                              {T(v12," r.src ")}
                            </a>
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"What happened (4 events)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        {Arr(R(v," events ")).map((__it, __i) => { const v13 = { ...v, "e": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," e.d ")}
                                {":"}
                              </span>
                              {" "}
                              {T(v13," e.t ")}
                            </span>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)";
const hd = "var(--text-heading)", mu = "var(--text-muted)";
const dates = ["20 Oct", "6 Nov", "8 Nov", "9 Nov", "2 Dec", "5 Dec", "19 Dec", "20 Dec", "20 Dec"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, G, A, G, G, G, G, N, G];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 6;
  const isDone = i < 6;
  const c = inks[i];
  return {
    date: d,
    dateInk: i > 6 && !isEnd ? mu : hd,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isDone || isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : G,
    fadeIn: i <= 6 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G,
    fadeOut: i < 6 ? "1" : "0.35",
    ring: isCur ? c : mu,
    name: names[i],
    nameInk: isCur || isEnd ? hd : mu,
    note: isCur ? "8 d" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showFailed: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No closure to show yet." : "Commercial closure open; technical closure done.",
  answerRest: st === "empty" ? "Return to store." : "Next: Open NDC. Open lessons awaits Project Head review at close.",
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
  files: [
    { icon: "file-check", ink: G, ver: "Version 2", text: "Current · Signed by Central FM, Mon 23 Nov", stamp: "Use this" },
    { icon: "hourglass", ink: A, ver: "Version 3", text: "Pending Central FM review · Tue 24 Nov", stamp: "Do not use yet" },
    { icon: "history", ink: mu, ver: "Version 1", text: "Submitted Fri 20 Nov · Replaced by v2", stamp: "Do not use" }
  ],
  review: [
    { lead: "Gates, planned vs actual", text: "9 of 11 gates have actuals; 2 pending.", src: "Gate dates" },
    { lead: "Lost time and gate holder", text: "6 days lost; pending for 2 gates.", src: "Gate holders" },
    { lead: "Approved delays and causes", text: "2 delays approved, each with cause.", src: "Delay approvals" },
    { lead: "Revisions", text: "3 revisions, each with date.", src: "Revision log" },
    { lead: "Snags by element", text: "Pending final snag count.", src: "Snag list" },
    { lead: "Cost variance by package", text: "Pending; 1 bill part paid.", src: "Final bills" }
  ],
  events: [
    { d: "Mon 16 Nov, 11:00", t: "Final bill raised for payment (due now ₹6,60,000)." },
    { d: "Thu 19 Nov, 15:30", t: "Finance recorded ₹4,00,000 part payment (ref 4821)." },
    { d: "Mon 23 Nov, 16:20", t: "Central FM signed handover v2; technical closure done." },
    { d: "Tue 24 Nov, 10:40", t: "Commercial closure open; waiting on ₹2,60,000 and 1 NDC." }
  ],
  rules: [
    RL("Automatic closure", "Chapter 6 closes automatically once every bill is Paid, every vendor NDC is received and handover is signed, with no PM confirmation or visit."),
    RL("Role visibility", "City FM sees handover and technical closure only, with no payment, NDC, commercial or retention access. PM, Project Head, VP of Projects and Finance see commercial status within access."),
    RL("Out of office and calendar", "Owner tasks route to reporting manager when out of office. All limits count calendar days in IST.")
  ]
};
}
}

export default Ch6ClosureDesk
