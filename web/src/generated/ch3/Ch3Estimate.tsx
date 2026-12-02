// GENERATED from "specs/007-tvastra-ch3/design/canvas/Ch3Estimate.dc.html" by ops/dc-to-tsx.mjs — do not edit.
// Regenerate:  node ops/dc-to-tsx.mjs "Ch3Estimate"
// @ts-nocheck
import * as React from 'react'
import { DCLogic, R, Rs, S, T, Tc, Arr, HostStyle, DcProps } from '../../dc-runtime'
import { DS as __DS } from '../../design-system' // Alert, Badge, Button, EmptyState, Icon
import InfoTip from '../shared/InfoTip'
import PhoneHeader from '../shared/PhoneHeader'
import PhoneNav from '../shared/PhoneNav'
import './Ch3Estimate.pseudo.css'

export const FIXTURE_PROPS = {
  "theme": "dark",
  "state": "main"
}

export const PREVIEW = {"width":390,"height":1640}

class Ch3Estimate extends DCLogic {
  render() {
    const v = this.vals()
    return (
      <div id="dc-root">
        <div className="sc-host">
          <div data-theme={R(v," theme ")} style={{"width":"100%","boxSizing":"border-box","background":"var(--surface-page)","color":"var(--text-body)","fontFamily":"var(--font-brand)","display":"flex","flexDirection":"column","maxWidth":"390px","minHeight":"1640px"}}>
            {"\n\n  "}
            <span className="sc-host-x" style={{ display: "contents" }}>
              <PhoneHeader commercialAllowed={Boolean(v.__commercialAllowed)} />
            </span>
            {"\n\n  "}
            <main style={{"flexGrow":"1","padding":"0 var(--sp-5) var(--sp-5)","display":"flex","flexDirection":"column","gap":"var(--sp-4)"}}>
              {"\n    "}
              <a href={"#back"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0","alignSelf":"flex-start"}}>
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
                  {"Priced BOQ and store estimate"}
                </h1>
                {"\n      "}
                <p style={{"margin":"0","fontSize":"var(--ft-5)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                  <span style={{"fontWeight":"700"}}>
                    {T(v," answerLead ")}
                  </span>
                  {T(v," answerRest ")}
                </p>
                {"\n    "}
              </div>
              {"\n\n    "}
              {R(v," isFailed ") ? (<>
                {"\n      "}
                <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","alignItems":"flex-start"}}>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Alert tone={"danger"} title={"Could not read this file"}>
                      {"The uploaded file could not be read or saved. Check columns and try again; prior parsed rows stay on this phone."}
                    </__DS.Alert>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"refresh-cw"}>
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
                <div style={{"borderTop":"1px solid var(--border-accent)","borderBottom":"1px solid var(--border-accent)","padding":"var(--sp-3) 0","minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <span style={{"color":"var(--text-accent)","display":"inline-flex","flexShrink":"0"}}>
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <__DS.Icon name={"wifi-off"} size={R(v," sixteen ")} />
                    </span>
                  </span>
                  {"\n        "}
                  <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-heading)"}}>
                    <span style={{"fontWeight":"700"}}>
                      {"Offline (10:40 IST)."}
                    </span>
                    {" Uploads, submit and approval need a connection."}
                  </span>
                  {"\n      "}
                </div>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," isEmpty ") ? (<>
                {"\n      "}
                <span className="sc-host-x" style={{ display: "contents" }}>
                  <__DS.EmptyState icon={"file-text"} title={"Waiting for design pack"}>
                    {"\n        "}
                    <p style={{"margin":"0 0 var(--sp-4)","fontSize":"var(--ft-4)","lineHeight":"1.272","color":"var(--text-body)"}}>
                      {"Starts after PM accepts the design pack with parsed BOQ. Match rate cards, add fixed packages and submit in 1 day."}
                    </p>
                    {"\n        "}
                    <a href={"#early"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","borderBottom":"0"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Icon name={"eye"} size={R(v," sixteen ")} />
                      </span>
                      <span>
                        {"Open early uploads (not approved)"}
                      </span>
                    </a>
                    {"\n      "}
                  </__DS.EmptyState>
                </span>
                {"\n    "}
              </>) : null}
              {"\n\n    "}
              {R(v," showFull ") ? (<>
                {"\n      "}
                <section aria-label={"Stage progress"} style={{"margin":"0 calc(var(--sp-5) * -1)","padding":"0 var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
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
                  <details className={"tv-fold"} style={{"padding":"0 var(--sp-3)"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","cursor":"pointer","fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-muted)"}}>
                      {"\n            "}
                      <span>
                        {"Stage colours"}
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
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Rent-free loss:"}
                        </span>
                        {" 4 days gone before handover; build ends 3 days after rent starts."}
                      </span>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"Rent-free 2 Nov to 2 Dec (30 d) · Handover 6 Nov · Rent 2 Dec · Buffer 3/5 d"}
                      </span>
                      {"\n            "}
                      <div style={{"display":"flex","flexWrap":"wrap","alignItems":"center","gap":"var(--sp-2) var(--sp-4)","fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                        {"\n              "}
                        {Arr(R(v," legend ")).map((__it, __i) => { const v13 = { ...v, "k": __it, $index: __i }; return (
                          <React.Fragment key={__i}>
                            {"\n                "}
                            <span style={{"display":"inline-flex","alignItems":"center","gap":"var(--sp-1)"}}>
                              <span style={S(Rs(v13,["width: 8px; height: 8px; box-sizing: border-box; border-radius: 50%; background: "," k.fill ","; border: 1.5px solid "," k.ring ",""]))} />
                              {T(v13," k.word ")}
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
                <div role={"group"} aria-label={"Estimate summary"} style={{"display":"grid","gridTemplateColumns":"repeat(2, minmax(0, 1fr))","gap":"var(--sp-4)","borderTop":"1px solid var(--border-default)","borderBottom":"1px solid var(--border-default)","padding":"var(--sp-4) 0"}}>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Total v3"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Store total"} title={"Capex threshold, no auto-PO"} text={Tc(v,"Whole store without tax on 200 sq ft. VP of Projects approves below ₹12 lakh (1 day); CEO at or above. Approval triggers no PO; PM passes approved requirements (3.5) next.")} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-heading)"}}>
                      {Tc(v,"₹10,80,000")}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {Tc(v,"₹5,400/sq ft, VP")}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n        "}
                  <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","borderLeft":"1px solid var(--border-subtle)","paddingLeft":"var(--sp-4)"}}>
                    {"\n          "}
                    <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-1)","minHeight":"20.4px"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)"}}>
                        {"Parsed"}
                      </span>
                      {"\n            "}
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <InfoTip about={"Parsed BOQ and checker flags"} title={"Rate match and checker"} text={"Parsed BOQ matches parsed Bengaluru rate cards (57 of 58); 1 No RC item priced by Procurement in 2 days. HVAC is +14.8% above template (10% limit); checker flags only."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                      </span>
                      {"\n          "}
                    </div>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-5)","lineHeight":"1.1","fontWeight":"700","color":"var(--text-danger)"}}>
                      {"+14.8%"}
                    </span>
                    {"\n          "}
                    <span style={{"fontSize":"var(--ft-3)","lineHeight":"1.272","color":"var(--text-muted)"}}>
                      {"57/58 RC, 1 No RC"}
                    </span>
                    {"\n        "}
                  </div>
                  {"\n      "}
                </div>
                {"\n\n      "}
                <section aria-label={"Upload and confirm estimate"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)"}}>
                  {"\n        "}
                  <h2 style={{"margin":"0","fontSize":"var(--ft-2)","lineHeight":"1.272","fontWeight":"600","letterSpacing":"0.14em","textTransform":"uppercase","color":"var(--text-muted)","display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <span>
                      {"Estimate (3.3)"}
                    </span>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Upload and parse"} title={"Upload, no row typing"} text={"Upload Excel, PDF or image for priced BOQ, non-RC quotes or fixed-rate sheets. Tool fills values for 1-tap confirm; unreadable files flag to upload again."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
                    </span>
                    {"\n        "}
                  </h2>
                  {"\n\n        "}
                  <div role={"table"} aria-label={"Parsed upload files and package estimate"} style={{"display":"flex","flexDirection":"column"}}>
                    {"\n          "}
                    {Arr(R(v," uploads ")).map((__it, __i) => { const v11 = { ...v, "u": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <span role={"cell"} style={S(Rs(v11,["flex-shrink: 0; width: 20px; padding-top: var(--sp-1); color: "," u.ink ","; display: inline-flex"]))}>
                            <span className="sc-host-x" style={{ display: "contents" }}>
                              <__DS.Icon name={R(v11," u.icon ")} size={R(v11," sixteen ")} />
                            </span>
                          </span>
                          {"\n              "}
                          <div role={"cell"} style={{"flexGrow":"1","minWidth":"0","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <div style={{"display":"flex","justifyContent":"space-between","alignItems":"center","gap":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v11," u.file ")}
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={R(v11," u.tone ")}>
                                  {T(v11," u.badge ")}
                                </__DS.Badge>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span style={S(Rs(v11,["font-size: var(--ft-3); line-height: 1.272; color: "," u.subInk ",""]))}>
                              {T(v11," u.note ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n          "}
                    {Arr(R(v," packages ")).map((__it, __i) => { const v11 = { ...v, "p": __it, $index: __i }; return (
                      <React.Fragment key={__i}>
                        {"\n            "}
                        <div role={"row"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-2) 0","display":"flex","justifyContent":"space-between","alignItems":"baseline","gap":"var(--sp-2)"}}>
                          {"\n              "}
                          <div role={"cell"} style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)","minWidth":"0"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                              {T(v11," p.name ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v11," p.basis ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n              "}
                          <span role={"cell"} style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)","whiteSpace":"nowrap"}}>
                            {T(v11," p.amount ")}
                          </span>
                          {"\n            "}
                        </div>
                        {"\n          "}
                      </React.Fragment>
                    ) })}
                    {"\n        "}
                  </div>
                  {"\n\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"primary"} size={"lg"} iconAfter={"arrow-right"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Submit store estimate"}
                    </__DS.Button>
                  </span>
                  {"\n        "}
                  <span className="sc-host-x" style={{ display: "contents" }}>
                    <__DS.Button variant={"secondary"} size={"md"} icon={"paperclip"} block={R(v," yes ")} disabled={R(v," isOffline ")}>
                      {"Upload priced BOQ / sheet"}
                    </__DS.Button>
                  </span>
                  {"\n        "}
                  <div style={{"display":"flex","alignItems":"center","gap":"var(--sp-2)"}}>
                    {"\n          "}
                    <div style={{"flexGrow":"1"}}>
                      <span className="sc-host-x" style={{ display: "contents" }}>
                        <__DS.Button variant={"secondary"} size={"md"} icon={"undo-2"} block={R(v," yes ")} disabled={R(v," yes ")}>
                          {"Request revision"}
                        </__DS.Button>
                      </span>
                    </div>
                    {"\n          "}
                    <span className="sc-host-x" style={{ display: "contents" }}>
                      <InfoTip about={"Request revision"} title={"What returning holds"} text={"VP of Projects or CEO decide in 1 day. Returning holds passing requirements (3.5), PO uploads (3.6), advances (3.7) and construction start (4.S) until revised."} theme={R(v," theme ")} side={"top"} commercialAllowed={Boolean(v.__commercialAllowed)} />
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
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {Tc(v,"BOQ (₹6,20,000)")}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n            "}
                      {Arr(R(v," boqRows ")).map((__it, __i) => { const v12 = { ...v, "r": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-3)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <div style={{"display":"flex","justifyContent":"space-between","alignItems":"flex-start","gap":"var(--sp-2)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," r.item ")}
                              </span>
                              {"\n                  "}
                              <span className="sc-host-x" style={{ display: "contents" }}>
                                <__DS.Badge tone={R(v12," r.flagTone ")}>
                                  {T(v12," r.flag ")}
                                </__DS.Badge>
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {"Quote "}
                              {T(v12," r.qRate ")}
                              {" ("}
                              {T(v12," r.qAmt ")}
                              {") · RC "}
                              <span style={S(Rs(v12,["font-weight: 700; color: "," r.rcInk ",""]))}>
                                {T(v12," r.rcRate ")}
                                {" ("}
                                {T(v12," r.rcAmt ")}
                                {")"}
                              </span>
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                              {T(v12," r.remark ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <a href={"#design-pack"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"file-check"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Open design pack v2, BOQ and GFC"}
                        </span>
                      </a>
                      {"\n            "}
                      <a href={"#override"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","fontWeight":"600","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"pencil"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Override a matched rate"}
                        </span>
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
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Returned (2)"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n            "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"1. Cut flooring to GFC quantity"}
                        </span>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"BOQ v3 parsed: 400 sq ft (Mon 23 Nov, VP of Projects)"}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n            "}
                      <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                          {"2. Explain HVAC rate above template"}
                        </span>
                        {"\n              "}
                        <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                          {"Larger unit for ceiling height; vendor quote parsed."}
                        </span>
                        {"\n            "}
                      </div>
                      {"\n          "}
                    </div>
                    {"\n        "}
                  </details>
                  {"\n\n        "}
                  <details className={"tv-fold"} style={{"borderTop":"1px solid var(--border-subtle)","padding":"var(--sp-1) 0"}}>
                    {"\n          "}
                    <summary style={{"minHeight":"44px","display":"flex","alignItems":"center","gap":"var(--sp-3)","cursor":"pointer"}}>
                      {"\n            "}
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"Rate cards (3)"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n            "}
                      {Arr(R(v," contracts ")).map((__it, __i) => { const v12 = { ...v, "rc": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","justifyContent":"space-between","gap":"var(--sp-3)"}}>
                            {"\n                "}
                            <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                                {T(v12," rc.vendor ")}
                              </span>
                              {"\n                  "}
                              <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                                {T(v12," rc.dates ")}
                              </span>
                              {"\n                "}
                            </div>
                            {"\n                "}
                            <span style={S(Rs(v12,["font-size: var(--ft-3); font-weight: 700; color: "," rc.ink ","; white-space: nowrap"]))}>
                              {T(v12," rc.status ")}
                            </span>
                            {"\n              "}
                          </div>
                          {"\n            "}
                        </React.Fragment>
                      ) })}
                      {"\n            "}
                      <span style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","fontSize":"var(--ft-3)","color":"var(--text-body)"}}>
                        <span style={{"fontWeight":"700","color":"var(--text-heading)"}}>
                          {"Mirror panel (non-RC):"}
                        </span>
                        {Tc(v," ₹36,000 parsed from Procurement upload. Last paid ₹32,000 (")}
                        <a href={"#po"}>
                          {Tc(v,"Oakridge 5, PO 0412")}
                        </a>
                        {")."}
                      </span>
                      {"\n            "}
                      <a href={"../../012-tvastra-master/design/canvas/MasterListRateList.dc.html"} style={{"minHeight":"44px","display":"inline-flex","alignItems":"center","gap":"var(--sp-2)","fontSize":"var(--ft-3)","textDecoration":"none","borderBottom":"0"}}>
                        <span className="sc-host-x" style={{ display: "contents" }}>
                          <__DS.Icon name={"settings"} size={R(v," sixteen ")} />
                        </span>
                        <span>
                          {"Open List: Rate list"}
                        </span>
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
                      <span style={{"fontSize":"var(--ft-3)","fontWeight":"600","color":"var(--text-heading)"}}>
                        {"History (3)"}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
                      {"\n            "}
                      {Arr(R(v," history ")).map((__it, __i) => { const v12 = { ...v, "h": __it, $index: __i }; return (
                        <React.Fragment key={__i}>
                          {"\n              "}
                          <div style={{"borderTop":"1px solid var(--border-subtle)","paddingTop":"var(--sp-2)","display":"flex","flexDirection":"column","gap":"var(--sp-1)"}}>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","fontWeight":"700","color":"var(--text-heading)"}}>
                              {T(v12," h.title ")}
                            </span>
                            {"\n                "}
                            <span style={{"fontSize":"var(--ft-3)","color":"var(--text-muted)"}}>
                              {T(v12," h.line ")}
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
                    <div style={{"display":"flex","flexDirection":"column","gap":"var(--sp-3)","padding":"var(--sp-2) 0 var(--sp-3)"}}>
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
const R = "var(--text-danger)", G = "var(--text-success)", A = "var(--text-accent)", N = "var(--border-strong)", head = "var(--text-heading)", muted = "var(--text-muted)";
const dates = ["20/10", "6/11", "8/11", "9/11", "2/12", "5/12", "19/12", "20/12", "20/12"];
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
    nameInk: isCur || isEnd ? head : muted, note: isCur ? "2d" : ""
  };
});
const RL = (k, v) => ({ k, v });
return {
  theme: this.props.theme ?? "dark",
  isEmpty: st === "empty", isFailed: st === "failed", isOffline: st === "offline", showFull: st !== "empty",
  yes: true, no: false, sixteen: 16,
  answerLead: st === "empty" ? "No estimate yet." : "v3 parsed (₹10,80,000).",
  answerRest: st === "empty" ? " Waiting for design pack." : " Submit to VP.",
  stages,
  legend: [
    { word: "Usual pace", fill: G, ring: G },
    { word: "Past usual", fill: A, ring: A },
    { word: "Past max", fill: R, ring: R },
    { word: "Not started", fill: "transparent", ring: N }
  ],
  uploads: [
    { icon: "file-check", ink: G, file: "boq-parkside-v3.xlsx", badge: "Parsed", tone: "success", note: "PM, Tue 24 Nov · 57 matched to Bengaluru rate cards; 1 No RC priced.", subInk: muted },
    { icon: "file-check", ink: G, file: "fixed-packages-blr-v2.xlsx", badge: "Parsed", tone: "success", note: "PM, Tue 24 Nov · 5 fixed packages filled (₹4,60,000).", subInk: muted },
    { icon: "triangle-alert", ink: R, file: "mirror-quote-scan.jpg", badge: "Could not read", tone: "danger", note: "Could not read this file; Procurement replaced with mirror-quote-v2.pdf (Parsed).", subInk: R }
  ],
  packages: [
    { name: "Civil & interiors (BOQ)", basis: "Parsed BOQ + RC + 1 No RC (3.1, 3.B)", amount: "₹6,20,000" },
    { name: "AC", basis: "Fixed-rate sheet (3.2)", amount: "₹1,40,000" },
    { name: "IT", basis: "Fixed-rate sheet (3.2)", amount: "₹1,10,000" },
    { name: "OSNE", basis: "Fixed-rate sheet (3.2)", amount: "₹80,000" },
    { name: "Display screens", basis: "Fixed-rate sheet (3.2)", amount: "₹70,000" },
    { name: "Signage", basis: "Fixed-rate sheet (3.2)", amount: "₹60,000" }
  ],
  boqRows: [
    { item: "Vitrified floor tiling, 400 sq ft", qRate: "₹1,100", qAmt: "₹4,40,000", rcRate: "₹1,050", rcAmt: "₹4,20,000", rcInk: head, flag: "RC matched", flagTone: "success", remark: "Cut to GFC 400 sq ft per point 1" },
    { item: "Gypsum ceiling and partition", qRate: "₹730", qAmt: "₹1,46,000", rcRate: "₹730", rcAmt: "₹1,46,000", rcInk: head, flag: "RC matched", flagTone: "success", remark: "Matches GFC sheet 3 height" },
    { item: "Mirror panel, made to order", qRate: "₹36,000", qAmt: "₹36,000", rcRate: "None", rcAmt: "₹36,000", rcInk: R, flag: "No RC", flagTone: "danger", remark: "Parsed from Procurement upload (3.B)" },
    { item: "Entrance door hardware", qRate: "₹18,000", qAmt: "₹18,000", rcRate: "₹18,000", rcAmt: "₹18,000", rcInk: A, flag: "Ran out 15 Nov", flagTone: "assigned", remark: "Hardware v1 ran out 15 Nov; usable" }
  ],
  contracts: [
    { vendor: "Civil vendor, v4", dates: "Starts Mon 2 Nov, ends Sat 31 Jan", status: "Parsed", ink: G },
    { vendor: "HVAC vendor, v2", dates: "Starts Mon 12 Oct, open end", status: "Parsed", ink: G },
    { vendor: "Hardware vendor, v1", dates: "Ran out on 15 Nov", status: "Usable", ink: A }
  ],
  history: [
    { title: "Version 3, parsed · ₹10,80,000", line: "Tue 24 Nov, 10:40 IST · Flooring cut to 400 sq ft, ₹40,000 less" },
    { title: "Version 2, sent back · ₹11,20,000", line: "Mon 23 Nov, 16:10 IST · VP of Projects sent back 2 points" },
    { title: "Version 1, parsed · ₹11,40,000", line: "Fri 20 Nov, 11:00 IST · Matched to Bengaluru rate cards, excl. tax" }
  ],
  rules: [
    RL("Portal rule & calendar days", "Tvastar is an information and action portal and never generates, numbers or sends POs. Every limit counts calendar days in IST; no holiday list."),
    RL("Start & versions", "Starts after PM accepts Design Pack (2.G). Every estimate save creates a dated version keeping earlier rates, overrides and decisions readable."),
    RL("Rates & overrides", "Parsed vendor-and-city rate cards apply from start date. PM may override a matched rate with a reason; expired rate cards stay usable."),
    RL("Past BOQs, access & offline", "Past BOQs load once at go-live; vendors never see past prices. Capex approval needs a connection and waits for its named approver when away.")
  ]
};
}
}

export default Ch3Estimate
