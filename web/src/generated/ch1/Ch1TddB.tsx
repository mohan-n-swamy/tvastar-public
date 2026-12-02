// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1TddB.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1TddB"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, Checkbox, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch1TddB.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1384}

class Ch1TddB extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1384px"}}>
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
                  {"TDD Part B"}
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
                      {"Last change was not saved. Your checks stay on this phone."}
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
                    {" 3 photos queued. Risk note and submit need connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"clipboard-check"} title={"Part B is not open yet"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Part B opens when Hunting sends Part A and you are assigned."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} iconAfter={"arrow-right"}>
                        {"Open My Tasks"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showMain ") ? (<>
                {"\n      "}
                <section aria-label={"Stage progress"} style={{"margin":"0 calc(-1 * var(--sp-4))","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                  {"\n        "}
                  <div role={"list"} aria-label={"Store stages"} style={{"display":"grid","gridTemplateColumns":"repeat(9, minmax(0, 1fr))"}}>
                    {"\n          "}
                    {Arr(R(v," stages ")).map((__it, __i) => { const v11 = { ...v, "s": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"listitem"} style={{"display":"flex","flexDirection":"column","alignItems":"center","gap":"var(--sp-1)","minWidth":"0"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["font-size: var(--ft-2); line-height: 1.272; font-weight: 700; color: "," s.dateInk ","; white-space: nowrap"]))}>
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
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-4)"}}>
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
                        <span style={{"position":"absolute","left":"12.5%","width":"6.5%","top":"5px","height":"8px","boxSizing":"border-box","borderRadius":"var(--r-pill)","background":"var(--surface-inset)","border":"1px dashed var(--text-muted)"}} />
                        {"\n              "}
                        <span style={{"position":"absolute","left":"50%","top":"4px","width":"0","height":"0","borderLeft":"5px solid transparent","borderRight":"5px solid transparent","borderBottom":"9px solid var(--text-heading)"}} />
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Landlord wait:"}
                        </span>
                        {" 6 rent-free days gone; handover claimed 22 Nov*."}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 8 of 8 d"}
                      </span>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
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
                          <span style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                            {"past 43-day plan"}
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
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")}>
                    {"Record next check"}
                  </__DS.Button>
                </span>
                {"\n\n      "}
                <section aria-label={"Needs attention"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Checks"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Needs attention"} title={"58 checks and photos"} text={"58 items and Blocker tags come from Project Head template with no overall rating. Camera opens first; missing photo or location stays draft."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Readings needing attention"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","color":"var(--text-muted)"}}>
                        {"\n              "}
                        <span>
                          {"Time / Progress"}
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <InfoTip about={"Time used"} title={"3-day limit and SDR"} text={"Part B has 3 calendar days from Part A (sent Tue 17 Nov). Pre-assign days sit with Project Head. SDR runs alongside and does not gate Part C."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                        </span>
                        {"\n            "}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-danger)"}}>
                        {"5 / 3 d · 46 / 58 · 38 / 40"}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    {Arr(R(v," readings ")).map((__it, __i) => { const v11 = { ...v, "r": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                        <a href={R(v11," r.href ")} style={{"display":"flex","alignItems":"flex-start","gap":"var(--sp-3)","minHeight":"52px","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","color":"var(--text-body)","borderBottom":"0"}}>
                          {"\n              "}
                          <span style={S(Rs(v11,["flex-shrink: 0; width: 22px; padding-top: var(--sp-1); color: "," r.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," r.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <div style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","lineHeight":"1.272","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," r.title ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                              {T(v11," r.line ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span style={S(Rs(v11,["flex-shrink: 0; font-size: var(--ft-3); font-weight: 700; color: "," r.figInk ","; text-align: right; white-space: nowrap"]))}>
                            {T(v11," r.fig ")}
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
                <section id={"shortfalls"} aria-label={"Shortfalls"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                    {"Shortfalls (2)"}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Shortfall list"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    {Arr(R(v," shortfalls ")).map((__it, __i) => { const v11 = { ...v, "sf": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","alignItems":"baseline","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v11," sf.title ")}
                            </span>
                            {"\n                "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); font-weight: 700; color: "," sf.stateInk ","; white-space: nowrap"]))}>
                              {T(v11," sf.state ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                            {T(v11," sf.fixCause ")}
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                            {T(v11," sf.proof ")}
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
                <section id={"risk"} aria-label={"Risk note"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Risk"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Risk note"} title={"Risk note gate"} text={"Non-compliant or Conditional Blocker adds CFO and requires PM confirmation online. Holds CFO and M1 while other reviewers can act."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Risk note details"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <div role={"row"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                        {"Load below limit (4 kW vs 5 kW)"}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                        {"Landlord upgrades supply · Draft v2, 10:20 IST."}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"}>
                      {"\n            "}
                      <span className="sc-host-x" role="cell" style={{ display: "contents" }}>
                        <__DS.Checkbox label={"I have reviewed this risk note (draft v2)"} disabled={R(v," isOffline ")} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <section aria-label={"Submit"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"secondary"} size={"lg"} icon={"file-check"} block={R(v," yes ")} disabled={R(v," yes ")}>
                        {"Submit Part B"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Submit Part B"} title={"When Submit opens"} text={"Closed if template missing (Project Head holds), reading, photo or location missing (PM holds), or offline for risk-note confirmation. Opens Part C reviews together (1 day each)."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div role={"table"} aria-label={"Submit status"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                      <span role="cell">
                      {T(v," submitBlocked ")}
                      </span>
                    </div>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <a href={"Ch1Blocker.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","fontWeight":"600","borderBottom":"0"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"ban"} size={R(v," sixteen ")} />
                    </span>
                    {"\n          "}
                    <span style={{"flexGrow":"1"}}>
                      {"Open hard blocker"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                    </span>
                    {"\n        "}
                  </a>
                  {"\n      "}
                </section>
                {"\n\n      "}
                <div style={{"display":"flex","flexDirection":"column"}}>
                  {"\n        "}
                  <details id={"revision-points"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-default)","padding":"var(--sp-2) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Revisions (1)"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-3) 0","borderTop":"1px solid var(--border-subtle)"}}>
                      {"\n            "}
                      <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Point 1 (Open): Rear-yard clearance sketch"}
                        </span>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Project Head, Thu 19 Nov, 16:10 IST."}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reply to point 1"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"Reply or describe corrected file"} />
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} block={R(v," yes ")}>
                          {"Attach corrected file"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                          {"Resubmit corrections"}
                        </__DS.Button>
                      </span>
                      {"\n            "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Point 2 (Answered): Load meter photo"}
                        </span>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-success)"}}>
                          {"meter-load-v2.jpg, Thu 19 Nov, 17:40 IST."}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n\n        "}
                  <details id={"checks"} className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                        {"All 58 checks & Part A"}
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
                    <div style={{"display":"flex","flexDirection":"column"}}>
                      {"\n            "}
                      <a href={"Ch1TddA.dc.html"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                        <span style={{"flexGrow":"1"}}>
                          {"Read Part A (property & 15 docs)"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      {"\n            "}
                      <a href={"#all58"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                        <span style={{"flexGrow":"1"}}>
                          {"All 58 checks and Blocker tags"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      {"\n            "}
                      <a href={"#reason"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                        <span style={{"flexGrow":"1"}}>
                          {"One reason for matching checks"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
                      {"\n            "}
                      <a href={"#diff"} style={{"display":"flex","alignItems":"center","gap":"var(--sp-3)","minHeight":"44px","borderTop":"1px solid var(--border-subtle)","textDecoration":"none","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                        <span style={{"flexGrow":"1"}}>
                          {"Version diff and history"}
                        </span>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                        </span>
                      </a>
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
const G = "var(--text-success)", A = "var(--text-accent)", R = "var(--text-danger)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)", faint = "var(--text-faint)";
const dates = ["10/11", "22/11*", "4/12", "5/12", "23/12", "28/12", "11/1", "12/1", "12/1"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, R, N, N, N, N, N, N, R];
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
    lineIn: i === 0 ? "transparent" : R, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : R, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 5" : ""
  };
});
const RL = (k, v, v2) => ({ k, v, v2 });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showMain: st !== "empty",
  yes: true, no: false, two: 2, sixteen: 16,
  answerLead: st === "empty" ? "Part B is not open." : "Southgate 2: 12 of 58 left, 2 d late.",
  answerRest: st === "empty" ? "Opens after Part A." : (st === "offline" ? "Risk note pending. Checks save on phone." : "Risk note pending. Read area next."),
  submitBlocked: st === "offline" ? "Offline: risk-note confirmation and Submit held." : "Blocked (PM holds): 12 checks, 2 photos, risk note.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  readings: [
    { icon: "triangle-alert", ink: head, title: "Load (Blocker)", line: "4 kW vs 5 kW limit. Non-compliant; adds CFO.", href: "#load", fig: "4 kW", figInk: R },
    { icon: "clock", ink: faint, title: "Area and height", line: "Limits 350 sq ft and 10 ft. Not read.", href: "#area", fig: "Open", figInk: muted },
    { icon: "camera", ink: head, title: "Missing photos (2)", line: "Roof access (no photo), shutter (no location).", href: "#roof", fig: "2 drafts", figInk: head }
  ],
  shortfalls: [
    { title: "Load below 5 kW (4 kW)", state: "Non-compliant", stateInk: R, fixCause: "Fix: 5 kW upgrade · Cause: Undersized meter.", proof: "PM, Tue 24 Nov 09:52 IST · 1 photo" },
    { title: "Rear wall damp", state: "Conditional", stateInk: A, fixCause: "Fix: Waterproof coat · Cause: Unsealed pipe joint.", proof: "PM, Tue 24 Nov 10:08 IST · 2 photos" }
  ],
  rules: [
    RL("Marks and send-backs", "Marks: Compliant, Non-compliant, Conditional, or N/A.", "On send-back, only requester and affected approvers review again."),
    RL("Offline and sync", "Saved on phone; 3 photos uploading. Last sync 10:40 IST.", "Confirming risk note and Submit require a connection."),
    RL("Freeze and IST", "A hard blocker freezes progression, not evidence work.", "Away owner routes to reporting manager. Limits use IST calendar days.")
  ]
};
}
}

export default Ch1TddB
