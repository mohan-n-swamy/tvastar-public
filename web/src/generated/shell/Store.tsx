// GENERATED from "specs/004-tvastra-shared/design/canvas/Store.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Store"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Meter
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import StageSteps from '../shared/StageSteps'
import './Store.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1240}

class Store extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1240px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"Board.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"Board"}
              </a>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Could not refresh. Your last entry is kept."}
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
                    {" Cached 10:40 IST · 2 photos queued."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {Tc(v,"Midtown 3")}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)","maxWidth":"none"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"store"} title={"No store records yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Timeline, documents, snags and POs appear as chapters progress."}
                    </p>
                    {"\n        "}
                    <a href={"Main.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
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
                {"\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
                  {"\n\n      "}
                  <section aria-label={"Stage progress"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","margin":"0 calc(var(--sp-3) * -1)"}}>
                    {"\n        "}
                    <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                      {"\n          "}
                      {Arr(R(v," stages ")).map((__it, __i) => { const v12 = { ...v, "s": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n              "}
                            <span style={S(Rs(v12,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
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
                    <div style={{"padding":"0 var(--sp-3)","display":"flex","alignItems":"flex-start","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                      {"\n          "}
                      <details className={"tv-fold"} style={{"flexGrow":"1"}}>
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
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {"Rent-free loss:"}
                            </span>
                            {" 4 days gone before handover; build ends 3 days after rent starts."}
                          </span>
                          {"\n              "}
                          <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 6/8 d left"}
                          </span>
                          {"\n              "}
                          <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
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
                            {"\n                "}
                            <span>
                              {"Line: "}
                              <span style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                                {"past usual pace"}
                              </span>
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </details>
                      {"\n          "}
                      <span style={{"minHeight":"44px","display":"inline-flex","alignItems":"center"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Stage line"} title={"16-day build and 4.S gate"} text={"10 d design; 16-day build (Day 1 to Day 16, 5 hold points, Day 16 sign-off) starts after M2, handover, Design Pack and Ch 3 POs & advances. 4 d landlord wait sits apart."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </section>
                  {"\n\n      "}
                  <a href={"../../008-tvastra-ch4/design/canvas/Ch4Today.dc.html"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Today"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n\n      "}
                  <div role={"group"} aria-label={"Headline figures"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-3) var(--sp-2) var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"30 d"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"30-day clock"} title={"30-day max clock"} text={"Starts at the later of landlord handover and PM pack review done; ends at Retail takeover (after Day 16, Sun 29 Nov). PM checklist 14/22 auto-ticks."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"18/30"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"29 Nov"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-3) var(--sp-2)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Issues"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-danger)"}}>
                        {"5"}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"1 gap"}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div style={{"padding":"var(--sp-3) 0 var(--sp-3) var(--sp-2)","borderLeft":"1px solid var(--border-subtle)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n          "}
                      <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {"Ordered"}
                        </span>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Purchase orders"} title={"External PO uploads & access"} text={"POs are made outside and uploaded as item-wise Excel files; BOQ items show PO uploaded or not. Verified PIs and bills pass to Finance's tracker (no pay promises). Compliance sees PO number, date and status only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-6)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                        {Tc(v,"₹24 L")}
                      </span>
                      {"\n          "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {Tc(v,"Est ₹26 L")}
                      </span>
                      {"\n        "}
                    </div>
                    {"\n      "}
                  </div>
                  {"\n\n      "}
                  <section id={"issues"} aria-label={"Issues"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-3)","paddingBottom":"var(--sp-2)"}}>
                      {"\n          "}
                      <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Open issues"}
                      </h2>
                      {"\n          "}
                      <a href={"../../013-tvastra-reports/design/canvas/RiskRegisterDesk.dc.html"} style={{"fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Risks"}
                      </a>
                      {"\n        "}
                    </div>
                    {"\n        "}
                    <div role={"table"} aria-label={"Issues table"} style={{"display":"flex","flexDirection":"column"}}>
                      {"\n          "}
                      <div role={"row"} style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 78px","gap":"var(--sp-2)","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"\n            "}
                        <span role={"cell"}>
                          {"Issue"}
                        </span>
                        <span role={"cell"} style={{"textAlign":"right"}}>
                          {"State"}
                        </span>
                        {"\n          "}
                      </div>
                      {"\n          "}
                      {Arr(R(v," issues ")).map((__it, __i) => { const v12 = { ...v, "is": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                          <a href={R(v12," is.href ")} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                            {"\n              "}
                            <div style={{"display":"grid","gridTemplateColumns":"minmax(0, 1.5fr) 78px","gap":"var(--sp-2)","alignItems":"baseline"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," is.title ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," is.ink ","; text-align: right"]))}>
                                {T(v12," is.state ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," is.note ")}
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
                  <div style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Steps & actions (7)"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <div style={{"display":"flex","flexWrap":"wrap","gap":"var(--sp-3)","fontSize":"var(--ft-3)","fontWeight":"600"}}>
                          {"\n              "}
                          <a href={"../../013-tvastra-reports/design/canvas/ProjectTimeline.dc.html"}>
                            {"Timeline"}
                          </a>
                          {"\n              "}
                          <a href={"../../013-tvastra-reports/design/canvas/SiteDocuments.dc.html"}>
                            {"Site docs"}
                          </a>
                          {"\n              "}
                          <a href={"../../013-tvastra-reports/design/canvas/PhotoReview.dc.html"}>
                            {"Photos (36)"}
                          </a>
                          {"\n              "}
                          <a href={"Main.dc.html"}>
                            {"My Tasks"}
                          </a>
                          {"\n            "}
                        </div>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <StageSteps size={"phone"} stage={"build"} theme={R(v," theme ")} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                        {Arr(R(v," actions ")).map((__it, __i) => { const v13 = { ...v, "a": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <a href={R(v13," a.href ")} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-3)","padding":"var(--sp-2) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","borderBottom":"0","fontSize":"var(--ft-3)"}}>
                              {"\n                "}
                              <span style={{"fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v13," a.title ")}
                              </span>
                              {"\n                "}
                              <span style={{"color":"var(--text-muted)","whiteSpace":"nowrap"}}>
                                {T(v13," a.right ")}
                              </span>
                              {"\n              "}
                            </a>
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
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Compliance, POs & history"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Meter value={R(v," ten ")} max={R(v," eleven ")} tone={"var(--text-accent)"} label={"Section K: 10 of 11 done (Fire NOC copy open 8 d)"} />
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Milestones:"}
                          </span>
                          {" M2 Tue 27 Oct · Handover Thu 6 Nov · Design accepted Wed 11 Nov · Pack review Thu 12 Nov."}
                        </span>
                        {"\n            "}
                        {Arr(R(v," poRows ")).map((__it, __i) => { const v13 = { ...v, "p": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," p.title ")}
                                {" · "}
                                {T(v13," p.key ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," p.detail ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n            "}
                          </React.Fragment>
                        ) })}
                        {"\n            "}
                        {Arr(R(v," timeline ")).map((__it, __i) => { const v13 = { ...v, "ev": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n              "}
                            <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v13," ev.when ")}
                                {" · "}
                                {T(v13," ev.what ")}
                              </span>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v13," ev.p1 ")}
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
                    <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-danger)"}}>
                          {"Cancel or undo store"}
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Retail Head only (mandatory reason, live connection required)."}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Cancel shows before go-live (1-day PO cancel tasks); Close shows once live (Central FM 3-day asset reminder)."}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Undo cancel or close (1 calendar day):"}
                          </span>
                          {" never refused because downstream work already ran. Restores prior state and active open tasks."}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                          <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                            {"Already-run records on undo:"}
                          </span>
                          {" any cancelled PO or moved/written-off asset stays in history and lists here to put right manually (none on this active store)."}
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Closes unacted PO tasks or FM reminders; notifies Procurement or Central FM once. Final after 1 day (no reopen; return at TDD Part A)."}
                        </span>
                        {"\n            "}
                        {R(v," notLive ") ? (<>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                              {"Cancel store"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </>) : null}
                        {"\n            "}
                        {R(v," isLive ") ? (<>
                          {"\n              "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <__DS.Button variant={"secondary"} size={"md"} icon={"ban"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                              {"Close store"}
                            </__DS.Button>
                          </span>
                          {"\n            "}
                        </>) : null}
                        {"\n            "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} block={R(v," yes ")} disabled={R(v," yes ")}>
                            {"Undo cancel or close"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                        <span style={{"fontSize":"var(--ft-2)","color":"var(--text-muted)"}}>
                          {"Undo opens only within 1 calendar day of Cancel or Close."}
                        </span>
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
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                  {"\n\n    "}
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["20/10", "6/11", "8/11", "12/11", "28/11", "2/12", "16/12", "17/12", "17/12"];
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
  isLive: false, notLive: true, yes: true, no: false, sixteen: 16, ten: 10, eleven: 11,
  answerLead: st === "empty" ? "No records yet." : "Build (Day 11/16), 2 days over pace.",
  answerRest: st === "empty" ? "Open My Tasks." : "Behind, PM.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  issues: [
    { title: "Weather claim flagged", state: "Flagged", ink: R, note: "2 d old · Held by PM · No site/date proof", href: "#event-detail" },
    { title: "Snags open (3)", state: "Open", ink: A, note: "4 d old · Held by vendor · 1 fix waits for PM", href: "#snag-work" },
    { title: "Flooring delay, Day 10", state: "Waiting", ink: muted, note: "1 d old · PM decides within 2 d", href: "#event-detail" },
    { title: "Returned BOQ line 4", state: "Returned", ink: A, note: "1 d old · Held by maker to correct", href: "Revision.dc.html" },
    { title: "Plaster date wrong, Day 9", state: "Vendor", ink: muted, note: "1 d old · Vendor to correct or answer", href: "#event-detail" }
  ],
  actions: [
    { title: "Correct returned work", right: "Returned", href: "Revision.dc.html" },
    { title: "Open snag work (3 open)", right: "1 fix waits", href: "#snag-work" },
    { title: "Design change request", right: "Open form", href: "#design-change" },
    { title: "Design set v2 (3D, GFC, BOQ)", right: "Passed", href: "../../006-tvastra-ch2/design/canvas/Ch2Render.dc.html" },
    { title: "Handover document", right: "City FM 3 d", href: "#handover-doc" },
    { title: "180-day event photos", right: "Live store", href: "#event-photos" },
    { title: "Lessons library", right: "At closure", href: "Lessons.dc.html" }
  ],
  poRows: [
    { title: "PO-BLR-03-01 Civil & interiors (Excel uploaded)", key: "₹18,00,000", detail: "Uploaded proof · Finance tracker: ₹6 L GC advance paid (UTR 4317820911)." },
    { title: "PO-BLR-03-02 HVAC & electrical (Excel uploaded)", key: "₹6,00,000", detail: "Uploaded proof · Finance tracker: zero advance recorded (no pay promise)." },
    { title: "Signage package (BOQ: PO not uploaded)", key: "₹2,00,000", detail: "External PO Excel not uploaded yet · 3-day clock with Procurement." },
    { title: "Extra work: glass partition", key: "PO-BLR-03-01 v2", detail: "Approved by Project Head Fri 20 Nov. Revised PO Excel uploaded." }
  ],
  timeline: [
    { when: "Mon 23 Nov, 17:45", what: "Day 10 flooring delay explained", p1: "PM decides in 2 d. Proof: 2 challan photos." },
    { when: "Mon 23 Nov, 12:10", what: "Day 9 plaster date reported wrong", p1: "With vendor to correct or answer." },
    { when: "Sun 22 Nov, 11:10", what: "Weather claim flagged", p1: "No independent site/date proof attached." },
    { when: "Fri 13 Nov, 09:30", what: "Day 1 build started (16-day plan)", p1: "4.S met: M2, handover, Design Pack, Ch 3 PO Excels & advances. Sign-off Day 16." },
    { when: "Thu 6 Nov, 11:20", what: "Landlord handover confirmed", p1: "4-day wait sits apart from build timeline." }
  ],
  rules: [
    RL("Build & delays", "16-day build (Day 1 to Day 16, 39 activities, 5 hold points, Day 16 sign-off). PM alone decides delay claims in 2 d; Project Head reads only."),
    RL("Compliance", "Central FM sets Section K to Applied, Received, Refused or Resolved. Refusal freezes go-live."),
    RL("Handover custody", "PM submits handover doc in 7 d of go-live; City FM / Admin rep signs in 3 calendar days to accept custody. No automatic unsigned transfer."),
    RL("History & Finance", "History is read-only; nothing is deleted. Verified PIs and bills pass to the Finance tracker (no pay promises). Design agency invoicing stays outside Tvastar."),
    RL("Store manager & opening team", "City Head assigns Store managers across stores. Opening team members read assigned stores and finish handed items (no commercials).")
  ]
};
}
}

export default Store
