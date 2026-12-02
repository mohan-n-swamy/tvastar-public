// GENERATED from "specs/013-tvastra-reports/design/canvas/SiteDocuments.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "SiteDocuments"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './SiteDocuments.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1226}

class SiteDocuments extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1226px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"var(--sp-4) var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Site documents"}
                </h1>
                {"\n      "}
                {R(v," showMain ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"5 owed"}
                    </span>
                    {", 2 late. Open 15-doc list."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                {R(v," showEmpty ") ? (<>
                  {"\n        "}
                  <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    {"No documents listed yet."}
                  </p>
                  {"\n      "}
                </>) : null}
                {"\n      "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                    {Tc(v,"Southgate 2 · PM owns")}
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Document ownership"} title={"Ownership transfer"} text={"Assigned PM owns the store document set until handover; Central FM accepts the handover checklist and owns it after."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," showAlert ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not refreshed"}>
                      {"Could not refresh documents. Last saved list stays below."}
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
                    {" List saved 10:40 IST."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"file-text"} title={"No documents listed"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","color":"var(--text-body)"}}>
                      {"Documents and photo sets appear here as requested and uploaded."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} icon={"store"}>
                        {"Open store"}
                      </__DS.Button>
                    </span>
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
                        {"4 rent-free days gone before handover; build ends 3 d after rent starts. Buffer 6 of 8 d left."}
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
                <div role={"group"} aria-label={"Owed counts"} style={{"display":"grid","gridTemplateColumns":"repeat(3, minmax(0, 1fr))","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)"}}>
                  {"\n      "}
                  {Arr(R(v," counts ")).map((__it, __i) => { const v10 = { ...v, "c": __it, $index: __i }; return (
                    <React.Fragment key={__i}>
                      {"\n        "}
                      <a href={"#owed"} style={S(Rs(v10,["min-height: 44px; padding: var(--sp-3) var(--sp-2) var(--sp-3) 0; display: flex; flex-direction: column; gap: var(--sp-1); text-decoration: none; border-bottom: 0; border-left: "," c.rule ","; padding-left: "," c.pad ",""]))}>
                        {"\n          "}
                        <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                          {T(v10," c.label ")}
                        </span>
                        {"\n          "}
                        <span style={S(Rs(v10,["font-size: var(--ft-7); line-height: 1; font-weight: 700; color: "," c.ink ",""]))}>
                          {T(v10," c.n ")}
                        </span>
                        {"\n        "}
                      </a>
                      {"\n      "}
                    </React.Fragment>
                  ) })}
                  {"\n    "}
                </div>
                {"\n\n    "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n      "}
                  <a href={"#owed"} style={{"display":"block","textDecoration":"none","borderBottom":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                        {"Open 15-doc list"}
                      </__DS.Button>
                    </span>
                  </a>
                  {"\n      "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <a href={"Ch6HandoverDoc.dc.html"} style={{"flexGrow":"1","display":"block","textDecoration":"none","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                          {"Handover doc"}
                        </__DS.Button>
                      </span>
                    </a>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"City FM custody"} title={"7-day FM custody"} text={"Reads Handover document contents v1 (effective 1 Nov 2026). PM submits in 7 d of go-live; Central FM signs in 7 d (warn D5, custody transfers D7, objections stay open tasks)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n      "}
                  </div>
                  {"\n    "}
                </div>
                {"\n\n    "}
                <section id={"owed"} aria-label={"Owed now"} style={{"display":"flex","flexDirection":"column"}}>
                  {"\n      "}
                  <h2 style={{"margin":"0","paddingBottom":"var(--sp-2)","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n        "}
                    <span>
                      {"Owed (5)"}
                    </span>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Owed documents"} title={"Owed items first"} text={"Owed rows sit bold at top with who owes each and the date asked. Reads TDD Part A checklist and 15-document list v1 (effective 1 Nov 2026); photo sets show counts only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                    <span style={{"marginLeft":"auto","fontSize":"var(--ft-3)","fontWeight":"400","letterSpacing":"0","textTransform":"none","color":"var(--text-muted)"}}>
                      {"TDD Part A v1 (1 Nov 2026)"}
                    </span>
                    {"\n      "}
                  </h2>
                  {"\n      "}
                  <div role={"table"} aria-label={"Owed documents table"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n        "}
                    {Arr(R(v," owedRows ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n          "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={"#open"} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"56px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","borderBottom":"0","textDecoration":"none","color":"var(--text-body)"}}>
                          {"\n            "}
                          <span style={S(Rs(v11,["flex-shrink: 0; width: 22px; padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," r.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n            "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n              "}
                            <div style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              {"\n                "}
                              <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," r.name ")}
                              </span>
                              {"\n                "}
                              <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; font-weight: 700; color: "," r.ink ","; white-space: nowrap"]))}>
                                {T(v11," r.badge ")}
                              </span>
                              {"\n              "}
                            </div>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v11," r.stage ")}
                              {" · Owed by "}
                              <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," r.by ")}
                              </span>
                              {" · Asked "}
                              {T(v11," r.asked ")}
                            </span>
                            {"\n              "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," r.sub ")}
                              {" · Due "}
                              {T(v11," r.due ")}
                            </span>
                            {"\n            "}
                          </div>
                          {"\n          "}
                        </a>
                        </span></span>
                        {"\n        "}
                      </React.Fragment>
                    ) })}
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
                        {"Received (21/26)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div role={"table"} aria-label={"Received by stage"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0"}}>
                      {"\n          "}
                      {Arr(R(v," stageGroups ")).map((__it, __i) => { const v12 = { ...v, "g": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n            "}
                          <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n              "}
                            <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," g.title ")}
                              {" ("}
                              {T(v12," g.sub ")}
                              {")"}
                            </span>
                            {"\n              "}
                            {Arr(R(v12," g.items ")).map((__it, __i) => { const v15 = { ...v12, "it": __it, $index: __i }; return (
                              <React.Fragment key={__i}>
                                {"\n                "}
                                <div role={"cell"} style={{"display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                                  {"\n                  "}
                                  <span style={{"color":"var(--text-body)"}}>
                                    {T(v15," it.name ")}
                                  </span>
                                  {"\n                  "}
                                  <span style={{"color":"var(--text-muted)","whiteSpace":"nowrap"}}>
                                    {T(v15," it.when ")}
                                  </span>
                                  {"\n                "}
                                </div>
                                {"\n              "}
                              </React.Fragment>
                            ) })}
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
                        {"Handover (4), Contents v1 (1 Nov 2026)"}
                      </span>
                      {"\n          "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n        "}
                    </summary>
                    {"\n        "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1. Landlord handover (3/3):"}
                        </span>
                        {" conditions, camera-first record, rent start."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"2. Takeovers (0/2):"}
                        </span>
                        {" Admin (City FM, 2 d) and Retail (2 d), camera first."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"3. FM handover doc (3/10):"}
                        </span>
                        {" Handover contents v1 (effective 1 Nov 2026); 3D, GFC, POs in; 7 collate at go-live."}
                      </span>
                      {"\n          "}
                      <span>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"4. Three statuses (0/3):"}
                        </span>
                        {" Ready to trade, PM submit, FM custody."}
                      </span>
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
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", M = "var(--text-muted)", head = "var(--text-heading)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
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
    nameInk: isCur || isEnd ? head : M, note: isCur ? "D11/16" : ""
  };
});
const none = "0", line = "1px solid var(--border-subtle)";
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  showMain: st !== "empty", showEmpty: st === "empty", showAlert: st === "failed", showOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  stageDots,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  counts: [
    { n: "2", label: "Late", ink: R, rule: none, pad: "0" },
    { n: "2", label: "Today", ink: A, rule: line, pad: "var(--sp-3)" },
    { n: "1", label: "Later", ink: head, rule: line, pad: "var(--sp-3)" }
  ],
  owedRows: [
    { name: "15-document list", stage: "Site", by: "landlord", asked: "17 Nov", sub: "13 of 15 in · v1 (1 Nov 2026)", due: "20 Nov", badge: "+4 d", icon: "alarm-clock", ink: R },
    { name: "RFIs on SDR", stage: "Design", by: "design agency", asked: "19 Nov", sub: "2 open", due: "22 Nov", badge: "+2 d", icon: "alarm-clock", ink: A },
    { name: "Daily update 23 Nov", stage: "Build", by: "vendor", asked: "24 Nov", sub: "12 photos", due: "12:00 IST", badge: "Today", icon: "sun", ink: A },
    { name: "Quality stage 3", stage: "Build", by: "PM", asked: "23 Nov", sub: "10 checks", due: "18:00 IST", badge: "Today", icon: "sun", ink: A },
    { name: "PO documents", stage: "Buy", by: "Procurement", asked: "23 Nov", sub: "Auto on capex", due: "25 Nov", badge: "Owed", icon: "file-text", ink: head }
  ],
  stageGroups: [
    { title: "Site", sub: "6/7", items: [{ name: "Property record v2", when: "2 Nov" }, { name: "TDD A & B + 24 photos", when: "13 Nov" }, { name: "TDD decision v1", when: "16 Nov" }, { name: "Signed agreement v1", when: "17 Nov" }] },
    { title: "Design", sub: "7/8", items: [{ name: "SDR file v1", when: "12 Nov" }, { name: "3D, GFC & unpriced BOQ", when: "20 Nov" }, { name: "Design pack v1", when: "23 Nov" }] },
    { title: "Buy", sub: "4/5", items: [{ name: "Priced BOQ & estimate", when: "20 Nov" }, { name: "Capex approval", when: "23 Nov" }, { name: "Procurement tracker v3", when: "23 Nov" }] },
    { title: "Build", sub: "4/6", items: [{ name: "Schedule v2 (D0 to D18)", when: "16 Nov" }, { name: "DPR 23 Nov (31 photos)", when: "23 Nov" }, { name: "Quality stages 1 & 2", when: "23 Nov" }] }
  ],
  rules: [
    RL("Document set", "Covers the 60 artifacts plus the two master lists (no extra required set). One SDR file row."),
    RL("Versions & access", "Nothing is deleted; earlier versions open with maker and IST time. Read by PM, Project Head, City FM and Central FM."),
    RL("PO terms & calendar", "Vendors see only own files; PO commercial terms follow role access. Calendar days in IST.")
  ]
};
}
}

export default SiteDocuments
