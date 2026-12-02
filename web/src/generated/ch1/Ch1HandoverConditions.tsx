// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1HandoverConditions.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1HandoverConditions"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input, Select
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch1HandoverConditions.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1178}

class Ch1HandoverConditions extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1178px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"padding":"0 var(--sp-5)","display":"flex","flexDirection":"column","flexGrow":"1","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"Main.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Icon name={"chevron-left"} size={R(v," sixteen ")} />
                </span>
                {"\n      "}
                <span>
                  {"My Tasks"}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Handover conditions"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {" "}
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Not saved"}>
                      {"Change not saved. Your entries stay on this phone."}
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
              {R(v," isOffline ") ? (<>
                {"\n      "}
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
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
                    {" Saved 10:40 IST. Confirming needs a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              <section aria-label={"Stage progress"} style={{"margin":"0 calc(-1 * var(--sp-4))","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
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
                <details className={"tv-fold"} style={{"padding":"0 var(--sp-4)"}}>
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
                      <span style={{"position":"absolute","left":"12.5%","width":"6.5%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                      {"\n            "}
                      <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Landlord wait:"}
                      </span>
                      {" 6 rent-free days gone; handover claimed 22 Nov*."}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8 of 8 d"}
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
                          {"near 43-day plan"}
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
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"clipboard-check"} title={"Nothing to confirm yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Landlord conditions appear once TDD Part B lists items to fix."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} icon={"list-checks"} block={R(v," yes ")}>
                        {"Open My Tasks"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasContent ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Confirm conditions"}
                    </__DS.Button>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <InfoTip about={"Confirm conditions"} title={"Step 1.5 close"} text={"No day limit; 3-day reminders. Closing opens Mark shortfalls seen (Finance) and Record signed agreement (Hunting), each reminded every 3 calendar days."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                  </span>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <section id={"records"} aria-label={"Needs you"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Needs you (2 / 5)"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"AI draft and cases"} title={"Drafted from Part B"} text={"Proposed using company AI with data sharing off. Pick 1 of 4 cases: Fixed before signing, Agreement clause, Outside understanding, or Uncovered."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Shortfalls needing action"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n            "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Input label={"Condition (TDD Part B item 31)"} value={"Water tank cleaned and tested"} />
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Select label={"Case"} options={R(v," caseOptions ")} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                      {"\n            "}
                      <div role={"cell"} style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                          {"Seepage in rear wall fixed"}
                        </span>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                          {"Proof v2"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Part B item 14 · Hunting uploaded 2 photos, Mon 23 Nov 16:20 IST."}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason (if returning proof)"} />
                      </span>
                      {"\n            "}
                      <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"badge-check"} block={R(v," yes ")}>
                            {"Accept proof"}
                          </__DS.Button>
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} block={R(v," yes ")}>
                            {"Return proof"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-1)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <a href={"#by-hand"} role={"cell"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"plus"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Add condition by hand"}
                        </span>
                      </a>
                      {"\n            "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <InfoTip about={"Landlord proof"} title={"Versioned proof"} text={"Hunting uploads landlord proof as new versions with prior versions kept. Tvastar sends the landlord nothing."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-1) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                      {"\n            "}
                      <span>
                        {"Other shortfalls (3)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      {Arr(R(v," otherShortfalls ")).map((__it, __i) => { const v12 = { ...v, "p": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <div style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-4)","fontWeight":"600","color":"var(--text-heading)"}}>
                                {T(v12," p.title ")}
                              </span>
                              {"\n                  "}
                              <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," p.dueInk ","; white-space: nowrap"]))}>
                                {T(v12," p.due ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," p.caseName ")}
                              {" · "}
                              {T(v12," p.summary ")}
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
                  <details id={"go-ahead-action"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span>
                        {"Go-ahead (Retail Head)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        {Tc(v,"Westside 4 · Parking bay signage removed (Mon 23 Nov, 15:10 IST).")}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason"} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n            "}
                      <div style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                            {"Take back"}
                          </__DS.Button>
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"x"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                            {"Refuse"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Taking back returns the shortfall to unsorted: Hunting and Retail Head hold re-sorting (no limit, reminder every 3 calendar days)."}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span>
                        {"Holders (5)"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-down"} size={R(v," sixteen ")} />
                      </span>
                      {"\n          "}
                    </summary>
                    {"\n          "}
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)","padding":"var(--sp-2) 0","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      {"\n            "}
                      {Arr(R(v," holders ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <span>
                            <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," h.act ")}
                              {":"}
                            </span>
                            {" "}
                            {T(v12," h.note ")}
                          </span>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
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
                    <div style={{"display":"grid","gridTemplateColumns":"1fr","gap":"var(--sp-3)","padding":"var(--sp-3) 0"}}>
                      {"\n            "}
                      {Arr(R(v," rules ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-2)","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                              {T(v12," r.k ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                              {T(v12," r.v ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v12," r.v2 ")}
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
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              <div style={{"flexGrow":"1"}} />
              {"\n  "}
            </main>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneNav active={"tasks"} commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
          </div>
        </div>
      </div>
    )
  }

renderVals() {
const st = this.props.state ?? "main";
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["10/11", "22/11*", "4/12", "5/12", "23/12", "28/12", "11/1", "12/1", "12/1"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, A, N, N, N, N, N, N, A];
const stages = dates.map((d, i) => {
  const isEnd = i === 0 || i === 8;
  const isCur = i === 1;
  const c = inks[i];
  return {
    date: d, dateInk: i > 1 && !isEnd ? muted : head,
    dot: isCur ? "15px" : (isEnd ? "12px" : "10px"),
    dotW: isEnd ? "3px" : (isCur ? "15px" : "10px"),
    round: isEnd ? "0" : "50%",
    fill: isCur ? "var(--surface-page)" : (isEnd ? c : "transparent"),
    edge: "2px solid " + c,
    halo: isCur ? "2px solid " + c : "0",
    lineIn: i === 0 ? "transparent" : A, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : A, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 3" : ""
  };
});
const RL = (k, v, v2) => ({ k, v, v2 });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", hasContent: st !== "empty", isFailed: st === "failed", isOffline: st === "offline",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No conditions yet." : "Westside 4: 2 shortfalls need action.",
  answerRest: st === "empty" ? "Appears after TDD Part B." : (st === "offline" ? "Offline. Confirming and decisions held." : "Pick 1 case, review 1 proof, confirm."),
  caseOptions: ["Pick a case", "Fixed before signing", "Agreement clause", "Outside understanding", "Uncovered, Retail Head goes ahead"],
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  otherShortfalls: [
    { title: "Rear shutter replaced", caseName: "Outside understanding", due: "1 d late", dueInk: R, summary: "Retail Head agreed Fri 20 Nov. Due Mon 23 Nov; Hunting follows up." },
    { title: "Parking bay signage removed", caseName: "Uncovered", due: "Evaluating", dueInk: head, summary: "Project Head checking. Escalates to both VPs (2 calendar days)." },
    { title: "Power load raised to 25 kW", caseName: "Agreement clause", due: "Matched", dueInk: G, summary: "Clause 7.2 matched. Hunting confirms carry into Melento." }
  ],
  holders: [
    { act: "Confirm", note: "You, now (reminder every 3 days)." },
    { act: "Acknowledge", note: "Hunting team, after you confirm." },
    { act: "Carry to Melento", note: "Hunting team, clause cases only." },
    { act: "Closes", note: "Opens Finance mark seen and Hunting signed agreement (3-day reminders)." },
    { act: "Fitment score values", note: "Kept by Project Head in Settings (awaited); scores Hunting from shortfalls." }
  ],
  rules: [
    RL("Outside understanding (2 days)", "When Hunting records an outside understanding, Retail Head gets an Agree or refuse task and Slack link (due in 2 calendar days).", "Pending promised fixes do not hold signing."),
    RL("VP escalation (2 days)", "Rejected uncovered go-aheads go to VP of Projects and VP of Retail.", "Settled within 2 calendar days; missed alerts both on Slack."),
    RL("Blocked acts and IST", "Closed when M1 is not current, a freeze holds the store, or offline (last sync 10:40 IST).", "Away owner routes to reporting manager. Limits use IST calendar days.")
  ]
};
}
}

export default Ch1HandoverConditions
