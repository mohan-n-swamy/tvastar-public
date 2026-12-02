// GENERATED from "specs/005-tvastra-ch1/design/canvas/Ch1SiteHandover.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch1SiteHandover"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Button, EmptyState, Icon, Input
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch1SiteHandover.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1004}

class Ch1SiteHandover extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1004px"}}>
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
                  {Tc(v,"Southgate 2")}
                </span>
                {"\n    "}
              </a>
              {"\n\n    "}
              <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                {"\n      "}
                <span style={{"display":"block","width":"var(--sp-9)","height":"1.5px","background":"var(--accent)"}} />
                {"\n      "}
                <h1 style={{"margin":"0","fontSize":"var(--ft-7)","lineHeight":"1","fontWeight":"700","color":"var(--text-heading)"}}>
                  {"Site handover"}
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
                      {"Work not saved. Entries stay on this phone."}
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
                    {" 2 photos queued. Confirm waits for upload."}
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
                      {" 5 rent-free days lost; handover claimed Mon 23 Nov*."}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"Rent-free 18 Nov to 18 Dec (30 d) · Buffer 5 of 5 d"}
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
                        <span style={{"fontWeight":"700","color":"var(--text-success)"}}>
                          {"within 43-day plan"}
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
                  <__DS.EmptyState icon={"hard-hat"} title={"Waiting for landlord claim"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Hunting or Retail Head records the claim first; PM confirms on site within 1 to 2 calendar days."}
                    </p>
                    {"\n        "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} icon={"clipboard-check"} block={R(v," yes ")}>
                        {"Say the landlord is ready"}
                      </__DS.Button>
                    </span>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," hasRecord ") ? (<>
                {"\n      "}
                <section aria-label={"PM on-site check"} style={{"borderTop":"1px solid var(--border-default)","paddingTop":"var(--sp-4)","display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Step 2 · PM on site"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"PM window"} title={"1-to-2-day check & camera"} text={"Hunting or Retail Head claim opens a PM confirmation task and Slack link (1 to 2 calendar days: green day 1, amber day 2, red after). Stamped photo first."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n        "}
                  <div role={"table"} aria-label={"Handover status and checks"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Claim / PM pace"}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-success)"}}>
                        {"Mon 23 Nov · Day 1 / 2"}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"color":"var(--text-muted)"}}>
                        {"Landlord wait"}
                      </span>
                      {"\n            "}
                      <span role={"cell"} style={{"fontWeight":"700","color":"var(--text-accent)"}}>
                        {"5 d past target (5 d lost)"}
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)"}}>
                      {"\n            "}
                      <span role={"cell"} style={{"color":"var(--text-heading)","fontWeight":"600"}}>
                        {"2 stamped photos (10:22 IST, 8 m)"}
                      </span>
                      {"\n            "}
                      <a href={"#take-photo"} role={"cell"} style={{"fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Take photo"}
                      </a>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-3) 0","display":"flex","flexDirection":"column","gap":"var(--sp-2)"}}>
                      {"\n            "}
                      <div role={"cell"} style={{"display":"flex","alignItems":"center","justifyContent":"space-between","gap":"var(--sp-2)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-4)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Floor level and finish"}
                        </span>
                        {"\n              "}
                        <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)","fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"\n                "}
                          <span>
                            {"4 / 5"}
                          </span>
                          {"\n                "}
                          <span className="sc-host-x" style={{ display: "contents" }}>
                            <InfoTip about={"Conditions"} title={"Reuse and unmet items"} text={"2 earlier visit results are reused. Not met flags the item directly. Unmet items accepted by Retail Head or moved to the company do not stop handover."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                          </span>
                          {"\n              "}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div role={"cell"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-3)"}}>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"check"} block={R(v," yes ")}>
                            {"Met"}
                          </__DS.Button>
                        </span>
                        {"\n              "}
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Button variant={"secondary"} size={"md"} icon={"triangle-alert"} block={R(v," yes ")}>
                            {"Not met"}
                          </__DS.Button>
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    {Arr(R(v," conditions ")).map((__it, __i) => { const v11 = { ...v, "c": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","gap":"var(--sp-2)","fontSize":"var(--ft-3)"}}>
                          {"\n              "}
                          <span role={"cell"} style={{"color":"var(--text-heading)","fontWeight":"600"}}>
                            {T(v11," c.title ")}
                          </span>
                          {"\n              "}
                          <span role={"cell"} style={S(Rs(v11,["color: "," c.stateInk ","; font-weight: 700; white-space: nowrap"]))}>
                            {T(v11," c.result ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n          "}
                    <span role="row" style={{ display: "contents" }}><span role="cell" style={{ display: "contents" }}>
                    <a href={"Ch1CapexEstimate.dc.html"} style={{"borderTop":"1px solid var(--border-subtle)","minHeight":"44px","display":"flex","alignItems":"center","justifyContent":"space-between","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                      <span>
                        {Tc(v,"Water shortfall estimate (₹85,000, v2)")}
                      </span>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"chevron-right"} size={R(v," sixteen ")} />
                      </span>
                    </a>
                    </span></span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                        {"Confirm site handover"}
                      </__DS.Button>
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Confirm handover"} title={"Claimed date & 30-day clock"} text={"Locks claimed date Mon 23 Nov as handover date (both dates kept). 30-day clock starts at later of design ready and handover to Retail takeover."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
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
                        {"Refuse site handover"}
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
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Task goes to the "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Hunting member who added the site"}
                        </span>
                        {"; waits if away and escalates to Retail Head after "}
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"2 calendar days"}
                        </span>
                        {"."}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Input label={"Reason for refusal"} multiline={R(v," yes ")} rows={R(v," two ")} placeholder={"Example: shutter locked, stock inside"} />
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"x"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                          {"Refuse site handover"}
                        </__DS.Button>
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
                        {"Links & rent start"}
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
                      <span>
                        {"Rent start: not set yet (confirmed at agreement signing)."}
                      </span>
                      {"\n            "}
                      <span>
                        {"Claim log: Mon 23 Nov, 14:10 IST by Hunting (target Wed 18 Nov)."}
                      </span>
                      {"\n            "}
                      <span>
                        {"Construction start (Set Day 1): opens once M2, handover, Design Pack (2.G), Ch 3 POs (3.6) and paid advances (3.7) are in place."}
                      </span>
                      {"\n            "}
                      <a href={"Ch1Blocker.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Open hard blocker"}
                      </a>
                      {"\n            "}
                      <a href={"Ch1HandoverConditions.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        {"Open handover conditions"}
                      </a>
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
const dates = ["10/11", "22/11*", "4/12", "9/12", "25/12", "1/1", "15/1", "16/1", "16/1"];
const names = ["Start", "Site", "Design", "Buy", "Build", "Go-live", "Closure", "Live", "End"];
const inks = [G, G, N, N, N, N, N, N, G];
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
    lineIn: i === 0 ? "transparent" : G, fadeIn: i <= 1 ? "1" : "0.35",
    lineOut: i === 8 ? "transparent" : G, fadeOut: i < 1 ? "1" : "0.35",
    ring: isCur ? c : muted,
    name: names[i], nameInk: isCur || isEnd ? head : muted,
    note: isCur ? "Day 1" : ""
  };
});
const RL = (k, v, v2) => ({ k, v, v2 });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", hasRecord: st !== "empty",
  yes: true, no: false, two: 2, sixteen: 16,
  answerLead: st === "empty" ? "No handover claim yet." : "Claimed Mon 23 Nov (Day 1 of 2).",
  answerRest: st === "empty" ? "Hunting records claim first." : "Check floor level, then confirm.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  conditions: [
    { title: "Power point ready", result: "Met", stateInk: G },
    { title: "Shutter and frontage clear", result: "Met (reused)", stateInk: G },
    { title: "Landlord documents match", result: "Met (reused)", stateInk: G },
    { title: "Water connection", result: "Not met", stateInk: head }
  ],
  rules: [
    RL("Refusal (2 calendar days)", "Refuse only if site is not handed over. 30-day clock stays off.", "Task goes to the Hunting member who added the site; waits if away and escalates to Retail Head after 2 calendar days."),
    RL("Shortfall escalation (2 calendar days)", "VP of Projects and VP of Retail settle within 2 calendar days (no holiday list).", "Landlord wait is shown apart from the 43-day plan."),
    RL("Take back go-ahead (3-day reminder)", "Returns the shortfall to unsorted; Hunting and Retail Head hold sorting it under the 4 cases.", "No day limit; reminder every 3 calendar days while open."),
    RL("Sync and IST", "Synced Tue 24 Nov, 10:40 IST. Confirm waits for photo uploads.", "Away owner routes to manager (refusal waits with creator). Limits use IST calendar days.")
  ]
};
}
}

export default Ch1SiteHandover
